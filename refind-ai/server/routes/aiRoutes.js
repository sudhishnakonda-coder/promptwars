import express from "express";
import {
  handleAnalyzeImage,
  handleImproveDescription,
} from "../controllers/aiController.js";
import { requireAuth } from "../middleware/auth.js";
import { aiLimiter } from "../middleware/rateLimit.js";
import { upload } from "../middleware/upload.js";

const router = express.Router();

router.post(
  "/analyze-image",
  requireAuth,
  aiLimiter,
  upload.single("image"),
  handleAnalyzeImage
);
router.post(
  "/improve-description",
  requireAuth,
  aiLimiter,
  handleImproveDescription
);

export default router;

