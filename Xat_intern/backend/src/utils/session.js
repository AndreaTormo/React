import { sessionCookieName, sessionCookieOptions } from "../config/security.js";

export function readSessionToken(cookieHeader = "") {
  for (const cookie of cookieHeader.split(";")) {
    const separator = cookie.indexOf("=");
    if (separator < 0) continue;
    if (cookie.slice(0, separator).trim() === sessionCookieName) {
      return cookie.slice(separator + 1).trim();
    }
  }
  return "";
}

export function setSessionCookie(res, token) {
  res.cookie(sessionCookieName, token, sessionCookieOptions());
}

export function clearSessionCookie(res) {
  const { maxAge, ...options } = sessionCookieOptions();
  res.clearCookie(sessionCookieName, options);
}
