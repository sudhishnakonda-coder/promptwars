import store from "../config/store.js";
import { findMatchesForItem } from "../services/matching.js";

export async function getMatches(req, res, next) {
  try {
    const rows = [];

    for (const m of Object.values(store.matches)) {
      const li = store.items[m.lost_item_id];
      const fi = store.items[m.found_item_id];
      if (!li || !fi) continue;
      if (li.user_id !== req.user.id && fi.user_id !== req.user.id) continue;

      const lu = store.users[li.user_id];
      const fu = store.users[fi.user_id];
      const myClaim = Object.values(store.claims).find(
        (c) => c.match_id === m.id && c.user_id === req.user.id
      );

      rows.push({
        id: m.id,
        lost_item_id: m.lost_item_id,
        found_item_id: m.found_item_id,
        match_score: m.match_score,
        reason: m.reason,
        created_at: m.created_at,
        lost_user_id: li.user_id,
        lost_user_name: lu ? lu.name : "Unknown",
        lost_item_name: li.item_name,
        lost_category: li.category,
        lost_description: li.description,
        lost_location: li.location,
        lost_date: li.item_date,
        lost_status: li.status,
        lost_has_image: Boolean(li.image_data),
        found_user_id: fi.user_id,
        found_user_name: fu ? fu.name : "Unknown",
        found_item_name: fi.item_name,
        found_category: fi.category,
        found_description: fi.description,
        found_location: fi.location,
        found_date: fi.item_date,
        found_status: fi.status,
        found_has_image: Boolean(fi.image_data),
        my_claim_id: myClaim ? myClaim.id : null,
        my_claim_status: myClaim ? myClaim.status : null,
      });
    }

    rows.sort((a, b) => {
      if (b.match_score !== a.match_score) return b.match_score - a.match_score;
      return new Date(b.created_at) - new Date(a.created_at);
    });

    return res.json({ matches: rows });
  } catch (err) {
    return next(err);
  }
}

export async function findMatches(req, res, next) {
  try {
    const itemId = Number(req.params.itemId);
    if (!Number.isInteger(itemId) || itemId <= 0) {
      return res.status(400).json({ error: "Invalid item ID." });
    }

    const item = store.items[itemId];
    if (!item) {
      return res.status(404).json({ error: "Item not found." });
    }
    if (item.user_id !== req.user.id) {
      return res.status(403).json({ error: "You can only run matching on your own reports." });
    }
    if (item.status !== "open") {
      return res.status(400).json({ error: "Matching is only available for open reports." });
    }

    const matches = await findMatchesForItem(itemId);
    return res.json({
      matchesFound: matches.length,
      matches,
    });
  } catch (err) {
    return next(err);
  }
}
