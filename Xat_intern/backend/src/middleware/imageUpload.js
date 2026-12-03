import multer from "multer";
import { MAX_IMAGE_SIZE } from "../utils/image.js";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_IMAGE_SIZE,
    files: 1,
    fields: 1,
    fieldSize: 8000,
    parts: 2
  }
});

export function receiveImage(req, res, next) {
  upload.single("image")(req, res, (error) => {
    if (!error) return next();
    if (error instanceof multer.MulterError) {
      if (error.code === "LIMIT_FILE_SIZE") {
        return res.status(413).json({ message: "La imagen no puede superar los 5 MB." });
      }
      return res.status(400).json({ message: "La solicitud de imagen no es válida." });
    }
    next(error);
  });
}
