// Pure, deterministic early-warning signal evaluation for repayment history.
// Signals support officer review only; they are never an automatic decision.

const MS_PER_DAY = 86400000;

function parseIsoDayUtc(isoDate) {
  if (!isoDate || typeof isoDate !== "string") return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const utc = Date.UTC(year, month - 1, day);
  return Number.isNaN(utc) ? null : utc;
}

export function computeDaysLate(dueDate, paidDate) {
  const due = parseIsoDayUtc(dueDate);
  const paid = parseIsoDayUtc(paidDate);
  if (due === null || paid === null) return null;
  const diff = Math.round((paid - due) / MS_PER_DAY);
  return Math.max(0, diff);
}

export function classifyRepaymentStatus({ dueDate, paidDate, scheduled, paid }) {
  const paidAmount = Number(paid) || 0;
  const scheduledAmount = Number(scheduled) || 0;
  if (paidAmount <= 0 || !paidDate) return "missed";
  if (paidAmount < scheduledAmount) return "partial";
  const daysLate = computeDaysLate(dueDate, paidDate);
  if (daysLate !== null && daysLate > 0) return "late";
  return "on_time";
}

export function normalizeRepaymentEntry(entry) {
  const status =
    entry.status ||
    classifyRepaymentStatus({
      dueDate: entry.dueDate,
      paidDate: entry.paidDate,
      scheduled: entry.scheduled,
      paid: entry.paid,
    });
  const daysLate =
    entry.daysLate !== undefined
      ? entry.daysLate
      : status === "missed"
        ? null
        : computeDaysLate(entry.dueDate, entry.paidDate);
  return {
    ...entry,
    status,
    daysLate,
  };
}

export function evaluateRepaymentSignals(history = []) {
  const sorted = [...history]
    .map(normalizeRepaymentEntry)
    .sort((a, b) => (a.dueDate || "").localeCompare(b.dueDate || ""));

  const signals = [];
  const last4 = sorted.slice(-4);
  const last3 = sorted.slice(-3);

  const lateCountInLast4 = last4.filter(
    (item) =>
      item.status === "late" ||
      (item.status === "partial" && item.daysLate !== null && item.daysLate > 0),
  ).length;

  if (lateCountInLast4 >= 3) {
    signals.push({
      id: "late_3_of_4",
      severity: "amber",
      en: "3 or more late payments in the last 4 instalments",
      bn: "শেষ ৪টি কিস্তির মধ্যে ৩টি বা তার বেশি দেরিতে পরিশোধ",
    });
  }

  if (last3.some((item) => item.status === "partial")) {
    signals.push({
      id: "partial_last_3",
      severity: "amber",
      en: "Any partial payment in the last 3 instalments",
      bn: "শেষ ৩টি কিস্তির মধ্যে আংশিক পরিশোধ রয়েছে",
    });
  }

  if (sorted.some((item) => item.status === "missed")) {
    signals.push({
      id: "missed_any",
      severity: "red",
      en: "A missed instalment",
      bn: "একটি বা তার বেশি কিস্তি বকেয়া/অনাদায়ী",
    });
  }

  if (
    last3.length === 3 &&
    last3.every((item) => typeof item.daysLate === "number") &&
    last3[0].daysLate < last3[1].daysLate &&
    last3[1].daysLate < last3[2].daysLate
  ) {
    signals.push({
      id: "increasing_lateness",
      severity: "amber",
      en: "Days late increasing over the last 3 instalments",
      bn: "শেষ ৩টি কিস্তিতে বিলম্বের দিন ক্রমাগত বাড়ছে",
    });
  }

  const highestSeverity = signals.some((s) => s.severity === "red")
    ? "red"
    : signals.length > 0
      ? "amber"
      : "none";

  return {
    signals,
    hasWarning: signals.length > 0,
    highestSeverity,
  };
}

export function computeRemainingBalance(loanAmount, history = []) {
  const totalPaid = history.reduce(
    (sum, item) => sum + (Number(item.paid) || 0),
    0,
  );
  return Math.max(0, (Number(loanAmount) || 0) - totalPaid);
}

export function computeTotalArrears(history = []) {
  return history.reduce((sum, item) => {
    const normalized = normalizeRepaymentEntry(item);
    if (normalized.status === "partial" || normalized.status === "missed") {
      return sum + Math.max(0, (normalized.scheduled || 0) - (normalized.paid || 0));
    }
    return sum;
  }, 0);
}

export function applyPaymentWithArrears(history = [], newPayment) {
  let remaining = Number(newPayment.paid) || 0;
  if (remaining <= 0) return [...history, newPayment];

  const sorted = [...history]
    .map(normalizeRepaymentEntry)
    .sort((a, b) => (a.dueDate || "").localeCompare(b.dueDate || ""));

  const updated = sorted.map((entry) => {
    if (remaining <= 0) return entry;
    const shortfall = Math.max(0, (entry.scheduled || 0) - (entry.paid || 0));
    if (shortfall > 0) {
      const applied = Math.min(remaining, shortfall);
      remaining -= applied;
      const newPaid = (entry.paid || 0) + applied;
      const newStatus =
        newPaid >= entry.scheduled
          ? entry.daysLate > 0
            ? "late"
            : "on_time"
          : "partial";
      return {
        ...entry,
        paid: newPaid,
        paidDate: entry.paidDate || newPayment.paidDate,
        status: newStatus,
        arrearsApplied: true,
      };
    }
    return entry;
  });

  if (remaining > 0) {
    const status = classifyRepaymentStatus({
      dueDate: newPayment.dueDate,
      paidDate: newPayment.paidDate,
      scheduled: newPayment.scheduled,
      paid: remaining,
    });
    const daysLate = computeDaysLate(newPayment.dueDate, newPayment.paidDate);
    updated.push({
      ...newPayment,
      paid: remaining,
      status,
      daysLate,
    });
  }

  return updated;
}

export function evaluateWatchPeriod(watchStartCount = 0, history = []) {
  const subsequent = history.slice(watchStartCount).map(normalizeRepaymentEntry);
  if (subsequent.some((item) => item.status !== "on_time")) {
    return "escalate";
  }
  if (subsequent.length >= 2) {
    return "resolved";
  }
  return "watching";
}
