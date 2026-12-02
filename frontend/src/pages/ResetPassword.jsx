import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import api from "../api/axios";

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get("token") || "";
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [complete, setComplete] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    if (!token) {
      setError("This reset link is missing its token. Request a new password reset link.");
      return;
    }
    setLoading(true);
    try {
      await api.post("/auth/password/reset", { token, password });
      setComplete(true);
      window.setTimeout(() => navigate("/login", { replace: true }), 1800);
    } catch (err) {
      setError(err.response?.data?.error?.message || "This reset link is invalid or has expired.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-shell">
      <section className="auth-card auth-card-modern">
        <Link className="auth-brand" to="/login"><span className="brand-mark">T</span> TeamFlow</Link>
        <p className="eyebrow">ACCOUNT SECURITY</p>
        <h1>Set a new password</h1>
        {complete ? (
          <div className="auth-feedback success" role="status">Your password has been updated. Redirecting you to login…</div>
        ) : (
          <>
            <p className="auth-description">Choose a strong password with at least 8 characters.</p>
            {error && <p className="error" role="alert">{error}</p>}
            <form onSubmit={handleSubmit} className="auth-form">
              <label htmlFor="new-password">New password</label>
              <input id="new-password" type="password" autoComplete="new-password" minLength={8} maxLength={100} value={password} onChange={(event) => setPassword(event.target.value)} required />
              <label htmlFor="confirm-password">Confirm new password</label>
              <input id="confirm-password" type="password" autoComplete="new-password" minLength={8} maxLength={100} value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} required />
              <button type="submit" disabled={loading || !token}>{loading ? "Updating password…" : "Reset password"}</button>
            </form>
          </>
        )}
        <p className="auth-footer"><Link to="/login">Back to login</Link></p>
      </section>
    </main>
  );
}
