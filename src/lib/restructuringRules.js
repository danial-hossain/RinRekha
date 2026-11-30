// Rule-based restructuring & difficulty suggestion helpers.
// Proposal support only; decisions require officer and manager approval.

export const REASONS = [
  { id: "illness", en: "Illness", bn: "অসুস্থতা" },
  { id: "business_loss", en: "Business loss", bn: "ব্যবসায় ক্ষতি" },
  { id: "flood", en: "Flood / disaster", bn: "বন্যা / দুর্যোগ" },
  {
    id: "other_loans",
    en: "Pressure from other loans",
    bn: "অন্য ঋণের চাপ",
  },
  { id: "work_stopped", en: "Work stopped", bn: "কাজ বন্ধ" },
  { id: "no_contact", en: "Could not contact", bn: "যোগাযোগ করা যায়নি" },
];

export const DIFFICULTIES = [
  { id: "temporary", en: "Temporary", bn: "সাময়িক" },
  { id: "long_term", en: "Long-term", bn: "দীর্ঘমেয়াদি" },
  {
    id: "no_capacity",
    en: "No current capacity",
    bn: "বর্তমানে পরিশোধের সামর্থ্য নেই",
  },
];

export function suggestDifficulty(reasonId) {
  if (reasonId === "business_loss" || reasonId === "work_stopped") {
    return "long_term";
  }
  if (reasonId === "other_loans") {
    return "long_term";
  }
  return "temporary";
}

export function computeRestructuringOptions({
  remainingBalance,
  scheduledInstalment,
  availableCapacity,
}) {
  const balance = Math.max(0, Number(remainingBalance) || 0);
  const currentMonthly = Math.max(1, Number(scheduledInstalment) || 1);
  const capacity = Math.max(0, Number(availableCapacity) || 0);

  const remainingMonths = Math.max(1, Math.ceil(balance / currentMonthly));
  const extendedMonths = Math.min(24, remainingMonths * 2);
  const extendedMonthly = Math.round(balance / extendedMonths);

  const pauseTotalMonths = Math.min(24, extendedMonths + 2);
  const pauseRepayMonths = Math.max(1, pauseTotalMonths - 2);
  const pauseMonthly = Math.round(balance / pauseRepayMonths);

  const seasonalMonths = Math.min(24, Math.max(2, Math.ceil(remainingMonths * 1.2)));
  const avgSeasonalMonthly = balance / seasonalMonths;
  const goodMonthly = Math.round(avgSeasonalMonthly * 1.25);
  const leanMonthly = Math.round(avgSeasonalMonthly * 0.75);

  return [
    {
      id: "keep",
      en: "Keep current schedule",
      bn: "বর্তমান সময়সূচি বজায় রাখুন",
      monthly: currentMonthly,
      months: remainingMonths,
      withinSafeLine: currentMonthly <= capacity,
      pauseMonths: 0,
      seasonal: null,
    },
    {
      id: "extend",
      en: "Extend term",
      bn: "মেয়াদ বাড়ান",
      monthly: extendedMonthly,
      months: extendedMonths,
      withinSafeLine: extendedMonthly <= capacity,
      pauseMonths: 0,
      seasonal: null,
    },
    {
      id: "pause_extend",
      en: "Pause 2 months then extended term",
      bn: "২ মাস বিরতি দিয়ে বর্ধিত মেয়াদ",
      monthly: pauseMonthly,
      months: pauseTotalMonths,
      withinSafeLine: pauseMonthly <= capacity,
      pauseMonths: 2,
      seasonal: null,
    },
    {
      id: "seasonal",
      en: "Seasonal schedule",
      bn: "মৌসুমি কিস্তি সময়সূচি",
      monthly: leanMonthly,
      months: seasonalMonths,
      withinSafeLine: leanMonthly <= capacity && goodMonthly <= capacity,
      pauseMonths: 0,
      seasonal: {
        good: goodMonthly,
        lean: leanMonthly,
      },
    },
  ];
}

export function getApprovalRole(optionId, difficulty) {
  if (difficulty === "no_capacity") {
    return {
      role: "area_management",
      en: "Area management / committee",
      bn: "এলাকা ব্যবস্থাপনা / কমিটি",
    };
  }
  if (optionId === "watch" || optionId === "keep") {
    return {
      role: "field_officer",
      en: "Field officer",
      bn: "মাঠ কর্মকর্তা",
    };
  }
  if (optionId === "extend" || optionId === "pause_extend") {
    return {
      role: "branch_manager",
      en: "Branch manager",
      bn: "শাখা ব্যবস্থাপক",
    };
  }
  return {
    role: "area_management",
    en: "Area management / committee",
    bn: "এলাকা ব্যবস্থাপনা / কমিটি",
  };
}

export const POLICY_OPTIONS = [
  {
    id: "savings_adjust",
    en: "Adjust from member savings",
    bn: "সদস্যের সঞ্চয় থেকে সমন্বয়",
    requiresConsent: true,
    noteEn: "Subject to institutional policy",
    noteBn: "প্রাতিষ্ঠানিক নীতিমালা সাপেক্ষে",
  },
  {
    id: "insurance_fund",
    en: "Check loan insurance / protection fund",
    bn: "ঋণ বীমা / সুরক্ষা তহবিল যাচাই",
    requiresConsent: false,
    noteEn:
      "Subject to institutional policy · for illness, death of an earning member, major asset loss or disaster",
    noteBn:
      "প্রাতিষ্ঠানিক নীতিমালা সাপেক্ষে · অসুস্থতা, উপার্জনক্ষম সদস্যের মৃত্যু, বড় সম্পদ ক্ষতি বা দুর্যোগের ক্ষেত্রে",
  },
  {
    id: "family_guarantor",
    en: "Involve family / guarantor respectfully",
    bn: "পরিবার / জামিনদারকে সম্মানজনকভাবে যুক্ত করুন",
    requiresConsent: true,
    noteEn: "Subject to institutional policy · No pressure, threats or public shaming",
    noteBn:
      "প্রাতিষ্ঠানিক নীতিমালা সাপেক্ষে · কোনো চাপ, হুমকি বা জনসম্মুখে অপমান নয়",
  },
];
