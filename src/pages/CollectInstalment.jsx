import { useEffect, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  activeLoansByBorrower,
  applications,
  bnDigits,
  initialRepaymentsByBorrower,
  initialTodaysDueList,
  money,
  padmaDueList,
  padmaMeeting,
  todaysMeeting,
} from "../data.js";
import {
  AnalysisSequence,
  Icon,
  InsightBadge,
  Modal,
  RiskTrendChart,
} from "../components.jsx";
import {
  buildRiskTrendSeries,
  clearAnalysisSeen,
  hasSeenAnalysis,
  markAnalysisSeen,
} from "../lib/aiInsights.js";
import {
  classifyRepaymentStatus,
  computeDaysLate,
  computeRemainingBalance,
  computeTotalArrears,
  evaluateRepaymentSignals,
  normalizeRepaymentEntry,
} from "../lib/repaymentSignals.js";
import {
  buildMeetingBrief,
  classifyBorrowerAttention,
  computeCollectionForecast,
  getBorrowerRowInsights,
  sortDueListByAttention,
} from "../lib/collectionInsights.js";
import { getPerson } from "../data/people.js";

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

const dueStatusMeta = {
  pending: { en: "Pending", bn: "অপেক্ষমান", tone: "neutral" },
  paid: { en: "Paid", bn: "পরিশোধিত", tone: "good" },
  partial: { en: "Partial", bn: "আংশিক", tone: "warn" },
  not_paid: { en: "Not paid", bn: "অনাদায়ী", tone: "bad" },
};

