export function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== "admin") {
    return res.status(403).json({ message: "Se requiere una cuenta de administrador." });
  }

  next();
}
