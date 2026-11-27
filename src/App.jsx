import { NavLink, Route, Routes, Navigate } from 'react-router-dom'
import Dashboard from './pages/Dashboard.jsx'
import NewAssessment from './pages/NewAssessment.jsx'
import Result from './pages/Result.jsx'
import HowItWorks from './pages/HowItWorks.jsx'
import { branch } from './data.js'

function Logo() {
  return (
    <div className="logo">
      <svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true">
        <rect width="34" height="34" rx="9" fill="#F7F8FA" />
        <path d="M5 23 C11 23 12 12 17 12 S23 19 29 9" stroke="#1E2A78" strokeWidth="2.6" fill="none" strokeLinecap="round" />
        <path d="M4 20 H30" stroke="#C8312B" strokeWidth="2" strokeDasharray="3 2.5" strokeLinecap="round" />
      </svg>
      <div>
        <div className="logo-name">RinRekha</div>
        <div className="logo-bn" lang="bn">ঋণরেখা</div>
      </div>
    </div>
  )
}

export default function App() {
  return (
    <div className="shell">
      <aside className="side">
        <Logo />
        <nav>
          <NavLink to="/" end>Applications</NavLink>
          <NavLink to="/assess">New assessment</NavLink>
          <NavLink to="/how">How it works</NavLink>
        </nav>
        <div className="side-foot">
          <div className="who">{branch.officer}</div>
          <div className="where">Loan officer, {branch.name}</div>
        </div>
      </aside>
      <main className="main">
        <div className="proto-banner">
          Round 1 prototype with sample data. No AI model, database or live data runs here.
        </div>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/assess" element={<NewAssessment />} />
          <Route path="/result/:id" element={<Result />} />
          <Route path="/how" element={<HowItWorks />} />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </main>
    </div>
  )
}
