import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth.js";

export default function Login() {
  // useState gestiona els camps, els errors i la càrrega del formulari.
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const { user, loading, sessionError, login } = useAuth();
  const navigate = useNavigate();

  if (loading) return <main className="screen-state">Comprobando sesión...</main>;
  if (user) return <Navigate to="/" replace />;

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      await login({ email, password });
      navigate("/", { replace: true });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-card">
        <Link className="brand auth-brand" to="/"><span className="brand-mark">C</span>Conecta</Link>
        <span className="eyebrow">CHAT DE EQUIPO</span>
        <h1>Qué bueno verte</h1>
        <p className="muted">Inicia sesión para continuar la conversación.</p>
        <form className="form-stack" onSubmit={handleSubmit}>
          <label>Email<input type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} /></label>
          <label>Contraseña<input type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} /></label>
          {(error || sessionError) && <p className="form-error" role="alert">{error || sessionError}</p>}
          <button className="button button-primary button-wide" disabled={busy} type="submit">
            {busy ? "Entrando..." : "Iniciar sesión"}
          </button>
        </form>
        <p className="auth-switch">¿Aún no tienes cuenta? <Link to="/register">Regístrate</Link></p>
      </section>
    </main>
  );
}
