import { Link } from "react-router-dom";
import {
  ArrowRight,
  BellRing,
  CheckCircle2,
  ShieldCheck,
  Sparkles,
  UploadCloud,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function LandingPage() {
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#1E293B] flex flex-col">
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#2563EB] flex items-center justify-center text-white">
              <Sparkles className="w-5 h-5" />
            </div>
            <span className="font-bold text-xl tracking-tight">ReFind AI</span>
          </div>
          <div className="flex items-center gap-3">
            {user ? (
              <Link
                to="/dashboard"
                className="px-4 py-2 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white text-sm font-semibold transition-colors"
              >
                Go to Dashboard
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-4 py-2 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-100 transition-colors"
                >
                  Log In
                </Link>
                <Link
                  to="/register"
                  className="px-4 py-2 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white text-sm font-semibold transition-colors"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-24 text-center">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-50 text-[#2563EB] text-xs font-semibold mb-6 border border-blue-100">
            <Sparkles className="w-3.5 h-3.5" />
            Powered by Google Gemini AI
          </div>
          <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-[#1E293B] max-w-3xl mx-auto leading-tight">
            Recover Lost Belongings Faster with Intelligent AI Matching
          </h1>
          <p className="mt-5 text-lg text-slate-600 max-w-2xl mx-auto">
            ReFind AI analyzes photos, descriptions, locations, and dates to match lost and found reports automatically—and verifies true ownership securely.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <Link
              to={user ? "/report-lost" : "/register"}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white font-semibold shadow-sm transition-colors"
            >
              Report Lost or Found Item
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to={user ? "/dashboard" : "/login"}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white hover:bg-slate-50 text-[#1E293B] font-semibold border border-slate-200 shadow-sm transition-colors"
            >
              {user ? "Open Dashboard" : "Sign In"}
            </Link>
          </div>
        </section>

        {/* Feature Cards */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-20">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
              <div className="w-11 h-11 rounded-xl bg-blue-50 text-[#2563EB] flex items-center justify-center mb-4">
                <UploadCloud className="w-5 h-5" />
              </div>
              <h3 className="font-semibold text-lg mb-2">AI Photo Analysis</h3>
              <p className="text-sm text-slate-600">
                Upload or paste an item photo and let Gemini AI automatically identify the item, colour, category, and visible details.
              </p>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
              <div className="w-11 h-11 rounded-xl bg-emerald-50 text-[#10B981] flex items-center justify-center mb-4">
                <BellRing className="w-5 h-5" />
              </div>
              <h3 className="font-semibold text-lg mb-2">Smart Auto-Matching</h3>
              <p className="text-sm text-slate-600">
                Every new report is compared against open opposite-type reports with a 0–100 match score and instant notifications.
              </p>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
              <div className="w-11 h-11 rounded-xl bg-blue-50 text-[#2563EB] flex items-center justify-center mb-4">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <h3 className="font-semibold text-lg mb-2">Verified Ownership</h3>
              <p className="text-sm text-slate-600">
                AI generates secret verification questions from private finder notes and evaluates answers without exposing private data.
              </p>
            </div>
          </div>

          {/* Workflow Strip */}
          <div className="mt-10 bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm">
            <h2 className="text-lg font-semibold mb-4">How Recovery Works</h2>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 text-sm">
              {[
                "1. Submit lost or found report",
                "2. AI analyzes & matches items",
                "3. Claimant answers AI questions",
                "4. Finder approves & both confirm",
              ].map((step) => (
                <div
                  key={step}
                  className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-100"
                >
                  <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0" />
                  <span className="font-medium text-slate-700">{step}</span>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

