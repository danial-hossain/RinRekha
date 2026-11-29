// Pure, rule-based collection insights over repayment history and today's due list.
// Suggestions only; no backend or ML. The officer decides.

import { evaluateRepaymentSignals, normalizeRepaymentEntry } from "./repaymentSignals.js";

const LIKELIHOOD_BY_ATTENTION = {
  on_track: 0.9,
  watch: 0.6,
  high: 0.3,
};

export function classifyBorrowerAttention(history = []) {
  const report = evaluateRepaymentSignals(history);
  if (report.highestSeverity === "red" || report.signals.length >= 2) {
    return { level: "high", report };
  }
  if (report.signals.length === 1) {
    return { level: "watch", report };
  }
  return { level: "on_track", report };
}

export function computeCollectionForecast(
  dueList = [],
  repaymentsByBorrower = {},
) {
  let totalExpected = 0;
  let totalCollected = 0;
  let pendingWeighted = 0;

  let paidCount = 0;
  let partialCount = 0;
  let pendingCount = 0;
  let needTalkCount = 0;

  for (const row of dueList) {
    totalExpected += row.scheduled || 0;
    totalCollected += row.paidToday || 0;

    if (row.status === "paid") paidCount += 1;
    else if (row.status === "partial") partialCount += 1;
    else if (row.status === "pending") pendingCount += 1;

    const history = repaymentsByBorrower[row.id] || [];
    const { level } = classifyBorrowerAttention(history);
    if (level === "high") needTalkCount += 1;

    if (row.status === "pending") {
      const likelihood = LIKELIHOOD_BY_ATTENTION[level] ?? 0.9;
      pendingWeighted += (row.scheduled || 0) * likelihood;
    }
  }

  const collectedPct =
    totalExpected > 0 ? Math.round((totalCollected / totalExpected) * 100) : 0;
  const expectedByEnd = Math.round((totalCollected + pendingWeighted) / 100) * 100;
  const expectedPct =
    totalExpected > 0
      ? Math.min(100, Math.round((expectedByEnd / totalExpected) * 100))
      : 0;

  return {
    totalExpected,
    totalCollected,
    collectedPct,
    expectedByEnd,
    expectedPct,
    paidCount,
    partialCount,
    pendingCount,
    needTalkCount,
  };
}

