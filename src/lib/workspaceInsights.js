// Pure, rule-based insights for the Officer Workspace (#/workspace).
// No backend or ML; all outputs derive from shared sample data and state.

import { bnDigits, branchActiveHouseholds } from "../data.js";
import { getPerson } from "../data/people.js";
import {
  computeTotalArrears,
  normalizeRepaymentEntry,
} from "./repaymentSignals.js";
import { classifyBorrowerAttention } from "./collectionInsights.js";

const formatTkEn = (n) => `Tk ${Number(n).toLocaleString("en-IN")}`;
const formatTkBn = (n) => `৳${bnDigits(Number(n).toLocaleString("en-IN"))}`;

export function buildFloodWatchAlert(applicationsList = [], shocks = []) {
  const floodShock = shocks.find((s) => s.id === "flood") || {
    en: "Flood",
    bn: "বন্যা",
    cut: 0.4,
  };
  const lowLyingKeywords =
    /kazipur|char|natuarpara|belkuchi|tarash|কাজীপুর|চর|নাটুয়ারপাড়া|বেলকুচি|তাড়াশ/i;
  const affectedCount = applicationsList.filter((a) =>
    lowLyingKeywords.test(`${a.place || ""} ${a.placeBn || ""}`),
  ).length;

  return {
    districtEn: "Sirajganj",
    districtBn: "সিরাজগঞ্জ",
    shockEn: floodShock.en,
    shockBn: floodShock.bn,
    affectedCount: Math.max(affectedCount, 1),
  };
}

export function buildTodaysPlan({
  dueList = [],
  repaymentsByBorrower = {},
  applicationsList = [],
}) {
  let needTalkCount = 0;
  let arrearsCount = 0;
  let topFollowUp = null;
  let topScore = -1;

  for (const row of dueList) {
    const history = repaymentsByBorrower[row.id] || [];
    const { level, report } = classifyBorrowerAttention(history);
    const arrears = computeTotalArrears(history);
    if (level === "high") needTalkCount += 1;
    if (arrears > 0) arrearsCount += 1;

    const score =
      (level === "high" ? 10 : level === "watch" ? 5 : 0) +
      report.signals.length +
      (row.status === "pending" ? 2 : 0);
    if (score > topScore) {
      topScore = score;
      topFollowUp = row;
    }
  }

  return [
    {
      id: "checkin",
      time: "08:30 AM",
      timeBn: "সকাল ০৮:৩০",
      durationEn: "30m · Done",
      durationBn: "৩০ মি · সম্পন্ন",
      state: "done",
      titleEn: "Branch check-in",
      titleBn: "শাখা চেক-ইন",
      detailEn: "Reviewed morning cash float and centre collection sheet.",
      detailBn: "সকালের নগদ হিসাব ও কেন্দ্রের সংগ্রহ তালিকা যাচাই করা হয়েছে।",
      chips: [],
      actionTo: null,
    },
    {
      id: "shapla-a",
      time: "09:15 AM",
      timeBn: "সকাল ০৯:১৫",
      durationEn: "1h 30m · Now",
      durationBn: "১ ঘণ্টা ৩০ মি · এখন",
      state: "now",
      titleEn: "Collection at Shapla Centre · Group A",
      titleBn: "শাপলা কেন্দ্র · দল ক-তে কিস্তি সংগ্রহ",
      detailEn: `${dueList.length} members due today in Kazipur.`,
      detailBn: `কাজীপুরে আজ ${bnDigits(dueList.length)} জন সদস্যের কিস্তি নির্ধারিত।`,
      chips: [
        ...(needTalkCount > 0
          ? [
            {
              tone: "bad",
              en: `${needTalkCount} need a talk`,
              bn: `${bnDigits(needTalkCount)} জনের সাথে কথা প্রয়োজন`,
            },
          ]
          : []),
        ...(arrearsCount > 0
          ? [
            {
              tone: "warn",
              en: `${arrearsCount} arrears`,
              bn: `${bnDigits(arrearsCount)}টি বকেয়া`,
            },
          ]
          : []),
      ],
      actionTo: "/officer/collect",
      actionEn: "Open collection",
      actionBn: "সংগ্রহ খুলুন",
    },
    {
      id: "home-visit",
      time: "11:00 AM",
      timeBn: "সকাল ১১:০০",
      durationEn: "45m",
      durationBn: "৪৫ মি",
      state: "upcoming",
      titleEn: `Home visit: ${(topFollowUp || getPerson("RB-2041")).name}`,
      titleBn: `বাড়ি পরিদর্শন: ${(topFollowUp || getPerson("RB-2041")).nameBn}`,
      detailEn: "Discuss recent repayment delays and household cash flow.",
      detailBn: "সাম্প্রতিক কিস্তি বিলম্ব ও পরিবারের আয়-ব্যয় নিয়ে আলোচনা।",
      chips: [{ tone: "bad", en: "High attention", bn: "বিশেষ মনোযোগ" }],
      actionTo: `/officer/followup/${topFollowUp ? topFollowUp.id : "RB-2041"}`,
      actionEn: "Open case",
      actionBn: "কেস খুলুন",
    },
    {
      id: "padma-b",
      time: "02:00 PM",
      timeBn: "দুপুর ০২:০০",
      durationEn: "1h 15m",
      durationBn: "১ ঘণ্টা ১৫ মি",
      state: "upcoming",
      titleEn: "Collection at Padma Centre · Group B",
      titleBn: "পদ্মা কেন্দ্র · দল খ-তে কিস্তি সংগ্রহ",
      detailEn: "6 members due · Natuarpara.",
      detailBn: "নাটুয়ারপাড়ায় ৬ জন সদস্যের কিস্তি।",
      chips: [{ tone: "good", en: "All on track", bn: "সব স্বাভাবিক" }],
      actionTo: "/officer/collect?centre=padma",
      actionEn: "View schedule",
      actionBn: "তালিকা দেখুন",
    },
    {
      id: "app-review",
      time: "04:00 PM",
      timeBn: "বিকাল ০৪:০০",
      durationEn: "1h",
      durationBn: "১ ঘণ্টা",
      state: "upcoming",
      titleEn: "Branch application review",
      titleBn: "শাখায় আবেদন পর্যালোচনা",
      detailEn: `${applicationsList.length} applications awaiting review.`,
      detailBn: `${bnDigits(applicationsList.length)}টি আবেদন পর্যালোচনার অপেক্ষায়।`,
      chips: [],
      actionTo: "/applications",
      actionEn: "Review applications",
      actionBn: "আবেদন দেখুন",
    },
  ];
}

