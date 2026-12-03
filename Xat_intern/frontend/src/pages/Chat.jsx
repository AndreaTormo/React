import { useEffect, useReducer, useRef, useState } from "react";
import Navbar from "../components/Navbar.jsx";
import Users from "../components/Users.jsx";
import MessageList from "../components/MessageList.jsx";
import MessageInput from "../components/MessageInput.jsx";
import { useAuth } from "../hooks/useAuth.js";
import { chatReducer, initialChatState } from "../reducers/chatReducer.js";
import { apiFetch } from "../services/api.js";
import { getChatSocket } from "../services/socket.js";

function initials(name = "") {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
}

export default function Chat() {
  // useReducer concentra els canvis d'usuaris, missatges, presència i no llegits.
  const [state, dispatch] = useReducer(chatReducer, initialChatState);
  const [socketStatus, setSocketStatus] = useState("connecting");
  const [typingUser, setTypingUser] = useState(null);
  const [pageError, setPageError] = useState("");
  const { user } = useAuth();
  const selectedRef = useRef(state.selectedUser);
  const typingTimerRef = useRef(null);
  selectedRef.current = state.selectedUser;

  useEffect(() => {
    let active = true;
    async function loadSidebar() {
      try {
        const [userResult, unreadResult] = await Promise.all([
          apiFetch("/users"),
          apiFetch("/messages/unread/count")
        ]);
        if (!active) return;
        dispatch({ type: "SET_USERS", users: userResult.users });
        for (const item of unreadResult.unread) {
          dispatch({ type: "SET_UNREAD", senderId: item.senderId, count: item.count });
        }
      } catch (error) {
        if (active) {
          setPageError(error.message);
          dispatch({ type: "SET_USERS", users: [] });
        }
      }
    }
    loadSidebar();
    return () => {
      active = false;
    };
  }, [user.id]);

  useEffect(() => {
    const socket = getChatSocket();
    async function syncAfterConnect() {
      try {
        const selected = selectedRef.current;
        if (selected) {
          const [history, readResult] = await Promise.all([
            apiFetch(`/messages/${selected.id}`),
            apiFetch(`/messages/read/${selected.id}`, { method: "PATCH" })
          ]);
          if (selectedRef.current?.id === selected.id) {
            dispatch({ type: "SET_MESSAGES", messages: history.messages });
            dispatch({
              type: "MARK_READ",
              messageIds: readResult.messageIds,
              readAt: readResult.readAt,
              senderId: selected.id
            });
          }
        }
        const result = await apiFetch("/messages/unread/count");
        for (const item of result.unread) {
          dispatch({ type: "SET_UNREAD", senderId: item.senderId, count: item.count });
        }
      } catch (error) {
        setPageError(error.message);
      }
    }
    const handleConnect = () => {
      setSocketStatus("connected");
      syncAfterConnect();
    };
    const handleDisconnect = () => setSocketStatus("disconnected");
    const handleConnectError = () => setSocketStatus("disconnected");
    const handleOnlineUsers = (userIds) => dispatch({ type: "SET_ONLINE", userIds });
    const handleNewMessage = (message) => {
      dispatch({ type: "ADD_MESSAGE", message, currentUserId: user.id });
      const selectedId = selectedRef.current?.id;
      const senderId = message.sender?._id;
      const receiverId = message.receiver?._id;
      const belongsToSelected =
        selectedId &&
        ((senderId === selectedId && receiverId === user.id) ||
          (senderId === user.id && receiverId === selectedId));
      if (belongsToSelected && senderId !== user.id) {
        dispatch({
          type: "MARK_READ",
          messageIds: [message._id],
          readAt: new Date(),
          senderId
        });
        apiFetch(`/messages/read/${selectedId}`, { method: "PATCH" })
          .then((result) => dispatch({
            type: "MARK_READ",
            messageIds: result.messageIds,
            readAt: result.readAt,
            senderId: selectedId
          }))
          .catch((error) => setPageError(error.message));
      }
    };
    const handleMessagesRead = (payload) => dispatch({
      type: "MARK_READ",
      messageIds: payload.messageIds,
      readAt: payload.readAt,
      senderId: payload.counterpartId
    });
    const handleTyping = ({ fromUserId }) => {
      if (selectedRef.current?.id === fromUserId) {
        setTypingUser(fromUserId);
        window.clearTimeout(typingTimerRef.current);
        typingTimerRef.current = window.setTimeout(() => setTypingUser(null), 3000);
      }
    };
    const handleStopTyping = ({ fromUserId }) => {
      if (selectedRef.current?.id === fromUserId) {
        window.clearTimeout(typingTimerRef.current);
        setTypingUser(null);
      }
    };
    const handleSocketError = ({ message }) => setPageError(message);

    socket.on("connect", handleConnect);
    socket.on("disconnect", handleDisconnect);
    socket.on("connect_error", handleConnectError);
    socket.on("online_users", handleOnlineUsers);
    socket.on("new_message", handleNewMessage);
    socket.on("messages_read", handleMessagesRead);
    socket.on("typing", handleTyping);
    socket.on("stop_typing", handleStopTyping);
    socket.on("socket_error", handleSocketError);
    socket.connect();

    return () => {
      socket.off("connect", handleConnect);
      socket.off("disconnect", handleDisconnect);
      socket.off("connect_error", handleConnectError);
      socket.off("online_users", handleOnlineUsers);
      socket.off("new_message", handleNewMessage);
      socket.off("messages_read", handleMessagesRead);
      socket.off("typing", handleTyping);
      socket.off("stop_typing", handleStopTyping);
      socket.off("socket_error", handleSocketError);
      window.clearTimeout(typingTimerRef.current);
      socket.disconnect();
    };
  }, [user.id]);

  // useEffect obri l'historial en triar una persona i marca els missatges com llegits.
  useEffect(() => {
    const selected = state.selectedUser;
    if (!selected) return undefined;
    let active = true;
    window.clearTimeout(typingTimerRef.current);
    setTypingUser(null);

    async function loadConversation() {
      try {
        const result = await apiFetch(`/messages/${selected.id}`);
        if (!active) return;
        dispatch({ type: "SET_MESSAGES", messages: result.messages });
        const readResult = await apiFetch(`/messages/read/${selected.id}`, { method: "PATCH" });
        if (active) {
          dispatch({
            type: "MARK_READ",
            messageIds: readResult.messageIds,
            readAt: readResult.readAt,
            senderId: selected.id
          });
        }
      } catch (error) {
        if (active) {
          setPageError(error.message);
          dispatch({ type: "SET_MESSAGES", messages: [] });
        }
      }
    }

    loadConversation();
    return () => {
      active = false;
    };
  }, [state.selectedUser?.id]);

  function selectUser(person) {
    setPageError("");
    if (state.selectedUser?.id === person.id) return;
    dispatch({ type: "SELECT_USER", user: person });
  }

  async function sendMessage({ content, image }) {
    if (image) {
      const formData = new FormData();
      formData.append("image", image);
      formData.append("content", content);
      await apiFetch(`/messages/${state.selectedUser.id}/image`, {
        method: "POST",
        body: formData
      });
      return;
    }

    await new Promise((resolve, reject) => {
      const socket = getChatSocket();
      if (!socket.connected) {
        reject(new Error("No hay conexión con el chat. Se intentará reconectar automáticamente."));
        return;
      }
      socket.emit("private_message", {
        receiverId: state.selectedUser.id,
        content
      }, (result) => {
        if (result?.ok) resolve();
        else reject(new Error(result?.message || "No se pudo enviar el mensaje."));
      });
    });
  }

  function sendTyping(eventName) {
    if (state.selectedUser) {
      getChatSocket().emit(eventName, { toUserId: state.selectedUser.id });
    }
  }

  const selected = state.selectedUser;
  return (
    <div className="app-shell">
      <Navbar />
      <main className={`chat-layout${selected ? " conversation-open" : ""}`}>
        <Users
          users={state.users}
          onlineUsers={state.onlineUsers}
          unread={state.unread}
          selectedUser={selected}
          onSelect={selectUser}
          loading={state.loadingUsers}
        />
        <section className="conversation-panel">
          {!selected ? (
            <div className="welcome-panel">
              <div className="welcome-illustration"><span>✦</span><i /><b /></div>
              <h2>Las buenas ideas empiezan hablando</h2>
              <p>Selecciona un usuario para empezar una conversación privada.</p>
            </div>
          ) : (
            <>
              <header className="conversation-header">
                <button className="back-button" type="button" aria-label="Volver a la lista" onClick={() => dispatch({ type: "SELECT_USER", user: null })}>←</button>
                <span className="avatar avatar-small">
                  {initials(selected.name)}
                  <i className={`presence-dot${state.onlineUsers.includes(selected.id) ? " online" : ""}`} />
                </span>
                <div className="conversation-person">
                  <strong>{selected.name}</strong>
                  <span>{state.onlineUsers.includes(selected.id) ? "En línea" : "Desconectado"}</span>
                </div>
                <div className={`connection-status ${socketStatus}`}>
                  <i />
                  {socketStatus === "connected" ? "Conectado" : socketStatus === "connecting" ? "Conectando..." : "Reconectando..."}
                </div>
              </header>
              {pageError && <div className="inline-alert" role="alert">{pageError}<button onClick={() => setPageError("")} aria-label="Cerrar aviso">×</button></div>}
              <MessageList messages={state.messages} currentUserId={user.id} loading={state.loadingMessages} />
              <div className="typing-indicator" aria-live="polite">
                {typingUser === selected.id ? `${selected.name} está escribiendo...` : "\u00a0"}
              </div>
              <MessageInput
                disabled={socketStatus !== "connected"}
                onSend={sendMessage}
                onTyping={() => sendTyping("typing")}
                onStopTyping={() => sendTyping("stop_typing")}
              />
            </>
          )}
          {!selected && pageError && <div className="toast-error" role="alert">{pageError}</div>}
        </section>
      </main>
    </div>
  );
}
