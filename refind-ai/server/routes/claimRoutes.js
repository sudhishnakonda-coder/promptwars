import express from "express";
import {
  confirmRecovery,
  createClaim,
  getClaims,
  updateClaimStatus,
  verifyClaim,
} from "../controllers/claimController.js";
import { requireAuth } from "../middleware/auth.js";
import { aiLimiter } from "../middleware/rateLimit.js";

const router = express.Router();

router.post("/", requireAuth, aiLimiter, createClaim);
router.get("/", requireAuth, getClaims);
router.post("/:id/verify", requireAuth, aiLimiter, verifyClaim);
router.patch("/:id/status", requireAuth, updateClaimStatus);
router.post("/:id/confirm", requireAuth, confirmRecovery);

export default router;