function buildHumanReason({
  borrowerId,
  history = [],
  dueRow,
  app,
  earlyCase,
}) {
  const normalized = [...history]
    .map(normalizeRepaymentEntry)
    .sort((a, b) => (a.dueDate || "").localeCompare(b.dueDate || ""));

  if (earlyCase) {
    return {
      en: "Raised a concern early about her next instalment.",
      bn: "আগামী কিস্তি নিয়ে আগেভাগেই উদ্বেগ জানিয়েছেন।",
    };
  }

  const lateDays = normalized
    .map((e) => e.daysLate)
    .filter((d) => typeof d === "number" && d > 0);
  const lastEntry = normalized[normalized.length - 1];

  if (lateDays.length >= 2 && lastEntry?.status === "partial" && app) {
    const minD = Math.min(...lateDays);
    const maxD = Math.max(...lateDays);
    return {
      en: `Delays grew from ${minD} to ${maxD} days and her last instalment was partial. She is now requesting ${formatTkEn(app.amount)}.`,
      bn: `বিলম্ব ${bnDigits(minD)} থেকে ${bnDigits(maxD)} দিনে বেড়েছে এবং শেষ কিস্তি আংশিক ছিল। তিনি এখন ${formatTkBn(app.amount)} নতুন ঋণের আবেদন করেছেন।`,
    };
  }

  if (dueRow && dueRow.status === "partial") {
    const shortfall = Math.max(
      0,
      (dueRow.scheduled || 0) - (dueRow.paidToday || 0),
    );
    return {
      en: `Paid ${formatTkEn(dueRow.paidToday)} of ${formatTkEn(dueRow.scheduled)} at the last meeting. Arrears ${formatTkEn(shortfall)}.`,
      bn: `শেষ সভায় ${formatTkBn(dueRow.scheduled)}-এর মধ্যে ${formatTkBn(dueRow.paidToday)} পরিশোধ করেছেন। বকেয়া ${formatTkBn(shortfall)}।`,
    };
  }

  const arrears = computeTotalArrears(normalized);
  if (arrears > 0 && lastEntry) {
    return {
      en: `Paid ${formatTkEn(lastEntry.paid)} of ${formatTkEn(lastEntry.scheduled)} on the last instalment. Arrears ${formatTkEn(arrears)}.`,
      bn: `শেষ কিস্তিতে ${formatTkBn(lastEntry.scheduled)}-এর মধ্যে ${formatTkBn(lastEntry.paid)} পরিশোধ করেছেন। বকেয়া ${formatTkBn(arrears)}।`,
    };
  }

  if (app?.incomeEvidenceSummary?.hasEvidence) {
    return {
      en: `Income evidence shared (${app.incomeEvidenceSummary.sourceNamesEn}). Status: Awaiting review.`,
      bn: `আয়ের প্রমাণ জমা হয়েছে (${app.incomeEvidenceSummary.sourceNamesBn})। অবস্থা: পর্যালোচনার অপেক্ষায়।`,
    };
  }

  if (app?.category === "Insufficient Data") {
    return {
      en: "Essential household expenses and existing debt records are still missing.",
      bn: "সংসারের জরুরি খরচ ও বিদ্যমান ঋণের তথ্য এখনো অসম্পূর্ণ।",
    };
  }

  return {
    en: app?.note || "Needs officer review.",
    bn: app?.noteBn || "কর্মকর্তার পর্যালোচনা প্রয়োজন।",
  };
}

