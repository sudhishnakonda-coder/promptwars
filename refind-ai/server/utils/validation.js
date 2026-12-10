import { z } from "zod";

export const ITEM_CATEGORIES = [
  "Electronics",
  "ID Cards",
  "Wallets and Bags",
  "Books and Stationery",
  "Keys",
  "Clothing",
  "Accessories",
  "Documents",
  "Others",
];

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(100),
  email: z.string().trim().email("Invalid email address").max(255).toLowerCase(),
  password: z.string().min(6, "Password must be at least 6 characters").max(128),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Invalid email address").max(255).toLowerCase(),
  password: z.string().min(1, "Password is required").max(128),
});

export const createItemSchema = z.object({
  item_name: z.string().trim().min(2, "Item name must be at least 2 characters").max(100),
  report_type: z.enum(["lost", "found"]),
  category: z.enum(ITEM_CATEGORIES, {
    errorMap: () => ({ message: "Please select a valid category" }),
  }),
  description: z.string().trim().min(5, "Description must be at least 5 characters").max(2000),
  location: z.string().trim().min(2, "Location must be at least 2 characters").max(200),
  item_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format"),
  private_details: z.string().trim().max(2000).optional().nullable(),
  ai_analysis: z.any().optional().nullable(),
});

export const updateItemSchema = z.object({
  item_name: z.string().trim().min(2).max(100).optional(),
  category: z.enum(ITEM_CATEGORIES).optional(),
  description: z.string().trim().min(5).max(2000).optional(),
  location: z.string().trim().min(2).max(200).optional(),
  item_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  private_details: z.string().trim().max(2000).optional().nullable(),
});

export const improveDescriptionSchema = z.object({
  item_name: z.string().trim().max(100).optional().default(""),
  category: z.string().trim().max(50).optional().default(""),
  description: z.string().trim().min(3, "Enter a short draft description first").max(2000),
  location: z.string().trim().max(200).optional().default(""),
});

export const createClaimSchema = z.object({
  match_id: z.coerce.number().int().positive("Valid match_id is required"),
});

export const verifyClaimSchema = z.object({
  answers: z
    .array(z.string().trim().min(1, "Each answer must be non-empty").max(1000))
    .min(1, "At least one answer is required")
    .max(5),
});

export const updateClaimStatusSchema = z.object({
  status: z.enum(["approved", "rejected"]),
});

// Zod schemas for validating Gemini AI JSON outputs
export const aiImageAnalysisSchema = z.object({
  itemName: z.string().min(1).max(100),
  category: z.enum(ITEM_CATEGORIES).catch("Others"),
  color: z.string().min(1).max(100),
  features: z.array(z.string().min(1).max(200)).max(15),
  description: z.string().min(1).max(2000),
  suggestions: z.array(z.string().min(1).max(300)).max(10).optional().default([]),
});

export const aiImproveDescriptionSchema = z.object({
  improvedDescription: z.string().min(1).max(2000),
  suggestions: z.array(z.string().min(1).max(300)).max(10).default([]),
});

export const aiMatchResultSchema = z.object({
  matchScore: z.number().min(0).max(100),
  isMatch: z.boolean(),
  reason: z.string().min(1).max(1000),
});

export const aiVerificationQuestionsSchema = z.object({
  questions: z.array(z.string().min(1).max(500)).min(1).max(5),
  requiresManualVerification: z.boolean().optional().default(false),
});

export const aiVerificationEvalSchema = z.object({
  verificationScore: z.number().min(0).max(100),
  recommendation: z.enum(["REVIEW_FOR_APPROVAL", "NEEDS_MORE_INFO", "LIKELY_MISMATCH"]),
  feedback: z.string().min(1).max(1500),
});

