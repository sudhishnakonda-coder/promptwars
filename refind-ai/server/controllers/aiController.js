import { validateUploadedImage } from "../middleware/upload.js";
import { analyzeItemImage, improveItemDescription } from "../services/imageAnalysis.js";
import { improveDescriptionSchema } from "../utils/validation.js";

export async function handleAnalyzeImage(req, res, next) {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "Please upload or paste an image first." });
    }

    const imageInfo = validateUploadedImage(req.file);
    const analysis = await analyzeItemImage(imageInfo.buffer, imageInfo.mimeType);

    return res.json({ analysis });
  } catch (err) {
    return next(err);
  }
}

export async function handleImproveDescription(req, res, next) {
  try {
    const parsed = improveDescriptionSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: parsed.error.errors[0]?.message || "Invalid description input.",
      });
    }

    const result = await improveItemDescription(parsed.data);
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}

