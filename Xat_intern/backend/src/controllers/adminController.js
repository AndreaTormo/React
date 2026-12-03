import mongoose from "mongoose";
import Message from "../models/Message.js";
import User from "../models/User.js";
import { disconnectUser, getOnlineUserIds } from "../sockets/chatSocket.js";

export async function getStats(req, res) {
  const [users, messages] = await Promise.all([
    User.countDocuments(),
    Message.countDocuments()
  ]);
  res.json({ users, messages, onlineUsers: getOnlineUserIds().length });
}

export async function getAdminUsers(req, res) {
  const [users, sent, received] = await Promise.all([
    User.find().select("name email role createdAt").sort({ createdAt: -1 }),
    Message.aggregate([{ $group: { _id: "$sender", count: { $sum: 1 } } }]),
    Message.aggregate([{ $group: { _id: "$receiver", count: { $sum: 1 } } }])
  ]);
  const sentCounts = new Map(sent.map((item) => [item._id.toString(), item.count]));
  const receivedCounts = new Map(received.map((item) => [item._id.toString(), item.count]));

  res.json({
    users: users.map((user) => ({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      createdAt: user.createdAt,
      messagesSent: sentCounts.get(user.id) || 0,
      messagesReceived: receivedCounts.get(user.id) || 0
    }))
  });
}

export async function deleteAdminUser(req, res) {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ message: "Identificador de usuario no válido." });
  }
  if (id === req.user.id) {
    return res.status(400).json({ message: "No puedes eliminar tu propia cuenta." });
  }

  const user = await User.findById(id);
  if (!user) {
    return res.status(404).json({ message: "El usuario no existe." });
  }

  await Message.deleteMany({ $or: [{ sender: id }, { receiver: id }] });
  await user.deleteOne();
  disconnectUser(id);
  res.json({ message: "Usuario eliminado correctamente." });
}
