import "dotenv/config";
import { createServer } from "node:http";
import { Server } from "socket.io";
import app from "./app.js";
import { connectDatabase } from "./config/db.js";
import { allowedOrigins, assertJwtSecret, isAllowedOrigin } from "./config/security.js";
import { initializeChatSocket } from "./sockets/chatSocket.js";

const port = Number(process.env.PORT) || 4000;

async function start() {
  assertJwtSecret(process.env.JWT_SECRET);
  await connectDatabase();

  const httpServer = createServer(app);
  const socketServer = new Server(httpServer, {
    cors: {
      origin: allowedOrigins,
      methods: ["GET", "POST", "PATCH", "DELETE"],
      credentials: true
    },
    allowRequest: (request, callback) => {
      const origin = request.headers.origin;
      callback(isAllowedOrigin(origin) ? null : "Origen no permitido.", isAllowedOrigin(origin));
    }
  });
  initializeChatSocket(socketServer);

  httpServer.listen(port, () => {
    console.log(`Servidor disponible en http://localhost:${port}`);
  });
}

start().catch((error) => {
  console.error("No se pudo iniciar el servidor:", error);
  process.exitCode = 1;
});
