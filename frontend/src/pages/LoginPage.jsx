import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../state/AuthContext";

export default function LoginPage() {
  const { login, register, loading } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  async function submit(e) {
    e.preventDefault();
    setError("");
    try {
      await login(email, password);
      navigate("/");
    } catch (err) {
      setError(err.message);
    }
  }

  async function quickRegisterFromLogin() {
    if (!email || !password) {
      setError("Enter email and password to create an account.");
      return;
    }
    const nameFromEmail = email.split("@")[0] || "Student";
    setError("");
    try {
      await register(nameFromEmail, email, password, "student");
      navigate("/");
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <section className="auth-card">
      <h1>Login</h1>
      {error && <p className="error">{error}</p>}
      <form onSubmit={submit}>
        <label>
          Email
          <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" required />
        </label>
        <label>
          Password
          <input value={password} onChange={(e) => setPassword(e.target.value)} type="password" required />
        </label>
        <button className="primary-btn" disabled={loading}>
          {loading ? "Logging in..." : "Login"}
        </button>
        {error.toLowerCase().includes("account not found") && (
          <button type="button" className="secondary-btn" onClick={quickRegisterFromLogin} disabled={loading}>
            Create Account With These Details
          </button>
        )}
      </form>
      <p>
        New user? <Link to="/register">Create account</Link>
      </p>
    </section>
  );
}
