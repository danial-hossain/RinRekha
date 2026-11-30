import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  assessmentFields,
  bnDigits,
  categoryBn,
  loans,
  money,
  shocks,
} from "../data.js";
import {
  AnalysisSequence,
  Badge,
  Field,
  Icon,
  SafeLine,
  Toggle,
} from "../components.jsx";
import { computeRiskReading } from "../lib/aiInsights.js";
import {
  computeAssessment,
  computeSamplePricing,
  SEASONAL_MONTHS,
} from "../lib/assessmentRules.js";

const useWords = (language) => (bn, en) => (language === "bn" ? bn : en);

const titles = [
  ["পরিবারের পরিচিতি", "Household Profile"],
  ["আয় ও খরচ", "Income and Expenses"],
  ["বিদ্যমান ঋণ", "Existing Loans"],
  ["নতুন ঋণের আবেদন", "New Loan Request"],
  ["তথ্য পর্যালোচনা", "Review Information"],
];

const loadingSteps = [
  [
    "সব ঋণ একত্র করা হচ্ছে… ৪টি ঋণদাতা পাওয়া গেছে",
    "Combining all loans… 4 lenders found",
  ],
  [
    "পরিশোধের ধারা যাচাই… অন্য ঋণ শোধের সংকেত ⚠",
    "Checking repayment patterns… borrowing-to-repay signal ⚠",
  ],
  [
    "বন্যার মাস পরীক্ষা… কিস্তি সামর্থ্য অতিক্রম করবে",
    "Testing a flood month… instalment would exceed capacity",
  ],
  [
    "বিকল্প প্রস্তুত করা হচ্ছে… ৩টি নিরাপদ পরিকল্পনা",
    "Preparing options… 3 safer plans",
  ],
];

const loanFields = [
  ["type", "Lender type", "ঋণদাতার ধরন"],
  ["balance", "Outstanding amount (Tk)", "বকেয়া পরিমাণ (টাকা)"],
  ["monthly", "Instalment amount (Tk)", "কিস্তির পরিমাণ (টাকা)"],
  ["frequency", "Repayment frequency", "পরিশোধের ধরন"],
  ["purpose", "Loan purpose", "ঋণের উদ্দেশ্য"],
  ["status", "Verification status", "যাচাই অবস্থা"],
];

const buildInitialValues = () =>
  Object.fromEntries(
    assessmentFields.flat().map(([key, , value]) => [key, value]),
  );

const buildInitialLoans = () =>
  loans.map((l) => ({ ...l, frequency: "Monthly" }));

const emptyBankDraft = {
  type: "Bank",
  balance: "",
  monthly: "",
  frequency: "Monthly",
  purpose: "Business",
  status: "Unverified",
};

