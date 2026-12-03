import bcrypt from "bcryptjs";
import User from "../models/User.js";
import { createToken } from "../utils/jwt.js";
import { clearSessionCookie, setSessionCookie } from "../utils/session.js";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function publicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt
  };
}

export async function register(req, res) {
  const name = typeof req.body.name === "string" ? req.body.name.trim() : "";
  const email = typeof req.body.email === "string" ? req.body.email.trim().toLowerCase() : "";
  const password = typeof req.body.password === "string" ? req.body.password : "";

  if (name.length < 2 || name.length > 80 || !emailPattern.test(email) || email.length > 254) {
    return res.status(400).json({ message: "Introduce un nombre y un email válidos." });
  }
  if (password.length < 8 || password.length > 72) {
    return res.status(400).json({ message: "La contraseña debe tener entre 8 y 72 caracteres." });
  }
  if (await User.exists({ email })) {
    return res.status(409).json({ message: "Ya existe una cuenta con ese email." });
  }

  const user = await User.create({
    name,
    email,
    password: await bcrypt.hash(password, 12)
  });

  setSessionCookie(res, createToken(user.id));
  res.status(201).json({ user: publicUser(user) });
}

export async function login(req, res) {
  const email = typeof req.body.email === "string" ? req.body.email.trim().toLowerCase() : "";
  const password = typeof req.body.password === "string" ? req.body.password : "";

  if (!emailPattern.test(email) || !password) {
    return res.status(400).json({ message: "Email o contraseña no válidos." });
  }

  const user = await User.findOne({ email }).select("+password");
  if (!user || !(await bcrypt.compare(password, user.password))) {
    return res.status(401).json({ message: "Credenciales incorrectas." });
  }

  setSessionCookie(res, createToken(user.id));
  res.json({ user: publicUser(user) });
}

export function me(req, res) {
  res.json({ user: publicUser(req.user) });
}

export function logout(req, res) {
  clearSessionCookie(res);
  res.json({ message: "Sesión cerrada." });
}
