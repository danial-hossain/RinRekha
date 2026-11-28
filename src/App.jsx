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
import NewAssessment from "./pages/NewAssessment.jsx";
import Result from "./pages/Result.jsx";
import HowItWorks from "./pages/HowItWorks.jsx";
import Borrower from "./pages/Borrower.jsx";
import { Icon } from "./components.jsx";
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
              <span>Room for an additional instalment</span>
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
            <Link className="button secondary" to="/borrower">
              Open Borrower Portal <span lang="bn">· বাংলা</span>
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
    workspacePage = ["/workspace", "/applications"].includes(location.pathname);
  const [language, setLanguage] = useState("bn"),
    [officerLanguage, setOfficerLanguage] = useState("en"),
    [hardship, setHardship] = useState(false);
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
              ["/assess", "New Assessment", "নতুন মূল্যায়ন"],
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
              title="Sample officer: Md. Rafiqul Islam"
            >
              RI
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
              <Dashboard hardship={hardship} language={officerLanguage} />
            }
          />
          <Route
            path="/applications"
            element={
              <Dashboard
                listOnly
                hardship={hardship}
                language={officerLanguage}
              />
            }
          />
          <Route path="/assess" element={<NewAssessment />} />
          <Route path="/result/:id" element={<Result />} />
          <Route path="/how" element={<HowItWorks />} />
          <Route
            path="/borrower/*"
            element={
              <Borrower
                language={language}
                onHardship={() => setHardship(true)}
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
    </div>
  );
}
