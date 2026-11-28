import { useState } from "react";
import "./Borrower.css";
import { Link, NavLink, Route, Routes } from "react-router-dom";
import { journey, loans, scenarios, sosReasons, tk } from "../data.js";
import { Field, Icon, Modal } from "../components.jsx";
import { RiverScene } from "../immersive.jsx";
function useWords(language) {
  return (bn, en) => (language === "bn" ? bn : en);
}
const bnDigits = (v) => String(v).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[d]);
const money = (n, language) =>
  language === "bn" ? "৳" + bnDigits(n.toLocaleString("en-IN")) : tk(n);
const CAPACITY = 2000,
  SCALE = 4000;
function BorrowerHome({ language }) {
  const t = useWords(language);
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
              "স্বাগতম, রহিমা। আপনার পরিবারের প্রয়োজন আগে।",
              "Welcome, Rahima. Your household’s needs come first.",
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
          <div className="borrower-links">
            {[
              [
                "journey",
                "files",
                "আমার আবেদনের অবস্থা",
                "My application status",
              ],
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
              <span>{t("পরবর্তী নমুনা কিস্তি", "Next sample instalment")}</span>
              <strong>{t("৳৩,৫০০", "Tk 3,500")}</strong>
              <p>
                {t(
                  "৫ ডিসেম্বর ২০২৬ · শাপলা এমএফআই",
                  "5 December 2026 · Shapla MFI",
                )}
              </p>
            </div>
            <Link to="/borrower/loans">
              {t("সময়সূচি দেখুন", "View schedule")}
            </Link>
          </div>
          <div className="borrower-capacity">
            <p>
              {t(
                "সংসারের খরচ ও জরুরি সঞ্চয় রাখার পরে",
                "After essentials, existing instalments and an emergency buffer",
              )}
            </p>
            <h2>
              {t(
                "অতিরিক্ত কিস্তির জন্য আনুমানিক ৳২,০০০",
                "About Tk 2,000 for additional monthly repayments",
              )}
            </h2>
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
    s = scenarios[selected];
  return (
    <>
      <p className="eyebrow">
        {t("আপনার পরিবারের জন্য একটু স্বস্তি", "ROOM FOR YOUR Household")}
      </p>
      <h1>{t("আমার ঋণরেখা", "My Safe Line")}</h1>
      <div className="b-layout side-first">
        <aside className="b-side">
          <div className="borrower-safe-hero">
            <Icon size={38} />
            <h2>
              {t(
                "আপনার অতিরিক্ত মাসিক কিস্তি দেওয়ার আনুমানিক সামর্থ্য ৳২,০০০।",
                "Your estimated additional monthly repayment capacity is Tk 2,000.",
              )}
            </h2>
            <p>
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
            {scenarios.map((x, i) => (
              <button
                type="button"
                key={x.id}
                aria-pressed={selected === i}
                className={selected === i ? "selected" : ""}
                onClick={() => setSelected(i)}
              >
                <b>{t(["মূল আবেদন", "কম ঋণ", "বেশি সময়"][i], x.name)}</b>
                <span>
                  {money(x.amount, language)} ·{" "}
                  {t(`${bnDigits(x.months)} মাস`, `${x.months} months`)}
                </span>
              </button>
            ))}
          </div>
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
function ApplicationTimeline({ language }) {
  const t = useWords(language),
    [state, setState] = useState(2);
  return (
    <>
      <p className="eyebrow">
        RB-2041 · {t("নমুনা আবেদন", "Sample application")}
      </p>
      <h1>{t("আপনার আবেদনের পথচলা", "Your application journey")}</h1>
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
                  {i === state && (
                    <p>{t("নির্বাচিত নমুনা ধাপ", "Selected sample stage")}</p>
                  )}
                </div>
              </li>
            ))}
          </ol>
        </div>
        <aside className="b-side">
          <details open>
            <summary>
              {t("আবেদনের নমুনা তথ্য", "Sample application details")}
            </summary>
            <dl className="summary-list">
              <div>
                <dt>{t("চাওয়া ঋণ", "Requested")}</dt>
                <dd>Tk 40,000 / 12 {t("মাস", "months")}</dd>
              </div>
              <div>
                <dt>{t("প্রস্তাবিত বিকল্প", "Proposed alternative")}</dt>
                <dd>Tk 20,000 / 12 {t("মাস", "months")}</dd>
              </div>
              <div>
                <dt>{t("অনুমোদিত শর্ত", "Approved terms")}</dt>
                <dd>
                  {t("কোনোটিই নয় — শুধু নমুনা", "None — demonstration only")}
                </dd>
              </div>
            </dl>
          </details>
          <p className="fine">
            {t(
              "অবস্থা নির্বাচন শুধু নমুনা দেখায়। এটি বাস্তব আবেদন বা অনুমোদন নয়।",
              "State selection only explores fixtures. This is not an actual application or approval.",
            )}
          </p>
          <Link className="button primary" to="/borrower/offers">
            {t("প্রস্তাবিত বিকল্প দেখুন", "See proposed alternatives")}
          </Link>
        </aside>
      </div>
    </>
  );
}
function AlternativeOffers({ language }) {
  const t = useWords(language),
    [action, setAction] = useState(null);
  return (
    <>
      <p className="eyebrow">
        {t("শুধু আলোচনার জন্য নমুনা", "Illustrative terms for discussion")}
      </p>
      <h1>{t("আপনার জন্য একটি বিকল্প", "Another option to consider")}</h1>
      <div className="b-layout">
        <div className="b-main">
          <div className="offer-comparison">
            {[scenarios[0], scenarios[1]].map((s, i) => (
              <div
                key={s.id}
                className={s.over ? "offer-over" : "offer-within"}
              >
                <p>
                  {t(
                    i ? "নমুনা বিকল্প" : "আপনার মূল আবেদন",
                    i ? "Sample alternative" : "Original request",
                  )}
                </p>
                <strong>{tk(s.amount)}</strong>
                <p>
                  {s.months} {t("মাস", "months")}
                </p>
                <b>
                  ≈ {tk(s.monthly)} / {t("মাস", "month")}
                </b>
                <small>{t("শুধু মূল কিস্তি", "Principal only")}</small>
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
              </div>
            ))}
          </div>
          <p>
            {t(
              "কম ঋণ নিলে মাসিক কিস্তি কমে, তবে কাজের জন্য টাকাও কম পাবেন।",
              "A smaller loan lowers the monthly principal, but provides less money for your plans.",
            )}
          </p>
          <p className="notice">
            {t(
              "সেবা মাশুল ও মোট পরিশোধের খরচ এখানে দেওয়া নেই। কোনো সিদ্ধান্তের আগে কর্মকর্তার কাছে জেনে নিন। এটি আসল ঋণের প্রস্তাব নয়।",
              "Service charges and total repayment cost are unavailable. Ask an officer before deciding. No actual loan offer has been issued.",
            )}
          </p>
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
function MyLoans({ language }) {
  const t = useWords(language),
    [selected, setSelected] = useState(5);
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
        </aside>
      </div>
    </>
  );
}
function FinancialSOS({ language, onHardship }) {
  const t = useWords(language),
    [reason, setReason] = useState(""),
    [sent, setSent] = useState(false);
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
export default function Borrower({ language, onHardship }) {
  const t = useWords(language);
  return (
    <>
      <div className="borrower-shell" lang={language}>
        <div className="borrower-page-meta">
          <Link to="/borrower">{t("হোম", "Home")}</Link>
          <Link to="/borrower/privacy">
            {t("সম্মতি ও গোপনীয়তা", "Consent & privacy")}
          </Link>
        </div>
        <Routes>
          <Route
            path="privacy"
            element={<BorrowerPrivacy language={language} />}
          />
          <Route index element={<BorrowerHome language={language} />} />
          <Route path="apply" element={<BorrowerApply language={language} />} />
          <Route
            path="safe-line"
            element={<MySafeLine language={language} />}
          />
          <Route
            path="journey"
            element={<ApplicationTimeline language={language} />}
          />
          <Route
            path="offers"
            element={<AlternativeOffers language={language} />}
          />
          <Route path="loans" element={<MyLoans language={language} />} />
          <Route
            path="sos"
            element={
              <FinancialSOS language={language} onHardship={onHardship} />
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
      </nav>
    </>
  );
}
