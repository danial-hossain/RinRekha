# RinRekha (ঋণরেখা) — Responsible lending, before the loan

A bilingual (Bangla/English) decision-support prototype for microfinance loan officers and borrowers. It sets a household **Safe Line** before lending and spots repayment stress early.

- **Live demo:** https://rinrekha.vercel.app
- **Demo video (3 min):** https://youtu.be/okKP2ykNTm0
- **Pitch deck (PDF):** https://drive.google.com/file/d/1m8Qxrt0yQN4RJQsqiWK_qFzXYLeET7GD/view?usp=sharing
- **Team AZOIC:** Danial Hossain , Nusrat Jahan Tuli
- **Target SDG:** 1.4 (also supports 1.5 and 8.10)

## The problem

- **On-time repayment can hide a debt spiral.** 41% of rural borrowing households paid over 40% of their income in loan instalments (up from 22%). Among the poorest fifth, the figure is 79%. The share of loans taken to repay another loan rose from 8% to 17%. ([Kazi Iqbal, BIDS, BIDS–IFPRI workshop, 12 Oct 2026](https://southasia.ifpri.info/files/2026/11/IFPRI_Presentation-12.10.2026_v3_Kazi_Iqbal.pdf))
- **Overdue loans are still growing.** Overdue microfinance loans reached Tk 168.8 billion in FY2026. Their share of the portfolio fell to 8.14%. ([MRA data, The Financial Express, 19 Nov 2026](https://today.thefinancialexpress.com.bd/stock-corporate/mfi-overdue-loans-rise-to-tk-1688b-despite-falling-portfolio-share-1795021438))
- **Climate shocks erase thin household buffers.** The August 2024 flash floods affected 5.8 million people across 11 districts. ([UN Bangladesh, Situation Report No. 02, 30 Aug 2024](https://bangladesh.un.org/en/277637-bangladesh-eastern-flash-floods-2024-situation-report-no-02))
- **Scale.** 33.68 million reported borrowers of MRA-regulated MFIs (MRA, June 2025). 677 MFIs reported as of December 2025 ([Bangladesh Bank, Financial Inclusion Report 2025](https://www.bb.org.bd/pub/annual/finreport/finreport_2025.pdf)).
- **Initial practitioner insights** (qualitative, not sector-wide validation):
  - delayed credit information updates
  - incomplete informal debt records
  - irregular, unrecorded household income
  - reliance on manual field observations

## What the prototype shows

**Officer side**

- **Workspace** (`#/workspace`)
  - Day plan, with a flood-watch alert.
  - "Focus for today" ranking, with plain reasons.
  - Branch repayment health.
- **Applications and assessment** (`#/applications`, `#/applications/new`, `#/result/RB-2041`)
  - Safe Line = income − essential expenses − emergency buffer − existing instalments.
  - Simulated risk reading (72%) with reasons.
  - Debt X-ray across lenders.
  - Climate stress test with a fairness guard: climate risk changes terms, never rejects.
  - Safer alternatives and a decision panel with an audit timeline.
- **Collect instalment** (`#/officer/collect`)
  - Meeting brief ("Talk to Rahima before collecting").
  - Attention-sorted due list.
  - Identify the borrower by QR passbook, photo or list.
  - Record Paid, Partial, Couldn't pay or Absent.
  - Offline sync simulation and an End-of-day summary.
- **Follow-up and restructuring** (`#/officer/followup/RB-2041`)
  - Capture the reason and re-check the Safe Line.
  - Extended-term or grace options within the line.
  - "Sent for manager approval", then "Mark approved (demo)". There is no separate manager login.
- **Hardship inbox** (`#/officer/hardship`): early help requests from borrowers.
- **How it works** (`#/how`)
  - Animated system architecture with a "Follow Rahima" tour.
  - Data sources and safeguards.

**Borrower portal** (`#/borrower`, Bangla-first)

- Home showing the Safe Line and due instalments.
- Safe Line page with safer loan options.
- All loans and due dates in one place, plus a digital passbook QR.
- Application journey.
- Income evidence shared with consent.
- Financial SOS: early hardship request.
- Updates when a revised instalment is approved.

**AI moments (simulated in Round 1)**

- Short analysis sequences on the borrower Safe Line, Collect instalment and application result screens.
- Meeting brief and Focus ranking.
- Risk score with reasons.

## Demo walkthrough (Rahima's story)

The floating **Demo guide** button (bottom-right) jumps through each step.

1. **Workspace:** Rahima Begum (RB-2041) is Focus #1. Her delays are growing, her last instalment was partial, and she is asking for Tk 40,000.
2. **Collect instalment:** open today's meeting at Kazipur Shapla Centre · Group A and record Rahima as "Couldn't pay".
3. **End-of-day summary:** click **Follow up** for Rahima.
4. **Follow-up case:**
   - Record the reason and re-check her Safe Line.
   - Choose an extended term within her capacity.
   - Click **Send for manager approval**, then **Mark approved (demo)**.
5. **Applications → Result:** Rahima's Tk 40,000 request is on hold as Distress-driven, with repayment signals as reasons.
6. **Borrower portal** (Demo role → Borrower Portal): Rahima sees her revised monthly instalment in simple Bangla.

## Current status

This is a Round 1 static frontend prototype.

- **Data:** all data is fictional.
- **AI outputs:** simulated with transparent rules.
- **Build phase (11–20 Dec 2026):**
  - FastAPI backend.
  - XGBoost risk model with SHAP explanations, trained on proxy (Home Credit) and synthetic data.
  - Group pattern and payment-timing models.
- **Local validation:** needs authorised MFI data.

## Tech stack and running locally

- **Frontend:** React 18, React Router 6, Vite 5, custom CSS. Fonts: @fontsource/dm-sans, @fontsource/lora, @fontsource/noto-sans-bengali.
- **Testing and linting:** Node test runner with JSDOM (`npm test`), ESLint (`npm run lint`).

```bash
npm install
npm run dev
npm run build
```

## AI and outside tools used

- **Claude:**
  - research synthesis and source checking
  - problem framing
  - UI and workflow prompts
  - pitch deck revisions
  - demo video editing: screen capture, subtitles, music, voice timing
- **Antigravity:** frontend code assistance and component implementation.
- **Gemini:** AI-generated intro video clips.
- **Gamma:** pitch deck creation, including the AI-generated cover image.

All AI-generated images and video are labelled as AI-generated. The narration is the team's own voice.

## Licence

MIT License. See [LICENSE](LICENSE).