export function buildMeetingBrief(
  dueList = [],
  repaymentsByBorrower = {},
  applications = [],
) {
  const insights = [];

  // 1. Highest-attention borrower
  const scored = dueList
    .map((row) => {
      const history = repaymentsByBorrower[row.id] || [];
      const { level, report } = classifyBorrowerAttention(history);
      const priority =
        (level === "high" ? 10 : level === "watch" ? 5 : 0) +
        report.signals.length +
        (row.status === "pending" ? 2 : row.status === "partial" ? 1 : 0);
      return { row, history, level, report, priority };
    })
    .filter((item) => item.level === "high" || item.level === "watch")
    .sort((a, b) => b.priority - a.priority);

  if (scored.length > 0) {
    const top = scored[0];
    const app = applications.find((a) => a.id === top.row.id);
    const normalized = top.history.map(normalizeRepaymentEntry);
    const lateCount = normalized
      .slice(-4)
      .filter((e) => e.status === "late" || e.status === "partial").length;
    const hasPartial = normalized.some((e) => e.status === "partial");
    const lenders = app?.lenders;

    const partsEn = [];
    const partsBn = [];
    if (lateCount > 0) {
      partsEn.push(`${lateCount} delayed in last 4`);
      partsBn.push(`শেষ ৪ কিস্তিতে ${lateCount}টি বিলম্বিত`);
    }
    if (hasPartial) {
      partsEn.push("recent partial payment");
      partsBn.push("সম্প্রতি আংশিক পরিশোধ");
    }
    if (lenders) {
      partsEn.push(`${lenders} active lenders`);
      partsBn.push(`${lenders}টি সক্রিয় ঋণ`);
    }

    insights.push({
      id: "high-attention",
      tone: "red",
      titleEn: `Talk to ${top.row.name} before collecting.`,
      titleBn: `সংগ্রহের আগে ${top.row.nameBn}-এর সাথে কথা বলুন।`,
      detailEn:
        partsEn.join(" · ") ||
        "Multiple early-warning signals in recent instalments.",
      detailBn:
        partsBn.join(" · ") ||
        "সাম্প্রতিক কিস্তিতে একাধিক সতর্কতা সংকেত রয়েছে।",
      actionType: "open_case",
      actionLabelEn: "Open case",
      actionLabelBn: "কেস খুলুন",
      targetId: top.row.id,
    });
  }

  // 2. Group pattern (3+ members delayed after Oct 2026 or Watch/High)
  const affectedGroup = dueList.filter((row) => {
    const history = (repaymentsByBorrower[row.id] || []).map(
      normalizeRepaymentEntry,
    );
    const { level } = classifyBorrowerAttention(history);
    const octDelay = history.some(
      (e) =>
        (e.dueDate || "") >= "2026-10-01" &&
        (e.status === "late" || e.status === "partial" || e.status === "missed"),
    );
    return level === "high" || level === "watch" || octDelay;
  });

  if (affectedGroup.length >= 3) {
    insights.push({
      id: "group-pattern",
      tone: "amber",
      titleEn: `${affectedGroup.length} of ${dueList.length} members' delays started after the October flood.`,
      titleBn: `${dueList.length} জনের মধ্যে ${affectedGroup.length} জনের বিলম্ব অক্টোবর বন্যার পর শুরু হয়েছে।`,
      detailEn:
        "Group-level stress, not individual behaviour. Consider a flood grace option.",
      detailBn:
        "এটি ব্যক্তিগত নয়, দলগত চাপের লক্ষণ। বন্যার জন্য গ্রেস অপশন বিবেচনা করুন।",
      actionType: "see_group",
      actionLabelEn: "See group",
      actionLabelBn: "দল দেখুন",
      filterIds: affectedGroup.map((r) => r.id),
    });
  }

  // 3. Positive channel insight (must be "On track" AND mobile money paid within 2 days)
  const isOnTrackMobile = (row) => {
    const history = (repaymentsByBorrower[row.id] || []).map(
      normalizeRepaymentEntry,
    );
    const { level } = classifyBorrowerAttention(history);
    if (level !== "on_track") return false;
    return history.some(
      (e) =>
        e.method === "mobile" &&
        e.daysLate !== null &&
        e.daysLate <= 2 &&
        e.status !== "missed",
    );
  };

  const mobileCandidate =
    dueList.find((row) => row.status === "pending" && isOnTrackMobile(row)) ||
    dueList.find((row) => isOnTrackMobile(row));

  if (mobileCandidate) {
    insights.push({
      id: "positive-channel",
      tone: "green",
      titleEn: `${mobileCandidate.name} usually pays by bKash within 2 days.`,
      titleBn: `${mobileCandidate.nameBn} সাধারণত ২ দিনের মধ্যে বিকাশে পরিশোধ করেন।`,
      detailEn: "Send a reminder instead of marking them absent.",
      detailBn: "অনুপস্থিত না ধরে মনে করিয়ে দিন।",
      actionType: "remind",
      actionLabelEn: "Remind",
      actionLabelBn: "রিমাইন্ডার",
      targetId: mobileCandidate.id,
    });
  }

  return insights.slice(0, 3);
}

