import { useEffect, useState } from "react";
import "./Borrower.css";
import { Link, NavLink, Route, Routes } from "react-router-dom";
import {
  activeLoansByBorrower,
  initialRepaymentsByBorrower,
  initialTodaysDueList,
  journey,
  loans,
  scenarios,
  sosReasons,
  tk,
} from "../data.js";
import { getPerson, STAFF } from "../data/people.js";
import {
  computeRemainingBalance,
  computeTotalArrears,
  evaluateRepaymentSignals,
  normalizeRepaymentEntry,
} from "../lib/repaymentSignals.js";
import { classifyBorrowerAttention } from "../lib/collectionInsights.js";
import {
  EVIDENCE_SOURCES,
  INITIAL_INCOME_EVIDENCE,
  summarizeIncomeEvidence,
} from "../lib/incomeEvidence.js";
import { computeSamplePricing } from "../lib/assessmentRules.js";
import {
  clearAnalysisSeen,
  hasSeenAnalysis,
  INITIAL_NOTEBOOK_ROWS,
  markAnalysisSeen,
  pickSuggestedOption,
} from "../lib/aiInsights.js";
import {
  AnalysisSequence,
  Field,
  Icon,
  InsightBadge,
  InsightCard,
  Modal,
} from "../components.jsx";
import { RiverScene } from "../immersive.jsx";
function useWords(language) {
  return (bn, en) => (language === "bn" ? bn : en);
}
const bnDigits = (v) => String(v).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[d]);
const money = (n, language) =>
  language === "bn" ? "৳" + bnDigits(n.toLocaleString("en-IN")) : tk(n);
const CAPACITY = 2000,
  SCALE = 4000;
