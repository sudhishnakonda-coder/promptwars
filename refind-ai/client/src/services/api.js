import axios from "axios";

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

const api = axios.create({
  baseURL: "/api",
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("refind_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

/**
 * Compress an uploaded/pasted image client-side before sending to backend/PostgreSQL.
 * Keeps JPEG, PNG, or WebP format and constrains max dimensions to 1200px.
 */
export async function compressImageFile(file) {
  const allowed = ["image/jpeg", "image/png", "image/webp"];
  const outputType = allowed.includes(file.type) ? file.type : "image/jpeg";

  if (file.size <= 350 * 1024 && allowed.includes(file.type)) {
    return file;
  }

  const dataUrl = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("Failed to read image file."));
    reader.readAsDataURL(file);
  });

  const img = await new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Invalid image file."));
    image.src = dataUrl;
  });

  const maxDim = 1200;
  let { width, height } = img;
  if (width > maxDim || height > maxDim) {
    const ratio = Math.min(maxDim / width, maxDim / height);
    width = Math.round(width * ratio);
    height = Math.round(height * ratio);
  }

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  ctx.drawImage(img, 0, 0, width, height);

  const blob = await new Promise((resolve) => {
    canvas.toBlob(resolve, outputType === "image/png" ? "image/png" : outputType, 0.82);
  });

  if (!blob) return file;
  const ext = outputType === "image/png" ? "png" : outputType === "image/webp" ? "webp" : "jpg";
  return new File([blob], file.name || `upload.${ext}`, { type: outputType });
}

export default api;