const historyStatusMeta = {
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

export default function CollectInstalment({
  language = "en",
  repaymentsByBorrower = initialRepaymentsByBorrower,
  onAddRepayment,
  dueList = initialTodaysDueList,
  onUpdateDueList,
  activeLoans = activeLoansByBorrower,
  isOffline = false,
  pendingSyncCount = 0,
  onToggleOffline,
  onIncrementSync,
  onClearSync,
}) {
  const t = useWords(language);
  const bn = language === "bn";
  const todayIso = getTodayIso();
  const navigate = useNavigate();
  const { borrowerId } = useParams();
  const [searchParams] = useSearchParams();
  const isAdvancePayment = searchParams.get("advance") === "1";
  const isPadmaCentre = searchParams.get("centre") === "padma";
  const activeMeeting = isPadmaCentre ? padmaMeeting : todaysMeeting;
  const activeDueList = isPadmaCentre ? padmaDueList : dueList;

  const collectAnalysisKey = `collect:${isPadmaCentre ? "padma" : "shapla"}`;
  const [showCollectAnalysis, setShowCollectAnalysis] = useState(
    () => !hasSeenAnalysis(collectAnalysisKey),
  );
  useEffect(() => {
    const onReplay = () => setShowCollectAnalysis(true);
    window.addEventListener("rinrekha:replay-analysis", onReplay);
    return () => window.removeEventListener("rinrekha:replay-analysis", onReplay);
  }, []);
  const [showEod, setShowEod] = useState(false);
  const [groupFilterIds, setGroupFilterIds] = useState(null);
  const [statusFilter, setStatusFilter] = useState("all");
  const [modalMode, setModalMode] = useState(null); // null | "qr" | "photo" | "group"
  const [qrSampleId, setQrSampleId] = useState("RB-2041");
  const [qrState, setQrState] = useState("scanning"); // "scanning" | "off_list"
  const [offListBorrower, setOffListBorrower] = useState(null);
  const [photoStep, setPhotoStep] = useState("consent"); // "consent" | "scanning" | "result" | "low_confidence"
  const [photoLowConfidence, setPhotoLowConfidence] = useState(false);

  const selectedBorrower = borrowerId
    ? dueList.find((b) => b.id === borrowerId) ||
    padmaDueList.find((b) => b.id === borrowerId) ||
    applications.find((a) => a.id === borrowerId) ||
    null
    : null;

  const activeLoan = selectedBorrower
    ? activeLoans[selectedBorrower.id] || {
      amount: selectedBorrower.amount,
      scheduledInstalment:
        selectedBorrower.scheduled || Math.round(selectedBorrower.amount / 12),
      frequency: "Monthly",
      nextDueDate: todaysMeeting.dueDate,
      remainingBalance: selectedBorrower.amount,
    }
    : null;

  const [dueDate, setDueDate] = useState(todaysMeeting.dueDate);
  const [paidDate, setPaidDate] = useState(todayIso);
  const [amountPaid, setAmountPaid] = useState("");
  const [savingsDeposit, setSavingsDeposit] = useState(
    String(activeLoan?.weeklySavings ?? selectedBorrower?.weeklySavings ?? 100),
  );
  const [method, setMethod] = useState("cash");
  const [note, setNote] = useState("");
  const [errors, setErrors] = useState({});
  const [toast, setToast] = useState("");
  const [receipt, setReceipt] = useState(null);

  function handleConnectionToggle() {
    const nextOffline = !isOffline;
    if (onToggleOffline) onToggleOffline(nextOffline);
    if (!nextOffline && pendingSyncCount > 0) {
      const count = pendingSyncCount;
      if (onClearSync) onClearSync();
      setToast(
        bn
          ? `${bnDigits(count)}টি তথ্য সিঙ্ক হয়েছে`
          : `${count} ${count === 1 ? "entry" : "entries"} synced`,
      );
    }
  }

  const renderConnectionBar = () => (
    <div className="offline-bar">
      <button
        type="button"
        className={`borrower-chip ${isOffline ? "offline-active" : "online-active"}`}
        aria-pressed={isOffline}
        onClick={handleConnectionToggle}
      >
        <span
          className={`signal-dot ${isOffline ? "amber" : "green"}`}
          aria-hidden="true"
        />
        {isOffline
          ? t("অফলাইন · ডেমো", "Offline · demo")
          : t("অনলাইন", "Online")}
      </button>
      {pendingSyncCount > 0 && (
        <span className="badge warn" role="status">
          {t(
            `সিঙ্কের অপেক্ষায়: ${bnDigits(pendingSyncCount)}`,
            `Pending sync: ${pendingSyncCount}`,
          )}
        </span>
      )}
      <span className="fine">
        {t(
          "নেটওয়ার্ক ছাড়াও মাঠ কর্মকর্তারা কাজ চালিয়ে যেতে পারবেন।",
          "Field officers can keep working without network.",
        )}
      </span>
    </div>
  );

  useEffect(() => {
    if (!selectedBorrower || !activeLoan) return;
    setDueDate(activeLoan.nextDueDate || todaysMeeting.dueDate);
    setPaidDate(getTodayIso());
    setAmountPaid("");
    setSavingsDeposit(
      String(activeLoan.weeklySavings ?? selectedBorrower.weeklySavings ?? 100),
    );
    setMethod("cash");
    setNote("");
    setErrors({});
    setReceipt(null);
  }, [selectedBorrower?.id, activeLoan?.nextDueDate]);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(""), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  // Simulated 1.5s QR scan
  useEffect(() => {
    if (modalMode !== "qr" || qrState !== "scanning") return undefined;
    const timer = setTimeout(() => {
      const foundOnDueList = dueList.find((b) => b.id === qrSampleId);
      if (foundOnDueList) {
        setModalMode(null);
        navigate(`/officer/collect/${foundOnDueList.id}`);
      } else {
        const fallback = applications.find((a) => a.id === qrSampleId);
        if (fallback) {
          setOffListBorrower(fallback);
          setQrState("off_list");
        }
      }
    }, 1500);
    return () => clearTimeout(timer);
  }, [modalMode, qrState, qrSampleId, dueList, navigate]);

  // Simulated 1.5s Photo verification
  useEffect(() => {
    if (modalMode !== "photo" || photoStep !== "scanning") return undefined;
    const timer = setTimeout(() => {
      setPhotoStep(photoLowConfidence ? "low_confidence" : "result");
    }, 1500);
    return () => clearTimeout(timer);
  }, [modalMode, photoStep, photoLowConfidence]);

  function startQrModal() {
    setQrSampleId("RB-2041");
    setQrState("scanning");
    setOffListBorrower(null);
    setModalMode("qr");
  }

  function startPhotoModal() {
    setPhotoStep("consent");
    setPhotoLowConfidence(false);
    setModalMode("photo");
  }

  function handleConfirmPhotoMatch() {
    const targetId = "RB-2041";
    const foundOnDueList = dueList.find((b) => b.id === targetId);
    setModalMode(null);
    if (foundOnDueList) {
      navigate(`/officer/collect/${foundOnDueList.id}`);
    } else {
      navigate(`/officer/collect/${targetId}?advance=1`);
    }
  }

  // Borrower Collection View (#/officer/collect/:borrowerId)
  if (selectedBorrower && activeLoan) {
    const history = (repaymentsByBorrower[selectedBorrower.id] || [])
      .map(normalizeRepaymentEntry)
      .sort((a, b) => (b.dueDate || "").localeCompare(a.dueDate || ""));
    const signalReport = evaluateRepaymentSignals(history);
    const remainingBalance = computeRemainingBalance(
      activeLoan.amount,
      history,
    );
    const arrearsAmount = computeTotalArrears(history);

    const numericAmount = Number(amountPaid);
    const showPartialHint =
      amountPaid !== "" &&
      !Number.isNaN(numericAmount) &&
      numericAmount > 0 &&
      numericAmount < activeLoan.scheduledInstalment;
    const showUnusualHint =
      amountPaid !== "" &&
      !Number.isNaN(numericAmount) &&
      numericAmount > 0 &&
      (numericAmount > activeLoan.scheduledInstalment * 3 ||
        numericAmount < activeLoan.scheduledInstalment * 0.3);

    const currentDueIndex = dueList.findIndex(
      (b) => b.id === selectedBorrower.id,
    );
    const nextPendingBorrower =
      dueList.find(
        (b, idx) => idx > currentDueIndex && b.status === "pending",
      ) || dueList.find((b) => b.id !== selectedBorrower.id && b.status === "pending");

    function handleClear() {
      setDueDate(activeLoan.nextDueDate || todaysMeeting.dueDate);
      setPaidDate(getTodayIso());
      setAmountPaid("");
      setMethod("cash");
      setNote("");
      setErrors({});
    }

    function handleSaveRepayment(e) {
      e.preventDefault();
      const nextErrors = {};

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

      if (
        amountPaid === "" ||
        Number.isNaN(numericAmount) ||
        numericAmount <= 0
      ) {
        nextErrors.amountPaid = t(
          "শূন্যের বেশি পরিশোধিত টাকার পরিমাণ লিখুন।",
          "Enter an amount paid greater than 0.",
        );
      }

      if (Object.keys(nextErrors).length > 0) {
        setErrors(nextErrors);
        return;
      }

      const scheduled = activeLoan.scheduledInstalment;
      const entryStatus = classifyRepaymentStatus({
        dueDate,
        paidDate,
        scheduled,
        paid: numericAmount,
      });
      const daysLate = computeDaysLate(dueDate, paidDate);

      const newEntry = {
        id: `rep-${selectedBorrower.id}-${Date.now()}`,
        dueDate,
        paidDate,
        scheduled,
        paid: numericAmount,
        daysLate,
        status: entryStatus,
        method,
        note: note.trim(),
      };

      if (onAddRepayment) {
        onAddRepayment(selectedBorrower.id, newEntry);
      }
      if (!isAdvancePayment && onUpdateDueList) {
        onUpdateDueList(
          selectedBorrower.id,
          numericAmount,
          scheduled,
          Number(savingsDeposit) || 0,
        );
      }
      if (isOffline && onIncrementSync) {
        onIncrementSync();
      }

      const updatedBalance = Math.max(0, remainingBalance - numericAmount);
      setErrors({});
      setAmountPaid("");
      setNote("");
      setToast(
        isOffline
          ? t(
            "এই ফোনে সংরক্ষিত · নেটওয়ার্ক পেলে সিঙ্ক হবে",
            "Saved on this phone · will sync",
          )
          : t("কিস্তি সংরক্ষিত হয়েছে", "Repayment saved"),
      );
      setReceipt({
        date: paidDate,
        amount: numericAmount,
        remainingBalance: updatedBalance,
      });
    }

    return (
      <div className="page repayments-page" lang={language}>
        <div className="repayments-header">
          <div>
            <Link className="back-link" to="/officer/collect">
              ← {t("আজকের তালিকায় ফিরুন", "Back to today's list")}
            </Link>
            <p className="eyebrow">
              {t(
                "কর্মক্ষেত্র · কিস্তি সংগ্রহ",
                "Officer Workspace · Collect instalment",
              )}
            </p>
            <h1>{bn ? selectedBorrower.nameBn : selectedBorrower.name}</h1>
          </div>
          <span className="sample-pill">
            {t(
              "কাল্পনিক নমুনা তথ্য · সিমুলেটেড শনাক্তকরণ",
              "Fictional sample data · simulated identification",
            )}
          </span>
        </div>
        {renderConnectionBar()}

        <section
          className="repayments-summary"
          aria-label={t("নির্বাচিত ঋণগ্রহীতা", "Selected borrower")}
        >
          <div className="repayments-summary-id">
            <span className="avatar" aria-hidden="true">
              {selectedBorrower.initials}
            </span>
            <div>
              <h2>{bn ? selectedBorrower.nameBn : selectedBorrower.name}</h2>
              <p className="fine">
                {selectedBorrower.id} ·{" "}
                {bn
                  ? selectedBorrower.occupationBn
                  : selectedBorrower.occupation}
              </p>
            </div>
          </div>

          <dl className="repayments-summary-stats">
            <div>
              <dt>{t("সক্রিয় ঋণ", "Active loan")}</dt>
              <dd>{money(activeLoan.amount, language)}</dd>
            </div>
            <div>
              <dt>{t("নির্ধারিত কিস্তি", "Scheduled instalment")}</dt>
              <dd>
                {money(activeLoan.scheduledInstalment, language)}{" "}
                <span className="fine">
                  /{" "}
                  {activeLoan.frequency === "Weekly"
                    ? t("সাপ্তাহিক", "weekly")
                    : t("মাসিক", "monthly")}
                </span>
              </dd>
            </div>
            <div>
              <dt>{t("সঞ্চয় স্থিতি", "Savings balance")}</dt>
              <dd>{money(activeLoan.savingsBalance || 0, language)}</dd>
            </div>
            <div>
              <dt>{t("ঋণ চক্র", "Loan cycle")}</dt>
              <dd>
                {t(
                  `ঋণ চক্র ${bnDigits(activeLoan.loanCycle || 1)}`,
                  `Loan cycle ${activeLoan.loanCycle || 1}`,
                )}
              </dd>
            </div>
            <div>
              <dt>{t("পরবর্তী নির্ধারিত তারিখ", "Next due date")}</dt>
              <dd>{formatDate(activeLoan.nextDueDate, language)}</dd>
            </div>
            <div>
              <dt>{t("অবশিষ্ট ঋণ", "Remaining balance")}</dt>
              <dd>{money(remainingBalance, language)}</dd>
            </div>
            {arrearsAmount > 0 && (
              <div>
                <dt>{t("বকেয়া (Arrears)", "Arrears")}</dt>
                <dd className="bad-text">{money(arrearsAmount, language)}</dd>
              </div>
            )}
          </dl>
        </section>

        {isAdvancePayment && (
          <div className="signal-item amber" role="status">
            <Icon name="info" size={18} />
            <span>
              {t(
                "অগ্রিম কিস্তি সংগ্রহ হিসেবে নথিভুক্ত করা হচ্ছে।",
                "Recording as an advance payment.",
              )}
            </span>
          </div>
        )}

        {toast && (
          <div className="repayments-toast" role="status" aria-live="polite">
            <Icon name="check" size={18} />
            <span>{toast}</span>
          </div>
        )}

        {receipt && (
          <section
            className="repayments-form-card collect-receipt-card"
            aria-live="polite"
          >
            <div className="receipt-line">
              <span>
                {t(
                  "ডিজিটাল পাসবুক হালনাগাদ হয়েছে (সিমুলেটেড)",
                  "Digital passbook updated (simulated)",
                )}
              </span>
              <strong>
                {formatDate(receipt.date, language)} ·{" "}
                {money(receipt.amount, language)} ·{" "}
                {t("অবশিষ্ট", "Remaining")}:{" "}
                {money(receipt.remainingBalance, language)}
              </strong>
            </div>
            <div className="repayments-form-actions">
              <Link className="button secondary" to="/officer/collect">
                {t("আজকের তালিকায় ফিরুন", "Back to today's list")}
              </Link>
              {nextPendingBorrower && (
                <button
                  type="button"
                  className="button primary"
                  onClick={() =>
                    navigate(`/officer/collect/${nextPendingBorrower.id}`)
                  }
                >
                  {t("পরবর্তী ঋণগ্রহীতা", "Next borrower")}
                </button>
              )}
            </div>
          </section>
        )}

        <div className="repayments-grid">
          <section
            className="repayments-form-card"
            aria-labelledby="entry-form-title"
          >
            <h3 id="entry-form-title">
              {t("নতুন কিস্তি সংরক্ষণ করুন", "Record instalment")}
            </h3>
            <form
              className="repayments-form"
              onSubmit={handleSaveRepayment}
              noValidate
            >
              <div className="form-row-two">
                <div className="field">
                  <label htmlFor="collect-due-date">
                    {t("নির্ধারিত তারিখ", "Due date")}
                  </label>
                  <input
                    id="collect-due-date"
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    aria-invalid={Boolean(errors.dueDate)}
                    aria-describedby={
                      errors.dueDate ? "collect-err-due-date" : undefined
                    }
                  />
                  {errors.dueDate && (
                    <p
                      id="collect-err-due-date"
                      className="field-error"
                      role="alert"
                    >
                      {errors.dueDate}
                    </p>
                  )}
                </div>

                <div className="field">
                  <label htmlFor="collect-date">
                    {t("পরিশোধের তারিখ", "Date paid")}
                  </label>
                  <input
                    id="collect-date"
                    type="date"
                    value={paidDate}
                    max={todayIso}
                    onChange={(e) => setPaidDate(e.target.value)}
                    aria-invalid={Boolean(errors.paidDate)}
                    aria-describedby={
                      errors.paidDate ? "collect-err-date" : undefined
                    }
                  />
                  {errors.paidDate && (
                    <p
                      id="collect-err-date"
                      className="field-error"
                      role="alert"
                    >
                      {errors.paidDate}
                    </p>
                  )}
                </div>
              </div>

              <div className="form-row-two">
                <div className="field">
                  <div className="field-label-row">
                    <label htmlFor="collect-amount">
                      {t("পরিশোধিত পরিমাণ (টাকা)", "Amount paid (Tk)")}
                    </label>
                    <button
                      type="button"
                      className="text-link"
                      onClick={() =>
                        setAmountPaid(String(activeLoan.scheduledInstalment))
                      }
                    >
                      {t("সম্পূর্ণ কিস্তি", "Paid in full")}
                    </button>
                  </div>
                  <input
                    id="collect-amount"
                    type="number"
                    min="1"
                    step="1"
                    inputMode="numeric"
                    placeholder={String(activeLoan.scheduledInstalment)}
                    value={amountPaid}
                    onChange={(e) => setAmountPaid(e.target.value)}
                    aria-invalid={Boolean(errors.amountPaid)}
                    aria-describedby={
                      errors.amountPaid ? "collect-err-amount" : undefined
                    }
                  />
                  {errors.amountPaid && (
                    <p
                      id="collect-err-amount"
                      className="field-error"
                      role="alert"
                    >
                      {errors.amountPaid}
                    </p>
                  )}
                </div>

                <div className="field">
                  <label htmlFor="collect-method">
                    {t("সংগ্রহের মাধ্যম", "Collection method")}
                  </label>
                  <select
                    id="collect-method"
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
                <label htmlFor="collect-savings">
                  {t("সাপ্তাহিক সঞ্চয় জমা (টাকা)", "Savings deposit (Tk)")}
                </label>
                <input
                  id="collect-savings"
                  type="number"
                  min="0"
                  step="1"
                  inputMode="numeric"
                  value={savingsDeposit}
                  onChange={(e) => setSavingsDeposit(e.target.value)}
                />
              </div>

              {showPartialHint && (
                <div className="signal-item amber" role="status">
                  <Icon name="info" size={18} />
                  <span>{t("আংশিক পরিশোধ", "Partial payment")}</span>
                </div>
              )}

              {showUnusualHint && (
                <div className="signal-item amber" role="status">
                  <InsightBadge>
                    {t(
                      `সাধারণত ${money(activeLoan.scheduledInstalment, "bn")} দেন। এটি কি ঠিক?`,
                      `Usually pays ${money(activeLoan.scheduledInstalment, "en")}. Is this correct?`,
                    )}
                  </InsightBadge>
                </div>
              )}

              <div className="field">
                <label htmlFor="collect-note">
                  {t("মন্তব্য (ঐচ্ছিক)", "Note (optional)")}
                </label>
                <input
                  id="collect-note"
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

            <RiskTrendChart series={buildRiskTrendSeries(history)} language={language} />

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
                    const meta =
                      historyStatusMeta[item.status] ||
                      historyStatusMeta.on_time;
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
                          {(item.status === "partial" ||
                            item.status === "missed") && (
                              <span className="repayment-warning-badge">
                                {t("বকেয়া (Arrears)", "Arrears")}
                              </span>
                            )}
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

  // Step 1: Today's Collection List (#/officer/collect)
  const totalBorrowers = activeDueList.length;
  const forecast = computeCollectionForecast(activeDueList, repaymentsByBorrower);
  const briefInsights = buildMeetingBrief(
    activeDueList,
    repaymentsByBorrower,
    applications,
  );
  const {
    totalExpected,
    totalCollected,
    collectedPct,
    expectedByEnd,
    expectedPct,
    paidCount,
    partialCount,
    pendingCount,
    needTalkCount,
  } = forecast;
  const expectedDeltaPct = Math.max(0, expectedPct - collectedPct);
  const totalSavingsCollected = activeDueList.reduce(
    (sum, r) => sum + (r.savingsToday || 0),
    0,
  );
  const sortedDueList = sortDueListByAttention(activeDueList, repaymentsByBorrower);
  const hasActiveFilter = Boolean(groupFilterIds) || statusFilter !== "all";
  const visibleDueList = sortedDueList.filter((row) => {
    if (groupFilterIds && !groupFilterIds.includes(row.id)) return false;
    if (statusFilter === "needs_talk") {
      return (
        classifyBorrowerAttention(repaymentsByBorrower[row.id] || []).level ===
        "high"
      );
    }
    if (statusFilter === "pending") return row.status === "pending";
    if (statusFilter === "paid") return row.status === "paid";
    return true;
  });

  const eodRows = dueList.map((row) => ({
    ...row,
    eodStatus:
      row.status === "pending"
        ? row.pendingOutcome || "absent"
        : row.status,
  }));
  const eodPaidCount = eodRows.filter((r) => r.eodStatus === "paid").length;
  const eodPartialCount = eodRows.filter(
    (r) => r.eodStatus === "partial",
  ).length;
  const eodCouldntPayCount = eodRows.filter(
    (r) => r.eodStatus === "couldnt_pay",
  ).length;
  const eodAbsentCount = eodRows.filter((r) => r.eodStatus === "absent").length;
  const eodFollowUpRows = eodRows.filter((r) => r.eodStatus !== "paid");
  const talkCount = activeDueList.filter(
    (b) =>
      classifyBorrowerAttention(repaymentsByBorrower[b.id] || []).level ===
      "high",
  ).length;
  const mobilePayCount = activeDueList.filter(
    (b) => b.method === "bkash" || b.method === "nagad" || b.autoRecorded,
  ).length;
  const collectAnalysisSteps = [
    {
      label: t("আজকের তালিকা লোড হচ্ছে…", "Loading today's due list…"),
      finding: t(
        `আজ ${bnDigits(totalBorrowers)} জন সদস্যের কিস্তি`,
        `${totalBorrowers} members due today`,
      ),
      severity: "info",
    },
    {
      label: t("গত ৫ কিস্তি যাচাই হচ্ছে…", "Scanning last 5 repayments…"),
      finding: t(
        `${bnDigits(talkCount)}টি পরিবারের সঙ্গে কথা বলা প্রয়োজন`,
        `${talkCount} households need a talk`,
      ),
      severity: talkCount > 0 ? "warn" : "ok",
    },
    {
      label: t("দলের ধারা দেখা হচ্ছে…", "Looking for group patterns…"),
      finding: t(
        "অক্টোবরের বন্যার পর ৩টি বিলম্ব শুরু হয়েছে",
        "3 delays started after the October flood",
      ),
      severity: "warn",
    },
    {
      label: t("পরিশোধের অভ্যাস শেখা হচ্ছে…", "Learning payment habits…"),
      finding: t(
        `${bnDigits(mobilePayCount)} জন সাধারণত বিকাশ/নগদে দেন`,
        `${mobilePayCount} members usually pay by bKash`,
      ),
      severity: "ok",
    },
    {
      label: t("আজকের আদায় অনুমান করা হচ্ছে…", "Forecasting today's collection…"),
      finding: t(
        `≈ ${money(expectedByEnd, "bn")} প্রত্যাশিত`,
        `≈ ${money(expectedByEnd, "en")} expected`,
      ),
      severity: "info",
    },
  ];

  return (
    <div className="page collect-page" lang={language}>
      {showCollectAnalysis && !showEod && (
        <AnalysisSequence
          title={bn ? activeMeeting.groupNameBn : activeMeeting.groupName}
          steps={collectAnalysisSteps}
          language={language}
          onDone={() => {
            markAnalysisSeen(collectAnalysisKey);
            setShowCollectAnalysis(false);
          }}
        />
      )}
      <div className="repayments-header">
        <div>
          <p className="eyebrow">
            {t(
              "কর্মক্ষেত্র · মাঠ পর্যায়ের সংগ্রহ",
              "Officer Workspace · Field collection",
            )}
          </p>
          <h1>{t("আজকের কিস্তি সংগ্রহ", "Today's collection")}</h1>
        </div>
        <span className="sample-pill">
          {t(
            "কাল্পনিক নমুনা তথ্য · সিমুলেটেড শনাক্তকরণ",
            "Fictional sample data · simulated identification",
          )}
        </span>
      </div>
      {renderConnectionBar()}

      {!showEod ? (
        <>
          {toast && (
            <div className="repayments-toast" role="status" aria-live="polite">
              <Icon name="check" size={18} />
              <span>{toast}</span>
            </div>
          )}

          <div className="collect-top-row">
            <section
              className="collect-progress-card collect-meeting-card"
              aria-label={t("সভার সারসংক্ষেপ", "Meeting summary")}
            >
              <div className="collect-progress-meta">
                <div>
                  <h2>
                    {bn ? activeMeeting.groupNameBn : activeMeeting.groupName}
                  </h2>
                  <p className="fine">
                    {formatDate(activeMeeting.dueDate, language)} ·{" "}
                    {bn
                      ? `${bnDigits(totalBorrowers)} জন সদস্যের কিস্তি`
                      : `${totalBorrowers} members due`}
                  </p>
                  {isPadmaCentre && (
                    <Link className="text-link" to="/officer/collect">
                      ← {t("শাপলা কেন্দ্র দল ক-তে ফিরুন", "Switch to Shapla Centre · Group A")}
                    </Link>
                  )}
                </div>
                <button
                  type="button"
                  className="button secondary"
                  onClick={() => setShowEod(true)}
                >
                  {t("দিনশেষের সারসংক্ষেপ", "End of day summary")}
                </button>
              </div>

              <div className="collect-progress-stats">
                <strong>
                  {bn
                    ? `${money(totalExpected, language)}-এর মধ্যে ${money(totalCollected, language)} সংগৃহীত`
                    : `${money(totalCollected, language)} collected of ${money(totalExpected, language)}`}
                </strong>
                <div
                  className="collect-progress-bar collect-forecast-bar"
                  role="progressbar"
                  aria-valuenow={collectedPct}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <span
                    className="bar-collected"
                    style={{ width: `${collectedPct}%` }}
                  />
                  {expectedDeltaPct > 0 && (
                    <span
                      className="bar-expected"
                      style={{ width: `${expectedDeltaPct}%` }}
                    />
                  )}
                </div>
                <div className="forecast-legend">
                  <span>
                    <i className="legend-swatch collected" aria-hidden="true" />
                    {t(
                      `সংগৃহীত ${bnDigits(collectedPct)}%`,
                      `Collected ${collectedPct}%`,
                    )}
                  </span>
                  <span>
                    <i className="legend-swatch expected" aria-hidden="true" />
                    {t(
                      `সভা শেষে ঋণরেখার প্রত্যাশা ≈ ${money(expectedByEnd, language)} (${bnDigits(expectedPct)}%)`,
                      `RinRekha expects ≈ ${money(expectedByEnd, language)} (${expectedPct}%) by end of meeting`,
                    )}
                  </span>
                </div>
              </div>

              <div className="meeting-kpi-grid">
                <div className="meeting-kpi">
                  <span>{t("পরিশোধিত", "Paid")}</span>
                  <strong>{bn ? bnDigits(paidCount) : paidCount}</strong>
                </div>
                <div className="meeting-kpi">
                  <span>{t("আংশিক", "Partial")}</span>
                  <strong>{bn ? bnDigits(partialCount) : partialCount}</strong>
                </div>
                <div className="meeting-kpi">
                  <span>{t("অপেক্ষমান", "Pending")}</span>
                  <strong>{bn ? bnDigits(pendingCount) : pendingCount}</strong>
                </div>
                <div className="meeting-kpi need-talk">
                  <span>{t("কথা বলা প্রয়োজন", "Need a talk")}</span>
                  <strong>
                    {bn ? bnDigits(needTalkCount) : needTalkCount}
                  </strong>
                </div>
              </div>
            </section>

            <aside
              className="collect-brief-card"
              aria-labelledby="meeting-brief-title"
            >
              <div className="brief-header">
                <div className="brief-title-row">
                  <span className="insight-sparkle" aria-hidden="true">
                    ✦
                  </span>
                  <div>
                    <p className="insight-eyebrow">
                      {t("ঋণরেখার অন্তর্দৃষ্টি", "RinRekha insight")}
                    </p>
                    <h2 id="meeting-brief-title">
                      {t(
                        "ঋণরেখা থেকে সভার সংক্ষিপ্তসার",
                        "Meeting brief from RinRekha",
                      )}
                    </h2>
                  </div>
                </div>
                <span className="brief-updated">
                  {t("হালনাগাদ ০৯:১৫", "Updated 09:15 AM")}
                </span>
                <button
                  type="button"
                  className="analysis-rerun-btn"
                  onClick={() => {
                    clearAnalysisSeen(collectAnalysisKey);
                    setShowCollectAnalysis(true);
                  }}
                >
                  ↻ {t("আবার বিশ্লেষণ", "Re-run analysis")}
                </button>
              </div>

              <ul className="brief-list">
                {briefInsights.map((ins) => (
                  <li key={ins.id} className="brief-item">
                    <span
                      className={`signal-dot ${ins.tone}`}
                      aria-hidden="true"
                    />
                    <div className="brief-item-body">
                      <strong>{bn ? ins.titleBn : ins.titleEn}</strong>
                      <p>{bn ? ins.detailBn : ins.detailEn}</p>
                    </div>
                    {ins.actionType === "open_case" && (
                      <Link
                        className="brief-action-btn"
                        to={`/officer/followup/${ins.targetId}`}
                      >
                        {bn ? ins.actionLabelBn : ins.actionLabelEn}
                      </Link>
                    )}
                    {ins.actionType === "see_group" && (
                      <button
                        type="button"
                        className="brief-action-btn"
                        onClick={() => {
                          setStatusFilter("all");
                          setGroupFilterIds(ins.filterIds);
                        }}
                      >
                        {bn ? ins.actionLabelBn : ins.actionLabelEn}
                      </button>
                    )}
                    {ins.actionType === "remind" && (
                      <button
                        type="button"
                        className="brief-action-btn"
                        onClick={() =>
                          setToast(
                            t(
                              "রিমাইন্ডার পাঠানো হয়েছে (সিমুলেটেড)",
                              "Reminder queued (simulated)",
                            ),
                          )
                        }
                      >
                        {bn ? ins.actionLabelBn : ins.actionLabelEn}
                      </button>
                    )}
                  </li>
                ))}
              </ul>

              <p className="brief-footer">
                {t(
                  "কিস্তির ইতিহাস ও আজকের তালিকার ওপর ভিত্তি করে · শুধু পরামর্শ, চূড়ান্ত সিদ্ধান্ত কর্মকর্তার",
                  "Based on repayment history and today's list · suggestions only, the officer decides",
                )}
              </p>
            </aside>
          </div>

          <section
            className="collect-identify-compact"
            aria-label={t("ঋণগ্রহীতা শনাক্তকরণ", "Identify borrower")}
          >
            <button
              type="button"
              className="identify-btn compact"
              onClick={startQrModal}
            >
              <Icon name="grid" size={20} />
              <span>
                <b>
                  {t(
                    "কিউআর স্ক্যান · ডিজিটাল পাসবুক",
                    "Scan QR · Digital passbook",
                  )}
                </b>
              </span>
            </button>

            <button
              type="button"
              className="identify-btn compact"
              onClick={startPhotoModal}
            >
              <Icon name="shield" size={20} />
              <span>
                <b>
                  {t(
                    "ছবি দিয়ে যাচাই · সম্মতিসাপেক্ষ · শুধু আজকের দল",
                    "Verify with photo · With consent · today's group only",
                  )}
                </b>
              </span>
            </button>
          </section>

          <section
            className="repayments-history-card"
            aria-labelledby="due-list-title"
          >
            <div className="history-head">
              <h2 id="due-list-title">
                {t("আজকের কিস্তির তালিকা", "Borrowers due today")}
              </h2>
              {!hasActiveFilter && (
                <span className="fine">
                  {bn ? bnDigits(totalBorrowers) : totalBorrowers}{" "}
                  {t("জন সদস্য", "members")}
                </span>
              )}
            </div>

            <div className="due-filter-chips" role="group" aria-label={t("তালিকা ফিল্টার", "Filter borrowers")}>
              {[
                ["all", t("সব", "All")],
                ["needs_talk", t("কথা বলা প্রয়োজন", "Needs a talk")],
                ["pending", t("অপেক্ষমান", "Pending")],
                ["paid", t("পরিশোধিত", "Paid")],
              ].map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={statusFilter === key && !groupFilterIds}
                  className={`borrower-chip ${statusFilter === key && !groupFilterIds ? "active" : ""}`}
                  onClick={() => {
                    setGroupFilterIds(null);
                    setStatusFilter(key);
                  }}
                >
                  {label}
                </button>
              ))}
            </div>

            {groupFilterIds && (
              <div className="group-filter-bar" role="status">
                <span>
                  {bn
                    ? `বন্যায় ক্ষতিগ্রস্ত ${bnDigits(visibleDueList.length)} জন সদস্য দেখানো হচ্ছে · সব ${bnDigits(totalBorrowers)} জন দেখুন`
                    : `Showing ${visibleDueList.length} flood-affected members · Show all ${totalBorrowers}`}
                </span>
                <button
                  type="button"
                  className="clear-filter-btn"
                  aria-label={t("ফিল্টার সরান", "Clear group filter")}
                  onClick={() => setGroupFilterIds(null)}
                >
                  ×
                </button>
              </div>
            )}

            <div className="repayments-table-wrap">
              <table className="repayments-table due-rich-table">
                <thead>
                  <tr>
                    <th scope="col">{t("নাম ও আইডি", "Borrower")}</th>
                    <th scope="col">{t("নির্ধারিত", "Scheduled")}</th>
                    <th scope="col">{t("শেষ ৫ কিস্তি", "Last 5 repayments")}</th>
                    <th scope="col">{t("ঋণরেখা সংকেত", "RinRekha signal")}</th>
                    <th scope="col">{t("অবস্থা", "Status")}</th>
                    <th scope="col">
                      {t("পরবর্তী প্রস্তাবিত ধাপ", "Suggested next step")}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {visibleDueList.map((row) => {
                    const meta =
                      dueStatusMeta[row.status] || dueStatusMeta.pending;
                    const {
                      last5,
                      historySummaryEn,
                      historySummaryBn,
                      signalMeta,
                      nextStep,
                    } = getBorrowerRowInsights(
                      row,
                      repaymentsByBorrower[row.id] || [],
                    );
                    const padded5 = [
                      ...Array(Math.max(0, 5 - last5.length)).fill(null),
                      ...last5,
                    ];
                    const isHigh = signalMeta.level === "high";
                    return (
                      <tr
                        key={row.id}
                        className={`clickable-row ${isHigh ? "row-high-attention" : ""}`}
                        onClick={() => navigate(`/officer/collect/${row.id}`)}
                      >
                        <td>
                          <strong>{bn ? row.nameBn : row.name}</strong>
                          <div className="fine">{row.id}</div>
                        </td>
                        <td>
                          {money(row.scheduled, language)}{" "}
                          <span className="fine">
                            ({row.frequency === "Monthly"
                              ? t("মাসিক", "monthly")
                              : t("সাপ্তাহিক", "weekly")})
                          </span>
                        </td>
                        <td>
                          <div className="rep-squares" aria-hidden="true">
                            {padded5.map((entry, idx) => (
                              <span
                                key={entry ? entry.id : `empty-${idx}`}
                                className={`rep-sq ${entry ? entry.status : "empty"}`}
                              />
                            ))}
                          </div>
                          <div className="fine">
                            {bn ? historySummaryBn : historySummaryEn}
                          </div>
                        </td>
                        <td>
                          <span className={`badge ${signalMeta.tone}`}>
                            {bn ? signalMeta.labelBn : signalMeta.labelEn}
                          </span>
                          <div className="fine signal-reason-cell">
                            {bn ? signalMeta.reasonBn : signalMeta.reasonEn}
                          </div>
                        </td>
                        <td>
                          <span className={`badge ${meta.tone}`}>
                            {bn ? meta.bn : meta.en}
                          </span>
                          {row.autoRecorded && (
                            <div className="fine">
                              <span className="badge neutral">
                                {row.method === "nagad"
                                  ? t(
                                    "নগদে পরিশোধিত · স্বয়ংক্রিয়ভাবে নথিভুক্ত",
                                    "Paid via Nagad · auto-recorded",
                                  )
                                  : t(
                                    "বিকাশে পরিশোধিত · স্বয়ংক্রিয়ভাবে নথিভুক্ত",
                                    "Paid via bKash · auto-recorded",
                                  )}
                              </span>
                            </div>
                          )}
                        </td>
                        <td>
                          {nextStep.type === "followup" ? (
                            <Link
                              className="quiet-button"
                              to={`/officer/followup/${row.id}`}
                              onClick={(e) => e.stopPropagation()}
                            >
                              {bn ? nextStep.actionBn : nextStep.actionEn}
                            </Link>
                          ) : (
                            <button
                              type="button"
                              className="quiet-button"
                              onClick={(e) => {
                                e.stopPropagation();
                                navigate(`/officer/collect/${row.id}`);
                              }}
                            >
                              {bn ? nextStep.actionBn : nextStep.actionEn}
                            </button>
                          )}
                          <div className="fine">
                            {bn ? nextStep.hintBn : nextStep.hintEn}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </>
      ) : (
        <section
          className="repayments-history-card"
          aria-labelledby="eod-title"
        >
          <div className="collect-progress-meta">
            <div>
              <p className="eyebrow">
                {bn ? todaysMeeting.groupNameBn : todaysMeeting.groupName}
              </p>
              <h2 id="eod-title">
                {t("দিনশেষের সারসংক্ষেপ", "End of day summary")}
              </h2>
            </div>
            <button
              type="button"
              className="button secondary"
              onClick={() => setShowEod(false)}
            >
              {t("তালিকায় ফিরুন", "Back to today's collection")}
            </button>
          </div>

          <div className="eod-stats-grid eod-stats-five">
            <div className="eod-stat">
              <span>{t("পরিশোধিত", "Paid")}</span>
              <strong>{bn ? bnDigits(eodPaidCount) : eodPaidCount}</strong>
            </div>
            <div className="eod-stat">
              <span>{t("আংশিক", "Partial")}</span>
              <strong>
                {bn ? bnDigits(eodPartialCount) : eodPartialCount}
              </strong>
            </div>
            <div className="eod-stat">
              <span>{t("দিতে পারেননি", "Couldn't pay")}</span>
              <strong>
                {bn ? bnDigits(eodCouldntPayCount) : eodCouldntPayCount}
              </strong>
            </div>
            <div className="eod-stat">
              <span>{t("অনুপস্থিত", "Absent")}</span>
              <strong>{bn ? bnDigits(eodAbsentCount) : eodAbsentCount}</strong>
            </div>
            <div className="eod-stat">
              <span>
                {t("সংগৃহীত কিস্তি", "Instalments collected")}
              </span>
              <strong>
                {money(totalCollected, language)} /{" "}
                {money(totalExpected, language)}
              </strong>
            </div>
            <div className="eod-stat">
              <span>{t("সংগৃহীত সঞ্চয়", "Savings collected")}</span>
              <strong>{money(totalSavingsCollected, language)}</strong>
            </div>
          </div>

          <h3>
            {t(
              "ফলো-আপ প্রয়োজন (অনুপস্থিত, দিতে পারেননি বা আংশিক)",
              "Follow up needed (Absent, Couldn't pay, or Partial)",
            )}
          </h3>
          {eodFollowUpRows.length === 0 ? (
            <p className="fine">
              {t(
                "সব সদস্য সম্পূর্ণ কিস্তি পরিশোধ করেছেন।",
                "All members have paid in full.",
              )}
            </p>
          ) : (
            <ul className="eod-followup-list">
              {eodFollowUpRows.map((row) => {
                const isAbsent = row.eodStatus === "absent";
                const outcomeLabel = isAbsent
                  ? t("অনুপস্থিত", "Absent")
                  : row.eodStatus === "couldnt_pay"
                    ? t("দিতে পারেননি", "Couldn't pay")
                    : t("আংশিক", "Partial");
                return (
                  <li
                    key={row.id}
                    className={`signal-item ${isAbsent ? "red" : "amber"}`}
                  >
                    <Icon name="info" size={18} />
                    <div className="eod-followup-row">
                      <span>
                        <strong>{bn ? row.nameBn : row.name}</strong> ({row.id})
                        {" · "}
                        {outcomeLabel}
                      </span>
                      <Link
                        className={`button secondary followup-link-btn`}
                        to={`/officer/followup/${row.id}`}
                      >
                        {t("ফলো-আপ", "Follow up")}
                      </Link>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      )}

      {modalMode === "qr" && (
        <Modal
          eyebrow={t("সিমুলেটেড স্ক্যানার", "Simulated scanner")}
          title={t(
            "কিউআর স্ক্যান (ডিজিটাল পাসবুক)",
            "Scan QR (digital passbook)",
          )}
          close={() => setModalMode(null)}
        >
          {qrState === "scanning" ? (
            <div className="viewfinder-wrap">
              <div className="viewfinder" aria-live="polite">
                <div className="scan-line" aria-hidden="true" />
                <Icon name="grid" size={44} />
                <p>
                  {t(
                    "ডিজিটাল পাসবুক স্ক্যান করা হচ্ছে...",
                    "Scanning digital passbook...",
                  )}
                </p>
              </div>
              <div className="demo-sample-switch">
                <label htmlFor="qr-sample-select" className="fine">
                  {t("নমুনা নির্বাচন (ডেমো):", "Demo sample:")}
                </label>
                <select
                  id="qr-sample-select"
                  value={qrSampleId}
                  onChange={(e) => setQrSampleId(e.target.value)}
                >
                  <option value="RB-2041">
                    {t(
                      `${getPerson("RB-2041").nameBn} · RB-2041 (আজ নির্ধারিত)`,
                      `${getPerson("RB-2041").name} · RB-2041 (due today)`,
                    )}
                  </option>
                  <option value="RB-2076">
                    {t(
                      `${getPerson("RB-2076").nameBn} · RB-2076 (আজ নির্ধারিত নয়)`,
                      `${getPerson("RB-2076").name} · RB-2076 (not due today)`,
                    )}
                  </option>
                </select>
              </div>
            </div>
          ) : (
            <div className="off-list-notice">
              <p>
                {t(
                  "আজ এই ঋণগ্রহীতার কোনো কিস্তি নির্ধারিত নেই",
                  "This borrower has no instalment due today",
                )}
              </p>
              <div className="repayments-form-actions">
                <button
                  type="button"
                  className="button primary"
                  onClick={() => {
                    const targetId = offListBorrower?.id || qrSampleId;
                    setModalMode(null);
                    navigate(`/officer/collect/${targetId}?advance=1`);
                  }}
                >
                  {t("অগ্রিম কিস্তি নিন", "Record an advance payment")}
                </button>
                <button
                  type="button"
                  className="button secondary"
                  onClick={() => setModalMode(null)}
                >
                  {t("বাতিল করুন", "Cancel")}
                </button>
              </div>
            </div>
          )}
        </Modal>
      )}

      {modalMode === "photo" && (
        <Modal
          eyebrow={t("সিমুলেটেড ছবি যাচাই", "Simulated photo verification")}
          title={t("ছবি দিয়ে যাচাই", "Verify with photo")}
          close={() => setModalMode(null)}
        >
          {photoStep === "consent" && (
            <div className="photo-consent-box">
              <p>
                {t(
                  "ঋণগ্রহীতা কি ছবি যাচাইয়ে সম্মতি দিয়েছেন?",
                  "Has the borrower agreed to photo verification?",
                )}
              </p>
              <div className="repayments-form-actions">
                <button
                  type="button"
                  className="button primary"
                  onClick={() => setPhotoStep("scanning")}
                >
                  {t("হ্যাঁ", "Yes")}
                </button>
                <button
                  type="button"
                  className="button secondary"
                  onClick={() => setModalMode(null)}
                >
                  {t("না", "No")}
                </button>
              </div>
            </div>
          )}

          {photoStep === "scanning" && (
            <div className="viewfinder-wrap">
              <div className="viewfinder face-frame" aria-live="polite">
                <div className="face-outline" aria-hidden="true" />
                <div className="scan-line" aria-hidden="true" />
                <p>
                  {t(
                    "আজকের দলের সদস্যদের সাথে মিলিয়ে দেখা হচ্ছে...",
                    "Matching within today's group members...",
                  )}
                </p>
              </div>
              <label className="demo-toggle fine">
                <input
                  type="checkbox"
                  checked={photoLowConfidence}
                  onChange={(e) => setPhotoLowConfidence(e.target.checked)}
                />
                {t(
                  "কম নিশ্চয়তার মিল অনুকরণ করুন (ডেমো)",
                  "Simulate low-confidence match (demo)",
                )}
              </label>
            </div>
          )}

          {photoStep === "result" && (
            <div className="photo-result-box">
              <div className="signal-item good">
                <Icon name="check" size={18} />
                <span>
                  {(() => {
                    const demoPerson = getPerson("RB-2041");
                    return t(
                      `আজকের দলের মধ্যে মিল পাওয়া গেছে: ${demoPerson.nameBn} · ${demoPerson.id} · মিল: উচ্চ (সিমুলেটেড)`,
                      `Match found within today's group: ${demoPerson.name} · ${demoPerson.id} · match: high (simulated)`,
                    );
                  })()}
                </span>
              </div>
              <p className="fine">
                {t(
                  "ছবি শুধু আজকের দলের সদস্যদের সাথে মিলিয়ে দেখা হয়। এই প্রোটোটাইপে কোনো ছবি সংরক্ষণ করা হয় না।",
                  "Photo is matched only against today's group members. Photos are not stored in this prototype.",
                )}
              </p>
              <div className="repayments-form-actions">
                <button
                  type="button"
                  className="button primary"
                  onClick={handleConfirmPhotoMatch}
                >
                  {t("নিশ্চিত করুন", "Confirm")}
                </button>
                <button
                  type="button"
                  className="button secondary"
                  onClick={() => setPhotoStep("low_confidence")}
                >
                  {t("এই ব্যক্তি নন", "Not this person")}
                </button>
              </div>
            </div>
          )}

          {photoStep === "low_confidence" && (
            <div className="photo-result-box">
              <div className="signal-item amber">
                <Icon name="info" size={18} />
                <span>
                  {t(
                    "সঠিকভাবে শনাক্ত করা যায়নি। অনুগ্রহ করে তালিকা থেকে বাছাই করুন অথবা কিউআর স্ক্যান করুন।",
                    "Not sure who this is. Please choose from the list or scan QR.",
                  )}
                </span>
              </div>
              <div className="repayments-form-actions">
                <button
                  type="button"
                  className="button primary"
                  onClick={() => setModalMode("group")}
                >
                  {t("দলের তালিকা দেখুন", "Choose from list")}
                </button>
                <button
                  type="button"
                  className="button secondary"
                  onClick={startQrModal}
                >
                  {t("কিউআর স্ক্যান করুন", "Scan QR")}
                </button>
              </div>
            </div>
          )}
        </Modal>
      )}

      {modalMode === "group" && (
        <Modal
          eyebrow={bn ? todaysMeeting.groupNameBn : todaysMeeting.groupName}
          title={t(
            "আজকের দলের তালিকা থেকে বাছাই করুন",
            "Choose from today's group list",
          )}
          close={() => setModalMode(null)}
        >
          <div className="group-picker-list">
            {dueList.map((member) => {
              const meta =
                dueStatusMeta[member.status] || dueStatusMeta.pending;
              return (
                <button
                  key={member.id}
                  type="button"
                  className="group-picker-row"
                  onClick={() => {
                    setModalMode(null);
                    navigate(`/officer/collect/${member.id}`);
                  }}
                >
                  <span>
                    <strong>{bn ? member.nameBn : member.name}</strong>
                    <small className="fine">
                      {member.id} · {money(member.scheduled, language)}
                    </small>
                  </span>
                  <span className={`badge ${meta.tone}`}>
                    {bn ? meta.bn : meta.en}
                  </span>
                </button>
              );
            })}
          </div>
        </Modal>
      )}
    </div>
  );
}
