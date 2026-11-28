import { useState } from "react";
import { Link } from "react-router-dom";
import { applications, categories, scenarios, tk } from "../data.js";
import { Badge, Icon, Modal, SafeLine } from "../components.jsx";
import { BranchPulse } from "../immersive.jsx";
export function ApplicationQueue() {
  const [search, setSearch] = useState(""),
    [category, setCategory] = useState("All assessments"),
    [quick, setQuick] = useState(null),
    [expanded, setExpanded] = useState(null);
  const rows = applications.filter(
    (a) =>
      (category === "All assessments" || a.category === category) &&
      `${a.name} ${a.id} ${a.place}`
        .toLowerCase()
        .includes(search.toLowerCase()),
  );
  return (
    <section className="queue">
      <div className="queue-heading">
        <div>
          <p className="eyebrow">One household at a time</p>
          <h2>
            Applications to review <span className="count">08</span>
          </h2>
        </div>
        <div className="queue-controls">
          <label className="search">
            <Icon name="search" size={18} />
            <input
              aria-label="Search sample applications"
              placeholder="Search name or sample ID"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
          <select
            aria-label="Filter by assessment"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            <option>All assessments</option>
            {categories.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </div>
      </div>
      <div className="queue-columns">
        <span>Household</span>
        <span>Requested</span>
        <span>Safe Line</span>
        <span>Provisional assessment</span>
        <span>Quick view</span>
      </div>
      {rows.map((a) => (
        <div className="queue-item" key={a.id}>
          <div className="application-row">
            <button
              className="borrower-name"
              aria-expanded={expanded === a.id}
              onClick={() => setExpanded(expanded === a.id ? null : a.id)}
            >
              <span className="avatar">{a.initials}</span>
              <span>
                <b>{a.name}</b>
                <small>
                  {a.id} ·{" "}
                  {a.lenders === null
                    ? "Lenders unknown"
                    : `${a.lenders} known ${a.lenders === 1 ? "lender" : "lenders"}`}
                </small>
              </span>
            </button>
            <div className="request-amount">
              {tk(a.amount)}
              <small>{a.status}</small>
            </div>
            <div className="queue-safe">
              {a.capacity ? (
                <SafeLine
                  compact
                  existing={a.existing}
                  capacity={a.capacity}
                  scenario={a}
                />
              ) : (
                <span className="missing">— Information needed</span>
              )}
            </div>
            <Badge category={a.category} />
            <button className="quiet-button" onClick={() => setQuick(a)}>
              View details
            </button>
          </div>
          {expanded === a.id && (
            <div className="expanded-row">
              <p>{a.note}</p>
              <span>
                {a.occupation} · {a.place}
              </span>
              <button className="text-link" onClick={() => setQuick(a)}>
                Open quick view
              </button>
            </div>
          )}
        </div>
      ))}
      {!rows.length && (
        <p className="empty-state" role="status">
          No sample applications match. Try another name or category.
        </p>
      )}
      <p className="fine queue-foot">
        Provisional sample categories require human verification. Missing
        information never means zero risk.
      </p>
      {quick && (
        <Modal drawer title={quick.name} close={() => setQuick(null)}>
          <p className="muted">
            {quick.id} · {quick.occupation}
            <br />
            {quick.place}
          </p>
          <Badge category={quick.category} />
          <dl className="summary-list">
            <div>
              <dt>Requested loan</dt>
              <dd>{tk(quick.amount)}</dd>
            </div>
            <div>
              <dt>Known active lenders</dt>
              <dd>{quick.lenders ?? "Unknown"}</dd>
            </div>
            <div>
              <dt>Status</dt>
              <dd>{quick.status}</dd>
            </div>
          </dl>
          <p>{quick.note}</p>
          {quick.capacity ? (
            <SafeLine
              compact
              scenario={quick}
              existing={quick.existing}
              capacity={quick.capacity}
            />
          ) : (
            <p className="notice">
              Verify before deciding. Essential information is missing.
            </p>
          )}
          {quick.id === "RB-2041" ? (
            <Link
              className="button primary full"
              to={`/result/${quick.id}`}
              onClick={() => setQuick(null)}
            >
              Explore household assessment
            </Link>
          ) : (
            <p className="fine">
              Summary-only fictional profile. The complete financial story is
              demonstrated with Rahima Begum.
            </p>
          )}
        </Modal>
      )}
    </section>
  );
}
export default function Dashboard({ listOnly = false, hardship }) {
  return (
    <div className="page workspace">
      <div className="workspace-meta">
        <span>
          Kazipur branch <span className="separator">/</span> Officer workspace
        </span>
        <span>Sample day · 28 November 2026</span>
      </div>
      <header className="page-heading">
        <div>
          <p className="eyebrow">
            {listOnly ? "Application queue" : "Good morning, Rafiqul"}
          </p>
          <h1>
            {listOnly ? (
              <>
                Every application.
                <br />A household behind it.
              </>
            ) : (
              <>
                Better decisions.
                <br />
                <span>Stronger households.</span>
              </>
            )}
          </h1>
          <p>
            You have <b>8 fictional applications</b> waiting for review.
            <br />
            Start with the household that needs a closer look.
          </p>
        </div>
        <Link className="button secondary" to="/assess">
          <Icon name="plus" size={18} />
          New assessment
        </Link>
      </header>
      <BranchPulse hardship={hardship} />
      {!listOnly && (
        <section className="priority-panel">
          <div className="priority-content">
            <p className="eyebrow">
              <span className="attention-dot" aria-hidden="true" /> Priority
              application <span className="separator">/</span> RB-2041
            </p>
            <div className="priority-person">
              <span className="avatar large">RB</span>
              <div>
                <h2>Rahima Begum</h2>
                <p className="muted">
                  Small business owner · Kazipur, Sirajganj
                </p>
              </div>
            </div>
            <div className="priority-facts">
              <div>
                <span>Requested loan</span>
                <strong>Tk 40,000</strong>
              </div>
              <div>
                <span>Known active lenders</span>
                <strong>
                  04 <small>lenders</small>
                </strong>
              </div>
            </div>
            <p className="priority-note">
              On-time repayments tell only half the story. Her requested
              instalment leaves essential needs under pressure.
            </p>
            <Link className="button primary" to="/result/RB-2041">
              Review application
            </Link>
          </div>
          <div className="priority-visual">
            <div className="visual-title">
              <span className="eyebrow">Household capacity snapshot</span>
              <Badge category="Distress-driven" />
            </div>
            <div className="capacity-statement">
              <span>Beyond the Safe Line</span>
              <strong>
                Tk 1,333<span>/month</span>
              </strong>
              <p>
                The proposed monthly principal exceeds{" "}
                <br className="desktop-break" />
                estimated additional repayment capacity.
              </p>
            </div>
            <SafeLine compact scenario={scenarios[0]} />
            <div className="snapshot-labels">
              <span>
                Existing + proposed
                <br />
                <b>Tk 12,333</b>
              </span>
              <span>
                Total instalment capacity
                <br />
                <b>Tk 11,000</b>
              </span>
            </div>
            <p className="fine">
              Predefined illustration · before service charges
            </p>
          </div>
        </section>
      )}
      <div className="climate-notice">
        <Icon name="water" />
        <p>
          <b>Simulated flood scenario.</b> Households with seasonal income may
          require additional review.
        </p>
        <Link to="/result/RB-2041#time-machine">Explore scenario</Link>
      </div>
      {hardship && (
        <div className="notice">
          <Icon name="heart" />
          <div>
            <b>Sample hardship request · Rahima Begum</b>
            <p>
              Borrower has explored Financial SOS. Review assistance or
              repayment changes; no message was sent.
            </p>
          </div>
        </div>
      )}
      <details className="hardship-preview">
        <summary>Sample hardship inbox · 1 predefined request</summary>
        <p>
          Rahima Begum · Income has fallen · Officer review pending. Explore
          restructuring and institutional assistance. Relief is not guaranteed.
        </p>
      </details>
      <ApplicationQueue />
    </div>
  );
}
