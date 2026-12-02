import { NavLink, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import api from "../api/axios";

const links = [
  { to: "/dashboard", label: "Dashboard", icon: "⌂" },
  { to: "/my-tasks", label: "My Tasks", icon: "☷" },
  { to: "/workspaces", label: "Workspaces", icon: "▦" },
  { to: "/notifications", label: "Notifications", icon: "♧" },
];

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  useEffect(() => {
    let active = true;
    api.get("/notifications").then((response) => {
      if (active) setUnreadCount((response.data.data.notifications || []).filter((item) => !item.isRead).length);
    }).catch(() => { if (active) setUnreadCount(0); });
    return () => { active = false; };
  }, []);
  const closeMenu = () => setMenuOpen(false);
  const handleLogout = async () => {
    try { await logout(); navigate("/login", { replace: true }); }
    finally { closeMenu(); }
  };
  return (
    <>
      <header className="app-header">
        <div className="sidebar-brand-row">
          <NavLink to="/dashboard" className="brand" onClick={closeMenu}><span className="brand-mark">T</span><span>TeamFlow</span></NavLink>
          <button type="button" className="nav-menu-toggle" aria-label="Toggle navigation" aria-expanded={menuOpen} onClick={() => setMenuOpen((open) => !open)}>{menuOpen ? "Close" : "Menu"}</button>
        </div>
        <nav className={`sidebar-nav ${menuOpen ? "sidebar-nav-open" : ""}`} aria-label="Main navigation">
          <p className="sidebar-section-label">WORKSPACE</p>
          {links.map((link) => (
            <NavLink key={link.to} to={link.to} className={({ isActive }) => `sidebar-link${isActive ? " sidebar-link-active" : ""}`} onClick={closeMenu}>
              <span className="sidebar-link-icon" aria-hidden="true">{link.icon}</span><span>{link.label}</span>
              {link.to === "/notifications" && unreadCount > 0 && <span className="sidebar-count">{unreadCount > 99 ? "99+" : unreadCount}</span>}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-bottom"><div className="sidebar-user"><span className="sidebar-user-avatar">{user?.name?.charAt(0)?.toUpperCase() || "U"}</span><span className="sidebar-user-copy"><strong>{user?.name || "Account"}</strong><small>{user?.email || ""}</small></span></div><button type="button" className="button-secondary sidebar-logout" onClick={handleLogout}>Log out</button></div>
      </header>
      {menuOpen && <button className="sidebar-backdrop" aria-label="Close navigation" onClick={closeMenu} /> }
    </>
  );
}