import { Link } from "react-router-dom";
import {
  bnDigits,
  initialTodaysDueList,
} from "../data.js";
import { getPerson } from "../data/people.js";
import { Icon } from "../components.jsx";
import { SceneHero } from "../immersive.jsx";

const useWords = (language) => (bn, en) => (language === "bn" ? bn : en);

export default function HardshipInbox({
  language = "en",
  earlyHardshipCases = [],
  dueList = initialTodaysDueList,
  followupPlans = {},
  hardship = false,
  complaints = [],
}) {
  const t = useWords(language);
  const bn = language === "bn";

  const couldntPayRows = dueList.filter(
    (r) =>
      r.status === "partial" ||
      (r.status === "pending" &&
        (r.pendingOutcome === "couldnt_pay" || r.pendingOutcome === "absent")),
  );

  const pendingApprovals = Object.entries(followupPlans).filter(
    ([, plan]) => plan.status === "awaiting_approval",
  );

  return (
    <div className="page repayments-page" lang={language}>
      <SceneHero
        mood="storm"
        tagline={t("আগে কথা বলুন। মন দিয়ে শুনুন।", "Speak early. Listen first.")}
      >
        <div>
          <Link className="back-link" to="/workspace">
            ← {t("কর্মক্ষেত্রে ফিরুন", "Back to workspace")}
          </Link>
          <p className="eyebrow">
            {t("কর্মক্ষেত্র · কঠিন সময়ের ইনবক্স", "Officer Workspace · Hardship inbox")}
          </p>
          <h1>{t("সহায়তা ও ফলো-আপ ইনবক্স", "Hardship & follow-up inbox")}</h1>
        </div>
        <span className="sample-pill">
          {t("কাল্পনিক নমুনা তথ্য", "Fictional sample data")}
        </span>
      </SceneHero>

      <section className="repayments-form-card" aria-labelledby="early-title">
        <h2 id="early-title">
          {t("আগাম সহায়তার অনুরোধ", "Raised early by borrower")}
        </h2>
        {earlyHardshipCases.length === 0 && !hardship && complaints.length === 0 ? (
          <p className="fine">
            {t("কোনো আগাম অনুরোধ নেই।", "No early hardship requests.")}
          </p>
        ) : (
          <ul className="waiting-list">
            {earlyHardshipCases.map((eh) => (
              <li key={eh.id} className="waiting-row">
                <div>
                  <span className="repayment-warning-badge">
                    {eh.caseType === "cannot_pay"
                      ? t("কিস্তি দিতে পারছি না", "Cannot pay")
                      : t("ঋণগ্রহীতা আগেভাগেই জানিয়েছেন", "Raised early by borrower")}
                  </span>{" "}
                  <strong>{bn ? eh.borrowerNameBn : eh.borrowerName}</strong> (
                  {eh.borrowerId}) · {eh.reason} ·{" "}
                  {bn ? bnDigits(eh.expectedDate) : eh.expectedDate}
                </div>
                <Link
                  className="quiet-button"
                  to={`/officer/followup/${eh.borrowerId}`}
                >
                  {t("কেস খুলুন", "Open case")}
                </Link>
              </li>
            ))}
            {hardship && (
              <li className="waiting-row">
                <span>
                  {(() => {
                    const demoPerson = getPerson("RB-2041");
                    return t(
                      `${demoPerson.nameBn} (${demoPerson.id}) · আর্থিক সহায়তা (SOS) দেখেছেন`,
                      `${demoPerson.name} (${demoPerson.id}) · Borrower has explored Financial SOS`,
                    );
                  })()}
                </span>
                <Link className="quiet-button" to="/officer/followup/RB-2041">
                  {t("কেস খুলুন", "Open case")}
                </Link>
              </li>
            )}
            {complaints.map((c) => {
              const person = getPerson(c.borrowerId);
              return (
                <li key={c.id} className="waiting-row">
                  <span>
                    {bn ? person.nameBn : person.name} ({c.borrowerId}) ·{" "}
                    {t(
                      "অভিযোগ · শাখা ব্যবস্থাপকের কাছে পাঠানো হয়েছে",
                      "Complaint · forwarded to branch manager",
                    )}{" "}
                    ({bn ? c.category : c.categoryEn})
                    {c.note ? ` — ${c.note}` : ""}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="repayments-form-card" aria-labelledby="couldnt-title">
        <h2 id="couldnt-title">
          {t("কিস্তি দিতে পারেননি / আংশিক", "Couldn't pay & partial cases")}
        </h2>
        <ul className="waiting-list">
          {couldntPayRows.map((row) => {
            const label =
              row.status === "partial"
                ? t("আংশিক", "Partial")
                : row.pendingOutcome === "couldnt_pay"
                  ? t("দিতে পারেননি", "Couldn't pay")
                  : t("অনুপস্থিত", "Absent");
            return (
              <li key={row.id} className="waiting-row">
                <span>
                  <Icon name="info" size={16} />{" "}
                  <strong>{bn ? row.nameBn : row.name}</strong> ({row.id}) ·{" "}
                  {label}
                </span>
                <Link
                  className="quiet-button"
                  to={`/officer/followup/${row.id}`}
                >
                  {t("ফলো-আপ", "Follow up")}
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="repayments-form-card" aria-labelledby="approvals-title">
        <h2 id="approvals-title">
          {t("অনুমোদনের অপেক্ষায়", "Approvals pending")}
        </h2>
        {pendingApprovals.length === 0 ? (
          <p className="fine">
            {t(
              "কোনো প্রস্তাব অনুমোদনের অপেক্ষায় নেই।",
              "No restructuring proposals awaiting approval.",
            )}
          </p>
        ) : (
          <ul className="waiting-list">
            {pendingApprovals.map(([bId, plan]) => (
              <li key={bId} className="waiting-row">
                <span>
                  <strong>{bId}</strong> · {bn ? plan.optionBn : plan.optionEn}
                </span>
                <Link className="quiet-button" to={`/officer/followup/${bId}`}>
                  {t("পর্যালোচনা", "Review")}
                </Link>
              </li>
            ))}
            {complaints.map((c) => {
              const person = getPerson(c.borrowerId);
              return (
                <li key={c.id} className="waiting-row">
                  <span>
                    {bn ? person.nameBn : person.name} ({c.borrowerId}) ·{" "}
                    {t(
                      "অভিযোগ · শাখা ব্যবস্থাপকের কাছে পাঠানো হয়েছে",
                      "Complaint · forwarded to branch manager",
                    )}{" "}
                    ({bn ? c.category : c.categoryEn})
                    {c.note ? ` — ${c.note}` : ""}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
