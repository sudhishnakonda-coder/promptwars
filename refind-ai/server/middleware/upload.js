import multer from "multer";

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB
const ALLOWED_MIME_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

const storage = multer.memoryStorage();

export const upload = multer({
  storage,
  limits: {
    fileSize: MAX_FILE_SIZE,
  },
  fileFilter: (req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      const err = new Error("Only JPEG, PNG, and WebP images are allowed.");
      err.status = 400;
      return cb(err);
    }
    return cb(null, true);
  },
});

/**
 * Inspect magic bytes to verify actual image file contents.
 * Returns normalized MIME type or null if invalid.
 */
export function detectImageMimeType(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) {
    return null;
  }

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return "image/jpeg";
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return "image/png";
  }

  // WebP: "RIFF" .... "WEBP"
  const riff = buffer.subarray(0, 4).toString("ascii");
  const webp = buffer.subarray(8, 12).toString("ascii");
  if (riff === "RIFF" && webp === "WEBP") {
    return "image/webp";
  }

  return null;
}

export function validateUploadedImage(file) {
  if (!file) return null;
  if (file.size > MAX_FILE_SIZE) {
    const err = new Error("Image size must not exceed 5 MB.");
    err.status = 400;
    throw err;
  }
  const detectedMime = detectImageMimeType(file.buffer);
  if (!detectedMime) {
    const err = new Error("Invalid image file contents. Only real JPEG, PNG, and WebP files are allowed.");
    err.status = 400;
    throw err;
  }
  return {
    buffer: file.buffer,
    mimeType: detectedMime,
  };
}

