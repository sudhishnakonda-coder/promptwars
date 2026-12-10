import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Camera,
  Loader2,
  Lock,
  MapPin,
  Medal,
  Search,
  Sparkles,
  Trash2,
  Trophy,
  X,
  Zap,
} from "lucide-react";
import ItemImage from "../components/ItemImage";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import api, { ITEM_CATEGORIES } from "../services/api";

function getKarmaTier(points) {
  if (points >= 300) {
    return {
      title: "Campus Guardian",
      nextTitle: null,
      remaining: 0,
      progressPct: 100,
    };
  }
  if (points >= 250) {
    return {
      title: "Campus Hero",
      nextTitle: "Campus Guardian",
      remaining: 300 - points,
      progressPct: Math.round((points / 300) * 100),
    };
  }
  if (points >= 100) {
    return {
      title: "Campus Helper",
      nextTitle: "Campus Hero",
      remaining: 250 - points,
      progressPct: Math.round((points / 250) * 100),
    };
  }
  return {
    title: "Campus Explorer",
    nextTitle: "Campus Hero",
    remaining: 250 - points,
    progressPct: Math.max(8, Math.round((points / 250) * 100)),
  };
}

export default function DashboardPage() {
  const { user, refreshUnreadCount } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [items, setItems] = useState([]);
  const [stats, setStats] = useState({
    karmaPoints: 0,
    reportedCount: 0,
    returnedCount: 0,
    campusRank: 1,
    achievements: { firstRescue: false, sharpEyes: false, legendary: false },
    totals: {
      lostItems: 0,
      foundItems: 0,
      potentialMatches: 0,
      recoveredItems: 0,
    },
  });
  const [loading, setLoading] = useState(true);

  // Quick Post state
  const [quickName, setQuickName] = useState("");
  const [quickLocation, setQuickLocation] = useState("");
  const [quickDescription, setQuickDescription] = useState("");
  const [quickCategory, setQuickCategory] = useState(ITEM_CATEGORIES[0]);
  const [quickType, setQuickType] = useState("lost");
  const [posting, setPosting] = useState(false);

  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedItemModal, setSelectedItemModal] = useState(null);

  const loadDashboard = useCallback(async () => {
    try {
      const [itemsRes, statsRes] = await Promise.all([
        api.get("/items"),
        api.get("/items/dashboard-stats"),
      ]);
      setItems(itemsRes.data.items || []);
      if (statsRes.data) {
        setStats(statsRes.data);
      }
    } catch {
      showToast("Failed to load dashboard data.", "error");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleQuickPost = async (e) => {
    e.preventDefault();
    if (!quickName.trim() || !quickLocation.trim() || quickDescription.trim().length < 5) {
      showToast("Enter item name, location, and description (min 5 chars).", "error");
      return;
    }

    setPosting(true);
    try {
      const formData = new FormData();
      formData.append("item_name", quickName.trim());
      formData.append("report_type", quickType);
      formData.append("category", quickCategory);
      formData.append("description", quickDescription.trim());
      formData.append("location", quickLocation.trim());
      formData.append("item_date", new Date().toISOString().slice(0, 10));

      const res = await api.post("/items", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      setQuickName("");
      setQuickLocation("");
      setQuickDescription("");
      await loadDashboard();
      await refreshUnreadCount();

      if (res.data.matchesFound > 0) {
        showToast(
          `Posted! AI found ${res.data.matchesFound} potential match(es).`,
          "success"
        );
      } else {
        showToast("Item posted to Campus Recovery!", "success");
      }
    } catch (err) {
      showToast(err.response?.data?.error || "Failed to post item.", "error");
    } finally {
      setPosting(false);
    }
  };

  const handleRemoveItem = async (itemId) => {
    try {
      await api.delete(`/items/${itemId}`);
      showToast("Item removed.", "success");
      await loadDashboard();
    } catch (err) {
      showToast(err.response?.data?.error || "Could not remove item.", "error");
    }
  };

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (selectedCategory !== "all" && item.category !== selectedCategory) {
        return false;
      }
      if (q) {
        const hay = `${item.item_name} ${item.location} ${item.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, searchQuery, selectedCategory]);

  const tier = getKarmaTier(stats.karmaPoints);

  return (
    <div className="space-y-8 text-slate-100">
      {/* Top Row: Campus Recovery Karma Card + Platform Summary */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Campus Recovery Hero Card (Screenshot 1 aesthetic) */}
        <section className="xl:col-span-5 bg-[#12172D]/95 border border-[#242D52] rounded-3xl p-5 sm:p-6 shadow-2xl">
          <div className="flex items-center justify-between mb-4">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wider uppercase text-indigo-300">
              <Sparkles className="w-3.5 h-3.5 text-purple-400" />
              CAMPUS RECOVERY
            </span>
            <span className="inline-flex items-center gap-1 text-sm font-bold text-amber-400">
              <Zap className="w-4 h-4 fill-amber-400" />
              {stats.karmaPoints} KP
            </span>
          </div>

          <div className="bg-[#19203C] border border-[#2A3561] rounded-2xl p-5 text-center">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-purple-500/20 to-blue-500/20 border border-purple-400/30 flex items-center justify-center mx-auto mb-3 text-2xl">
              🦸
            </div>
            <h1 className="text-xl font-bold text-white">
              You&apos;re a {tier.title}!
            </h1>
            <p className="text-xs text-slate-300 mt-1">
              Small actions. Extraordinary impact.
            </p>
            <p className="text-2xl font-extrabold text-amber-400 mt-3">
              {stats.karmaPoints} Karma Points
            </p>

            <div className="w-full h-2.5 bg-[#263056] rounded-full overflow-hidden mt-3">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#8B5CF6] to-[#A855F7] transition-all duration-500"
                style={{ width: `${tier.progressPct}%` }}
              />
            </div>

            <p className="text-xs text-slate-400 mt-2">
              {tier.nextTitle
                ? `${tier.remaining} more points to unlock ${tier.nextTitle}`
                : "Top Campus Guardian tier unlocked!"}
            </p>
          </div>

          {/* 3 Metric Boxes */}
          <div className="grid grid-cols-3 gap-3 mt-4">
            <div className="bg-[#19203C] border border-[#273158] rounded-2xl py-3.5 px-2 text-center">
              <p className="text-xl font-bold text-white">{stats.reportedCount}</p>
              <p className="text-xs text-slate-400 mt-0.5">Reported</p>
            </div>
            <div className="bg-[#19203C] border border-[#273158] rounded-2xl py-3.5 px-2 text-center">
              <p className="text-xl font-bold text-white">{stats.returnedCount}</p>
              <p className="text-xs text-slate-400 mt-0.5">Returned</p>
            </div>
            <div className="bg-[#19203C] border border-[#273158] rounded-2xl py-3.5 px-2 text-center">
              <p className="text-xl font-bold text-white">{stats.campusRank}</p>
              <p className="text-xs text-slate-400 mt-0.5">Campus rank</p>
            </div>
          </div>

          {/* Achievements */}
          <div className="mt-5">
            <h2 className="text-sm font-semibold text-white mb-3">
              Your achievements
            </h2>
            <div className="grid grid-cols-3 gap-3">
              <div
                className={`rounded-2xl p-3 text-center border ${
                  stats.achievements.firstRescue
                    ? "bg-[#19203C] border-amber-400/40"
                    : "bg-[#151B33] border-[#242D52] opacity-65"
                }`}
              >
                <Medal className="w-6 h-6 text-amber-400 mx-auto mb-1.5" />
                <p className="text-xs font-medium text-slate-200">First Rescue</p>
              </div>

              <div
                className={`rounded-2xl p-3 text-center border ${
                  stats.achievements.sharpEyes
                    ? "bg-[#19203C] border-sky-400/40"
                    : "bg-[#151B33] border-[#242D52] opacity-65"
                }`}
              >
                <Search className="w-6 h-6 text-sky-400 mx-auto mb-1.5" />
                <p className="text-xs font-medium text-slate-200">Sharp Eyes</p>
              </div>

              <div
                className={`rounded-2xl p-3 text-center border ${
                  stats.achievements.legendary
                    ? "bg-[#19203C] border-purple-400/40"
                    : "bg-[#151B33] border-[#242D52] opacity-65"
                }`}
              >
                {stats.achievements.legendary ? (
                  <Trophy className="w-6 h-6 text-purple-400 mx-auto mb-1.5" />
                ) : (
                  <Lock className="w-6 h-6 text-amber-400 mx-auto mb-1.5" />
                )}
                <p className="text-xs font-medium text-slate-200">Legendary</p>
              </div>
            </div>
          </div>

          <Link
            to="/report-found"
            className="mt-5 w-full flex items-center justify-center gap-2 py-3 px-4 rounded-2xl bg-gradient-to-r from-[#7C3AED] to-[#8B5CF6] hover:from-[#6D28D9] hover:to-[#7C3AED] text-white font-semibold text-sm shadow-lg shadow-purple-900/30 transition-all"
          >
            <Camera className="w-4 h-4" />
            Snap &amp; Earn Karma
          </Link>
          <p className="text-xs text-slate-400 text-center mt-2">
            One photo could save someone&apos;s day.
          </p>
        </section>

        {/* Right Side: Quick Actions + 4 Stat Cards + Quick Post + Search + Cards Grid (Screenshot 2) */}
        <section className="xl:col-span-7 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-white">
                Welcome back, {user?.name}
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Quick-post an item, search campus reports, or run full Gemini AI photo matching.
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <Link
                to="/report-lost"
                className="px-4 py-2 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white text-xs font-semibold transition-colors"
              >
                + Report Lost Item
              </Link>
              <Link
                to="/report-found"
                className="px-4 py-2 rounded-xl bg-[#10B981] hover:bg-emerald-600 text-white text-xs font-semibold transition-colors"
              >
                + Report Found Item
              </Link>
            </div>
          </div>

          {/* 4 Stat Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-[#141A30] border border-[#242D52] rounded-2xl p-3.5">
              <p className="text-[11px] uppercase tracking-wider text-slate-400">
                Lost Items
              </p>
              <p className="text-xl font-bold text-white mt-1">
                {loading ? "—" : stats.totals.lostItems}
              </p>
            </div>
            <div className="bg-[#141A30] border border-[#242D52] rounded-2xl p-3.5">
              <p className="text-[11px] uppercase tracking-wider text-slate-400">
                Found Items
              </p>
              <p className="text-xl font-bold text-white mt-1">
                {loading ? "—" : stats.totals.foundItems}
              </p>
            </div>
            <div className="bg-[#141A30] border border-[#242D52] rounded-2xl p-3.5">
              <p className="text-[11px] uppercase tracking-wider text-slate-400">
                Potential Matches
              </p>
              <p className="text-xl font-bold text-amber-400 mt-1">
                {loading ? "—" : stats.totals.potentialMatches}
              </p>
            </div>
            <div className="bg-[#141A30] border border-[#242D52] rounded-2xl p-3.5">
              <p className="text-[11px] uppercase tracking-wider text-slate-400">
                Recovered Items
              </p>
              <p className="text-xl font-bold text-[#10B981] mt-1">
                {loading ? "—" : stats.totals.recoveredItems}
              </p>
            </div>
          </div>

          {/* Quick Post Bar (Screenshot 2) */}
          <form
            onSubmit={handleQuickPost}
            className="bg-[#1B223E]/90 border border-[#2B355E] rounded-2xl p-4 shadow-lg space-y-3"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              <input
                type="text"
                value={quickName}
                onChange={(e) => setQuickName(e.target.value)}
                placeholder="Item name"
                className="px-3.5 py-2 rounded-xl bg-[#343E5C]/80 border border-[#455175] text-white placeholder-slate-300 text-sm focus:outline-none focus:border-purple-400"
              />
              <input
                type="text"
                value={quickLocation}
                onChange={(e) => setQuickLocation(e.target.value)}
                placeholder="Where lost/found?"
                className="px-3.5 py-2 rounded-xl bg-[#343E5C]/80 border border-[#455175] text-white placeholder-slate-300 text-sm focus:outline-none focus:border-purple-400"
              />
              <input
                type="text"
                value={quickDescription}
                onChange={(e) => setQuickDescription(e.target.value)}
                placeholder="Details or Contact note"
                className="px-3.5 py-2 rounded-xl bg-[#343E5C]/80 border border-[#455175] text-white placeholder-slate-300 text-sm focus:outline-none focus:border-purple-400"
              />
              <select
                value={quickCategory}
                onChange={(e) => setQuickCategory(e.target.value)}
                className="px-3.5 py-2 rounded-xl bg-[#0B0F1E] border border-[#2B355E] text-white text-sm focus:outline-none focus:border-purple-400"
              >
                {ITEM_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <select
                value={quickType}
                onChange={(e) => setQuickType(e.target.value)}
                className="px-4 py-2 rounded-xl bg-[#0B0F1E] border border-[#2B355E] text-white text-sm min-w-[140px] focus:outline-none focus:border-purple-400"
              >
                <option value="lost">Lost</option>
                <option value="found">Found</option>
              </select>
              <button
                type="submit"
                disabled={posting}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-[#8B5CF6] hover:bg-[#7C3AED] disabled:opacity-60 text-white text-sm font-semibold transition-colors"
              >
                {posting && <Loader2 className="w-4 h-4 animate-spin" />}
                {posting ? "Posting..." : "Post"}
              </button>
              <span className="text-xs text-slate-400 ml-auto">
                Need to attach a photo? Use{" "}
                <Link to="/report-found" className="text-purple-300 hover:underline">
                  Full Report Form
                </Link>
              </span>
            </div>
          </form>

          {/* Search & Category Filter Bars (Screenshot 2) */}
          <div className="space-y-2.5">
            <div className="relative">
              <Search className="w-4 h-4 text-sky-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search item name..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#090D1A] border border-[#242D52] text-white placeholder-slate-400 text-sm focus:outline-none focus:border-purple-400"
              />
            </div>

            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl bg-[#090D1A] border border-[#242D52] text-white text-sm focus:outline-none focus:border-purple-400"
            >
              <option value="all">All Categories</option>
              {ITEM_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </section>
      </div>

      {/* 3-Column Item Cards Grid (Screenshot 2) */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-white">
            Recent Campus Reports ({filteredItems.length})
          </h2>
          <Link to="/matches" className="text-xs font-semibold text-purple-300 hover:underline">
            View AI Matches →
          </Link>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12 text-slate-400 gap-2">
            <Loader2 className="w-5 h-5 animate-spin text-purple-400" />
            Loading items...
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="bg-[#141A30] border border-[#242D52] rounded-2xl p-10 text-center text-slate-400 text-sm">
            No matching items reported yet. Use Quick Post above or Report Lost/Found Item!
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredItems.map((item) => {
              const isOwner = user?.id === item.user_id;
              return (
                <div
                  key={item.id}
                  className="bg-[#141A30]/95 border border-[#252E52] rounded-2xl p-5 flex flex-col justify-between gap-4 shadow-md hover:border-[#3A4678] transition-colors"
                >
                  <div className="space-y-2.5">
                    {item.has_image && (
                      <ItemImage
                        itemId={item.id}
                        hasImage={item.has_image}
                        category={item.category}
                        ownerId={item.user_id}
                        alt={item.item_name}
                        className="w-full h-36 object-cover rounded-xl"
                      />
                    )}
                    <div>
                      <h3 className="text-base font-bold text-white truncate">
                        {item.item_name}
                      </h3>
                      <p className="text-xs text-slate-300 flex items-center gap-1 mt-1">
                        <MapPin className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                        <span className="truncate">{item.location}</span>
                      </p>
                      <p className="text-xs text-slate-400 mt-1">
                        Category: {item.category}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    <div className="w-full py-1.5 px-3 rounded-lg bg-[#090D1A] border border-[#1E2747] text-center">
                      <span
                        className={`text-xs font-semibold capitalize ${
                          item.report_type === "found"
                            ? "text-sky-400"
                            : "text-blue-400"
                        }`}
                      >
                        {item.report_type === "found" ? "Found" : "Lost"}
                        {item.status !== "open" ? ` • ${item.status}` : ""}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => setSelectedItemModal(item)}
                      className="w-full inline-flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-[#10B981] hover:bg-[#059669] text-white text-xs font-semibold transition-colors"
                    >
                      <Camera className="w-3.5 h-3.5" />
                      Contact Owner
                    </button>

                    {isOwner && (
                      <button
                        type="button"
                        onClick={() => handleRemoveItem(item.id)}
                        className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl border border-slate-500/60 hover:bg-red-500/15 hover:border-red-400 text-white text-xs font-semibold transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Remove
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Contact Owner / Item Details Modal */}
      {selectedItemModal && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="bg-[#141A30] border border-[#2B355E] rounded-2xl max-w-md w-full p-6 text-slate-100 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold text-white">
                  {selectedItemModal.item_name}
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Reported by {selectedItemModal.reporter_name} •{" "}
                  {selectedItemModal.category}
                </p>
              </div>
              <button
                onClick={() => setSelectedItemModal(null)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {selectedItemModal.has_image && (
              <ItemImage
                itemId={selectedItemModal.id}
                hasImage={selectedItemModal.has_image}
                category={selectedItemModal.category}
                ownerId={selectedItemModal.user_id}
                alt={selectedItemModal.item_name}
                className="w-full h-44 object-cover rounded-xl"
              />
            )}

            <div className="space-y-2 text-sm">
              <p className="text-slate-300">
                <span className="font-semibold text-white">Location:</span>{" "}
                {selectedItemModal.location}
              </p>
              <p className="text-slate-300">
                <span className="font-semibold text-white">Date:</span>{" "}
                {String(selectedItemModal.item_date).slice(0, 10)}
              </p>
              <p className="text-slate-300">
                <span className="font-semibold text-white">Description:</span>{" "}
                {selectedItemModal.description}
              </p>
            </div>

            <div className="p-3 rounded-xl bg-[#0B0F1E] border border-[#242D52] text-xs text-slate-300">
              For privacy and safety, use <strong>AI Matches</strong> &amp;{" "}
              <strong>Ownership Claims</strong> to verify ownership before sharing contact details.
            </div>

            <div className="flex justify-end gap-2.5 pt-1">
              <button
                onClick={() => setSelectedItemModal(null)}
                className="px-4 py-2 rounded-xl border border-slate-600 text-xs font-semibold text-slate-200 hover:bg-slate-800"
              >
                Close
              </button>
              <button
                onClick={() => {
                  setSelectedItemModal(null);
                  navigate("/matches");
                }}
                className="px-4 py-2 rounded-xl bg-[#10B981] hover:bg-[#059669] text-xs font-semibold text-white"
              >
                Go to AI Matches
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
