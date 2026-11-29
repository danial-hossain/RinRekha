# RinRekha (ঋণরেখা) — Responsible lending, before the loan

A bilingual (Bangla/English) decision-support prototype for microfinance field officers, branch managers, and borrowers that sets a household Safe Line before lending and spots repayment stress early.

- **Live demo:** [https://rinrekha.vercel.app](https://rinrekha.vercel.app) *(placeholder)*
- **Demo video:** `[Add video link here]`
- **Team:** Team AZOIC — `[Member 1]`, `[Member 2]`, `[Member 3]`, `[Member 4]`

---

## The Problem

- **On-time repayment can hide a debt spiral:** In Bangladesh's microfinance sector, high headline repayment rates can mask households borrowing from one lender to pay another until distress hits (MRA, June 2025; BIDS, 2026).
- **Fragmented debt records:** Without shared visibility across MFIs, cooperatives, and informal lenders, loan officers assess new requests without seeing a household's full monthly instalment burden (Bangladesh Bank Financial Inclusion Report, 2025; The Financial Express, Nov 2026).
- **Climate shocks turn thin margins into default:** Floods and seasonal income drops rapidly erase household buffers in riverine and coastal districts, turning manageable instalments into arrears if terms cannot flex (UN, Aug 2024).

### Sources
- Microcredit Regulatory Authority (MRA), June 2025
- Bangladesh Bank, *Financial Inclusion Report*, 2025
- Bangladesh Institute of Development Studies (BIDS), 2026
- *The Financial Express*, November 2026
- United Nations (UN), August 2024

---

## What the Prototype Shows

- **Officer Workspace (`#/workspace`):** Daily plan, flood-watch alert, rule-ranked **Focus for today** households with human-readable reasons, branch repayment health, and hardship inbox alerts.
- **Applications & Safe Line Assessment (`#/applications`, `#/applications/new`, `#/result/RB-2041`):** Household cash-flow Safe Line (`Income − essential expenses − emergency buffer − existing instalments`), debt-to-income ratio, seasonal income mode, shock stress-testing with a fairness guard (climate/disaster risk adjusts terms, never rejects), and existing-borrower repayment history signals.
- **Collect Instalment with Warning Signals (`#/officer/collect`):** Meeting brief, attention-sorted due list, payment recording (including partial and "Came but couldn't pay"), offline sync queue simulation, and End-of-Day summary.
- **Follow-Up & Restructuring (`#/officer/followup/:borrowerId`):** Structured follow-up reason capture, Safe Line re-check, extended-term / grace options, and submission to the branch manager.
- **Branch Manager Approvals (`#/manager/approvals`):** Review queue for restructuring proposals and modified loan decisions with Approve / Send back actions and an audit log.
- **Borrower Portal (`#/borrower`):** Bangla-first interface with Safe Line capacity, alternative loan offers, digital passbook QR, early hardship request (Financial SOS), and live updates when a revised instalment is approved.

---

## Demo Walkthrough (Rahima's Story)

You can also open the floating **Demo guide** button in the bottom-right corner of the app to jump through each step:

1. **Workspace (`#/workspace`):** Rahima Begum (`RB-2041`) appears as **Focus #1** because her delays grew from 2 to 7 days, her last instalment was partial, and she is requesting Tk 40,000.
2. **Collect instalment (`#/officer/collect`):** Open today's collection for Shapla Centre Group A and record Rahima as **"Came but couldn't pay"**.
3. **End-of-day summary:** Open the End-of-day summary and click **Follow up** for Rahima.
4. **Follow-up case (`#/officer/followup/RB-2041`):** Record the household reason, re-check her Safe Line, choose an **extended term** within her safe capacity, and **Send to manager**.
5. **Branch manager (`#/manager/approvals`):** Switch the demo role to **Branch manager** (`Shirin Sultana`) and click **Approve**.
6. **Back to Officer (`#/officer/followup/RB-2041`):** Switch back to **Field officer** (`Tanvir Hasan`) and confirm the plan status is **Approved**.
7. **Applications (`#/applications` → `#/result/RB-2041`):** View Rahima's Tk 40,000 request showing **Distress-driven** with her recent repayment signals as reasons.
8. **Borrower Portal (`#/borrower`):** Switch to **Borrower** and see Rahima's approved new monthly instalment in simple Bangla.

---

## Current Status

Round 1 static frontend mockup. All data is fictional. AI outputs are simulated with transparent rules; models (XGBoost, SHAP, pattern detection) will be built during the official build phase (11–20 Dec 2026).

---

## Tech Stack & Running Locally

- **Frontend:** React 18, React Router 6, Vite 5, custom CSS + `@fontsource/dm-sans`, `@fontsource/lora`, `@fontsource/noto-sans-bengali`
- **Testing & Linting:** Node test runner with JSDOM (`npm test`), ESLint (`npm run lint`)

```bash
npm install
npm run dev
npm run build
```

---

## AI and Outside Tools Used

- **Claude:** Research synthesis, problem statement refinement, design concepts, and UI/workflow prompts.
- **Antigravity:** Frontend code assistance, component implementation, and consistency checks.
- **Gemini:** AI-generated intro video clips.
- **Gamma:** Pitch deck creation.

*All AI-generated images and video are labelled as AI-generated.*

---

## Licence

This project is open-source under the [MIT License](LICENSE).
