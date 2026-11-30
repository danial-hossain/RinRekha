import { useEffect, useMemo, useRef, useState } from "react";
import {
  activeLoansByBorrower,
  bnDigits,
  household,
  loans,
  money,
} from "../data.js";
import { computeRiskReading } from "../lib/aiInsights.js";
import { computeRestructuringOptions } from "../lib/restructuringRules.js";

const STATUS_META = {
  live: {
    en: "Live in prototype",
    bn: "প্রোটোটাইপে চালু",
  },
  simulated: {
    en: "Simulated in prototype",
    bn: "প্রোটোটাইপে সিমুলেটেড",
  },
  build: {
    en: "Built in build phase (Dec 11–20)",
    bn: "বিল্ড পর্বে তৈরি হবে (১১–২০ ডিসে)",
  },
};

const COLUMNS = [
  { id: "sources", en: "1. Data sources", bn: "১. তথ্যের উৎস" },
  { id: "api", en: "2. RinRekha API", bn: "২. ঋণরেখা এপিআই" },
  { id: "features", en: "3. Feature layer", bn: "৩. ফিচার স্তর" },
  { id: "engines", en: "4. Engines", bn: "৪. ইঞ্জিনসমূহ" },
  { id: "outputs", en: "5. What people see", bn: "৫. ব্যবহারকারীর পর্দা" },
];

