import { useContext } from "react";
import { AuthContext } from "../context/AuthContext.jsx";

// useContext exposa la sessió global mitjançant el hook useAuth.
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth debe usarse dentro de AuthProvider.");
  return context;
}
