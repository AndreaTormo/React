import User from "../models/User.js";

export async function listUsers(req, res) {
  const users = await User.find({ _id: { $ne: req.user._id } })
    .select("name email role createdAt")
    .sort({ name: 1 });

  res.json({
    users: users.map((user) => ({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      createdAt: user.createdAt
    }))
  });
}
