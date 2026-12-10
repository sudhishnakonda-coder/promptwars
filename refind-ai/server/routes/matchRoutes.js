import express from "express";
import { findMatches, getMatches } from "../controllers/matchController.js";
import { requireAuth } from "../middleware/auth.js";
import { aiLimiter } from "../middleware/rateLimit.js";

const router = express.Router();

router.get("/", requireAuth, getMatches);
router.post("/find/:itemId", requireAuth, aiLimiter, findMatches);

export default router;

