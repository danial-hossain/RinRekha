import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  applications,
  bnDigits,
  initialRepaymentsByBorrower,
  money,
  repaymentSchedules,
} from "../data.js";
import { Icon } from "../components.jsx";
import {
  classifyRepaymentStatus,
  computeDaysLate,
  evaluateRepaymentSignals,
  normalizeRepaymentEntry,
} from "../lib/repaymentSignals.js";

const useWords = (language) => (bn, en) => (language === "bn" ? bn : en);

function getTodayIso() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatDate(iso, language) {
  if (!iso) return "—";
  return language === "bn" ? bnDigits(iso) : iso;
}

const statusLabels = {
  on_time: { en: "On time", bn: "সময়মতো", tone: "good" },
  late: { en: "Late", bn: "বিলম্বিত", tone: "warn" },
  partial: { en: "Partial", bn: "আংশিক", tone: "warn" },
  missed: { en: "Missed", bn: "বকেয়া", tone: "bad" },
};

const collectionMethods = [
  { value: "cash", en: "Cash at meeting", bn: "সভার নগদ" },
  {
    value: "mobile",
    en: "Mobile money (bKash, Nagad)",
    bn: "মোবাইল মানি (বিকাশ, নগদ)",
  },
  { value: "branch", en: "Branch", bn: "শাখা কার্যালয়" },
];

