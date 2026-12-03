import "dotenv/config";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { connectDatabase } from "./config/db.js";
import User from "./models/User.js";

const demoUsers = [
  { name: "Administración", email: "admin@empresa.test", passwordEnv: "SEED_ADMIN_PASSWORD", role: "admin" },
  { name: "Ana García", email: "ana@empresa.test", passwordEnv: "SEED_ANA_PASSWORD", role: "user" },
  { name: "Luis Pérez", email: "luis@empresa.test", passwordEnv: "SEED_LUIS_PASSWORD", role: "user" }
];

function getDemoUsers() {
  const passwords = demoUsers.map((entry) => process.env[entry.passwordEnv]);
  for (const entry of demoUsers) {
    const password = process.env[entry.passwordEnv];
    if (!password || password.length < 12 || password.length > 72) {
      throw new Error(`${entry.passwordEnv} debe estar configurada y tener entre 12 y 72 caracteres.`);
    }
  }
  if (new Set(passwords).size !== passwords.length) {
    throw new Error("Las contraseñas de las cuentas de demostración deben ser distintas.");
  }

  return demoUsers.map((entry, index) => ({
    ...entry,
    password: passwords[index]
  }));
}

async function seed() {
  const users = getDemoUsers();
  await connectDatabase();
  for (const entry of users) {
    const existing = await User.findOne({ email: entry.email });
    const password = await bcrypt.hash(entry.password, 12);
    const { passwordEnv, ...userData } = entry;
    if (existing) {
      existing.name = entry.name;
      existing.password = password;
      await existing.save();
    } else {
      await User.create({ ...userData, password });
    }
  }

  console.log(`Seed completado: ${users.length} cuentas creadas o actualizadas; no se imprimen contraseñas.`);
}

seed()
  .catch((error) => {
    console.error("No se pudo completar el seed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
