import { useEffect, useRef, useState } from "react";
import { Link, NavLink, Outlet } from "react-router";
import { useAuth } from "../auth";
import Icon from "./Icon";

const links = [
  { to: "/", label: "Dashboard", icon: "dashboard", end: true },
  { to: "/products", label: "Products", icon: "box" },
  { to: "/low-stock", label: "Low stock", icon: "alert" },
  { to: "/history", label: "Stock history", icon: "history" },
  { to: "/categories", label: "Categories", icon: "tag" },
  { to: "/suppliers", label: "Suppliers", icon: "truck" },
];

// Remember whether the sidebar is hidden across page refreshes.
// Storage can be blocked (private mode), so failures just fall back to "shown".
const SIDEBAR_KEY = "sidebar_hidden";
function readHidden() {
  try {
    return localStorage.getItem(SIDEBAR_KEY) === "1";
  } catch {
    return false;
  }
}
function saveHidden(hidden) {
  try {
    localStorage.setItem(SIDEBAR_KEY, hidden ? "1" : "0");
  } catch {
    // Not saved; the sidebar still toggles for this visit.
  }
}

export default function Layout() {
  const { user, logout } = useAuth();
  const [hidden, setHidden] = useState(readHidden);
  const menuButton = useRef(null);
  const focusMenuButton = useRef(false);

  function toggleSidebar() {
    const next = !hidden;
    setHidden(next);
    saveHidden(next);
    focusMenuButton.current = true;
  }

  // The burger that was clicked disappears with the sidebar (or the page top bar),
  // so move keyboard focus to the burger that's now showing.
  useEffect(() => {
    if (focusMenuButton.current) {
      focusMenuButton.current = false;
      menuButton.current?.focus();
    }
  }, [hidden]);

  const burger = (
    <button
      ref={menuButton}
      type="button"
      className="menu-btn"
      onClick={toggleSidebar}
      aria-label={hidden ? "Show menu" : "Hide menu"}
      aria-expanded={!hidden}
      aria-controls="sidebar"
    >
      <Icon name="menu" size={20} />
    </button>
  );

  return (
    <div className={hidden ? "app sidebar-hidden" : "app"}>
      {!hidden && (
        <aside className="sidebar" id="sidebar">
          <div className="sidebar-top">
            {burger}
            <Link to="/" className="brand" aria-label="Inventory, go to Dashboard">
              <span className="brand-mark">
                <Icon name="box" size={18} />
              </span>
              Inventory
            </Link>
          </div>
          <nav className="nav">
            {links.map((link) => (
              <NavLink key={link.to} to={link.to} end={link.end}>
                <Icon name={link.icon} />
                <span>{link.label}</span>
              </NavLink>
            ))}
          </nav>
          <div className="sidebar-footer">
            <div className="user">
              <div className="avatar">{user.name.charAt(0).toUpperCase()}</div>
              <div className="user-text">
                <div className="user-name">{user.name}</div>
                <div className="muted small user-email">{user.email}</div>
              </div>
            </div>
            <button type="button" className="btn btn-ghost btn-sm" onClick={logout}>
              <Icon name="logout" size={16} />
              Log out
            </button>
          </div>
        </aside>
      )}
      <main className="main">
        {hidden && <div className="main-top">{burger}</div>}
        <Outlet />
      </main>
    </div>
  );
}
