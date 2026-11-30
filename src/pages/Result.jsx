import { useState, useEffect } from "react";
import { Link, useParams, useLocation } from "react-router-dom";
import {
  activeLoansByBorrower,
  applications,
  household,
  initialRepaymentsByBorrower,
  studioScenarios as scenarios,
  loans,
  reasons,
  tk,
  incomeAllocation,
  shocks,
  shockMonth,
} from "../data.js";
import {
  evaluateRepaymentSignals,
  normalizeRepaymentEntry,
} from "../lib/repaymentSignals.js";
import {
  INITIAL_INCOME_EVIDENCE,
  summarizeIncomeEvidence,
} from "../lib/incomeEvidence.js";
import { computeSamplePricing } from "../lib/assessmentRules.js";
import {
  clearAnalysisSeen,
  computeRiskReading,
  hasSeenAnalysis,
  INITIAL_NOTEBOOK_ROWS,
  markAnalysisSeen,
  pickSuggestedOption,
} from "../lib/aiInsights.js";
import { STAFF } from "../data/people.js";
import {
  AnalysisSequence,
  Badge,
  Icon,
  InsightBadge,
  InsightCard,
  Modal,
  SafeLine,
  Section,
  Toggle,
} from "../components.jsx";
import { ChapterNav, RiverScene } from "../immersive.jsx";
const chapters = [
  ["story", "The month"],
  ["safe-line", "Safe Line"],
  ["xray", "X-Ray"],
  ["debts", "Debts"],
  ["evidence", "Evidence"],
  ["time-machine", "Time Machine"],
  ["alternatives", "Alternatives"],
  ["decision", "Decision"],
];
export function FinancialStory() {
  return (
    <Section
      id="story"
      eyebrow="Household financial story"
      title="Income comes in. Life comes first."
      sub="One fictional month. Every taka has somewhere to go."
    >
      <div className="financial-story">
        <div className="income-origin">
          <span>One month of net income</span>
          <strong>Tk 25,000</strong>
          <p>
            Before another loan, account for the costs that keep a household
            going.
          </p>
        </div>
        <div
          className="income-flow"
          role="img"
          aria-label="Tk 25,000 income: essentials Tk 12,000 (48%), existing instalments Tk 9,000 (36%), emergency buffer Tk 2,000 (8%), additional capacity Tk 2,000 (8%)."
        >
          {incomeAllocation.map((item) => (
            <div
              key={item.tone}
              className={`allocation-piece ${item.tone}`}
              style={{ flexBasis: `${item.share}%` }}
            >
              <span className="sr-only">
                {item.label}: {item.share}%
              </span>
            </div>
          ))}
        </div>
        <div className="income-breakdown">
          {incomeAllocation.map(({ label, value, share, tone }) => (
            <div key={label}>
              <span className={`legend-dot ${tone}`} />
              <span>
                {label}
                <small>{share}% of monthly net income</small>
              </span>
              <strong>{tk(value)}</strong>
            </div>
          ))}
        </div>
      </div>
      <div className="story-conclusion">
        <h3>
          Only <span>Tk 2,000</span> remains each month.
        </h3>
        <p>
          Estimated additional repayment capacity after essential expenses,
          existing instalments and an emergency buffer.
        </p>
      </div>
    </Section>
  );
}
export function SafeLineStudio({ selected, onSelect }) {
  const s = scenarios[selected];
  return (
    <Section
      id="safe-line"
      className="safe-studio"
      eyebrow="Safe Line Studio"
      title="A boundary worth protecting."
      sub="A loan should support a household, without taking away what it needs to live."
    >
      <div className="capacity-definitions">
        <div>
          <span>Total estimated instalment capacity</span>
          <b>
            Tk 11,000 <small>/ month</small>
          </b>
        </div>
        <div>
          <span>Available for an additional instalment</span>
          <b>
            {selected === 3 ? "Tk 4,000" : "Tk 2,000"} <small>/ month</small>
          </b>
        </div>
      </div>
      <Toggle
        label="Predefined loan scenarios"
        value={selected}
        onChange={onSelect}
        options={scenarios.map((x, i) => ({ label: x.name, value: i }))}
      />
      <div aria-live="polite">
        <div className="scenario-heading">
          <span>{s.terms || `${tk(s.amount)} over ${s.months} months`}</span>
          <span>
            {selected === 3
              ? "Discussion scenario · after grace period"
              : `Approx. ${tk(s.monthly)} monthly principal`}
          </span>
        </div>
        <SafeLine scenario={s} />
        {(() => {
          const dtiPct = Math.round((s.total / 25000) * 100);
          const dtiTone = dtiPct > 40 ? "bad" : dtiPct >= 30 ? "warn" : "neutral";
          const pricing = computeSamplePricing(s.amount, s.months);
          return (
            <>
              <div className="dti-chip-row">
                <span className={`badge ${dtiTone}`}>
                  Instalments take {dtiPct}% of household income
                </span>
              </div>
              {s.amount > 0 && (
                <div className="sample-pricing-box">
                  <p className="eyebrow">Sample pricing for illustration</p>
                  <p className="fine">
                    Service charge (sample flat rate {pricing.ratePct}%):{" "}
                    <b>{tk(pricing.serviceCharge)}</b> · Total to repay:{" "}
                    <b>{tk(pricing.totalToRepay)}</b> · Instalment incl. service
                    charge: <b>{tk(pricing.monthlyInclCharge)}/mo</b>
                  </p>
                </div>
              )}
            </>
          );
        })()}
        <p
          className={`scenario-explanation ${s.over ? "bad-text" : "good-text"}`}
        >
          <Icon name={s.over ? "info" : "check"} />
          {s.explanation}
        </p>
      </div>
      <details className="formula">
        <summary>Understand the Safe Line</summary>
        {selected === 3 && (
          <p>
            Restructuring sample: Tk 11,000 total capacity − Tk 7,000 revised
            existing instalments = Tk 4,000 remaining for three months. The
            original obligations remain payable; later terms require lender
            agreement.
          </p>
        )}
        <p>
          Total estimated instalment capacity = Tk 25,000 net income − Tk 12,000
          essentials − Tk 2,000 emergency buffer = Tk 11,000.
        </p>
        <p>
          Additional estimated instalment capacity = Tk 11,000 − Tk 9,000
          existing instalments = Tk 2,000.
        </p>
      </details>
      <p className="fine">
        Illustrative calculation before service charges. Actual loan terms
        require institutional policy checks and officer approval.
      </p>
    </Section>
  );
}
export function FinancialXRay() {
  const [hidden, setHidden] = useState(false);
  return (
    <Section
      id="xray"
      className="xray-section"
      eyebrow="Financial X-Ray"
      title="Look beyond on-time repayment."
    >
      <div className="xray-layout">
        <div>
          <Toggle
            label="Financial X-Ray perspective"
            value={hidden}
            onChange={setHidden}
            options={[
              { label: "Visible records", value: false },
              { label: "Hidden signals", value: true },
            ]}
          />
          <h3 className="xray-message">
            Repaid on time.
            <br />
            <span>Drowning anyway.</span>
          </h3>
          <p className="muted">
            A perfect repayment record can coexist with household pressure. Look
            closer, then verify.
          </p>
        </div>
        <div
          className={`xray-lens ${hidden ? "revealed" : ""}`}
          aria-live="polite"
        >
          <span className="xray-scan" aria-hidden="true" key={String(hidden)} />
          <p className="eyebrow">
            {hidden ? "Beneath the surface" : "Visible repayment records"}
          </p>
          {hidden ? (
            <ul>
              <li>Possible borrowing to repay existing loans</li>
              <li>Four known active lenders</li>
              <li>Declining savings</li>
              <li>Increasing financial obligations</li>
              <li>Reduced emergency resilience</li>
            </ul>
          ) : (
            <>
              <strong className="xray-number">
                100<span>%</span>
              </strong>
              <p>Recorded on-time repayments</p>
              <div className="repayment-dots" aria-hidden="true">
                {Array.from({ length: 12 }, (_, i) => (
                  <span key={i}>
                    <Icon name="check" size={16} />
                  </span>
                ))}
              </div>
              <p className="fine">
                12 fictional months · No recorded missed instalments
              </p>
            </>
          )}
        </div>
      </div>
      <p className="fine">
        Fictional indicators requiring verification. Multiple loans alone do not
        establish financial distress.
      </p>
    </Section>
  );
}
export function DebtExposureMap() {
  const [list, setList] = useState(false),
    [selected, setSelected] = useState(0);
  const l = loans[selected];
  return (
    <Section
      id="debts"
      eyebrow="Known debt exposure"
      title="One household. Several obligations."
      sub="Connections reveal the whole picture only when the information is complete."
    >
      <Toggle
        label="Debt exposure view"
        value={list}
        onChange={setList}
        options={[
          { label: "Network view", value: false },
          { label: "Accessible list", value: true },
        ]}
      />
      <div className="debt-layout">
        {list ? (
          <div className="debt-list">
            {loans.map((x, i) => (
              <button
                className={i === selected ? "selected" : ""}
                key={x.name}
                onClick={() => setSelected(i)}
              >
                <b>{x.name}</b>
                <span>
                  {tk(x.balance)} outstanding · {tk(x.monthly)}/month
                </span>
                <small>{x.status}</small>
              </button>
            ))}
          </div>
        ) : (
          <div className="debt-network">
            <svg
              viewBox="0 0 600 330"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <path d="M300 165 120 60" />
              <path
                d="M300 165 480 60M300 165 120 270M300 165 480 270"
                strokeDasharray="6 6"
              />
            </svg>
            <div className="network-center">
              <span className="network-pulse" aria-hidden="true" />
              <span className="avatar">RB</span>
              <b>Rahima</b>
              <small>Sample household</small>
            </div>
            {loans.map((x, i) => (
              <button
                key={x.name}
                className={`lender-node node-${i} ${selected === i ? "selected" : ""}`}
                onClick={() => setSelected(i)}
                aria-pressed={selected === i}
              >
                <Icon name="files" size={18} />
                <b>{x.name}</b>
                <small>
                  {x.type} · {tk(x.balance)}
                </small>
                <small>{tk(x.monthly)}/month</small>
                <span>{x.status}</span>
              </button>
            ))}
          </div>
        )}
        <aside className="lender-detail" aria-live="polite">
          <p className="eyebrow">Selected lender</p>
          <h3>{l.name}</h3>
          <dl className="summary-list">
            <div>
              <dt>Type</dt>
              <dd>{l.type}</dd>
            </div>
            <div>
              <dt>Outstanding</dt>
              <dd>{tk(l.balance)}</dd>
            </div>
            <div>
              <dt>Monthly obligation</dt>
              <dd>{tk(l.monthly)}</dd>
            </div>
            <div>
              <dt>Verification</dt>
              <dd>{l.status}</dd>
            </div>
            <div>
              <dt>Purpose</dt>
              <dd>{l.purpose}</dd>
            </div>
          </dl>
          <p className="fine">{l.source}</p>
        </aside>
      </div>
      <p className="fine">
        Solid connection: verified sample record. Dashed: self-reported or
        unverified. Only known debt obligations are displayed. Undeclared debts
        may remain unknown.
      </p>
    </Section>
  );
}
export function ExplainableAssessment() {
  return (
    <Section
      id="evidence"
      eyebrow="Evidence & uncertainty"
      title="Why was this application flagged?"
      sub="Plain-language sample evidence, with room for questions."
    >
      <div className="explanations">
        {reasons.map(([title, evidence]) => (
          <details key={title}>
            <summary>{title}</summary>
            <p>{evidence}</p>
          </details>
        ))}
      </div>
      <details className="technical">
        <summary>
          Proposed machine learning explanation · technical view
        </summary>
        <p className="notice">
          Illustrative model explanation — not calculated SHAP values.
        </p>
        <p className="muted">
          Separate from the financial-rule arithmetic above. These hand-authored
          relative contributions explain a proposed interface; no model or
          prediction runs here.
        </p>
        {[
          ["Limited capacity", 85],
          ["Income variation", 65],
          ["Savings decline", 45],
          ["On-time history", -30],
        ].map(([label, n]) => (
          <div className="contribution" key={label}>
            <span>{label}</span>
            <div>
              <i
                style={{ width: `${Math.abs(n)}%` }}
                className={n < 0 ? "protective" : ""}
              />
            </div>
            <small>{n < 0 ? "Protective" : "Pressure"}</small>
          </div>
        ))}
      </details>
      <div className="verification">
        <Icon name="shield" />
        <div>
          <h3>Verify before deciding.</h3>
          <p>
            Informal debt and digital loan records remain unverified. Income is
            self-reported. Missing essential records should use the{" "}
            <b>Insufficient Data</b> category.
          </p>
        </div>
      </div>
    </Section>
  );
}
const WATER_SHOCKS = ["flood", "cyclone", "erosion"];
const sceneMode = { cyclone: "storm", drought: "dry", fire: "smoke" };
export function TimeMachine() {
  const { search } = useLocation();
  const requested = new window.URLSearchParams(search).get("shock");
  const [id, setId] = useState(
    shocks.some((x) => x.id === requested) ? requested : "normal",
  );
  const s = shocks.find((x) => x.id === id);
  const { income, commitments, outcome } = shockMonth(s);
  const normal = id === "normal";
  const water = WATER_SHOCKS.includes(id);
  const scale = 27000;
  const groups = [
    ["none", "Baseline"],
    ["natural", "Natural hazards"],
    ["other", "Other household shocks"],
  ];
  return (
    <Section
      id="time-machine"
      className="time-machine"
      eyebrow="Financial Time Machine"
      title="When the month does not go to plan."
      sub="Hypothetical shocks a Bangladeshi household can face — natural hazards and everyday crises. Not a forecast or a real location assessment."
    >
      <RiverScene variant="mini" flood={water} mode={sceneMode[id]} />
      <p className="notice">
        <Icon name="shield" size={18} />
        <span>
          Climate and disaster risk never cause rejection. They only change
          terms (amount, tenure, grace).{" "}
          <span lang="bn">
            জলবায়ু বা দুর্যোগের ঝুঁকির কারণে আবেদন বাতিল হয় না; শুধু শর্ত বদলায়।
          </span>
        </span>
      </p>
      <div className="shock-picker">
        {groups.map(([group, title]) => (
          <div
            className="shock-picker-group"
            role="group"
            aria-label={title}
            key={group}
          >
            <span className="shock-group-title">{title}</span>
            <div className="shock-chips">
              {shocks
                .filter((x) => x.group === group)
                .map((x) => (
                  <button
                    key={x.id}
                    type="button"
                    className={`shock-chip ${group} ${id === x.id ? "selected" : ""}`}
                    aria-pressed={id === x.id}
                    onClick={() => setId(x.id)}
                  >
                    <Icon name={x.icon} size={16} />
                    {x.group === "none" ? x.en : `${x.en} scenario`}
                  </button>
                ))}
            </div>
          </div>
        ))}
      </div>
      <div className="stress-layout">
        <div className="stress-context">
          <p>{s.story}</p>
          {s.context && <p className="shock-context">{s.context}</p>}
          <span className="stress-assumption">
            Fixed commitments & buffer: <b>{tk(commitments)}</b>
            {s.extra > 0 && (
              <>
                {" "}
                (includes {tk(s.extra)} {s.extraLabel})
              </>
            )}
          </span>
        </div>
        <div
          className={`stress-ledger ${normal ? "" : "flood"} ${water ? "watery" : ""}`}
          aria-live="polite"
        >
          <div className="flood-water" aria-hidden="true">
            <svg viewBox="0 0 400 40" preserveAspectRatio="none">
              <path d="M0 20c25-10 50-10 75 0s50 10 75 0 50-10 75 0 50 10 75 0 50-10 75 0 50 10 75 0 50-10 75 0 50 10 75 0V40H0Z" />
            </svg>
          </div>
          <div className="stress-ledger-title">
            <span>
              {normal
                ? "A normal sample month"
                : `Hypothetical month: ${s.en.toLowerCase()}`}
            </span>
            <small>Monthly amounts</small>
          </div>
          <div className="stress-bar-row">
            <span>Net income</span>
            <div>
              <i style={{ width: `${(income / scale) * 100}%` }} />
            </div>
            <b>{tk(income)}</b>
          </div>
          <div className="stress-bar-row commitments">
            <span>Commitments</span>
            <div>
              <i style={{ width: `${(commitments / scale) * 100}%` }} />
            </div>
            <b>{tk(commitments)}</b>
          </div>
          <div className="stress-outcome">
            <span>
              {outcome < 0 ? "Budget shortfall" : "Additional capacity"}
            </span>
            <strong>{outcome < 0 ? `− ${tk(-outcome)}` : tk(outcome)}</strong>
            <small>
              {outcome < 0
                ? "Existing needs exceed income before a new loan."
                : "Only this amount remains for an additional instalment."}
            </small>
          </div>
        </div>
      </div>
      <div className="response-options">
        <h3>Possible institutional responses</h3>
        <ul>
          <li>Reassess repayment capacity.</li>
          <li>Explore flexible repayment periods.</li>
          <li>Review existing loan restructuring.</li>
          <li>Consider institutional hardship assistance.</li>
        </ul>
      </div>
      <p className="fine">
        Exposure to a hazard or household shock is never an automatic rejection
        criterion. Figures are fixed illustrations before service charges; the
        responses are samples, not guaranteed assistance.
      </p>
    </Section>
  );
}
export function RiskReadingCard() {
  const reading = computeRiskReading();
  const radius = 56;
  const circumference = Math.PI * radius;
  const dashOffset = circumference * (1 - reading.pct / 100);
  const maxDelta = Math.max(...reading.factors.map((f) => Math.abs(f.delta)), 1);

  return (
    <InsightCard
      title="Risk reading"
      footer="Suggestion · the officer decides"
      className="risk-reading-card"
    >
      <div className="risk-reading-grid">
        <div className="risk-gauge-wrap">
          <svg
            viewBox="0 0 150 92"
            className="risk-gauge-svg"
            role="img"
            aria-label={`Chance of repayment difficulty in the next 6 months: ${reading.pct}% (${reading.band})`}
          >
            <path
              d="M 19 76 A 56 56 0 0 1 131 76"
              fill="none"
              stroke="rgba(255,255,255,0.2)"
              strokeWidth="12"
              strokeLinecap="round"
            />
            <path
              d="M 19 76 A 56 56 0 0 1 131 76"
              fill="none"
              stroke="#fbbf24"
              strokeWidth="12"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
            />
            <text
              x="75"
              y="62"
              textAnchor="middle"
              fill="#ffffff"
              fontSize="22"
              fontWeight="700"
            >
              {reading.pct}%
            </text>
            <text
              x="75"
              y="80"
              textAnchor="middle"
              fill="#fde68a"
              fontSize="11"
              fontWeight="600"
            >
              {reading.band} risk
            </text>
          </svg>
          <p className="risk-gauge-caption">
            Chance of repayment difficulty in the next 6 months:{" "}
            <b>{reading.pct}%</b> ({reading.band})
          </p>
        </div>

        <div className="risk-drivers">
          <p className="risk-drivers-title">What is driving it</p>
          <ul className="risk-driver-list">
            {reading.factors.map((f) => {
              const widthPct = Math.round((Math.abs(f.delta) / maxDelta) * 100);
              const reduces = f.delta < 0;
              return (
                <li key={f.id} className="risk-driver-row">
                  <span className="risk-driver-label">{f.en}</span>
                  <div className="risk-driver-track" aria-hidden="true">
                    <div className="risk-driver-half left">
                      {reduces && (
                        <span
                          className="risk-driver-bar reduces"
                          style={{ width: `${widthPct}%` }}
                        />
                      )}
                    </div>
                    <span className="risk-driver-axis" />
                    <div className="risk-driver-half right">
                      {!reduces && (
                        <span
                          className="risk-driver-bar increases"
                          style={{ width: `${widthPct}%` }}
                        />
                      )}
                    </div>
                  </div>
                  <span className="risk-driver-val">
                    {reduces ? `${f.delta}%` : `+${f.delta}%`}
                  </span>
                </li>
              );
            })}
          </ul>
          <p className="risk-reading-summary">{reading.summaryEn}</p>
        </div>
      </div>
    </InsightCard>
  );
}

