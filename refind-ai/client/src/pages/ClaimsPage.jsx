import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  Loader2,
  Mail,
  ShieldCheck,
  ThumbsDown,
  ThumbsUp,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import api from "../services/api";

function parseAiFeedback(raw) {
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return { feedback: raw };
  }
}

export default function ClaimsPage() {
  const { user, refreshUnreadCount } = useAuth();
  const { showToast } = useToast();

  const [claims, setClaims] = useState([]);
  const [loading, setLoading] = useState(true);
  const [answerDrafts, setAnswerDrafts] = useState({});
  const [busyClaimId, setBusyClaimId] = useState(null);

  const loadClaims = useCallback(async () => {
    try {
      const res = await api.get("/claims");
      const list = res.data.claims || [];
      setClaims(list);

      const drafts = {};
      for (const c of list) {
        if (!c.answers && Array.isArray(c.questions)) {
          drafts[c.id] = c.questions.map(() => "");
        }
      }
      setAnswerDrafts((prev) => ({ ...drafts, ...prev }));
    } catch {
      showToast("Failed to load claims.", "error");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadClaims();
  }, [loadClaims]);

  const handleAnswerChange = (claimId, index, value) => {
    setAnswerDrafts((prev) => {
      const current = [...(prev[claimId] || [])];
      current[index] = value;
      return { ...prev, [claimId]: current };
    });
  };

  const handleSubmitAnswers = async (claim) => {
    const answers = (answerDrafts[claim.id] || []).map((a) => a.trim());
    if (answers.some((a) => !a)) {
      showToast("Please answer all verification questions.", "error");
      return;
    }

    setBusyClaimId(claim.id);
    try {
      await api.post(`/claims/${claim.id}/verify`, { answers });
      await loadClaims();
      await refreshUnreadCount();
      showToast("Verification answers submitted for finder review.", "success");
    } catch (err) {
      showToast(err.response?.data?.error || "Failed to submit answers.", "error");
    } finally {
      setBusyClaimId(null);
    }
  };

  const handleDecision = async (claimId, status) => {
    setBusyClaimId(claimId);
    try {
      await api.patch(`/claims/${claimId}/status`, { status });
      await loadClaims();
      await refreshUnreadCount();
      showToast(
        status === "approved"
          ? "Claim approved! Coordinate handover and confirm recovery."
          : "Claim rejected.",
        status === "approved" ? "success" : "info"
      );
    } catch (err) {
      showToast(err.response?.data?.error || "Failed to update claim status.", "error");
    } finally {
      setBusyClaimId(null);
    }
  };

  const handleConfirmRecovery = async (claimId) => {
    setBusyClaimId(claimId);
    try {
      const res = await api.post(`/claims/${claimId}/confirm`);
      await loadClaims();
      await refreshUnreadCount();
      showToast(
        res.data.recovered
          ? "Recovery confirmed by both parties! Item marked as Recovered."
          : "Your handover confirmation has been recorded.",
        "success"
      );
    } catch (err) {
      showToast(err.response?.data?.error || "Failed to confirm recovery.", "error");
    } finally {
      setBusyClaimId(null);
    }
  };

  const statusBadge = (status) => {
    const map = {
      pending: "bg-amber-50 text-amber-700 border-amber-200",
      approved: "bg-blue-50 text-[#2563EB] border-blue-200",
      rejected: "bg-red-50 text-red-700 border-red-200",
      completed: "bg-emerald-50 text-[#10B981] border-emerald-200",
    };
    return map[status] || "bg-slate-100 text-slate-700 border-slate-200";
  };

  return (
    <div className="space-y-6 text-[#1E293B]">
      <div>
        <h1 className="text-2xl font-bold text-white">Ownership Claims</h1>
        <p className="text-sm text-slate-300 mt-1">
          Verify ownership through AI-generated questions, review claims, and confirm item recovery.
        </p>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-14 text-slate-500 gap-2">
          <Loader2 className="w-5 h-5 animate-spin text-[#2563EB]" />
          Loading claims...
        </div>
      ) : claims.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center shadow-sm">
          <ShieldCheck className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h2 className="text-lg font-semibold text-[#1E293B]">No Ownership Claims</h2>
          <p className="text-sm text-slate-500 mt-1">
            Claim a potential match on the AI Matches page to start ownership verification.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {claims.map((claim) => {
            const isClaimant = user?.id === claim.claimant_id;
            const isFinder = user?.id === claim.finder_id;
            const questions = Array.isArray(claim.questions) ? claim.questions : [];
            const answers = Array.isArray(claim.answers) ? claim.answers : null;
            const aiEval = parseAiFeedback(claim.ai_feedback);
            const isBusy = busyClaimId === claim.id;

            const userConfirmed = isFinder
              ? claim.finder_confirmed
              : claim.claimant_confirmed;

            return (
              <div
                key={claim.id}
                className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <h2 className="font-bold text-lg text-[#1E293B]">
                        {claim.found_item_name}
                      </h2>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border capitalize ${statusBadge(
                          claim.status
                        )}`}
                      >
                        {claim.status}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      Role:{" "}
                      <span className="font-semibold text-slate-700">
                        {isFinder ? "Finder (Reviewer)" : "Claimant (Owner)"}
                      </span>{" "}
                      • Match Score: {claim.match_score}% • Location: {claim.found_location}
                    </p>
                  </div>

                  {claim.status === "completed" && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 text-[#10B981] text-sm font-semibold">
                      <CheckCircle2 className="w-4 h-4" />
                      Recovered
                    </span>
                  )}
                </div>

                {/* Claimant answering verification questions */}
                {isClaimant && claim.status === "pending" && !answers && (
                  <div className="space-y-4">
                    <p className="text-sm font-medium text-[#1E293B]">
                      Answer these AI-generated verification questions to prove ownership:
                    </p>
                    {questions.map((q, idx) => (
                      <div key={idx}>
                        <label className="block text-sm text-slate-700 font-medium mb-1">
                          {idx + 1}. {q}
                        </label>
                        <input
                          type="text"
                          value={(answerDrafts[claim.id] && answerDrafts[claim.id][idx]) || ""}
                          onChange={(e) => handleAnswerChange(claim.id, idx, e.target.value)}
                          placeholder="Your answer..."
                          className="w-full px-3.5 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB] text-sm"
                        />
                      </div>
                    ))}
                    <button
                      onClick={() => handleSubmitAnswers(claim)}
                      disabled={isBusy}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#2563EB] hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-semibold transition-colors"
                    >
                      {isBusy && <Loader2 className="w-4 h-4 animate-spin" />}
                      Submit Verification Answers
                    </button>
                  </div>
                )}

                {/* Submitted Q&A view */}
                {answers && (
                  <div className="space-y-2.5 bg-slate-50 rounded-xl p-4 border border-slate-200">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Verification Responses
                    </p>
                    {questions.map((q, idx) => (
                      <div key={idx} className="text-sm">
                        <p className="font-medium text-[#1E293B]">Q{idx + 1}: {q}</p>
                        <p className="text-slate-600 mt-0.5">
                          Answer: {answers[idx] || "—"}
                        </p>
                      </div>
                    ))}
                  </div>
                )}

                {/* Finder AI evaluation & Approve/Reject */}
                {isFinder && claim.status === "pending" && (
                  <div className="space-y-4">
                    {!answers ? (
                      <p className="text-sm text-slate-500 italic">
                        Waiting for claimant ({claim.claimant_name}) to submit verification answers...
                      </p>
                    ) : (
                      <>
                        {aiEval && (
                          <div className="p-4 rounded-xl bg-blue-50/70 border border-blue-200 space-y-1.5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-sm font-semibold text-[#1E293B]">
                                AI Verification Evaluation
                              </span>
                              {aiEval.verificationScore !== undefined && (
                                <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-white border border-blue-200 text-[#2563EB]">
                                  Score: {aiEval.verificationScore}/100 • {aiEval.recommendation}
                                </span>
                              )}
                            </div>
                            <p className="text-sm text-slate-700">{aiEval.feedback}</p>
                          </div>
                        )}

                        <div className="flex flex-wrap gap-3">
                          <button
                            onClick={() => handleDecision(claim.id, "approved")}
                            disabled={isBusy}
                            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#10B981] hover:bg-emerald-600 disabled:opacity-60 text-white text-sm font-semibold transition-colors"
                          >
                            {isBusy ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              <ThumbsUp className="w-4 h-4" />
                            )}
                            Approve Claim
                          </button>
                          <button
                            onClick={() => handleDecision(claim.id, "rejected")}
                            disabled={isBusy}
                            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white hover:bg-red-50 text-red-600 border border-red-200 disabled:opacity-60 text-sm font-semibold transition-colors"
                          >
                            <ThumbsDown className="w-4 h-4" />
                            Reject Claim
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                )}

                {isClaimant && claim.status === "pending" && answers && (
                  <p className="text-sm text-slate-600">
                    Your verification answers have been submitted. Waiting for the finder ({claim.finder_name}) to review and approve.
                  </p>
                )}

                {/* Handover Coordination & Recovery Confirmation */}
                {(claim.status === "approved" || claim.status === "completed") && (
                  <div className="p-4 rounded-xl bg-emerald-50/60 border border-emerald-200 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-[#1E293B]">
                          Handover Coordination
                        </p>
                        <p className="text-xs text-slate-600 mt-0.5 flex items-center gap-1.5">
                          <Mail className="w-3.5 h-3.5 text-[#10B981]" />
                          Contact {isFinder ? claim.claimant_name : claim.finder_name}:{" "}
                          <span className="font-medium text-[#1E293B]">
                            {isFinder
                              ? claim.claimant_contact_email
                              : claim.finder_contact_email}
                          </span>
                        </p>
                      </div>

                      <div className="text-xs text-slate-600 space-x-3">
                        <span>
                          Finder Confirmed:{" "}
                          <strong className={claim.finder_confirmed ? "text-[#10B981]" : ""}>
                            {claim.finder_confirmed ? "Yes" : "Pending"}
                          </strong>
                        </span>
                        <span>
                          Claimant Confirmed:{" "}
                          <strong className={claim.claimant_confirmed ? "text-[#10B981]" : ""}>
                            {claim.claimant_confirmed ? "Yes" : "Pending"}
                          </strong>
                        </span>
                      </div>
                    </div>

                    {claim.status === "approved" && !userConfirmed && (
                      <button
                        onClick={() => handleConfirmRecovery(claim.id)}
                        disabled={isBusy}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#10B981] hover:bg-emerald-600 disabled:opacity-60 text-white text-sm font-semibold transition-colors"
                      >
                        {isBusy ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <CheckCircle2 className="w-4 h-4" />
                        )}
                        Confirm Item Recovery
                      </button>
                    )}

                    {claim.status === "approved" && userConfirmed && (
                      <p className="text-xs font-medium text-emerald-800">
                        You have confirmed handover. Waiting for the other party to confirm.
                      </p>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

