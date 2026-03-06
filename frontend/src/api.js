const configuredBase = import.meta.env.VITE_API_BASE || "";
const fallbackBases = Array.from({ length: 20 }, (_, i) => `http://localhost:${4001 + i}/api`);
const apiBases = Array.from(new Set([configuredBase, ...fallbackBases].filter(Boolean)));
let activeBase = apiBases[0];
let baseProbePromise = null;

async function fetchWithTimeout(url, options = {}, timeoutMs = 1500) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timeout);
  }
}

async function resolveHealthyBase() {
  const orderedBases = Array.from(new Set([activeBase, ...apiBases].filter(Boolean)));
  if (!orderedBases.length) {
    throw new Error("Backend API base URL is not configured.");
  }

  // Use one shared probe to avoid duplicated scans under React StrictMode.
  if (baseProbePromise) return baseProbePromise;

  baseProbePromise = new Promise((resolve, reject) => {
    let remaining = orderedBases.length;
    let settled = false;

    for (const base of orderedBases) {
      fetchWithTimeout(`${base}/health`, { method: "GET" }, 900)
        .then(async (res) => {
          if (!res.ok) return;
          const payload = await res.json().catch(() => ({}));
          if (!settled && payload && payload.ok === true && payload.service === "learntube-lms-backend") {
            settled = true;
            activeBase = base;
            resolve(base);
          }
        })
        .catch(() => {})
        .finally(() => {
          remaining -= 1;
          if (!settled && remaining === 0) {
            reject(new Error("Cannot reach LMS backend API on localhost ports 4001-4020."));
          }
        });
    }
  })
    .finally(() => {
      baseProbePromise = null;
    });

  return baseProbePromise;
}

export async function apiFetch(path, { token, method = "GET", body } = {}) {
  const base = await resolveHealthyBase();

  let response;
  try {
    response = await fetchWithTimeout(
      `${base}${path}`,
      {
        method,
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        ...(body ? { body: JSON.stringify(body) } : {})
      },
      6000
    );
  } catch {
    // Base may have gone down after health check; clear and let next call re-resolve.
    activeBase = apiBases[0];
    throw new Error("Cannot reach backend API. Ensure backend is running.");
  }

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 401 && token) {
      if (typeof window !== "undefined") {
        window.dispatchEvent(
          new CustomEvent("auth:unauthorized", {
            detail: { message: payload.error || "Session expired. Please log in again." }
          })
        );
      }
      throw new Error("Session expired. Please log in again.");
    }
    throw new Error(payload.error || `Request failed: ${response.status}`);
  }
  return payload;
}

export { activeBase as API_BASE };
