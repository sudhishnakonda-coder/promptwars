/**
 * In-memory JavaScript object store for ReFind AI.
 * Stores users, items (including image Buffers), matches, claims, and notifications.
 */
const store = {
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
