import mongoose from "mongoose";
import Message from "../models/Message.js";
import User from "../models/User.js";
import { getIo, getUserRoom, publishMessage } from "../sockets/chatSocket.js";
import { detectImageType } from "../utils/image.js";

function validObjectId(id) {
  return mongoose.isValidObjectId(id);
}

export async function getConversation(req, res) {
  const { userId } = req.params;
  if (!validObjectId(userId)) {
    return res.status(400).json({ message: "Identificador de usuario no válido." });
  }
  if (userId === req.user.id) {
    return res.status(400).json({ message: "No puedes abrir una conversación contigo mismo." });
  }
  if (!(await User.exists({ _id: userId }))) {
    return res.status(404).json({ message: "El usuario no existe." });
  }

  const messages = await Message.find({
    $or: [
      { sender: req.user._id, receiver: userId },
      { sender: userId, receiver: req.user._id }
    ]
  })
    .populate("sender", "name")
    .populate("receiver", "name")
    .sort({ createdAt: 1 });

  res.json({ messages });
}

export async function sendImage(req, res) {
  const { userId } = req.params;
  if (!validObjectId(userId)) {
    return res.status(400).json({ message: "Identificador de usuario no válido." });
  }
  if (userId === req.user.id) {
    return res.status(400).json({ message: "No puedes enviarte una imagen a ti mismo." });
  }
  if (!(await User.exists({ _id: userId }))) {
    return res.status(404).json({ message: "El usuario no existe." });
  }
  if (!req.file) {
    return res.status(400).json({ message: "Selecciona una imagen para enviar." });
  }

  const content = typeof req.body.content === "string" ? req.body.content.trim() : "";
  if (req.body.content !== undefined && typeof req.body.content !== "string") {
    return res.status(400).json({ message: "El texto de la imagen no es válido." });
  }
  if (content.length > 2000) {
    return res.status(400).json({ message: "El texto no puede superar los 2000 caracteres." });
  }

  const imageType = detectImageType(req.file.buffer);
  if (!imageType || req.file.mimetype !== imageType.contentType) {
    return res.status(415).json({ message: "Formato de imagen no admitido. Usa PNG, JPEG, GIF o WebP." });
  }

  const message = await Message.create({
    sender: req.user._id,
    receiver: userId,
    content,
    imageData: req.file.buffer,
    imageContentType: imageType.contentType,
    imageSize: req.file.size
  });
  const completeMessage = await Message.findById(message.id)
    .populate("sender", "name")
    .populate("receiver", "name");
  const serialized = publishMessage(completeMessage);
  res.status(201).json({ message: serialized });
}

export async function getMessageImage(req, res) {
  const { messageId } = req.params;
  if (!validObjectId(messageId)) {
    return res.status(400).json({ message: "Identificador de mensaje no válido." });
  }

  const message = await Message.findById(messageId).select("+imageData");
  if (
    !message ||
    !message.imageData ||
    (!message.sender.equals(req.user._id) && !message.receiver.equals(req.user._id))
  ) {
    return res.status(404).json({ message: "La imagen no existe." });
  }

  res.set({
    "Content-Type": message.imageContentType,
    "Content-Length": message.imageSize,
    "Content-Disposition": "inline",
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff"
  });
  res.send(Buffer.from(message.imageData));
}

export async function markConversationRead(req, res) {
  const { userId } = req.params;
  if (!validObjectId(userId)) {
    return res.status(400).json({ message: "Identificador de usuario no válido." });
  }

  const readAt = new Date();
  const unread = await Message.find({
    sender: userId,
    receiver: req.user._id,
    read: false
  }).select("_id");
  const ids = unread.map((message) => message.id);

  if (ids.length > 0) {
    await Message.updateMany(
      { _id: { $in: ids } },
      { $set: { read: true, readAt } }
    );
    const io = getIo();
    const readEvent = {
      userId: req.user.id,
      messageIds: ids,
      readAt
    };
    io.to(getUserRoom(userId)).emit("messages_read", readEvent);
    io.to(getUserRoom(req.user.id)).emit("messages_read", {
      ...readEvent,
      counterpartId: userId
    });
  }

  res.json({ messageIds: ids, readAt });
}

export async function getUnreadCounts(req, res) {
  const counts = await Message.aggregate([
    { $match: { receiver: req.user._id, read: false } },
    { $group: { _id: "$sender", count: { $sum: 1 } } }
  ]);
  res.json({
    unread: counts.map((item) => ({ senderId: item._id.toString(), count: item.count }))
  });
}