const NODES = [
  // Col 0: Data sources
  {
    id: "src-borrower",
    col: 0,
    status: "live",
    en: "Borrower portal (Bangla)",
    bn: "বরোয়ার পোর্টাল (বাংলা)",
    descEn: "Collects loan requests, consent, and hardship alerts directly from borrowers.",
    descBn: "ঋণগ্রহীতার আবেদন, সম্মতি ও জরুরি সহায়তার অনুরোধ সংগ্রহ করে।",
  },
  {
    id: "src-collect",
    col: 0,
    status: "live",
    en: "Field collection app (QR / photo / list)",
    bn: "মাঠ সংগ্রহ অ্যাপ (QR / ছবি / তালিকা)",
    descEn: "Records weekly instalments, savings, and meeting-day attendance.",
    descBn: "সাপ্তাহিক কিস্তি, সঞ্চয় ও সভার উপস্থিতি নথিভুক্ত করে।",
  },
  {
    id: "src-mis",
    col: 0,
    status: "build",
    en: "MFI MIS (CSV)",
    bn: "এমএফআই এমআইএস (CSV)",
    descEn: "Imports branch loan ledgers and repayment schedules in the build phase.",
    descBn: "বিল্ড পর্বে শাখার ঋণ খাতা ও কিস্তির তালিকা আমদানি করবে।",
  },
  {
    id: "src-cib",
    col: 0,
    status: "build",
    en: "MF-CIB credit bureau (mock)",
    bn: "এমএফ-সিআইবি ব্যুরো (মক)",
    descEn: "Checks active loans across other microfinance institutions with consent.",
    descBn: "সম্মতিতে অন্যান্য প্রতিষ্ঠানের চলতি ঋণ যাচাই করে।",
  },
  {
    id: "src-mfs",
    col: 0,
    status: "simulated",
    en: "bKash / Nagad payments",
    bn: "বিকাশ / নগদ পেমেন্ট",
    descEn: "Auto-records simulated mobile-money repayments and transaction summaries.",
    descBn: "সিমুলেটেড মোবাইল মানি কিস্তি ও লেনদেন সারাংশ স্বয়ংক্রিয়ভাবে যুক্ত করে।",
  },
  {
    id: "src-climate",
    col: 0,
    status: "simulated",
    en: "Flood & climate data",
    bn: "বন্যা ও জলবায়ু তথ্য",
    descEn: "Flags monsoon and flood-prone months to protect household buffers.",
    descBn: "বর্ষা ও বন্যার মাস চিহ্নিত করে পরিবারের জরুরি তহবিল সুরক্ষিত রাখে।",
  },
  {
    id: "src-evidence",
    col: 0,
    status: "live",
    en: "Income evidence (with consent)",
    bn: "আয়ের প্রমাণ (সম্মতিসহ)",
    descEn: "Reads optional sales notebooks, mobile money, and utility bills with consent.",
    descBn: "সম্মতিতে বিক্রির খাতা, মোবাইল মানি ও বিল থেকে আয় যাচাই করে।",
  },

  // Col 1: RinRekha API
  {
    id: "api-core",
    col: 1,
    status: "build",
    en: "RinRekha API · data checks & consent",
    bn: "ঋণরেখা এপিআই · তথ্য যাচাই ও সম্মতি",
    subEn: "FastAPI · build phase",
    subBn: "FastAPI · বিল্ড পর্ব",
    descEn: "Validates consent, normalises inputs, and routes data to engines.",
    descBn: "সম্মতি যাচাই করে তথ্য একীভূত করে ও ইঞ্জিনে পাঠায়।",
  },

  // Col 2: Feature layer
  {
    id: "feat-profile",
    col: 2,
    status: "live",
    en: "Household profile & features",
    bn: "পরিবারের প্রোফাইল ও ফিচার",
    subEn: "budget, all loans, repayment timing, shocks",
    subBn: "বাজেট, সব ঋণ, কিস্তির সময়, দুর্যোগ",
    descEn: "Combines monthly budget, all active lenders, lateness trends, and shocks.",
    descBn: "মাসিক বাজেট, সব ঋণ, বিলম্বের ধারা ও দুর্যোগের তথ্য একত্র করে।",
  },

  // Col 3: Engines
  {
    id: "eng-safeline",
    col: 3,
    status: "live",
    en: "Safe line engine",
    bn: "নিরাপদ সীমা ইঞ্জিন",
    subEn: "rules · income − essentials − buffer − instalments",
    subBn: "নিয়ম · আয় − খরচ − তহবিল − কিস্তি",
    descEn: "Deterministic formula computing how much room remains for any instalment.",
    descBn: "আয় থেকে খরচ, তহবিল ও কিস্তি বাদ দিয়ে নিরাপদ সীমা হিসাব করে।",
  },
  {
    id: "eng-risk",
    col: 3,
    status: "simulated",
    en: "Repayment risk model",
    bn: "পরিশোধ ঝুঁকি মডেল",
    subEn: "XGBoost",
    subBn: "XGBoost",
    descEn: "Estimates 6-month repayment difficulty probability (simulated now).",
    descBn: "আগামী ৬ মাসে কিস্তি সমস্যার সম্ভাবনা অনুমান করে (বর্তমানে সিমুলেটেড)।",
  },
  {
    id: "eng-shap",
    col: 3,
    status: "simulated",
    en: "Explainer",
    bn: "ব্যাখ্যাকারী",
    subEn: "SHAP",
    subBn: "SHAP",
    descEn: "Breaks down which factors push risk up or down in plain language.",
    descBn: "কোন কারণগুলো ঝুঁকি বাড়াচ্ছে বা কমাচ্ছে তা সহজ ভাষায় দেখায়।",
  },
  {
    id: "eng-pattern",
    col: 3,
    status: "simulated",
    en: "Group pattern detector",
    bn: "দলগত প্রবণতা শনাক্তকারী",
    descEn: "Spots shared delays across a centre after floods or local shocks.",
    descBn: "বন্যা বা স্থানীয় দুর্যোগের পর দলের যৌথ বিলম্ব শনাক্ত করে।",
  },
  {
    id: "eng-timing",
    col: 3,
    status: "simulated",
    en: "Payment timing predictor",
    bn: "পরিশোধের সময় পূর্বাভাস",
    descEn: "Forecasts expected meeting-day collections and mobile-money timing.",
    descBn: "সভার দিনের সম্ভাব্য আদায় ও মোবাইল মানি পরিশোধের সময় অনুমান করে।",
  },
  {
    id: "eng-options",
    col: 3,
    status: "live",
    en: "Options optimiser",
    bn: "বিকল্প সমন্বয়কারী",
    subEn: "safer loan / restructuring within the line",
    subBn: "সীমার মধ্যে নিরাপদ ঋণ / পুনর্গঠন",
    descEn: "Finds the lowest-cost loan or restructuring plan inside the safe line.",
    descBn: "নিরাপদ সীমার ভেতরে সবচেয়ে সাশ্রয়ী ঋণ বা পুনর্গঠন প্রস্তাব করে।",
  },
  {
    id: "eng-policy",
    col: 3,
    status: "live",
    en: "Policy & approval rules",
    bn: "নীতিমালা ও অনুমোদনের নিয়ম",
    descEn: "Enforces 24-month caps, fairness guards, and human approval roles.",
    descBn: "২৪ মাসের সীমা, ন্যায্যতার সুরক্ষা ও মানুষের অনুমোদন নিশ্চিত করে।",
  },

  // Col 4: What people see
  {
    id: "out-workspace",
    col: 4,
    status: "live",
    en: "Officer workspace",
    bn: "কর্মকর্তার কর্মক্ষেত্র",
    descEn: "Daily priorities ranked by household strain and upcoming meetings.",
    descBn: "পরিবারের চাপ অনুযায়ী দৈনিক অগ্রাধিকারের তালিকা দেখায়।",
  },
  {
    id: "out-brief",
    col: 4,
    status: "live",
    en: "Meeting brief",
    bn: "সভার সংক্ষিপ্তসার",
    descEn: "Highlights who needs a quiet conversation before collection starts.",
    descBn: "কিস্তি তোলার আগে কার সঙ্গে কথা বলা দরকার তা জানিয়ে দেয়।",
  },
  {
    id: "out-result",
    col: 4,
    status: "live",
    en: "Application result & risk reading",
    bn: "আবেদনের ফলাফল ও ঝুঁকি পাঠ",
    descEn: "Shows Safe Line, risk gauge, factor drivers, and safer alternatives.",
    descBn: "নিরাপদ সীমা, ঝুঁকির মিটার, কারণ ও নিরাপদ বিকল্প দেখায়।",
  },
  {
    id: "out-followup",
    col: 4,
    status: "live",
    en: "Follow-up & restructuring",
    bn: "ফলো-আপ ও পুনর্গঠন",
    descEn: "Recalculates reduced-income capacity and prepares restructuring proposals.",
    descBn: "কমে যাওয়া আয়ে নতুন সামর্থ্য হিসাব করে পুনর্গঠনের প্রস্তাব তৈরি করে।",
  },
  {
    id: "out-approval",
    col: 4,
    status: "live",
    en: "Manager approval",
    bn: "শাখা ব্যবস্থাপকের অনুমোদন",
    descEn: "Captures branch manager sign-off before any schedule change takes effect.",
    descBn: "সময়সূচি পরিবর্তনের আগে শাখা ব্যবস্থাপকের অনুমোদন নথিভুক্ত করে।",
  },
  {
    id: "out-borrower",
    col: 4,
    status: "live",
    en: "Borrower portal",
    bn: "বরোয়ার পোর্টাল",
    descEn: "Explains safe line, offers, and approved changes in plain Bangla.",
    descBn: "সহজ বাংলায় নিরাপদ সীমা, প্রস্তাব ও অনুমোদিত পরিবর্তন দেখায়।",
  },
  {
    id: "out-audit",
    col: 4,
    status: "live",
    en: "Audit log",
    bn: "অডিট লগ",
    descEn: "Records who decided, when, and what changed for accountability.",
    descBn: "কে, কখন, কী সিদ্ধান্ত নিয়েছে তা স্বচ্ছতার জন্য সংরক্ষণ করে।",
  },
];

