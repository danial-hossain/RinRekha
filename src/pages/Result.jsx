import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { borrowers, CLASSES, tk, pct, sum, instalment, safeLimit } from '../data.js'
import { Rekha, RiskDial, Section } from '../components.jsx'

const VERDICT = {
  distress: 'This loan would deepen a debt spiral.',
  stretched: 'Affordable, but only with gentler terms.',
  productive: 'This household can carry the loan.',
}

function Factors({ base, factors, prob }) {
  const max = Math.max(...factors.map((f) => Math.abs(f.v)))
  return (
    <div className="factors">
      <div className="factor-scale">
        <span>Typical applicant {pct(base)}</span>
        <span>This applicant {pct(prob)}</span>
      </div>
      {factors.map((f) => (
        <div key={f.k} className="factor">
          <div className="factor-k">{f.k}</div>
          <div className="factor-bar">
            <div className="axis" />
            <div
              className={`fb ${f.v > 0 ? 'up' : 'down'}`}
              style={{ width: `${(Math.abs(f.v) / max) * 50}%`, [f.v > 0 ? 'left' : 'right']: '50%' }}
            />
          </div>
          <div className={`factor-v ${f.v > 0 ? 'up' : 'down'}`}>{f.v > 0 ? '+' : '−'}{Math.round(Math.abs(f.v) * 100)}</div>
        </div>
      ))}
      <p className="fine">Points added to or removed from the spiral risk. Planned method: SHAP values from the trained model.</p>
    </div>
  )
}

