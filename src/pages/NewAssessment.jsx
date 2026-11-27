import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { borrowers, tk, sum } from '../data.js'
import { Section } from '../components.jsx'

const STEPS = [
  'Checking consent and matching National ID',
  'Fetching MF-CIB records (simulated)',
  'Building cash-flow and debt features',
  'Scoring spiral risk and climate stress',
  'Preparing explanation and safe loan terms',
]

export default function NewAssessment() {
  const b = borrowers['RB-2041']
  const nav = useNavigate()
  const [running, setRunning] = useState(false)
  const [step, setStep] = useState(0)

  useEffect(() => {
    if (!running) return
    if (step >= STEPS.length) {
      nav(`/result/${b.id}`)
      return
    }
    const t = setTimeout(() => setStep((s) => s + 1), 550)
    return () => clearTimeout(t)
  }, [running, step, nav, b.id])

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>New assessment</h1>
          <p className="muted">Pre-filled with a sample application. In the full product the officer fills this at the borrower’s home or group meeting.</p>
        </div>
      </div>

      <div className="grid2">
        <Section title="1. Borrower and request">
          <div className="form">
            <label>Borrower<input defaultValue={`${b.name} (${b.id})`} /></label>
            <label>Village<input defaultValue={b.village} /></label>
            <div className="form-row">
              <label>Requested amount<input defaultValue={tk(b.requested)} /></label>
              <label>Tenure<input defaultValue={`${b.requestedTenure} months`} /></label>
            </div>
            <label>Stated purpose
              <select defaultValue="repay">
                <option value="repay">{b.purpose}</option>
                <option>Livestock / poultry</option>
                <option>Small business stock</option>
                <option>Agriculture inputs</option>
                <option>Health emergency</option>
              </select>
            </label>
            <label className="check"><input type="checkbox" defaultChecked /> Borrower consent recorded for MF-CIB check and MFS statement</label>
          </div>
        </Section>

        <Section title="2. Household cash flow" sub="Irregular income is captured as a range, not a single number.">
          <div className="form">
            <div className="form-row three">
              <label>Lean month<input defaultValue={tk(b.income.low)} /></label>
              <label>Average month<input defaultValue={tk(b.income.avg)} /></label>
              <label>Good month<input defaultValue={tk(b.income.high)} /></label>
            </div>
            <div className="muted small">Income sources: {b.income.sources.join('; ')}</div>
            <div className="exp-list">
              {b.expenses.map((e) => (
                <label key={e.k}>{e.k}<input defaultValue={tk(e.v)} /></label>
              ))}
            </div>
            <div className="total-line">Essential expenses <b>{tk(sum(b.expenses.map((e) => e.v)))}</b> / month</div>
          </div>
        </Section>
      </div>

      <Section title="3. Existing loans" sub="Combined from the branch ledger, MF-CIB, consented MFS statement and borrower declaration.">
        <table className="table">
          <thead>
            <tr><th>Lender</th><th>Type</th><th className="num">Outstanding</th><th className="num">Monthly</th><th>Source</th></tr>
          </thead>
          <tbody>
            {b.loans.map((l) => (
              <tr key={l.lender}>
                <td className="strong">{l.lender}</td>
                <td>{l.type}</td>
                <td className="num">{tk(l.outstanding)}</td>
                <td className="num">{tk(l.monthly)}</td>
                <td>
                  <span className={`src ${l.verified ? 'ok' : 'unv'}`}>{l.verified ? '✓ ' : '⚠ '}{l.source}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Section>

      <div className="run-bar">
        {running ? (
          <div className="steps">
            {STEPS.map((s, i) => (
              <div key={s} className={`step ${i < step ? 'done' : i === step ? 'now' : ''}`}>
                <span className="dot" /> {s}
              </div>
            ))}
          </div>
        ) : (
          <>
            <div className="muted small">The result is a recommendation. The loan officer makes the final decision.</div>
            <button className="btn primary big" onClick={() => setRunning(true)}>Run assessment</button>
          </>
        )}
      </div>
    </div>
  )
}