const EDGES = [
  ["src-borrower", "api-core"],
  ["src-collect", "api-core"],
  ["src-mis", "api-core"],
  ["src-cib", "api-core"],
  ["src-mfs", "api-core"],
  ["src-climate", "api-core"],
  ["src-evidence", "api-core"],
  ["api-core", "feat-profile"],
  ["feat-profile", "eng-safeline"],
  ["feat-profile", "eng-risk"],
  ["feat-profile", "eng-shap"],
  ["feat-profile", "eng-pattern"],
  ["feat-profile", "eng-timing"],
  ["feat-profile", "eng-options"],
  ["feat-profile", "eng-policy"],
  ["eng-safeline", "out-result"],
  ["eng-risk", "eng-shap"],
  ["eng-risk", "out-result"],
  ["eng-shap", "out-result"],
  ["eng-pattern", "out-brief"],
  ["eng-pattern", "out-workspace"],
  ["eng-timing", "out-brief"],
  ["eng-options", "out-result"],
  ["eng-options", "out-followup"],
  ["eng-policy", "out-followup"],
  ["eng-policy", "out-approval"],
  ["out-approval", "out-borrower"],
  ["out-approval", "out-audit"],
];

function buildTourSteps(language) {
  const bn = language === "bn";
  const risk = computeRiskReading();
  const rahimaLoan = activeLoansByBorrower["RB-2041"] || {
    remainingBalance: 18500,
    monthlyEquivalent: 2500,
  };
  const restrucOpts = computeRestructuringOptions({
    remainingBalance: rahimaLoan.remainingBalance || 18500,
    scheduledInstalment: rahimaLoan.monthlyEquivalent || 2500,
    availableCapacity: 1500,
  });
  const extendOpt = restrucOpts.find((o) => o.id === "extend") || {
    monthly: 1242,
  };

  return [
    {
      nodes: ["src-borrower", "src-collect", "src-cib", "src-evidence", "api-core"],
      edges: [
        "src-borrower->api-core",
        "src-collect->api-core",
        "src-cib->api-core",
        "src-evidence->api-core",
      ],
      caption: bn
        ? `১/৬ · ${bnDigits(loans.length)}টি ঋণদাতার ঋণ, সাপ্তাহিক কিস্তি ও পরিবারের বাজেট তথ্য আসে।`
        : `1/6 · Her loans from ${loans.length} lenders, weekly repayments and household budget come in.`,
    },
    {
      nodes: ["api-core", "feat-profile", "eng-safeline"],
      edges: ["api-core->feat-profile", "feat-profile->eng-safeline"],
      caption: bn
        ? `২/৬ · নিরাপদ সীমা: ${money(household.income, "bn")} − ${money(household.essentials, "bn")} − ${money(household.buffer, "bn")} − ${money(household.existing, "bn")} = ${money(household.additional, "bn")} জায়গা।`
        : `2/6 · Safe line: ${money(household.income, "en")} − ${money(household.essentials, "en")} − ${money(household.buffer, "en")} − ${money(household.existing, "en")} = ${money(household.additional, "en")} room.`,
    },
    {
      nodes: ["feat-profile", "eng-risk", "eng-shap", "out-result"],
      edges: [
        "feat-profile->eng-risk",
        "eng-risk->eng-shap",
        "eng-shap->out-result",
      ],
      caption: bn
        ? `৩/৬ · ঝুঁকি ${bnDigits(risk.pct)}% — ${bnDigits(loans.length)}টি ঋণ, অন্য ঋণ শোধে ঋণ ও বাড়তি বিলম্ব।`
        : `3/6 · Risk ${risk.pct}% — ${loans.length} lenders, borrowing to repay, rising delays.`,
    },
    {
      nodes: [
        "src-collect",
        "src-climate",
        "api-core",
        "feat-profile",
        "eng-pattern",
        "eng-timing",
        "out-brief",
        "out-workspace",
      ],
      edges: [
        "src-collect->api-core",
        "src-climate->api-core",
        "api-core->feat-profile",
        "feat-profile->eng-pattern",
        "feat-profile->eng-timing",
        "eng-pattern->out-brief",
        "eng-pattern->out-workspace",
        "eng-timing->out-brief",
      ],
      caption: bn
        ? "৪/৬ · সভার দিন: 'কিস্তি তোলার আগে রহিমার সঙ্গে কথা বলুন'।"
        : "4/6 · Meeting day: 'Talk to Rahima before collecting'.",
    },
    {
      nodes: ["feat-profile", "eng-options", "eng-policy", "out-followup"],
      edges: [
        "feat-profile->eng-options",
        "feat-profile->eng-policy",
        "eng-options->out-followup",
        "eng-policy->out-followup",
      ],
      caption: bn
        ? `৫/৬ · নতুন ঋণ নয়। মেয়াদ বাড়ান: মাসে ${money(extendOpt.monthly, "bn")}, সীমার নিচে।`
        : `5/6 · No new loan. Extend term: ${money(extendOpt.monthly, "en")}/month, under the line.`,
    },
    {
      nodes: ["eng-policy", "out-approval", "out-borrower", "out-audit"],
      edges: [
        "eng-policy->out-approval",
        "out-approval->out-borrower",
        "out-approval->out-audit",
      ],
      caption: bn
        ? "৬/৬ · মানুষ অনুমোদন করেন, রহিমাকে বাংলায় দেখানো হয় ও লগে থাকে।"
        : "6/6 · Approved by a person, shown to Rahima in Bangla, logged.",
    },
  ];
}

