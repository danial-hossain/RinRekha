// Pure rule-based assessment calculator for walk-in household preview.
// Provisional only; requires officer verification.

import { bnDigits } from "../data.js";

export const SAMPLE_FLAT_SERVICE_RATE = 0.12;

export function computeSamplePricing(
  principal = 0,
  months = 12,
  rate = SAMPLE_FLAT_SERVICE_RATE,
) {
  const p = Math.max(0, Number(principal) || 0);
  const m = Math.max(1, Number(months) || 12);
  const serviceCharge = Math.round(p * rate * (m / 12));
  const totalToRepay = p + serviceCharge;
  const monthlyPrincipal = Math.round(p / m);
  const monthlyInclCharge = Math.round(totalToRepay / m);
  return {
    ratePct: Math.round(rate * 100),
    serviceCharge,
    totalToRepay,
    monthlyPrincipal,
    monthlyInclCharge,
  };
}

export const SEASONAL_MONTHS = [
  { id: "boishakh", en: "Boishakh", bn: "বৈশাখ", defaultIncome: 30000 },
  { id: "joishtho", en: "Joishtho", bn: "জ্যৈষ্ঠ", defaultIncome: 26000 },
  { id: "asharh", en: "Asharh", bn: "আষাঢ়", defaultIncome: 20000 },
  { id: "srabon", en: "Srabon", bn: "শ্রাবণ", defaultIncome: 18000 },
  { id: "bhadro", en: "Bhadro", bn: "ভাদ্র", defaultIncome: 19000 },
  { id: "ashwin", en: "Ashwin", bn: "আশ্বিন", defaultIncome: 21000 },
  { id: "kartik", en: "Kartik", bn: "কার্তিক", defaultIncome: 22000 },
  { id: "agrahayan", en: "Agrahayan", bn: "অগ্রহায়ণ", defaultIncome: 32000 },
  { id: "poush", en: "Poush", bn: "পৌষ", defaultIncome: 28000 },
  { id: "magh", en: "Magh", bn: "মাঘ", defaultIncome: 25000 },
  { id: "falgun", en: "Falgun", bn: "ফাল্গুন", defaultIncome: 24000 },
  { id: "chaitra", en: "Chaitra", bn: "চৈত্র", defaultIncome: 25000 },
];

export function getDtiTone(dtiPct) {
  if (dtiPct > 40) return "bad";
  if (dtiPct >= 30) return "warn";
  return "neutral";
}

function parsePositive(value) {
  if (value === "" || value === null || value === undefined) return null;
  const num = Number(value);
  if (Number.isNaN(num) || num <= 0) return null;
  return num;
}

function parseNonNegative(value, fallback = 0) {
  if (value === "" || value === null || value === undefined) return fallback;
  const num = Number(value);
  if (Number.isNaN(num) || num < 0) return fallback;
  return num;
}

