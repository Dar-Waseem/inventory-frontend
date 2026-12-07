import { NavLink, Outlet } from "react-router";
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

export default function Layout() {
  const { user, logout } = useAuth();
  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark">
            <Icon name="box" size={18} />
          </span>
          Inventory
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
      <main className="main">
        <Outlet />
      </main>
    </div>
  );
}
