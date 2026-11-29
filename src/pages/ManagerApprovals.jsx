import { useState } from "react";
import { bnDigits, money } from "../data.js";
import { getPerson, STAFF } from "../data/people.js";
import { Icon } from "../components.jsx";

const useWords = (language) => (bn, en) => (language === "bn" ? bn : en);

export default function ManagerApprovals({
  language = "en",
  followupPlans = {},
  loanDecisions = [],
  auditLog = [],
  complaints = [],
  onApprovePlan,
  onSendBackPlan,
  onApproveLoanDecision,
  onSendBackLoanDecision,
  onUpdateComplaintStatus,
}) {
  const t = useWords(language);
  const bn = language === "bn";

  const [sendBackTarget, setSendBackTarget] = useState(null); // { kind: "plan"|"loan", id }
  const [comment, setComment] = useState("");
  const [commentError, setCommentError] = useState("");

  const pendingPlans = Object.values(followupPlans).filter(
    (p) => p.status === "awaiting_approval",
  );
  const pendingLoans = loanDecisions.filter(
    (d) => d.status === "awaiting_approval",
  );

  function submitSendBack(e) {
    e.preventDefault();
    if (!comment.trim()) {
      setCommentError(
        t(
          "ফেরত পাঠানোর কারণ লিখুন।",
          "Please enter a comment before sending back.",
        ),
      );
      return;
    }
    if (sendBackTarget.kind === "plan" && onSendBackPlan) {
      onSendBackPlan(sendBackTarget.id, comment.trim());
    } else if (sendBackTarget.kind === "loan" && onSendBackLoanDecision) {
      onSendBackLoanDecision(sendBackTarget.id, comment.trim());
    }
    setSendBackTarget(null);
    setComment("");
    setCommentError("");
  }

  return (
    <div className="page repayments-page" lang={language}>
      <div className="repayments-header">
        <div>
          <p className="eyebrow">
            {bn
              ? `${STAFF.manager.roleBn} · ${STAFF.manager.nameBn}`
              : `${STAFF.manager.roleEn} · ${STAFF.manager.name}`}
          </p>
          <h1>{t("অনুমোদনের তালিকা", "Approvals queue")}</h1>
        </div>
        <span className="sample-pill">
          {t("কাল্পনিক নমুনা তথ্য", "Fictional sample data")}
        </span>
      </div>

      <section
        className="repayments-form-card"
        aria-labelledby="pending-approvals-title"
      >
        <div className="history-head">
          <h2 id="pending-approvals-title">
            {t("অপেক্ষমান প্রস্তাবসমূহ", "Pending approvals")}
          </h2>
          <span className="fine">
            {bn
              ? bnDigits(pendingPlans.length + pendingLoans.length)
              : pendingPlans.length + pendingLoans.length}{" "}
            {t("টি প্রস্তাব", "items")}
          </span>
        </div>

        {pendingPlans.length === 0 && pendingLoans.length === 0 ? (
          <p className="fine">
            {t(
              "এই মুহূর্তে কোনো প্রস্তাব অনুমোদনের অপেক্ষায় নেই।",
              "No items are currently awaiting approval.",
            )}
          </p>
        ) : (
          <div className="approvals-stack">
            {pendingPlans.map((plan) => {
              const person = getPerson(plan.borrowerId);
              const isSendingBack =
                sendBackTarget?.kind === "plan" &&
                sendBackTarget?.id === plan.borrowerId;
              return (
                <article key={plan.borrowerId} className="approval-card">
                  <div className="history-head">
                    <div>
                      <strong>
                        {bn ? person.nameBn : person.name} ({plan.borrowerId})
                      </strong>
                      <p className="fine">
                        {t("ফলো-আপ পুনর্গঠন প্রস্তাব", "Follow-up restructuring")}
                        {" · "}
                        {bn ? plan.optionBn : plan.optionEn}
                      </p>
                    </div>
                    <span className="badge warn">
                      {t("অনুমোদন প্রয়োজন", "Approval level")}:{" "}
                      {bn
                        ? plan.approvalRole?.bn || STAFF.manager.roleBn
                        : plan.approvalRole?.en || STAFF.manager.roleEn}
                    </span>
                  </div>

                  <dl className="repayments-summary-stats">
                    <div>
                      <dt>{t("পরিবর্তন", "What changes")}</dt>
                      <dd>
                        {money(plan.oldMonthly, language)} →{" "}
                        {plan.newMonthly > 0
                          ? `${money(plan.newMonthly, language)} (${bn ? bnDigits(plan.months) : plan.months} ${t("মাস", "mo")})`
                          : t("ব্যবস্থাপনা পর্যালোচনা", "Management review")}
                      </dd>
                    </div>
                    <div>
                      <dt>{t("নিরাপদ সীমা যাচাই", "Safe-line check")}</dt>
                      <dd>
                        {plan.safeLineOk === false
                          ? t("সীমার বাইরে", "Beyond Safe Line")
                          : t("সীমার ভেতরে", "Within Safe Line")}
                      </dd>
                    </div>
                    <div>
                      <dt>{t("কর্মকর্তার নোট", "Officer note")}</dt>
                      <dd>
                        {plan.officerNote ||
                          t(
                            "মৌখিক সম্মতি নথিভুক্ত হয়েছে।",
                            "Verbal consent recorded.",
                          )}
                      </dd>
                    </div>
                  </dl>

                  {isSendingBack ? (
                    <form className="repayments-form" onSubmit={submitSendBack}>
                      <div className="field">
                        <label htmlFor={`sb-plan-${plan.borrowerId}`}>
                          {t("মন্তব্য", "Comment for officer")}
                        </label>
                        <input
                          id={`sb-plan-${plan.borrowerId}`}
                          type="text"
                          value={comment}
                          onChange={(e) => setComment(e.target.value)}
                        />
                        {commentError && (
                          <p className="field-error" role="alert">
                            {commentError}
                          </p>
                        )}
                      </div>
                      <div className="repayments-form-actions">
                        <button type="submit" className="button primary">
                          {t("ফেরত পাঠান", "Confirm send back")}
                        </button>
                        <button
                          type="button"
                          className="button secondary"
                          onClick={() => {
                            setSendBackTarget(null);
                            setCommentError("");
                          }}
                        >
                          {t("বাতিল", "Cancel")}
                        </button>
                      </div>
                    </form>
                  ) : (
                    <div className="repayments-form-actions">
                      <button
                        type="button"
                        className="button primary"
                        onClick={() =>
                          onApprovePlan && onApprovePlan(plan.borrowerId, plan)
                        }
                      >
                        {t("অনুমোদন করুন", "Approve")}
                      </button>
                      <button
                        type="button"
                        className="button secondary"
                        onClick={() => {
                          setSendBackTarget({
                            kind: "plan",
                            id: plan.borrowerId,
                          });
                          setComment("");
                          setCommentError("");
                        }}
                      >
                        {t("মন্তব্যসহ ফেরত পাঠান", "Send back with comment")}
                      </button>
                    </div>
                  )}
                </article>
              );
            })}

            {pendingLoans.map((dec) => {
              const person = getPerson(dec.borrowerId);
              const isSendingBack =
                sendBackTarget?.kind === "loan" &&
                sendBackTarget?.id === dec.id;
              return (
                <article key={dec.id} className="approval-card">
                  <div className="history-head">
                    <div>
                      <strong>
                        {bn ? person.nameBn : person.name} ({dec.borrowerId})
                      </strong>
                      <p className="fine">
                        {t(
                          "সংশোধিত ঋণের সিদ্ধান্ত",
                          "Modified loan decision from Applications",
                        )}
                      </p>
                    </div>
                    <span className="badge warn">
                      {t("অনুমোদন প্রয়োজন", "Approval level")}:{" "}
                      {bn ? STAFF.manager.roleBn : STAFF.manager.roleEn}
                    </span>
                  </div>

                  <dl className="repayments-summary-stats">
                    <div>
                      <dt>{t("পরিবর্তন", "What changes")}</dt>
                      <dd>
                        {money(dec.oldAmount, language)} (
                        {money(dec.oldMonthly, language)}/{t("মাস", "mo")}) →{" "}
                        {money(dec.newAmount, language)} (
                        {money(dec.newMonthly, language)}/{t("মাস", "mo")} ·{" "}
                        {bn ? bnDigits(dec.months) : dec.months}{" "}
                        {t("মাস", "mo")})
                      </dd>
                    </div>
                    <div>
                      <dt>{t("নিরাপদ সীমা যাচাই", "Safe-line check")}</dt>
                      <dd>
                        {dec.withinSafeLine
                          ? t("সীমার ভেতরে", "Within Safe Line")
                          : t("সীমার বাইরে", "Beyond Safe Line")}
                      </dd>
                    </div>
                    <div>
                      <dt>{t("কর্মকর্তার নোট", "Officer note")}</dt>
                      <dd>{bn ? dec.noteBn : dec.noteEn}</dd>
                    </div>
                  </dl>

                  {isSendingBack ? (
                    <form className="repayments-form" onSubmit={submitSendBack}>
                      <div className="field">
                        <label htmlFor={`sb-loan-${dec.id}`}>
                          {t("মন্তব্য", "Comment for officer")}
                        </label>
                        <input
                          id={`sb-loan-${dec.id}`}
                          type="text"
                          value={comment}
                          onChange={(e) => setComment(e.target.value)}
                        />
                        {commentError && (
                          <p className="field-error" role="alert">
                            {commentError}
                          </p>
                        )}
                      </div>
                      <div className="repayments-form-actions">
                        <button type="submit" className="button primary">
                          {t("ফেরত পাঠান", "Confirm send back")}
                        </button>
                        <button
                          type="button"
                          className="button secondary"
                          onClick={() => {
                            setSendBackTarget(null);
                            setCommentError("");
                          }}
                        >
                          {t("বাতিল", "Cancel")}
                        </button>
                      </div>
                    </form>
                  ) : (
                    <div className="repayments-form-actions">
                      <button
                        type="button"
                        className="button primary"
                        onClick={() =>
                          onApproveLoanDecision && onApproveLoanDecision(dec.id)
                        }
                      >
                        {t("অনুমোদন করুন", "Approve")}
                      </button>
                      <button
                        type="button"
                        className="button secondary"
                        onClick={() => {
                          setSendBackTarget({ kind: "loan", id: dec.id });
                          setComment("");
                          setCommentError("");
                        }}
                      >
                        {t("মন্তব্যসহ ফেরত পাঠান", "Send back with comment")}
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>

      <section className="repayments-history-card" aria-labelledby="complaints-title">
        <h2 id="complaints-title">
          {t("ঋণগ্রহীতার অভিযোগ (শুধু শাখা ব্যবস্থাপক)", "Borrower complaints (Branch manager only)")}
        </h2>
        {complaints.length === 0 ? (
          <p className="fine">
            {t("এখনো কোনো অভিযোগ নেই।", "No complaints submitted.")}
          </p>
        ) : (
          <ul className="waiting-list">
            {complaints.map((c) => {
              const person = getPerson(c.borrowerId);
              const statusBn =
                c.status === "Resolved"
                  ? "সমাধান হয়েছে"
                  : c.status === "In review"
                    ? "পর্যালোচনাধীন"
                    : "গৃহীত";
              return (
                <li key={c.id} className="waiting-row">
                  <div>
                    <strong>{bn ? person.nameBn : person.name}</strong> ({c.borrowerId}) ·{" "}
                    <span className="badge neutral">
                      {bn ? c.category : c.categoryEn}
                    </span>{" "}
                    <span
                      className={`badge ${
                        c.status === "Resolved"
                          ? "good"
                          : c.status === "In review"
                            ? "warn"
                            : "neutral"
                      }`}
                    >
                      {bn ? statusBn : c.status}
                    </span>
                    {c.note && <p className="fine">{c.note}</p>}
                  </div>
                  <div className="repayments-form-actions">
                    {c.status === "Received" && (
                      <button
                        type="button"
                        className="quiet-button"
                        onClick={() =>
                          onUpdateComplaintStatus &&
                          onUpdateComplaintStatus(c.id, "In review")
                        }
                      >
                        {t("পর্যালোচনায় নিন", "In review")}
                      </button>
                    )}
                    {c.status !== "Resolved" && (
                      <button
                        type="button"
                        className="button primary"
                        onClick={() =>
                          onUpdateComplaintStatus &&
                          onUpdateComplaintStatus(c.id, "Resolved")
                        }
                      >
                        {t("সমাধান হয়েছে", "Resolved")}
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="repayments-history-card" aria-labelledby="audit-title">
        <h2 id="audit-title">{t("নিরীক্ষা লগ", "Audit log")}</h2>
        {auditLog.length === 0 ? (
          <p className="fine">
            {t("এখনো কোনো সিদ্ধান্ত নথিভুক্ত হয়নি।", "No decisions logged yet.")}
          </p>
        ) : (
          <ul className="passbook-entries">
            {auditLog.map((entry) => (
              <li key={entry.id}>
                <span>
                  <Icon name="check" size={14} /> <strong>{entry.who}</strong> ·{" "}
                  {bn ? bnDigits(entry.when) : entry.when}
                </span>
                <span>{entry.change}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
