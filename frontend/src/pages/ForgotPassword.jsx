import { useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      await api.post("/auth/password/forgot", { email });
      setSubmitted(true);
    } catch (err) {
      setError(err.response?.data?.error?.message || "We could not process your request. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-shell">
      <section className="auth-card auth-card-modern">
        <Link className="auth-brand" to="/login"><span className="brand-mark">T</span> TeamFlow</Link>
        <p className="eyebrow">ACCOUNT RECOVERY</p>
        <h1>Forgot your password?</h1>
        {submitted ? (
          <div className="auth-feedback success" role="status">
            If an account exists for <strong>{email}</strong>, password reset instructions will be sent shortly. Check your inbox and spam folder.
          </div>
        ) : (
          <>
            <p className="auth-description">Enter the email address associated with your account. We’ll send you a secure link to reset your password.</p>
            {error && <p className="error" role="alert">{error}</p>}
            <form onSubmit={handleSubmit} className="auth-form">
              <label htmlFor="recovery-email">Email address</label>
              <input id="recovery-email" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required maxLength={254} placeholder="you@example.com" />
              <button type="submit" disabled={loading}>{loading ? "Sending instructions…" : "Send reset link"}</button>
            </form>
          </>
        )}
        <p className="auth-footer"><Link to="/login">Back to login</Link></p>
      </section>
    </main>
  );
}
