import store, { saveStore, toPublicItem } from "../config/store.js";
import { validateUploadedImage } from "../middleware/upload.js";
import { analyzeItemImage } from "../services/imageAnalysis.js";
import { findMatchesForItem } from "../services/matching.js";
import {
  aiImageAnalysisSchema,
  createItemSchema,
  updateItemSchema,
} from "../utils/validation.js";

export async function createItem(req, res, next) {
  try {
    const parsed = createItemSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: parsed.error.errors[0]?.message || "Invalid item report data.",
      });
    }

    const {
      item_name,
      report_type,
      category,
      description,
      location,
      item_date,
      private_details,
      ai_analysis: rawAiAnalysis,
    } = parsed.data;

    let imageInfo = null;
    if (req.file) {
      imageInfo = validateUploadedImage(req.file);
    }

    let parsedAiAnalysis = null;
    if (rawAiAnalysis) {
      try {
        const candidate =
          typeof rawAiAnalysis === "string" ? JSON.parse(rawAiAnalysis) : rawAiAnalysis;
        const checked = aiImageAnalysisSchema.safeParse(candidate);
        if (checked.success) {
          parsedAiAnalysis = checked.data;
        }
      } catch {
        // Ignore malformed optional client ai_analysis
      }
    }

    let aiWarning = null;
    if (imageInfo && !parsedAiAnalysis) {
      try {
        parsedAiAnalysis = await analyzeItemImage(imageInfo.buffer, imageInfo.mimeType);
      } catch (err) {
        aiWarning = `AI image analysis skipped: ${err.message}`;
      }
    }

    const id = store.sequences.items++;
    const itemRecord = {
      id,
      user_id: req.user.id,
      item_name,
      report_type,
      category,
      description,
      location,
      item_date,
      image_data: imageInfo ? imageInfo.buffer : null,
      image_mime_type: imageInfo ? imageInfo.mimeType : null,
      private_details:
        report_type === "found" && private_details ? private_details : null,
      ai_analysis: parsedAiAnalysis,
      status: "open",
      created_at: new Date().toISOString(),
    };

    store.items[id] = itemRecord;
    saveStore();

    let matches = [];
    try {
      matches = await findMatchesForItem(id);
    } catch (err) {
      aiWarning = aiWarning
        ? `${aiWarning} | AI matching skipped: ${err.message}`
        : `AI matching skipped: ${err.message}`;
    }

    return res.status(201).json({
      item: toPublicItem(store.items[id]),
      matchesFound: matches.length,
      matches,
      aiWarning,
    });
  } catch (err) {
    return next(err);
  }
}

export async function getItems(req, res, next) {
  try {
    const { report_type, category, status, search } = req.query;
    const searchLower =
      search && typeof search === "string" ? search.trim().toLowerCase() : "";

    const items = Object.values(store.items)
      .filter((item) => {
        if ((report_type === "lost" || report_type === "found") && item.report_type !== report_type) {
          return false;
        }
        if (category && item.category !== category) {
          return false;
        }
        if (
          (status === "open" || status === "matched" || status === "recovered") &&
          item.status !== status
        ) {
          return false;
        }
        if (searchLower) {
          const hay = `${item.item_name} ${item.description} ${item.location}`.toLowerCase();
          if (!hay.includes(searchLower)) return false;
        }
        return true;
      })
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
      .slice(0, 100)
      .map(toPublicItem);

    return res.json({ items });
  } catch (err) {
    return next(err);
  }
}