export default function Result() {
  const { id } = useParams()
  const b = borrowers[id]
  const [flood, setFlood] = useState(false)
  const [decision, setDecision] = useState(null)
  const [reason, setReason] = useState('')
  const [tried, setTried] = useState(false)
  const [log, setLog] = useState([{ t: '27 Nov 2026, 10:42', who: 'RinRekha', what: 'Assessment generated from sample data' }])

  if (!b) return <div className="page"><p>Application not found. <Link to="/">Back to applications</Link></p></div>

  const r = b.result
  const tone = CLASSES[r.cls].tone
  const essentials = sum(b.expenses.map((e) => e.v))
  const existing = sum(b.loans.map((l) => l.monthly))
  const reqInst = instalment(b.requested, b.requestedTenure)
  const income = flood ? Math.round(b.income.avg * (1 - b.climate.floodIncomeDrop)) : b.income.avg
  const limit = safeLimit(income, essentials)
  const recNow = flood ? r.rec.floodMonthly : r.rec.monthly
  const normalLimit = safeLimit(b.income.avg, essentials)
  const scaleMax = Math.max(normalLimit, existing + reqInst) * 1.12

  const save = () => {
    setTried(true)
    if (!decision || !reason.trim()) return
    setLog((l) => [{ t: '27 Nov 2026, 10:51', who: 'Md. Rafiqul Islam', what: `${decision}. ${reason.trim()}` }, ...l])
    setDecision(null)
    setReason('')
    setTried(false)
  }

  return (
    <div className="page result">
      <Link to="/" className="back">Applications</Link>

      <header className={`verdict ${tone}`}>
        <div className="verdict-text">
          <p className="who-line">{b.name}, {b.village}</p>
          <h1>{VERDICT[r.cls]}</h1>
          <p className="lede">
            Asked for {tk(b.requested)} over {b.requestedTenure} months. Stated purpose: {b.purpose}.
            {' '}RinRekha recommends <b>{tk(r.rec.amount)} over {r.rec.tenure} months</b>.
          </p>
        </div>
        <div className="verdict-dial">
          <RiskDial prob={r.prob} tone={tone} />
          <div className="dial-cap">
            <span className={`badge ${tone}`}>{CLASSES[r.cls].label}</span>
            <span className="muted">Chance of a debt spiral in the next 12 months</span>
          </div>
        </div>
      </header>

      <section className="rekha-panel">
        <div className="rekha-head">
          <div>
            <h2>Where the loan lands against the household’s limit</h2>
            <p className="muted">
              Safe limit = income {tk(income)} minus essentials {tk(essentials)} minus a {tk(1000)} cushion.
            </p>
          </div>
          <div className="toggle" role="group" aria-label="Scenario">
            <button className={!flood ? 'on' : ''} aria-pressed={!flood} onClick={() => setFlood(false)}>Normal month</button>
            <button className={flood ? 'on' : ''} aria-pressed={flood} onClick={() => setFlood(true)}>Flood season, {b.climate.floodMonths}</button>
          </div>
        </div>
        <Rekha
          loans={b.loans}
          limit={limit}
          scaleMax={scaleMax}
          rows={[
            { label: `As requested: ${tk(b.requested)}`, newInst: reqInst },
            { label: `As recommended: ${tk(r.rec.amount)}${flood && recNow !== r.rec.monthly ? `, seasonal instalment ${tk(recNow)}` : ''}`, newInst: recNow },
          ]}
        />
        {flood ? (
          <p className="callout warn">
            In a flood, income falls about {pct(b.climate.floodIncomeDrop)} to {tk(income)}.
            {existing > limit
              ? ` Existing debts alone already cross the line by ${tk(existing - limit)}. That is why the recommended schedule cuts instalments in ${b.climate.floodMonths}.`
              : ' The recommended schedule keeps instalments under the line.'}
          </p>
        ) : (
          <p className="callout calm">Climate exposure never leads to a rejection. It only changes the repayment schedule.</p>
        )}
      </section>

      <div className="two">
        <Section title="Why RinRekha flagged this" sub="Each factor's push on the spiral risk.">
          <Factors base={r.base} factors={r.factors} prob={r.prob} />
          <ul className="reasons">{r.reasons.map((x) => <li key={x}>{x}</li>)}</ul>
        </Section>

        <Section title="What on-time repayment is hiding" sub="Signals collected from the ledger, MF-CIB and field notes.">
          <ul className="signals">
            {b.signals.map((s) => (
              <li key={s.k} className={s.level}>
                <span className="sdot" aria-hidden="true" />
                <div><div className="sig-k">{s.k}</div><div className="muted">{s.v}</div></div>
              </li>
            ))}
          </ul>
        </Section>
      </div>

      <div className="two">
        <Section title="Recommended terms" sub={r.rec.decision}>
          <div className="terms">
            <div><span className="muted">Amount</span><s>{tk(b.requested)}</s><b>{tk(r.rec.amount)}</b></div>
            <div><span className="muted">Tenure</span><s>{b.requestedTenure} months</s><b>{r.rec.tenure} months</b></div>
            <div><span className="muted">Monthly instalment</span><s>{tk(reqInst)}</s><b>{tk(r.rec.monthly)}</b></div>
          </div>
          <p className="sched">{r.rec.schedule}</p>
          {r.rec.conditions.length > 0 && <ul className="conds">{r.rec.conditions.map((c) => <li key={c}>{c}</li>)}</ul>}
        </Section>

        <Section title="Your decision" sub="RinRekha recommends. The loan officer decides.">
          {b.warnings.map((w) => <p key={w} className="callout warn small">{w}</p>)}
          <div className="decide">
            {['Approve recommended terms', 'Approve with changes', 'Refer to counselling', 'Decline'].map((d) => (
              <button key={d} className={`choice ${decision === d ? 'on' : ''}`} aria-pressed={decision === d} onClick={() => setDecision(d)}>{d}</button>
            ))}
          </div>
          <label className="reason">
            Reason for the audit log
            <textarea value={reason} onChange={(e) => setReason(e.target.value)} placeholder="For example: reduced amount, field visit booked for the moneylender loan" />
          </label>
          {tried && !decision && <p className="err">Choose a decision first.</p>}
          {tried && decision && !reason.trim() && <p className="err">Add a reason before saving.</p>}
          <button className="btn primary" onClick={save}>Save decision</button>
          <div className="audit">
            <h3>Audit log</h3>
            {log.map((e, i) => (
              <p key={i}><span className="muted">{e.t}</span><br /><b>{e.who}:</b> {e.what}</p>
            ))}
          </div>
        </Section>
      </div>
    </div>
  )
}