export function buildFocusForToday({
  applicationsList = [],
  dueList = [],
  repaymentsByBorrower = {},
  earlyHardshipCases = [],
  activeHouseholds = branchActiveHouseholds,
}) {
  const candidates = new Map();

  const ensureCandidate = (id, name, nameBn) => {
    if (!candidates.has(id)) {
      candidates.set(id, { id, name, nameBn, score: 0 });
    }
    return candidates.get(id);
  };

  for (const app of applicationsList) {
    const history = repaymentsByBorrower[app.id] || [];
    const { level } = classifyBorrowerAttention(history);
    const arrears = computeTotalArrears(history);
    const dueRow = dueList.find((d) => d.id === app.id);
    const earlyCase = earlyHardshipCases.find((e) => e.borrowerId === app.id);

    let score = 10;
    if (level === "high") score += 100;
    else if (arrears > 0) score += 60;
    else if (app.category === "Insufficient Data" || app.incomeEvidenceSummary?.hasEvidence)
      score += 40;
    else if (app.category === "Stretched") score += 20;

    const reason = buildHumanReason({
      borrowerId: app.id,
      history,
      dueRow,
      app,
      earlyCase,
    });

    const entry = ensureCandidate(app.id, app.name, app.nameBn);
    entry.score = Math.max(entry.score, score);
    entry.headlineEn = `${app.name} · ${app.category}`;
    entry.headlineBn = `${app.nameBn} · নতুন আবেদন`;
    entry.reasonEn = reason.en;
    entry.reasonBn = reason.bn;
    if (app.capacity && app.existing !== undefined) {
      const estIncome = app.capacity + 14000;
      const totalInst =
        (app.existing || 0) + (app.within || 0) + (app.over || 0);
      entry.dtiPct = Math.round((totalInst / estIncome) * 100);
    }
    entry.actionTo =
      level === "high" ? `/officer/followup/${app.id}` : `/result/${app.id}`;
    entry.actionEn = level === "high" ? "Open case" : "Review";
    entry.actionBn = level === "high" ? "কেস খুলুন" : "পর্যালোচনা";
  }

  for (const row of dueList) {
    const history = repaymentsByBorrower[row.id] || [];
    const { level } = classifyBorrowerAttention(history);
    const arrears = computeTotalArrears(history);
    const earlyCase = earlyHardshipCases.find((e) => e.borrowerId === row.id);
    if (level === "on_track" && arrears === 0 && !earlyCase) continue;

    let score = (level === "high" ? 75 : 45) + (arrears > 0 ? 15 : 0);
    if (earlyCase) score += 25;

    const existing = candidates.get(row.id);
    if (existing && existing.score >= score) continue;

    const statusTextEn =
      row.status === "partial"
        ? "Partial"
        : row.status === "paid"
          ? "Paid"
          : "Pending";
    const statusTextBn =
      row.status === "partial"
        ? "আংশিক"
        : row.status === "paid"
          ? "পরিশোধিত"
          : "অপেক্ষমান";

    const reason = buildHumanReason({
      borrowerId: row.id,
      history,
      dueRow: row,
      app: null,
      earlyCase,
    });

    candidates.set(row.id, {
      id: row.id,
      name: row.name,
      nameBn: row.nameBn,
      score,
      headlineEn: `${row.name} · ${statusTextEn}`,
      headlineBn: `${row.nameBn} · ${statusTextBn}`,
      reasonEn: reason.en,
      reasonBn: reason.bn,
      actionTo: `/officer/followup/${row.id}`,
      actionEn: "Open case",
      actionBn: "কেস খুলুন",
    });
  }

  const ranked = [...candidates.values()].sort((a, b) => b.score - a.score);
  return {
    items: ranked.slice(0, 3),
    totalHouseholds: activeHouseholds.length,
  };
}

