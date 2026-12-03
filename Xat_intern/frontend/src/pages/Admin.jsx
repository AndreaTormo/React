import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Navbar from "../components/Navbar.jsx";
import { useAuth } from "../hooks/useAuth.js";
import { apiFetch } from "../services/api.js";
import { getChatSocket } from "../services/socket.js";
import { formatRegistrationDate } from "../utils/date.js";

export default function Admin() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDashboard = useCallback(async () => {
    setError("");
    try {
      const [statsResult, usersResult] = await Promise.all([
        apiFetch("/admin/stats"),
        apiFetch("/admin/users")
      ]);
      setStats(statsResult);
      setUsers(usersResult.users);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, [user.id]);

  // useEffect carrega les mètriques i actualitza els usuaris en línia amb Socket.IO.
  useEffect(() => {
    loadDashboard();
    const socket = getChatSocket();
    const handleOnlineUsers = (userIds) => {
      setStats((current) => current ? { ...current, onlineUsers: userIds.length } : current);
    };
    socket.on("online_users", handleOnlineUsers);
    socket.connect();
    return () => {
      socket.off("online_users", handleOnlineUsers);
      socket.disconnect();
    };
  }, [loadDashboard]);

  async function removeUser(target) {
    if (!window.confirm(`¿Seguro que quieres eliminar a ${target.name} y todos sus mensajes?`)) return;
    setError("");
    try {
      await apiFetch(`/admin/users/${target.id}`, { method: "DELETE" });
      await loadDashboard();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  return (
    <div className="app-shell">
      <Navbar />
      <main className="admin-page">
        <div className="admin-heading">
          <div>
            <span className="eyebrow">GESTIÓN DEL ESPACIO</span>
            <h1>Panel de administración</h1>
            <p className="muted">Resumen de actividad y gestión de las cuentas de la empresa.</p>
          </div>
          <Link className="button button-quiet" to="/">← Volver al chat</Link>
        </div>

        {error && <div className="inline-alert" role="alert">{error}<button onClick={() => setError("")} aria-label="Cerrar aviso">×</button></div>}
        <section className="stats-grid" aria-label="Estadísticas">
          <article className="stat-card"><span>Usuarios</span><strong>{stats?.users ?? "—"}</strong><i>Personas registradas</i></article>
          <article className="stat-card"><span>Mensajes</span><strong>{stats?.messages ?? "—"}</strong><i>Mensajes guardados</i></article>
          <article className="stat-card"><span>En línea</span><strong>{stats?.onlineUsers ?? "—"}</strong><i>Conexiones activas</i></article>
        </section>

        <section className="admin-table-card">
          <div className="table-heading">
            <div><h2>Usuarios</h2><p>Roles y actividad de las cuentas</p></div>
            <span className="member-count">{users.length}</span>
          </div>
          {loading ? <div className="table-state">Cargando datos...</div> : (
            <div className="table-scroll">
              <table>
                <thead>
                  <tr><th>Usuario</th><th>Rol</th><th>Enviados</th><th>Recibidos</th><th>Registro</th><th>Acciones</th></tr>
                </thead>
                <tbody>
                  {users.map((person) => (
                    <tr key={person.id}>
                      <td><strong>{person.name}</strong><span>{person.email}</span></td>
                      <td><span className={`role-pill ${person.role}`}>{person.role === "admin" ? "Admin" : "Usuario"}</span></td>
                      <td>{person.messagesSent}</td>
                      <td>{person.messagesReceived}</td>
                      <td>{formatRegistrationDate(person.createdAt)}</td>
                      <td>
                        {person.id === user.id
                          ? <span className="self-label">Tu cuenta</span>
                          : <button className="delete-button" onClick={() => removeUser(person)} type="button">Eliminar</button>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {users.length === 0 && <div className="table-state">No hay usuarios registrados.</div>}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
