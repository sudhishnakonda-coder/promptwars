import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  CheckCircle2,
  Loader2,
  RefreshCw,
  SearchCheck,
  Sparkles,
} from "lucide-react";
import ItemImage from "../components/ItemImage";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import api from "../services/api";

function getScoreBadge(score) {
  if (score >= 85) {
    return { label: "High Match", cls: "bg-emerald-50 text-[#10B981] border-emerald-200" };
  }
  if (score >= 70) {
    return { label: "Medium Match", cls: "bg-blue-50 text-[#2563EB] border-blue-200" };
  }
  return { label: "Low Match", cls: "bg-slate-100 text-slate-600 border-slate-200" };
}

export default function MatchesPage() {
  const { user, refreshUnreadCount } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [matches, setMatches] = useState([]);
  const [myOpenItems, setMyOpenItems] = useState([]);
  const [selectedItemId, setSelectedItemId] = useState("");
  const [loading, setLoading] = useState(true);
  const [scanning, setScanning] = useState(false);
  const [claimingMatchId, setClaimingMatchId] = useState(null);

  const loadData = useCallback(async () => {
    try {
      const [matchesRes, myItemsRes] = await Promise.all([
        api.get("/matches"),
        api.get("/items/my-items"),
      ]);
      setMatches(matchesRes.data.matches || []);
      const openItems = (myItemsRes.data.items || []).filter((i) => i.status === "open");
      setMyOpenItems(openItems);
      if (openItems.length > 0 && !selectedItemId) {
        setSelectedItemId(String(openItems[0].id));
      }
    } catch {
      showToast("Failed to load matches.", "error");
    } finally {
      setLoading(false);
    }
  }, [selectedItemId, showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleScanMatches = async () => {
    if (!selectedItemId) return;
    setScanning(true);
    try {
      const res = await api.post(`/matches/find/${selectedItemId}`);
      await loadData();
      await refreshUnreadCount();
      showToast(
        res.data.matchesFound > 0
          ? `AI scan complete: found ${res.data.matchesFound} potential match(es).`
          : "AI scan complete: no new matches found.",
        res.data.matchesFound > 0 ? "success" : "info"
      );
    } catch (err) {
      showToast(err.response?.data?.error || "Failed to run AI matching.", "error");
    } finally {
      setScanning(false);
    }
  };

  const handleClaim = async (matchId) => {
    setClaimingMatchId(matchId);
    try {
      await api.post("/claims", { match_id: matchId });
      await refreshUnreadCount();
      showToast("Claim created! Answer the AI verification questions.", "success");
      navigate("/claims");
    } catch (err) {
      showToast(err.response?.data?.error || "Could not start claim.", "error");
    } finally {
      setClaimingMatchId(null);
    }
  };

  return (
    <div className="space-y-6 text-[#1E293B]">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">AI Matches</h1>
          <p className="text-sm text-slate-300 mt-1">
            Matches compare visual features, descriptions, categories, locations, and dates. A score indicates similarity, not proof of ownership.
          </p>
        </div>

        {myOpenItems.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 bg-white p-2 rounded-xl border border-slate-200 shadow-sm">
            <select
              value={selectedItemId}
              onChange={(e) => setSelectedItemId(e.target.value)}
              className="text-sm px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 focus:outline-none"
            >
              {myOpenItems.map((item) => (
                <option key={item.id} value={item.id}>
                  [{item.report_type.toUpperCase()}] {item.item_name}
                </option>
              ))}
            </select>
            <button
              onClick={handleScanMatches}
              disabled={scanning}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#2563EB] hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-medium transition-colors"
            >
              {scanning ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <RefreshCw className="w-4 h-4" />
              )}
              {scanning ? "Scanning..." : "Scan with AI"}
            </button>
          </div>
        )}
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-14 text-slate-500 gap-2">
          <Loader2 className="w-5 h-5 animate-spin text-[#2563EB]" />
          Loading AI matches...
        </div>
      ) : matches.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center shadow-sm">
          <SearchCheck className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h2 className="text-lg font-semibold text-[#1E293B]">No Matches Yet</h2>
          <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
            When a lost item and a found item share similar characteristics, ReFind AI will display them here with a similarity score.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {matches.map((match) => {
            const badge = getScoreBadge(match.match_score);
            const isLostOwner = user?.id === match.lost_user_id;
            const canClaim =
              isLostOwner &&
              match.found_status === "open" &&
              !match.my_claim_id;

            return (
              <div
                key={match.id}
                className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                  <div className="flex items-center gap-2.5">
                    <Sparkles className="w-5 h-5 text-[#2563EB]" />
                    <span className="text-lg font-bold text-[#1E293B]">
                      {match.match_score} / 100
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${badge.cls}`}
                    >
                      {badge.label}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {match.my_claim_id ? (
                      <button
                        onClick={() => navigate("/claims")}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold transition-colors"
                      >
                        <CheckCircle2 className="w-4 h-4 text-[#10B981]" />
                        Claim Status: {match.my_claim_status}
                      </button>
                    ) : canClaim ? (
                      <button
                        onClick={() => handleClaim(match.id)}
                        disabled={claimingMatchId === match.id}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#10B981] hover:bg-emerald-600 disabled:opacity-60 text-white text-sm font-semibold transition-colors"
                      >
                        {claimingMatchId === match.id && (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        )}
                        Claim Item
                      </button>
                    ) : (
                      <span className="text-xs text-slate-500 font-medium px-3 py-1.5 rounded-lg bg-slate-50">
                        {isLostOwner
                          ? `Found item status: ${match.found_status}`
                          : "Awaiting owner claim"}
                      </span>
                    )}
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-blue-50/60 border border-blue-100 text-sm text-slate-700">
                  <span className="font-semibold text-[#1E293B]">Reason for matching: </span>
                  {match.reason}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Lost Report */}
                  <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-100 text-blue-800">
                        LOST REPORT
                      </span>
                      <span className="text-xs text-slate-500">
                        By {match.lost_user_name}
                      </span>
                    </div>
                    <div className="flex gap-3">
                      <ItemImage
                        itemId={match.lost_item_id}
                        hasImage={match.lost_has_image}
                        category={match.lost_category}
                        ownerId={match.lost_user_id}
                        alt={match.lost_item_name}
                        className="w-24 h-24 object-cover rounded-lg shrink-0"
                      />
                      <div className="min-w-0">
                        <h3 className="font-semibold text-[#1E293B]">{match.lost_item_name}</h3>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {match.lost_category} • {match.lost_location}
                        </p>
                        <p className="text-xs text-slate-500">
                          Date: {String(match.lost_date).slice(0, 10)}
                        </p>
                        <p className="text-xs text-slate-700 mt-2 line-clamp-3">
                          {match.lost_description}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Found Report */}
                  <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
                        FOUND REPORT
                      </span>
                      <span className="text-xs text-slate-500">
                        By {match.found_user_name}
                      </span>
                    </div>
                    <div className="flex gap-3">
                      <ItemImage
                        itemId={match.found_item_id}
                        hasImage={match.found_has_image}
                        category={match.found_category}
                        ownerId={match.found_user_id}
                        alt={match.found_item_name}
                        className="w-24 h-24 object-cover rounded-lg shrink-0"
                      />
                      <div className="min-w-0">
                        <h3 className="font-semibold text-[#1E293B]">{match.found_item_name}</h3>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {match.found_category} • {match.found_location}
                        </p>
                        <p className="text-xs text-slate-500">
                          Date: {String(match.found_date).slice(0, 10)}
                        </p>
                        <p className="text-xs text-slate-700 mt-2 line-clamp-3">
                          {match.found_description}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

