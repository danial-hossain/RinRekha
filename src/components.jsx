import { useEffect, useState } from 'react'
import { CLASSES, TYPE_COLOR, tk, pct } from './data.js'

export function ClassBadge({ cls }) {
  const c = CLASSES[cls]
  return <span className={`badge ${c.tone}`}>{c.short}</span>
}

export function Stat({ label, value, tone, hint }) {
  return (
    <div className="stat">
      <div className="stat-label">{label}</div>
      <div className={`stat-val ${tone || ''}`}>{value}</div>
      {hint && <div className="stat-hint">{hint}</div>}
    </div>
  )
}

export function Section({ title, sub, right, children, className = '' }) {
  return (
    <section className={`section ${className}`}>
      {(title || right) && (
        <header className="section-head">
          <div>
            {title && <h2>{title}</h2>}
            {sub && <p className="muted">{sub}</p>}
          </div>
          {right}
        </header>
      )}
      {children}
    </section>
  )
}

function useGrow() {
  const [on, setOn] = useState(false)
  useEffect(() => {
    const t = requestAnimationFrame(() => setOn(true))
    return () => cancelAnimationFrame(t)
  }, [])
  return on
}

/*
 * The Rekha: stacked monthly instalments for one household against its safe limit.
 * rows: [{ label, newInst }]; loans: existing loans; limit: Tk/month.
 */
export function Rekha({ loans, rows, limit, scaleMax }) {
  const grown = useGrow()
  const existing = loans.reduce((a, l) => a + l.monthly, 0)
  const max = scaleMax || Math.max(limit, ...rows.map((r) => existing + r.newInst)) * 1.12
  const x = (v) => `${(v / max) * 100}%`

  return (
    <div className="rekha">
      <div className="rekha-plot">
        <div className={`rekha-line ${limit / max > 0.72 ? 'flip' : ''}`} style={{ left: x(limit) }}>
          <span className="rekha-tag">
            Safe limit <b>{tk(limit)}</b>/month
          </span>
        </div>
        {rows.map((r) => {
          const total = existing + r.newInst
          const over = total - limit
          return (
            <div className="rekha-row" key={r.label}>
              <div className="rekha-label">
                <span>{r.label}</span>
                <span className={over > 0 ? 'over' : 'under'}>
                  {over > 0 ? `${tk(over)} over the line` : over === 0 ? 'Right at the line' : `${tk(-over)} below the line`}
                </span>
              </div>
              <div className="rekha-track">
                {loans.map((l) => (
                  <div
                    key={l.lender}
                    className="rk-seg"
                    title={`${l.lender}: ${tk(l.monthly)}`}
                    style={{ width: grown ? x(l.monthly) : 0, background: TYPE_COLOR[l.type] }}
                  />
                ))}
                <div
                  className={`rk-seg rk-new ${over > 0 ? 'is-over' : ''}`}
                  title={`New instalment: ${tk(r.newInst)}`}
                  style={{ width: grown ? x(r.newInst) : 0 }}
                />
                <span className="rk-total" style={{ left: grown ? x(total) : 0 }}>{tk(total)}</span>
              </div>
            </div>
          )
        })}
      </div>
      <div className="rekha-key">
        <span><i style={{ background: 'var(--indigo-2)' }} />MFI loans</span>
        <span><i style={{ background: 'var(--jute)' }} />Moneylender</span>
        <span><i style={{ background: 'var(--digital)' }} />Digital loan</span>
        <span><i style={{ background: 'var(--river-2)' }} />New loan, within limit</span>
        <span><i className="key-new" />New loan, past limit</span>
      </div>
    </div>
  )
}

/* Compact version for the applications list. */
export function MiniRekha({ existing, newInst, limit }) {
  const total = existing + newInst
  const max = Math.max(limit, total) * 1.15
  const x = (v) => `${(v / max) * 100}%`
  return (
    <div className="mini">
      <div className="mini-track">
        <div className="mini-old" style={{ width: x(existing) }} />
        <div className={`mini-new ${total > limit ? 'is-over' : ''}`} style={{ width: x(newInst) }} />
      </div>
      <div className="mini-line" style={{ left: x(limit) }} />
    </div>
  )
}

export function RiskDial({ prob, tone }) {
  const r = 46
  const c = 2 * Math.PI * r
  const grown = useGrow()
  return (
    <svg className={`dial ${tone}`} width="120" height="120" viewBox="0 0 120 120" role="img" aria-label={`Debt-spiral risk ${pct(prob)}`}>
      <circle cx="60" cy="60" r={r} className="dial-bg" />
      <circle
        cx="60" cy="60" r={r} className="dial-fg"
        strokeDasharray={c} strokeDashoffset={grown ? c * (1 - prob) : c}
        transform="rotate(-90 60 60)"
      />
      <text x="60" y="66" textAnchor="middle" className="dial-num">{pct(prob)}</text>
    </svg>
  )
}
