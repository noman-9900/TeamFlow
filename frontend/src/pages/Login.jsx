import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const registrationMessage = location.state?.registrationMessage;

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      await login({ email, password });
      navigate(location.state?.from || "/dashboard", { replace: true });
    } catch (err) {
      setError(err.response?.data?.error?.message || "Login failed. Check your email and password.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-shell">
      <section className="auth-card auth-card-modern">
        <Link className="auth-brand" to="/"><span className="brand-mark">T</span> TeamFlow</Link>
        <p className="eyebrow">YOUR WORK, IN SYNC</p>
        <h1>Welcome back</h1>
        <p className="auth-description">Sign in to continue managing your team’s work.</p>
        {registrationMessage && <p className="success" role="status">{registrationMessage}</p>}
        {error && <p className="error" role="alert">{error}</p>}
        <form onSubmit={handleSubmit} className="auth-form">
          <label htmlFor="login-email">Email address</label>
          <input id="login-email" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
          <div className="password-label-row"><label htmlFor="login-password">Password</label><Link to="/forgot-password">Forgot password?</Link></div>
          <input id="login-password" type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required />
          <button type="submit" disabled={loading}>{loading ? "Signing in…" : "Sign in"}</button>
        </form>
        <p className="auth-footer">New to TeamFlow? <Link to="/register" state={{ from: location.state?.from }}>Create an account</Link></p>
      </section>
    </main>
  );
}
