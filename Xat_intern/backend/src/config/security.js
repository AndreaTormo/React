export const allowedOrigins = (process.env.CLIENT_URL || "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

const exampleJwtSecret = "cambia_esto_por_un_secreto_seguro";

export function assertJwtSecret(secret) {
  if (typeof secret !== "string" || secret.length < 32 || secret === exampleJwtSecret) {
    throw new Error("JWT_SECRET debe tener al menos 32 caracteres y no puede ser el valor de ejemplo.");
  }
}

export const sessionCookieName = "chat_session";

export function sessionCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 7 * 24 * 60 * 60 * 1000
  };
}

export function isAllowedOrigin(origin) {
  return !origin || allowedOrigins.includes(origin);
}
