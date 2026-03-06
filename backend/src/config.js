import dotenv from "dotenv";

dotenv.config();

const explicitPort = process.env.PORT ? Number(process.env.PORT) : null;
const fallbackPorts = (process.env.PORT_CANDIDATES ||
  Array.from({ length: 20 }, (_, i) => 4001 + i).join(","))
  .split(",")
  .map((item) => Number(item.trim()))
  .filter((num) => Number.isInteger(num) && num > 0);

export const config = {
  portCandidates: explicitPort ? [explicitPort] : fallbackPorts,
  jwtSecret: process.env.JWT_SECRET || "replace-this-secret-in-production",
  dbPath: process.env.DB_PATH || "./lms.sqlite",
  corsOrigins: (process.env.CORS_ORIGINS || process.env.CORS_ORIGIN || "http://localhost:5173")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean)
};
