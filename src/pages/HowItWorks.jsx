import { Link } from "react-router-dom";
import { bnDigits, money } from "../data.js";
import { Icon } from "../components.jsx";
import SystemArchitecture from "../components/SystemArchitecture.jsx";

const useWords = (language) => (bn, en) => (language === "bn" ? bn : en);

const journeySteps = [
  {
    to: "/applications/new",
    icon: "plus",
    en: "New assessment",
    bn: "নতুন মূল্যায়ন",
  },
  {
    to: "/result/RB-2041",
    icon: "line",
    en: "Safe line decision",
    bn: "নিরাপদ সীমা সিদ্ধান্ত",
  },
  {
    to: "/applications",
    icon: "check",
    en: "Loan approved",
    bn: "ঋণ অনুমোদিত",
  },
  {
    to: "/officer/collect",
    icon: "calendar",
    en: "Meeting collection & warning signals",
    bn: "সভায় কিস্তি সংগ্রহ ও সতর্কতা",
  },
  {
    to: "/officer/followup/RB-2041",
    icon: "shield",
    en: "Follow-up & restructuring",
    bn: "ফলো-আপ ও পুনর্গঠন",
  },
];

const dataInputs = [
  { en: "Repayment history", bn: "কিস্তি পরিশোধের ইতিহাস" },
  { en: "Today's due list", bn: "আজকের নির্ধারিত তালিকা" },
  { en: "All loans and lenders", bn: "সব ঋণ ও ঋণদাতা" },
  { en: "Household income and expenses", bn: "পরিবারের আয় ও খরচ" },
  { en: "Local shock dates", bn: "স্থানীয় দুর্যোগের তারিখ" },
  { en: "Payment channel", bn: "পরিশোধের মাধ্যম (নগদ / বিকাশ)" },
];

const engines = [
  {
    num: 1,
    en: "Repayment risk model (XGBoost)",
    bn: "কিস্তি ঝুঁকি মডেল (XGBoost)",
  },
  {
    num: 2,
    en: "Explainer (SHAP)",
    bn: "ব্যাখ্যাকারী (SHAP)",
  },
  {
    num: 3,
    en: "Group pattern detector",
    bn: "দলগত প্রবণতা শনাক্তকারী",
  },
  {
    num: 4,
    en: "Payment timing predictor",
    bn: "পরিশোধের সময় পূর্বাভাস",
  },
  {
    num: 5,
    en: "Safe line and policy rules (rules, not ML)",
    bn: "নিরাপদ সীমা ও নীতিমালা (নিয়ম-ভিত্তিক, ML নয়)",
  },
];

const outputs = [
  {
    tags: [1, 2, 5],
    en: "Signal per borrower",
    bn: "প্রতিটি ঋণগ্রহীতার সতর্কতা সংকেত",
  },
  {
    tags: [1, 5],
    en: "List order",
    bn: "তালিকার অগ্রাধিকার ক্রম",
  },
  {
    tags: [1, 4],
    en: "Expected collection",
    bn: "সম্ভাব্য সংগ্রহের পূর্বাভাস",
  },
  {
    tags: [1, 2, 3, 4],
    en: "Meeting brief",
    bn: "সভার সংক্ষিপ্তসার",
  },
  {
    tags: [1, 3, 5],
    en: "Suggested next step",
    bn: "প্রস্তাবিত পরবর্তী পদক্ষেপ",
  },
];

const dataSources = [
  {
    en: "Home Credit Default Risk (proxy for learning repayment patterns, incl. instalment timing)",
    bn: "হোম ক্রেডিট ডিফল্ট রিস্ক (কিস্তির সময় ও পরিশোধের ধরন শেখার প্রক্সি ডেটা)",
  },
  {
    en: "Bangladesh household statistics (BIDS, MRA, Bangladesh Bank) for calibration",
    bn: "ক্যালিব্রেশনের জন্য বাংলাদেশের পারিবারিক পরিসংখ্যান (BIDS, MRA, বাংলাদেশ ব্যাংক)",
  },
  {
    en: "Public climate and flood data",
    bn: "উন্মুক্ত জলবায়ু ও বন্যার তথ্য",
  },
  {
    en: "Alternative income evidence shared by the borrower with consent (sales notebook, mobile money summary, utility bills)",
    bn: "ঋণগ্রহীতার সম্মতিতে দেওয়া বিকল্প আয়ের প্রমাণ (বিক্রির খাতা, মোবাইল মানি সারাংশ, বিদ্যুৎ/মোবাইল বিল)",
  },
  {
    en: "Synthetic Bangladesh-style scenarios",
    bn: "বাংলাদেশের প্রেক্ষাপটে তৈরি কৃত্রিম নমুনা পরিস্থিতি",
  },
];