function getFallbackCoords() {
  const colX = [105, 310, 515, 735, 965];
  const counts = [7, 1, 1, 7, 7];
  const seen = [0, 0, 0, 0, 0];
  const coords = {};
  NODES.forEach((n) => {
    const idx = seen[n.col]++;
    const total = counts[n.col];
    const spacing = total === 1 ? 0 : 440 / (total - 1);
    const y = total === 1 ? 260 : 40 + idx * spacing;
    coords[n.id] = { x: colX[n.col], y, left: colX[n.col] - 80, right: colX[n.col] + 80 };
  });
  return coords;
}

export default function SystemArchitecture({ language = "en" }) {
  const bn = language === "bn";
  const t = (b, e) => (bn ? b : e);
  const canvasRef = useRef(null);
  const nodeRefs = useRef({});

  const reducedMotion =
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const tourSteps = useMemo(() => buildTourSteps(language), [language]);

  const [mode, setMode] = useState("idle"); // "idle" | "tour" | "all"
  const [tourIdx, setTourIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hoveredNodeId, setHoveredNodeId] = useState(null);
  const [coords, setCoords] = useState(getFallbackCoords);
  const [canvasSize, setCanvasSize] = useState({ w: 1080, h: 520 });

  useEffect(() => {
    const measure = () => {
      const box = canvasRef.current;
      if (!box) return;
      const rect = box.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const next = {};
      NODES.forEach((n) => {
        const el = nodeRefs.current[n.id];
        if (!el) return;
        const r = el.getBoundingClientRect();
        next[n.id] = {
          x: r.left - rect.left + r.width / 2,
          y: r.top - rect.top + r.height / 2,
          left: r.left - rect.left,
          right: r.left - rect.left + r.width,
        };
      });
      if (Object.keys(next).length > 0) {
        setCoords(next);
        setCanvasSize({ w: rect.width, h: rect.height });
      }
    };
    measure();
    if (typeof window === "undefined") return undefined;
    window.addEventListener("resize", measure);
    const tmr = globalThis.setTimeout(measure, 80);
    return () => {
      window.removeEventListener("resize", measure);
      globalThis.clearTimeout(tmr);
    };
  }, [language]);

  useEffect(() => {
    if (mode !== "tour" || paused) return undefined;
    const tmr = globalThis.setTimeout(() => {
      if (tourIdx < tourSteps.length - 1) {
        setTourIdx((i) => i + 1);
      } else {
        setMode("all");
      }
    }, 2500);
    return () => globalThis.clearTimeout(tmr);
  }, [mode, paused, tourIdx, tourSteps.length]);

  useEffect(() => {
    if (mode !== "all") return undefined;
    if (tourIdx !== tourSteps.length - 1) return undefined;
    const tmr = globalThis.setTimeout(() => {
      setMode("idle");
      setTourIdx(0);
    }, 2000);
    return () => globalThis.clearTimeout(tmr);
  }, [mode, tourIdx, tourSteps.length]);

  const activeNodeSet = useMemo(() => {
    if (hoveredNodeId) {
      const set = new Set([hoveredNodeId]);
      EDGES.forEach(([a, b]) => {
        if (a === hoveredNodeId) set.add(b);
        if (b === hoveredNodeId) set.add(a);
      });
      return set;
    }
    if (mode === "tour") {
      return new Set(tourSteps[tourIdx]?.nodes || []);
    }
    if (mode === "all") {
      return new Set(NODES.map((n) => n.id));
    }
    return null;
  }, [hoveredNodeId, mode, tourIdx, tourSteps]);

  const activeEdgeSet = useMemo(() => {
    if (hoveredNodeId) {
      const set = new Set();
      EDGES.forEach(([a, b]) => {
        if (a === hoveredNodeId || b === hoveredNodeId) {
          set.add(`${a}->${b}`);
        }
      });
      return set;
    }
    if (mode === "tour") {
      return new Set(tourSteps[tourIdx]?.edges || []);
    }
    if (mode === "all") {
      return new Set(EDGES.map(([a, b]) => `${a}->${b}`));
    }
    return null;
  }, [hoveredNodeId, mode, tourIdx, tourSteps]);

  const hoveredNode = hoveredNodeId
    ? NODES.find((n) => n.id === hoveredNodeId)
    : null;

  function startTour() {
    setHoveredNodeId(null);
    setTourIdx(0);
    setPaused(false);
    setMode("tour");
  }

  return (
    <section
      className="arch-panel"
      aria-labelledby="arch-title"
      onKeyDown={(e) => {
        if (e.code === "Space" && e.target.tagName !== "BUTTON") {
          e.preventDefault();
          if (mode === "tour") setPaused((p) => !p);
          else startTour();
        }
      }}
    >
      <div className="arch-top-bar">
        <div>
          <p className="arch-eyebrow">
            {t("সিস্টেম আর্কিটেকচার", "System architecture")}
          </p>
          <h2 id="arch-title">
            {t(
              "পরিবার থেকে সিদ্ধান্ত পর্যন্ত তথ্যের প্রবাহ",
              "How data flows from household to decision",
            )}
          </h2>
        </div>

        <div className="arch-controls">
          <button
            type="button"
            className="arch-tour-btn"
            onClick={startTour}
          >
            ▶ {t("রহিমার ধাপ দেখুন", "Follow Rahima")}
          </button>
          <button
            type="button"
            className="arch-secondary-btn"
            onClick={() => {
              setHoveredNodeId(null);
              setMode((m) => (m === "all" ? "idle" : "all"));
            }}
          >
            {mode === "all"
              ? t("স্বাভাবিক অবস্থায় ফিরুন", "Reset view")
              : t("সব দেখুন", "Show all")}
          </button>
          {mode === "tour" && (
            <div className="arch-step-controls">
              <button
                type="button"
                className="arch-secondary-btn"
                disabled={tourIdx === 0}
                onClick={() => {
                  setPaused(true);
                  setTourIdx((i) => Math.max(0, i - 1));
                }}
              >
                {t("পূর্ববর্তী", "Prev")}
              </button>
              <button
                type="button"
                className="arch-secondary-btn"
                onClick={() => setPaused((p) => !p)}
              >
                {paused ? t("চালু", "Play") : t("বিরতি", "Pause")}
              </button>
              <button
                type="button"
                className="arch-secondary-btn"
                disabled={tourIdx >= tourSteps.length - 1}
                onClick={() => {
                  setPaused(true);
                  setTourIdx((i) => Math.min(tourSteps.length - 1, i + 1));
                }}
              >
                {t("পরবর্তী", "Next")}
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="arch-canvas" ref={canvasRef}>
        <svg
          className="arch-svg"
          viewBox={`0 0 ${canvasSize.w} ${canvasSize.h}`}
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {EDGES.map(([fromId, toId]) => {
            const from = coords[fromId];
            const to = coords[toId];
            if (!from || !to) return null;
            const x1 = from.right ?? from.x + 60;
            const y1 = from.y;
            const x2 = to.left ?? to.x - 60;
            const y2 = to.y;
            const dx = Math.max(40, (x2 - x1) * 0.5);
            const d = `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`;
            const key = `${fromId}->${toId}`;
            const isActive = activeEdgeSet ? activeEdgeSet.has(key) : false;
            const isDimmed = activeEdgeSet ? !isActive : false;

            return (
              <g key={key}>
                <path
                  d={d}
                  className={`arch-edge ${isActive ? "active" : ""} ${isDimmed ? "dimmed" : ""} ${!activeEdgeSet ? "idle-pulse" : ""}`}
                />
                {isActive && !reducedMotion && (
                  <circle r="3.5" className="arch-dot-travel">
                    <animateMotion dur="1.6s" repeatCount="indefinite" path={d} />
                  </circle>
                )}
              </g>
            );
          })}
        </svg>

        <div className="arch-columns">
          {COLUMNS.map((col, colIdx) => (
            <div key={col.id} className="arch-col">
              <p className="arch-col-label">{t(col.bn, col.en)}</p>
              <div className="arch-col-nodes">
                {NODES.filter((n) => n.col === colIdx).map((node) => {
                  const isActive = activeNodeSet
                    ? activeNodeSet.has(node.id)
                    : false;
                  const isDimmed = activeNodeSet ? !isActive : false;
                  return (
                    <button
                      key={node.id}
                      type="button"
                      ref={(el) => {
                        nodeRefs.current[node.id] = el;
                      }}
                      className={`arch-node ${isActive ? "active" : ""} ${isDimmed ? "dimmed" : ""}`}
                      onMouseEnter={() => setHoveredNodeId(node.id)}
                      onMouseLeave={() => setHoveredNodeId(null)}
                      onFocus={() => setHoveredNodeId(node.id)}
                      onBlur={() => setHoveredNodeId(null)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          setHoveredNodeId((prev) =>
                            prev === node.id ? null : node.id,
                          );
                        }
                      }}
                    >
                      <span
                        className={`arch-status-dot ${node.status}`}
                        aria-hidden="true"
                      />
                      <span className="arch-node-text">
                        <strong>{t(node.bn, node.en)}</strong>
                        {(node.subEn || node.subBn) && (
                          <small>{t(node.subBn, node.subEn)}</small>
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      {hoveredNode && (
        <div className="arch-tooltip" role="status" aria-live="polite">
          <span className={`arch-status-dot ${hoveredNode.status}`} aria-hidden="true" />
          <div>
            <strong>{t(hoveredNode.bn, hoveredNode.en)}</strong>{" "}
            <span className="arch-tooltip-status">
              ({t(STATUS_META[hoveredNode.status].bn, STATUS_META[hoveredNode.status].en)})
            </span>
            <p>{t(hoveredNode.descBn, hoveredNode.descEn)}</p>
          </div>
        </div>
      )}

      {mode === "tour" && (
        <div className="arch-caption-bar" role="status" aria-live="polite">
          <span>{tourSteps[tourIdx]?.caption}</span>
        </div>
      )}

      <div className="arch-bottom-meta">
        <div className="arch-legend" aria-label={t("স্থিতি নির্দেশিকা", "Status legend")}>
          <span>
            <i className="arch-status-dot live" aria-hidden="true" />
            {t(STATUS_META.live.bn, STATUS_META.live.en)}
          </span>
          <span>
            <i className="arch-status-dot simulated" aria-hidden="true" />
            {t(STATUS_META.simulated.bn, STATUS_META.simulated.en)}
          </span>
          <span>
            <i className="arch-status-dot build" aria-hidden="true" />
            {t(STATUS_META.build.bn, STATUS_META.build.en)}
          </span>
        </div>

        <div className="arch-tech-strip" aria-label={t("প্রযুক্তি তালিকা", "Tech stack")}>
          {[
            ["React + Vite (frontend)", "React + Vite (ফ্রন্টএন্ড)"],
            ["FastAPI (API, build phase)", "FastAPI (API, বিল্ড পর্ব)"],
            ["Python", "Python"],
            ["XGBoost", "XGBoost"],
            ["SHAP", "SHAP"],
            [
              "Training data: Home Credit (proxy) + synthetic Bangladesh scenarios",
              "প্রশিক্ষণ ডেটা: Home Credit (প্রক্সি) + বাংলাদেশের কৃত্রিম পরিস্থিতি",
            ],
          ].map(([en, bnLabel]) => (
            <span key={en} className="arch-tech-chip">
              {t(bnLabel, en)}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
