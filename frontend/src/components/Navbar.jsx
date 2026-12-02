import { NavLink, useNavigate } from "react-router-dom";
import { useState } from "react";
import { useAuth } from "../context/AuthContext";

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = async () => {
    try {
      await logout();
      navigate("/login", { replace: true });
    } finally {
      setMenuOpen(false);
    }
  };

  const linkClass = ({ isActive }) => `nav-link${isActive ? " nav-link-active" : ""}`;

  return (
    <header className="app-header">
      <nav className="navbar" aria-label="Main navigation">
        <NavLink to="/dashboard" className="brand" onClick={() => setMenuOpen(false)}>
          <span className="brand-mark">T</span>
          <span>TeamFlow</span>
        </NavLink>

        <button
          type="button"
          className="nav-menu-toggle"
          aria-label="Toggle navigation"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? "Close" : "Menu"}
        </button>

        <div className={`nav-content${menuOpen ? " nav-content-open" : ""}`}>
          <div className="nav-links">
            <NavLink to="/dashboard" className={linkClass} onClick={() => setMenuOpen(false)}>Dashboard</NavLink>
            <NavLink to="/workspaces" className={linkClass} onClick={() => setMenuOpen(false)}>Workspaces</NavLink>
          </div>
          <div className="nav-account">
            <span className="nav-user" title={user?.email || ""}>{user?.name || "Account"}</span>
            <button type="button" className="button-secondary nav-logout" onClick={handleLogout}>Logout</button>
          </div>
        </div>
      </nav>
    </header>
  );
}
