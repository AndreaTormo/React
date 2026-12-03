import { Router } from "express";
import {
  getConversation,
  getMessageImage,
  getUnreadCounts,
  markConversationRead,
  sendImage
} from "../controllers/messageController.js";
import { requireAuth } from "../middleware/auth.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { receiveImage } from "../middleware/imageUpload.js";

const router = Router();
router.use(requireAuth);
router.get("/unread/count", asyncHandler(getUnreadCounts));
router.patch("/read/:userId", asyncHandler(markConversationRead));
router.post("/:userId/image", receiveImage, asyncHandler(sendImage));
router.get("/:messageId/image", asyncHandler(getMessageImage));
router.get("/:userId", asyncHandler(getConversation));

export default router;