const safeguards = [
  {
    titleEn: "Consent",
    titleBn: "সম্মতি",
    descEn: "Borrower consent before any assessment or verification.",
    descBn: "যেকোনো মূল্যায়ন বা যাচাইয়ের আগে ঋণগ্রহীতার সম্মতি।",
  },
  {
    titleEn: "Privacy",
    titleBn: "গোপনীয়তা",
    descEn:
      "Photo matching only within today's group; photos are never stored.",
    descBn: "ছবি শুধু আজকের দলের মধ্যে মিলিয়ে দেখা হয়; কোনো ছবি সংরক্ষণ হয় না।",
  },
  {
    titleEn: "Fairness",
    titleBn: "ন্যায্যতা",
    descEn: "Climate risk never causes rejection, only safer terms.",
    descBn: "জলবায়ু ঝুঁকিতে কখনোই ঋণ বাতিল হয় না, শুধু নিরাপদ শর্ত খোঁজা হয়।",
  },
  {
    titleEn: "Missing-data warnings",
    titleBn: "অসম্পূর্ণ তথ্যের সতর্কতা",
    descEn: "Missing data never means zero risk.",
    descBn: "তথ্য না থাকা মানে ঝুঁকি শূন্য—এমন নয়।",
  },
  {
    titleEn: "Human review",
    titleBn: "মানুষের পর্যালোচনা",
    descEn: "Officer and manager decide; every approval writes an audit log.",
    descBn: "কর্মকর্তা ও ব্যবস্থাপক চূড়ান্ত সিদ্ধান্ত নেন; প্রতিটি অনুমোদনের লগ থাকে।",
  },
];

