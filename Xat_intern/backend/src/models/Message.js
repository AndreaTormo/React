import mongoose from "mongoose";

const messageSchema = new mongoose.Schema({
  sender: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },
  receiver: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },
  content: {
    type: String,
    trim: true,
    default: "",
    maxlength: 2000
  },
  imageData: {
    type: Buffer,
    select: false
  },
  imageContentType: {
    type: String,
    enum: ["image/jpeg", "image/png", "image/gif", "image/webp"]
  },
  imageSize: {
    type: Number,
    min: 1,
    max: 5 * 1024 * 1024
  },
  read: {
    type: Boolean,
    default: false
  },
  readAt: {
    type: Date,
    default: null
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

messageSchema.pre("validate", function validateMessageContent() {
  if (!this.content && !this.imageData) {
    this.invalidate("content", "El mensaje debe incluir texto o una imagen.");
  }
  if (this.imageData && (!this.imageContentType || !this.imageSize)) {
    this.invalidate("imageData", "La imagen del mensaje no está completa.");
  }
});

messageSchema.index({ sender: 1, receiver: 1, createdAt: 1 });
messageSchema.index({ receiver: 1, sender: 1, createdAt: 1 });

export default mongoose.model("Message", messageSchema);
