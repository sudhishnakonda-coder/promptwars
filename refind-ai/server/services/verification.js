import { generateStructuredJson } from "../config/gemini.js";
import {
  aiVerificationEvalSchema,
  aiVerificationQuestionsSchema,
} from "../utils/validation.js";

/**
 * Verification Agent: Generate 2-3 ownership verification questions from private details
 * without revealing expected answers or asking for passwords/PINs/sensitive ID numbers.
 */
export async function generateVerificationQuestions(foundItem) {
  const privateDetails = (foundItem.private_details || "").trim();

  if (privateDetails.length < 5) {
    return {
      questions: [
        "Please describe any unique marks, stickers, contents, or distinguishing features of this item that only the owner would know.",
        "Where exactly and around what time do you believe the item was lost, and what was inside or attached to it?",
      ],
      requiresManualVerification: true,
    };
  }

  const prompt = `Generate 2-3 ownership verification questions based on the private identifying details of the found item below.
Rules:
- Never reveal or hint at the expected answers in the questions.
- Do not request passwords, PINs, or sensitive identification numbers.
- If the private evidence is insufficient to verify ownership, set "requiresManualVerification" to true.

Found Item Name: ${foundItem.item_name}
Category: ${foundItem.category}
Private Identifying Details (confidential): ${privateDetails}

Return JSON in this exact format:
{
  "questions": [
    "What is the colour of the inner compartment?",
    "Describe any distinctive mark on the item."
  ],
  "requiresManualVerification": false
}`;

  return generateStructuredJson({
    contents: prompt,
    zodSchema: aiVerificationQuestionsSchema,
    temperature: 0.2,
  });
}

/**
 * Verification Agent: Evaluate claimant's answers against the found item's private details.
 * Never confirms ownership automatically; final approval must be performed by the finder.
 */
export async function evaluateVerificationAnswers(foundItem, questions, answers) {
  const privateDetails = (foundItem.private_details || "").trim();

  if (privateDetails.length < 5) {
    return {
      verificationScore: 50,
      recommendation: "NEEDS_MORE_INFO",
      feedback:
        "No specific private verification details were recorded by the finder. Manual review by the finder is required.",
    };
  }

  const qaPairs = questions.map((q, idx) => ({
    question: q,
    claimantAnswer: answers[idx] || "",
  }));

  const prompt = `Compare the claimant's answers with the confidential private item details and provide a recommendation for the finder.
Rules:
- NEVER reveal the confidential private details or expected answers in your feedback.
- Final approval must be performed by the finder; do not claim definitive ownership.
- Allowed recommendation values: "REVIEW_FOR_APPROVAL", "NEEDS_MORE_INFO", "LIKELY_MISMATCH".

Found Item: ${foundItem.item_name} (${foundItem.category})
Confidential Private Details: ${privateDetails}

Claimant Q&A:
${JSON.stringify(qaPairs, null, 2)}

Return JSON in this exact format:
{
  "verificationScore": 85,
  "recommendation": "REVIEW_FOR_APPROVAL",
  "feedback": "The answers are consistent with the available item details."
}`;

  const result = await generateStructuredJson({
    contents: prompt,
    zodSchema: aiVerificationEvalSchema,
    temperature: 0.1,
  });

  return {
    verificationScore: Math.round(result.verificationScore),
    recommendation: result.recommendation,
    feedback: result.feedback,
  };
}

