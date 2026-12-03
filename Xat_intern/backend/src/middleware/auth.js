import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { readSessionToken } from "../utils/session.js";

export const requireAuth = asyncHandler(async (req, res, next) => {
  const token = readSessionToken(req.headers.cookie);

  if (!token) {
    return res.status(401).json({ message: "Debes iniciar sesión." });
  }

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return res.status(401).json({ message: "La sesión ha caducado o no es válida." });
  }

  const user = await User.findById(payload.sub);
  if (!user) {
    return res.status(401).json({ message: "La cuenta ya no existe." });
  }

  req.user = user;
  next();
});
