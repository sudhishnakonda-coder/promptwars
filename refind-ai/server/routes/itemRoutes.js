import express from "express";
import {
  createItem,
  deleteItem,
  getDashboardStats,
  getItemById,
  getItemImage,
  getItems,
  getMyItems,
  updateItem,
} from "../controllers/itemController.js";
import { optionalAuth, requireAuth } from "../middleware/auth.js";
import { upload } from "../middleware/upload.js";

const router = express.Router();

router.post("/", requireAuth, upload.single("image"), createItem);
router.get("/", requireAuth, getItems);
router.get("/dashboard-stats", requireAuth, getDashboardStats);
router.get("/my-items", requireAuth, getMyItems);
router.get("/:id", requireAuth, getItemById);
router.put("/:id", requireAuth, updateItem);
router.delete("/:id", requireAuth, deleteItem);
router.get("/:id/image", optionalAuth, getItemImage);

export default router;

