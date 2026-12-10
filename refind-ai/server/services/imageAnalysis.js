import { generateStructuredJson } from "../config/gemini.js";
import {
  aiImageAnalysisSchema,
  aiImproveDescriptionSchema,
  ITEM_CATEGORIES,
} from "../utils/validation.js";

/**
 * Image Analysis Agent: Analyses an uploaded photograph and extracts structured details.
 */
export async function analyzeItemImage(imageBuffer, mimeType) {
  const base64Data = imageBuffer.toString("base64");

  const prompt = `Analyse the uploaded item photograph and identify its name, category, colour, visible characteristics, and description.
Valid categories are strictly: ${ITEM_CATEGORIES.join(", ")}.
Do not invent details that are not clearly visible in the photograph.
Do not request passwords, PINs, or sensitive identification numbers.

Return JSON in this exact format:
{
  "itemName": "Black Backpack",
  "category": "Wallets and Bags",
  "color": "Black",
  "features": ["Two compartments", "Silver zipper"],
  "description": "A black backpack with two compartments and silver zippers.",
  "suggestions": ["Mention where and when you lost or found it."]
}`;

  const contents = [
    {
      role: "user",
      parts: [
        {
          inlineData: {
            data: base64Data,
            mimeType,
          },
        },
        { text: prompt },
      ],
    },
  ];

  return generateStructuredJson({
    contents,
    zodSchema: aiImageAnalysisSchema,
    temperature: 0.2,
  });
}

/**
 * Image Analysis Agent helper: Improves a user's written item description without inventing facts.
 */
export async function improveItemDescription({ item_name, category, description, location }) {
  const prompt = `Improve the clarity and usefulness of this lost/found item report description using ONLY the facts provided below.
Do NOT invent any colours, brands, marks, or details not stated by the user.
Also provide 2-3 helpful suggestions for extra non-sensitive details the user could add to improve matching (never ask for passwords, PINs, or sensitive ID numbers).

Item Name: ${item_name || "Not specified"}
Category: ${category || "Not specified"}
Location: ${location || "Not specified"}
Draft Description: ${description}

Return JSON in this exact format:
{
  "improvedDescription": "Clear, concise improved description...",
  "suggestions": ["Suggestion 1", "Suggestion 2"]
}`;

  return generateStructuredJson({
    contents: prompt,
    zodSchema: aiImproveDescriptionSchema,
    temperature: 0.2,
  });
}