export function getBorrowerRowInsights(row, history = []) {
  const normalized = [...history]
    .map(normalizeRepaymentEntry)
    .sort((a, b) => (a.dueDate || "").localeCompare(b.dueDate || ""));
  const last5 = normalized.slice(-5);
  const { level, report } = classifyBorrowerAttention(normalized);

  const onTimeCount = last5.filter((e) => e.status === "on_time").length;
  const lateCount = last5.filter((e) => e.status === "late").length;
  const partialCount = last5.filter((e) => e.status === "partial").length;
  const missedCount = last5.filter((e) => e.status === "missed").length;

  let historySummaryEn = "No prior entries";
  let historySummaryBn = "পূর্ববর্তী কিস্তি নেই";
  if (last5.length > 0) {
    if (onTimeCount === last5.length) {
      historySummaryEn = `${last5.length} on time`;
      historySummaryBn = `${last5.length}টি সময়মতো`;
    } else {
      const partsEn = [];
      const partsBn = [];
      if (missedCount) {
        partsEn.push(`${missedCount} missed`);
        partsBn.push(`${missedCount}টি বকেয়া`);
      }
      if (partialCount) {
        partsEn.push(`${partialCount} partial`);
        partsBn.push(`${partialCount}টি আংশিক`);
      }
      if (lateCount) {
        partsEn.push(`${lateCount} late`);
        partsBn.push(`${lateCount}টি বিলম্বিত`);
      }
      historySummaryEn = partsEn.join(", ");
      historySummaryBn = partsBn.join(", ");
    }
  }

  const signalMeta =
    level === "high"
      ? {
          level,
          labelEn: "High attention",
          labelBn: "বিশেষ মনোযোগ",
          tone: "bad",
          reasonEn: report.signals[0]?.en || "Multiple repayment warnings",
          reasonBn: report.signals[0]?.bn || "একাধিক সতর্কতা সংকেত",
        }
      : level === "watch"
        ? {
            level,
            labelEn: "Watch",
            labelBn: "নজরদারি",
            tone: "warn",
            reasonEn: report.signals[0]?.en || "Recent delay or partial",
            reasonBn: report.signals[0]?.bn || "সাম্প্রতিক বিলম্ব বা আংশিক",
          }
        : {
            level,
            labelEn: "On track",
            labelBn: "স্বাভাবিক",
            tone: "good",
            reasonEn: "Consistent recent repayments",
            reasonBn: "নিয়মিত কিস্তি পরিশোধ",
          };

  let nextStep;
  if (row.status === "paid") {
    nextStep = {
      type: "view",
      actionEn: "View",
      actionBn: "দেখুন",
      hintEn: "Paid today",
      hintBn: "আজ পরিশোধিত",
    };
  } else if (level === "high") {
    nextStep = {
      type: "followup",
      actionEn: "Open case",
      actionBn: "কেস খুলুন",
      hintEn: "Talk before collecting",
      hintBn: "সংগ্রহের আগে কথা বলুন",
    };
  } else if (row.status === "partial") {
    nextStep = {
      type: "view",
      actionEn: "View",
      actionBn: "দেখুন",
      hintEn: "Partial paid · follow up",
      hintBn: "আংশিক পরিশোধ · ফলো-আপ",
    };
  } else {
    nextStep = {
      type: "collect",
      actionEn: "Collect",
      actionBn: "সংগ্রহ করুন",
      hintEn:
        level === "watch"
          ? "Check if delay continues"
          : "Ready to collect",
      hintBn:
        level === "watch"
          ? "বিলম্ব অব্যাহত আছে কিনা দেখুন"
          : "সংগ্রহের জন্য প্রস্তুত",
    };
  }

  return {
    last5,
    historySummaryEn,
    historySummaryBn,
    signalMeta,
    nextStep,
  };
}

const ATTENTION_RANK = { high: 0, watch: 1, on_track: 2 };
const STATUS_RANK = { pending: 0, partial: 1, paid: 2 };

export function sortDueListByAttention(dueList = [], repaymentsByBorrower = {}) {
  return [...dueList].sort((a, b) => {
    const aLevel = classifyBorrowerAttention(
      repaymentsByBorrower[a.id] || [],
    ).level;
    const bLevel = classifyBorrowerAttention(
      repaymentsByBorrower[b.id] || [],
    ).level;
    const attDiff =
      (ATTENTION_RANK[aLevel] ?? 2) - (ATTENTION_RANK[bLevel] ?? 2);
    if (attDiff !== 0) return attDiff;
    return (STATUS_RANK[a.status] ?? 2) - (STATUS_RANK[b.status] ?? 2);
  });
}
