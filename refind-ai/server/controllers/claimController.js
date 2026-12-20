import store, {
  addNotification,
  findApprovedClaimForFoundItem,
  saveStore,
} from "../config/store.js";
import {
  evaluateVerificationAnswers,
  generateVerificationQuestions,
} from "../services/verification.js";
import {
  createClaimSchema,
  updateClaimStatusSchema,
  verifyClaimSchema,
} from "../utils/validation.js";

function sanitizeClaimForResponse(claim, includeFeedback = false) {
  return {
    id: claim.id,
    match_id: claim.match_id,
    user_id: claim.user_id,
    questions: claim.questions,
    answers: claim.answers,
    ...(includeFeedback ? { ai_feedback: claim.ai_feedback } : {}),
    status: claim.status,
    finder_confirmed: claim.finder_confirmed,
    claimant_confirmed: claim.claimant_confirmed,
    created_at: claim.created_at,
  };
}

export async function createClaim(req, res, next) {
  try {
    const parsed = createClaimSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: parsed.error.errors[0]?.message || "Invalid claim request.",
      });
    }

    const { match_id } = parsed.data;
    const match = store.matches[match_id];
    if (!match) {
      return res.status(404).json({ error: "Match not found." });
    }

    const lostItem = store.items[match.lost_item_id];
    const foundItem = store.items[match.found_item_id];
    if (!lostItem || !foundItem) {
      return res.status(404).json({ error: "Matched items not found." });
    }

    if (lostItem.user_id !== req.user.id) {
      return res.status(403).json({
        error: "Only the owner of the lost-item report can submit a claim for this match.",
      });
    }
    if (foundItem.user_id === req.user.id) {
      return res.status(400).json({ error: "You cannot claim your own found-item report." });
    }
    if (foundItem.status !== "open") {
      return res.status(400).json({
        error: "This found item is no longer available for claiming.",
      });
    }

    const existingClaim = Object.values(store.claims).find(
      (c) => c.match_id === match_id && c.user_id === req.user.id
    );
    if (existingClaim) {
      return res.json({
        claim: sanitizeClaimForResponse(existingClaim),
        alreadyExists: true,
      });
    }

    if (findApprovedClaimForFoundItem(foundItem.id)) {
      return res.status(409).json({
        error: "This found item already has an approved claim.",
      });
    }

    const generated = await generateVerificationQuestions({
      item_name: foundItem.item_name,
      category: foundItem.category,
      private_details: foundItem.private_details,
    });

    const id = store.sequences.claims++;
    const claimRecord = {
      id,
      match_id,
      user_id: req.user.id,
      questions: generated.questions,
      answers: null,
      ai_feedback: null,
      status: "pending",
      finder_confirmed: false,
      claimant_confirmed: false,
      created_at: new Date().toISOString(),
    };

    store.claims[id] = claimRecord;
    saveStore();

    addNotification(
      foundItem.user_id,
      `Someone initiated a claim for your found item "${foundItem.item_name}" (${match.match_score}% match).`
    );

    return res.status(201).json({
      claim: sanitizeClaimForResponse(claimRecord),
      requiresManualVerification: generated.requiresManualVerification,
    });
  } catch (err) {
    return next(err);
  }
}

export async function getClaims(req, res, next) {
  try {
    const rows = [];

    for (const c of Object.values(store.claims)) {
      const m = store.matches[c.match_id];
      if (!m) continue;
      const li = store.items[m.lost_item_id];
      const fi = store.items[m.found_item_id];
      if (!li || !fi) continue;
      if (c.user_id !== req.user.id && fi.user_id !== req.user.id) continue;

      const cu = store.users[c.user_id];
      const fu = store.users[fi.user_id];
      const isFinder = fi.user_id === req.user.id;
      const isClaimant = c.user_id === req.user.id;
      const isApprovedOrDone = c.status === "approved" || c.status === "completed";

      rows.push({
        id: c.id,
        match_id: c.match_id,
        claimant_id: c.user_id,
        claimant_name: cu ? cu.name : "Unknown",
        questions: c.questions,
        answers: c.answers,
        ai_feedback: isFinder ? c.ai_feedback : null,
        status: c.status,
        finder_confirmed: c.finder_confirmed,
        claimant_confirmed: c.claimant_confirmed,
        created_at: c.created_at,
        match_score: m.match_score,
        match_reason: m.reason,
        lost_item_id: li.id,
        lost_item_name: li.item_name,
        lost_category: li.category,
        lost_location: li.location,
        lost_date: li.item_date,
        lost_status: li.status,
        found_item_id: fi.id,
        found_item_name: fi.item_name,
        found_user_id: fi.user_id,
        finder_id: fi.user_id,
        finder_name: fu ? fu.name : "Unknown",
        found_category: fi.category,
        found_location: fi.location,
        found_date: fi.item_date,
        found_status: fi.status,
        claimant_contact_email:
          isApprovedOrDone && isFinder && cu ? cu.email : null,
        finder_contact_email:
          isApprovedOrDone && isClaimant && fu ? fu.email : null,
      });
    }

    rows.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    return res.json({ claims: rows });
  } catch (err) {
    return next(err);
  }
}