export function computeAssessment(
  values = {},
  loanDrafts = [],
  bankDraft = null,
  shock = null,
) {
  const income = parsePositive(values.income);
  const expenses = parsePositive(values.expenses);
  const buffer = parseNonNegative(values.buffer, 0);
  const requestedAmount = parsePositive(values.amount);
  const months = parsePositive(values.months) || 12;

  const allLoans = [...loanDrafts];
  if (
    bankDraft &&
    (String(bankDraft.monthly || "").trim() !== "" ||
      String(bankDraft.balance || "").trim() !== "")
  ) {
    allLoans.push(bankDraft);
  }

  const activeLoans = allLoans.filter(
    (l) => Number(l.monthly) > 0 || Number(l.balance) > 0,
  );
  const hasMissingLoanAmount = activeLoans.some(
    (l) => String(l.monthly ?? "").trim() === "" || Number.isNaN(Number(l.monthly)),
  );

  const missingData =
    income === null ||
    expenses === null ||
    requestedAmount === null ||
    hasMissingLoanAmount;

  if (missingData) {
    return {
      missingData: true,
      category: "Insufficient Data",
      lenderCount: activeLoans.length,
      existingMonthly: 0,
      proposedMonthly: requestedAmount ? Math.round(requestedAmount / months) : 0,
      totalCapacity: 0,
      totalInstalments: 0,
      within: 0,
      over: 0,
      remaining: 0,
      reasons: [
        {
          en: "Income, essential expenses, or existing loan instalment details are missing.",
          bn: "আয়, জরুরি খরচ বা বিদ্যমান ঋণের কিস্তির তথ্য অসম্পূর্ণ রয়েছে।",
        },
        {
          en: "Missing information never means zero risk; verify household figures before deciding.",
          bn: "তথ্য না থাকা মানে ঝুঁকি নেই এমন নয়; সিদ্ধান্তের আগে পরিবারের তথ্য যাচাই করুন।",
        },
      ],
      options: [],
    };
  }

  const existingMonthly = activeLoans.reduce(
    (sum, l) => sum + parseNonNegative(l.monthly, 0),
    0,
  );
  const lenderCount = activeLoans.length;
  const hasRepayAnotherLoan = activeLoans.some((l) =>
    /repay|another|refinance|অন্য/i.test(l.purpose || ""),
  );

  const effectiveIncome = shock ? Math.round(income * (1 - shock.cut)) : income;
  const effectiveExpenses = shock ? expenses + shock.extra : expenses;

  const baseCapacity = Math.max(0, income - expenses - buffer);
  const totalCapacity = Math.max(0, effectiveIncome - effectiveExpenses - buffer);
  const proposedMonthly = Math.round(requestedAmount / months);
  const baseTotalInstalments = existingMonthly + proposedMonthly;
  const totalInstalments = existingMonthly + proposedMonthly;
  const availableForNew = totalCapacity - existingMonthly;
  const remaining = totalCapacity - totalInstalments;
  const within = Math.max(0, Math.min(proposedMonthly, availableForNew));
  const over = Math.max(0, totalInstalments - totalCapacity);
  const dtiPct =
    effectiveIncome > 0
      ? Math.round((totalInstalments / effectiveIncome) * 100)
      : 0;
  const dtiTone = getDtiTone(dtiPct);

  // Baseline class is never upgraded to Distress-driven solely due to shock exposure.
  const baseOver = Math.max(0, baseTotalInstalments - baseCapacity);
  const baseRemaining = baseCapacity - baseTotalInstalments;

  let category = "Productive";
  if (baseOver > 0 && (lenderCount >= 3 || hasRepayAnotherLoan)) {
    category = "Distress-driven";
  } else if (baseOver > 0 || baseRemaining < baseCapacity * 0.1) {
    category = "Stretched";
  }

  const reasons = [];
  reasons.push({
    en: `${lenderCount} active ${lenderCount === 1 ? "lender" : "lenders"} (${existingMonthly.toLocaleString("en-IN")} Tk/month existing)`,
    bn: `${bnDigits(lenderCount)}টি সক্রিয় ঋণ (বিদ্যমান কিস্তি ৳${bnDigits(existingMonthly.toLocaleString("en-IN"))}/মাস)`,
  });

  if (over > 0) {
    reasons.push({
      en: `Requested instalment exceeds available capacity by Tk ${over.toLocaleString("en-IN")}`,
      bn: `প্রস্তাবিত কিস্তি পরিবারের সামর্থ্যের চেয়ে ৳${bnDigits(over.toLocaleString("en-IN"))} বেশি`,
    });
  } else if (remaining < totalCapacity * 0.1) {
    reasons.push({
      en: `Leaves Tk ${remaining.toLocaleString("en-IN")} margin (under 10% of total capacity)`,
      bn: `কিস্তির পর মাত্র ৳${bnDigits(remaining.toLocaleString("en-IN"))} অবশিষ্ট থাকে (মোট সামর্থ্যের ১০%-এর কম)`,
    });
  } else {
    reasons.push({
      en: `Within the Safe Line with Tk ${remaining.toLocaleString("en-IN")} monthly margin`,
      bn: `নিরাপদ সীমার ভেতরে রয়েছে; মাসে ৳${bnDigits(remaining.toLocaleString("en-IN"))} অবশিষ্ট থাকে`,
    });
  }

  if (hasRepayAnotherLoan) {
    reasons.push({
      en: "At least one loan purpose indicates repaying another loan",
      bn: "অন্তত একটি ঋণের উদ্দেশ্য অন্য ঋণ পরিশোধ বলে উল্লেখ আছে",
    });
  }

  if (shock) {
    reasons.push({
      en: `Stress test applied: ${shock.en}`,
      bn: `চাপ পরীক্ষা প্রয়োগ করা হয়েছে: ${shock.bn}`,
    });
  }

  const buildOption = (id, en, bn, amount, termMonths) => {
    const monthly = Math.round(amount / termMonths);
    const optTotal = existingMonthly + monthly;
    const optRemaining = totalCapacity - optTotal;
    const optOver = Math.max(0, optTotal - totalCapacity);
    const optWithin = Math.max(0, Math.min(monthly, availableForNew));
    return {
      id,
      en,
      bn,
      amount,
      months: termMonths,
      monthly,
      within: optWithin,
      over: optOver,
      remaining: optRemaining,
    };
  };

  const options = [
    buildOption(
      "original",
      "Original request",
      "মূল আবেদন",
      requestedAmount,
      months,
    ),
    buildOption(
      "smaller",
      "Smaller loan",
      "তুলনামূলক ছোট ঋণ",
      Math.round(requestedAmount * 0.5),
      months,
    ),
    buildOption(
      "longer",
      "Longer term",
      "দীর্ঘ মেয়াদ",
      requestedAmount,
      months * 2,
    ),
    buildOption(
      "middle",
      "Middle option",
      "মাঝারি বিকল্প",
      Math.round(requestedAmount * 0.75),
      Math.max(months + 6, Math.round(months * 1.5)),
    ),
  ];

  return {
    missingData: false,
    category,
    lenderCount,
    effectiveIncome,
    effectiveExpenses,
    buffer,
    requestedAmount,
    months,
    existingMonthly,
    proposedMonthly,
    totalCapacity,
    totalInstalments,
    within,
    over,
    remaining,
    dtiPct,
    dtiTone,
    reasons,
    options,
  };
}
