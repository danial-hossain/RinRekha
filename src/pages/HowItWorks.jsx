import { Section } from '../components.jsx'

const LAYERS = [
  { n: 1, t: 'Data acquisition', d: 'Branch ledger CSV import and manual entry, MF-CIB check, consented MFS statement, borrower declaration, public flood and rainfall data. Consent manager and National ID matching.' },
  { n: 2, t: 'Feature engineering', d: 'Debt-service ratio across all lenders, number of lenders, borrowing-to-repay signal, loan purpose, income volatility, essential expenses, savings trend, climate exposure.' },
  { n: 3, t: 'Hybrid AI model', d: 'GRU/LSTM encoder for instalment history plus XGBoost on household features. Output: Productive, Stretched or Distress-driven, and a 12-month debt-spiral probability.' },
  { n: 4, t: 'Climate stress test', d: 'Re-runs the household budget under a flood-season income drop for the borrower’s district.' },
  { n: 5, t: 'Explainable AI', d: 'SHAP values turned into plain-language reasons the loan officer can check and explain to the borrower.' },
  { n: 6, t: 'Loan optimisation', d: 'Largest amount, tenure and seasonal schedule that keep the household above its essential-expense floor.' },
  { n: 7, t: 'Governance and human review', d: 'Fairness rules (climate never causes rejection), privacy and consent, missing-data warnings, audit log, officer has the final say.' },
  { n: 8, t: 'Delivery', d: 'Officer web app, portfolio dashboard and an API that plugs into an MFI’s existing loan management system.' },
]

const STACK = [
  ['Frontend', 'React + Vite (this prototype), deployed on Vercel'],
  ['Backend (build phase)', 'FastAPI (Python), PostgreSQL'],
  ['Models (build phase)', 'XGBoost, PyTorch GRU/LSTM, SHAP'],
  ['Training data (build phase)', 'Home Credit Default Risk as a proxy for multi-lender borrowing and repayment sequences, calibrated with published Bangladesh statistics (BIDS, MRA)'],
  ['Climate data (build phase)', 'Public district-level flood and rainfall data'],
]

export default function HowItWorks() {
  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>How RinRekha works</h1>
          <p className="muted">From scattered household and loan data to an explained, affordable loan decision.</p>
        </div>
      </div>

      <div className="layers">
        {LAYERS.map((l) => (
          <div key={l.n} className={`layer l${l.n}`}>
            <div className="layer-n">{l.n}</div>
            <div>
              <div className="strong">{l.t}</div>
              <div className="muted small">{l.d}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid2">
        <Section title="Technology">
          <table className="table compact">
            <tbody>
              {STACK.map(([k, v]) => <tr key={k}><td className="strong">{k}</td><td>{v}</td></tr>)}
            </tbody>
          </table>
        </Section>
        <Section title="What this prototype is">
          <ul className="conds">
            <li>A static frontend mockup for Round 1, showing the loan officer's core flow.</li>
            <li>All borrowers, numbers and explanations are sample data written by hand.</li>
            <li>The AI models, backend and database will be built during the official build phase (11 to 20 December 2026).</li>
          </ul>
        </Section>
      </div>
    </div>
  )
}
