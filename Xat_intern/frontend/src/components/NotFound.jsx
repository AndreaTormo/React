import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <main className="screen-state">
      <div className="not-found-card">
        <span className="eyebrow">Error 404</span>
        <h1>Esta página no existe</h1>
        <p>Puede que el enlace esté desactualizado o que la página se haya movido.</p>
        <Link className="button button-primary" to="/">Volver al chat</Link>
      </div>
    </main>
  );
}