export function buildRepaymentHealth() {
  const weeks = [
    { labelEn: "W1", labelBn: "স১", pct: 95, flood: false },
    { labelEn: "W2", labelBn: "স২", pct: 96, flood: false },
    { labelEn: "W3", labelBn: "স৩", pct: 94, flood: false },
    { labelEn: "W4", labelBn: "স৪", pct: 82, flood: true },
    { labelEn: "W5", labelBn: "স৫", pct: 86, flood: false },
    { labelEn: "W6", labelBn: "স৬", pct: 89, flood: false },
    { labelEn: "W7", labelBn: "স৭", pct: 91, flood: false },
    { labelEn: "W8", labelBn: "স৮", pct: 88, flood: false },
  ];

  const currentPct = weeks[7].pct;
  const prevPct = weeks[6].pct;
  const delta = currentPct - prevPct;

  return {
    currentPct,
    delta,
    weeks,
  };
}

export function buildSafeLineDistribution(
  activeHouseholds = branchActiveHouseholds,
) {
  let comfortable = 0;
  let close = 0;
  let over = 0;

  for (const h of activeHouseholds) {
    if (h.tone === "over") over += 1;
    else if (h.tone === "close") close += 1;
    else comfortable += 1;
  }

  return { dots: activeHouseholds, comfortable, close, over };
}

export function buildWaitingItems({
  earlyHardshipCases = [],
  hardship = false,
  followupPlans = {},
  applicationsList = [],
}) {
  const items = [];

  for (const eh of earlyHardshipCases) {
    const isCannotPay = eh.caseType === "cannot_pay";
    items.push({
      id: eh.id,
      titleEn: isCannotPay
        ? `${eh.borrowerName} · Cannot pay`
        : `${eh.borrowerName} · Early hardship notice`,
      titleBn: isCannotPay
        ? `${eh.borrowerNameBn} · কিস্তি দিতে পারছি না`
        : `${eh.borrowerNameBn} · আগাম সহায়তার অনুরোধ`,
      chipEn: isCannotPay ? "Cannot pay" : "Raised early by borrower",
      chipBn: isCannotPay
        ? "কিস্তি দিতে পারছি না"
        : "ঋণগ্রহীতা আগেভাগেই জানিয়েছেন",
      tone: isCannotPay ? "bad" : "warn",
      to: `/officer/followup/${eh.borrowerId}`,
    });
  }

  if (hardship) {
    const sosPerson = getPerson("RB-2041");
    items.push({
      id: "sos-explored",
      titleEn: `${sosPerson.name} · Borrower has explored Financial SOS`,
      titleBn: `${sosPerson.nameBn} · আর্থিক সহায়তা (SOS) দেখেছেন`,
      chipEn: "Hardship",
      chipBn: "কঠিন সময়",
      tone: "warn",
      to: "/officer/hardship",
    });
  }

  for (const [bId, plan] of Object.entries(followupPlans)) {
    if (plan.status === "awaiting_approval") {
      items.push({
        id: `plan-${bId}`,
        titleEn: `${bId} · ${plan.optionEn}`,
        titleBn: `${bId} · ${plan.optionBn}`,
        chipEn: "Approval pending",
        chipBn: "অনুমোদন বাকি",
        tone: "warn",
        to: `/officer/followup/${bId}`,
      });
    }
  }

  const awaitingApps = applicationsList.filter(
    (a) => a.status === "Awaiting review" || a.status === "Information needed",
  );
  if (awaitingApps.length > 0) {
    items.push({
      id: "apps-review",
      titleEn: `${awaitingApps.length} applications to review`,
      titleBn: `${bnDigits(awaitingApps.length)}টি আবেদন পর্যালোচনার অপেক্ষায়`,
      chipEn: "Review",
      chipBn: "পর্যালোচনা",
      tone: "neutral",
      to: "/applications",
    });
  }

  return items;
}
