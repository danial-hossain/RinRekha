import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  activeLoansByBorrower,
  applications,
  bnDigits,
  initialRepaymentsByBorrower,
  initialTodaysDueList,
  money,
  todaysMeeting,
} from "../data.js";
import { AnalysisSequence, Icon, RiskTrendChart, SafeLine } from "../components.jsx";
import { buildRiskTrendSeries } from "../lib/aiInsights.js";
import {
  computeRemainingBalance,
  computeTotalArrears,
  evaluateRepaymentSignals,
  evaluateWatchPeriod,
} from "../lib/repaymentSignals.js";
import {
  computeRestructuringOptions,
  DIFFICULTIES,
  getApprovalRole,
  POLICY_OPTIONS,
  REASONS,
  suggestDifficulty,
} from "../lib/restructuringRules.js";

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

const outcomeLabels = {
  absent: { en: "Absent", bn: "অনুপস্থিত", tone: "bad" },
  couldnt_pay: { en: "Couldn't pay", bn: "দিতে পারেননি", tone: "warn" },
  partial: { en: "Partial", bn: "আংশিক", tone: "warn" },
  paid: { en: "Paid", bn: "পরিশোধিত", tone: "good" },
};

export default function FollowUpCase({
  language = "en",
  repaymentsByBorrower = initialRepaymentsByBorrower,
  dueList = initialTodaysDueList,
  activeLoans = activeLoansByBorrower,
  followupPlans = {},
  auditLog = [],
  onProposePlan,
  onApprovePlan,
  onFlagOtherLoanPressure,
}) {
  const t = useWords(language);
  const bn = language === "bn";
  const { borrowerId } = useParams();
  const todayIso = getTodayIso();

  const dueRow = dueList.find((b) => b.id === borrowerId);
  const appRow = applications.find((a) => a.id === borrowerId);
  const borrower = dueRow || appRow || applications[0];
  const activeLoan = activeLoans[borrower.id] || {
    amount: borrower.amount,
    scheduledInstalment:
      dueRow?.scheduled || Math.round(borrower.amount / 12),
    frequency: "Monthly",
    nextDueDate: todaysMeeting.dueDate,
  };

  const history = repaymentsByBorrower[borrower.id] || [];
  const remainingBalance = computeRemainingBalance(activeLoan.amount, history);
  const arrearsAmount = computeTotalArrears(history);
  const overdueAmount = Math.max(
    0,
    activeLoan.scheduledInstalment - (dueRow?.paidToday || 0),
  );
  const todayOutcomeKey =
    dueRow?.status === "pending"
      ? dueRow.pendingOutcome || "absent"
      : dueRow?.status || "couldnt_pay";
  const outcomeMeta =
    outcomeLabels[todayOutcomeKey] || outcomeLabels.couldnt_pay;
  const signalReport = evaluateRepaymentSignals(history);

  const [reason, setReason] = useState("illness");
  const [reasonNote, setReasonNote] = useState("");
  const [contactType, setContactType] = useState("called");
  const [contactDate, setContactDate] = useState(todayIso);
  const [contactLogs, setContactLogs] = useState([]);

  const [difficulty, setDifficulty] = useState(() =>
    suggestDifficulty("illness"),
  );
  const monthlyScheduled =
    activeLoan.monthlyEquivalent ||
    (activeLoan.frequency === "Weekly"
      ? Math.round(activeLoan.scheduledInstalment * 4.33)
      : activeLoan.scheduledInstalment);
  const defaultOtherLenders = Math.max(
    0,
    (appRow?.existing || 0) - monthlyScheduled,
  );

  const [incomeInput, setIncomeInput] = useState("20000");
  const [expensesInput, setExpensesInput] = useState("12000");
  const [otherLendersInput, setOtherLendersInput] = useState(() =>
    String(defaultOtherLenders),
  );
  const [recheckAnimKey, setRecheckAnimKey] = useState(0);
  const capacityTouchedRef = useRef(false);
  const buffer = 2000;

  useEffect(() => {
    if (!capacityTouchedRef.current) return undefined;
    const tmr = setTimeout(() => {
      setRecheckAnimKey((k) => k + 1);
    }, 600);
    return () => clearTimeout(tmr);
  }, [incomeInput, expensesInput, otherLendersInput]);

  const numericIncome = Math.max(0, Number(incomeInput) || 0);
  const numericExpenses = Math.max(0, Number(expensesInput) || 0);
  const numericOtherLenders = Math.max(0, Number(otherLendersInput) || 0);
  const recalculatedCapacity = Math.max(
    0,
    numericIncome - numericExpenses - buffer - numericOtherLenders,
  );

  const options = computeRestructuringOptions({
    remainingBalance,
    scheduledInstalment: monthlyScheduled,
    availableCapacity: recalculatedCapacity,
  });

  const [selectedOptionId, setSelectedOptionId] = useState("extend");
  const [verbalConsent, setVerbalConsent] = useState(false);
  const [proposalError, setProposalError] = useState("");

  const savedPlan = followupPlans[borrower.id] || null;
  const selectedPolicyOption = POLICY_OPTIONS.find(
    (p) => p.id === selectedOptionId,
  );
  const selectedOption =
    options.find((o) => o.id === selectedOptionId) || options[0];
  const approvalMeta = getApprovalRole(selectedOptionId, difficulty);

  const watchOutcome =
    savedPlan?.optionId === "watch" && savedPlan.status === "approved"
      ? evaluateWatchPeriod(savedPlan.watchStartCount || 0, history)
      : null;

  function handleReasonChange(newReason) {
    setReason(newReason);
    setDifficulty(suggestDifficulty(newReason));
    if (newReason === "other_loans" && onFlagOtherLoanPressure) {
      onFlagOtherLoanPressure(borrower.id);
    }
  }

  function handleAddContact() {
    setContactLogs((prev) => [
      {
        id: `log-${Date.now()}`,
        type: contactType,
        date: contactDate || todayIso,
      },
      ...prev,
    ]);
  }

  function handleSendProposal(e) {
    e.preventDefault();
    if (!verbalConsent) {
      setProposalError(
        t(
          "অনুগ্রহ করে মৌখিক সম্মতি নিশ্চিত করুন।",
          "Please record the borrower's verbal consent before sending.",
        ),
      );
      return;
    }
    setProposalError("");

    const planPayload =
      difficulty === "no_capacity"
        ? {
          borrowerId: borrower.id,
          status: "awaiting_approval",
          difficulty,
          optionId: "management_review",
          approvalRole: approvalMeta,
          oldMonthly: activeLoan.scheduledInstalment,
          newMonthly: 0,
          months: 0,
          optionEn: "Refer to management review",
          optionBn: "ব্যবস্থাপনা পর্যালোচনায় পাঠান",
          nextDueDate: "2026-12-29",
        }
        : selectedOptionId === "watch"
          ? {
            borrowerId: borrower.id,
            status: "awaiting_approval",
            difficulty,
            optionId: "watch",
            watchStartCount: history.length,
            approvalRole: approvalMeta,
            oldMonthly: activeLoan.scheduledInstalment,
            newMonthly: activeLoan.scheduledInstalment,
            months: 3,
            optionEn: "Monitor for the next 2–3 instalments (Watching)",
            optionBn: "পরবর্তী ২–৩টি কিস্তি পর্যবেক্ষণ (পর্যবেক্ষণে আছে)",
            nextDueDate: "2026-12-29",
          }
          : selectedPolicyOption
            ? {
              borrowerId: borrower.id,
              status: "awaiting_approval",
              difficulty,
              optionId: selectedPolicyOption.id,
              approvalRole: approvalMeta,
              oldMonthly: activeLoan.scheduledInstalment,
              newMonthly: activeLoan.scheduledInstalment,
              months: 1,
              optionEn: selectedPolicyOption.en,
              optionBn: selectedPolicyOption.bn,
              nextDueDate: "2026-12-29",
            }
            : {
              borrowerId: borrower.id,
              status: "awaiting_approval",
              difficulty,
              optionId: selectedOption.id,
              approvalRole: approvalMeta,
              oldMonthly: activeLoan.scheduledInstalment,
              newMonthly: selectedOption.monthly,
              months: selectedOption.months,
              optionEn: selectedOption.en,
              optionBn: selectedOption.bn,
              nextDueDate:
                selectedOption.pauseMonths > 0 ? "2027-01-29" : "2026-12-29",
            };

    if (onProposePlan) {
      onProposePlan(borrower.id, {
        ...planPayload,
        officerNote: reasonNote.trim(),
        safeLineOk:
          difficulty !== "no_capacity" &&
          (selectedOptionId === "watch" || selectedOption?.withinSafeLine),
      });
    }
  }

  return (
    <div className="page followup-page" lang={language}>
      <div className="repayments-header">
        <div>
          <Link className="back-link" to="/officer/collect">
            ← {t("আজকের সংগ্রহে ফিরুন", "Back to today's collection")}
          </Link>
          <p className="eyebrow">
            {t("কর্মক্ষেত্র · ফলো-আপ কেস", "Officer Workspace · Follow-up case")}
          </p>
          <h1>{bn ? borrower.nameBn : borrower.name}</h1>
        </div>
        <span className="sample-pill">
          {t(
            "কাল্পনিক নমুনা তথ্য · শুধু প্রস্তাব সহায়তার জন্য। চূড়ান্ত সিদ্ধান্তে কর্মকর্তা ও শাখা ব্যবস্থাপকের অনুমোদন প্রয়োজন।",
            "Fictional sample data · Proposal support only. Decisions require officer and manager approval.",
          )}
        </span>
      </div>

      {/* 1. Header */}
      <section className="repayments-summary" aria-label={t("কেস সারসংক্ষেপ", "Case summary")}>
        <div className="repayments-summary-id">
          <span className="avatar" aria-hidden="true">
            {borrower.initials}
          </span>
          <div>
            <h2>{bn ? borrower.nameBn : borrower.name}</h2>
            <p className="fine">
              {borrower.id} ·{" "}
              {bn ? todaysMeeting.groupNameBn : todaysMeeting.groupName}
            </p>
            <span className={`badge ${outcomeMeta.tone}`}>
              {t("আজকের অবস্থা", "Today's outcome")}:{" "}
              {bn ? outcomeMeta.bn : outcomeMeta.en}
            </span>
          </div>
        </div>

        <dl className="repayments-summary-stats">
          <div>
            <dt>{t("সক্রিয় ঋণ", "Active loan")}</dt>
            <dd>{money(activeLoan.amount, language)}</dd>
          </div>
          <div>
            <dt>{t("অবশিষ্ট ঋণ", "Remaining balance")}</dt>
            <dd>{money(remainingBalance, language)}</dd>
          </div>
          <div>
            <dt>{t("বকেয়া কিস্তি", "Overdue amount")}</dt>
            <dd>{money(overdueAmount, language)}</dd>
          </div>
          {arrearsAmount > 0 && (
            <div>
              <dt>{t("পূর্বের বকেয়া (Arrears)", "Arrears")}</dt>
              <dd className="bad-text">{money(arrearsAmount, language)}</dd>
            </div>
          )}
          {activeLoan.loanCycle && (
            <div>
              <dt>{t("ঋণ চক্র", "Loan cycle")}</dt>
              <dd>
                {t(
                  `ঋণ চক্র ${bnDigits(activeLoan.loanCycle)}`,
                  `Loan cycle ${activeLoan.loanCycle}`,
                )}
              </dd>
            </div>
          )}
        </dl>
      </section>

      {signalReport.hasWarning && (
        <section className="repayments-form-card" aria-label={t("সাম্প্রতিক সংকেত", "Recent repayment signals")}>
          <h3>{t("সাম্প্রতিক কিস্তির সতর্কতা সংকেত", "Recent repayment signals")}</h3>
          <ul className="signal-list followup-signals">
            {signalReport.signals.map((sig) => (
              <li key={sig.id} className={`signal-item ${sig.severity}`}>
                <Icon name="info" size={18} />
                <span>{bn ? sig.bn : sig.en}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="repayments-form-card" aria-label={t("৬ মাসের ঝুঁকির ধারা", "6-month risk trend")}>
        <RiskTrendChart series={buildRiskTrendSeries(history)} language={language} />
      </section>

      {/* 2. Reason & Contact Log */}
      <section className="repayments-form-card" aria-labelledby="reason-title">
        <h2 id="reason-title">{t("২. কারণ ও যোগাযোগের তথ্য", "2. Reason & contact log")}</h2>
        <div className="chip-radio-group" role="radiogroup" aria-label={t("সমস্যার কারণ", "Reason")}>
          {REASONS.map((r) => {
            const active = reason === r.id;
            return (
              <button
                key={r.id}
                type="button"
                role="radio"
                aria-checked={active}
                className={`borrower-chip ${active ? "active" : ""}`}
                onClick={() => handleReasonChange(r.id)}
              >
                {bn ? r.bn : r.en}
              </button>
            );
          })}
        </div>

        {reason === "other_loans" && (
          <div className="signal-item amber" role="status">
            <Icon name="info" size={18} />
            <span>
              {t(
                "মোট ঋণ নিয়ে আলোচনা করুন; পুরোনো ঋণ শোধ করতে নতুন ঋণ নেওয়া এড়িয়ে চলুন",
                "Discuss total debt; avoid new loans to repay old ones",
              )}
            </span>
          </div>
        )}

        <div className="repayments-form">
          <div className="field">
            <label htmlFor="followup-note">
              {t("মন্তব্য (ঐচ্ছিক)", "Note (optional)")}
            </label>
            <input
              id="followup-note"
              type="text"
              value={reasonNote}
              onChange={(e) => setReasonNote(e.target.value)}
              placeholder={t(
                "পরিবারের পরিস্থিতি সম্পর্কে সংক্ষিপ্ত নোট",
                "Brief note on household situation",
              )}
            />
          </div>

          <div className="contact-log-controls">
            <div className="field">
              <label htmlFor="contact-type">
                {t("যোগাযোগের ধরন", "Contact type")}
              </label>
              <select
                id="contact-type"
                value={contactType}
                onChange={(e) => setContactType(e.target.value)}
              >
                <option value="called">{t("ফোন করা হয়েছে", "Called")}</option>
                <option value="visited">
                  {t("সরেজমিনে দেখা করা হয়েছে", "Visited")}
                </option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="contact-date">{t("তারিখ", "Date")}</label>
              <input
                id="contact-date"
                type="date"
                value={contactDate}
                onChange={(e) => setContactDate(e.target.value)}
              />
            </div>
            <button
              type="button"
              className="button secondary"
              onClick={handleAddContact}
            >
              {t("যোগাযোগ যোগ করুন", "Log contact")}
            </button>
          </div>

          {contactLogs.length > 0 && (
            <ul className="passbook-entries">
              {contactLogs.map((log) => (
                <li key={log.id}>
                  <strong>
                    {log.type === "called"
                      ? t("ফোন করা হয়েছে", "Called")
                      : t("সরেজমিনে দেখা করা হয়েছে", "Visited")}
                  </strong>
                  <span>{formatDate(log.date, language)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* 3. Type of difficulty */}
      <section className="repayments-form-card" aria-labelledby="difficulty-title">
        <div className="history-head">
          <h2 id="difficulty-title">
            {t("৩. সমস্যার ধরন", "3. Type of difficulty")}
          </h2>
          <span className="sample-pill">
            {t(
              "প্রস্তাবিত — কর্মকর্তা চূড়ান্ত করবেন",
              "Suggested — officer decides",
            )}
          </span>
        </div>
        <div className="chip-radio-group" role="radiogroup" aria-label={t("সমস্যার ধরন", "Type of difficulty")}>
          {DIFFICULTIES.map((d) => {
            const active = difficulty === d.id;
            return (
              <button
                key={d.id}
                type="button"
                role="radio"
                aria-checked={active}
                className={`borrower-chip ${active ? "active" : ""}`}
                onClick={() => setDifficulty(d.id)}
              >
                {bn ? d.bn : d.en}
              </button>
            );
          })}
        </div>
      </section>

      {/* 4. Re-check safe line */}
      <section className="repayments-form-card" aria-labelledby="safeline-recheck-title">
        <h2 id="safeline-recheck-title">
          {t("৪. ঋণরেখা পুনরায় যাচাই", "4. Re-check safe line")}
        </h2>
        <div className="form-row-two">
          <div className="field">
            <label htmlFor="recheck-income">
              {t("বর্তমান মাসিক আয় (টাকা)", "Current monthly income (Tk)")}
            </label>
            <input
              id="recheck-income"
              type="number"
              min="0"
              value={incomeInput}
              onChange={(e) => {
                capacityTouchedRef.current = true;
                setIncomeInput(e.target.value);
              }}
            />
          </div>
          <div className="field">
            <label htmlFor="recheck-expenses">
              {t("জরুরি মাসিক খরচ (টাকা)", "Essential monthly expenses (Tk)")}
            </label>
            <input
              id="recheck-expenses"
              type="number"
              min="0"
              value={expensesInput}
              onChange={(e) => {
                capacityTouchedRef.current = true;
                setExpensesInput(e.target.value);
              }}
            />
          </div>
          <div className="field">
            <label htmlFor="recheck-other-lenders">
              {t("অন্যান্য ঋণের মাসিক কিস্তি (টাকা)", "Instalments to other lenders (Tk)")}
            </label>
            <input
              id="recheck-other-lenders"
              type="number"
              min="0"
              value={otherLendersInput}
              onChange={(e) => {
                capacityTouchedRef.current = true;
                setOtherLendersInput(e.target.value);
              }}
            />
          </div>
        </div>

        <div className="recalc-capacity-box" aria-live="polite">
          <div>
            <span className="fine">
              {t(
                "পুনরায় হিসাবকৃত কিস্তির সামর্থ্য (আয় − খরচ − ৳২,০০০ জরুরি তহবিল − অন্যান্য ঋণ)",
                "Recalculated available repayment capacity (income − expenses − Tk 2,000 buffer − other lenders)",
              )}
            </span>
            <strong>{money(recalculatedCapacity, language)}</strong>
          </div>
          <SafeLine
            compact
            existing={0}
            capacity={Math.max(1, recalculatedCapacity)}
            scenario={{
              within: Math.min(
                monthlyScheduled,
                recalculatedCapacity,
              ),
              over: Math.max(
                0,
                monthlyScheduled - recalculatedCapacity,
              ),
              total: monthlyScheduled,
            }}
          />
        </div>
        {recheckAnimKey > 0 && (() => {
          const bestWithin = options.find((o) => o.id !== "keep" && o.withinSafeLine);
          return (
            <AnalysisSequence
              key={recheckAnimKey}
              compact
              duration={1500}
              language={language}
              title={t("পুনঃহিসাব চলছে", "Re-checking safe line")}
              steps={[
                {
                  label: t("সামর্থ্য পুনরায় হিসাব হচ্ছে…", "Recalculating capacity…"),
                  finding: money(recalculatedCapacity, language),
                  severity: recalculatedCapacity > 0 ? "info" : "warn",
                },
                {
                  label: t("পুনর্গঠনের বিকল্প যাচাই হচ্ছে…", "Testing restructuring options…"),
                  finding: bestWithin
                    ? t(
                        `${bestWithin.bn} পরিবারকে নিরাপদ সীমার নিচে রাখে`,
                        `${bestWithin.en} keeps the household under the line`,
                      )
                    : t(
                        "নীতিমালা বা ব্যবস্থাপনা পর্যালোচনা প্রয়োজন",
                        "Policy or management review needed",
                      ),
                  severity: bestWithin ? "ok" : "warn",
                },
              ]}
              onDone={() => setRecheckAnimKey(0)}
            />
          );
        })()}
      </section>

      {/* 5. Restructuring options */}
      <section className="repayments-form-card" aria-labelledby="options-title">
        <h2 id="options-title">
          {t("৫. কিস্তি পুনর্গঠনের বিকল্প", "5. Restructuring options")}
        </h2>

        {difficulty === "no_capacity" ? (
          <div className="signal-item red" role="status">
            <Icon name="info" size={18} />
            <span>
              {t(
                "ব্যবস্থাপনা পর্যালোচনায় পাঠান",
                "Refer to management review",
              )}
            </span>
          </div>
        ) : (
          <>
            <div className="safer-options-grid">
              {difficulty === "temporary" && (
                <button
                  type="button"
                  aria-pressed={selectedOptionId === "watch"}
                  className={`safer-option-card option-select-card ${selectedOptionId === "watch" ? "selected" : ""}`}
                  onClick={() => setSelectedOptionId("watch")}
                >
                  <div className="live-preview-top">
                    <strong>
                      {t(
                        "পরবর্তী ২–৩টি কিস্তি পর্যবেক্ষণ করুন",
                        "Monitor for the next 2–3 instalments",
                      )}
                    </strong>
                    <span className="badge neutral">
                      {t("পর্যবেক্ষণ", "Watch period")}
                    </span>
                  </div>
                  <p className="safer-option-amount">
                    {money(activeLoan.scheduledInstalment, language)} /{" "}
                    {t("মাস", "month")}
                  </p>
                  <p className="fine">
                    {t(
                      "সময়মতো কিস্তি দিলে স্বয়ংক্রিয়ভাবে সমাধান হিসেবে বন্ধ হবে; না হলে উর্ধ্বতন পর্যালোচনায় যাবে।",
                      "Closes automatically as Resolved — timing issue if paid on time; otherwise escalates.",
                    )}
                  </p>
                </button>
              )}

              {options.map((opt) => {
                const selected = selectedOptionId === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={selected}
                    className={`safer-option-card option-select-card ${selected ? "selected" : ""}`}
                    onClick={() => setSelectedOptionId(opt.id)}
                  >
                    <div className="live-preview-top">
                      <strong>{bn ? opt.bn : opt.en}</strong>
                      <span
                        className={`badge ${opt.withinSafeLine ? "good" : "warn"}`}
                      >
                        {opt.withinSafeLine
                          ? t("সীমার ভেতরে", "Within safe line")
                          : t("সীমার বাইরে", "Beyond safe line")}
                      </span>
                    </div>

                    {opt.seasonal ? (
                      <p className="safer-option-amount">
                        {t("ভালো মাস", "Good months")}:{" "}
                        {money(opt.seasonal.good, language)} ·{" "}
                        {t("মন্দা মাস", "Lean months")}:{" "}
                        {money(opt.seasonal.lean, language)}
                      </p>
                    ) : (
                      <p className="safer-option-amount">
                        {money(opt.monthly, language)} / {t("মাস", "month")}
                      </p>
                    )}

                    <p className="fine">
                      {bn ? bnDigits(opt.months) : opt.months}{" "}
                      {t("মাস (শুধু মূল কিস্তি)", "months (principal only)")}
                    </p>
                    <p className="fine">
                      {t(
                        "মেয়াদ বাড়ালে মোট সেবা মাশুল বাড়তে পারে। আগে ঋণগ্রহীতাকে বিষয়টি বুঝিয়ে বলুন।",
                        "A longer term may increase total service charges. Explain this to the borrower first.",
                      )}
                    </p>
                  </button>
                );
              })}
            </div>

            <div className="policy-options-group">
              <p className="eyebrow">
                {t(
                  "প্রাতিষ্ঠানিক নীতিমালা সাপেক্ষ অতিরিক্ত বিকল্প",
                  "Additional options · Subject to institutional policy",
                )}
              </p>
              <div className="safer-options-grid">
                {POLICY_OPTIONS.map((pol) => {
                  const selected = selectedOptionId === pol.id;
                  return (
                    <button
                      key={pol.id}
                      type="button"
                      aria-pressed={selected}
                      className={`safer-option-card option-select-card ${selected ? "selected" : ""}`}
                      onClick={() => setSelectedOptionId(pol.id)}
                    >
                      <div className="live-preview-top">
                        <strong>{bn ? pol.bn : pol.en}</strong>
                        <span className="badge neutral">
                          {t("নীতিমালা সাপেক্ষ", "Subject to institutional policy")}
                        </span>
                      </div>
                      <p className="fine">{bn ? pol.noteBn : pol.noteEn}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          </>
        )}
      </section>

      {/* 6. Proposal & Approval */}
      <section className="repayments-form-card" aria-labelledby="proposal-title">
        <div className="history-head">
          <h2 id="proposal-title">
            {t("৬. প্রস্তাব ও অনুমোদন", "6. Proposal")}
          </h2>
          <span className="sample-pill">
            {t(
              `অনুমোদন প্রয়োজন: ${approvalMeta.bn}`,
              `Approval needed from: ${approvalMeta.en}`,
            )}
          </span>
        </div>

        <form className="repayments-form" onSubmit={handleSendProposal}>
          <label className="check">
            <input
              type="checkbox"
              checked={verbalConsent}
              onChange={(e) => setVerbalConsent(e.target.checked)}
            />
            {t(
              "ঋণগ্রহীতা সম্মত হয়েছেন (মৌখিক সম্মতি নথিভুক্ত)",
              "Borrower has agreed (verbal consent recorded)",
            )}
          </label>

          {proposalError && (
            <p className="field-error" role="alert">
              {proposalError}
            </p>
          )}

          <div className="repayments-form-actions">
            <button type="submit" className="button primary">
              {t("অনুমোদনের জন্য পাঠান", "Send for approval")}
            </button>

            {savedPlan?.status === "awaiting_approval" && (
              <>
                <span className="badge warn" role="status">
                  {t(
                    "ব্যবস্থাপকের অনুমোদনের জন্য পাঠানো হয়েছে",
                    "Sent for manager approval",
                  )}
                </span>
                <button
                  type="button"
                  className="button secondary"
                  onClick={() =>
                    onApprovePlan && onApprovePlan(borrower.id, savedPlan)
                  }
                >
                  {t("অনুমোদিত হিসেবে চিহ্নিত করুন (ডেমো)", "Mark approved (demo)")}
                </button>
              </>
            )}
            {savedPlan?.status === "approved" && (
              <span className="badge good" role="status">
                {t(
                  "শাখা ব্যবস্থাপক কর্তৃক অনুমোদিত · ২০২৬-১১-৩০",
                  "Approved by branch manager · 2026-11-30",
                )}
              </span>
            )}
          </div>
          {auditLog.filter((a) => a.change?.startsWith(borrower.id)).length > 0 && (
            <ul className="passbook-entries" aria-label={t("নিরীক্ষা লগ", "Audit log")}>
              {auditLog
                .filter((a) => a.change?.startsWith(borrower.id))
                .map((entry) => (
                  <li key={entry.id}>
                    <strong>{entry.who}</strong>
                    <span className="fine">{formatDate(entry.when, language)}</span>
                    <span>{entry.change}</span>
                  </li>
                ))}
            </ul>
          )}
        </form>

        {watchOutcome && (
          <div
            className={`signal-item ${watchOutcome === "resolved" ? "good" : watchOutcome === "escalate" ? "red" : "amber"}`}
            role="status"
          >
            <Icon
              name={watchOutcome === "resolved" ? "check" : "info"}
              size={18}
            />
            <span>
              {watchOutcome === "resolved"
                ? t(
                  "সমাধান হয়েছে — সাময়িক সময়ের সমস্যা",
                  "Resolved — timing issue",
                )
                : watchOutcome === "escalate"
                  ? t(
                    "উর্ধ্বতন পর্যালোচনা: দীর্ঘমেয়াদি সমস্যার আশঙ্কা",
                    "Escalate: possible long-term difficulty",
                  )
                  : t("পর্যবেক্ষণে আছে", "Watching")}
            </span>
          </div>
        )}

        {savedPlan && (
          <div
            className={`signal-item ${savedPlan.status === "approved" ? "good" : savedPlan.status === "sent_back" ? "red" : "amber"}`}
            role="status"
          >
            <Icon
              name={savedPlan.status === "approved" ? "check" : "info"}
              size={18}
            />
            <span>
              {savedPlan.status === "approved"
                ? t(
                  "অনুমোদিত · নতুন সময়সূচি সক্রিয়",
                  "Approved · new schedule active",
                )
                : savedPlan.status === "sent_back"
                  ? t(
                    `ফেরত পাঠানো হয়েছে: ${savedPlan.managerComment || ""}`,
                    `Sent back: ${savedPlan.managerComment || ""}`,
                  )
                  : t("অনুমোদনের অপেক্ষায়", "Awaiting approval")}
              {" · "}
              {bn ? savedPlan.optionBn : savedPlan.optionEn}
            </span>
          </div>
        )}

        {auditLog.length > 0 && (
          <div className="audit-log-box">
            <p className="fine">{t("নিরীক্ষা লগ", "Audit log")}</p>
            <ul className="passbook-entries">
              {auditLog.map((entry) => (
                <li key={entry.id}>
                  <strong>{entry.who}</strong>
                  <span>{entry.when}</span>
                  <span>{entry.what}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {/* 7. Reminders */}
      {savedPlan?.status === "approved" && (
        <section className="repayments-form-card" aria-labelledby="reminders-title">
          <h2 id="reminders-title">{t("৭. স্মরণিকা", "7. Reminders")}</h2>
          <div className="signal-item good" role="status">
            <Icon name="calendar" size={18} />
            <span>
              {t(
                `নির্ধারিত তারিখের ২ দিন আগে এসএমএস: 'আপনার পরবর্তী কিস্তি ${money(savedPlan.newMonthly || activeLoan.scheduledInstalment, "bn")}, তারিখ ${bnDigits(savedPlan.nextDueDate)}' (সিমুলেটেড)`,
                `SMS 2 days before due: 'আপনার পরবর্তী কিস্তি ${money(savedPlan.newMonthly || activeLoan.scheduledInstalment, "bn")}, তারিখ ${bnDigits(savedPlan.nextDueDate)}' (simulated)`,
              )}
            </span>
          </div>
        </section>
      )}
    </div>
  );
}
