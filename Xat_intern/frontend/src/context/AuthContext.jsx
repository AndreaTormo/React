import { createContext, useEffect, useMemo, useState } from "react";
import { apiFetch } from "../services/api.js";
import { disconnectChatSocket } from "../services/socket.js";

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sessionError, setSessionError] = useState("");

  useEffect(() => {
    let active = true;
    async function restoreSession() {
      localStorage.removeItem("chat_token");
      try {
        const result = await apiFetch("/auth/me");
        if (active) {
          setUser(result.user);
          setSessionError("");
        }
      } catch (error) {
        if (active && error.status !== 401) {
          setSessionError(error.message);
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    restoreSession();
    return () => {
      active = false;
    };
  }, []);

  async function login(credentials) {
    const result = await apiFetch("/auth/login", {
      method: "POST",
      body: JSON.stringify(credentials)
    });
    setUser(result.user);
    setSessionError("");
    return result.user;
  }

  async function register(details) {
    const result = await apiFetch("/auth/register", {
      method: "POST",
      body: JSON.stringify(details)
    });
    setUser(result.user);
    setSessionError("");
    return result.user;
  }

  async function logout() {
    await apiFetch("/auth/logout", { method: "POST" });
    disconnectChatSocket();
    setUser(null);
    setLoading(false);
    setSessionError("");
  }

  const value = useMemo(
    () => ({ user, loading, sessionError, login, logout, register }),
    [user, loading, sessionError]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