export async function verifyClaim(req, res, next) {
  try {
    const claimId = Number(req.params.id);
    if (!Number.isInteger(claimId) || claimId <= 0) {
      return res.status(400).json({ error: "Invalid claim ID." });
    }

    const parsed = verifyClaimSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: parsed.error.errors[0]?.message || "Please provide valid answers.",
      });
    }

    const claim = store.claims[claimId];
    if (!claim) {
      return res.status(404).json({ error: "Claim not found." });
    }

    const match = store.matches[claim.match_id];
    const foundItem = match ? store.items[match.found_item_id] : null;
    if (!foundItem) {
      return res.status(404).json({ error: "Found item not found." });
    }

    if (claim.user_id !== req.user.id) {
      return res.status(403).json({ error: "Only the claimant can submit verification answers." });
    }
    if (claim.status !== "pending") {
      return res.status(400).json({ error: "This claim is no longer pending verification." });
    }

    const questions = Array.isArray(claim.questions) ? claim.questions : [];
    const { answers } = parsed.data;

    const evaluation = await evaluateVerificationAnswers(
      {
        item_name: foundItem.item_name,
        category: foundItem.category,
        private_details: foundItem.private_details,
      },
      questions,
      answers
    );

    claim.answers = answers;
    claim.ai_feedback = JSON.stringify(evaluation);
    saveStore();

    addNotification(
      foundItem.user_id,
      `Verification answers submitted for "${foundItem.item_name}". Review the AI recommendation and approve or reject the claim.`
    );

    return res.json({
      claim: sanitizeClaimForResponse(claim),
      message: "Verification answers submitted. The finder will review your claim.",
    });
  } catch (err) {
    return next(err);
  }
}

export async function updateClaimStatus(req, res, next) {
  try {
    const claimId = Number(req.params.id);
    if (!Number.isInteger(claimId) || claimId <= 0) {
      return res.status(400).json({ error: "Invalid claim ID." });
    }

    const parsed = updateClaimStatusSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: parsed.error.errors[0]?.message || "Status must be 'approved' or 'rejected'.",
      });
    }

    const { status } = parsed.data;
    const claim = store.claims[claimId];
    if (!claim) {
      return res.status(404).json({ error: "Claim not found." });
    }

    const match = store.matches[claim.match_id];
    const lostItem = match ? store.items[match.lost_item_id] : null;
    const foundItem = match ? store.items[match.found_item_id] : null;
    if (!lostItem || !foundItem) {
      return res.status(404).json({ error: "Matched items not found." });
    }

    if (foundItem.user_id !== req.user.id) {
      return res.status(403).json({ error: "Only the finder can approve or reject this claim." });
    }
    if (claim.status !== "pending") {
      return res.status(400).json({ error: "This claim has already been processed." });
    }

    if (status === "approved") {
      if (findApprovedClaimForFoundItem(foundItem.id, claimId)) {
        return res.status(409).json({
          error: "Another claim has already been approved for this found item.",
        });
      }

      claim.status = "approved";
      if (lostItem.status === "open") lostItem.status = "matched";
      if (foundItem.status === "open") foundItem.status = "matched";

      // Auto-reject competing pending claims for the same found item
      for (const other of Object.values(store.claims)) {
        if (other.id === claimId || other.status !== "pending") continue;
        const otherMatch = store.matches[other.match_id];
        if (otherMatch && otherMatch.found_item_id === foundItem.id) {
          other.status = "rejected";
          addNotification(
            other.user_id,
            `Your claim for "${foundItem.item_name}" was closed because another claim was approved.`
          );
        }
      }

      addNotification(
        claim.user_id,
        `Good news! Your claim for "${foundItem.item_name}" was approved by the finder. Coordinate handover and confirm recovery in Claims.`
      );
    } else {
      claim.status = "rejected";
      addNotification(
        claim.user_id,
        `Your claim for "${foundItem.item_name}" was rejected by the finder.`
      );
    }

    saveStore();
    return res.json({ claim: sanitizeClaimForResponse(claim, true) });
  } catch (err) {
    return next(err);
  }
}

export async function confirmRecovery(req, res, next) {
  try {
    const claimId = Number(req.params.id);
    if (!Number.isInteger(claimId) || claimId <= 0) {
      return res.status(400).json({ error: "Invalid claim ID." });
    }

    const claim = store.claims[claimId];
    if (!claim) {
      return res.status(404).json({ error: "Claim not found." });
    }

    const match = store.matches[claim.match_id];
    const lostItem = match ? store.items[match.lost_item_id] : null;
    const foundItem = match ? store.items[match.found_item_id] : null;
    if (!lostItem || !foundItem) {
      return res.status(404).json({ error: "Matched items not found." });
    }

    const isClaimant = claim.user_id === req.user.id;
    const isFinder = foundItem.user_id === req.user.id;

    if (!isClaimant && !isFinder) {
      return res.status(403).json({ error: "You are not authorized to confirm this claim." });
    }
    if (claim.status !== "approved") {
      return res.status(400).json({
        error: "Recovery can only be confirmed after the claim is approved.",
      });
    }

    if (isFinder) claim.finder_confirmed = true;
    if (isClaimant) claim.claimant_confirmed = true;

    const bothConfirmed = claim.finder_confirmed && claim.claimant_confirmed;
    if (bothConfirmed) {
      claim.status = "completed";
      lostItem.status = "recovered";
      foundItem.status = "recovered";

      addNotification(
        claim.user_id,
        `Recovery confirmed by both parties! "${foundItem.item_name}" is now marked as Recovered.`
      );
      addNotification(
        foundItem.user_id,
        `Recovery confirmed by both parties! "${foundItem.item_name}" is now marked as Recovered.`
      );
    } else {
      const otherUserId = isFinder ? claim.user_id : foundItem.user_id;
      const actorRole = isFinder ? "Finder" : "Claimant";
      addNotification(
        otherUserId,
        `${actorRole} confirmed handover for "${foundItem.item_name}". Please confirm recovery to complete the process.`
      );
    }

    saveStore();
    return res.json({
      claim: sanitizeClaimForResponse(claim),
      recovered: bothConfirmed,
    });
  } catch (err) {
    return next(err);
  }
}
