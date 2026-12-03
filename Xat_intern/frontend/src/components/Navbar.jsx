import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../hooks/useAuth.js";

export default function Navbar({ compact = false }) {
  const { user, logout } = useAuth();
  const [logoutError, setLogoutError] = useState("");

  async function handleLogout() {
    setLogoutError("");
    try {
      await logout();
    } catch (error) {
      setLogoutError(error.message);
    }
  }

  return (
    <header className={`topbar${compact ? " topbar-compact" : ""}`}>
      <Link className="brand" to="/" aria-label="Conecta, inicio">
        <span className="brand-mark">C</span>
        <span>Conecta</span>
      </Link>
      <nav className="topbar-actions">
        {user?.role === "admin" && <Link className="nav-link" to="/admin">Administración</Link>}
        {!compact && <span className="user-greeting">Hola, {user?.name}</span>}
        {logoutError && <span className="logout-error" role="alert">{logoutError}</span>}
        <button className="button button-quiet" onClick={handleLogout} type="button">Cerrar sesión</button>
      </nav>
    </header>
  );
}
