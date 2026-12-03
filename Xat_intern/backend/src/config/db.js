import mongoose from "mongoose";

export async function connectDatabase() {
  const uri = process.env.MONGO_URI;
  if (!uri) {
    throw new Error("Falta la variable MONGO_URI.");
  }

  await mongoose.connect(uri);
  console.log("MongoDB conectado.");
}
