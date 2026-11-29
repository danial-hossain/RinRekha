import { useEffect, useState } from "react";
import {
  Link,
  NavLink,
  Route,
  Routes,
  Navigate,
  useLocation,
  useNavigate,
} from "react-router-dom";
import Dashboard from "./pages/Dashboard.jsx";
import Workspace from "./pages/Workspace.jsx";
import NewAssessment from "./pages/NewAssessment.jsx";
import Result from "./pages/Result.jsx";
import HowItWorks from "./pages/HowItWorks.jsx";
import Borrower from "./pages/Borrower.jsx";
import CollectInstalment from "./pages/CollectInstalment.jsx";
import FollowUpCase from "./pages/FollowUpCase.jsx";
import HardshipInbox from "./pages/HardshipInbox.jsx";
import {
  activeLoansByBorrower,
  applications as initialApplications,
  initialEarlyHardshipCases,
  initialRepaymentsByBorrower,
  initialTodaysDueList,
} from "./data.js";
import { getPerson, STAFF } from "./data/people.js";
import { applyPaymentWithArrears } from "./lib/repaymentSignals.js";
import {
  INITIAL_INCOME_EVIDENCE,
  summarizeIncomeEvidence,
} from "./lib/incomeEvidence.js";
import { DemoGuide, Icon } from "./components.jsx";
import {
  PrincipleTicker,
  RiverScene,
  Stitch,
  useScrollReveal,
  useScrolledFlag,
} from "./immersive.jsx";
export function Logo() {
  return (
    <Link className="logo" to="/" aria-label="RinRekha home">
      <span className="logo-mark">
        <Icon size={28} />
      </span>
      <span>
        RinRekha
        <span className="logo-bn" lang="bn">
          ঋণরেখা
        </span>
      </span>
    </Link>
  );
}
function Entry() {
  return (
    <>
      <div className="entry">
        <div className="entry-glow" aria-hidden="true" />
        <section className="entry-intro">
          <p className="eyebrow">Responsible finance, rooted in real life</p>
          <h1>
            Responsible lending,
            <br />
            <em>before the loan.</em>
          </h1>
          <p className="entry-lede">
            A repayment record tells you what was paid.
            <br className="desktop-break" /> A household’s story tells you what
            it cost.
          </p>
          <div className="entry-officer">
            <span className="entry-role">For loan officers</span>
            <h2>
              Understand the household. <br />
              Make a considered decision.
            </h2>
            <p>
              Review known obligations, protect essential needs and explore loan
              terms with a clearer view of the whole household.
            </p>
            <Link to="/workspace" className="button primary">
              Open Officer Workspace
            </Link>
            <small>Fictional applications. Human judgement.</small>
          </div>
          <p className="entry-team">
            RinRekha <span>·</span> ঋণরেখা <span>·</span> Team AZOIC
          </p>
        </section>
        <aside className="entry-aside">
          <div className="entry-budget">
            <div className="entry-budget-head">
              <span>A household, before a loan</span>
              <span>Sample story</span>
            </div>
            <p className="entry-person">Rahima’s month</p>
            <div className="entry-income">
              <span>Income coming in</span>
              <strong>Tk 25,000</strong>
            </div>
            <div
              className="entry-allocation"
              role="img"
              aria-label="Income allocation: essentials 48%, existing instalments 36%, emergency buffer 8%, remaining capacity 8%"
            >
              <span />
              <span />
              <span />
              <span />
            </div>
            <div className="entry-budget-row">
              <span>Essential household needs</span>
              <b>Tk 12,000</b>
            </div>
            <div className="entry-budget-row">
              <span>Existing instalments</span>
              <b>Tk 9,000</b>
            </div>
            <div className="entry-budget-row">
              <span>Emergency buffer</span>
              <b>Tk 2,000</b>
            </div>
            <div className="entry-remainder">
              <span>
                Room for a new loan’s instalment{" "}
                <span lang="bn" className="fine">
                  (নতুন ঋণের কিস্তির জন্য জায়গা)
                </span>
              </span>
              <strong>Tk 2,000</strong>
              <p>A smaller number. A much bigger responsibility.</p>
            </div>
            <Link to="/result/RB-2041" className="text-link">
              Explore this fictional household
            </Link>
          </div>
          <div className="entry-borrower">
            <p className="eyebrow" lang="bn">
              আপনার পরিবারের প্রয়োজন আগে
            </p>
            <h2 lang="bn">ঋণের আগে, একটু বুঝে নিই।</h2>
            <p>
              Apply for a loan, understand repayment capacity and request
              financial assistance.
            </p>
            <Link className="button secondary entry-borrower-btn" to="/borrower">
              Open Borrower Portal <span lang="bn">· বরোয়ার পোর্টাল খুলুন</span>
            </Link>
          </div>
        </aside>
      </div>
      <section className="scene-band" aria-labelledby="scene-title">
        <RiverScene />
        <div className="scene-caption">
          <p className="eyebrow">Kazipur, on the banks of the Jamuna</p>
          <h2 id="scene-title">
            Every household has a line
            <br />
            <em>it should never be pushed beyond.</em>
          </h2>
          <p>
            Rivers rise. Harvests change. Instalments stay. RinRekha draws the
            Safe Line before the loan, so the next season does not wash a family
            under.
          </p>
        </div>
      </section>
      <PrincipleTicker />
      <section className="entry-pillars" aria-label="What RinRekha looks at">
        {[
          [
            "01",
            "The whole month",
            "Income, essentials, every known instalment and a buffer, before any new borrowing.",
          ],
          [
            "02",
            "Beneath the record",
            "On-time repayment can hide a household borrowing from one lender to pay another.",
          ],
          [
            "03",
            "When the river rises",
            "Hypothetical flood and income stress tests, never an automatic rejection.",
          ],
          [
            "04",
            "When repayment slips",
            "Meeting-day signals spot rising delays early, and a follow-up plan keeps the household under the line.",
          ],
          [
            "05",
            "A person decides",
            "Plain-language evidence for an officer who records and explains the final call.",
          ],
        ].map(([n, title, body]) => (
          <article key={n}>
            <span className="pillar-number">{n}</span>
            <Stitch />
            <h3>{title}</h3>
            <p>{body}</p>
          </article>
        ))}
      </section>
      <p className="entry-disclaimer">
        Prototype — Sample Data. Portal selection is a demonstration, with no
        authentication or access control.
      </p>
    </>
  );
}
export default function App() {
  const location = useLocation(),
    nav = useNavigate();
  const borrower = location.pathname.startsWith("/borrower"),
    entry = location.pathname === "/",
    workspacePage =
      [
        "/workspace",
        "/applications",
        "/applications/new",
        "/how",
      ].includes(location.pathname) ||
      location.pathname.startsWith("/officer/collect") ||
      location.pathname.startsWith("/officer/followup") ||
      location.pathname.startsWith("/officer/hardship");
  const [language, setLanguage] = useState("bn"),
    [officerLanguage, setOfficerLanguage] = useState("en"),
    [hardship, setHardship] = useState(false),
    [applicationsList, setApplicationsList] = useState(initialApplications),
    [recentAddedId, setRecentAddedId] = useState(null),
    [activeLoans, setActiveLoans] = useState(activeLoansByBorrower),
    [followupPlans, setFollowupPlans] = useState({}),
    [loanDecisions, setLoanDecisions] = useState([
      {
        id: "dec-2041",
        borrowerId: "RB-2041",
        oldAmount: 40000,
        oldMonthly: 3333,
        newAmount: 20000,
        newMonthly: 1667,
        months: 12,
        withinSafeLine: true,
        status: "awaiting_approval",
        noteEn: "Reduced loan amount keeps monthly principal within Safe Line.",
        noteBn: "কম ঋণের পরিমাণ মাসিক কিস্তিকে নিরাপদ সীমার ভেতরে রাখে।",
      },
    ]),
    [auditLog, setAuditLog] = useState([]),
    [otherLoanPressureIds, setOtherLoanPressureIds] = useState([]),
    [earlyHardshipCases, setEarlyHardshipCases] = useState(
      initialEarlyHardshipCases,
    ),
    [repaymentsByBorrower, setRepaymentsByBorrower] = useState(
      initialRepaymentsByBorrower,
    ),
    [dueList, setDueList] = useState(initialTodaysDueList),
    [isOffline, setIsOffline] = useState(false),
    [pendingSyncCount, setPendingSyncCount] = useState(0),
    [incomeEvidence, setIncomeEvidence] = useState(INITIAL_INCOME_EVIDENCE),
    [complaints, setComplaints] = useState([]);

  const handleAddComplaint = ({ category, categoryEn, note }) => {
    setComplaints((prev) => [
      {
        id: `cmp-${Date.now()}`,
        borrowerId: "RB-2041",
        category,
        categoryEn,
        note,
        status: "Received",
        when: "2026-11-30",
      },
      ...prev,
    ]);
  };

  const evidenceSummary = summarizeIncomeEvidence(incomeEvidence);
  const effectiveApplications = evidenceSummary.hasEvidence
    ? applicationsList.map((app) =>
        app.id === "RB-3012"
          ? {
              ...app,
              status: "Awaiting review",
              category: evidenceSummary.recalculatedCategory,
              existing: 0,
              within: 1667,
              over: 0,
              capacity: 6000,
              incomeEvidenceSummary: evidenceSummary,
              note: `Income estimated from: ${evidenceSummary.sourceNamesEn} · officer to verify.`,
              noteBn: `আয় অনুমিত: ${evidenceSummary.sourceNamesBn} · কর্মকর্তা যাচাই করবেন।`,
            }
          : app,
      )
    : applicationsList;
  const handleFlagOtherLoanPressure = (borrowerId) => {
    setOtherLoanPressureIds((prev) =>
      prev.includes(borrowerId) ? prev : [...prev, borrowerId],
    );
  };
  const handleRaiseEarlyHardship = (entry) => {
    const rahima = getPerson("RB-2041");
    setEarlyHardshipCases((prev) => [
      {
        id: `early-${Date.now()}`,
        borrowerId: rahima.id,
        borrowerName: rahima.name,
        borrowerNameBn: rahima.nameBn,
        ...entry,
      },
      ...prev,
    ]);
  };
  const handleProposePlan = (borrowerId, plan) => {
    setFollowupPlans((prev) => ({ ...prev, [borrowerId]: plan }));
  };
  const handleApprovePlan = (borrowerId, planArg) => {
    const plan = planArg || followupPlans[borrowerId];
    if (!plan) return;
    setFollowupPlans((prev) => ({
      ...prev,
      [borrowerId]: { ...plan, status: "approved" },
    }));
    if (plan.newMonthly > 0) {
      setActiveLoans((prev) => ({
        ...prev,
        [borrowerId]: {
          ...(prev[borrowerId] || {}),
          scheduledInstalment: plan.newMonthly,
          nextDueDate: plan.nextDueDate || prev[borrowerId]?.nextDueDate,
        },
      }));
      setDueList((prev) =>
        prev.map((row) =>
          row.id === borrowerId ? { ...row, scheduled: plan.newMonthly } : row,
        ),
      );
    }
    setAuditLog((prev) => [
      {
        id: `audit-${Date.now()}`,
        who: STAFF.manager.name,
        when: "2026-11-30",
        change: `${borrowerId}: Tk ${plan.oldMonthly} → Tk ${plan.newMonthly} (${plan.optionEn})`,
      },
      ...prev,
    ]);
  };
  const handleApproveLoanDecision = (decisionId) => {
    setLoanDecisions((prev) =>
      prev.map((d) => (d.id === decisionId ? { ...d, status: "approved" } : d)),
    );
    const dec = loanDecisions.find((d) => d.id === decisionId);
    if (dec) {
      setAuditLog((prev) => [
        {
          id: `audit-${Date.now()}`,
          who: STAFF.manager.name,
          when: "2026-11-30",
          change: `${dec.borrowerId}: Loan Tk ${dec.oldAmount} → Tk ${dec.newAmount} (Approved)`,
        },
        ...prev,
      ]);
    }
  };
  const handleAddApplication = (newApp) => {
    setApplicationsList((prev) => [newApp, ...prev]);
    setRecentAddedId(newApp.id);
  };
  const handleAddRepayment = (borrowerId, newEntry) => {
    setRepaymentsByBorrower((prev) => ({
      ...prev,
      [borrowerId]: applyPaymentWithArrears(prev[borrowerId] || [], newEntry),
    }));
  };
  const handleUpdateDueList = (borrowerId, amountPaid, scheduled, savingsAdded = 0) => {
    setDueList((prev) =>
      prev.map((row) => {
        if (row.id !== borrowerId) return row;
        const paidToday = (row.paidToday || 0) + amountPaid;
        return {
          ...row,
          paidToday,
          savingsToday: (row.savingsToday || 0) + (Number(savingsAdded) || 0),
          status: paidToday >= scheduled ? "paid" : "partial",
        };
      }),
    );
  };
  // The borrower portal and the officer workspace keep separate languages.
  const activeLanguage = borrower ? language : officerLanguage,
    setActiveLanguage = borrower ? setLanguage : setOfficerLanguage,
    officerBn = workspacePage && officerLanguage === "bn";
  const scrolled = useScrolledFlag();
  useScrollReveal(location.pathname);
  useEffect(() => {
    window.scrollTo(0, 0);
    document.title = `RinRekha · ${borrower ? "Borrower Portal" : entry ? "Responsible lending" : "Officer Workspace"}`;
    document.documentElement.lang = borrower
      ? language
      : workspacePage
        ? officerLanguage
        : "en";
  }, [
    location.pathname,
    borrower,
    entry,
    language,
    workspacePage,
    officerLanguage,
  ]);
  return (
    <div
      className={`app ${borrower ? "borrower-app" : ""} ${entry ? "entry-app" : ""}`}
    >
      <a
        className="skip-link"
        href={location.pathname + "#main"}
        onClick={(e) => {
          e.preventDefault();
          document.getElementById("main")?.focus();
          document.getElementById("main")?.scrollIntoView();
        }}
      >
        Skip to content
      </a>
      <header className={`topbar ${scrolled ? "scrolled" : ""}`}>
        <Logo />
        {!entry && !borrower && (
          <nav className="glass-nav" aria-label="Officer navigation">
            {[
              ["/workspace", "Workspace", "কর্মক্ষেত্র"],
              ["/applications", "Applications", "আবেদনসমূহ"],
              ["/officer/collect", "Collect instalment", "কিস্তি সংগ্রহ"],
              ["/how", "How It Works", "কীভাবে কাজ করে"],
            ].map(([url, label, labelBn]) => (
              <NavLink key={url} to={url} lang={officerBn ? "bn" : "en"}>
                {officerBn ? labelBn : label}
              </NavLink>
            ))}
          </nav>
        )}
        <div className="header-actions">
          {(borrower || workspacePage) && (
            <label className="language-control">
              <span>{activeLanguage === "bn" ? "ভাষা" : "Language"}</span>
              <select
                className="language-button"
                aria-label="Language / ভাষা"
                value={activeLanguage}
                onChange={(e) => setActiveLanguage(e.target.value)}
              >
                <option value="bn" lang="bn">
                  বাংলা
                </option>
                <option value="en" lang="en">
                  English
                </option>
              </select>
            </label>
          )}
          <label className="role-switch">
            <span>Demo role</span>
            <select
              aria-label="Demonstration role, no access control"
              value={entry ? "entry" : borrower ? "borrower" : "officer"}
              onChange={(e) =>
                nav(
                  e.target.value === "officer"
                    ? "/workspace"
                    : e.target.value === "borrower"
                      ? "/borrower"
                      : "/",
                )
              }
            >
              <option value="entry">Choose a portal</option>
              <option value="officer">Officer Workspace</option>
              <option value="borrower">Borrower Portal</option>
            </select>
          </label>
          {!entry && !borrower && (
            <span
              className="officer-avatar"
              title={`Sample officer: ${STAFF.officer.name}`}
            >
              {STAFF.officer.initials}
            </span>
          )}
        </div>
      </header>
      <main id="main" tabIndex="-1">
        <Routes>
          <Route path="/" element={<Entry />} />
          <Route
            path="/workspace"
            element={
              <Workspace
                hardship={hardship}
                language={officerLanguage}
                repaymentsByBorrower={repaymentsByBorrower}
                applicationsList={effectiveApplications}
                dueList={dueList}
                earlyHardshipCases={earlyHardshipCases}
                followupPlans={followupPlans}
              />
            }
          />
          <Route
            path="/applications"
            element={
              <Dashboard
                listOnly
                hardship={hardship}
                language={officerLanguage}
                repaymentsByBorrower={repaymentsByBorrower}
                applicationsList={effectiveApplications}
                earlyHardshipCases={earlyHardshipCases}
                otherLoanPressureIds={otherLoanPressureIds}
                recentAddedId={recentAddedId}
                onDismissAdded={() => setRecentAddedId(null)}
              />
            }
          />
          <Route
            path="/applications/new"
            element={
              <NewAssessment
                language={officerLanguage}
                onAddApplication={handleAddApplication}
              />
            }
          />
          <Route
            path="/assess"
            element={<Navigate to="/applications/new" replace />}
          />
          <Route
            path="/officer/repayments"
            element={<Navigate to="/officer/collect" replace />}
          />
          <Route
            path="/officer/collect"
            element={
              <CollectInstalment
                language={officerLanguage}
                repaymentsByBorrower={repaymentsByBorrower}
                onAddRepayment={handleAddRepayment}
                dueList={dueList}
                onUpdateDueList={handleUpdateDueList}
                activeLoans={activeLoans}
                isOffline={isOffline}
                pendingSyncCount={pendingSyncCount}
                onToggleOffline={setIsOffline}
                onIncrementSync={() => setPendingSyncCount((c) => c + 1)}
                onClearSync={() => setPendingSyncCount(0)}
              />
            }
          />
          <Route
            path="/officer/collect/:borrowerId"
            element={
              <CollectInstalment
                language={officerLanguage}
                repaymentsByBorrower={repaymentsByBorrower}
                onAddRepayment={handleAddRepayment}
                dueList={dueList}
                onUpdateDueList={handleUpdateDueList}
                activeLoans={activeLoans}
                isOffline={isOffline}
                pendingSyncCount={pendingSyncCount}
                onToggleOffline={setIsOffline}
                onIncrementSync={() => setPendingSyncCount((c) => c + 1)}
                onClearSync={() => setPendingSyncCount(0)}
              />
            }
          />
          <Route
            path="/result/:id"
            element={
              <Result
                otherLoanPressureIds={otherLoanPressureIds}
                repaymentsByBorrower={repaymentsByBorrower}
                applicationsList={effectiveApplications}
                incomeEvidence={incomeEvidence}
                loanDecisions={loanDecisions}
                onApproveLoanDecision={handleApproveLoanDecision}
              />
            }
          />
          <Route
            path="/officer/followup/:borrowerId"
            element={
              <FollowUpCase
                language={officerLanguage}
                repaymentsByBorrower={repaymentsByBorrower}
                dueList={dueList}
                activeLoans={activeLoans}
                followupPlans={followupPlans}
                auditLog={auditLog}
                onProposePlan={handleProposePlan}
                onApprovePlan={handleApprovePlan}
                onFlagOtherLoanPressure={handleFlagOtherLoanPressure}
              />
            }
          />
          <Route
            path="/officer/hardship"
            element={
              <HardshipInbox
                language={officerLanguage}
                earlyHardshipCases={earlyHardshipCases}
                dueList={dueList}
                followupPlans={followupPlans}
                hardship={hardship}
                complaints={complaints}
              />
            }
          />
          <Route
            path="/manager/*"
            element={<Navigate to="/workspace" replace />}
          />
          <Route
            path="/how"
            element={<HowItWorks language={officerLanguage} />}
          />
          <Route
            path="/borrower/*"
            element={
              <Borrower
                language={language}
                onHardship={() => setHardship(true)}
                repaymentsByBorrower={repaymentsByBorrower}
                dueList={dueList}
                activeLoans={activeLoans}
                followupPlan={followupPlans["RB-2041"] || null}
                followupPlans={followupPlans}
                onRaiseEarlyHardship={handleRaiseEarlyHardship}
                onSubmitComplaint={handleAddComplaint}
                incomeEvidence={incomeEvidence}
                onUpdateIncomeEvidence={setIncomeEvidence}
              />
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <footer className="footer">
        <span>
          RinRekha{" "}
          <span className="muted">/ Responsible lending, before the loan.</span>
        </span>
        <span>
          Human-centred finance. <b>Team AZOIC</b>
        </span>
      </footer>
      <DemoGuide
        language={borrower ? language : officerLanguage}
      />
    </div>
  );
}
