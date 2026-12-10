import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Edit3,
  History,
  Loader2,
  SearchCheck,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import ItemImage from "../components/ItemImage";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import api, { ITEM_CATEGORIES } from "../services/api";

export default function HistoryPage() {
  const { refreshUnreadCount } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [items, setItems] = useState([]);
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [editingItem, setEditingItem] = useState(null);
  const [savingEdit, setSavingEdit] = useState(false);
  const [matchingItemId, setMatchingItemId] = useState(null);

  const loadHistory = useCallback(async () => {
    try {
      const res = await api.get("/items/my-items");
      setItems(res.data.items || []);
    } catch {
      showToast("Failed to load report history.", "error");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this report permanently?")) return;
    try {
      await api.delete(`/items/${id}`);
      setItems((prev) => prev.filter((item) => item.id !== id));
      showToast("Report deleted.", "success");
    } catch (err) {
      showToast(err.response?.data?.error || "Could not delete report.", "error");
    }
  };

  const handleFindMatches = async (id) => {
    setMatchingItemId(id);
    try {
      const res = await api.post(`/matches/find/${id}`);
      await refreshUnreadCount();
      if (res.data.matchesFound > 0) {
        showToast(`Found ${res.data.matchesFound} potential match(es)!`, "success");
        navigate("/matches");
      } else {
        showToast("No new matches found right now.", "info");
      }
    } catch (err) {
      showToast(err.response?.data?.error || "Matching failed.", "error");
    } finally {
      setMatchingItemId(null);
    }
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingItem) return;
    setSavingEdit(true);
    try {
      const res = await api.put(`/items/${editingItem.id}`, {
        item_name: editingItem.item_name,
        category: editingItem.category,
        description: editingItem.description,
        location: editingItem.location,
        item_date: String(editingItem.item_date).slice(0, 10),
      });
      setItems((prev) =>
        prev.map((i) => (i.id === editingItem.id ? res.data.item : i))
      );
      setEditingItem(null);
      showToast("Report updated.", "success");
    } catch (err) {
      showToast(err.response?.data?.error || "Update failed.", "error");
    } finally {
      setSavingEdit(false);
    }
  };

  const filteredItems = items.filter((item) => {
    if (filter === "lost") return item.report_type === "lost";
    if (filter === "found") return item.report_type === "found";
    if (filter === "recovered") return item.status === "recovered";
    return true;
  });

  return (
    <div className="space-y-6 text-[#1E293B]">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Report History</h1>
          <p className="text-sm text-slate-300 mt-1">
            Review your submitted reports, saved AI analyses, and recovered items.
          </p>
        </div>

        <div className="inline-flex bg-white p-1 rounded-xl border border-slate-200 shadow-sm">
          {["all", "lost", "found", "recovered"].map((tab) => (
            <button
              key={tab}
              onClick={() => setFilter(tab)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors ${
                filter === tab
                  ? "bg-[#2563EB] text-white"
                  : "text-slate-600 hover:text-[#1E293B]"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-14 text-slate-500 gap-2">
          <Loader2 className="w-5 h-5 animate-spin text-[#2563EB]" />
          Loading history...
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center shadow-sm">
          <History className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h2 className="text-lg font-semibold text-[#1E293B]">No Reports Found</h2>
          <p className="text-sm text-slate-500 mt-1">
            Reports you submit will appear here along with their AI analysis and status.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredItems.map((item) => (
            <div
              key={item.id}
              className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col md:flex-row gap-5"
            >
              <ItemImage
                itemId={item.id}
                hasImage={item.has_image}
                category={item.category}
                ownerId={item.user_id}
                alt={item.item_name}
                className="w-full md:w-44 h-44 object-cover rounded-xl shrink-0"
              />

              <div className="flex-1 min-w-0 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-bold text-lg text-[#1E293B]">
                        {item.item_name}
                      </h2>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-semibold uppercase ${
                          item.report_type === "lost"
                            ? "bg-blue-50 text-[#2563EB]"
                            : "bg-emerald-50 text-[#10B981]"
                        }`}
                      >
                        {item.report_type}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize ${
                          item.status === "recovered"
                            ? "bg-emerald-100 text-emerald-800"
                            : item.status === "matched"
                            ? "bg-blue-100 text-blue-800"
                            : "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {item.status}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      {item.category} • {item.location} •{" "}
                      {String(item.item_date).slice(0, 10)}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    {item.status === "open" && (
                      <button
                        onClick={() => handleFindMatches(item.id)}
                        disabled={matchingItemId === item.id}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-[#2563EB] text-xs font-semibold transition-colors"
                      >
                        {matchingItemId === item.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <SearchCheck className="w-3.5 h-3.5" />
                        )}
                        Find Matches
                      </button>
                    )}
                    <button
                      onClick={() => setEditingItem({ ...item })}
                      className="p-2 text-slate-500 hover:text-[#2563EB] rounded-lg hover:bg-slate-100"
                      title="Edit report"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(item.id)}
                      className="p-2 text-slate-500 hover:text-red-600 rounded-lg hover:bg-red-50"
                      title="Delete report"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <p className="text-sm text-slate-700">{item.description}</p>

                {item.ai_analysis && (
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1.5">
                    <div className="font-semibold text-[#1E293B] flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-[#2563EB]" />
                      Saved Gemini AI Analysis
                    </div>
                    <p className="text-slate-600">
                      <span className="font-medium">Colour:</span>{" "}
                      {item.ai_analysis.color} •{" "}
                      <span className="font-medium">Suggested Category:</span>{" "}
                      {item.ai_analysis.category}
                    </p>
                    {Array.isArray(item.ai_analysis.features) &&
                      item.ai_analysis.features.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-0.5">
                          {item.ai_analysis.features.map((f, i) => (
                            <span
                              key={i}
                              className="px-2 py-0.5 rounded-full bg-white border border-slate-200 text-slate-700"
                            >
                              {f}
                            </span>
                          ))}
                        </div>
                      )}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Edit Modal */}
      {editingItem && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-slate-200">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-bold text-lg text-[#1E293B]">Edit Report</h2>
              <button
                onClick={() => setEditingItem(null)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Item Name</label>
                <input
                  type="text"
                  required
                  value={editingItem.item_name}
                  onChange={(e) =>
                    setEditingItem({ ...editingItem, item_name: e.target.value })
                  }
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium mb-1">Category</label>
                  <select
                    value={editingItem.category}
                    onChange={(e) =>
                      setEditingItem({ ...editingItem, category: e.target.value })
                    }
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-sm"
                  >
                    {ITEM_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1">Date</label>
                  <input
                    type="date"
                    required
                    value={String(editingItem.item_date).slice(0, 10)}
                    onChange={(e) =>
                      setEditingItem({ ...editingItem, item_date: e.target.value })
                    }
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Location</label>
                <input
                  type="text"
                  required
                  value={editingItem.location}
                  onChange={(e) =>
                    setEditingItem({ ...editingItem, location: e.target.value })
                  }
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Description</label>
                <textarea
                  rows={3}
                  required
                  value={editingItem.description}
                  onChange={(e) =>
                    setEditingItem({ ...editingItem, description: e.target.value })
                  }
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingItem(null)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#2563EB] text-white text-sm font-semibold"
                >
                  {savingEdit && <Loader2 className="w-4 h-4 animate-spin" />}
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

