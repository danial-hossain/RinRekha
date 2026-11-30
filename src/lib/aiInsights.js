// Pure rule-based helpers for simulated RinRekha insight cards, gauges, and tables.
// No ML libraries or external calls; transparent rules over local fixtures.

export function computeRiskReading({
  lenders = 4,
  borrowingToRepay = true,
  seasonalSwing = true,
  crossesSafeLine = true,
  regularSavings = true,
} = {}) {
  let pct = 28;
  const factors = [];

  if (lenders >= 3) {
    pct += 16;
    factors.push({
      id: "lenders",
      delta: 16,
      en: `${lenders} active lenders`,
      bn: `${lenders}টি সক্রিয় ঋণ`,
    });
  }
  if (borrowingToRepay) {
    pct += 14;
    factors.push({
      id: "repay_loop",
      delta: 14,
      en: "Borrowing to repay another loan",
      bn: "অন্য ঋণ শোধ করতে নতুন ঋণ",
    });
  }
  if (seasonalSwing) {
    pct += 9;
    factors.push({
      id: "seasonal",
      delta: 9,
      en: "Income swings by season",
      bn: "মৌসুমভেদে আয় ওঠানামা করে",
    });
  }
  if (crossesSafeLine) {
    pct += 13;
    factors.push({
      id: "safeline",
      delta: 13,
      en: "Instalment would cross the safe line",
      bn: "কিস্তি নিরাপদ সীমা অতিক্রম করবে",
    });
  }
  if (regularSavings) {
    pct -= 8;
    factors.push({
      id: "savings",
      delta: -8,
      en: "Regular savings",
      bn: "নিয়মিত সঞ্চয়",
    });
  }

  const clamped = Math.max(5, Math.min(95, pct));
  const band = clamped >= 60 ? "High" : clamped >= 35 ? "Medium" : "Low";
  const bandBn = clamped >= 60 ? "উচ্চ" : clamped >= 35 ? "মাঝারি" : "কম";

  return {
    pct: clamped,
    band,
    bandBn,
    factors,
    summaryEn:
      band === "High"
        ? "Multiple active loans and rising delays leave almost no buffer for a new instalment."
        : "Repayment capacity is manageable if instalments stay inside the safe line.",
    summaryBn:
      band === "High"
        ? "একাধিক চলতি ঋণ ও বাড়তি বিলম্বের কারণে নতুন কিস্তির জন্য প্রায় কোনো বাড়তি জায়গা নেই।"
        : "নিরাপদ সীমার ভেতরে থাকলে কিস্তি পরিশোধ করা সম্ভব।",
  };
}

export function pickSuggestedOption(
  options = [],
  capacity = 2000,
  { hasArrearsOrStrain = false } = {},
) {
  if (hasArrearsOrStrain) {
    const restructureOpt = options.find((o) => o.id === "restructure");
    if (restructureOpt) {
      return {
        suggestedId: restructureOpt.id,
        reasonEn: "Avoids new borrowing while current repayments are under strain",
        reasonBn: "চলতি কিস্তির চাপ থাকায় নতুন ঋণ এড়িয়ে পুনর্গঠন নিরাপদ",
      };
    }
  }
  const eligible = options.filter((o) => {
    const monthly = Number(o.monthly) || 0;
    const over = Boolean(o.over) || monthly > capacity;
    return !over && (Number(o.amount) || 0) > 0;
  });
  if (eligible.length === 0) return null;
  const best = [...eligible].sort((a, b) => {
    const totalA = Number(a.totalToRepay ?? a.amount) || 0;
    const totalB = Number(b.totalToRepay ?? b.amount) || 0;
    return totalA - totalB;
  })[0];
  return {
    suggestedId: best.id,
    reasonEn: "Stays under the safe line with the lowest total cost",
    reasonBn: "নিরাপদ সীমার মধ্যে থেকে সবচেয়ে কম মোট খরচে পরিশোধযোগ্য",
  };
}

export function buildRiskTrendSeries(history = []) {
  const lateCount = history.filter((h) => h.status === "late" || h.status === "partial").length;
  const base = lateCount >= 2 ? 42 : 24;
  return [
    { monthEn: "Sep", monthBn: "সেপ্টে", risk: base, projected: false, flood: false },
    { monthEn: "Oct", monthBn: "অক্টো", risk: Math.min(85, base + 12), projected: false, flood: false },
    { monthEn: "Nov", monthBn: "নভে", risk: Math.min(90, base + 22), projected: false, flood: false },
    { monthEn: "Dec", monthBn: "ডিসে", risk: Math.min(92, base + 28), projected: true, flood: false },
    { monthEn: "Jan", monthBn: "জানু", risk: Math.min(95, base + 34), projected: true, flood: true },
    { monthEn: "Feb", monthBn: "ফেব্রু", risk: Math.min(96, base + 38), projected: true, flood: true },
  ];
}

export const INITIAL_NOTEBOOK_ROWS = [
  { id: "nb-1", date: "2026-11-12", sales: 1420, flagged: false },
  { id: "nb-2", date: "2026-11-15", sales: 1380, flagged: false },
  { id: "nb-3", date: "2026-11-19", sales: 950, flagged: true },
  { id: "nb-4", date: "2026-11-23", sales: 1510, flagged: false },
  { id: "nb-5", date: "2026-11-27", sales: 1840, flagged: true },
];

const seenAnalysisKeys = new Set();

export function hasSeenAnalysis(key) {
  return seenAnalysisKeys.has(key);
}

export function markAnalysisSeen(key) {
  if (key) seenAnalysisKeys.add(key);
}

export function clearAnalysisSeen(key) {
  if (key) seenAnalysisKeys.delete(key);
}

export function resetAnalysisSession() {
  seenAnalysisKeys.clear();
}
