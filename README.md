# RinRekha · ঋণরেখা

Responsible lending, before the loan. Team AZOIC.

A static React/Vite demonstration for responsible microfinance lending in Bangladesh. All borrowers, financial figures, lender records and application states are fictional. No backend, database, authentication, AI model, financial assessment engine, live integration, data storage or payment processing is implemented.

## Run

```sh
npm install
npm run dev
```

## Checks

```sh
npm run lint
npm test
npm run build
```

The production build is emitted to `dist/`. Existing Vercel settings remain Vite, `npm run build`, `dist`. Hash-based routing supports refresh and direct links without server rewrite rules.

## Demonstration routes

- `/#/` — asymmetrical portal entry and sample household ledger.
- `/#/workspace` — officer priority application, climate notice, hardship preview and application queue.
- `/#/applications` — searchable/filterable fictional queue, expanded rows and quick-view drawers.
- `/#/assess` — five-step officer form, mock CSV/MF-CIB sources, review and simulated assessment sequence.
- `/#/result/RB-2041` — complete fixed Rahima household story, SVG Safe Line, X-Ray, debt network/list, explanations, hypothetical income stress test, loan comparison and simulated officer decision timeline.
- `/#/how` — proposed architecture, data strategy, limitations and governance.
- `/#/borrower` — Bangla-first companion with English option.
- `/#/borrower/apply` — guided sample application and confirmation.
- `/#/borrower/safe-line` — plain-language sample repayment capacity.
- `/#/borrower/journey` — selectable predefined application stages.
- `/#/borrower/offers` — illustrative alternative terms and explanations.
- `/#/borrower/loans` — known loans and interactive December 2026 repayment dates.
- `/#/borrower/sos` — sample hardship reasons and confirmation, reflected in officer UI state.
- `/#/borrower/privacy` — sample consent preferences and withdrawal; no information is stored.

## Structure and identity

- `src/data.js`: organised fictional financial fixtures and fixed scenarios.
- `src/components.jsx`: navigation icons, badges, accessible form fields, segmented controls, proportional SVG Safe Line and native dialog presentation.
- `src/App.jsx`: shared shell, portal chooser, demonstration role and language state, routes.
- `src/pages/`: officer and borrower experiences.
- `src/styles.css`: central colour, typography, surface and contrast tokens; editorial layouts; responsive breakpoints; reduced-motion support.
- `src/main.jsx`: locally bundled DM Sans, Lora and Noto Sans Bengali. No remote font service.
- `tests/frontend.test.jsx`: DOM route/interaction checks, fixture consistency, contrast and prototype restrictions.
- `scripts/test.mjs`: temporary esbuild test bundle and jsdom setup. The temporary file is removed after loading.

The visual identity uses warm cream, white, bronze and petrol blue, with burnt orange reserved for limited emphasis. Green and brick red indicate financial conditions; darker text variants provide AA contrast on cream. Forms and financial details use opaque surfaces. Frosted effects are restricted to contextual controls, navigation, dialogs and drawers.

## Financial fixtures

Monthly net household income Tk 25,000, essential expenses Tk 12,000, existing instalments Tk 9,000 and emergency buffer Tk 2,000. Total estimated instalment capacity is Tk 11,000; additional capacity is Tk 2,000.

The original Tk 40,000 / 12-month request illustrates approximately Tk 3,333 monthly principal and Tk 1,333 beyond the Safe Line. Smaller and longer-period alternatives illustrate Tk 1,667 principal and Tk 333 remaining capacity. The separate restructuring discussion scenario illustrates no new borrowing, one month of grace and then Tk 7,000 existing instalments for three months; later payments and lender agreement remain unresolved.

The hypothetical flood scenario reduces income by 25% to Tk 18,750 against Tk 23,000 commitments and buffer, giving a Tk 4,250 shortfall. It is not a forecast and is never an automatic rejection criterion.

All figures are before service charges. Nothing is an issued offer, validated recommendation or guaranteed affordable term. The authorised officer makes the final decision. Form edits are temporary presentations and do not drive financial calculations or alter fixed result fixtures.

## Verification and limits

Automated checks cover route rendering, persistent prototype notices, labelled controls, application search/filter/quick view, all four officer scenarios, X-Ray, debt selection, climate states, required decision reasons, temporary audit entries, guided form back-navigation, bilingual borrower flows, repayment dates, consent withdrawal and SOS state. Fixture and semantic text contrast checks also run.

DOM tests do not verify browser layout, native focus trapping, screen-reader output or actual device rendering. A limited live Chrome review checked the income-allocation story and officer decision panel at desktop and narrower window sizes. Full mobile, native focus and screen-reader QA remains open; browser input was stopped when user activity was detected. Only Rahima has a complete assessment; the other seven fictional queue profiles offer summaries. Refresh clears all demonstration choices. No real borrower information should be entered.

The supplied repository retains its Vite 5 / React Router 6 major versions. `npm audit` reports four existing advisories (three moderate, one high), whose suggested fixes require major dependency upgrades. These were not forced during the visual redesign.

The new brief referenced an image, but only its text attachment was available. The implementation follows the supplied colour, typography and composition specifications.
