import { Link, useNavigate } from 'react-router-dom'
import { borrowers, queue, tk, pct, sum, instalment, safeLimit } from '../data.js'
import { ClassBadge, MiniRekha } from '../components.jsx'

function rowData(q) {
  const b = borrowers[q.id]
  if (!b) return { ...q, detail: false }
  return {
    ...q,
    name: b.name,
    village: b.village.split(',')[0],
    requested: b.requested,
    cls: b.result.cls,
    prob: b.result.prob,
    existing: sum(b.loans.map((l) => l.monthly)),
    newInst: instalment(b.requested, b.requestedTenure),
    limit: safeLimit(b.income.avg, sum(b.expenses.map((e) => e.v))),
    detail: true,
  }
}

export default function Dashboard() {
  const nav = useNavigate()
  const rows = queue.map(rowData)
  const pending = rows.filter((r) => r.status === 'Pending review').length
  const over = rows.filter((r) => r.existing + r.newInst > r.limit).length

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Who can safely take another loan?</h1>
          <p className="lede">
            {pending} applications are waiting for review at Kazipur. {over} of {rows.length} would push the household past its safe limit if approved as requested.
          </p>
        </div>
        <Link to="/assess" className="btn primary">New assessment</Link>
      </div>

      <div className="flood-alert">
        <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M2 15c2 0 2-1.5 4-1.5S8 15 10 15s2-1.5 4-1.5 2 1.5 4 1.5 2-1.5 4-1.5M2 19c2 0 2-1.5 4-1.5S8 19 10 19s2-1.5 4-1.5 2 1.5 4 1.5 2-1.5 4-1.5M12 3v7m-3-3 3 3 3-3" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>
        <div>
          <b>Flood season starts in July.</b> Char villages in Sirajganj lose about a third of household income from July to September. Assessments include this stress test.
        </div>
      </div>

      <div className="apps">
        <div className="apps-head">
          <span>Borrower</span>
          <span className="num">Requested</span>
          <span>Monthly instalments vs safe limit</span>
          <span>Assessment</span>
          <span className="num">Spiral risk</span>
          <span>Status</span>
        </div>
        {rows.map((r) => (
          <div
            key={r.id}
            className={`app-row ${r.detail ? 'clickable' : ''}`}
            onClick={() => r.detail && nav(`/result/${r.id}`)}
            onKeyDown={(e) => r.detail && e.key === 'Enter' && nav(`/result/${r.id}`)}
            tabIndex={r.detail ? 0 : -1}
            role={r.detail ? 'link' : undefined}
          >
            <div>
              <div className="app-name">{r.name}</div>
              <div className="app-sub">{r.village}, {r.id}</div>
            </div>
            <div className="num app-amt">{tk(r.requested)}</div>
            <MiniRekha existing={r.existing} newInst={r.newInst} limit={r.limit} />
            <div><ClassBadge cls={r.cls} /></div>
            <div className="num app-risk">{pct(r.prob)}</div>
            <div className={`app-status ${r.status === 'Pending review' ? 'pending' : ''}`}>{r.status}</div>
          </div>
        ))}
        <div className="apps-key">
          <span><i className="k-old" />Existing instalments</span>
          <span><i className="k-ok" />Requested loan, within limit</span>
          <span><i className="k-new" />Requested loan, past limit</span>
          <span><i className="k-line" />Safe limit</span>
        </div>
      </div>
    </div>
  )
}
