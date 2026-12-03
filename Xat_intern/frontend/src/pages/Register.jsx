import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth.js";

export default function Register() {
  // useState gestiona les dades, l'error de validació i la càrrega del registre.
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const { user, loading, register } = useAuth();
  const navigate = useNavigate();

  if (loading) return <main className="screen-state">Comprobando sesión...</main>;
  if (user) return <Navigate to="/" replace />;

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    if (password !== confirmPassword) {
      setError("Las contraseñas no coinciden.");
      return;
    }
    setBusy(true);
    try {
      await register({ name, email, password });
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
        <span className="eyebrow">TU EQUIPO, MÁS CERCA</span>
        <h1>Crea tu cuenta</h1>
        <p className="muted">Únete al espacio de conversación de tu empresa.</p>
        <form className="form-stack" onSubmit={handleSubmit}>
          <label>Nombre<input autoComplete="name" minLength="2" maxLength="80" required value={name} onChange={(event) => setName(event.target.value)} /></label>
          <label>Email<input type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} /></label>
          <label>Contraseña<input type="password" autoComplete="new-password" minLength="8" maxLength="72" required value={password} onChange={(event) => setPassword(event.target.value)} /></label>
          <label>Confirmar contraseña<input type="password" autoComplete="new-password" minLength="8" maxLength="72" required value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} /></label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="button button-primary button-wide" disabled={busy} type="submit">
            {busy ? "Creando cuenta..." : "Crear cuenta"}
          </button>
        </form>
        <p className="auth-switch">¿Ya tienes cuenta? <Link to="/login">Inicia sesión</Link></p>
      </section>
    </main>
  );
}
