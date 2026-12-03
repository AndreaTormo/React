import { Navigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth.js";

export default function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <main className="screen-state">Comprobando sesión...</main>;
  return user ? children : <Navigate to="/login" replace />;
}
