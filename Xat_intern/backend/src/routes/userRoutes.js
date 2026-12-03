import { Router } from "express";
import { listUsers } from "../controllers/userController.js";
import { requireAuth } from "../middleware/auth.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const router = Router();
router.get("/", requireAuth, asyncHandler(listUsers));

export default router;
