
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api/axios";
import Navbar from "../components/Navbar";
import { useAuth } from "../context/AuthContext";

export default function Dashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [profileName, setProfileName] = useState(user?.name || "");
  const [accountPassword, setAccountPassword] = useState("");
  const [profileMessage, setProfileMessage] = useState("");
  const [profileError, setProfileError] = useState("");
  const [profileBusy, setProfileBusy] = useState(false);
  const [verificationUrl, setVerificationUrl] = useState("");
  const [verificationMessage, setVerificationMessage] = useState("");
  const [verificationError, setVerificationError] = useState("");
  const updateProfile = async (event) => {
    event.preventDefault(); setProfileBusy(true); setProfileError(""); setProfileMessage("");
    try { await api.patch("/users/me", { name: profileName }); setProfileMessage("Profile updated. Refreshing your session..."); window.location.reload(); }
    catch (err) { setProfileError(err.response?.data?.error?.message || "Could not update profile"); }
    finally { setProfileBusy(false); }
  };
  const deleteAccount = async (event) => {
    event.preventDefault();
    if (!window.confirm("Permanently delete your account? Historical records will be anonymized and owned workspaces must have another eligible member.")) return;
    setProfileBusy(true); setProfileError("");
    try { await api.delete("/users/me", { data: { password: accountPassword } }); try { await logout(); } catch { /* The account deletion already revoked this session. */ } navigate("/login", { replace: true }); }
    catch (err) { setProfileError(err.response?.data?.error?.message || "Could not delete account"); }
    finally { setProfileBusy(false); }
  };
  const requestVerification = async () => {
    setVerificationError(""); setVerificationMessage(""); setVerificationUrl("");
    try {
      const response = await api.post("/auth/email-verification/request");
      setVerificationUrl(response.data.data.verificationUrl || "");
      setVerificationMessage("Verification instructions requested. Check your email, or use the local development link below.");
    } catch (err) { setVerificationError(err.response?.data?.error?.message || "Could not request verification."); }
  };

  return (
    <>
      <Navbar />
      <main className="container">
        <h1>Welcome, {user?.name}!</h1>
        <p>Manage your workspaces and projects from one place.</p>

        {profileError && <p className="error" role="alert">{profileError}</p>}
        {profileMessage && <p className="success" role="status">{profileMessage}</p>}
        <section className="panel"><h2>Account profile</h2><form className="profile-form" onSubmit={updateProfile}><label>Display name<input value={profileName} minLength={2} maxLength={80} required onChange={(e) => setProfileName(e.target.value)} /></label><button disabled={profileBusy || profileName.trim() === user?.name}>Save profile</button></form></section>
        {!user?.emailVerifiedAt && <section className="panel verification-panel"><h2>Verify your email</h2><p>Verified email is required before accepting workspace invitations.</p><button onClick={requestVerification}>Request verification link</button>{verificationMessage && <p className="success">{verificationMessage}</p>}{verificationError && <p className="error">{verificationError}</p>}{verificationUrl && <p><a href={verificationUrl}>Open local verification link</a></p>}</section>}

        <Link className="primary-link" to="/workspaces">
          View Workspaces
        </Link>
        <section className="panel danger-zone"><h2>Delete account</h2><p>This permanently removes your credentials and anonymizes historical references. You must transfer ownership of workspaces that have no other eligible member.</p><form onSubmit={deleteAccount}><label>Confirm password<input type="password" autoComplete="current-password" required value={accountPassword} onChange={(e) => setAccountPassword(e.target.value)} /></label><button className="button-danger" disabled={profileBusy}>Delete my account</button></form></section>
      </main>
    </>
  );
}