function LoanAlternatives({ selected, onSelect, hasRepaymentStrain = false }) {
  const [restructure, setRestructure] = useState(false);
  const pricedScenarios = scenarios.map((s) => ({
    ...s,
    totalToRepay:
      s.amount > 0 ? computeSamplePricing(s.amount, s.months).totalToRepay : 0,
  }));
  const suggestion = pickSuggestedOption(pricedScenarios, 2000, {
    hasArrearsOrStrain: hasRepaymentStrain,
  });
  return (
    <Section
      id="alternatives"
      className="alternatives-section"
      eyebrow="Loan Alternative Studio"
      title="Consider the trade-offs."
      sub="Compare fixed illustrations. None is approved or guaranteed affordable."
    >
      <div className="comparison-heading" aria-hidden="true">
        <span>Illustrative option</span>
        <span>Period</span>
        <span>Monthly principal</span>
        <span>Capacity remaining</span>
      </div>
      <div className="alternative-list">
        {scenarios.map((s, i) => (
          <div
            className={`alternative-row ${selected === i ? "selected" : ""}`}
            key={s.id}
          >
            <button
              className="alternative-choice"
              aria-pressed={selected === i}
              onClick={() => onSelect(i)}
            >
              <span className="selection-ring" aria-hidden="true" />
              <span>
                <b>
                  {s.name}
                  {suggestion?.suggestedId === s.id && (
                    <>
                      {" "}
                      <InsightBadge>RinRekha suggests</InsightBadge>
                    </>
                  )}
                </b>
                <strong>
                  {s.id === "restructure" ? "No new borrowing" : tk(s.amount)}
                </strong>
                {suggestion?.suggestedId === s.id && (
                  <small className="good-text">{suggestion.reasonEn}</small>
                )}
                {hasRepaymentStrain && (s.id === "smaller" || s.id === "longer") && (
                  <small className="bad-text">
                    Not advised while current repayments are under strain
                  </small>
                )}
              </span>
            </button>
            <span className="alternative-period">{s.months} months</span>
            <span className="alternative-monthly">
              {s.id === "restructure"
                ? "Tk 7,000 existing"
                : `≈ ${tk(s.monthly)}`}
            </span>
            <span
              className={`alternative-capacity ${s.remaining < 0 ? "bad-text" : "good-text"}`}
            >
              {s.remaining < 0 ? "−" : ""}
              {tk(Math.abs(s.remaining))}
            </span>
            <p className="alternative-tradeoff">
              {i === 0
                ? "Exceeds the estimated monthly capacity."
                : i === 1
                  ? "Less debt and a smaller monthly payment, but fewer funds for the business."
                  : i === 2
                    ? "Lower monthly principal. A longer period may increase total borrowing costs."
                    : "One month of grace, then revised existing instalments for 3 months. Deferred amounts remain payable."}
            </p>
            {i === 3 && (
              <button
                className="text-link schedule-link"
                onClick={() => setRestructure(true)}
              >
                Review sample schedule
              </button>
            )}
          </div>
        ))}
      </div>
      <p className="fine">
        Before service charges. Charges and total borrowing costs are
        unavailable in this prototype; they must be disclosed before any real
        agreement.
      </p>
      {restructure && (
        <Modal
          title="Review the breathing room."
          close={() => setRestructure(false)}
        >
          <p>
            Fixed demonstration options for discussion with each lender. No
            schedule change is approved.
          </p>
          <dl className="summary-list">
            <div>
              <dt>New borrowing</dt>
              <dd>None during review</dd>
            </div>
            <div>
              <dt>Grace period</dt>
              <dd>1 month, subject to policy</dd>
            </div>
            <div>
              <dt>Revised existing instalments</dt>
              <dd>Tk 7,000/month for 3 months</dd>
            </div>
            <div>
              <dt>Frequency adjustment</dt>
              <dd>Weekly to monthly</dd>
            </div>
            <div>
              <dt>After review</dt>
              <dd>Reassess all existing debts</dd>
            </div>
          </dl>
          <p className="notice">
            Deferred amounts remain payable. Later instalments, charges and
            total costs require lender agreement and disclosure.
          </p>
          <button
            className="button primary"
            onClick={() => setRestructure(false)}
          >
            Return to comparison
          </button>
        </Modal>
      )}
    </Section>
  );
}
function DecisionWorkspace({
  selected,
  loanDecisions = [],
  onApproveLoanDecision,
}) {
  const [decision, setDecision] = useState(""),
    [reason, setReason] = useState(""),
    [error, setError] = useState(""),
    [confirm, setConfirm] = useState(false),
    [logs, setLogs] = useState([
      {
        decision: "Review started",
        reason: "Fixed fictional assessment opened.",
        time: "28 Nov 2026, 10:42 (sample)",
      },
    ]);
  const s = scenarios[selected];
  return (
    <Section
      className="decision-workspace"
      eyebrow="Officer decision"
      title="An informed decision. A human responsibility."
      sub="The final lending decision belongs to the authorised officer, not the AI."
    >
      <div className="decision-layout">
        <div>
          <Toggle
            label="Simulated officer decision"
            value={decision}
            onChange={setDecision}
            options={["Approve", "Modify", "Decline"].map((x) => ({
              value: x,
              label: x,
            }))}
          />
          <label className="field">
            <span>Decision reason · required</span>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Explain your sample decision and any verification required."
            />
          </label>
          <div className="notice">
            Verify before deciding: informal and digital debts remain
            unverified. Income needs confirmation.
          </div>
          <p>
            Selected illustration:{" "}
            <b>
              {s.terms ||
                `${tk(s.amount)} / ${s.months} months / ≈ ${tk(s.monthly)} monthly principal.`}
            </b>
          </p>
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          <button
            className="button primary"
            onClick={() => {
              if (!decision || !reason.trim()) {
                setError("Choose a decision and add a reason.");
                return;
              }
              setError("");
              setConfirm(true);
            }}
          >
            Review simulated decision
          </button>
        </div>
        <div className="audit">
          <h3>Sample audit timeline</h3>
          <p className="fine">
            Temporary UI state. No audit infrastructure or persistence.
          </p>
          {loanDecisions
            .filter((d) => d.borrowerId === "RB-2041")
            .map((dec) => (
              <div key={dec.id} className="inline-approval-box">
                <span
                  className={`badge ${dec.status === "approved" ? "good" : "warn"}`}
                  role="status"
                >
                  {dec.status === "approved"
                    ? `Approved by branch manager (${STAFF.manager.name}) · 2026-11-30`
                    : "Sent for manager approval"}
                </span>
                {dec.status !== "approved" && onApproveLoanDecision && (
                  <button
                    type="button"
                    className="quiet-button"
                    onClick={() => onApproveLoanDecision(dec.id)}
                  >
                    Mark approved (demo)
                  </button>
                )}
              </div>
            ))}
          <ol>
            {logs.map((l, i) => (
              <li key={i}>
                <b>{l.decision}</b>
                <span>{STAFF.officer.name} · RB-2041</span>
                <p>{l.reason}</p>
                <small>{l.time}</small>
              </li>
            ))}
          </ol>
        </div>
      </div>
      {confirm && (
        <Modal
          title="Confirm a sample decision"
          close={() => setConfirm(false)}
        >
          <p>
            <b>{decision}</b> · Rahima Begum · RB-2041
          </p>
          <p>
            {s.terms ||
              `${tk(s.amount)} over ${s.months} months. Approx. ${tk(s.monthly)} monthly principal before service charges.`}
          </p>
          <p>Reason: {reason}</p>
          <p className="notice">
            Missing verification remains unresolved. This creates a temporary
            demonstration timeline entry only; no loan decision is issued.
          </p>
          <button
            className="button primary"
            onClick={() => {
              setLogs([
                {
                  decision: `${decision} — simulated`,
                  reason: `${reason} Terms: ${s.terms || `${tk(s.amount)} / ${s.months} months.`}`,
                  time: "28 Nov 2026, 10:51 (sample)",
                },
                ...logs,
              ]);
              setConfirm(false);
            }}
          >
            Confirm demonstration
          </button>
        </Modal>
      )}
    </Section>
  );
}
export default function Result({
  otherLoanPressureIds = [],
  repaymentsByBorrower = initialRepaymentsByBorrower,
  applicationsList = applications,
  incomeEvidence = INITIAL_INCOME_EVIDENCE,
  loanDecisions = [],
  onApproveLoanDecision,
}) {
  const { id } = useParams(),
    location = useLocation(),
    [selected, setSelected] = useState(0);
  const [notebookRows, setNotebookRows] = useState(INITIAL_NOTEBOOK_ROWS);
  const avgDailyNotebook = Math.round(
    notebookRows.reduce((s, r) => s + (Number(r.sales) || 0), 0) /
    Math.max(1, notebookRows.length),
  );
  const estimatedMonthlyFromNotebook = Math.round(avgDailyNotebook * 13);
  const borrower = applicationsList.find((x) => x.id === id);
  const analysisKey = `result:${id}`;
  const [showAnalysis, setShowAnalysis] = useState(
    () => !hasSeenAnalysis(analysisKey),
  );
  useEffect(() => {
    setShowAnalysis(!hasSeenAnalysis(analysisKey));
  }, [analysisKey]);
  useEffect(() => {
    const onReplay = () => setShowAnalysis(true);
    window.addEventListener("rinrekha:replay-analysis", onReplay);
    return () => window.removeEventListener("rinrekha:replay-analysis", onReplay);
  }, []);
  const riskSummary = computeRiskReading({
    lenders: borrower?.lenders ?? loans.length,
    borrowingToRepay: id === "RB-2041" || borrower?.category === "Distress-driven",
    crossesSafeLine: id === "RB-2041" || (borrower?.over || 0) > 0,
  });
  const roomForNew = borrower?.within ?? household.additional;
  const lenderCount = borrower?.lenders ?? loans.length;
  const isStrain = id === "RB-2041" || borrower?.category === "Distress-driven";
  const analysisSteps = [
    {
      label: "Reading household budget…",
      finding: `Room for a new instalment: ${tk(roomForNew)}`,
      severity: "info",
    },
    {
      label: "Combining all loans…",
      finding: `${lenderCount} active lenders${isStrain ? ", incl. an informal lender" : ""}`,
      severity: lenderCount >= 3 ? "warn" : "info",
    },
    {
      label: "Checking repayment patterns…",
      finding: isStrain
        ? "Borrowing to repay another loan detected"
        : "No borrowing-to-repay loop detected",
      severity: isStrain ? "warn" : "ok",
    },
    {
      label: "Estimating repayment risk…",
      finding: `${riskSummary.pct}% chance of difficulty in 6 months`,
      severity: riskSummary.pct >= 50 ? "warn" : "ok",
    },
    {
      label: "Testing a flood month…",
      finding: isStrain
        ? "Budget shortfall in a flood month"
        : "Buffer covers a lean flood month",
      severity: isStrain ? "warn" : "ok",
    },
    {
      label: "Preparing safer options…",
      finding: isStrain
        ? "Restructuring keeps her under the line"
        : "Options within capacity prepared",
      severity: "ok",
    },
  ];
  const evidenceSummary = summarizeIncomeEvidence(incomeEvidence);
  const showEvidencePanel =
    (id === "RB-3012" || borrower?.incomeEvidenceSummary?.hasEvidence) &&
    evidenceSummary.hasEvidence;
  const activeLoan = activeLoansByBorrower[id];
  const borrowerHistory = repaymentsByBorrower[id] || [];
  const repaymentSignals = evaluateRepaymentSignals(borrowerHistory);
  const last5 = [...borrowerHistory]
    .map(normalizeRepaymentEntry)
    .sort((a, b) => (a.dueDate || "").localeCompare(b.dueDate || ""))
    .slice(-5);
  const padded5 = [
    ...Array(Math.max(0, 5 - last5.length)).fill(null),
    ...last5,
  ];
  const renderExistingBorrowerRow = () => {
    if (!activeLoan) return null;
    return (
      <div className="existing-borrower-strip result-existing-strip">
        <span>
          Existing borrower · current loan: <b>{tk(activeLoan.amount)}</b>,
          repayment:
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
            ? "Recent repayment signals: delays rising, last instalment partial"
            : "All last 5 instalments on time"}
        </span>
        <Link className="text-link" to={`/officer/collect/${id}`}>
          View repayment history
        </Link>
        {activeLoan.loanCycle && (
          <div className="loan-cycle-strip">
            <span className="badge neutral">Loan cycle {activeLoan.loanCycle}</span>
            {activeLoan.cycleHistory && (
              <span className="fine">
                {activeLoan.cycleHistory
                  .map(
                    (c) =>
                      `C${c.cycle}: ${tk(c.amount)} (${c.start}–${c.end}, ${c.onTimePct}% on-time)`,
                  )
                  .join(" · ")}
              </span>
            )}
          </div>
        )}
      </div>
    );
  };
  useEffect(() => {
    if (location.hash)
      document.getElementById(location.hash.slice(1))?.scrollIntoView();
  }, [location.hash]);
  if (id !== "RB-2041")
    return (
      <div className="page">
        {showAnalysis && (
          <AnalysisSequence
            title={`${borrower?.name || "Sample applicant"} · ${id}`}
            steps={analysisSteps}
            onDone={() => {
              markAnalysisSeen(analysisKey);
              setShowAnalysis(false);
            }}
          />
        )}
        <div className="repayments-header">
          <div>
            <Link className="back-link" to="/applications">
              ← Back to applications
            </Link>
            <h1>{borrower ? borrower.name : "Application not found"}</h1>
            <button
              type="button"
              className="analysis-rerun-btn"
              onClick={() => {
                clearAnalysisSeen(analysisKey);
                setShowAnalysis(true);
              }}
            >
              ↻ Re-run analysis
            </button>
          </div>
          {borrower && <Badge category={borrower.category} />}
        </div>
        <p>{borrower?.note || "This sample profile is unavailable."}</p>
        {showEvidencePanel && (
          <section className="card income-evidence-panel" aria-label="Income evidence">
            <div className="income-evidence-head">
              <h2>Income evidence</h2>
              <span className="badge neutral">{evidenceSummary.confidenceLabelEn}</span>
            </div>
            <p className="fine">
              Estimated monthly income range: <b>{evidenceSummary.estimatedRangeEn}</b> · Provisional class recalculated:{" "}
              <b>{evidenceSummary.recalculatedCategory}</b> (status: <b>{borrower?.status}</b>)
            </p>
            <ul className="how-bullet-list">
              {evidenceSummary.activeSources.map((src) => (
                <li key={src.id}>
                  <b>{src.titleEn}:</b> {src.resultEn}
                </li>
              ))}
            </ul>
            {incomeEvidence?.salesNotebook?.shared && (
              <div className="notebook-ocr-box">
                <p className="eyebrow">
                  Extracted sales notebook entries (officer can edit flagged cells)
                </p>
                <table className="collect-table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Sales (Tk)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {notebookRows.map((row) => (
                      <tr key={row.id}>
                        <td>{row.date}</td>
                        <td>
                          {row.flagged ? (
                            <label className="notebook-edit-cell">
                              <input
                                type="number"
                                aria-label={`Edit flagged sales for ${row.date}`}
                                value={row.sales}
                                onChange={(e) => {
                                  const val = Number(e.target.value) || 0;
                                  setNotebookRows((prev) =>
                                    prev.map((r) =>
                                      r.id === row.id ? { ...r, sales: val } : r,
                                    ),
                                  );
                                }}
                              />
                              <span className="badge warn">please check</span>
                            </label>
                          ) : (
                            tk(row.sales)
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <p className="fine">
                  Estimated monthly income from edited notebook:{" "}
                  <b>{tk(estimatedMonthlyFromNotebook)}</b>
                </p>
              </div>
            )}
            <p className="fine">
              Income estimated from: {evidenceSummary.sourceNamesEn} · officer to verify
            </p>
          </section>
        )}
        {renderExistingBorrowerRow()}
        <Link className="button secondary" to="/applications">
          Back to applications
        </Link>
      </div>
    );
  return (
    <div className="page assessment">
      <Link className="back-link" to="/applications">
        Applications / RB-2041
      </Link>
      <header className="assessment-intro">
        <div className="intro-ledger" aria-hidden="true">
          <span>Tk 25,000</span>
          <span>− 12,000</span>
          <span>− 9,000</span>
          <span>− 2,000</span>
          <b>= 2,000</b>
        </div>
        <div>
          <p className="eyebrow">
            Household assessment · Fixed fictional scenario
          </p>
          <h1>
            Understanding Rahima’s
            <br />
            <span>financial situation.</span>
          </h1>
          <p className="lede">
            Rahima is requesting Tk 40,000 while managing repayments across four
            known lenders.
          </p>
          <button
            type="button"
            className="analysis-rerun-btn"
            onClick={() => {
              clearAnalysisSeen(analysisKey);
              setShowAnalysis(true);
            }}
          >
            ↻ Re-run analysis
          </button>
        </div>
        <Badge category="Distress-driven" />
      </header>
      {showAnalysis && (
        <AnalysisSequence
          title={`${borrower?.name || "Rahima Begum"} · ${id}`}
          steps={analysisSteps}
          onDone={() => {
            markAnalysisSeen(analysisKey);
            setShowAnalysis(false);
          }}
        />
      )}
      {renderExistingBorrowerRow()}
      {otherLoanPressureIds.includes(id) && (
        <div className="notice" role="status">
          <Icon name="info" />
          <p>
            Follow-up flag: Pressure from other loans — discuss total debt;
            avoid new loans to repay old ones.
          </p>
        </div>
      )}
      <ChapterNav chapters={chapters} />
      <FinancialStory />
      <SafeLineStudio selected={selected} onSelect={setSelected} />
      <RiskReadingCard />
      <FinancialXRay />
      <DebtExposureMap />
      <ExplainableAssessment />
      <TimeMachine />
      <LoanAlternatives
        selected={selected}
        onSelect={setSelected}
        hasRepaymentStrain={
          id === "RB-2041" ||
          borrower?.category === "Distress-driven" ||
          (borrower?.status || "").toLowerCase().includes("difficulty")
        }
      />
      <div id="decision">
        <DecisionWorkspace
          selected={selected}
          loanDecisions={loanDecisions}
          onApproveLoanDecision={onApproveLoanDecision}
        />
      </div>
    </div>
  );
}
