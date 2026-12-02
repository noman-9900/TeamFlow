
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
  });

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);

    try {
      const result = await register(form);

      setSuccess(
        result.emailSent
          ? "Account created successfully! A confirmation email has been sent. Please login."
          : "Account created successfully, but confirmation email could not be sent. Please login."
      );

      navigate("/login", {
        replace: true,
        state: {
          registrationMessage: result.emailSent
            ? "Account created successfully! Please check your email and login."
            : "Account created successfully! Email could not be sent. You can still login.",
        },
      });
    } catch (err) {
      setError(
        err.response?.data?.error?.message || "Registration failed"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <form className="auth-card" onSubmit={handleSubmit}>
        <h1>Create account</h1>
        <p>Start managing your team with TeamFlow</p>

        {error && <p className="error">{error}</p>}
        {success && <p>{success}</p>}

        <label>Name</label>
        <input
          name="name"
          value={form.name}
          onChange={handleChange}
          minLength={2}
          maxLength={100}
          required
        />

        <label>Email</label>
        <input
          type="email"
          name="email"
          value={form.email}
          onChange={handleChange}
          required
        />

        <label>Password</label>
        <input
          type="password"
          name="password"
          value={form.password}
          onChange={handleChange}
          minLength={8}
          maxLength={100}
          required
        />

        <button disabled={loading}>
          {loading ? "Creating account..." : "Register"}
        </button>

        <p>
          Already registered? <Link to="/login">Login</Link>
        </p>
      </form>
    </div>
  );
}