export default function NewAssessment({
  language = "en",
  onAddApplication,
}) {
  const t = useWords(language);
  const bn = language === "bn";
  const navigate = useNavigate();

  const [loanDrafts, setLoanDrafts] = useState(buildInitialLoans);
  const [bankDraft, setBankDraft] = useState(emptyBankDraft);
  const [step, setStep] = useState(0);
  const [values, setValues] = useState(buildInitialValues);
  const [source, setSource] = useState("Manual entry");
  const [loaded, setLoaded] = useState(false);
  const [consent, setConsent] = useState(false);
  const [running, setRunning] = useState(false);
  const [sequence, setSequence] = useState(0);
  const [showResult, setShowResult] = useState(false);
  const [activeShockId, setActiveShockId] = useState(null);
  const [mobilePreviewOpen, setMobilePreviewOpen] = useState(false);
  const [addedToQueue, setAddedToQueue] = useState(false);
  const [seasonalEnabled, setSeasonalEnabled] = useState(false);
  const [seasonalIncomes, setSeasonalIncomes] = useState(() =>
    SEASONAL_MONTHS.map((m) => String(m.defaultIncome)),
  );
  const [error, setError] = useState("");

  useEffect(() => {
    if (!running) return undefined;
    const timer = setTimeout(() => {
      if (sequence >= loadingSteps.length - 1) {
        setRunning(false);
        setShowResult(true);
        setActiveShockId(null);
        setAddedToQueue(false);
      } else {
        setSequence((s) => s + 1);
      }
    }, 500);
    return () => clearTimeout(timer);
  }, [running, sequence]);

  const activeShock = shocks.find((s) => s.id === activeShockId) || null;
  const numericSeasonal = seasonalIncomes.map((v) => Math.max(0, Number(v) || 0));
  const lowestSeasonalIncome = Math.min(...numericSeasonal);
  const effectiveValues = seasonalEnabled
    ? { ...values, income: String(lowestSeasonalIncome) }
    : values;
  const preview = computeAssessment(effectiveValues, loanDrafts, bankDraft, null);
  const result = computeAssessment(
    effectiveValues,
    loanDrafts,
    bankDraft,
    activeShock,
  );

  function next(e) {
    e.preventDefault();
    setError("");
    if (step === 4) {
      if (!consent) {
        setError(
          t(
            "চালিয়ে যাওয়ার আগে নমুনা সম্মতিতে টিক দিন।",
            "Acknowledge the demonstration consent before continuing.",
          ),
        );
        return;
      }
      setSequence(0);
      setRunning(true);
    } else {
      setStep((s) => s + 1);
    }
  }

  function handleStartNew() {
    setValues(buildInitialValues());
    setLoanDrafts(buildInitialLoans());
    setBankDraft(emptyBankDraft);
    setSource("Manual entry");
    setLoaded(false);
    setConsent(false);
    setRunning(false);
    setSequence(0);
    setShowResult(false);
    setActiveShockId(null);
    setAddedToQueue(false);
    setError("");
    setStep(0);
  }

  function handleAddToQueue() {
    if (!onAddApplication || addedToQueue) return;
    const rawName = (values.name || "Walk-in Household").trim();
    const parts = rawName.split(/\s+/).filter(Boolean);
    const initials =
      parts.length >= 2
        ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
        : rawName.slice(0, 2).toUpperCase() || "WH";

    const newApp = {
      id: `RB-${Math.floor(2100 + Math.random() * 800)}`,
      name: rawName,
      nameBn: rawName,
      initials,
      occupation: values.occupation || "Self-employed",
      occupationBn: values.occupation || "স্বনির্ভর",
      place: [values.upazila, values.district].filter(Boolean).join(", ") || "Kazipur",
      placeBn: [values.upazila, values.district].filter(Boolean).join(", ") || "কাজীপুর",
      amount: result.requestedAmount || Number(values.amount) || 0,
      lenders: result.missingData ? null : result.lenderCount,
      category: result.category,
      status: result.missingData ? "Information needed" : "Awaiting review",
      existing: result.existingMonthly,
      within: result.within,
      over: result.over,
      capacity: result.missingData ? null : result.totalCapacity,
      note:
        result.reasons[0]?.en ||
        "Provisional walk-in assessment; requires officer verification.",
      noteBn:
        result.reasons[0]?.bn ||
        "প্রাথমিক মূল্যায়ন; কর্মকর্তার যাচাই প্রয়োজন।",
    };

    onAddApplication(newApp);
    setAddedToQueue(true);
    navigate("/applications");
  }

  const showLivePreview = !showResult && step >= 1 && step <= 3;

  const renderPreviewBody = () => {
    if (preview.missingData) {
      return (
        <div className="live-preview-body" aria-live="polite">
          <Badge
            category="Insufficient Data"
            label={t("অপর্যাপ্ত তথ্য", "Insufficient data")}
          />
          <p className="fine">
            {t(
              "তাৎক্ষণিক ঋণরেখা দেখতে আয়, জরুরি খরচ ও ঋণের কিস্তি লিখুন।",
              "Enter income, essential expenses, and loan instalments to preview the Safe Line.",
            )}
          </p>
        </div>
      );
    }

    return (
      <div className="live-preview-body" aria-live="polite">
        <div className="live-preview-top">
          <Badge
            category={preview.category}
            label={bn ? categoryBn[preview.category] : preview.category}
          />
          <span className="fine">
            {preview.over > 0
              ? t(
                `সীমার বাইরে ${money(preview.over, language)}`,
                `Beyond by ${money(preview.over, language)}`,
              )
              : t(
                `অবশিষ্ট ${money(preview.remaining, language)}`,
                `Margin ${money(preview.remaining, language)}`,
              )}
          </span>
        </div>

        <SafeLine
          compact
          existing={preview.existingMonthly}
          capacity={preview.totalCapacity}
          scenario={{
            within: preview.within,
            over: preview.over,
            total: preview.totalInstalments,
          }}
        />

        <dl className="live-preview-stats">
          <div>
            <dt>{t("মোট সামর্থ্য", "Total capacity")}</dt>
            <dd>{money(preview.totalCapacity, language)}</dd>
          </div>
          <div>
            <dt>{t("মোট কিস্তি", "Existing + proposed")}</dt>
            <dd>{money(preview.totalInstalments, language)}</dd>
          </div>
        </dl>
        <div className="dti-chip-row">
          <span className={`badge ${preview.dtiTone}`}>
            {t(
              `কিস্তি পরিবারের আয়ের ${bnDigits(preview.dtiPct)}%`,
              `Instalments take ${preview.dtiPct}% of household income`,
            )}
          </span>
          {seasonalEnabled && (
            <span className="badge neutral">
              {t("সবচেয়ে কম আয়ের মাসের ভিত্তিতে", "Based on the leanest month")}
            </span>
          )}
        </div>
        {(() => {
          const pricing = computeSamplePricing(values.amount, values.months);
          return (
            <div className="sample-pricing-box">
              <p className="eyebrow">
                {t("উদাহরণের জন্য নমুনা মূল্য", "Sample pricing for illustration")}
              </p>
              <dl className="live-preview-stats">
                <div>
                  <dt>
                    {t(
                      `সেবা মাশুল (নমুনা সমহার ${bnDigits(pricing.ratePct)}%)`,
                      `Service charge (sample flat rate ${pricing.ratePct}%)`,
                    )}
                  </dt>
                  <dd>{money(pricing.serviceCharge, language)}</dd>
                </div>
                <div>
                  <dt>{t("মোট পরিশোধযোগ্য", "Total to repay")}</dt>
                  <dd>{money(pricing.totalToRepay, language)}</dd>
                </div>
                <div>
                  <dt>
                    {t(
                      "সেবা মাশুলসহ মাসিক কিস্তি",
                      "Instalment incl. service charge",
                    )}
                  </dt>
                  <dd>{money(pricing.monthlyInclCharge, language)}</dd>
                </div>
              </dl>
            </div>
          );
        })()}
      </div>
    );
  };

  if (showResult) {
    return (
      <div className="page guided assess-result-page" lang={language}>
        <div className="repayments-header">
          <div>
            <Link className="back-link" to="/applications">
              ← {t("আবেদনসমূহে ফিরুন", "Back to applications")}
            </Link>
            <p className="eyebrow">
              {t("আবেদনসমূহ / নতুন মূল্যায়ন", "Applications / New assessment")} ·{" "}
              {values.name || t("নতুন পরিবার", "Walk-in household")}
            </p>
            <h1>
              {t(
                "পরিবারের ঋণরেখা ও সামর্থ্যের চিত্র",
                "Household Safe Line & capacity preview",
              )}
            </h1>
          </div>
          <button
            type="button"
            className="button secondary"
            onClick={() => {
              setShowResult(false);
              setError("");
            }}
          >
            {t("তথ্য সম্পাদনা করুন", "Edit information")}
          </button>
        </div>

        <p className="sample-pill">
          {t(
            "প্রাথমিক নিয়ম-ভিত্তিক পূর্বরূপ · কাল্পনিক তথ্য · কর্মকর্তার যাচাই প্রয়োজন",
            "Provisional rule-based preview · fictional data · requires officer verification",
          )}
        </p>

        <section className="assess-result-grid">
          <div className="priority-visual assess-snapshot-card" aria-live="polite">
            <div className="visual-title">
              <span className="eyebrow">
                {t("পরিবারের সামর্থ্যের চিত্র", "Household capacity snapshot")}
              </span>
              <Badge
                category={result.category}
                label={bn ? categoryBn[result.category] : result.category}
              />
            </div>

            {result.missingData ? (
              <p className="notice">
                {t(
                  "আয়, খরচ বা বিদ্যমান ঋণের তথ্য না থাকায় ঋণরেখা হিসাব করা যায়নি।",
                  "Income, expense, or existing loan details are missing, so the Safe Line cannot be computed.",
                )}
              </p>
            ) : (
              <>
                <div className="capacity-statement">
                  <span>
                    {result.over > 0
                      ? t("ঋণরেখার বাইরে", "Beyond the Safe Line")
                      : t("ঋণরেখার ভেতরে", "Within the Safe Line")}
                  </span>
                  <strong>
                    {money(
                      result.over > 0 ? result.over : result.remaining,
                      language,
                    )}
                    <span>{t("/মাস", "/month")}</span>
                  </strong>
                  <p>
                    {t(
                      `মোট কিস্তি ${money(result.totalInstalments, language)} বনাম সামর্থ্য ${money(result.totalCapacity, language)}`,
                      `Total instalments ${money(result.totalInstalments, language)} vs capacity ${money(result.totalCapacity, language)}`,
                    )}
                  </p>
                </div>

                <SafeLine
                  existing={result.existingMonthly}
                  capacity={result.totalCapacity}
                  scenario={{
                    within: result.within,
                    over: result.over,
                    total: result.totalInstalments,
                  }}
                />

                <dl className="live-preview-stats">
                  <div>
                    <dt>{t("মোট কিস্তির সামর্থ্য", "Total instalment capacity")}</dt>
                    <dd>{money(result.totalCapacity, language)}</dd>
                  </div>
                  <div>
                    <dt>{t("বিদ্যমান + প্রস্তাবিত কিস্তি", "Existing + proposed")}</dt>
                    <dd>{money(result.totalInstalments, language)}</dd>
                  </div>
                </dl>
                <div className="dti-chip-row">
                  <span className={`badge ${result.dtiTone}`}>
                    {t(
                      `কিস্তি পরিবারের আয়ের ${bnDigits(result.dtiPct)}%`,
                      `Instalments take ${result.dtiPct}% of household income`,
                    )}
                  </span>
                  {seasonalEnabled && (
                    <span className="badge neutral">
                      {t(
                        "সবচেয়ে কম আয়ের মাসের ভিত্তিতে",
                        "Based on the leanest month",
                      )}
                    </span>
                  )}
                </div>
              </>
            )}
          </div>

          <div className="repayments-form-card assess-why-card">
            <h3>{t("কেন এই ফলাফল", "Why this result")}</h3>
            <ul className="assess-reasons-list">
              {result.reasons.map((reason) => (
                <li key={reason.en} className="signal-item amber">
                  <Icon name="info" size={18} />
                  <span>{bn ? reason.bn : reason.en}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {!result.missingData && (
          <>
            <section
              className="repayments-form-card"
              aria-labelledby="shock-test-title"
            >
              <div className="history-head">
                <h3 id="shock-test-title">
                  {t(
                    "দুর্যোগ ও আয়ের চাপ পরীক্ষা",
                    "Shock scenario stress tests",
                  )}
                </h3>
                {activeShock && (
                  <button
                    type="button"
                    className="text-link"
                    onClick={() => setActiveShockId(null)}
                  >
                    {t("স্বাভাবিক মাস দেখুন", "Reset to normal month")}
                  </button>
                )}
              </div>
              <div className="shock-buttons-grid">
                {shocks.map((s) => {
                  const active = activeShockId === s.id;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      className={`borrower-chip ${active ? "active" : ""}`}
                      aria-pressed={active}
                      onClick={() =>
                        setActiveShockId(active ? null : s.id)
                      }
                    >
                      <Icon name={s.icon} size={16} />
                      <span>{bn ? s.bn : s.en}</span>
                    </button>
                  );
                })}
              </div>
              <p className="fine fairness-note">
                {t(
                  "জলবায়ু বা দুর্যোগের ঝুঁকির কারণে আবেদন বাতিল হয় না; শুধু শর্ত বদলায়।",
                  "Climate and disaster risk never cause rejection. They only change terms (amount, tenure, grace).",
                )}
              </p>
            </section>

            <section
              className="repayments-history-card"
              aria-labelledby="safer-options-title"
            >
              <div className="history-head">
                <h3 id="safer-options-title">
                  {t(
                    "বিকল্প শর্তাবলি (শুধু মূল কিস্তি)",
                    "Safer options (principal only)",
                  )}
                </h3>
                <span className="fine">
                  {t("সেবা মাশুল বাদে", "Before service charges")}
                </span>
              </div>

              <div className="safer-options-grid">
                {result.options.map((opt) => {
                  const withinLine = opt.over === 0;
                  return (
                    <article key={opt.id} className="safer-option-card">
                      <div className="live-preview-top">
                        <strong>{bn ? opt.bn : opt.en}</strong>
                        <span
                          className={`badge ${withinLine ? "good" : "warn"}`}
                        >
                          {withinLine
                            ? t("সীমার ভেতরে", "Within Safe Line")
                            : t("সীমার বাইরে", "Beyond Safe Line")}
                        </span>
                      </div>
                      <p className="safer-option-amount">
                        {money(opt.amount, language)} ·{" "}
                        {bn ? bnDigits(opt.months) : opt.months}{" "}
                        {t("মাস", "months")}
                      </p>
                      <p className="fine">
                        {t("মাসিক মূল কিস্তি", "Monthly principal")}:{" "}
                        <b>{money(opt.monthly, language)}</b>
                      </p>
                    </article>
                  );
                })}
              </div>
            </section>
          </>
        )}

        <div className="repayments-form-actions">
          <button
            type="button"
            className="button primary"
            disabled={addedToQueue}
            onClick={handleAddToQueue}
          >
            {t("তালিকায় যোগ করুন", "Add to queue")}
          </button>
          <button
            type="button"
            className="button secondary"
            onClick={handleStartNew}
          >
            {t("নতুন মূল্যায়ন শুরু করুন", "Start new assessment")}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="page guided" lang={language}>
      <Link className="back-link" to="/applications">
        ← {t("আবেদনসমূহে ফিরুন", "Back to applications")}
      </Link>
      <p className="eyebrow">
        {t(
          "আবেদনসমূহ / নতুন মূল্যায়ন · কাল্পনিক নমুনা তথ্য",
          "Applications / New assessment · Fictional sample data",
        )}
      </p>
      <h1>{t("পুরো পরিবারকে দেখুন।", "See the whole household.")}</h1>
      <p className="lede">
        {t(
          "ধাপে ধাপে একটি নির্দেশিত মূল্যায়ন।",
          "A guided demonstration, one part of the story at a time.",
        )}
      </p>
      <p className="notice">
        {t(
          "শুধু কাল্পনিক তথ্য ব্যবহার করুন। এই পরিবর্তনগুলো অস্থায়ী।",
          "Use fictional information only. Edits are temporary and stay in memory.",
        )}
      </p>

      <ol className="progress-steps">
        {titles.map(([titleBn, titleEn], i) => (
          <li
            key={titleEn}
            className={i === step ? "current" : i < step ? "done" : ""}
            aria-current={i === step ? "step" : undefined}
          >
            <span>{i < step ? <Icon name="check" size={15} /> : i + 1}</span>
            {bn ? titleBn : titleEn}
          </li>
        ))}
      </ol>

      <div className={showLivePreview ? "assess-layout-with-preview" : ""}>
        <form className="guided-panel" onSubmit={next}>
          <div className="form-heading">
            <p className="eyebrow">
              {bn
                ? `ধাপ ${bnDigits(step + 1)} / ${bnDigits(5)}`
                : `Step ${step + 1} of 5`}
            </p>
            <h2>{bn ? titles[step][0] : titles[step][1]}</h2>
            <p className="muted">
              {
                [
                  t(
                    "আবেদনকারীর পেছনের মানুষগুলোকে জানুন।",
                    "Start with the people behind the application.",
                  ),
                  t(
                    "নতুন ঋণের আগে সংসারের জরুরি খরচ সুরক্ষিত রাখুন।",
                    "Protect essential needs before considering more debt.",
                  ),
                  t(
                    "শুধু পরিচিত ঋণের তথ্য দেখানো হচ্ছে। অঘোষিত ঋণ অজানা থাকতে পারে।",
                    "Only known obligations can be displayed. Undeclared debts may remain unknown.",
                  ),
                  t(
                    "আবেদনের শর্ত লিখুন; চূড়ান্ত সিদ্ধান্তে প্রাতিষ্ঠানিক যাচাই প্রয়োজন।",
                    "Illustrate the request. Terms require institutional checks.",
                  ),
                  t(
                    "তথ্যগুলো যাচাই করে প্রাথমিক মূল্যায়ন চালান।",
                    "Review your entries and run the provisional assessment.",
                  ),
                ][step]
              }
            </p>
          </div>

          {assessmentFields[step]?.length > 0 && (
            <div className="form-grid">
              {assessmentFields[step].map(([key, label, , hint]) => (
                <Field
                  key={key}
                  label={label}
                  hint={hint}
                  value={values[key]}
                  onChange={(e) =>
                    setValues({ ...values, [key]: e.target.value })
                  }
                />
              ))}
            </div>
          )}

          {step === 1 && (
            <div className="seasonal-income-box">
              <label className="check">
                <input
                  type="checkbox"
                  checked={seasonalEnabled}
                  onChange={(e) => setSeasonalEnabled(e.target.checked)}
                />
                {t(
                  "মৌসুম অনুযায়ী আয় বদলায়",
                  "Income changes by season",
                )}
              </label>

              {seasonalEnabled && (
                <div className="seasonal-panel">
                  <p className="fine">
                    {t(
                      `সবচেয়ে কম আয়ের মাসের ভিত্তিতে: ${money(lowestSeasonalIncome, language)}`,
                      `Based on the leanest month: ${money(lowestSeasonalIncome, language)}`,
                    )}
                  </p>
                  <div className="seasonal-bars" aria-hidden="true">
                    {SEASONAL_MONTHS.map((m, idx) => {
                      const val = numericSeasonal[idx];
                      const maxVal = Math.max(1, ...numericSeasonal);
                      const pct = Math.round((val / maxVal) * 100);
                      const isMin = val === lowestSeasonalIncome;
                      return (
                        <div key={m.id} className="seasonal-bar-col">
                          <div className="seasonal-bar-track">
                            <span
                              className={`seasonal-bar-fill ${isMin ? "lean" : ""}`}
                              style={{ height: `${pct}%` }}
                            />
                          </div>
                          <small>{(bn ? m.bn : m.en).slice(0, 3)}</small>
                        </div>
                      );
                    })}
                  </div>
                  <div className="seasonal-inputs-grid">
                    {SEASONAL_MONTHS.map((m, idx) => (
                      <label key={m.id} className="field">
                        <span className="fine">{bn ? m.bn : m.en}</span>
                        <input
                          type="number"
                          min="0"
                          value={seasonalIncomes[idx]}
                          onChange={(e) =>
                            setSeasonalIncomes((prev) =>
                              prev.map((v, j) => (j === idx ? e.target.value : v)),
                            )
                          }
                        />
                      </label>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {step === 2 && (
            <>
              <Toggle
                label={t("নমুনা ঋণের তথ্য উৎস", "Mock loan data sources")}
                value={source}
                options={[
                  "Manual entry",
                  "CSV Import — Mock",
                  "Fetch from MF-CIB — Mock",
                ].map((x) => ({ label: x, value: x }))}
                onChange={(v) => {
                  setSource(v);
                  setLoaded(false);
                }}
              />
              {source !== "Manual entry" && (
                <div className="notice">
                  <p>
                    {source === "CSV Import — Mock"
                      ? "No file is uploaded or processed."
                      : "No institutional connection is made."}{" "}
                    This action loads only the same fictional loan fixture.
                  </p>
                  <button
                    type="button"
                    className="button secondary"
                    onClick={() => setLoaded(true)}
                  >
                    Load predefined records
                  </button>
                </div>
              )}
              {(source === "Manual entry" || loaded) && (
                <>
                  <p className="fine" role="status">
                    {loaded
                      ? "Mock records loaded."
                      : "Editable visual loan records; no information is stored."}
                  </p>
                  <div className="loan-records">
                    {loanDrafts.map((l, i) => (
                      <details key={l.name} open={i === 0}>
                        <summary>
                          {l.name}
                          <span>{l.status}</span>
                        </summary>
                        <div className="form-grid">
                          {loanFields.map(([key, label, labelBn]) => (
                            <label className="field" key={label}>
                              {bn ? labelBn : label}
                              <input
                                value={l[key]}
                                onChange={(e) =>
                                  setLoanDrafts((drafts) =>
                                    drafts.map((draft, j) =>
                                      j === i
                                        ? { ...draft, [key]: e.target.value }
                                        : draft,
                                    ),
                                  )
                                }
                                aria-label={`${l.name} ${label}`}
                              />
                            </label>
                          ))}
                        </div>
                      </details>
                    ))}
                  </div>
                  <p className="fine">
                    Bank loans can be represented too. Optional bank loan record
                    below is included if filled.
                  </p>
                  <details>
                    <summary>
                      Bank loan presentation · optional
                    </summary>
                    <div className="form-grid">
                      {loanFields.map(([key, label, labelBn]) => (
                        <Field
                          key={key}
                          label={bn ? labelBn : label}
                          aria-label={`Bank ${label}`}
                          value={bankDraft[key]}
                          onChange={(e) =>
                            setBankDraft({ ...bankDraft, [key]: e.target.value })
                          }
                        />
                      ))}
                    </div>
                  </details>
                </>
              )}
            </>
          )}

          {step === 4 && (
            <>
              <dl className="summary-list review-grid">
                {assessmentFields.flat().map(([key, label]) => (
                  <div key={key}>
                    <dt>{label}</dt>
                    <dd>{values[key]}</dd>
                  </div>
                ))}
              </dl>
              <details>
                <summary>
                  {t("ঋণের এন্ট্রি পর্যালোচনা", "Review temporary loan entries")}
                </summary>
                {loanDrafts.map((l) => (
                  <dl className="summary-list" key={l.name}>
                    <div>
                      <dt>
                        {l.name} · {l.type}
                      </dt>
                      <dd>{l.status}</dd>
                    </div>
                    <div>
                      <dt>Outstanding / instalment</dt>
                      <dd>
                        {l.balance} / {l.monthly} Tk · {l.frequency}
                      </dd>
                    </div>
                    <div>
                      <dt>Purpose</dt>
                      <dd>{l.purpose}</dd>
                    </div>
                  </dl>
                ))}
                {(bankDraft.balance || bankDraft.monthly) && (
                  <p>
                    Bank draft: {bankDraft.balance || "Unknown"} outstanding /{" "}
                    {bankDraft.monthly || "Unknown"} instalment ·{" "}
                    {bankDraft.status}.
                  </p>
                )}
              </details>
              <label className="check">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => setConsent(e.target.checked)}
                />
                {t(
                  "আমি স্বীকার করছি এটি একটি নমুনা সম্মতি উপস্থাপনা। কোনো প্রকৃত তথ্য সংরক্ষণ করা হয় না।",
                  "I acknowledge this is a sample consent presentation. No actual borrower data or consent is collected.",
                )}
              </label>
            </>
          )}

          {error && (
            <p role="alert" className="error">
              {error}
            </p>
          )}

          {running ? (
            <AnalysisSequence
              title={`${values.name || t("নতুন আবেদন", "New assessment")}${values.village ? ` · ${values.village}` : ""}`}
              duration={2000}
              language={language}
              steps={[
                {
                  label: t("পরিবারের বাজেট পড়া হচ্ছে…", "Reading household budget…"),
                  finding: t(
                    `নতুন কিস্তির জন্য জায়গা: ${money(Math.max(0, (result.totalCapacity || 0) - (result.existingMonthly || 0)), "bn")}`,
                    `Room for a new instalment: ${money(Math.max(0, (result.totalCapacity || 0) - (result.existingMonthly || 0)), "en")}`,
                  ),
                  severity: "info",
                },
                {
                  label: t("সব ঋণ একত্র করা হচ্ছে…", "Combining all loans…"),
                  finding: t(
                    `${bnDigits(loanDrafts.length)}টি সক্রিয় ঋণ, অনানুষ্ঠানিক ঋণসহ`,
                    `${loanDrafts.length} active lenders, incl. an informal lender`,
                  ),
                  severity: loanDrafts.length >= 3 ? "warn" : "info",
                },
                {
                  label: t("পরিশোধের ধারা যাচাই হচ্ছে…", "Checking repayment patterns…"),
                  finding: t(
                    "অন্য ঋণ শোধ করতে নতুন ঋণের সংকেত",
                    "Borrowing to repay another loan detected",
                  ),
                  severity: "warn",
                },
                {
                  label: t("পরিশোধের ঝুঁকি হিসাব হচ্ছে…", "Estimating repayment risk…"),
                  finding: t(
                    `৬ মাসে সমস্যার সম্ভাবনা ${bnDigits(computeRiskReading({ lenders: loanDrafts.length }).pct)}%`,
                    `${computeRiskReading({ lenders: loanDrafts.length }).pct}% chance of difficulty in 6 months`,
                  ),
                  severity: "warn",
                },
                {
                  label: t("বন্যার মাস পরীক্ষা হচ্ছে…", "Testing a flood month…"),
                  finding: t(
                    "বন্যার মাসে বাজেটে ঘাটতি",
                    "Budget shortfall in a flood month",
                  ),
                  severity: "warn",
                },
                {
                  label: t("নিরাপদ বিকল্প প্রস্তুত হচ্ছে…", "Preparing safer options…"),
                  finding: t(
                    "পুনর্গঠন পরিবারকে নিরাপদ সীমার নিচে রাখে",
                    "Restructuring keeps her under the line",
                  ),
                  severity: "ok",
                },
              ]}
              onDone={() => {
                setRunning(false);
                setShowResult(true);
                setActiveShockId(null);
                setAddedToQueue(false);
              }}
            />
          ) : (
            <div className="form-actions">
              <button
                type="button"
                className="button secondary"
                disabled={step === 0}
                onClick={() => setStep((s) => s - 1)}
              >
                {t("পিছনে", "Back")}
              </button>
              <span className="fine">
                {t("শুধু অস্থায়ী প্রদর্শনী", "Temporary demonstration only")}
              </span>
              <button className="button primary" type="submit">
                {step === 4
                  ? t("মূল্যায়ন চালান", "Run assessment")
                  : t("এগিয়ে যান", "Continue")}
              </button>
            </div>
          )}
        </form>

        {showLivePreview && (
          <aside
            className={`live-preview-panel ${mobilePreviewOpen ? "open" : ""}`}
            aria-label={t("তাৎক্ষণিক ঋণরেখা", "Live Safe Line preview")}
          >
            <button
              type="button"
              className="live-preview-mobile-toggle"
              aria-expanded={mobilePreviewOpen}
              onClick={() => setMobilePreviewOpen((o) => !o)}
            >
              <span>
                {t("তাৎক্ষণিক ঋণরেখা", "Live Safe Line preview")} ·{" "}
                {preview.missingData
                  ? t("অপর্যাপ্ত তথ্য", "Insufficient data")
                  : bn
                    ? categoryBn[preview.category]
                    : preview.category}
              </span>
              <span>{mobilePreviewOpen ? "▾" : "▴"}</span>
            </button>

            <div className="live-preview-desktop-head">
              <p className="eyebrow">
                {t("তাৎক্ষণিক পূর্বরূপ", "Live preview")}
              </p>
              <h3>{t("ঋণরেখা (Safe Line)", "Safe Line")}</h3>
            </div>

            {renderPreviewBody()}
          </aside>
        )}
      </div>
    </div>
  );
}
