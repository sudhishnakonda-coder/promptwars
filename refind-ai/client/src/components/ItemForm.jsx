import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ImagePlus,
  Loader2,
  Lock,
  Sparkles,
  Trash2,
  Wand2,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import api, { compressImageFile, ITEM_CATEGORIES } from "../services/api";

export default function ItemForm({ reportType }) {
  const isFound = reportType === "found";
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { refreshUnreadCount } = useAuth();

  const [itemName, setItemName] = useState("");
  const [category, setCategory] = useState(ITEM_CATEGORIES[0]);
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState("");
  const [itemDate, setItemDate] = useState(new Date().toISOString().slice(0, 10));
  const [privateDetails, setPrivateDetails] = useState("");

  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [aiAnalysis, setAiAnalysis] = useState(null);
  const [aiSuggestions, setAiSuggestions] = useState([]);

  const [analyzing, setAnalyzing] = useState(false);
  const [improving, setImproving] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    return () => {
      if (imagePreview) URL.revokeObjectURL(imagePreview);
    };
  }, [imagePreview]);

  const handleSelectedFile = async (file) => {
    if (!file) return;
    const allowed = ["image/jpeg", "image/png", "image/webp"];
    if (!allowed.includes(file.type)) {
      showToast("Only JPEG, PNG, and WebP images are allowed.", "error");
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      showToast("Image file is too large. Please choose an image under 15 MB.", "error");
      return;
    }

    try {
      const compressed = await compressImageFile(file);
      if (compressed.size > 5 * 1024 * 1024) {
        showToast("Compressed image still exceeds 5 MB limit.", "error");
        return;
      }
      if (imagePreview) URL.revokeObjectURL(imagePreview);
      setImageFile(compressed);
      setImagePreview(URL.createObjectURL(compressed));
      setAiAnalysis(null);
    } catch (err) {
      showToast(err.message || "Could not process image.", "error");
    }
  };

  const handlePaste = (e) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (const item of items) {
      if (item.type.startsWith("image/")) {
        const file = item.getAsFile();
        if (file) {
          e.preventDefault();
          handleSelectedFile(file);
          showToast("Image pasted from clipboard.", "info");
          break;
        }
      }
    }
  };

  const clearImage = () => {
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    setImageFile(null);
    setImagePreview(null);
    setAiAnalysis(null);
  };

  const handleAnalyzeImage = async () => {
    if (!imageFile) {
      showToast("Upload or paste an image first.", "error");
      return;
    }

    setAnalyzing(true);
    try {
      const formData = new FormData();
      formData.append("image", imageFile);
      const res = await api.post("/ai/analyze-image", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      const analysis = res.data.analysis;
      setAiAnalysis(analysis);
      if (analysis.itemName) setItemName(analysis.itemName);
      if (analysis.category && ITEM_CATEGORIES.includes(analysis.category)) {
        setCategory(analysis.category);
      }
      if (analysis.description) setDescription(analysis.description);
      if (Array.isArray(analysis.suggestions)) {
        setAiSuggestions(analysis.suggestions);
      }
      showToast("Gemini AI analyzed the photo and populated fields.", "success");
    } catch (err) {
      showToast(
        err.response?.data?.error || "Failed to analyze image with AI.",
        "error"
      );
    } finally {
      setAnalyzing(false);
    }
  };

  const handleImproveDescription = async () => {
    if (description.trim().length < 3) {
      showToast("Enter a short draft description first.", "error");
      return;
    }

    setImproving(true);
    try {
      const res = await api.post("/ai/improve-description", {
        item_name: itemName,
        category,
        description,
        location,
      });
      if (res.data.improvedDescription) {
        setDescription(res.data.improvedDescription);
      }
      if (Array.isArray(res.data.suggestions)) {
        setAiSuggestions(res.data.suggestions);
      }
      showToast("Description improved with AI.", "success");
    } catch (err) {
      showToast(
        err.response?.data?.error || "Failed to improve description.",
        "error"
      );
    } finally {
      setImproving(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isFound && !imageFile) {
      showToast("Please upload or paste a photograph of the found item.", "error");
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("item_name", itemName.trim());
      formData.append("report_type", reportType);
      formData.append("category", category);
      formData.append("description", description.trim());
      formData.append("location", location.trim());
      formData.append("item_date", itemDate);
      if (isFound && privateDetails.trim()) {
        formData.append("private_details", privateDetails.trim());
      }
      if (aiAnalysis) {
        formData.append("ai_analysis", JSON.stringify(aiAnalysis));
      }
      if (imageFile) {
        formData.append("image", imageFile);
      }

      const res = await api.post("/items", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      await refreshUnreadCount();

      if (res.data.aiWarning) {
        showToast(res.data.aiWarning, "info");
      }

      const matchesFound = res.data.matchesFound || 0;
      if (matchesFound > 0) {
        showToast(
          `Report submitted! AI found ${matchesFound} potential match(es).`,
          "success"
        );
        navigate("/matches");
      } else {
        showToast("Report submitted successfully.", "success");
        navigate("/history");
      }
    } catch (err) {
      showToast(err.response?.data?.error || "Failed to submit report.", "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div onPaste={handlePaste} className="max-w-3xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white">
          {isFound ? "Report Found Item" : "Report Lost Item"}
        </h1>
        <p className="text-sm text-slate-300 mt-1">
          {isFound
            ? "Upload or paste a photo and add private details to help verify the rightful owner."
            : "Provide details and an optional photo so ReFind AI can scan for matching found reports."}
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white text-[#1E293B] rounded-2xl shadow-sm border border-slate-200 p-6 space-y-6"
      >
        {/* Image Upload / Paste Zone */}
        <div>
          <label className="block text-sm font-medium text-[#1E293B] mb-2">
            Item Photograph {isFound ? <span className="text-red-500">*</span> : "(Optional — Upload or Ctrl+V Paste)"}
          </label>

          {!imagePreview ? (
            <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 hover:border-[#2563EB] rounded-xl p-8 cursor-pointer bg-slate-50/70 transition-colors">
              <ImagePlus className="w-8 h-8 text-[#2563EB] mb-2" />
              <span className="text-sm font-medium text-[#1E293B]">
                Click to upload JPEG, PNG, or WebP (max 5 MB)
              </span>
              <span className="text-xs text-slate-500 mt-1">
                Or press Ctrl+V anywhere on this page to paste a screenshot/image
              </span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(e) => handleSelectedFile(e.target.files?.[0])}
              />
            </label>
          ) : (
            <div className="space-y-3">
              <div className="relative rounded-xl overflow-hidden border border-slate-200 bg-slate-50">
                <img
                  src={imagePreview}
                  alt="Preview"
                  className="max-h-64 w-full object-contain mx-auto"
                />
                <button
                  type="button"
                  onClick={clearImage}
                  className="absolute top-2 right-2 p-2 bg-white/90 hover:bg-red-50 text-red-600 rounded-lg shadow-sm border border-slate-200"
                  title="Remove image"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleAnalyzeImage}
                  disabled={analyzing}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#2563EB] hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-medium transition-colors"
                >
                  {analyzing ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Sparkles className="w-4 h-4" />
                  )}
                  {analyzing ? "Analyzing with Gemini AI..." : "Analyze Photo with AI"}
                </button>
                {aiAnalysis && (
                  <span className="text-xs font-medium text-[#10B981]">
                    AI Analysis complete — Colour: {aiAnalysis.color}
                  </span>
                )}
              </div>
            </div>
          )}

          {aiAnalysis && (
            <div className="mt-3 p-4 rounded-xl bg-blue-50/70 border border-blue-100 text-sm space-y-2">
              <div className="font-semibold text-[#1E293B] flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-[#2563EB]" />
                Gemini Visual Analysis
              </div>
              <p className="text-slate-700">
                <span className="font-medium">Detected Colour:</span> {aiAnalysis.color}
              </p>
              {Array.isArray(aiAnalysis.features) && aiAnalysis.features.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {aiAnalysis.features.map((feat, idx) => (
                    <span
                      key={idx}
                      className="px-2.5 py-0.5 rounded-full text-xs bg-white border border-blue-200 text-blue-800"
                    >
                      {feat}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Item Name & Category */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-[#1E293B] mb-1.5">
              Item Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              minLength={2}
              maxLength={100}
              value={itemName}
              onChange={(e) => setItemName(e.target.value)}
              placeholder="e.g., Black Leather Wallet"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB] text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[#1E293B] mb-1.5">
              Category <span className="text-red-500">*</span>
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB] text-sm"
            >
              {ITEM_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Location & Date */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-[#1E293B] mb-1.5">
              {isFound ? "Found Location" : "Last Known Location"}{" "}
              <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              minLength={2}
              maxLength={200}
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g., Main Library 2nd Floor"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB] text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[#1E293B] mb-1.5">
              {isFound ? "Date Found" : "Date of Loss"}{" "}
              <span className="text-red-500">*</span>
            </label>
            <input
              type="date"
              required
              value={itemDate}
              onChange={(e) => setItemDate(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB] text-sm"
            />
          </div>
        </div>

        {/* Description + Improve Button */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="block text-sm font-medium text-[#1E293B]">
              Description <span className="text-red-500">*</span>
            </label>
            <button
              type="button"
              onClick={handleImproveDescription}
              disabled={improving}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#2563EB] hover:text-blue-700 disabled:opacity-60"
            >
              {improving ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Wand2 className="w-3.5 h-3.5" />
              )}
              {improving ? "Improving..." : "Improve with AI"}
            </button>
          </div>
          <textarea
            rows={4}
            required
            minLength={5}
            maxLength={2000}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe colour, brand, size, distinguishing marks, or condition..."
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB] text-sm"
          />

          {aiSuggestions.length > 0 && (
            <div className="mt-2 p-3 rounded-xl bg-emerald-50/70 border border-emerald-200 text-xs text-emerald-900">
              <p className="font-semibold mb-1">AI Suggestions to improve your report:</p>
              <ul className="list-disc pl-4 space-y-0.5">
                {aiSuggestions.map((s, idx) => (
                  <li key={idx}>{s}</li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Private Details for Found Items */}
        {isFound && (
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <label className="flex items-center gap-1.5 text-sm font-medium text-[#1E293B] mb-1.5">
              <Lock className="w-4 h-4 text-[#2563EB]" />
              Private Identifying Details (For Ownership Verification)
            </label>
            <p className="text-xs text-slate-500 mb-2">
              Never shown publicly. Gemini AI uses these details to generate secret verification questions for claimants.
            </p>
            <textarea
              rows={3}
              maxLength={2000}
              value={privateDetails}
              onChange={(e) => setPrivateDetails(e.target.value)}
              placeholder="e.g., Has a blue sticker inside the front pocket, zipper pull is slightly bent, contains a library receipt..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB] text-sm"
            />
          </div>
        )}

        <div className="flex justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={() => navigate("/dashboard")}
            className="px-5 py-2.5 rounded-xl border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#2563EB] hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-semibold shadow-sm transition-colors"
          >
            {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
            {submitting
              ? "Saving & Finding AI Matches..."
              : isFound
              ? "Submit Found Report"
              : "Submit Lost Report"}
          </button>
        </div>
      </form>
    </div>
  );
}

