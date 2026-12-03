import { Router } from "express";
import {
  deleteAdminUser,
  getAdminUsers,
  getStats
} from "../controllers/adminController.js";
import { requireAuth } from "../middleware/auth.js";
import { requireAdmin } from "../middleware/isAdmin.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const router = Router();
router.use(requireAuth, requireAdmin);
router.get("/stats", asyncHandler(getStats));
router.get("/users", asyncHandler(getAdminUsers));
router.delete("/users/:id", asyncHandler(deleteAdminUser));

export default router;
