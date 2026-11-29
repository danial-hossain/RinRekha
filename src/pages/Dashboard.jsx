import { useState } from "react";
import { Link } from "react-router-dom";
import {
  activeLoansByBorrower,
  applications,
  bnDigits,
  categories,
  categoryBn,
  initialRepaymentsByBorrower,
  money,
  scenarios,
  shocks,
  statusBn,
} from "../data.js";
import { STAFF } from "../data/people.js";
import { Badge, Icon, Modal, SafeLine } from "../components.jsx";
import { BranchPulse } from "../immersive.jsx";
import {
  evaluateRepaymentSignals,
  normalizeRepaymentEntry,
} from "../lib/repaymentSignals.js";
const useWords = (language) => (bn, en) => (language === "bn" ? bn : en);
export function ApplicationQueue({
  language = "en",
  repaymentsByBorrower = initialRepaymentsByBorrower,
  applicationsList = applications,
  recentAddedId = null,
}) {
  const t = useWords(language),
    bn = language === "bn";
  const [search, setSearch] = useState(""),
    [category, setCategory] = useState("All assessments"),
    [quick, setQuick] = useState(null),
    [expanded, setExpanded] = useState(null);
  const rows = applicationsList.filter(
    (a) =>
      (category === "All assessments" || a.category === category) &&
      `${a.name} ${a.nameBn} ${a.id} ${a.place} ${a.placeBn}`
        .toLowerCase()
        .includes(search.toLowerCase()),
  );
  const name = (a) => (bn ? a.nameBn : a.name);
  const cat = (c) => (bn ? categoryBn[c] : c);
  const status = (s) => (bn ? statusBn[s] : s);
  return (
    <section className="queue">
      <div className="queue-heading">
        <div>
          <p className="eyebrow">
            {t("একবারে একটি পরিবার", "One household at a time")}
          </p>
          <h2>
            {t("পর্যালোচনার আবেদন", "Applications to review")}{" "}
            <span className="count">{t("০৮", "08")}</span>
          </h2>
        </div>
        <div className="queue-controls">
          <label className="search">
            <Icon name="search" size={18} />
            <input
              aria-label={t("নমুনা আবেদন খুঁজুন", "Search sample applications")}
              placeholder={t(
                "নাম বা নমুনা আইডি খুঁজুন",
                "Search name or sample ID",
              )}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
          <select
            aria-label={t("মূল্যায়ন অনুযায়ী বাছাই", "Filter by assessment")}
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            <option value="All assessments">
              {t("সব মূল্যায়ন", "All assessments")}
            </option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {cat(c)}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="queue-columns">
        <span>{t("পরিবার", "Household")}</span>
        <span>{t("চাওয়া ঋণ", "Requested")}</span>
        <span>{t("ঋণরেখা", "Safe Line")}</span>
        <span>{t("প্রাথমিক মূল্যায়ন", "Provisional assessment")}</span>
        <span>{t("সংক্ষিপ্ত তথ্য", "Quick view")}</span>
      </div>
      {rows.map((a) => {
        const borrowerHistory = repaymentsByBorrower[a.id] || [];
        const repaymentSignals = evaluateRepaymentSignals(borrowerHistory);
        const activeLoan = activeLoansByBorrower[a.id];
        const isExistingBorrower = Boolean(a.existingBorrower || activeLoan);
        const last5 = [...borrowerHistory]
          .map(normalizeRepaymentEntry)
          .sort((x, y) => (x.dueDate || "").localeCompare(y.dueDate || ""))
          .slice(-5);
        const padded5 = [
          ...Array(Math.max(0, 5 - last5.length)).fill(null),
          ...last5,
        ];
        return (
          <div
            className={`queue-item ${recentAddedId === a.id ? "row-added-highlight" : ""}`}
            key={a.id}
          >
            <div className="application-row">
              <button
                className="borrower-name"
                aria-expanded={expanded === a.id}
                onClick={() => setExpanded(expanded === a.id ? null : a.id)}
              >
                <span className="avatar">{a.initials}</span>
                <span>
                  <b>
                    {name(a)}
                    <span
                      className={`applicant-type-tag ${isExistingBorrower ? "existing" : "new"}`}
                    >
                      {isExistingBorrower
                        ? t("বিদ্যমান ঋণগ্রহীতা", "Existing borrower")
                        : t("নতুন আবেদনকারী", "New applicant")}
                    </span>
                    {repaymentSignals.hasWarning && (
                      <span className="repayment-warning-badge">
                        <span
                          className={`signal-dot ${repaymentSignals.highestSeverity}`}
                          aria-hidden="true"
                        />
                        {t("কিস্তি সতর্কতা", "Repayment warning")}
                      </span>
                    )}
                  </b>
                  <small>
                    {a.id} ·{" "}
                    {a.lenders === null
                      ? t("ঋণদাতা অজানা", "Lenders unknown")
                      : bn
                        ? `${bnDigits(a.lenders)} জন পরিচিত ঋণদাতা`
                        : `${a.lenders} known ${a.lenders === 1 ? "lender" : "lenders"}`}
                  </small>
                </span>
              </button>
            <div className="request-amount">
              {money(a.amount, language)}
              <small>{status(a.status)}</small>
            </div>
            <div className="queue-safe">
              {a.capacity ? (
                <SafeLine
                  compact
                  existing={a.existing}
                  capacity={a.capacity}
                  scenario={a}
                />
              ) : (
                <span className="missing">
                  — {t("তথ্য প্রয়োজন", "Information needed")}
                </span>
              )}
            </div>
            <Badge category={a.category} label={cat(a.category)} />
            <button className="quiet-button" onClick={() => setQuick(a)}>
              {t("বিস্তারিত দেখুন", "View details")}
            </button>
          </div>
          {isExistingBorrower && activeLoan && (
            <div className="existing-borrower-strip">
              <span>
                {t("বিদ্যমান ঋণগ্রহীতা", "Existing borrower")} ·{" "}
                {t("চলতি ঋণ", "current loan")}:{" "}
                <b>{money(activeLoan.amount, language)}</b>,{" "}
                {t("পরিশোধ", "repayment")}:
              </span>
              <span className="rep-squares" aria-hidden="true">
                {padded5.map((entry, idx) => (
                  <span
                    key={entry ? entry.id : `empty-${idx}`}
                    className={`rep-sq ${entry ? entry.status : "empty"}`}
                  />
                ))}
              </span>
              <span className="fine">
                {repaymentSignals.hasWarning
                  ? t(
                      "সাম্প্রতিক কিস্তির সংকেত: বিলম্ব বাড়ছে, শেষ কিস্তি আংশিক",
                      "Recent repayment signals: delays rising, last instalment partial",
                    )
                  : t(
                      "শেষ ৫টি কিস্তিই সময়মতো পরিশোধিত",
                      "All last 5 instalments on time",
                    )}
              </span>
              <Link className="text-link" to={`/officer/collect/${a.id}`}>
                {t("কিস্তির ইতিহাস দেখুন", "View repayment history")}
              </Link>
            </div>
          )}
          {expanded === a.id && (
            <div className="expanded-row">
              <p>{bn ? a.noteBn : a.note}</p>
              <span>
                {bn ? a.occupationBn : a.occupation} ·{" "}
                {bn ? a.placeBn : a.place}
              </span>
              <button className="text-link" onClick={() => setQuick(a)}>
                {t("সংক্ষিপ্ত তথ্য খুলুন", "Open quick view")}
              </button>
            </div>
          )}
        </div>
        );
      })}
      {!rows.length && (
        <p className="empty-state" role="status">
          {t(
            "কোনো নমুনা আবেদন মেলেনি। অন্য নাম বা ধরন দিয়ে চেষ্টা করুন।",
            "No sample applications match. Try another name or category.",
          )}
        </p>
      )}
      <p className="fine queue-foot">
        {t(
          "নমুনা মূল্যায়নের ধরন মানুষের যাচাই প্রয়োজন। তথ্য না থাকা মানে ঝুঁকি নেই, এমন নয়।",
          "Provisional sample categories require human verification. Missing information never means zero risk.",
        )}
      </p>
      {quick && (
        <Modal
          className="detail-card"
          eyebrow={t(
            "নমুনা আবেদন · কাল্পনিক তথ্য",
            "Sample application · Fictional data",
          )}
          title={
            <>
              <span className="avatar large" aria-hidden="true">
                {quick.initials}
              </span>
              <span className="detail-name">
                {name(quick)}
                <small lang={language}>
                  {quick.id} · {bn ? quick.occupationBn : quick.occupation} ·{" "}
                  {bn ? quick.placeBn : quick.place}
                </small>
              </span>
            </>
          }
          close={() => setQuick(null)}
        >
          <div className="detail-badge">
            <Badge category={quick.category} label={cat(quick.category)} />
          </div>
          <dl className="detail-stats" lang={language}>
            <div>
              <dt>{t("চাওয়া ঋণ", "Requested loan")}</dt>
              <dd>{money(quick.amount, language)}</dd>
            </div>
            <div>
              <dt>{t("পরিচিত সক্রিয় ঋণদাতা", "Known active lenders")}</dt>
              <dd>
                {quick.lenders === null
                  ? t("অজানা", "Unknown")
                  : bn
                    ? bnDigits(quick.lenders)
                    : quick.lenders}
              </dd>
            </div>
            <div>
              <dt>{t("অবস্থা", "Status")}</dt>
              <dd className="detail-status">{status(quick.status)}</dd>
            </div>
          </dl>
          <blockquote className="detail-note" lang={language}>
            {bn ? quick.noteBn : quick.note}
          </blockquote>
          {quick.capacity ? (
            <div className="detail-safe">
              <p className="detail-label">
                {t(
                  "মাসিক কিস্তি বনাম ঋণরেখা",
                  "Monthly instalments vs Safe Line",
                )}
              </p>
              <SafeLine
                compact
                scenario={quick}
                existing={quick.existing}
                capacity={quick.capacity}
              />
            </div>
          ) : (
            <p className="notice" lang={language}>
              {t(
                "সিদ্ধান্তের আগে যাচাই করুন। জরুরি তথ্য নেই।",
                "Verify before deciding. Essential information is missing.",
              )}
            </p>
          )}
          {quick.id === "RB-2041" ||
          quick.id === "RB-2063" ||
          quick.incomeEvidenceSummary?.hasEvidence ? (
            <Link
              className="button primary full"
              to={`/result/${quick.id}`}
              onClick={() => setQuick(null)}
            >
              {t("পরিবারের মূল্যায়ন দেখুন", "Explore household assessment")}
            </Link>
          ) : (
            <p className="fine detail-foot" lang={language}>
              {t(
                "শুধু সংক্ষিপ্ত কাল্পনিক প্রোফাইল। পুরো আর্থিক গল্পটি রহিমা বেগমের উদাহরণে দেখানো হয়েছে।",
                "Summary-only fictional profile. The complete financial story is demonstrated with Rahima Begum.",
              )}
            </p>
          )}
        </Modal>
      )}
    </section>
  );
}
function ShockScenarios({ language }) {
  const t = useWords(language);
  const groups = [
    ["natural", t("প্রাকৃতিক দুর্যোগ", "Natural hazards")],
    ["other", t("অন্যান্য পারিবারিক সংকট", "Other household shocks")],
  ];
  return (
    <section className="climate-notice shock-notice">
      <Icon name="water" />
      <div className="shock-notice-body">
        <p>
          <b>{t("নমুনা সংকট পরিস্থিতি।", "Simulated shock scenarios.")}</b>{" "}
          {t(
            "মৌসুমি বা অনিশ্চিত আয়ের পরিবারে বাড়তি পর্যালোচনা লাগতে পারে। একটি বেছে নিয়ে রহিমার মাসে এর প্রভাব দেখুন।",
            "Households with seasonal or uncertain income may need extra review. Pick one to see its effect on Rahima’s month.",
          )}
        </p>
        {groups.map(([group, title]) => (
          <div className="shock-group" key={group}>
            <span className="shock-group-title">{title}</span>
            <div className="shock-chips">
              {shocks
                .filter((s) => s.group === group)
                .map((s) => (
                  <Link
                    key={s.id}
                    className={`shock-chip ${group}`}
                    to={`/result/RB-2041?shock=${s.id}#time-machine`}
                  >
                    <Icon name={s.icon} size={16} />
                    {t(s.bn, s.en)}
                  </Link>
                ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
export default function Dashboard({
  listOnly = false,
  hardship,
  language = "en",
  repaymentsByBorrower = initialRepaymentsByBorrower,
  applicationsList = applications,
  earlyHardshipCases = [],
  otherLoanPressureIds = [],
  recentAddedId = null,
}) {
  const t = useWords(language),
    bn = language === "bn";
  return (
    <div className="page workspace" lang={language}>
      <div className="workspace-meta">
        <span>
          {t("কাজীপুর শাখা", "Kazipur branch")}{" "}
          <span className="separator">/</span>{" "}
          {t("কর্মকর্তার কর্মক্ষেত্র", "Officer workspace")}
        </span>
        <span>
          {t("নমুনা দিন · ৩০ নভেম্বর ২০২৬", "Sample day · 30 November 2026")}
          {" · "}
          {t("কাল্পনিক নমুনা তথ্য", "Fictional sample data")}
        </span>
      </div>
      <header className="page-heading">
        <div>
          <p className="eyebrow">
            {listOnly
              ? t("আবেদনের তালিকা", "Application queue")
              : t(`শুভ সকাল, ${STAFF.officer.firstNameBn}`, `Good morning, ${STAFF.officer.firstName}`)}
          </p>
          <h1>
            {listOnly ? (
              bn ? (
                <>
                  প্রতিটি আবেদন।
                  <br />
                  পেছনে একটি পরিবার।
                </>
              ) : (
                <>
                  Every application.
                  <br />A household behind it.
                </>
              )
            ) : bn ? (
              <>
                ভালো সিদ্ধান্ত।
                <br />
                <span>শক্তিশালী পরিবার।</span>
              </>
            ) : (
              <>
                Better decisions.
                <br />
                <span>Stronger households.</span>
              </>
            )}
          </h1>
          <p>
            {bn ? (
              <>
                পর্যালোচনার জন্য <b>৮টি কাল্পনিক আবেদন</b> অপেক্ষা করছে।
                <br />
                যে পরিবারকে আরও কাছ থেকে দেখা দরকার, সেখান থেকে শুরু করুন।
              </>
            ) : (
              <>
                You have <b>8 fictional applications</b> waiting for review.
                <br />
                Start with the household that needs a closer look.
              </>
            )}
          </p>
        </div>
        <Link
          className={listOnly ? "button primary" : "button secondary"}
          to="/applications/new"
        >
          <Icon name="plus" size={18} />
          {t("নতুন মূল্যায়ন", "New assessment")}
        </Link>
      </header>
      {recentAddedId && (
        <div className="repayments-toast" role="status" aria-live="polite">
          <Icon name="check" size={18} />
          <span>{t("আবেদনের তালিকায় যোগ হয়েছে", "Added to applications")}</span>
        </div>
      )}
      <BranchPulse hardship={hardship} language={language} />
      {!listOnly && (
        <section className="priority-panel">
          <div className="priority-content">
            <p className="eyebrow">
              <span className="attention-dot" aria-hidden="true" />{" "}
              {t("অগ্রাধিকার আবেদন", "Priority application")}{" "}
              <span className="separator">/</span> RB-2041
            </p>
            <div className="priority-person">
              <span className="avatar large">RB</span>
              <div>
                <h2>{t("রহিমা বেগম", "Rahima Begum")}</h2>
                <p className="muted">
                  {t(
                    "ক্ষুদ্র ব্যবসায়ী · কাজীপুর, সিরাজগঞ্জ",
                    "Small business owner · Kazipur, Sirajganj",
                  )}
                </p>
              </div>
            </div>
            <div className="priority-facts">
              <div>
                <span>{t("চাওয়া ঋণ", "Requested loan")}</span>
                <strong>{money(40000, language)}</strong>
              </div>
              <div>
                <span>{t("পরিচিত সক্রিয় ঋণদাতা", "Known active lenders")}</span>
                <strong>
                  {t("০৪", "04")} <small>{t("জন", "lenders")}</small>
                </strong>
              </div>
            </div>
            <p className="priority-note">
              {t(
                "সময়মতো কিস্তি দেওয়া গল্পের অর্ধেক মাত্র। চাওয়া কিস্তি দিলে তাঁর সংসারের জরুরি খরচে চাপ পড়ে।",
                "On-time repayments tell only half the story. Her requested instalment leaves essential needs under pressure.",
              )}
            </p>
            <Link className="button primary" to="/result/RB-2041">
              {t("আবেদন পর্যালোচনা করুন", "Review application")}
            </Link>
          </div>
          <div className="priority-visual">
            <div className="visual-title">
              <span className="eyebrow">
                {t("পরিবারের সামর্থ্যের চিত্র", "Household capacity snapshot")}
              </span>
              <Badge
                category="Distress-driven"
                label={bn ? categoryBn["Distress-driven"] : undefined}
              />
            </div>
            <div className="capacity-statement">
              <span>{t("ঋণরেখার বাইরে", "Beyond the Safe Line")}</span>
              <strong>
                {money(1333, language)}
                <span>{t("/মাস", "/month")}</span>
              </strong>
              <p>
                {bn ? (
                  "প্রস্তাবিত মাসিক মূল কিস্তি আনুমানিক অতিরিক্ত পরিশোধ সামর্থ্যের চেয়ে বেশি।"
                ) : (
                  <>
                    The proposed monthly principal exceeds{" "}
                    <br className="desktop-break" />
                    estimated additional repayment capacity.
                  </>
                )}
              </p>
            </div>
            <SafeLine compact scenario={scenarios[0]} />
            <div className="snapshot-labels">
              <span>
                {t("বিদ্যমান + প্রস্তাবিত", "Existing + proposed")}
                <br />
                <b>{money(12333, language)}</b>
              </span>
              <span>
                {t("মোট কিস্তির সামর্থ্য", "Total instalment capacity")}
                <br />
                <b>{money(11000, language)}</b>
              </span>
            </div>
            <p className="fine">
              {t(
                "পূর্বনির্ধারিত নমুনা · সেবা মাশুল বাদে",
                "Predefined illustration · before service charges",
              )}
            </p>
          </div>
        </section>
      )}
      <ShockScenarios language={language} />
      {hardship && (
        <div className="notice">
          <Icon name="heart" />
          <div>
            <b>
              {t(
                "নমুনা কঠিন সময়ের অনুরোধ · রহিমা বেগম",
                "Sample hardship request · Rahima Begum",
              )}
            </b>
            <p>
              {t(
                "ঋণগ্রহীতা আর্থিক সহায়তা (SOS) অংশটি দেখেছেন। সহায়তা বা কিস্তি পরিবর্তন পর্যালোচনা করুন; কোনো বার্তা পাঠানো হয়নি।",
                "Borrower has explored Financial SOS. Review assistance or repayment changes; no message was sent.",
              )}
            </p>
          </div>
        </div>
      )}
      <details className="hardship-preview" open={earlyHardshipCases.length > 0}>
        <summary>
          {t(
            `নমুনা কঠিন সময়ের ইনবক্স · ${bnDigits(1 + earlyHardshipCases.length)}টি অনুরোধ`,
            `Sample hardship inbox · ${1 + earlyHardshipCases.length} request${earlyHardshipCases.length > 0 ? "s" : ""}`,
          )}
        </summary>
        {earlyHardshipCases.map((item) => (
          <p key={item.id}>
            <span className="repayment-warning-badge">
              {t("ঋণগ্রহীতা আগেভাগেই জানিয়েছেন", "Raised early by borrower")}
            </span>{" "}
            {bn ? item.borrowerNameBn : item.borrowerName} ({item.borrowerId}) ·{" "}
            {item.reason} · {item.expectedDate}
            {item.note ? ` · ${item.note}` : ""}
          </p>
        ))}
        <p>
          {t(
            "রহিমা বেগম · আয় কমে গেছে · কর্মকর্তার পর্যালোচনা বাকি। ঋণ পুনর্বিন্যাস ও প্রাতিষ্ঠানিক সহায়তা বিবেচনা করুন। সহায়তা নিশ্চিত নয়।",
            "Rahima Begum · Income has fallen · Officer review pending. Explore restructuring and institutional assistance. Relief is not guaranteed.",
          )}
        </p>
      </details>
      {otherLoanPressureIds.length > 0 && (
        <div className="notice" role="status">
          <Icon name="info" />
          <p>
            {t(
              `অন্য ঋণের চাপ চিহ্নিত: ${otherLoanPressureIds.join(", ")} — পুরোনো ঋণ শোধ করতে নতুন ঋণ এড়িয়ে চলুন।`,
              `Pressure from other loans flagged: ${otherLoanPressureIds.join(", ")} — avoid new loans to repay old ones.`,
            )}
          </p>
        </div>
      )}
      <ApplicationQueue
        language={language}
        repaymentsByBorrower={repaymentsByBorrower}
        applicationsList={applicationsList}
        recentAddedId={recentAddedId}
      />
    </div>
  );
}