function BorrowerHome({
  language,
  followupPlan = null,
  repaymentsByBorrower = initialRepaymentsByBorrower,
  dueList = initialTodaysDueList,
  activeLoans = activeLoansByBorrower,
  previewBorrowerId = "RB-2041",
  onChangePreviewBorrower,
}) {
  const t = useWords(language);
  const [applyWarningOpen, setApplyWarningOpen] = useState(false);
  const [officerContacted, setOfficerContacted] = useState(false);

  const person = getPerson(previewBorrowerId);
  const loan = activeLoans[previewBorrowerId] ||
    activeLoansByBorrower[previewBorrowerId] || {
      scheduledInstalment: 2500,
      nextDueDate: "2026-11-29",
    };
  const history = repaymentsByBorrower[previewBorrowerId] || [];
  const dueRow = dueList.find((d) => d.id === previewBorrowerId);
  const arrears = computeTotalArrears(history);
  const signals = evaluateRepaymentSignals(history);
  const attention = classifyBorrowerAttention(history);
  const isStressed =
    arrears > 0 ||
    dueRow?.outcome === "couldnt_pay" ||
    dueRow?.outcome === "absent" ||
    signals.hasWarning ||
    attention.level === "high" ||
    Boolean(followupPlan);

  const hasApprovedPlan =
    followupPlan?.status === "approved" && followupPlan.newMonthly > 0;
  const shownInstalment = hasApprovedPlan
    ? followupPlan.newMonthly
    : loan.scheduledInstalment;
  const firstBn = person.nameBn.split(" ")[0];
  const firstEn = person.name.split(" ")[0];

  return (
    <>
      <section className="borrower-hero">
        <div className="borrower-hero-text">
          <p className="eyebrow">
            {t("আপনার পাশে, ঋণরেখা", "RinRekha, by your side")}
          </p>
          <h1>
            {t(
              "আজ আপনাকে কীভাবে সাহায্য করতে পারি?",
              "How can we help you today?",
            )}
          </h1>
          <p className="lede">
            {t(
              `স্বাগতম, ${firstBn}। আপনার পরিবারের প্রয়োজন আগে।`,
              `Welcome, ${firstEn}. Your household’s needs come first.`,
            )}
          </p>
        </div>
        <div className="borrower-scene">
          <RiverScene variant="borrower" />
          <span>
            {t("আপনার পরিবার, আপনার ঋণরেখা", "Your household, your Safe Line")}
          </span>
        </div>
      </section>
      <div className="b-layout">
        <div className="b-main">
          {isStressed ? (
            <>
              <div
                className="card borrower-stressed-hero"
                role="region"
                aria-label={t("কিস্তির অবস্থা", "Instalment status")}
              >
                <h2>
                  {t(
                    `আপনার ২৯ নভেম্বরের কিস্তি (${money(loan.scheduledInstalment, "bn")}) এখনো বাকি`,
                    `Your 29 November instalment (${money(loan.scheduledInstalment, "en")}) is still unpaid`,
                  )}
                </h2>
                <div className="repayments-form-actions">
                  <Link className="button primary" to="/borrower/sos">
                    {t(
                      "কিস্তি দিতে সমস্যা হচ্ছে",
                      "Having difficulty with instalments",
                    )}
                  </Link>
                  <button
                    type="button"
                    className="button secondary"
                    onClick={() => setOfficerContacted(true)}
                  >
                    {t("কর্মকর্তার সঙ্গে কথা বলুন", "Speak with your officer")}
                  </button>
                </div>
                {officerContacted && (
                  <p className="fine" role="status">
                    {t(
                      `আপনার বার্তা ${STAFF.officer.nameBn} (কাজীপুর শাখা)-কে পাঠানো হয়েছে (নমুনা)।`,
                      `Your request has been sent to ${STAFF.officer.name} (Kazipur branch) (sample).`,
                    )}
                  </p>
                )}
                {followupPlan && (
                  <div className="notice" role="status">
                    <Icon name="info" />
                    <div>
                      <p>
                        {t(
                          "আপনার জন্য নতুন কিস্তির প্রস্তাব আছে",
                          "You have a new instalment proposal",
                        )}
                      </p>
                      <Link className="text-link" to="/borrower/sos">
                        {t("প্রস্তাব দেখুন", "View proposal")} →
                      </Link>
                    </div>
                  </div>
                )}
              </div>

              <div className="borrower-secondary-apply">
                <button
                  type="button"
                  className="borrower-secondary-btn"
                  onClick={() => setApplyWarningOpen((v) => !v)}
                >
                  <Icon name="plus" size={20} />
                  <span>{t("নতুন ঋণের আবেদন করুন", "Apply for a new loan")}</span>
                </button>
                {applyWarningOpen && (
                  <div className="notice" role="note">
                    <Icon name="info" />
                    <div>
                      <p>
                        {t(
                          "এখন আপনার কিস্তির চাপ বেশি। নতুন ঋণ নেওয়ার আগে কর্মকর্তার সঙ্গে কথা বলুন।",
                          "Your repayment load is high right now. Please speak with your officer before taking a new loan.",
                        )}
                      </p>
                      <div className="repayments-form-actions">
                        <Link className="button secondary" to="/borrower/apply">
                          {t("তবুও দেখুন", "Continue anyway")}
                        </Link>
                        <button
                          type="button"
                          className="button primary"
                          onClick={() => setOfficerContacted(true)}
                        >
                          {t(
                            "কর্মকর্তার সঙ্গে কথা বলুন",
                            "Speak with your officer",
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </>
          ) : (
            <Link className="borrower-primary" to="/borrower/apply">
              <span className="borrower-action-icon">
                <Icon name="plus" size={30} />
              </span>
              <div>
                <h2>{t("নতুন ঋণের আবেদন করুন", "Apply for a new loan")}</h2>
                <p>
                  {t(
                    "কয়েকটি সহজ ধাপে নমুনা আবেদন দেখুন",
                    "Explore a sample application in a few simple steps",
                  )}
                </p>
              </div>
            </Link>
          )}
          <div className="borrower-links">
            {[
              [
                "journey",
                "files",
                "আমার আবেদনের অবস্থা",
                "My application status",
              ],
              ["evidence", "upload", "আয়ের প্রমাণ দিন", "Share income evidence"],
              [
                "loans",
                "calendar",
                "আমার ঋণ ও কিস্তির সময়সূচি",
                "My loans & repayment schedule",
              ],
              ["safe-line", "line", "আমার ঋণরেখা", "My Safe Line"],
            ].map(([url, icon, bn, en]) => (
              <Link key={url} to={`/borrower/${url}`}>
                <Icon name={icon} />
                <span>{t(bn, en)}</span>
                <span aria-hidden="true">＋</span>
              </Link>
            ))}
          </div>
        </div>
        <aside className="b-side">
          <div className="next-payment">
            <Icon name="calendar" />
            <div>
              <span>
                {hasApprovedPlan
                  ? t("অনুমোদিত নতুন কিস্তি", "Approved new instalment")
                  : t("পরবর্তী নমুনা কিস্তি", "Next sample instalment")}
                {!hasApprovedPlan && isStressed && (
                  <>
                    {" "}
                    <span className="chip bad">{t("বাকি", "Overdue")}</span>
                  </>
                )}
              </span>
              <strong>{money(shownInstalment, language)}</strong>
              <p>
                {hasApprovedPlan
                  ? t(
                      `আগের ${money(followupPlan.oldMonthly, "bn")} থেকে কমানো হয়েছে · কাজীপুর শাখা · শাপলা কেন্দ্র`,
                      `Reduced from ${money(followupPlan.oldMonthly, "en")} · Kazipur branch · Shapla Centre`,
                    )
                  : t(
                      `২৯ নভেম্বর ২০২৬ · ${loan.frequency === "Weekly" ? "সাপ্তাহিক" : "মাসিক"} · কাজীপুর শাখা · শাপলা কেন্দ্র`,
                      `29 November 2026 · ${loan.frequency === "Weekly" ? "Weekly" : "Monthly"} · Kazipur branch · Shapla Centre`,
                    )}
              </p>
            </div>
            <Link to={hasApprovedPlan ? "/borrower/sos" : "/borrower/loans"}>
              {hasApprovedPlan
                ? t("নতুন পরিকল্পনা দেখুন", "View new plan")
                : t("সময়সূচি দেখুন", "View schedule")}
            </Link>
          </div>
          <div className="borrower-capacity">
            <h2>
              {t(
                "নতুন ঋণের জন্য মাসে আনুমানিক ৳২,০০০ কিস্তি দিতে পারবেন",
                "You can pay an estimated Tk 2,000 per month for a new loan",
              )}
            </h2>
            <p>
              {t(
                "(চলতি কিস্তি ৳৯,০০০ দেওয়ার পরে)",
                "(after Tk 9,000 in existing instalments)",
              )}
            </p>
            <small>
              {t(
                "নমুনা হিসাব। ঋণ অনুমোদনের নিশ্চয়তা নয়।",
                "Illustrative only. No guarantee of approval.",
              )}
            </small>
          </div>
          <Link className="sos-link" to="/borrower/sos">
            <Icon name="heart" />
            <div>
              <b>
                {t(
                  "কিস্তি দিতে সমস্যা হচ্ছে?",
                  "Having difficulty with instalments?",
                )}
              </b>
              <p>
                {t(
                  "আগেই জানান। সহায়তার সম্ভাবনা নিয়ে কথা বলুন।",
                  "Speak early. Explore possible assistance.",
                )}
              </p>
            </div>
          </Link>
        </aside>
      </div>
      <details className="demo-controls-details">
        <summary>
          {t("ডেমো নিয়ন্ত্রণ · শুধু ডেমোর জন্য", "Demo controls · For demo only")}
        </summary>
        <label className="field">
          {t("ঋণগ্রহীতার অবস্থা দেখুন", "Preview borrower state")}
          <select
            value={previewBorrowerId}
            onChange={(e) =>
              onChangePreviewBorrower && onChangePreviewBorrower(e.target.value)
            }
          >
            <option value="RB-2041">
              {t(
                `${getPerson("RB-2041").nameBn} · কিস্তি বাকি / চাপের অবস্থা`,
                `${getPerson("RB-2041").name} · Overdue / attention needed`,
              )}
            </option>
            <option value="RB-2063">
              {t(
                `${getPerson("RB-2063").nameBn} · নিয়মিত পরিশোধ`,
                `${getPerson("RB-2063").name} · On track`,
              )}
            </option>
          </select>
        </label>
      </details>
    </>
  );
}
const questions = [
  [
    "amount",
    "আপনি কত টাকা ঋণ নিতে চান?",
    "How much would you like to borrow?",
    "40000",
  ],
  [
    "purpose",
    "কী কাজে ঋণটি ব্যবহার করবেন?",
    "What will you use the loan for?",
    "দোকানের মালামাল / Shop inventory",
  ],
  [
    "income",
    "আপনার পরিবারের মাসিক আয় কত?",
    "What is your household’s monthly net income?",
    "25000",
  ],
  [
    "expenses",
    "সংসারের জরুরি খরচ কত?",
    "What are your essential monthly expenses?",
    "12000",
  ],
  [
    "debt",
    "অন্য ঋণের মাসিক কিস্তি কত?",
    "How much do you repay on existing loans each month?",
    "9000",
  ],
  [
    "months",
    "কত মাসে ঋণ শোধ করতে চান?",
    "Over how many months would you prefer to repay?",
    "12",
  ],
];
function BorrowerApply({ language }) {
  const t = useWords(language),
    [step, setStep] = useState(0),
    [values, setValues] = useState(() =>
      Object.fromEntries(questions.map(([key, , , value]) => [key, value])),
    ),
    [consent, setConsent] = useState(false),
    [submitted, setSubmitted] = useState(false),
    [assist, setAssist] = useState(false);
  if (submitted)
    return (
      <div className="confirmation" role="status">
        <span className="confirm-badge" aria-hidden="true">
          <Icon name="check" size={44} />
        </span>
        <h1>{t("নমুনা আবেদন সম্পন্ন", "Sample application complete")}</h1>
        <p>
          {t(
            "নমুনা নম্বর: RB-DEMO-01। কোনো তথ্য পাঠানো বা সংরক্ষণ করা হয়নি।",
            "Sample reference: RB-DEMO-01. No data has been sent or saved.",
          )}
        </p>
        <Link className="button primary" to="/borrower/journey">
          {t("নমুনা অগ্রগতি দেখুন", "Explore sample journey")}
        </Link>
      </div>
    );
  const q = questions[step];
  const shown = (key) =>
    key === "purpose" || !/^\d+$/.test(values[key])
      ? values[key]
      : key === "months"
        ? t(`${bnDigits(values[key])} মাস`, `${values[key]} months`)
        : money(Number(values[key]), language);
  return (
    <>
      <div className="b-head">
        <p className="eyebrow">
          {t("নতুন ঋণের নমুনা আবেদন", "Sample loan application")}
        </p>
        <div className="borrower-progress">
          <span>
            {t(`ধাপ ${bnDigits(step + 1)} / ৭`, `Step ${step + 1} of 7`)}
          </span>
          <progress
            max="7"
            value={step + 1}
            aria-label={t("আবেদনের অগ্রগতি", "Application progress")}
          />
        </div>
      </div>
      <div className="b-layout">
        <div className="b-main">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              step < 6 ? setStep(step + 1) : setSubmitted(true);
            }}
          >
            {step < 6 ? (
              <div className="question-card" key={step}>
                <span className="question-number" aria-hidden="true">
                  {language === "bn" ? bnDigits(step + 1) : step + 1}
                </span>
                <h1>{t(q[1], q[2])}</h1>
                <p className="muted">
                  {t(
                    "শুধু কাল্পনিক তথ্য ব্যবহার করুন। এই তথ্য সংরক্ষণ করা হবে না।",
                    "Use fictional information only. These entries will not be stored.",
                  )}
                </p>
                <Field
                  label={t("নমুনা উত্তর", "Sample answer")}
                  value={values[q[0]]}
                  required
                  inputMode={q[0] === "purpose" ? undefined : "numeric"}
                  onChange={(e) =>
                    setValues({ ...values, [q[0]]: e.target.value })
                  }
                />
                {q[0] !== "purpose" && /^\d+$/.test(values[q[0]]) && (
                  <p className="answer-preview">
                    {q[0] === "months"
                      ? t(
                          `${bnDigits(values.months)} মাস`,
                          `${values.months} months`,
                        )
                      : money(Number(values[q[0]]), language)}
                  </p>
                )}
              </div>
            ) : (
              <>
                <h1>{t("সব তথ্য দেখে নিন", "Review your information")}</h1>
                <dl className="summary-list">
                  {questions.map(([key, bn, en]) => (
                    <div key={key}>
                      <dt>{t(bn, en)}</dt>
                      <dd>{values[key]}</dd>
                    </div>
                  ))}
                </dl>
                <label className="check">
                  <input
                    type="checkbox"
                    required
                    checked={consent}
                    onChange={(e) => setConsent(e.target.checked)}
                  />
                  {t(
                    "আমি বুঝেছি এটি নমুনা আবেদন। কোনো বাস্তব তথ্য জমা হচ্ছে না।",
                    "I understand this is a sample application. No real information is submitted.",
                  )}
                </label>
              </>
            )}
            <div className="form-actions">
              <button
                type="button"
                className="button secondary"
                disabled={step === 0}
                onClick={() => setStep(step - 1)}
              >
                {t("পিছনে", "Back")}
              </button>
              <button className="button primary">
                {step === 6
                  ? t("নমুনা আবেদন সম্পন্ন করুন", "Complete sample application")
                  : t("পরবর্তী", "Continue")}
              </button>
            </div>
          </form>
        </div>
        <aside className="b-side">
          <div className="answers-card" aria-hidden="true">
            <p className="eyebrow">{t("আপনার উত্তর", "Your answers so far")}</p>
            <ol>
              {questions.map(([key, bn, en], i) => (
                <li
                  key={key}
                  className={i < step ? "done" : i === step ? "current" : ""}
                >
                  <span>{t(bn, en)}</span>
                  <b>{i < step ? shown(key) : "—"}</b>
                </li>
              ))}
            </ol>
          </div>
          <button className="assistance-button" onClick={() => setAssist(true)}>
            <Icon name="heart" />
            {t(
              "ঋণ কর্মকর্তার সাহায্যে আবেদন করতে চাই",
              "I would like officer-assisted help",
            )}
          </button>
        </aside>
      </div>
      {assist && (
        <Modal
          title={t("কর্মকর্তার সহায়তা", "Officer-assisted application")}
          close={() => setAssist(false)}
        >
          <p>
            {t(
              "বাস্তব সেবায় শাখার কর্মকর্তা আবেদন পূরণে সাহায্য করতে পারবেন। এটি শুধু নমুনা; কোনো যোগাযোগ করা হয়নি।",
              "In a real service, a branch officer could help complete your application. This is a demonstration; no contact has been made.",
            )}
          </p>
          <button className="button primary" onClick={() => setAssist(false)}>
            {t("বুঝেছি", "Understood")}
          </button>
        </Modal>
      )}
    </>
  );
}
function MySafeLine({ language }) {
  const t = useWords(language),
    [selected, setSelected] = useState(0),
    [showWhy, setShowWhy] = useState(false);
  const safeLineKey = "borrower:safe-line";
  const [showSafeLineAnalysis, setShowSafeLineAnalysis] = useState(
    () => !hasSeenAnalysis(safeLineKey),
  );
  useEffect(() => {
    const onReplay = () => setShowSafeLineAnalysis(true);
    window.addEventListener("rinrekha:replay-analysis", onReplay);
    return () => window.removeEventListener("rinrekha:replay-analysis", onReplay);
  }, []);
  const safeLineOptions = [
    {
      id: "original",
      titleBn: "আপনার আবেদন",
      titleEn: "Your request",
      amount: 40000,
      months: 12,
      monthly: 3333,
      over: 1333,
      remaining: -1333,
    },
    {
      id: "smaller",
      titleBn: "কম ঋণ",
      titleEn: "Smaller loan",
      amount: 20000,
      months: 12,
      monthly: 1667,
      over: 0,
      remaining: 333,
    },
    {
      id: "longer",
      titleBn: "বেশি সময়",
      titleEn: "Longer term",
      amount: 40000,
      months: 24,
      monthly: 1667,
      over: 0,
      remaining: 333,
    },
    {
      id: "middle",
      titleBn: "মাঝামাঝি",
      titleEn: "Middle option",
      amount: 30000,
      months: 18,
      monthly: 1667,
      over: 0,
      remaining: 333,
    },
  ];
  const pricedSafeLineOptions = safeLineOptions.map((o) => ({
    ...o,
    totalToRepay: computeSamplePricing(o.amount, o.months).totalToRepay,
  }));
  const suggestion = pickSuggestedOption(pricedSafeLineOptions, CAPACITY);
  const s = safeLineOptions[selected];
  return (
    <>
      {showSafeLineAnalysis && (
        <AnalysisSequence
          duration={2000}
          language={language}
          title={t("আপনার ঋণরেখা", "Your Safe Line")}
          steps={[
            {
              label: t("আপনার আয় ও খরচ মেলানো হচ্ছে…", "Matching your income and expenses…"),
              finding: t("আয় ৳২৫,০০০ · খরচ ৳১২,০০০", "Income Tk 25,000 · Essentials Tk 12,000"),
              severity: "info",
            },
            {
              label: t("সব ঋণ যোগ করা হচ্ছে…", "Adding up all existing loans…"),
              finding: t("চলতি কিস্তি ৳৯,০০০ · জরুরি অর্থ ৳২,০০০", "Existing Tk 9,000 · Buffer Tk 2,000"),
              severity: "info",
            },
            {
              label: t("আপনার ঋণরেখা হিসাব হচ্ছে…", "Calculating your safe line…"),
              finding: t("আপনার ঋণরেখা: মাসে ৳২,০০০", "Your safe line: Tk 2,000/month"),
              severity: "ok",
            },
          ]}
          onDone={() => {
            markAnalysisSeen(safeLineKey);
            setShowSafeLineAnalysis(false);
          }}
        />
      )}
      <p className="eyebrow">
        {t("আপনার পরিবারের জন্য একটু স্বস্তি", "Room for your household")}
      </p>
      <h1>{t("আমার ঋণরেখা", "My Safe Line")}</h1>
      <button
        type="button"
        className="analysis-rerun-btn"
        onClick={() => {
          clearAnalysisSeen(safeLineKey);
          setShowSafeLineAnalysis(true);
        }}
      >
        ↻ {t("আবার বিশ্লেষণ দেখুন", "Re-run analysis")}
      </button>
      <div className="b-layout side-first">
        <aside className="b-side">
          <div className="borrower-safe-hero">
            <Icon size={38} />
            <h2>
              {t(
                "নতুন ঋণের জন্য মাসে আনুমানিক ৳২,০০০ কিস্তি দিতে পারবেন",
                "You can pay an estimated Tk 2,000 per month for a new loan",
              )}
            </h2>
            <p>
              {t(
                "(চলতি কিস্তি ৳৯,০০০ দেওয়ার পরে)",
                "(after Tk 9,000 in existing instalments)",
              )}
            </p>
            <p className="fine">
              {t(
                "আয় ৳২৫,০০০ থেকে সংসারের খরচ ৳১২,০০০, চলতি কিস্তি ৳৯,০০০ ও জরুরি অর্থ ৳২,০০০ রাখার পরে।",
                "After Tk 12,000 essentials, Tk 9,000 existing instalments and Tk 2,000 buffer from Tk 25,000 income.",
              )}
            </p>
          </div>
        </aside>
        <div className="b-main">
          <div
            className="scenario-picker"
            role="group"
            aria-label={t("নমুনা ঋণ বেছে নিন", "Choose a sample loan")}
          >
            <p className="picker-label">
              {t("নমুনা ঋণ বেছে নিন", "Choose a sample loan")}
            </p>
            {safeLineOptions.map((x, i) => (
              <button
                type="button"
                key={x.id}
                aria-pressed={selected === i}
                className={selected === i ? "selected" : ""}
                onClick={() => setSelected(i)}
              >
                <b>{t(x.titleBn, x.titleEn)}</b>
                <span>
                  {money(x.amount, language)} ·{" "}
                  {t(`${bnDigits(x.months)} মাস`, `${x.months} months`)}
                </span>
                <span className="option-monthly">
                  ≈ {money(x.monthly, language)}
                  {t("/মাস", "/month")}{" "}
                  <span className={`chip ${x.over ? "bad" : "good"}`}>
                    {x.over
                      ? t("সামর্থ্যের বাইরে", "Beyond capacity")
                      : t("সামর্থ্যের মধ্যে", "Within capacity")}
                  </span>
                </span>
                {suggestion?.suggestedId === x.id && (
                  <InsightBadge>
                    {t("ঋণরেখার পরামর্শ", "RinRekha suggests")}
                  </InsightBadge>
                )}
              </button>
            ))}
          </div>
          <p className="fine">
            {t(
              "১২ মাসে সর্বোচ্চ নিরাপদ ঋণ ≈ ৳২৪,০০০ (সেবা মাশুল বাদে)",
              "Maximum safe loan over 12 months ≈ Tk 24,000 (before service charges)",
            )}
          </p>
          <div className={`capacity-gauge ${s.over ? "over" : "within"}`}>
            <div className="gauge-head">
              <p className="large-number">
                ≈ {money(s.monthly, language)}{" "}
                <small>{t("মাসিক মূল কিস্তি", "monthly principal")}</small>
              </p>
              <span className="gauge-chip">
                {s.over
                  ? t(
                      `সামর্থ্যের চেয়ে ${money(s.monthly - CAPACITY, language)} বেশি`,
                      `${tk(s.monthly - CAPACITY)} above capacity`,
                    )
                  : t(
                      `সামর্থ্যের মধ্যে · ${money(s.remaining, language)} বাকি`,
                      `Within capacity · ${tk(s.remaining)} left`,
                    )}
              </span>
            </div>
            {(() => {
              const pricing = computeSamplePricing(s.amount, s.months);
              return (
                <div className="sample-pricing-box">
                  <p className="eyebrow">
                    {t(
                      "উদাহরণের জন্য নমুনা মূল্য",
                      "Sample pricing for illustration",
                    )}
                  </p>
                  <p className="fine">
                    {t(
                      `সেবা মাশুল (নমুনা সমহার ${bnDigits(pricing.ratePct)}%): ${money(pricing.serviceCharge, "bn")} · মোট পরিশোধযোগ্য: ${money(pricing.totalToRepay, "bn")} · সেবা মাশুলসহ মাসিক কিস্তি: ${money(pricing.monthlyInclCharge, "bn")}`,
                      `Service charge (sample flat rate ${pricing.ratePct}%): ${money(pricing.serviceCharge, "en")} · Total to repay: ${money(pricing.totalToRepay, "en")} · Instalment incl. service charge: ${money(pricing.monthlyInclCharge, "en")}`,
                    )}
                  </p>
                </div>
              );
            })()}
            <div
              className="borrower-capacity-line"
              role="img"
              aria-label={t(
                `নতুন কিস্তি ${money(s.monthly, language)}, অতিরিক্ত সামর্থ্য ৳২,০০০`,
                `New instalment ${tk(s.monthly)} compared with additional capacity Tk 2,000`,
              )}
            >
              <div
                className="cap-within"
                style={{
                  width: `${(Math.min(s.monthly, CAPACITY) / SCALE) * 100}%`,
                }}
              />
              <div
                className="cap-over"
                style={{
                  left: `${(CAPACITY / SCALE) * 100}%`,
                  width: `${(Math.max(0, s.monthly - CAPACITY) / SCALE) * 100}%`,
                }}
              />
              <span style={{ left: "50%" }}>
                <b>{t("সামর্থ্য ৳২,০০০", "Capacity Tk 2,000")}</b>
              </span>
            </div>
            <div className="gauge-axis" aria-hidden="true">
              <span>{money(0, language)}</span>
              <span>{money(SCALE, language)}</span>
            </div>
          </div>
          <p className="notice">
            {s.over
              ? t(
                  "এই ঋণের কিস্তি আপনার পরিবারের মাসিক খরচের ওপর অতিরিক্ত চাপ তৈরি করতে পারে।",
                  "This instalment may put extra pressure on household expenses.",
                )
              : t(
                  "এই নমুনায় মাসে প্রায় ৳৩৩৩ অবশিষ্ট থাকে। ঋণ কর্মকর্তার সঙ্গে সব খরচ যাচাই করুন।",
                  "This sample leaves about Tk 333 per month. Review all costs with your officer.",
                )}
          </p>
          <button
            type="button"
            className="why-insight-toggle"
            aria-expanded={showWhy}
            onClick={() => setShowWhy((v) => !v)}
          >
            {t("কেন এই পরামর্শ?", "Why this suggestion?")}
          </button>
          {showWhy && (
            <InsightCard
              className="why-insight-card"
              eyebrow={t("ঋণরেখার পরামর্শ", "RinRekha insight")}
              title={t("কেন এই পরামর্শ?", "Why this suggestion?")}
              footer={t(
                "পরামর্শ · চূড়ান্ত সিদ্ধান্ত আপনার ও কর্মকর্তার",
                "Suggestion · you and your officer decide",
              )}
            >
              <p>
                {t(
                  "১. এই বিকল্পের কিস্তি আপনার নিরাপদ সীমার (৳২,০০০) ভেতরে থাকে।",
                  "1. This option keeps the monthly instalment inside your safe limit (Tk 2,000).",
                )}
              </p>
              <p>
                {t(
                  "২. সামর্থ্যের মধ্যে থাকা বিকল্পগুলোর মধ্যে এতে মোট পরিশোধ সবচেয়ে কম।",
                  "2. Among options within capacity, it has the lowest total repayment.",
                )}
              </p>
              <p>
                {t(
                  "৩. জরুরি খরচ ও আগের কিস্তি দেওয়ার পরও হাতে কিছু টাকা বাকি থাকে।",
                  "3. It leaves a small cushion after household essentials and existing loans.",
                )}
              </p>
            </InsightCard>
          )}
          <p className="fine">
            {t(
              "সেবা মাশুল বাদে নমুনা হিসাব। বেশি সময়ে মোট খরচ বাড়তে পারে। ঋণ অনুমোদনের নিশ্চয়তা নয়।",
              "Illustration before service charges. A longer period may increase total costs. Approval is not guaranteed.",
            )}
          </p>
          <Link className="button primary" to="/borrower/offers">
            {t("বিকল্প শর্ত দেখুন", "Explore alternative terms")}
          </Link>
        </div>
      </div>
    </>
  );
}
function ApplicationTimeline({ language, evidence = INITIAL_INCOME_EVIDENCE }) {
  const t = useWords(language),
    [state, setState] = useState(2);
  const evidenceSummary = summarizeIncomeEvidence(evidence);
  const nextStepSentence = [
    [
      "একজন ঋণ কর্মকর্তা শীঘ্রই আপনার তথ্য যাচাই শুরু করবেন।",
      "A loan officer will begin verifying your details shortly.",
    ],
    [
      "তথ্য যাচাই শেষ হলে কর্মকর্তা আপনার আবেদনটি পর্যালোচনা করবেন।",
      "Once verification finishes, the officer will review your application.",
    ],
    [
      "ঋণ কর্মকর্তা আপনার পরিবারের নিরাপদ সীমা যাচাই করে পরবর্তী করণীয় জানাবেন।",
      "The officer is checking your household Safe Line and will share next steps.",
    ],
    [
      "আপনার জন্য প্রস্তাবিত বিকল্প শর্তগুলো দেখে আপনার মতামত জানান।",
      "Review the proposed alternative terms and choose what fits your household.",
    ],
    [
      "চূড়ান্ত সিদ্ধান্ত শাখা ব্যবস্থাপকের অনুমোদনের পর জানানো হয়েছে।",
      "The final decision has been communicated after branch review.",
    ],
  ][state] || [
    "ঋণ কর্মকর্তা আপনার আবেদনটি পর্যালোচনা করছেন।",
    "The officer is reviewing your application.",
  ];
  return (
    <>
      <p className="eyebrow">
        RB-2041 · {t("নমুনা আবেদন", "Sample application")}
      </p>
      <h1>{t("আপনার আবেদনের পথচলা", "Your application journey")}</h1>
      <div className="notice" role="status">
        <Icon name="info" />
        <div>
          <p>
            {evidenceSummary.hasEvidence
              ? t(
                  "অবস্থা: পর্যালোচনার অপেক্ষায় — আপনার দেওয়া আয়ের প্রমাণ নমুনায় যুক্ত হয়েছে।",
                  "Status: Awaiting review — your shared income evidence has been added.",
                )
              : t(
                  "অবস্থা: তথ্য প্রয়োজন (Information needed) — আনুষ্ঠানিক কাগজপত্র না থাকলে আপনি ঐচ্ছিকভাবে আয়ের প্রমাণ দিতে পারেন।",
                  "Status: Information needed — if you lack formal records, you can optionally share income evidence.",
                )}
          </p>
          <Link className="text-link" to="/borrower/evidence">
            {t("আয়ের প্রমাণ দিন", "Share income evidence")} →
          </Link>
        </div>
      </div>
      <div className="b-layout">
        <div className="b-main">
          <div className="journey-meter" aria-hidden="true">
            <i style={{ width: `${(state / (journey.length - 1)) * 100}%` }} />
          </div>
          <ol className="journey">
            {journey.map(([bn, en], i) => (
              <li
                className={i <= state ? "active" : ""}
                key={en}
                aria-current={i === state ? "step" : undefined}
              >
                <span>
                  {i < state ? <Icon name="check" size={18} /> : i + 1}
                </span>
                <div>
                  <b>{t(bn, en)}</b>
                  {i === state && <p>{t("বর্তমান ধাপ", "Current step")}</p>}
                  {i === 3 && state === 3 && (
                    <Link className="text-link" to="/borrower/offers">
                      {t("বিকল্প শর্তগুলো দেখুন", "See the options")} →
                    </Link>
                  )}
                </div>
              </li>
            ))}
          </ol>
        </div>
        <aside className="b-side">
          <details open>
            <summary>{t("আপনার আবেদন", "Your application")}</summary>
            <dl className="summary-list">
              <div>
                <dt>{t("চাওয়া ঋণ", "Requested")}</dt>
                <dd>
                  {money(40000, language)} · {t("১২ মাস", "12 months")}
                </dd>
              </div>
              <div>
                <dt>{t("ঋণ কর্মকর্তা", "Officer")}</dt>
                <dd>{t(STAFF.officer.nameBn, STAFF.officer.name)}</dd>
              </div>
              <div>
                <dt>{t("শাখা", "Branch")}</dt>
                <dd>{t("কাজীপুর শাখা", "Kazipur branch")}</dd>
              </div>
              <div>
                <dt>{t("অনুমোদিত শর্ত", "Approved terms")}</dt>
                <dd>{t("এখনো সিদ্ধান্ত হয়নি", "Not decided yet")}</dd>
              </div>
              <div>
                <dt>{t("পরবর্তী ধাপে যা হবে", "What happens next")}</dt>
                <dd>{t(nextStepSentence[0], nextStepSentence[1])}</dd>
              </div>
            </dl>
          </details>
        </aside>
      </div>
      <details className="demo-controls-details">
        <summary>
          {t("ডেমো নিয়ন্ত্রণ · শুধু ডেমোর জন্য", "Demo controls · For demo only")}
        </summary>
        <label className="field">
          {t("নমুনা অবস্থা দেখুন", "Explore a predefined state")}
          <select
            value={state}
            onChange={(e) => setState(Number(e.target.value))}
          >
            {journey.map(([bn, en], i) => (
              <option value={i} key={en}>
                {t(bn, en)}
              </option>
            ))}
          </select>
        </label>
      </details>
    </>
  );
}
function AlternativeOffers({ language }) {
  const t = useWords(language),
    [action, setAction] = useState(null),
    [showWhy, setShowWhy] = useState(false);
  const rawOffers = [
    {
      id: "orig",
      titleBn: "আপনার আবেদন",
      titleEn: "Your request",
      amount: 40000,
      months: 12,
      monthly: 3333,
      over: true,
      benefitBn: "পুরো টাকা একসাথে পাবেন",
      benefitEn: "Receive the full amount",
      tradeoffBn: "মাসিক কিস্তি সামর্থ্যের চেয়ে বেশি",
      tradeoffEn: "Monthly instalment exceeds capacity",
    },
    {
      id: "small",
      titleBn: "কম ঋণ",
      titleEn: "Smaller loan",
      amount: 20000,
      months: 12,
      monthly: 1667,
      over: false,
      benefitBn: "কিস্তি সামর্থ্যের মধ্যে থাকে",
      benefitEn: "Instalment stays within capacity",
      tradeoffBn: "কাজের জন্য টাকা কম পাবেন",
      tradeoffEn: "Less money available for your plans",
    },
    {
      id: "long",
      titleBn: "বেশি সময়",
      titleEn: "Longer term",
      amount: 40000,
      months: 24,
      monthly: 1667,
      over: false,
      benefitBn: "পুরো টাকা পাবেন",
      benefitEn: "Receive the full amount",
      tradeoffBn: "পুরো টাকা পাবেন, তবে মোট খরচ বেশি হতে পারে",
      tradeoffEn: "Full amount, though total cost may be higher",
    },
    {
      id: "mid",
      titleBn: "মাঝামাঝি",
      titleEn: "Middle option",
      amount: 30000,
      months: 18,
      monthly: 1667,
      over: false,
      benefitBn: "কিস্তি সামর্থ্যের মধ্যে ও মাঝারি ঋণ",
      benefitEn: "Within capacity with a moderate amount",
      tradeoffBn: "১৮ মাস ধরে পরিশোধ করতে হবে",
      tradeoffEn: "Repayment spread over 18 months",
    },
  ];
  const offerOptions = rawOffers.map((o) => ({
    ...o,
    totalToRepay: computeSamplePricing(o.amount, o.months).totalToRepay,
  }));
  const suggestion = pickSuggestedOption(offerOptions, CAPACITY);
  return (
    <>
      <p className="eyebrow">
        {t("শুধু আলোচনার জন্য নমুনা", "Illustrative terms for discussion")}
      </p>
      <h1>{t("আপনার জন্য একটি বিকল্প", "Another option to consider")}</h1>
      <div className="b-layout">
        <div className="b-main">
          <div className="offer-comparison four-offers">
            {offerOptions.map((s) => (
              <div
                key={s.id}
                className={s.over ? "offer-over" : "offer-within"}
              >
                {suggestion?.suggestedId === s.id && (
                  <div className="offer-suggestion-wrap">
                    <InsightBadge>
                      {t("ঋণরেখার পরামর্শ", "RinRekha suggests")}
                    </InsightBadge>
                    <p className="fine">
                      {t(suggestion.reasonBn, suggestion.reasonEn)}
                    </p>
                  </div>
                )}
                <p>{t(s.titleBn, s.titleEn)}</p>
                <strong>{money(s.amount, language)}</strong>
                <p>
                  {language === "bn" ? bnDigits(s.months) : s.months}{" "}
                  {t("মাস", "months")}
                </p>
                <b>
                  ≈ {money(s.monthly, language)} / {t("মাস", "month")}
                </b>
                <small>{t("শুধু মূল কিস্তি", "Principal only")}</small>
                {(() => {
                  const pricing = computeSamplePricing(s.amount, s.months);
                  return (
                    <p className="fine">
                      {t(
                        `নমুনা মূল্য: সেবা মাশুল ${money(pricing.serviceCharge, "bn")} (${bnDigits(pricing.ratePct)}%) · মোট পরিশোধ ${money(pricing.totalToRepay, "bn")} · মাশুলসহ কিস্তি ${money(pricing.monthlyInclCharge, "bn")}`,
                        `Sample pricing: service charge ${money(pricing.serviceCharge, "en")} (${pricing.ratePct}%) · total to repay ${money(pricing.totalToRepay, "en")} · incl. charge ${money(pricing.monthlyInclCharge, "en")}/mo`,
                      )}
                    </p>
                  );
                })()}
                <div className="offer-meter" aria-hidden="true">
                  <i
                    className={s.over ? "over" : ""}
                    style={{
                      width: `${Math.min(100, (s.monthly / SCALE) * 100)}%`,
                    }}
                  />
                  <em />
                </div>
                <span className={`offer-chip ${s.over ? "over" : "within"}`}>
                  {s.over
                    ? t("আনুমানিক সামর্থ্যের বাইরে", "Beyond estimated capacity")
                    : t("আনুমানিক সামর্থ্যের মধ্যে", "Within estimated capacity")}
                </span>
                <p className="fine">
                  + {t(s.benefitBn, s.benefitEn)}
                  <br />− {t(s.tradeoffBn, s.tradeoffEn)}
                </p>
              </div>
            ))}
          </div>
          <p className="fine">
            {t(
              "আরও উপায় নিয়ে কর্মকর্তার সঙ্গে কথা বলুন: কিস্তি পেছানো, মৌসুমি কিস্তি, আগের ঋণ গোছানো",
              "Speak with your officer about more options: payment pause, seasonal schedule, consolidating existing loans",
            )}
          </p>
          <p className="notice">
            {t(
              "সেবা মাশুল ও মোট পরিশোধের খরচ এখানে দেওয়া নেই। কোনো সিদ্ধান্তের আগে কর্মকর্তার কাছে জেনে নিন। এটি আসল ঋণের প্রস্তাব নয়।",
              "Service charges and total repayment cost are unavailable. Ask an officer before deciding. No actual loan offer has been issued.",
            )}
          </p>
          <button
            type="button"
            className="why-insight-toggle"
            aria-expanded={showWhy}
            onClick={() => setShowWhy((v) => !v)}
          >
            {t("কেন এই পরামর্শ?", "Why this suggestion?")}
          </button>
          {showWhy && (
            <InsightCard
              className="why-insight-card"
              eyebrow={t("ঋণরেখার পরামর্শ", "RinRekha insight")}
              title={t("কেন এই পরামর্শ?", "Why this suggestion?")}
              footer={t(
                "পরামর্শ · চূড়ান্ত সিদ্ধান্ত আপনার ও কর্মকর্তার",
                "Suggestion · you and your officer decide",
              )}
            >
              <p>
                {t(
                  "১. এই বিকল্পের কিস্তি আপনার নিরাপদ সীমার (৳২,০০০) ভেতরে থাকে।",
                  "1. This option keeps the monthly instalment inside your safe limit (Tk 2,000).",
                )}
              </p>
              <p>
                {t(
                  "২. সামর্থ্যের মধ্যে থাকা বিকল্পগুলোর মধ্যে এতে মোট পরিশোধ সবচেয়ে কম।",
                  "2. Among options within capacity, it has the lowest total repayment.",
                )}
              </p>
              <p>
                {t(
                  "৩. সংসারের খরচ ও আগের কিস্তি দেওয়ার পরও হাতে একটু স্বস্তি থাকে।",
                  "3. It leaves breathing room after essentials and existing loans.",
                )}
              </p>
            </InsightCard>
          )}
        </div>
        <aside className="b-side">
          <p className="side-title">
            {t("আপনি কী করতে চান?", "What would you like to do?")}
          </p>
          <div className="stack-actions">
            {[
              ["শর্তগুলো বুঝতে চাই", "Help me understand the terms"],
              ["বিকল্পটি গ্রহণ করতে চাই", "I would like this alternative"],
              [
                "কর্মকর্তার সঙ্গে কথা বলতে চাই",
                "I would like to speak to an officer",
              ],
            ].map(([bn, en], i) => (
              <button
                key={en}
                className={`button ${i === 0 ? "primary" : "secondary"}`}
                onClick={() => setAction(i)}
              >
                {t(bn, en)}
              </button>
            ))}
          </div>
        </aside>
      </div>
      {action !== null && (
        <Modal
          title={t("নমুনা প্রতিক্রিয়া", "Demonstration response")}
          close={() => setAction(null)}
        >
          <p>
            {action === 0
              ? t(
                  "মাসিক মূল কিস্তি প্রায় ৳১,৬৬৭। সেবা মাশুল যোগ হলে কিস্তি ও মোট খরচ বাড়বে। সব শর্ত বুঝে সিদ্ধান্ত নিন।",
                  "Monthly principal is about Tk 1,667. Charges increase instalments and total cost. Review the complete terms before deciding.",
                )
              : t(
                  "আপনার পছন্দের নমুনা দেখানো হয়েছে। কোনো গ্রহণ, চুক্তি বা বার্তা পাঠানো হয়নি।",
                  "Your sample preference is shown. No acceptance, agreement or message has been sent.",
                )}
          </p>
          <button className="button primary" onClick={() => setAction(null)}>
            {t("বুঝেছি", "Understood")}
          </button>
        </Modal>
      )}
    </>
  );
}
function MyLoans({
  language,
  repayments = initialRepaymentsByBorrower["RB-2041"] || [],
}) {
  const t = useWords(language),
    [selected, setSelected] = useState(5);
  const rahima = getPerson("RB-2041");
  const activeLoan = activeLoansByBorrower["RB-2041"];
  const remainingBalance = computeRemainingBalance(
    activeLoan.amount,
    repayments,
  );
  let runningBalance = activeLoan.amount;
  const passbookEntries = [...repayments]
    .map(normalizeRepaymentEntry)
    .sort((a, b) => (a.dueDate || "").localeCompare(b.dueDate || ""))
    .map((entry) => {
      runningBalance = Math.max(0, runningBalance - (Number(entry.paid) || 0));
      return {
        ...entry,
        remainingAfter: runningBalance,
      };
    })
    .reverse()
    .slice(0, 6);
  const statusBnMap = {
    on_time: ["সময়মতো", "On time"],
    late: ["বিলম্বিত", "Late"],
    partial: ["আংশিক", "Partial"],
    missed: ["বকেয়া", "Missed"],
  };
  return (
    <>
      <h1>{t("আমার ঋণ ও কিস্তি", "My loans & instalments")}</h1>
      <p className="muted">
        {t(
          "সব তথ্য কাল্পনিক। এখানে কোনো টাকা পরিশোধ করা যায় না।",
          "All records are fictional. No payments can be made here.",
        )}
      </p>
      <div className="b-layout">
        <div className="b-main">
          <div className="loan-totals">
            <div>
              <span>{t("মোট বাকি", "Total outstanding")}</span>
              <strong>
                {money(
                  loans.reduce((n, x) => n + x.balance, 0),
                  language,
                )}
              </strong>
            </div>
            <div>
              <span>{t("প্রতি মাসে কিস্তি", "Monthly instalments")}</span>
              <strong>
                {money(
                  loans.reduce((n, x) => n + x.monthly, 0),
                  language,
                )}
              </strong>
            </div>
            <div>
              <span>{t("ঋণদাতা", "Lenders")}</span>
              <strong>{t(bnDigits(loans.length), loans.length)}</strong>
            </div>
          </div>
          <div className="borrower-loans">
            {loans.map((l, li) => (
              <details key={l.name} className={`tone-${li}`}>
                <summary>
                  <span>
                    {l.name}
                    <small>
                      {t(
                        {
                          Verified: "যাচাইকৃত",
                          "Self-reported": "নিজের দেওয়া তথ্য",
                          Unverified: "যাচাই হয়নি",
                        }[l.status],
                        l.status,
                      )}
                    </small>
                  </span>
                  <b>{money(l.balance, language)}</b>
                  <span className="loan-share" aria-hidden="true">
                    <i style={{ width: `${(l.monthly / 9000) * 100}%` }} />
                  </span>
                </summary>
                <p>
                  {t("মাসিক কিস্তি", "Monthly instalment")}: {tk(l.monthly)}
                </p>
                <p>
                  {t(
                    "পরবর্তী নমুনা তারিখ: ডিসেম্বর",
                    "Next sample date: December",
                  )}{" "}
                  {loans.indexOf(l) === 0
                    ? 5
                    : loans.indexOf(l) === 1
                      ? 12
                      : loans.indexOf(l) === 2
                        ? 19
                        : 26}
                  , 2026
                </p>
                <p>
                  {t("কাল্পনিক ঋণের তথ্য", l.purpose)} · {t("নমুনা সূত্র", l.source)}
                </p>
              </details>
            ))}
          </div>
        </div>
        <aside className="b-side">
          <h2>{t("ডিসেম্বর ২০২৬", "December 2026")}</h2>
          <p className="fine">
            {t(
              "দাগ দেওয়া দিন বেছে কিস্তি দেখুন",
              "Select a marked date to view an instalment",
            )}
          </p>
          <div className="calendar">
            <div className="calendar-week">
              {(language === "bn"
                ? ["সোম", "মঙ্গল", "বুধ", "বৃহঃ", "শুক্র", "শনি", "রবি"]
                : ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"]
              ).map((d) => (
                <span key={d}>{d}</span>
              ))}
            </div>
            <div className="calendar-days">
              <span />
              {Array.from({ length: 31 }, (_, i) => i + 1).map((d) =>
                [5, 12, 19, 26].includes(d) ? (
                  <button
                    aria-label={t(
                      `ডিসেম্বর ${d}, নমুনা কিস্তি`,
                      `December ${d}, sample repayment`,
                    )}
                    aria-pressed={selected === d}
                    key={d}
                    className={`tone-${[5, 12, 19, 26].indexOf(d)} ${selected === d ? "selected" : ""}`}
                    onClick={() => setSelected(d)}
                  >
                    {d}
                    <i />
                  </button>
                ) : (
                  <span key={d}>{d}</span>
                ),
              )}
            </div>
          </div>
          <div className="notice" aria-live="polite">
            <Icon name="calendar" />
            <div>
              <b>
                {selected} {t("ডিসেম্বর", "December")} 2026 ·{" "}
                {loans[[5, 12, 19, 26].indexOf(selected)].name}
              </b>
              <p>
                {tk(loans[[5, 12, 19, 26].indexOf(selected)].monthly)} ·{" "}
                {t(
                  "নমুনা স্মরণিকা। কোনো বার্তা পাঠানো হয়নি।",
                  "Sample reminder. No message sent.",
                )}
              </p>
            </div>
          </div>

          <div className="passbook-qr-card">
            <h3>
              {t("এই QR কর্মকর্তাকে দেখান", "Show this QR to your loan officer")}
            </h3>
            <div className="passbook-qr-box">
              <svg
                className="passbook-qr-svg"
                viewBox="0 0 21 21"
                role="img"
                aria-label={t(
                  "ডিজিটাল পাসবুক কিউআর (নমুনা)",
                  "Digital passbook QR (sample)",
                )}
              >
                <rect
                  x="1"
                  y="1"
                  width="7"
                  height="7"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                />
                <rect x="3" y="3" width="3" height="3" fill="currentColor" />
                <rect
                  x="13"
                  y="1"
                  width="7"
                  height="7"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                />
                <rect x="15" y="3" width="3" height="3" fill="currentColor" />
                <rect
                  x="1"
                  y="13"
                  width="7"
                  height="7"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                />
                <rect x="3" y="15" width="3" height="3" fill="currentColor" />
                <rect x="10" y="2" width="2" height="2" fill="currentColor" />
                <rect x="9" y="6" width="2" height="3" fill="currentColor" />
                <rect x="10" y="10" width="3" height="2" fill="currentColor" />
                <rect x="14" y="10" width="2" height="3" fill="currentColor" />
                <rect x="17" y="13" width="3" height="2" fill="currentColor" />
                <rect x="10" y="14" width="3" height="2" fill="currentColor" />
                <rect x="14" y="17" width="3" height="3" fill="currentColor" />
                <rect x="18" y="18" width="2" height="2" fill="currentColor" />
              </svg>
              <div>
                <strong>{t(rahima.nameBn, rahima.name)}</strong>
                <p className="fine">
                  {t("সদস্য আইডি", "Member ID")}: {rahima.id}
                </p>
              </div>
            </div>

            <dl className="live-preview-stats">
              <div>
                <dt>{t("চলতি ঋণ", "Active loan")}</dt>
                <dd>{money(activeLoan.amount, language)}</dd>
              </div>
              <div>
                <dt>
                  {activeLoan.frequency === "Weekly"
                    ? t("সাপ্তাহিক কিস্তি", "Weekly instalment")
                    : t("মাসিক কিস্তি", "Monthly instalment")}
                </dt>
                <dd>{money(activeLoan.scheduledInstalment, language)}</dd>
              </div>
              <div>
                <dt>{t("সঞ্চয় স্থিতি", "Savings balance")}</dt>
                <dd>
                  {money(activeLoan.savingsBalance || 0, language)}{" "}
                  <span className="fine">
                    ({t("সাপ্তাহিক জমা", "weekly deposit")}{" "}
                    {money(activeLoan.weeklySavings || 100, language)})
                  </span>
                </dd>
              </div>
              <div>
                <dt>{t("ঋণ চক্র", "Loan cycle")}</dt>
                <dd>
                  {t(
                    `ঋণ চক্র ${bnDigits(activeLoan.loanCycle || 4)}`,
                    `Loan cycle ${activeLoan.loanCycle || 4}`,
                  )}
                </dd>
              </div>
              <div>
                <dt>{t("পরবর্তী তারিখ", "Next due date")}</dt>
                <dd>
                  {language === "bn"
                    ? bnDigits(activeLoan.nextDueDate)
                    : activeLoan.nextDueDate}
                </dd>
              </div>
              <div>
                <dt>{t("বাকি ঋণ", "Remaining balance")}</dt>
                <dd>{money(remainingBalance, language)}</dd>
              </div>
            </dl>

            <div>
              <p className="fine">
                {t("সাম্প্রতিক কিস্তি", "Recent passbook entries")}
              </p>
              <ul className="passbook-entries">
                {passbookEntries.map((item) => {
                  const displayDate = item.paidDate || item.dueDate;
                  const [stBn, stEn] =
                    statusBnMap[item.status] || statusBnMap.on_time;
                  return (
                    <li key={item.id}>
                      <span>
                        {language === "bn"
                          ? bnDigits(displayDate)
                          : displayDate}
                      </span>
                      <strong>{money(item.paid, language)}</strong>
                      <span className="fine">{t(stBn, stEn)}</span>
                      <span className="fine">
                        {t("বাকি", "Remaining")}:{" "}
                        {money(item.remainingAfter, language)}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
            {activeLoan.cycleHistory && (
              <div>
                <p className="fine">
                  {t("পূর্বের ঋণ চক্র", "Loan cycle history")}
                </p>
                <ul className="passbook-entries">
                  {activeLoan.cycleHistory.map((c) => (
                    <li key={c.cycle}>
                      <span>
                        {t(`চক্র ${bnDigits(c.cycle)}`, `Cycle ${c.cycle}`)}
                      </span>
                      <strong>{money(c.amount, language)}</strong>
                      <span className="fine">
                        {language === "bn"
                          ? `${bnDigits(c.start)}–${bnDigits(c.end)}`
                          : `${c.start}–${c.end}`}
                      </span>
                      <span className="fine">
                        {language === "bn"
                          ? `${bnDigits(c.onTimePct)}% সময়মতো`
                          : `${c.onTimePct}% on-time`}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </aside>
      </div>
    </>
  );
}
function FinancialSOS({
  language,
  onHardship,
  followupPlan,
  onRaiseEarlyHardship,
  onSubmitComplaint,
}) {
  const t = useWords(language),
    [reason, setReason] = useState(""),
    [sent, setSent] = useState(false),
    [planChoice, setPlanChoice] = useState(""),
    [earlyMode, setEarlyMode] = useState(null), // null | "early" | "cannot_pay"
    [earlyReason, setEarlyReason] = useState("অসুখ"),
    [earlyDate, setEarlyDate] = useState("2026-12-10"),
    [earlyNote, setEarlyNote] = useState(""),
    [earlySent, setEarlySent] = useState(false),
    [complaintCat, setComplaintCat] = useState("আচরণ"),
    [complaintNote, setComplaintNote] = useState(""),
    [complaintSent, setComplaintSent] = useState(false);
  const complaintCategories = [
    ["আচরণ", "Staff behaviour"],
    ["হিসাবের ভুল", "Calculation error"],
    ["তথ্য গোপনীয়তা", "Data privacy"],
    ["অন্য", "Other"],
  ];
  const sosChipReasons = [
    ["অসুখ", "Illness"],
    ["ব্যবসায় ক্ষতি", "Business loss"],
    ["বন্যা/দুর্যোগ", "Flood / disaster"],
    ["অন্য ঋণের চাপ", "Other loans"],
    ["কাজ বন্ধ", "Work stopped"],
    ["অন্য", "Other"],
  ];
  return (
    <div className="b-layout sos-layout">
      <div className="b-main">
        <div className="sos-heading">
          <Icon name="heart" size={36} />
          <p className="eyebrow">
            {t("সমস্যার আগেই কথা বলুন", "LET’S TALK EARLY")}
          </p>
          <h1>
            {t("কিস্তি দিতে সমস্যা হচ্ছে?", "Having difficulty with instalments?")}
          </h1>
          <p>
            {t(
              "একা চিন্তা করবেন না। কী হয়েছে জানান।",
              "You don’t have to face it alone. Tell us what changed.",
            )}
          </p>
        </div>

        {followupPlan && (
          <div className="passbook-qr-card" aria-live="polite">
            <p className="eyebrow">
              {followupPlan.status === "approved"
                ? t("অনুমোদিত নতুন কিস্তির পরিকল্পনা", "Approved repayment plan")
                : followupPlan.status === "sent_back"
                  ? t("সংশোধনের জন্য ফেরত পাঠানো হয়েছে", "Sent back for review")
                  : t("প্রস্তাবিত কিস্তির পরিকল্পনা", "Proposed repayment plan")}
            </p>
            <h3>{followupPlan.optionBn}</h3>
            <p>
              আগের কিস্তি: <b>{money(followupPlan.oldMonthly, "bn")}</b> → নতুন
              কিস্তি:{" "}
              <b>
                {followupPlan.newMonthly > 0
                  ? money(followupPlan.newMonthly, "bn")
                  : "শাখা পর্যালোচনা"}
              </b>
            </p>
            {planChoice ? (
              <p className="fine" role="status">
                {planChoice === "agree"
                  ? "ধন্যবাদ। আপনার সম্মতি নথিভুক্ত হয়েছে (সিমুলেটেড)।"
                  : "আপনার অনুরোধ পাঠানো হয়েছে। ঋণ কর্মকর্তা আপনার সঙ্গে যোগাযোগ করবেন (সিমুলেটেড)।"}
              </p>
            ) : (
              <div className="repayments-form-actions">
                <button
                  type="button"
                  className="button primary"
                  onClick={() => setPlanChoice("agree")}
                >
                  রাজি আছি
                </button>
                <button
                  type="button"
                  className="button secondary"
                  onClick={() => setPlanChoice("talk")}
                >
                  কর্মকর্তার সঙ্গে কথা বলতে চাই
                </button>
              </div>
            )}
          </div>
        )}

        <div className="passbook-qr-card">
          <div className="repayments-form-actions">
            <button
              type="button"
              className="button secondary"
              aria-expanded={earlyMode === "early"}
              onClick={() => {
                setEarlySent(false);
                setEarlyMode(earlyMode === "early" ? null : "early");
              }}
            >
              {t(
                "আগামী কিস্তি দিতে সমস্যা হতে পারে",
                "May have difficulty with next instalment",
              )}
            </button>
            <button
              type="button"
              className="button secondary"
              aria-expanded={earlyMode === "cannot_pay"}
              onClick={() => {
                setEarlySent(false);
                setEarlyMode(earlyMode === "cannot_pay" ? null : "cannot_pay");
              }}
            >
              {t("কিস্তি দিতে পারছি না", "Cannot pay")}
            </button>
          </div>

          {earlyMode &&
            (earlySent ? (
              <p className="fine" role="status">
                {t(
                  "আপনার তথ্য কর্মকর্তার ইনবক্সে নথিভুক্ত হয়েছে (সিমুলেটেড)।",
                  "Your notice has been added to the officer inbox (simulated).",
                )}
              </p>
            ) : (
              <form
                className="repayments-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (onRaiseEarlyHardship) {
                    onRaiseEarlyHardship({
                      reason: earlyReason,
                      expectedDate: earlyDate,
                      note: earlyNote.trim(),
                      caseType: earlyMode,
                    });
                  }
                  setEarlySent(true);
                }}
              >
                <div className="field">
                  <span>{t("সম্ভাব্য কারণ", "Reason")}</span>
                  <div
                    className="chip-radio-group"
                    role="radiogroup"
                    aria-label={t("সম্ভাব্য কারণ", "Reason")}
                  >
                    {sosChipReasons.map(([bnReason, enReason]) => {
                      const val = language === "bn" ? bnReason : enReason;
                      const active =
                        earlyReason === bnReason || earlyReason === enReason;
                      return (
                        <button
                          key={enReason}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          className={`borrower-chip ${active ? "active" : ""}`}
                          onClick={() => setEarlyReason(val)}
                        >
                          {val}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div className="field">
                  <label htmlFor="early-date">
                    {t("সম্ভাব্য সমস্যার তারিখ", "Expected date")}
                  </label>
                  <input
                    id="early-date"
                    type="date"
                    value={earlyDate}
                    onChange={(e) => setEarlyDate(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label htmlFor="early-note">
                    {t("সংক্ষিপ্ত বিবরণ (ঐচ্ছিক)", "Note (optional)")}
                  </label>
                  <input
                    id="early-note"
                    type="text"
                    value={earlyNote}
                    onChange={(e) => setEarlyNote(e.target.value)}
                  />
                </div>
                <button type="submit" className="button primary">
                  {t("তথ্য পাঠান", "Send notice")}
                </button>
              </form>
            ))}
        </div>
      </div>
      <div className="b-side">
        {sent ? (
          <div className="confirmation" role="status">
            <span className="confirm-badge" aria-hidden="true">
              <Icon name="check" size={40} />
            </span>
            <h2>
              {t(
                "সহায়তা চাওয়ার নমুনা সম্পন্ন",
                "Sample assistance request complete",
              )}
            </h2>
            <p>
              {t(
                "আপনার ঋণ কর্মকর্তা সম্ভাব্য সহায়তা বা কিস্তির পরিবর্তনের বিষয়টি পর্যালোচনা করবেন।",
                "Your loan officer would review possible assistance or changes to instalments.",
              )}
            </p>
            <p className="notice">
              {t(
                "এটি প্রোটোটাইপ। কোনো অনুরোধ পাঠানো হয়নি। সহায়তা বা ঋণ পুনর্বিন্যাস নিশ্চিত নয়।",
                "This is a prototype. No request was sent. Relief or restructuring is not guaranteed.",
              )}
            </p>
            <button className="button secondary" onClick={() => setSent(false)}>
              {t("আবার নমুনা দেখুন", "Explore again")}
            </button>
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setSent(true);
              onHardship();
            }}
          >
            <fieldset className="sos-reasons">
              <legend>{t("কোন সমস্যাটি হচ্ছে?", "What has changed?")}</legend>
              {sosReasons.map(([bn, en], i) => (
                <label key={en}>
                  <input
                    type="radio"
                    name="hardship"
                    value={en}
                    checked={reason === en}
                    onChange={() => setReason(en)}
                    required
                  />
                  <Icon
                    name={["line", "heart", "water", "files", "info"][i]}
                    size={22}
                  />
                  <span>{t(bn, en)}</span>
                </label>
              ))}
            </fieldset>
            <div className="sos-next">
              <p className="eyebrow">
                {t(
                  "বাস্তব সেবায় যা হতে পারে",
                  "What could happen in a real service",
                )}
              </p>
              <ol>
                <li>
                  {t(
                    "আপনার কর্মকর্তা কী বদলেছে তা পর্যালোচনা করবেন",
                    "Your officer reviews what has changed",
                  )}
                </li>
                <li>
                  {t(
                    "কিস্তি বা সহায়তার বিকল্প নিয়ে আলোচনা",
                    "You discuss instalment or assistance options",
                  )}
                </li>
                <li>
                  {t(
                    "যেকোনো পরিবর্তনে ঋণদাতার সম্মতি লাগবে",
                    "Any change needs the lender’s agreement",
                  )}
                </li>
              </ol>
            </div>
            <p className="fine">
              {t(
                "শুধু নমুনা। কোনো ব্যক্তিগত তথ্য সংগ্রহ করা হচ্ছে না।",
                "Demonstration only. No personal information is collected.",
              )}
            </p>
            <button className="button primary full">
              {t("নমুনা সহায়তার অনুরোধ দেখুন", "View sample assistance request")}
            </button>
          </form>
        )}
        <div className="passbook-qr-card complaint-card">
          <h3>{t("অভিযোগ জানান", "Submit a complaint")}</h3>
          <p className="fine">
            {t(
              "কর্মীর আচরণ বা হিসাব সংক্রান্ত অভিযোগ সরাসরি শাখা ব্যবস্থাপকের কাছে যায়।",
              "Complaints about staff or records go directly to the Branch manager.",
            )}
          </p>
          {complaintSent ? (
            <p className="fine" role="status">
              {t(
                "আপনার অভিযোগ গৃহীত হয়েছে (অবস্থা: গৃহীত / Received)। শাখা ব্যবস্থাপক এটি দেখবেন।",
                "Your complaint has been received (Status: Received). The Branch manager will review it.",
              )}
            </p>
          ) : (
            <form
              className="repayments-form"
              onSubmit={(e) => {
                e.preventDefault();
                const found =
                  complaintCategories.find(
                    ([bnC, enC]) =>
                      bnC === complaintCat || enC === complaintCat,
                  ) || complaintCategories[0];
                if (onSubmitComplaint) {
                  onSubmitComplaint({
                    category: found[0],
                    categoryEn: found[1],
                    note: complaintNote.trim(),
                  });
                }
                setComplaintSent(true);
              }}
            >
              <div
                className="chip-radio-group"
                role="radiogroup"
                aria-label={t("অভিযোগের ধরন", "Complaint category")}
              >
                {complaintCategories.map(([bnC, enC]) => {
                  const active = complaintCat === bnC || complaintCat === enC;
                  return (
                    <button
                      key={enC}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      className={`borrower-chip ${active ? "active" : ""}`}
                      onClick={() => setComplaintCat(bnC)}
                    >
                      {t(bnC, enC)}
                    </button>
                  );
                })}
              </div>
              <div className="field">
                <label htmlFor="complaint-note">
                  {t("বিস্তারিত লিখুন", "Describe your concern")}
                </label>
                <input
                  id="complaint-note"
                  type="text"
                  aria-label={t("বিস্তারিত লিখুন", "Describe your concern")}
                  value={complaintNote}
                  onChange={(e) => setComplaintNote(e.target.value)}
                />
              </div>
              <button type="submit" className="button secondary">
                {t("অভিযোগ জমা দিন", "Send complaint")}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
function BorrowerPrivacy({ language }) {
  const t = useWords(language),
    [consent, setConsent] = useState(false),
    [assisted, setAssisted] = useState(false),
    [reset, setReset] = useState(false);
  return (
    <>
      <p className="eyebrow">
        {t("আপনার তথ্য, আপনার নিয়ন্ত্রণ", "Your information, your choice")}
      </p>
      <h1>{t("সম্মতি ও গোপনীয়তা", "Consent & privacy")}</h1>
      <p className="lede">
        {t(
          "এটি শুধু নমুনা। কোনো বাস্তব তথ্য সংগ্রহ, পাঠানো বা সংরক্ষণ করা হয় না।",
          "This is a demonstration. No real information is collected, transmitted or stored.",
        )}
      </p>
      <div className="b-layout">
        <div className="b-main">
          <div className="privacy-controls">
            <h2>{t("নমুনা পছন্দ দেখুন", "Explore sample preferences")}</h2>
            <label className="check">
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => {
                  setConsent(e.target.checked);
                  setReset(false);
                }}
              />
              {t(
                "নমুনা আর্থিক তথ্য কর্মকর্তা পর্যালোচনা করতে পারেন",
                "Allow an officer to review sample financial information",
              )}
            </label>
            <label className="check">
              <input
                type="checkbox"
                checked={assisted}
                onChange={(e) => {
                  setAssisted(e.target.checked);
                  setReset(false);
                }}
              />
              {t(
                "আবেদন বুঝতে কর্মকর্তার সহায়তা চাই",
                "I would like officer-assisted help",
              )}
            </label>
            <p className="notice" role="status">
              {t(
                "এই পছন্দগুলো শুধু এই পাতায় সাময়িকভাবে দেখা যায়। এগুলো বাস্তব সম্মতি বা যোগাযোগের অনুরোধ নয়।",
                "These preferences exist temporarily on this screen. They are not actual consent or contact requests.",
              )}
            </p>
            <button
              className="button secondary"
              onClick={() => {
                setConsent(false);
                setAssisted(false);
                setReset(true);
              }}
            >
              {t("নমুনা সম্মতি প্রত্যাহার করুন", "Withdraw sample consent")}
            </button>
            {reset && (
              <p className="fine" role="status">
                {t(
                  "নমুনা পছন্দ পরিষ্কার হয়েছে। কিছু সংরক্ষণ করা হয়নি, তাই কোনো তথ্য মুছতে হয়নি।",
                  "Sample preferences cleared. No stored information needed deletion because none was saved.",
                )}
              </p>
            )}
          </div>
        </div>
        <aside className="b-side">
          <div className="privacy-note">
            <Icon name="shield" size={30} />
            <p>
              {t(
                "বাস্তব ব্যবহারে তথ্য নেওয়ার আগে কেন দরকার, কারা দেখবেন এবং সম্মতি কীভাবে প্রত্যাহার করবেন তা জানানো উচিত।",
                "A real service should explain why information is needed, who can see it and how to withdraw consent before collecting it.",
              )}
            </p>
          </div>
        </aside>
      </div>
    </>
  );
}
function BorrowerEvidence({
  language,
  evidence = INITIAL_INCOME_EVIDENCE,
  onUpdateEvidence,
}) {
  const t = useWords(language);
  const summary = summarizeIncomeEvidence(evidence);
  const [readingNotebook, setReadingNotebook] = useState(false);
  const [notebookReady, setNotebookReady] = useState(() =>
    Boolean(evidence?.salesNotebook?.shared),
  );

  useEffect(() => {
    if (!evidence?.salesNotebook?.shared) {
      setReadingNotebook(false);
      setNotebookReady(false);
    }
  }, [evidence?.salesNotebook?.shared]);

  const triggerNotebookRead = () => {
    setReadingNotebook(true);
    setNotebookReady(false);
    setTimeout(() => {
      setReadingNotebook(false);
      setNotebookReady(true);
    }, 450);
  };

  const updateCard = (id, patch) => {
    if (!onUpdateEvidence) return;
    onUpdateEvidence((prev) => ({
      ...prev,
      [id]: { ...(prev?.[id] || {}), ...patch },
    }));
  };

  const withdrawCard = (id) => {
    updateCard(id, {
      consented: false,
      shared: false,
      fileName: "",
      previewUrl: "",
    });
  };

  const handleFileChange = (id, file) => {
    if (!file) return;
    const item = evidence?.[id] || {};
    if (
      typeof window !== "undefined" &&
      typeof window.FileReader !== "undefined" &&
      file.type?.startsWith("image/")
    ) {
      const reader = new window.FileReader();
      reader.onload = () => {
        updateCard(id, {
          consented: item.consented || true,
          fileName: file.name,
          previewUrl: typeof reader.result === "string" ? reader.result : "",
          shared: true,
        });
      };
      reader.readAsDataURL(file);
    } else {
      updateCard(id, {
        consented: item.consented || true,
        fileName: file.name,
        previewUrl: "",
        shared: true,
      });
    }
    if (id === "salesNotebook") {
      triggerNotebookRead();
    }
  };

  return (
    <div className="borrower-evidence-page">
      <p className="eyebrow">
        {t("আয়ের বিকল্প প্রমাণ · নমুনা", "Alternative income evidence · Sample")}
      </p>
      <h1>{t("আয়ের প্রমাণ দিন", "Share income evidence")}</h1>
      <div className="notice" role="note">
        <Icon name="info" />
        <p>
          {t(
            "এগুলো দেওয়া ঐচ্ছিক। না দিলেও কর্মকর্তা আপনার তথ্য যাচাই করবেন।",
            "Sharing these is optional. Even without them, an officer will still verify your details.",
          )}
        </p>
      </div>

      <div className="evidence-cards-grid">
        {EVIDENCE_SOURCES.map((src) => {
          const item = evidence?.[src.id] || {};
          const isActive = Boolean(item.consented && item.shared);
          return (
            <section key={src.id} className="card evidence-card">
              <h2>{t(src.titleBn, src.titleEn)}</h2>
              <label className="check">
                <input
                  type="checkbox"
                  checked={Boolean(item.consented)}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    updateCard(src.id, {
                      consented: checked,
                      shared: checked ? item.shared : false,
                    });
                  }}
                />
                <span>
                  {t(
                    "আমি এই তথ্য যাচাইয়ের জন্য দেখাতে সম্মত আছি",
                    "I consent to share this for verification",
                  )}
                </span>
              </label>

              {src.id === "mobileMoney" ? (
                <div className="evidence-actions">
                  <button
                    type="button"
                    className="button secondary"
                    onClick={() =>
                      updateCard(src.id, { consented: true, shared: true })
                    }
                  >
                    {t(
                      "৩ মাসের সারাংশ দিন (নমুনা)",
                      "Share 3 months (simulated)",
                    )}
                  </button>
                </div>
              ) : (
                <div className="evidence-actions">
                  <label className="evidence-upload-label">
                    <span>
                      {t(
                        "ছবি বা নথি বাছাই করুন (ব্রাউজারের বাইরে যাবে না)",
                        "Choose photo or file (stays in browser)",
                      )}
                    </span>
                    <input
                      type="file"
                      accept={
                        src.id === "salesNotebook" ? "image/*" : "image/*,.pdf"
                      }
                      onChange={(e) =>
                        handleFileChange(src.id, e.target.files?.[0])
                      }
                    />
                  </label>
                  <button
                    type="button"
                    className="button secondary"
                    onClick={() => {
                      updateCard(src.id, {
                        consented: true,
                        shared: true,
                        fileName:
                          src.id === "salesNotebook"
                            ? "halkhata-sample.jpg"
                            : "electricity-bill-sample.pdf",
                      });
                      if (src.id === "salesNotebook") {
                        triggerNotebookRead();
                      }
                    }}
                  >
                    {t("নমুনা ফাইল যোগ করুন", "Use sample file")}
                  </button>
                </div>
              )}

              {item.fileName && (
                <p className="fine">
                  {t("সংযুক্ত:", "Attached:")} <b>{item.fileName}</b>
                </p>
              )}
              {item.previewUrl && (
                <img
                  src={item.previewUrl}
                  alt={t(src.titleBn, src.titleEn)}
                  className="evidence-preview-img"
                />
              )}

              {isActive && (
                <div className="signal-item good" role="status">
                  <Icon name="check" size={16} />
                  <span>{t(src.resultBn, src.resultEn)}</span>
                </div>
              )}

              {src.id === "salesNotebook" && isActive && readingNotebook && (
                <div className="notebook-ocr-box" role="status">
                  <InsightBadge>
                    {t("খাতা পড়া হচ্ছে…", "Reading the notebook…")}
                  </InsightBadge>
                </div>
              )}

              {src.id === "salesNotebook" &&
                isActive &&
                notebookReady &&
                !readingNotebook && (
                  <div className="notebook-ocr-box">
                    <p className="eyebrow">
                      {t("খাতা থেকে পড়া হিসাব", "Extracted from notebook")}
                    </p>
                    <table className="collect-table">
                      <thead>
                        <tr>
                          <th>{t("তারিখ", "Date")}</th>
                          <th>{t("বিক্রি (৳)", "Sales (Tk)")}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {INITIAL_NOTEBOOK_ROWS.map((row) => (
                          <tr key={row.id}>
                            <td>{row.date}</td>
                            <td>
                              {money(row.sales, language)}{" "}
                              {row.flagged && (
                                <span className="badge warn">
                                  {t("অনুগ্রহ করে যাচাই করুন", "please check")}
                                </span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    <p className="fine">
                      {t("আনুমানিক মাসিক আয়:", "Estimated monthly income:")}{" "}
                      <b>{money(21000, language)}</b>
                    </p>
                  </div>
                )}

              {(item.consented || item.shared) && (
                <button
                  type="button"
                  className="text-link withdraw-consent-btn"
                  onClick={() => withdrawCard(src.id)}
                >
                  {t("সম্মতি প্রত্যাহার করুন", "Withdraw consent")}
                </button>
              )}
            </section>
          );
        })}
      </div>

      {summary.hasEvidence && (
        <div className="card evidence-summary-card" role="status">
          <p className="eyebrow">
            {t("জমা দেওয়া প্রমাণের সারসংক্ষেপ", "Shared evidence summary")}
          </p>
          <p>
            {t(
              `মোট ${bnDigits(summary.sourceCount)}টি উৎস যুক্ত হয়েছে। আবেদন অবস্থা: পর্যালোচনার অপেক্ষায়।`,
              `${summary.sourceCount} source(s) shared. Application status: Awaiting review.`,
            )}
          </p>
        </div>
      )}
    </div>
  );
}
export default function Borrower({
  language,
  onHardship,
  repaymentsByBorrower = initialRepaymentsByBorrower,
  dueList = initialTodaysDueList,
  activeLoans = activeLoansByBorrower,
  followupPlan = null,
  followupPlans = {},
  onRaiseEarlyHardship,
  onSubmitComplaint,
  incomeEvidence = INITIAL_INCOME_EVIDENCE,
  onUpdateIncomeEvidence,
}) {
  const t = useWords(language);
  const [previewBorrowerId, setPreviewBorrowerId] = useState("RB-2041");
  const [moreOpen, setMoreOpen] = useState(false);
  const activePlan =
    followupPlans[previewBorrowerId] ||
    (previewBorrowerId === "RB-2041" ? followupPlan : null);
  return (
    <>
      <div className="borrower-shell" lang={language}>
        <Routes>
          <Route
            path="privacy"
            element={<BorrowerPrivacy language={language} />}
          />
          <Route
            index
            element={
              <BorrowerHome
                language={language}
                followupPlan={activePlan}
                repaymentsByBorrower={repaymentsByBorrower}
                dueList={dueList}
                activeLoans={activeLoans}
                previewBorrowerId={previewBorrowerId}
                onChangePreviewBorrower={setPreviewBorrowerId}
              />
            }
          />
          <Route path="apply" element={<BorrowerApply language={language} />} />
          <Route
            path="safe-line"
            element={<MySafeLine language={language} />}
          />
          <Route
            path="journey"
            element={
              <ApplicationTimeline
                language={language}
                evidence={incomeEvidence}
              />
            }
          />
          <Route
            path="evidence"
            element={
              <BorrowerEvidence
                language={language}
                evidence={incomeEvidence}
                onUpdateEvidence={onUpdateIncomeEvidence}
              />
            }
          />
          <Route
            path="offers"
            element={<AlternativeOffers language={language} />}
          />
          <Route
            path="loans"
            element={
              <MyLoans
                language={language}
                repayments={repaymentsByBorrower["RB-2041"] || []}
              />
            }
          />
          <Route
            path="sos"
            element={
              <FinancialSOS
                language={language}
                onHardship={onHardship}
                followupPlan={followupPlan}
                onRaiseEarlyHardship={onRaiseEarlyHardship}
                onSubmitComplaint={onSubmitComplaint}
              />
            }
          />
          <Route path="*" element={<BorrowerHome language={language} />} />
        </Routes>
      </div>
      <nav
        className="borrower-bottom-nav"
        aria-label={t("প্রধান নেভিগেশন", "Borrower navigation")}
      >
        {[
          ["/borrower", "home", "হোম", "Home"],
          ["/borrower/journey", "files", "আবেদন", "Journey"],
          ["/borrower/safe-line", "line", "ঋণরেখা", "Safe Line"],
          ["/borrower/loans", "calendar", "কিস্তি", "Loans"],
          ["/borrower/sos", "heart", "সহায়তা", "Help"],
        ].map(([url, icon, bn, en]) => (
          <NavLink end key={url} to={url}>
            <Icon name={icon} />
            <span>{t(bn, en)}</span>
          </NavLink>
        ))}
        <button
          type="button"
          className="borrower-more-button"
          aria-haspopup="dialog"
          aria-expanded={moreOpen}
          onClick={() => setMoreOpen(true)}
        >
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="currentColor"
            aria-hidden="true"
          >
            <circle cx="5" cy="12" r="1.6" />
            <circle cx="12" cy="12" r="1.6" />
            <circle cx="19" cy="12" r="1.6" />
          </svg>
          <span>{t("আরও", "More")}</span>
        </button>
      </nav>
      {moreOpen && (
        <Modal title={t("আরও", "More")} close={() => setMoreOpen(false)}>
          <div className="borrower-more-links" lang={language}>
            <Link to="/borrower/privacy" onClick={() => setMoreOpen(false)}>
              {t("সম্মতি ও গোপনীয়তা", "Consent & privacy")}
            </Link>
          </div>
        </Modal>
      )}
    </>
  );
}
