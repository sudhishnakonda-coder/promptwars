import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_FILE = process.env.VERCEL
  ? "/tmp/refind-store.json"
  : path.resolve(__dirname, "../data/store.json");

const defaultData = {
  users: {},
  usersByEmail: {},
  items: {},
  matches: {},
  claims: {},
  notifications: {},
  sequences: {
    users: 1,
    items: 1,
    matches: 1,
    claims: 1,
    notifications: 1,
  },
};

function loadStore() {
  try {
    if (!fs.existsSync(DATA_FILE)) {
      return structuredClone(defaultData);
    }
    const raw = fs.readFileSync(DATA_FILE, "utf-8");
    const parsed = JSON.parse(raw);

    // Restore Buffer objects for item images
    if (parsed.items) {
      for (const item of Object.values(parsed.items)) {
        if (typeof item.image_data === "string" && item.image_data.length > 0) {
          item.image_data = Buffer.from(item.image_data, "base64");
        } else {
          item.image_data = null;
        }
      }
    }

    return {
      ...structuredClone(defaultData),
      ...parsed,
      sequences: {
        ...defaultData.sequences,
        ...(parsed.sequences || {}),
      },
    };
  } catch {
    return structuredClone(defaultData);
  }
}

/**
 * JavaScript object store for ReFind AI (persisted to local JSON file).
 */
const store = loadStore();

export function saveStore() {
  try {
    const dir = path.dirname(DATA_FILE);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    const serializable = {
      ...store,
      items: Object.fromEntries(
        Object.entries(store.items).map(([k, item]) => [
          k,
          {
            ...item,
            image_data: Buffer.isBuffer(item.image_data)
              ? item.image_data.toString("base64")
              : null,
          },
        ])
      ),
    };
    fs.writeFileSync(DATA_FILE, JSON.stringify(serializable));
  } catch (err) {
    console.error("Failed to persist store:", err.message);
  }
}

export function toPublicItem(item) {
  const reporter = store.users[item.user_id];
  return {
    id: item.id,
    user_id: item.user_id,
    reporter_name: reporter ? reporter.name : "Unknown",
    item_name: item.item_name,
    report_type: item.report_type,
    category: item.category,
    description: item.description,
    location: item.location,
    item_date: item.item_date,
    has_image: Boolean(item.image_data),
    image_mime_type: item.image_mime_type || null,
    has_private_details: Boolean(
      item.private_details && item.private_details.trim().length > 0
    ),
    ai_analysis: item.ai_analysis || null,
    status: item.status,
    created_at: item.created_at,
  };
}

export function addNotification(userId, message) {
  const id = store.sequences.notifications++;
  const notification = {
    id,
    user_id: userId,
    message,
    is_read: false,
    created_at: new Date().toISOString(),
  };
  store.notifications[id] = notification;
  saveStore();
  return notification;
}

export function findApprovedClaimForFoundItem(foundItemId, excludeClaimId = null) {
  return Object.values(store.claims).find((claim) => {
    if (excludeClaimId !== null && claim.id === excludeClaimId) return false;
    if (claim.status !== "approved" && claim.status !== "completed") return false;
    const match = store.matches[claim.match_id];
    return match && match.found_item_id === foundItemId;
  });
}

export default store;
