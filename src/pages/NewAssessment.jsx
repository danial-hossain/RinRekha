import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { assessmentFields, loans, tk } from "../data.js";
import { Field, Icon, Toggle } from "../components.jsx";
const titles = [
  "Household Profile",
  "Income and Expenses",
  "Existing Loans",
  "New Loan Request",
  "Review Information",
];
const demoSteps = [
  "Reviewing sample household finances.",
  "Displaying known debt obligations.",
  "Preparing illustrative financial scenarios.",
  "Loading sample recommendations.",
];
const loanFields = [
  ["type", "Lender type"],
  ["balance", "Outstanding amount (Tk)"],
  ["monthly", "Instalment amount (Tk)"],
  ["frequency", "Repayment frequency"],
  ["purpose", "Loan purpose"],
  ["status", "Verification status"],
];
export default function NewAssessment() {
  const [loanDrafts, setLoanDrafts] = useState(() =>
    loans.map((l) => ({ ...l, frequency: "Monthly" })),
  );
  const [bankDraft, setBankDraft] = useState({
    type: "Bank",
    balance: "",
    monthly: "",
    frequency: "Monthly",
    purpose: "Business",
    status: "Unverified",
  });
  const nav = useNavigate(),
    [step, setStep] = useState(0),
    [values, setValues] = useState(() =>
      Object.fromEntries(
        assessmentFields.flat().map(([key, , value]) => [key, value]),
      ),
    ),
    [source, setSource] = useState("Manual entry"),
    [loaded, setLoaded] = useState(false),
    [consent, setConsent] = useState(false),
    [running, setRunning] = useState(false),
    [sequence, setSequence] = useState(0),
    [error, setError] = useState("");
  useEffect(() => {
    if (!running) return;
    const t = setTimeout(
      () =>
        sequence === 3 ? nav("/result/RB-2041") : setSequence((s) => s + 1),
      600,
    );
    return () => clearTimeout(t);
  }, [running, sequence, nav]);
  function next(e) {
    e.preventDefault();
    setError("");
    if (step === 4) {
      if (!consent) {
        setError("Acknowledge the demonstration consent before continuing.");
        return;
      }
      setRunning(true);
    } else setStep((s) => s + 1);
  }
  return (
    <div className="page guided">
      <p className="eyebrow">A more human start</p>
      <h1>See the whole household.</h1>
      <p className="lede">
        A guided demonstration, one part of the story at a time.
      </p>
      <p className="notice">
        Use fictional information only. Edits are temporary and do not change
        the predefined sample assessment.
      </p>
      <ol className="progress-steps">
        {titles.map((t, i) => (
          <li
            key={t}
            className={i === step ? "current" : i < step ? "done" : ""}
            aria-current={i === step ? "step" : undefined}
          >
            <span>{i < step ? <Icon name="check" size={15} /> : i + 1}</span>
            {t}
          </li>
        ))}
      </ol>
      <form className="guided-panel" onSubmit={next}>
        <div className="form-heading">
          <p className="eyebrow">Step {step + 1} of 5</p>
          <h2>{titles[step]}</h2>
          <p className="muted">
            {
              [
                "Start with the people behind the application.",
                "Protect essential needs before considering more debt.",
                "Only known obligations can be displayed. Undeclared debts may remain unknown.",
                "Illustrate the request. Terms require institutional checks.",
                "Review temporary demonstration entries; the result always uses Rahima’s fixed fixture.",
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
                required
                onChange={(e) =>
                  setValues({ ...values, [key]: e.target.value })
                }
              />
            ))}
          </div>
        )}
        {step === 2 && (
          <>
            <Toggle
              label="Mock loan data sources"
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
                        {loanFields.map(([key, label]) => (
                          <label className="field" key={label}>
                            {label}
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
                  Bank loans can be represented too. No bank loan is included in
                  this fictional household.
                </p>
                <details>
                  <summary>
                    Bank loan presentation · excluded from fixed scenario
                  </summary>
                  <div className="form-grid">
                    {loanFields.map(([key, label]) => (
                      <Field
                        key={key}
                        label={label}
                        aria-label={`Bank ${label}`}
                        value={bankDraft[key]}
                        onChange={(e) =>
                          setBankDraft({ ...bankDraft, [key]: e.target.value })
                        }
                      />
                    ))}
                  </div>
                  <p className="fine">
                    Presentation only; this extra record is excluded from the
                    fixed result.
                  </p>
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
              <summary>Review temporary loan entries</summary>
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
                  Bank draft (excluded): {bankDraft.balance || "Unknown"}{" "}
                  outstanding / {bankDraft.monthly || "Unknown"} instalment ·{" "}
                  {bankDraft.status}.
                </p>
              )}
            </details>
            <p className="notice">
              Known fixture obligations: 4 lenders · Tk 9,000/month. Verify the
              self-reported and unverified loans before deciding. Loan-field
              edits do not affect the fixture.
            </p>
            <label className="check">
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
              />
              I acknowledge this is a sample consent presentation. No actual
              borrower data or consent is collected.
            </label>
          </>
        )}
        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}
        {running ? (
          <div className="simulation" role="status">
            <p className="eyebrow">SIMULATED SEQUENCE — NO ANALYSIS RUNNING</p>
            {demoSteps.map((s, i) => (
              <p key={s} className={i <= sequence ? "complete" : ""}>
                {i < sequence ? "✓" : i === sequence ? "○" : "·"} {s}
              </p>
            ))}
          </div>
        ) : (
          <div className="form-actions">
            <button
              type="button"
              className="button secondary"
              disabled={step === 0}
              onClick={() => setStep((s) => s - 1)}
            >
              Back
            </button>
            <span className="fine">Temporary demonstration only</span>
            <button className="button primary" type="submit">
              {step === 4 ? "View Sample Assessment" : "Continue"}
            </button>
          </div>
        )}
      </form>
    </div>
  );
}