export default function HowItWorks({ language = "en" }) {
  const t = useWords(language);
  const bn = language === "bn";

  return (
    <div className="page how-page how-judges" lang={language}>
      <header className="how-hero">
        <p className="eyebrow">
          {t("বিচারকদের জন্য সারসংক্ষেপ", "Architecture & safeguards")}
        </p>
        <h1>{t("ঋণরেখা কীভাবে কাজ করে", "How RinRekha works")}</h1>
        <p className="lede">
          {t(
            "একই নিরাপদ সীমা—ঋণের আগে, কিস্তি আদায়ের সময় এবং পরিবার সংকটে পড়লে।",
            "One safe line, used before the loan, during repayment and when a household is in difficulty.",
          )}
        </p>
      </header>

      <SystemArchitecture language={language} />

      <section className="repayments-form-card" aria-labelledby="tech-title">
        <h2 id="tech-title">{t("আমাদের ব্যবহৃত প্রযুক্তি", "Technology we use")}</h2>
        <div className="plan-chips">
          {[
            ["React + Vite (frontend)", "React + Vite (ফ্রন্টএন্ড)"],
            ["FastAPI (API, build phase)", "FastAPI (API, বিল্ড পর্ব)"],
            ["Python", "Python"],
            ["XGBoost", "XGBoost"],
            ["SHAP", "SHAP"],
            [
              "Training data: Home Credit (proxy) + synthetic Bangladesh scenarios",
              "প্রশিক্ষণ ডেটা: Home Credit (প্রক্সি) + বাংলাদেশের কৃত্রিম পরিস্থিতি",
            ],
          ].map(([en, bnLabel]) => (
            <span key={en} className="badge neutral">
              {t(bnLabel, en)}
            </span>
          ))}
        </div>
      </section>

      {/* 2. The borrower journey */}
      <section className="repayments-form-card" aria-labelledby="journey-title">
        <h2 id="journey-title">
          {t("ঋণগ্রহীতার যাত্রাপথ", "The borrower journey")}
        </h2>
        <ol className="journey-strip">
          {journeySteps.map((step, i) => (
            <li key={step.to}>
              <Link to={step.to} className="journey-step-card">
                <span className="journey-step-icon">
                  <Icon name={step.icon} size={20} />
                </span>
                <span className="fine">
                  {bn ? bnDigits(i + 1) : i + 1}.
                </span>
                <strong>{bn ? step.bn : step.en}</strong>
              </Link>
            </li>
          ))}
        </ol>
      </section>

      {/* 3. The safe line */}
      <section className="repayments-form-card" aria-labelledby="safeline-title">
        <h2 id="safeline-title">{t("নিরাপদ সীমা", "The safe line")}</h2>
        <div className="formula-grid">
          <div className="formula-box">
            <p>
              <strong>
                {t(
                  "আয় − জরুরি খরচ − জরুরি তহবিল = কিস্তি দেওয়ার সামর্থ্য",
                  "Income − essential expenses − emergency buffer = repayment capacity",
                )}
              </strong>
            </p>
            <p className="fine">
              {money(25000, language)} − {money(12000, language)} −{" "}
              {money(2000, language)} = <b>{money(11000, language)}</b>
            </p>
          </div>
          <div className="formula-box">
            <p>
              <strong>
                {t(
                  "মোট সামর্থ্য − চলমান কিস্তি = নতুন কিস্তির জায়গা",
                  "Capacity − existing instalments = room for a new instalment",
                )}
              </strong>
            </p>
            <p className="fine">
              {money(11000, language)} − {money(9000, language)} ={" "}
              <b>{money(2000, language)}</b>
            </p>
          </div>
        </div>
      </section>

      {/* 4. Where AI helps */}
      <section className="repayments-form-card" aria-labelledby="ai-title">
        <h2 id="ai-title">{t("এআই কোথায় সাহায্য করে", "Where AI helps")}</h2>
        <div className="ai-flow-grid">
          <div className="ai-flow-col">
            <p className="eyebrow">{t("যে তথ্য পড়ে", "Data it reads")}</p>
            <ul className="ai-chip-list">
              {dataInputs.map((d) => (
                <li key={d.en}>{bn ? d.bn : d.en}</li>
              ))}
            </ul>
          </div>

          <div className="ai-flow-col">
            <p className="eyebrow">{t("যা বিশ্লেষণ করে", "What works on it")}</p>
            <ul className="ai-engine-list">
              {engines.map((eng) => (
                <li key={eng.num}>
                  <span className="engine-tag">
                    {bn ? bnDigits(eng.num) : eng.num}
                  </span>
                  <span>{bn ? eng.bn : eng.en}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="ai-flow-col">
            <p className="eyebrow">
              {t("কর্মকর্তা যা দেখেন", "What the officer sees")}
            </p>
            <ul className="ai-output-list">
              {outputs.map((out) => (
                <li key={out.en}>
                  <span>{bn ? out.bn : out.en}</span>
                  <span className="output-tags">
                    {out.tags.map((tag) => (
                      <span key={tag} className="engine-tag small">
                        {bn ? bnDigits(tag) : tag}
                      </span>
                    ))}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* 5. Data we use & 6. Safeguards */}
      <div className="how-two-col">
        <section className="repayments-form-card" aria-labelledby="data-title">
          <h2 id="data-title">{t("আমরা যে তথ্য ব্যবহার করি", "Data we use")}</h2>
          <ul className="how-bullet-list">
            {dataSources.map((src) => (
              <li key={src.en}>{bn ? src.bn : src.en}</li>
            ))}
          </ul>
        </section>

        <section
          className="repayments-form-card"
          aria-labelledby="safeguards-title"
        >
          <h2 id="safeguards-title">{t("সুরক্ষা ব্যবস্থা", "Safeguards")}</h2>
          <ul className="how-bullet-list">
            {safeguards.map((sg) => (
              <li key={sg.titleEn}>
                <strong>{bn ? sg.titleBn : sg.titleEn}:</strong>{" "}
                {bn ? sg.descBn : sg.descEn}
              </li>
            ))}
          </ul>
        </section>
      </div>

      {/* 7. Limits we are honest about */}
      <section className="notice" aria-labelledby="limits-title">
        <Icon name="info" size={20} />
        <div>
          <strong id="limits-title">
            {t("সীমাবদ্ধতা সম্পর্কে আমাদের স্পষ্ট অবস্থান", "Limits we are honest about")}
          </strong>
          <p>
            {t(
              "এই প্রোটোটাইপের ফলাফলগুলো সিমুলেটেড। যাচাইকৃত স্থানীয় পূর্বাভাসের জন্য অনুমোদিত প্রাতিষ্ঠানিক তথ্য প্রয়োজন। মডেলগুলো প্রতিযোগিতার বিল্ড ধাপে তৈরি করা হবে।",
              "Outputs in this prototype are simulated. Validated local prediction requires authorised institutional data. Models are built during the competition build phase.",
            )}
          </p>
        </div>
      </section>
    </div>
  );
}