export default function Repayments({
  language = "en",
  repaymentsByBorrower = initialRepaymentsByBorrower,
  onAddRepayment,
}) {
  const t = useWords(language);
  const bn = language === "bn";
  const todayIso = getTodayIso();

  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState(applications[0].id);

  const selectedBorrower =
    applications.find((a) => a.id === selectedId) || applications[0];
  const schedule = repaymentSchedules[selectedBorrower.id] || {
    scheduledInstalment: Math.round(selectedBorrower.amount / 12),
    nextDueDate: "2026-12-10",
  };

  const [dueDate, setDueDate] = useState(schedule.nextDueDate);
  const [paidDate, setPaidDate] = useState(todayIso);
  const [amountPaid, setAmountPaid] = useState("");
  const [method, setMethod] = useState("cash");
  const [note, setNote] = useState("");
  const [errors, setErrors] = useState({});
  const [toast, setToast] = useState("");

  useEffect(() => {
    setDueDate(schedule.nextDueDate);
    setPaidDate(getTodayIso());
    setAmountPaid("");
    setNote("");
    setErrors({});
  }, [selectedBorrower.id, schedule.nextDueDate]);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(""), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  const filteredBorrowers = applications.filter((a) =>
    `${a.name} ${a.nameBn} ${a.id}`.toLowerCase().includes(search.toLowerCase()),
  );

  const history = (repaymentsByBorrower[selectedBorrower.id] || [])
    .map(normalizeRepaymentEntry)
    .sort((a, b) => (b.dueDate || "").localeCompare(a.dueDate || ""));

  const signalReport = evaluateRepaymentSignals(history);

  function handleClear() {
    setDueDate(schedule.nextDueDate);
    setPaidDate(getTodayIso());
    setAmountPaid("");
    setMethod("cash");
    setNote("");
    setErrors({});
  }

  function handleSubmit(e) {
    e.preventDefault();
    const nextErrors = {};
    const parsedAmount = Number(amountPaid);

    if (!dueDate) {
      nextErrors.dueDate = t(
        "নির্ধারিত তারিখ প্রয়োজন।",
        "Due date is required.",
      );
    }

    if (!paidDate) {
      nextErrors.paidDate = t(
        "পরিশোধের তারিখ প্রয়োজন।",
        "Date paid is required.",
      );
    } else if (paidDate > todayIso) {
      nextErrors.paidDate = t(
        "পরিশোধের তারিখ ভবিষ্যতের হতে পারবে না।",
        "Date paid cannot be in the future.",
      );
    }

    if (amountPaid === "" || Number.isNaN(parsedAmount) || parsedAmount <= 0) {
      nextErrors.amountPaid = t(
        "শূন্যের বেশি পরিশোধিত টাকার পরিমাণ লিখুন।",
        "Enter an amount paid greater than 0.",
      );
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    const scheduled = schedule.scheduledInstalment;
    const status = classifyRepaymentStatus({
      dueDate,
      paidDate,
      scheduled,
      paid: parsedAmount,
    });
    const daysLate = computeDaysLate(dueDate, paidDate);

    const newEntry = {
      id: `rep-${selectedBorrower.id}-${Date.now()}`,
      dueDate,
      paidDate,
      scheduled,
      paid: parsedAmount,
      daysLate,
      status,
      method,
      note: note.trim(),
    };

    if (onAddRepayment) {
      onAddRepayment(selectedBorrower.id, newEntry);
    }

    setErrors({});
    setAmountPaid("");
    setNote("");
    setToast(t("কিস্তি সংরক্ষিত হয়েছে", "Repayment saved"));
  }

  return (
    <div className="page repayments-page" lang={language}>
      <div className="repayments-header">
        <div>
          <p className="eyebrow">
            {t("কর্মক্ষেত্র · কিস্তি সংগ্রহ", "Officer Workspace · Repayment entry")}
          </p>
          <h1>{t("কিস্তি এন্ট্রি ও প্রাথমিক সতর্কতা", "Repayment entry")}</h1>
        </div>
        <div className="repayments-form-actions">
          <Link className="button secondary" to="/officer/collect">
            {t("কিস্তি সংগ্রহ", "Collect instalment")}
          </Link>
          <span className="sample-pill">
            {t("কাল্পনিক নমুনা তথ্য", "Fictional sample data")}
          </span>
        </div>
      </div>

      <section
        className="repayments-selector"
        aria-label={t("ঋণগ্রহীতা নির্বাচন", "Borrower selector")}
      >
        <div className="repayments-search-row">
          <label className="search repayments-search" htmlFor="repayment-search">
            <Icon name="search" size={18} />
            <input
              id="repayment-search"
              type="search"
              placeholder={t(
                "নাম বা আইডি দিয়ে ঋণগ্রহীতা খুঁজুন",
                "Search borrower by name or ID",
              )}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
        </div>

        <div className="borrower-chip-list" role="group" aria-label={t("নমুনা ঋণগ্রহীতা", "Sample borrowers")}>
          {filteredBorrowers.map((b) => {
            const bSignals = evaluateRepaymentSignals(
              repaymentsByBorrower[b.id] || [],
            );
            const active = b.id === selectedBorrower.id;
            return (
              <button
                key={b.id}
                type="button"
                className={`borrower-chip ${active ? "active" : ""}`}
                aria-pressed={active}
                onClick={() => setSelectedId(b.id)}
              >
                <span className="borrower-chip-name">
                  {bn ? b.nameBn : b.name}
                </span>
                <span className="borrower-chip-meta">
                  {b.id}
                  {bSignals.hasWarning && (
                    <span
                      className={`signal-dot ${bSignals.highestSeverity}`}
                      aria-label={t("সতর্কতা সংকেত রয়েছে", "Has repayment warning")}
                      title={t("কিস্তি সতর্কতা", "Repayment warning")}
                    />
                  )}
                </span>
              </button>
            );
          })}
          {filteredBorrowers.length === 0 && (
            <p className="muted fine" role="status">
              {t(
                "কোনো ঋণগ্রহীতা পাওয়া যায়নি।",
                "No borrowers match your search.",
              )}
            </p>
          )}
        </div>
      </section>

      <section className="repayments-summary" aria-label={t("নির্বাচিত ঋণগ্রহীতা", "Selected borrower")}>
        <div className="repayments-summary-id">
          <span className="avatar" aria-hidden="true">
            {selectedBorrower.initials}
          </span>
          <div>
            <h2>{bn ? selectedBorrower.nameBn : selectedBorrower.name}</h2>
            <p className="fine">
              {selectedBorrower.id} ·{" "}
              {bn ? selectedBorrower.occupationBn : selectedBorrower.occupation}
            </p>
          </div>
        </div>
        <dl className="repayments-summary-stats">
          <div>
            <dt>{t("ঋণের পরিমাণ", "Loan amount")}</dt>
            <dd>{money(selectedBorrower.amount, language)}</dd>
          </div>
          <div>
            <dt>{t("নির্ধারিত মাসিক কিস্তি", "Scheduled instalment")}</dt>
            <dd>
              {money(schedule.scheduledInstalment, language)}{" "}
              <span className="fine">/ {t("মাসিক", "monthly")}</span>
            </dd>
          </div>
          <div>
            <dt>{t("পরবর্তী নির্ধারিত তারিখ", "Next due date")}</dt>
            <dd>{formatDate(schedule.nextDueDate, language)}</dd>
          </div>
        </dl>
      </section>

      {toast && (
        <div className="repayments-toast" role="status" aria-live="polite">
          <Icon name="check" size={18} />
          <span>{toast}</span>
        </div>
      )}

      <div className="repayments-grid">
        <section className="repayments-form-card" aria-labelledby="entry-form-title">
          <h3 id="entry-form-title">
            {t("নতুন কিস্তি সংরক্ষণ করুন", "Record instalment")}
          </h3>
          <form className="repayments-form" onSubmit={handleSubmit} noValidate>
            <div className="form-row-two">
              <div className="field">
                <label htmlFor="rep-due-date">
                  {t("নির্ধারিত তারিখ", "Due date")}
                </label>
                <input
                  id="rep-due-date"
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  aria-invalid={Boolean(errors.dueDate)}
                  aria-describedby={errors.dueDate ? "err-due-date" : undefined}
                />
                {errors.dueDate && (
                  <p id="err-due-date" className="field-error" role="alert">
                    {errors.dueDate}
                  </p>
                )}
              </div>

              <div className="field">
                <label htmlFor="rep-paid-date">
                  {t("পরিশোধের তারিখ", "Date paid")}
                </label>
                <input
                  id="rep-paid-date"
                  type="date"
                  value={paidDate}
                  max={todayIso}
                  onChange={(e) => setPaidDate(e.target.value)}
                  aria-invalid={Boolean(errors.paidDate)}
                  aria-describedby={errors.paidDate ? "err-paid-date" : undefined}
                />
                {errors.paidDate && (
                  <p id="err-paid-date" className="field-error" role="alert">
                    {errors.paidDate}
                  </p>
                )}
              </div>
            </div>

            <div className="form-row-two">
              <div className="field">
                <label htmlFor="rep-amount">
                  {t("পরিশোধিত পরিমাণ (টাকা)", "Amount paid (Tk)")}
                </label>
                <input
                  id="rep-amount"
                  type="number"
                  min="1"
                  step="1"
                  inputMode="numeric"
                  placeholder={String(schedule.scheduledInstalment)}
                  value={amountPaid}
                  onChange={(e) => setAmountPaid(e.target.value)}
                  aria-invalid={Boolean(errors.amountPaid)}
                  aria-describedby={
                    errors.amountPaid ? "err-amount-paid" : undefined
                  }
                />
                {errors.amountPaid && (
                  <p id="err-amount-paid" className="field-error" role="alert">
                    {errors.amountPaid}
                  </p>
                )}
              </div>

              <div className="field">
                <label htmlFor="rep-method">
                  {t("সংগ্রহের মাধ্যম", "Collection method")}
                </label>
                <select
                  id="rep-method"
                  value={method}
                  onChange={(e) => setMethod(e.target.value)}
                >
                  {collectionMethods.map((m) => (
                    <option key={m.value} value={m.value}>
                      {bn ? m.bn : m.en}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="field">
              <label htmlFor="rep-note">
                {t("মন্তব্য (ঐচ্ছিক)", "Note (optional)")}
              </label>
              <input
                id="rep-note"
                type="text"
                placeholder={t(
                  "যেমন: কেন্দ্র সভায় পরিশোধিত",
                  "e.g., Paid at centre meeting",
                )}
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </div>

            <div className="repayments-form-actions">
              <button type="submit" className="button primary">
                {t("কিস্তি সংরক্ষণ করুন", "Save repayment")}
              </button>
              <button
                type="button"
                className="button secondary"
                onClick={handleClear}
              >
                {t("মুছে ফেলুন", "Clear")}
              </button>
            </div>
          </form>
        </section>

        <aside
          className="repayments-warning-panel"
          aria-labelledby="warning-panel-title"
        >
          <div className="warning-panel-head">
            <p className="eyebrow">
              {t("পর্যালোচনা সহায়ক", "Early warning panel")}
            </p>
            <h3 id="warning-panel-title">
              {t("প্রাথমিক সতর্কতা সংকেত", "Repayment signals")}
            </h3>
          </div>

          {signalReport.hasWarning ? (
            <ul className="signal-list">
              {signalReport.signals.map((sig) => (
                <li key={sig.id} className={`signal-item ${sig.severity}`}>
                  <span className="signal-icon" aria-hidden="true">
                    <Icon name="info" size={18} />
                  </span>
                  <span>{bn ? sig.bn : sig.en}</span>
                </li>
              ))}
            </ul>
          ) : (
            <div className="signal-item good" role="status">
              <span className="signal-icon" aria-hidden="true">
                <Icon name="check" size={18} />
              </span>
              <span>
                {t(
                  "সাম্প্রতিক কিস্তিতে কোনো সতর্কতা সংকেত নেই",
                  "No warning signs in recent repayments",
                )}
              </span>
            </div>
          )}

          <p className="fine warning-disclaimer">
            {t(
              "এই সংকেত শুধু কর্মকর্তার যাচাইয়ের জন্য, স্বয়ংক্রিয় সিদ্ধান্ত নয়।",
              "Signals support officer review. They are not an automatic decision.",
            )}
          </p>

          <Link
            className="button secondary full"
            to={`/result/${selectedBorrower.id}`}
          >
            {t("ঋণরেখা পুনরায় যাচাই করুন", "Re-check safe line")}
          </Link>
        </aside>

        <section
          className="repayments-history-card"
          aria-labelledby="history-title"
        >
          <div className="history-head">
            <h3 id="history-title">
              {t("পূর্ববর্তী কিস্তির বিবরণ", "Repayment history")}
            </h3>
            <span className="fine">
              {bn ? bnDigits(history.length) : history.length}{" "}
              {t("টি কিস্তি", "entries")}
            </span>
          </div>

          <div className="repayments-table-wrap">
            <table className="repayments-table">
              <thead>
                <tr>
                  <th scope="col">{t("নির্ধারিত তারিখ", "Due date")}</th>
                  <th scope="col">{t("পরিশোধের তারিখ", "Paid date")}</th>
                  <th scope="col">{t("নির্ধারিত কিস্তি", "Scheduled")}</th>
                  <th scope="col">{t("পরিশোধিত", "Paid")}</th>
                  <th scope="col">{t("বিলম্ব (দিন)", "Days late")}</th>
                  <th scope="col">{t("অবস্থা", "Status")}</th>
                </tr>
              </thead>
              <tbody>
                {history.map((item) => {
                  const meta = statusLabels[item.status] || statusLabels.on_time;
                  return (
                    <tr key={item.id}>
                      <td>{formatDate(item.dueDate, language)}</td>
                      <td>{formatDate(item.paidDate, language)}</td>
                      <td>{money(item.scheduled, language)}</td>
                      <td>{money(item.paid, language)}</td>
                      <td>
                        {item.daysLate === null
                          ? "—"
                          : bn
                            ? bnDigits(item.daysLate)
                            : item.daysLate}
                      </td>
                      <td>
                        <span className={`badge ${meta.tone}`}>
                          {bn ? meta.bn : meta.en}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
