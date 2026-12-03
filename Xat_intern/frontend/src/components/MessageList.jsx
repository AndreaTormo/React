import { useEffect, useRef } from "react";
import { getApiUrl } from "../services/api.js";
import { formatChatDay, formatChatTime } from "../utils/date.js";

export default function MessageList({ messages, currentUserId, loading }) {
  // useRef apunta al final de la llista per a desplaçar-la en arribar missatges.
  const bottomRef = useRef(null);

  // useEffect manté visible l'últim missatge després de carregar o rebre contingut.
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages]);

  if (loading) return <div className="conversation-state">Cargando conversación...</div>;
  if (messages.length === 0) {
    return (
      <div className="conversation-state empty-conversation">
        <span className="empty-icon">✦</span>
        <strong>Esta conversación empieza aquí</strong>
        <span>Envía un mensaje para saludar.</span>
      </div>
    );
  }

  let previousDay = "";
  return (
    <div className="message-list" aria-live="polite">
      {messages.map((message) => {
        const own = (message.sender?._id || message.sender) === currentUserId;
        const currentDay = new Date(message.createdAt).toDateString();
        const showDay = currentDay !== previousDay;
        previousDay = currentDay;
        return (
          <div key={message._id}>
            {showDay && <div className="day-separator"><span>{formatChatDay(message.createdAt)}</span></div>}
            <div className={`message-row${own ? " own" : ""}`}>
              <div className="message-bubble">
                {message.imageContentType && (
                  <img
                    className="message-image"
                    src={`${getApiUrl()}/messages/${message._id}/image`}
                    alt="Imagen adjunta"
                    loading="lazy"
                  />
                )}
                {message.content && <p>{message.content}</p>}
                <div className="message-meta">
                  <time dateTime={message.createdAt}>{formatChatTime(message.createdAt)}</time>
                  {own && <span className={`read-mark${message.read ? " read" : ""}`} aria-label={message.read ? "Visto" : "Enviado"}>{message.read ? "✓✓" : "✓"}</span>}
                </div>
              </div>
            </div>
          </div>
        );
      })}
      <div ref={bottomRef} />
    </div>
  );
}
