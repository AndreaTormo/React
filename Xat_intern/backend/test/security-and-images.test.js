import assert from "node:assert/strict";
import test from "node:test";
import { createServer } from "node:http";
import app from "../src/app.js";
import { assertJwtSecret, sessionCookieOptions } from "../src/config/security.js";
import { detectImageType, MAX_IMAGE_SIZE } from "../src/utils/image.js";
import { readSessionToken, setSessionCookie } from "../src/utils/session.js";

test("session cookie is HttpOnly, SameSite Lax, and Secure in production", () => {
  const previousEnvironment = process.env.NODE_ENV;
  process.env.NODE_ENV = "production";

  try {
    assert.deepEqual(sessionCookieOptions(), {
      httpOnly: true,
      secure: true,
      sameSite: "lax",
      path: "/",
      maxAge: 7 * 24 * 60 * 60 * 1000
    });
  } finally {
    if (previousEnvironment === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = previousEnvironment;
  }
});

test("session token is read only from the HttpOnly cookie", () => {
  assert.equal(readSessionToken("theme=dark; chat_session=jwt.token.value"), "jwt.token.value");
  assert.equal(readSessionToken("Authorization=Bearer jwt.token.value"), "");
});

test("session cookie is issued as HttpOnly", () => {
  let cookie;
  setSessionCookie({
    cookie: (...args) => {
      cookie = args;
    }
  }, "jwt.token.value");

  assert.equal(cookie[0], "chat_session");
  assert.equal(cookie[1], "jwt.token.value");
  assert.equal(cookie[2].httpOnly, true);
});

test("JWT secret must be at least 32 characters and not the example value", () => {
  assert.doesNotThrow(() => assertJwtSecret("a".repeat(32)));
  assert.throws(() => assertJwtSecret(undefined), /JWT_SECRET/);
  assert.throws(() => assertJwtSecret("too-short"), /32 caracteres/);
  assert.throws(() => assertJwtSecret("cambia_esto_por_un_secreto_seguro"), /valor de ejemplo/);
});

test("mutating API requests reject untrusted origins", async () => {
  const server = createServer(app);
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });

  try {
    const response = await fetch(`http://127.0.0.1:${server.address().port}/api/auth/logout`, {
      method: "POST",
      headers: { Origin: "https://untrusted.invalid" }
    });
    assert.equal(response.status, 403);
    assert.equal(response.headers.get("x-content-type-options"), "nosniff");
  } finally {
    await new Promise((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve());
    });
  }
});

test("login and registration each allow five requests per IP every 15 minutes", async () => {
  const server = createServer(app);
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });

  const baseUrl = `http://127.0.0.1:${server.address().port}/api/auth`;

  async function post(path) {
    return fetch(`${baseUrl}/${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{}"
    });
  }

  try {
    for (let attempt = 0; attempt < 5; attempt += 1) {
      assert.notEqual((await post("login")).status, 429);
    }
    assert.equal((await post("login")).status, 429);

    for (let attempt = 0; attempt < 5; attempt += 1) {
      assert.notEqual((await post("register")).status, 429);
    }
    assert.equal((await post("register")).status, 429);
  } finally {
    await new Promise((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve());
    });
  }
});

test("image type is detected from supported file signatures", () => {
  const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0x00]);
  const webp = Buffer.from("RIFF0000WEBP");
  const gif = Buffer.from("GIF89a");

  assert.equal(detectImageType(png)?.contentType, "image/png");
  assert.equal(detectImageType(jpeg)?.contentType, "image/jpeg");
  assert.equal(detectImageType(webp)?.contentType, "image/webp");
  assert.equal(detectImageType(gif)?.contentType, "image/gif");
  assert.equal(detectImageType(Buffer.from("<svg></svg>")), null);
  assert.equal(MAX_IMAGE_SIZE, 5 * 1024 * 1024);
});
