import { useMemo, useState } from "react";

function initials(name = "") {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
}

export default function Users({ users, onlineUsers, unread, selectedUser, onSelect, loading }) {
  const [query, setQuery] = useState("");
  const visibleUsers = useMemo(
    () => users.filter((user) => user.name.toLowerCase().includes(query.trim().toLowerCase())),
    [users, query]
  );

  return (
    <aside className="sidebar">
      <div className="sidebar-heading">
        <div>
          <span className="eyebrow">TU ESPACIO</span>
          <h1>Mensajes</h1>
        </div>
        <span className="member-count">{users.length}</span>
      </div>
      <label className="search-box">
        <span aria-hidden="true">⌕</span>
        <input aria-label="Buscar usuarios" placeholder="Buscar personas..." value={query} onChange={(event) => setQuery(event.target.value)} />
      </label>
      <div className="list-label">PERSONAS</div>
      <div className="user-list">
        {loading && <p className="list-placeholder">Cargando usuarios...</p>}
        {!loading && visibleUsers.length === 0 && (
          <p className="list-placeholder">{users.length ? "No hay coincidencias." : "Todavía no hay otros usuarios."}</p>
        )}
        {visibleUsers.map((person) => {
          const online = onlineUsers.includes(person.id);
          const unreadCount = unread[person.id] || 0;
          return (
            <button
              className={`user-row${selectedUser?.id === person.id ? " selected" : ""}`}
              key={person.id}
              onClick={() => onSelect(person)}
              type="button"
            >
              <span className="avatar">
                {initials(person.name)}
                <i className={`presence-dot${online ? " online" : ""}`} />
              </span>
              <span className="user-row-copy">
                <strong>{person.name}</strong>
                <small>{online ? "En línea" : "Desconectado"}</small>
              </span>
              {unreadCount > 0 && <span className="unread-badge">{unreadCount > 99 ? "99+" : unreadCount}</span>}
            </button>
          );
        })}
      </div>
      <div className="sidebar-footer"><span className="online-legend" /> Disponible en tiempo real</div>
    </aside>
  );
}
