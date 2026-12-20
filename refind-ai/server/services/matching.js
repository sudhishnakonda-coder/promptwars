import store, { addNotification, saveStore } from "../config/store.js";
import { generateStructuredJson } from "../config/gemini.js";
import { aiMatchResultSchema } from "../utils/validation.js";

/**
 * Compare one lost item and one found item using Gemini AI.
 */
export async function compareItems(lostItem, foundItem) {
  const parts = [];

  const lostSummary = {
    itemName: lostItem.item_name,
    category: lostItem.category,
    description: lostItem.description,
    location: lostItem.location,
    date: lostItem.item_date,
    visualAnalysis: lostItem.ai_analysis || null,
  };

  const foundSummary = {
    itemName: foundItem.item_name,
    category: foundItem.category,
    description: foundItem.description,
    location: foundItem.location,
    date: foundItem.item_date,
    visualAnalysis: foundItem.ai_analysis || null,
  };

  if (lostItem.image_data && lostItem.image_mime_type) {
    parts.push({ text: "Photo of the LOST item:" });
    parts.push({
      inlineData: {
        data: lostItem.image_data.toString("base64"),
        mimeType: lostItem.image_mime_type,
      },
    });
  }

  if (foundItem.image_data && foundItem.image_mime_type) {
    parts.push({ text: "Photo of the FOUND item:" });
    parts.push({
      inlineData: {
        data: foundItem.image_data.toString("base64"),
        mimeType: foundItem.image_mime_type,
      },
    });
  }

  const prompt = `Compare the lost-item report with the found-item report using their descriptions, images or extracted visual features, category, location, and date.
Note: A found item date is usually on or after the lost item date. A match score indicates similarity, not proof of ownership.
Classifications:
- 85-100: High match
- 70-84: Medium match
- Below 70: Low match

Lost Item Report:
${JSON.stringify(lostSummary, null, 2)}

Found Item Report:
${JSON.stringify(foundSummary, null, 2)}

Return JSON in this exact format:
{
  "matchScore": 90,
  "isMatch": true,
  "reason": "Both items have similar colours, descriptions and locations."
}`;

  parts.push({ text: prompt });

  const result = await generateStructuredJson({
    contents: [{ role: "user", parts }],
    zodSchema: aiMatchResultSchema,
    temperature: 0.1,
  });

  return {
    matchScore: Math.round(result.matchScore),
    isMatch: result.isMatch,
    reason: result.reason,
  };
}

/**
 * Matching Agent: Compares a target open item against open opposite-type reports,
 * stores match results in JS objects, and notifies both users when matchScore >= 70.
 */
export async function findMatchesForItem(itemId) {
  const targetItem = store.items[itemId];
  if (!targetItem || targetItem.status !== "open") {
    return [];
  }

  const oppositeType = targetItem.report_type === "lost" ? "found" : "lost";

  const candidates = Object.values(store.items)
    .filter(
      (item) =>
        item.report_type === oppositeType &&
        item.status === "open" &&
        item.user_id !== targetItem.user_id
    )
    .sort((a, b) => {
      const aSame = a.category === targetItem.category ? 0 : 1;
      const bSame = b.category === targetItem.category ? 0 : 1;
      if (aSame !== bSame) return aSame - bSame;
      return new Date(b.created_at) - new Date(a.created_at);
    })
    .slice(0, 12);

  const createdMatches = [];

  for (const candidate of candidates) {
    const lostItem = targetItem.report_type === "lost" ? targetItem : candidate;
    const foundItem = targetItem.report_type === "found" ? targetItem : candidate;

    const existing = Object.values(store.matches).find(
      (m) => m.lost_item_id === lostItem.id && m.found_item_id === foundItem.id
    );
    if (existing) {
      continue;
    }

    const comparison = await compareItems(lostItem, foundItem);

    if (comparison.matchScore >= 40) {
      const id = store.sequences.matches++;
      const savedMatch = {
        id,
        lost_item_id: lostItem.id,
        found_item_id: foundItem.id,
        match_score: comparison.matchScore,
        reason: comparison.reason,
        created_at: new Date().toISOString(),
      };
      store.matches[id] = savedMatch;
      saveStore();
      createdMatches.push(savedMatch);

      if (comparison.matchScore >= 70) {
        addNotification(
          lostItem.user_id,
          `Potential match (${comparison.matchScore}%) found for your lost item "${lostItem.item_name}"! Check AI Matches to review and claim.`
        );
        addNotification(
          foundItem.user_id,
          `Potential match (${comparison.matchScore}%) detected for the "${foundItem.item_name}" you found.`
        );
      }
    }
  }

  return createdMatches;
}
