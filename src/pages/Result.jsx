import { useState, useEffect } from "react";
import { Link, useParams, useLocation } from "react-router-dom";
import {
  applications,
  studioScenarios as scenarios,
  loans,
  reasons,
  tk,
  incomeAllocation,
  shocks,
  shockMonth,
} from "../data.js";
import {
  Badge,
  Icon,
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
export function LoanAlternatives({ selected, onSelect }) {
  const [restructure, setRestructure] = useState(false);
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
                <b>{s.name}</b>
                <strong>
                  {s.id === "restructure" ? "No new borrowing" : tk(s.amount)}
                </strong>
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
function DecisionWorkspace({ selected }) {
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
          <ol>
            {logs.map((l, i) => (
              <li key={i}>
                <b>{l.decision}</b>
                <span>Md. Rafiqul Islam · RB-2041</span>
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
export default function Result() {
  const { id } = useParams(),
    location = useLocation(),
    [selected, setSelected] = useState(0);
  const borrower = applications.find((x) => x.id === id);
  useEffect(() => {
    if (location.hash)
      document.getElementById(location.hash.slice(1))?.scrollIntoView();
  }, [location.hash]);
  if (id !== "RB-2041")
    return (
      <div className="page">
        <h1>{borrower ? borrower.name : "Application not found"}</h1>
        <p>{borrower?.note || "This sample profile is unavailable."}</p>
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
        </div>
        <Badge category="Distress-driven" />
      </header>
      <ChapterNav chapters={chapters} />
      <FinancialStory />
      <SafeLineStudio selected={selected} onSelect={setSelected} />
      <FinancialXRay />
      <DebtExposureMap />
      <ExplainableAssessment />
      <TimeMachine />
      <LoanAlternatives selected={selected} onSelect={setSelected} />
      <div id="decision">
        <DecisionWorkspace selected={selected} />
      </div>
    </div>
  );
}
