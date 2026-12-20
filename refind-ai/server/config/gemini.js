import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, "../.env") });
dotenv.config({ path: path.resolve(__dirname, "../../.env") });

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

export const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash";

export const SYSTEM_PROMPT = `You are ReFind AI, an intelligent Lost & Found Assistant.

Your responsibilities are to:
- Analyse item photographs.
- Identify visible item characteristics.
- Generate accurate descriptions.
- Compare lost and found items.
- Identify potential matches.
- Generate ownership verification questions.
- Evaluate ownership verification answers.

Do not invent item details.
Do not expose private ownership information.
Do not request passwords, PINs, or sensitive identification numbers.
Do not confirm ownership automatically.
Always return structured JSON responses when requested.`;

/**
 * Invoke Gemini with structured JSON output and validate against a Zod schema.
 */
export async function generateStructuredJson({ contents, zodSchema, temperature = 0.2 }) {
  if (!process.env.GEMINI_API_KEY) {
    const err = new Error("GEMINI_API_KEY is not configured on the server.");
    err.status = 503;
    throw err;
  }

  const response = await ai.models.generateContent({
    model: GEMINI_MODEL,
    contents,
    config: {
      systemInstruction: SYSTEM_PROMPT,
      responseMimeType: "application/json",
      temperature,
    },
  });

  const rawText = response.text;
  if (!rawText) {
    throw new Error("Gemini returned an empty response.");
  }

  let parsed;
  try {
    const cleaned = rawText
      .trim()
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/\s*```$/i, "");
    parsed = JSON.parse(cleaned);
  } catch {
    throw new Error("Gemini response was not valid JSON.");
  }

  const validation = zodSchema.safeParse(parsed);
  if (!validation.success) {
    throw new Error(`AI response failed schema validation: ${validation.error.message}`);
  }

  return validation.data;
}

export default ai;

