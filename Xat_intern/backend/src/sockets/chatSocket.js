import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import Message from "../models/Message.js";
import User from "../models/User.js";
import { readSessionToken } from "../utils/session.js";

let io;
const userSockets = new Map();

export function getUserRoom(userId) {
  return `user:${userId}`;
}

export function getIo() {
  if (!io) {
    throw new Error("Socket.IO todavía no está inicializado.");
  }
  return io;
}

export function getOnlineUserIds() {
  return [...userSockets.keys()];
}

export function publishMessage(message) {
  const serialized = message.toObject();
  const senderId = serialized.sender._id.toString();
  const receiverId = serialized.receiver._id.toString();
  io.to(getUserRoom(receiverId)).emit("new_message", serialized);
  io.to(getUserRoom(senderId)).emit("new_message", serialized);
  return serialized;
}

function publishOnlineUsers() {
  io.emit("online_users", getOnlineUserIds());
}

export function disconnectUser(userId) {
  const sockets = userSockets.get(userId);
  if (!sockets) return;
  for (const socketId of sockets) {
    io.sockets.sockets.get(socketId)?.disconnect(true);
  }
}

export function initializeChatSocket(socketServer) {
  io = socketServer;

  io.use(async (socket, next) => {
    const token = readSessionToken(socket.handshake.headers.cookie);
    if (typeof token !== "string" || !token) {
      return next(new Error("No autorizado."));
    }

    let payload;
    try {
      payload = jwt.verify(token, process.env.JWT_SECRET);
    } catch {
      next(new Error("Token no válido o caducado."));
      return;
    }

    let user;
    try {
      user = await User.findById(payload.sub).select("_id name");
    } catch (error) {
      console.error("No se pudo validar la conexión Socket.IO:", error);
      next(new Error("No se pudo validar la conexión."));
      return;
    }

    if (!user) return next(new Error("La cuenta ya no existe."));
    socket.user = { id: user.id, name: user.name };
    next();
  });

  io.on("connection", (socket) => {
    const userId = socket.user.id;
    socket.join(getUserRoom(userId));
    if (!userSockets.has(userId)) userSockets.set(userId, new Set());
    userSockets.get(userId).add(socket.id);
    publishOnlineUsers();

    socket.on("private_message", async (payload, acknowledge) => {
      try {
        const receiverId = payload?.receiverId;
        const content = typeof payload?.content === "string" ? payload.content.trim() : "";
        if (!mongoose.isValidObjectId(receiverId) || receiverId === userId) {
          throw new Error("Destinatario no válido.");
        }
        if (!content || content.length > 2000) {
          throw new Error("El mensaje debe tener entre 1 y 2000 caracteres.");
        }
        if (!(await User.exists({ _id: receiverId }))) {
          throw new Error("El destinatario no existe.");
        }

        const message = await Message.create({
          sender: userId,
          receiver: receiverId,
          content
        });
        const completeMessage = await Message.findById(message.id)
          .populate("sender", "name")
          .populate("receiver", "name");
        const serialized = publishMessage(completeMessage);
        if (typeof acknowledge === "function") acknowledge({ ok: true, message: serialized });
      } catch (error) {
        if (typeof acknowledge === "function") {
          acknowledge({ ok: false, message: error.message || "No se pudo enviar el mensaje." });
        } else {
          socket.emit("socket_error", { message: error.message || "No se pudo enviar el mensaje." });
        }
      }
    });

    socket.on("typing", (payload) => {
      const toUserId = payload?.toUserId;
      if (mongoose.isValidObjectId(toUserId) && toUserId !== userId) {
        io.to(getUserRoom(toUserId)).emit("typing", { fromUserId: userId });
      }
    });

    socket.on("stop_typing", (payload) => {
      const toUserId = payload?.toUserId;
      if (mongoose.isValidObjectId(toUserId) && toUserId !== userId) {
        io.to(getUserRoom(toUserId)).emit("stop_typing", { fromUserId: userId });
      }
    });

    socket.on("disconnect", () => {
      const sockets = userSockets.get(userId);
      sockets?.delete(socket.id);
      if (sockets?.size === 0) userSockets.delete(userId);
      publishOnlineUsers();
    });
  });
}
