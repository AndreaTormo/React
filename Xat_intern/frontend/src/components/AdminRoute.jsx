import { Navigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth.js";

export default function AdminRoute({ children }) {
  const { user } = useAuth();
  return user?.role === "admin" ? children : <Navigate to="/" replace />;
}