export async function getDashboardStats(req, res, next) {
  try {
    const allItems = Object.values(store.items);
    const allMatches = Object.values(store.matches);

    const computeUserStats = (uid) => {
      const userItems = allItems.filter((i) => i.user_id === uid);
      const userItemIds = new Set(userItems.map((i) => i.id));
      const reportedCount = userItems.length;
      const foundCount = userItems.filter((i) => i.report_type === "found").length;
      const returnedCount = userItems.filter((i) => i.status === "recovered").length;
      const matchesCount = allMatches.filter(
        (m) => userItemIds.has(m.lost_item_id) || userItemIds.has(m.found_item_id)
      ).length;
      const hasAiAnalysis = userItems.some((i) => Boolean(i.ai_analysis));
      const karmaPoints =
        reportedCount * 20 + foundCount * 15 + matchesCount * 25 + returnedCount * 100;
      return {
        uid,
        reportedCount,
        foundCount,
        returnedCount,
        matchesCount,
        hasAiAnalysis,
        karmaPoints,
      };
    };

    const leaderboard = Object.keys(store.users)
      .map((id) => computeUserStats(Number(id)))
      .sort((a, b) => b.karmaPoints - a.karmaPoints || b.reportedCount - a.reportedCount);

    const myIdx = leaderboard.findIndex((entry) => entry.uid === req.user.id);
    const myStats = myIdx >= 0 ? leaderboard[myIdx] : computeUserStats(req.user.id);
    const campusRank = myIdx >= 0 ? myIdx + 1 : 1;

    return res.json({
      karmaPoints: myStats.karmaPoints,
      reportedCount: myStats.reportedCount,
      returnedCount: myStats.returnedCount,
      campusRank,
      achievements: {
        firstRescue: myStats.reportedCount >= 1 || myStats.returnedCount >= 1,
        sharpEyes: myStats.matchesCount >= 1 || myStats.hasAiAnalysis,
        legendary: myStats.returnedCount >= 1 || myStats.karmaPoints >= 300,
      },
      totals: {
        lostItems: allItems.filter((i) => i.report_type === "lost").length,
        foundItems: allItems.filter((i) => i.report_type === "found").length,
        potentialMatches: allMatches.filter((m) => {
          const li = store.items[m.lost_item_id];
          const fi = store.items[m.found_item_id];
          return (
            (li && li.user_id === req.user.id) ||
            (fi && fi.user_id === req.user.id)
          );
        }).length,
        recoveredItems: allItems.filter((i) => i.status === "recovered").length,
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function getMyItems(req, res, next) {
  try {
    const items = Object.values(store.items)
      .filter((item) => item.user_id === req.user.id)
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
      .map(toPublicItem);

    return res.json({ items });
  } catch (err) {
    return next(err);
  }
}

export async function getItemById(req, res, next) {
  try {
    const itemId = Number(req.params.id);
    if (!Number.isInteger(itemId) || itemId <= 0) {
      return res.status(400).json({ error: "Invalid item ID." });
    }

    const item = store.items[itemId];
    if (!item) {
      return res.status(404).json({ error: "Item not found." });
    }

    return res.json({ item: toPublicItem(item) });
  } catch (err) {
    return next(err);
  }
}

export async function updateItem(req, res, next) {
  try {
    const itemId = Number(req.params.id);
    if (!Number.isInteger(itemId) || itemId <= 0) {
      return res.status(400).json({ error: "Invalid item ID." });
    }

    const item = store.items[itemId];
    if (!item) {
      return res.status(404).json({ error: "Item not found." });
    }
    if (item.user_id !== req.user.id) {
      return res.status(403).json({ error: "You can only edit your own reports." });
    }

    const parsed = updateItemSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: parsed.error.errors[0]?.message || "Invalid update fields.",
      });
    }

    const data = parsed.data;
    item.item_name = data.item_name ?? item.item_name;
    item.category = data.category ?? item.category;
    item.description = data.description ?? item.description;
    item.location = data.location ?? item.location;
    item.item_date = data.item_date ?? item.item_date;
    item.private_details =
      item.report_type === "found"
        ? data.private_details !== undefined
          ? data.private_details
          : item.private_details
        : null;

    saveStore();
    return res.json({ item: toPublicItem(item) });
  } catch (err) {
    return next(err);
  }
}

export async function deleteItem(req, res, next) {
  try {
    const itemId = Number(req.params.id);
    if (!Number.isInteger(itemId) || itemId <= 0) {
      return res.status(400).json({ error: "Invalid item ID." });
    }

    const item = store.items[itemId];
    if (!item) {
      return res.status(404).json({ error: "Item not found." });
    }
    if (item.user_id !== req.user.id) {
      return res.status(403).json({ error: "You can only delete your own reports." });
    }

    // Cascade delete dependent matches and claims
    const matchIdsToDelete = new Set();
    for (const match of Object.values(store.matches)) {
      if (match.lost_item_id === itemId || match.found_item_id === itemId) {
        matchIdsToDelete.add(match.id);
        delete store.matches[match.id];
      }
    }
    for (const claim of Object.values(store.claims)) {
      if (matchIdsToDelete.has(claim.match_id)) {
        delete store.claims[claim.id];
      }
    }

    delete store.items[itemId];
    saveStore();
    return res.json({ message: "Report deleted successfully." });
  } catch (err) {
    return next(err);
  }
}

export async function getItemImage(req, res, next) {
  try {
    const itemId = Number(req.params.id);
    if (!Number.isInteger(itemId) || itemId <= 0) {
      return res.status(400).json({ error: "Invalid item ID." });
    }

    const item = store.items[itemId];
    if (!item || !item.image_data) {
      return res.status(404).json({ error: "Image not found." });
    }

    if (item.category === "ID Cards") {
      if (!req.user || req.user.id !== item.user_id) {
        return res.status(403).json({
          error: "Sensitive ID card photographs cannot be displayed publicly.",
        });
      }
    }

    res.setHeader("Content-Type", item.image_mime_type || "image/jpeg");
    res.setHeader("Cache-Control", "private, max-age=300");
    return res.send(item.image_data);
  } catch (err) {
    return next(err);
  }
}
