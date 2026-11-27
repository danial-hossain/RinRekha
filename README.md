# RinRekha

**Responsible lending, before the loan.**

RinRekha is an explainable decision-support system that helps microfinance institutions (MFIs) in Bangladesh tell productive borrowing from distress-driven borrowing before a new loan is approved, and recommend an affordable loan amount, tenure and repayment schedule.

Team AZOIC · Aethermind 2026 National Innovation Challenge · Category 2.4 Fintech & Financial Inclusion

- **Live mockup:** _add your Vercel link here_
- **Pitch video:** _add your YouTube link here_

## The problem

Microfinance lending in Bangladesh grew 19.5% in FY2026, but the recovery-to-disbursement ratio fell from 99% to 94% in two years. BIDS research found that 79% of the poorest 20% of rural households spend more than 40% of their income on loan instalments, and that borrowing to repay existing debts rose from 8% to 17%. Many borrowers keep repaying on time by taking new loans, drawing down savings, selling assets or cutting food and healthcare spending, so repayment records alone hide the distress.

## What this prototype shows (Round 1)

This repository currently contains **only a static frontend mockup** with hand-written sample data, as allowed for Round 1. **No AI model, backend, database or live data runs in this prototype.**

The core loan officer flow:

1. **Applications:** list of pending loan applications with their assessment.
2. **New assessment:** borrower request, household cash flow (income as a range) and existing loans from several sources.
3. **Assessment result:**
   - classification: Productive, Stretched or Distress-driven, plus a 12-month debt-spiral risk;
   - factor-by-factor explanation and hidden distress signals;
   - monthly budget with a flood-season climate stress test;
   - recommended amount, tenure and seasonal schedule;
   - officer review with missing-data warnings and an audit log.
4. **How it works:** the 8-layer system architecture and planned technology.

## Planned architecture (build phase, 11 to 20 December 2026)

1. Data acquisition (CSV import, MF-CIB check, consented MFS statement, borrower declaration, climate data)
2. Feature engineering (cross-lender debt-service ratio, borrowing-to-repay signal, income volatility, essential expenses)
3. Hybrid AI model (GRU/LSTM on instalment history + XGBoost)
4. Climate stress test
5. Explainable AI (SHAP to plain-language reasons)
6. Loan optimisation
7. Governance and human review
8. Delivery (officer web app, portfolio dashboard, API)

## Run locally

```bash
npm install
npm run dev
```

Build for production with `npm run build` (output in `dist/`).

## Deploy to Vercel

Import this repository in Vercel. Framework preset: **Vite**, build command `npm run build`, output directory `dist`.

## AI and outside tools used (Aethermind rulebook 7.2)

- **Claude (Anthropic):** helped write the frontend mockup code and the sample data in this repository.
- **Google Gemini (video generation):** generated the cinematic footage in the pitch video. That footage is labelled "AI-generated footage" in the video.
- **Open-source libraries:** React, React Router, Vite.

All sample borrowers, numbers and explanations in this mockup are fictional and for demonstration only.
