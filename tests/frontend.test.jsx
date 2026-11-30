import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import { test, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import App from "../src/App.jsx";
import {
  household,
  loans,
  scenarios,
  studioScenarios,
  incomeAllocation,
  applications,
  initialRepaymentsByBorrower,
} from "../src/data.js";
import {
  applyPaymentWithArrears,
  classifyRepaymentStatus,
  computeDaysLate,
  computeTotalArrears,
  evaluateRepaymentSignals,
  evaluateWatchPeriod,
} from "../src/lib/repaymentSignals.js";
import { computeAssessment } from "../src/lib/assessmentRules.js";
import {
  computeRestructuringOptions,
  getApprovalRole,
  suggestDifficulty,
} from "../src/lib/restructuringRules.js";
import {
  buildMeetingBrief,
  classifyBorrowerAttention,
  computeCollectionForecast,
} from "../src/lib/collectionInsights.js";
import {
  buildFloodWatchAlert,
  buildFocusForToday,
  buildRepaymentHealth,
  buildSafeLineDistribution,
  buildTodaysPlan,
} from "../src/lib/workspaceInsights.js";
import { PEOPLE, STAFF } from "../src/data/people.js";

let root;
const container = document.getElementById("test-root");
test("borrower page imports its layout and uses the full-width shell and fixed navigation", async () => {
  const source = readFileSync("src/pages/Borrower.jsx", "utf8");
  assert.match(source, /import\s+["']\.\/Borrower\.css["']/);
  const style = document.createElement("style");
  style.textContent =
    readFileSync("src/styles.css", "utf8") +
    "\n" +
    readFileSync("src/pages/Borrower.css", "utf8");
  document.head.append(style);
  try {
    await render("/borrower");
    const shell = window.getComputedStyle(
      container.querySelector(".borrower-shell"),
    );
    assert.equal(shell.maxWidth, "1280px");
    assert.equal(
      window.getComputedStyle(
        container.querySelector(".borrower-stressed-hero, .borrower-primary"),
      ).display,
      "flex",
    );
    assert.equal(
      window.getComputedStyle(container.querySelector(".borrower-bottom-nav"))
        .position,
      "fixed",
    );
    await change(
      container.querySelector('[aria-label="Language / ভাষা"]'),
      "en",
    );
    assert.equal(
      window.getComputedStyle(container.querySelector(".borrower-shell"))
        .maxWidth,
      "1280px",
    );
  } finally {
    style.remove();
  }
});
beforeEach(() => {
  root = createRoot(container);
});
afterEach(async () => {
  await act(async () => root.unmount());
});
const text = () => container.textContent;
async function render(path) {
  await act(async () =>
    root.render(
      <MemoryRouter
        initialEntries={[path]}
        future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
      >
        <App />
      </MemoryRouter>,
    ),
  );
}
function findButton(label, scope = container) {
  const button = [...scope.querySelectorAll("button")].find(
    (b) => b.textContent.trim() === label,
  );
  assert.ok(button, `Button exists: ${label}`);
  return button;
}
async function click(el) {
  await act(async () =>
    el.dispatchEvent(new MouseEvent("click", { bubbles: true })),
  );
}
async function change(el, value) {
  await act(async () => {
    const setter = Object.getOwnPropertyDescriptor(
      el.tagName === "TEXTAREA"
        ? window.HTMLTextAreaElement.prototype
        : el.tagName === "SELECT"
          ? window.HTMLSelectElement.prototype
          : window.HTMLInputElement.prototype,
      "value",
    ).set;
    setter.call(el, value);
    el.dispatchEvent(
      new Event(el.tagName === "SELECT" ? "change" : "input", {
        bubbles: true,
      }),
    );
  });
}
async function submit() {
  await act(async () =>
    container
      .querySelector("form")
      .dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })),
  );
}

test("fixed fixtures balance and all Safe Line segments are proportional", () => {
  assert.equal(
    incomeAllocation.reduce((n, x) => n + x.value, 0),
    household.income,
  );
  assert.equal(
    incomeAllocation.reduce((n, x) => n + x.share, 0),
    100,
  );
  for (const item of incomeAllocation)
    assert.equal((item.value / household.income) * 100, item.share);
  assert.equal(
    loans.reduce((n, x) => n + x.monthly, 0),
    9000,
  );
  assert.equal(
    household.income - household.essentials - household.buffer,
    household.capacity,
  );
  assert.equal(household.capacity - household.existing, household.additional);
  for (const s of studioScenarios) {
    assert.equal((s.existing ?? 9000) + s.within + s.over, s.total);
    assert.equal(11000 - s.total, s.remaining);
  }
  for (const s of scenarios) {
    assert.equal(Math.round(s.amount / s.months), s.monthly);
    assert.equal(s.within + s.over, s.monthly);
  }
  assert.equal(25000 * 0.75, 18750);
  assert.equal(23000 - 18750, 4250);
  assert.equal(applications.length, 8);
  assert.ok(
    applications
      .filter((a) => a.category === "Insufficient Data")
      .every((a) => a.lenders === null && !a.capacity),
  );
});

test("every public route renders its intended screen and the persistent notice", async () => {
  const routes = [
    ["/", "Responsible lending,"],
    ["/workspace", "Better decisions."],
    ["/applications", "Every application."],
    ["/assess", "See the whole household."],
    ["/result/RB-2041", "Understanding Rahima"],
    ["/how", "How RinRekha works"],
    ["/borrower", "আজ আপনাকে"],
    ["/borrower/apply", "আপনি কত টাকা"],
    ["/borrower/safe-line", "আমার ঋণরেখা"],
    ["/borrower/journey", "আপনার আবেদনের পথচলা"],
    ["/borrower/offers", "আপনার জন্য একটি বিকল্প"],
    ["/borrower/loans", "আমার ঋণ ও কিস্তি"],
    ["/borrower/sos", "কিস্তি দিতে সমস্যা হচ্ছে?"],
    ["/borrower/privacy", "সম্মতি ও গোপনীয়তা"],
  ];
  for (const [path, expected] of routes) {
    await act(async () => root.unmount());
    root = createRoot(container);
    await render(path);
    assert.ok(text().includes(expected), path);
    assert.equal(container.querySelectorAll("main").length, 1);
    for (const field of container.querySelectorAll("input,select,textarea"))
      assert.ok(
        field.closest("label") || field.getAttribute("aria-label"),
        `${path}: labelled control`,
      );
    for (const button of container.querySelectorAll("button"))
      assert.ok(
        button.textContent.trim() || button.getAttribute("aria-label"),
        `${path}: named button`,
      );
  }
});

test("application search, neutral missing data filter, expandable rows and quick view work", async () => {
  await render("/applications");
  assert.equal(container.querySelectorAll(".application-row").length, 8);
  assert.ok(text().includes("Existing borrower"));
  assert.ok(text().includes("New applicant"));
  assert.ok(
    text().includes("Recent repayment signals: delays rising, last instalment partial"),
  );
  assert.ok(text().includes("All last 5 instalments on time"));
  assert.ok(text().includes("View repayment history"));
  await change(
    container.querySelector('[aria-label="Search sample applications"]'),
    "Monira",
  );
  assert.equal(container.querySelectorAll(".application-row").length, 1);
  assert.ok(text().includes("Information needed"));
  await click(container.querySelector(".borrower-name"));
  assert.ok(container.querySelector(".expanded-row"));
  await click(findButton("View details"));
  assert.ok(container.querySelector("dialog[open]"));
  assert.ok(text().includes("Verify before deciding"));
  await click(container.querySelector('[aria-label="Close dialog"]'));
  assert.equal(container.querySelector("dialog"), null);
  await change(
    container.querySelector('[aria-label="Search sample applications"]'),
    "",
  );
  await change(
    container.querySelector('[aria-label="Filter by assessment"]'),
    "Insufficient Data",
  );
  assert.equal(container.querySelectorAll(".application-row").length, 2);
});

test("all four Safe Line scenarios, X-Ray, debt views and climate states switch", async () => {
  await render("/result/RB-2041");
  const studio = container.querySelector("#safe-line");
  assert.ok(studio.textContent.includes("Tk 12,333"));
  await click(findButton("Smaller Loan", studio));
  assert.ok(studio.textContent.includes("Tk 10,667"));
  assert.ok(studio.textContent.includes("Tk 333"));
  await click(findButton("Longer Repayment Period", studio));
  assert.ok(studio.textContent.includes("24 months"));
  await click(findButton("Restructuring alternative", studio));
  assert.ok(studio.textContent.includes("Tk 7,000"));
  assert.ok(studio.textContent.includes("Tk 4,000"));
  assert.ok(text().includes("No new borrowing"));
  await click(findButton("Hidden signals"));
  assert.ok(
    container
      .querySelector(".xray-lens")
      .textContent.includes("Possible borrowing"),
  );
  await click(findButton("Accessible list"));
  assert.ok(container.querySelector(".debt-list"));
  await click([...container.querySelectorAll(".debt-list button")][3]);
  assert.ok(
    container
      .querySelector(".lender-detail")
      .textContent.includes("Digital lender"),
  );
  await click(findButton("Flood scenario"));
  assert.ok(
    container.querySelector(".stress-outcome").textContent.includes("4,250"),
  );
  assert.ok(text().includes("18,750"));
});

test("officer decision requires a reason, confirms in a dialog and updates only the sample timeline", async () => {
  await render("/result/RB-2041");
  await click(findButton("Review simulated decision"));
  assert.ok(container.querySelector('[role="alert"]'));
  await click(findButton("Modify"));
  await change(
    container.querySelector("textarea"),
    "Verify informal obligations before discussing smaller terms.",
  );
  await click(findButton("Review simulated decision"));
  assert.ok(container.querySelector("dialog[open]"));
  await click(findButton("Confirm demonstration"));
  assert.ok(
    container
      .querySelector(".audit")
      .textContent.includes("Modify — simulated"),
  );
  assert.equal(localStorageAvailable(), 0);
});
function localStorageAvailable() {
  return window.localStorage.length;
}

test("guided officer form retains household and loan edits when navigating back", async () => {
  await render("/assess");
  await change(container.querySelector("input"), "Fictional household");
  await submit();
  await submit();
  const amount = container.querySelector(
    '[aria-label="Shapla MFI Outstanding amount (Tk)"]',
  );
  await change(amount, "31000");
  await click(findButton("Back"));
  await submit();
  assert.equal(
    container.querySelector('[aria-label="Shapla MFI Outstanding amount (Tk)"]')
      .value,
    "31000",
  );
  await submit();
  await submit();
  assert.ok(text().includes("Fictional household"));
  assert.ok(text().includes("31000"));
  await submit();
  assert.ok(text().includes("Acknowledge the demonstration consent"));
});

test("language selector matches the displayed borrower language in both directions", async () => {
  await render("/borrower");
  const selector = container.querySelector(".language-control select");
  assert.equal(selector.value, "bn");
  assert.ok(container.querySelector("h1").textContent.includes("আজ আপনাকে"));
  assert.equal(document.documentElement.lang, "bn");
  await change(selector, "en");
  assert.equal(selector.value, "en");
  assert.equal(selector.selectedOptions[0].textContent, "English");
  assert.ok(
    container.querySelector("h1").textContent.includes("How can we help"),
  );
  assert.equal(document.documentElement.lang, "en");
  await change(selector, "bn");
  assert.equal(selector.selectedOptions[0].textContent, "বাংলা");
  assert.ok(container.querySelector("h1").textContent.includes("আজ আপনাকে"));
  assert.equal(container.querySelector(".borrower-shell").lang, "bn");
});
test("borrower language, sample application, repayment dates, offers and privacy work", async () => {
  await render("/borrower/apply");
  await change(container.querySelector('[aria-label="Language / ভাষা"]'), "en");
  assert.ok(text().includes("How much would you like to borrow?"));
  for (let i = 0; i < 6; i++) await submit();
  await click(container.querySelector('input[type="checkbox"]'));
  await submit();
  assert.ok(text().includes("Sample application complete"));
  assert.equal(window.localStorage.length, 0);
  await act(async () => root.unmount());
  root = createRoot(container);
  await render("/borrower/loans");
  await change(container.querySelector('[aria-label="Language / ভাষা"]'), "en");
  await click(findButton("26"));
  assert.ok(
    container
      .querySelector('[aria-live="polite"]')
      .textContent.includes("Digital lender"),
  );
  await act(async () => root.unmount());
  root = createRoot(container);
  await render("/borrower/offers");
  await change(container.querySelector('[aria-label="Language / ভাষা"]'), "en");
  await click(findButton("Help me understand the terms"));
  assert.ok(container.querySelector("dialog[open]"));
  await act(async () => root.unmount());
  root = createRoot(container);
  await render("/borrower/privacy");
  await change(container.querySelector('[aria-label="Language / ভাষা"]'), "en");
  await click(container.querySelector('input[type="checkbox"]'));
  await click(findButton("Withdraw sample consent"));
  assert.equal(
    container.querySelector('input[type="checkbox"]').checked,
    false,
  );
  assert.ok(text().includes("Sample preferences cleared"));
});

test("SOS confirmation is simulated and reflected in the officer hardship state", async () => {
  await render("/borrower/sos");
  await change(container.querySelector('[aria-label="Language / ভাষা"]'), "en");
  await click(container.querySelector('input[type="radio"]'));
  await submit();
  assert.ok(text().includes("Sample assistance request complete"));
  const role = container.querySelector(
    '[aria-label="Demonstration role, no access control"]',
  );
  await change(role, "officer");
  assert.ok(text().includes("Borrower has explored Financial SOS"));
});

test("essential text colour pairings meet WCAG AA contrast", () => {
  const lum = (hex) => {
    const rgb = hex
      .match(/[a-f0-9]{2}/gi)
      .map((v) => parseInt(v, 16) / 255)
      .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return rgb[0] * 0.2126 + rgb[1] * 0.7152 + rgb[2] * 0.0722;
  };
  const css = readFileSync("src/styles.css", "utf8");
  const token = (name) => {
    const match = css.match(
      new RegExp("--" + name + ":\\s*#([a-f0-9]{6})", "i"),
    );
    assert.ok(match, name);
    return match[1];
  };
  for (const [foreground, background] of [
    ["charcoal", "cream"],
    ["taupe", "cream"],
    ["bronze", "cream"],
    ["white", "petrol"],
    ["distress-ink", "cream"],
    ["positive-ink", "cream"],
  ]) {
    const fg = token(foreground),
      bg = token(background);
    const values = [lum(fg), lum(bg)].sort((a, b) => b - a);
    assert.ok(
      (values[0] + 0.05) / (values[1] + 0.05) >= 4.5,
      `${foreground} on ${background}`,
    );
  }
});

test("static prototype source contains no data persistence, live integrations or broken text", () => {
  for (const path of [
    "src/App.jsx",
    "src/components.jsx",
    "src/data.js",
    "src/pages/Borrower.jsx",
    "src/pages/Dashboard.jsx",
    "src/pages/NewAssessment.jsx",
    "src/pages/Result.jsx",
    "src/pages/HowItWorks.jsx",
    "src/pages/Repayments.jsx",
    "src/pages/CollectInstalment.jsx",
    "src/pages/FollowUpCase.jsx",
    "src/pages/Workspace.jsx",
    "src/pages/HardshipInbox.jsx",
    "src/pages/ManagerApprovals.jsx",
    "src/data/people.js",
    "src/lib/repaymentSignals.js",
    "src/lib/assessmentRules.js",
    "src/lib/restructuringRules.js",
    "src/lib/collectionInsights.js",
    "src/lib/workspaceInsights.js",
  ]) {
    const source = readFileSync(path, "utf8");
    assert.ok(!/\?{3}|\uFFFD/.test(source), `${path}: Unicode integrity`);
    assert.ok(
      !/\bfetch\s*\(|localStorage\.|sessionStorage\.|indexedDB\.|document\.cookie/.test(
        source,
      ),
      `${path}: frontend-only state`,
    );
  }
});

test("repaymentSignals pure logic detects late, partial, missed, and increasing lateness", () => {
  assert.equal(computeDaysLate("2026-10-10", "2026-10-10"), 0);
  assert.equal(computeDaysLate("2026-10-10", "2026-10-15"), 5);
  assert.equal(
    classifyRepaymentStatus({
      dueDate: "2026-10-10",
      paidDate: "2026-10-10",
      scheduled: 3333,
      paid: 3333,
    }),
    "on_time",
  );
  assert.equal(
    classifyRepaymentStatus({
      dueDate: "2026-10-10",
      paidDate: "2026-10-12",
      scheduled: 3333,
      paid: 2000,
    }),
    "partial",
  );
  assert.equal(
    classifyRepaymentStatus({
      dueDate: "2026-10-10",
      paidDate: "",
      scheduled: 3333,
      paid: 0,
    }),
    "missed",
  );

  const rahimaReport = evaluateRepaymentSignals(
    initialRepaymentsByBorrower["RB-2041"],
  );
  assert.equal(rahimaReport.hasWarning, true);
  assert.ok(rahimaReport.signals.some((s) => s.id === "late_3_of_4"));
  assert.ok(rahimaReport.signals.some((s) => s.id === "partial_last_3"));
  assert.ok(rahimaReport.signals.some((s) => s.id === "increasing_lateness"));

  const rokeyaReport = evaluateRepaymentSignals(
    initialRepaymentsByBorrower["RB-2072"],
  );
  assert.equal(rokeyaReport.highestSeverity, "red");
  assert.ok(rokeyaReport.signals.some((s) => s.id === "missed_any"));

  const karimReport = evaluateRepaymentSignals(
    initialRepaymentsByBorrower["RB-2063"],
  );
  assert.equal(karimReport.hasWarning, false);
  assert.equal(karimReport.signals.length, 0);
});

test("repayment entry route redirects to collect instalment and borrower view validates, saves on-time payment, translates to Bangla, and dashboard shows warning badge", async () => {
  await render("/officer/repayments");
  assert.ok(text().includes("Today's collection"));

  await click(
    [...container.querySelectorAll("tbody tr")].find((r) =>
      r.textContent.includes("Rahima Begum"),
    ),
  );
  assert.ok(text().includes("Active loan"));
  assert.ok(text().includes("Tk 30,000"));
  assert.ok(text().includes("Tk 580"));
  assert.ok(text().includes("3 or more late payments in the last 4 instalments"));

  // Inline validation for empty amount and future paid date
  await change(container.querySelector("#collect-date"), "2099-01-01");
  await submit();
  assert.ok(text().includes("Date paid cannot be in the future."));
  assert.ok(text().includes("Enter an amount paid greater than 0."));

  // Valid on-time payment
  await change(container.querySelector("#collect-due-date"), "2026-11-29");
  await change(container.querySelector("#collect-date"), "2026-11-29");
  await change(container.querySelector("#collect-amount"), "580");
  await submit();
  assert.ok(text().includes("Repayment saved"));
  assert.ok(text().includes("Digital passbook updated (simulated)"));

  // Switch to Bangla and verify translations
  await change(container.querySelector('[aria-label="Language / ভাষা"]'), "bn");
  assert.ok(text().includes("রহিমা বেগম"));
  assert.ok(text().includes("সক্রিয় ঋণ"));

  // Navigate to Applications via nav link while in Bangla mode and verify Bangla warning badge
  const appsLink = [...container.querySelectorAll("nav a")].find((a) =>
    a.textContent.includes("আবেদনসমূহ"),
  );
  assert.ok(appsLink);
  await click(appsLink);
  assert.ok(text().includes("কিস্তি সতর্কতা"));

  // Switch back to English and verify English warning badge
  await change(container.querySelector('[aria-label="Language / ভাষা"]'), "en");
  assert.ok(text().includes("Repayment warning"));
});

test("collect instalment flow handles meeting brief, forecast, View/Collect labels, partial hint, receipt, and EOD summary", async () => {
  await render("/officer/collect");
  assert.ok(text().includes("Fictional sample data · simulated identification"));
  assert.ok(text().includes("RinRekha expects ≈"));
  assert.ok(text().includes("Meeting brief from RinRekha"));
  assert.ok(text().includes("Talk to Rahima Begum before collecting."));
  assert.ok(text().includes("Need a talk"));
  assert.ok(text().includes("View"));
  assert.ok(text().includes("Collect"));

  // Test Remind action -> simulated toast
  await click(findButton("Remind"));
  assert.ok(text().includes("Reminder queued (simulated)"));

  // Test See group filter -> shows flood-affected filter bar, hides member counter, and × clears it
  await click(findButton("See group"));
  assert.ok(text().includes("flood-affected members · Show all 8"));
  assert.ok(!text().includes("3 members"));
  await click(container.querySelector(".clear-filter-btn"));
  assert.ok(text().includes("8 members"));

  // Test filter chips
  await click(findButton("Needs a talk"));
  assert.ok(text().includes("Rahima Begum"));
  await click(findButton("All"));

  // Verify new table columns
  assert.ok(text().includes("Last 5 repayments"));
  assert.ok(text().includes("RinRekha signal"));
  assert.ok(text().includes("Suggested next step"));

  // Photo consent No -> returns to options
  await click(
    [...container.querySelectorAll("button")].find((b) =>
      b.textContent.includes("Verify with photo"),
    ),
  );
  assert.ok(text().includes("Has the borrower agreed to photo verification?"));
  await click(findButton("No"));
  assert.ok(!text().includes("Has the borrower agreed to photo verification?"));

  // Click Shahana Akter's row -> partial amount -> amber hint -> Paid in full -> save -> Back to today's list
  await click(
    [...container.querySelectorAll("tbody tr")].find((r) =>
      r.textContent.includes("Shahana Akter"),
    ),
  );
  assert.ok(text().includes("Remaining balance"));
  await change(container.querySelector("#collect-amount"), "200");
  assert.ok(text().includes("Partial payment"));
  await click(findButton("Paid in full"));
  await submit();
  assert.ok(text().includes("Repayment saved"));
  assert.ok(text().includes("Digital passbook updated (simulated)"));

  await click(container.querySelector(".collect-receipt-card a"));

  // End of day summary marks remaining pending rows with Follow up links
  await click(findButton("End of day summary"));
  assert.ok(text().includes("Follow up"));
});

test("borrower portal loans page shows digital passbook QR and recent entries", async () => {
  await render("/borrower/loans");
  assert.ok(text().includes("এই QR কর্মকর্তাকে দেখান"));
  assert.ok(text().includes("RB-2041"));
  assert.ok(text().includes("৳৩০,০০০"));
  await change(container.querySelector('[aria-label="Language / ভাষা"]'), "en");
  assert.ok(text().includes("Show this QR to your loan officer"));
  assert.ok(text().includes("Remaining balance"));
});

test("assessmentRules computes Productive, Stretched, Distress-driven, and Insufficient Data", () => {
  const missing = computeAssessment({ income: "", expenses: "12000", amount: "20000" }, []);
  assert.equal(missing.category, "Insufficient Data");

  const productive = computeAssessment(
    { income: "30000", expenses: "12000", buffer: "2000", amount: "24000", months: "12" },
    [{ monthly: "2000", balance: "10000", purpose: "Shop" }],
  );
  assert.equal(productive.category, "Productive");

  const distress = computeAssessment(
    { income: "25000", expenses: "12000", buffer: "2000", amount: "40000", months: "12" },
    [
      { monthly: "3000", balance: "10000", purpose: "Shop" },
      { monthly: "3500", balance: "10000", purpose: "Repay another loan" },
      { monthly: "3500", balance: "10000", purpose: "Family" },
    ],
  );
  assert.equal(distress.category, "Distress-driven");
});

test("new assessment shows live preview during steps 2-4, runs assessment, updates on shocks, and adds to queue", async () => {
  await render("/assess");
  await change(container.querySelector("input"), "Walk-in Nadia");
  await submit(); // -> Step 2 (Income and Expenses)
  assert.ok(text().includes("Live preview"));

  // Clear income -> Insufficient data
  const incomeInput = [...container.querySelectorAll("label")].find((l) =>
    l.textContent.includes("Average net income"),
  ).querySelector("input");
  await change(incomeInput, "");
  assert.ok(text().includes("Insufficient data"));

  // Restore income to 32000
  await change(incomeInput, "32000");
  assert.ok(!text().includes("Enter income, essential expenses"));

  await submit(); // -> Step 3
  await submit(); // -> Step 4
  await submit(); // -> Step 5 (Review)
  await click(container.querySelector('input[type="checkbox"]'));
  await submit(); // -> Run assessment loading sequence
  assert.ok(text().includes("Reading household budget…"));

  // Wait for 6-step sequence to finish
  for (let i = 0; i < 7; i++) {
    await act(async () => {
      await new Promise((r) => setTimeout(r, 500));
    });
  }
  assert.ok(text().includes("Provisional rule-based preview"));

  assert.ok(text().includes("Provisional rule-based preview"));
  assert.ok(text().includes("Why this result"));
  assert.ok(text().includes("Middle option"));

  // Click Flood shock button
  await click(
    [...container.querySelectorAll("button")].find((b) =>
      b.textContent.includes("Flood"),
    ),
  );
  assert.ok(text().includes("Stress test applied: Flood"));

  // Verify breadcrumbs & Back to applications link, and Add to queue redirects to #/applications with toast + highlight
  assert.ok(text().includes("Applications / New assessment"));
  assert.ok(text().includes("Back to applications"));
  assert.ok(
    ![...container.querySelectorAll("nav a")].some((a) =>
      a.textContent.includes("New Assessment"),
    ),
  );
  await click(findButton("Add to queue"));
  assert.ok(text().includes("Added to applications"));
  assert.ok(text().includes("Walk-in Nadia"));
  assert.ok(container.querySelector(".row-added-highlight"));
});

test("restructuringRules suggests difficulty and computes 4 principal-only options", () => {
  assert.equal(suggestDifficulty("illness"), "temporary");
  assert.equal(suggestDifficulty("business_loss"), "long_term");
  const opts = computeRestructuringOptions({
    remainingBalance: 18500,
    scheduledInstalment: 2500,
    availableCapacity: 1500,
  });
  assert.equal(opts.length, 4);
  assert.equal(opts[0].id, "keep");
  assert.equal(opts[0].withinSafeLine, false);
  assert.equal(opts[1].id, "extend");
  assert.equal(opts[1].withinSafeLine, true);

  assert.equal(getApprovalRole("watch", "temporary").role, "field_officer");
  assert.equal(getApprovalRole("extend", "long_term").role, "branch_manager");
  assert.equal(
    getApprovalRole("savings_adjust", "temporary").role,
    "area_management",
  );

  // Arrears applied first & watch period evaluation
  const afterArrears = applyPaymentWithArrears(
    [
      {
        id: "p1",
        dueDate: "2026-10-10",
        paidDate: "2026-10-10",
        scheduled: 2500,
        paid: 1500,
        daysLate: 0,
        status: "partial",
      },
    ],
    {
      id: "p2",
      dueDate: "2026-11-10",
      paidDate: "2026-11-10",
      scheduled: 2500,
      paid: 2500,
    },
  );
  assert.equal(computeTotalArrears(afterArrears), 1000);
  assert.equal(
    evaluateWatchPeriod(0, [
      { status: "on_time" },
      { status: "on_time" },
    ]),
    "resolved",
  );
  assert.equal(
    evaluateWatchPeriod(0, [{ status: "late" }]),
    "escalate",
  );
});

test("EOD summary distinguishes Absent vs Couldn't pay, follow-up case approves plan, and Borrower SOS shows it", async () => {
  await render("/officer/collect");
  await click(findButton("End of day summary"));
  assert.ok(text().includes("Absent"));
  assert.ok(text().includes("Couldn't pay"));

  // Click Follow up on Rahima Begum (RB-2041)
  const rahimaLink = [...container.querySelectorAll(".eod-followup-row a")].find(
    (a) => a.getAttribute("href")?.includes("RB-2041"),
  );
  assert.ok(rahimaLink);
  await click(rahimaLink);

  assert.ok(text().includes("Proposal support only."));
  assert.ok(text().includes("Arrears"));
  assert.ok(text().includes("Suggested — officer decides"));
  assert.ok(text().includes("Monitor for the next 2–3 instalments"));
  assert.ok(text().includes("No pressure, threats or public shaming"));
  assert.ok(text().includes("A longer term may increase total service charges."));

  // Pressure from other loans counselling
  await click(
    [...container.querySelectorAll('[role="radio"]')].find((b) =>
      b.textContent.includes("Pressure from other loans"),
    ),
  );
  assert.ok(
    text().includes("Discuss total debt; avoid new loans to repay old ones"),
  );

  // Switch to No current capacity -> shows Refer to management review
  await click(
    [...container.querySelectorAll('[role="radio"]')].find((b) =>
      b.textContent.includes("No current capacity"),
    ),
  );
  assert.ok(text().includes("Refer to management review"));

  // Switch back to Long-term, tick verbal consent, send proposal, and approve
  await click(
    [...container.querySelectorAll('[role="radio"]')].find((b) =>
      b.textContent.includes("Long-term"),
    ),
  );
  await click(container.querySelector('input[type="checkbox"]'));
  await click(findButton("Send for approval"));
  assert.ok(text().includes("Sent for manager approval"));

  // Inline Mark approved (demo) approves and writes audit log with Shirin Sultana
  await click(findButton("Mark approved (demo)"));
  assert.ok(text().includes("Approved by branch manager · 2026-11-30"));
  assert.ok(text().includes("Shirin Sultana"));

  // Switch demo role to Borrower Portal and visit /borrower/sos
  await change(
    container.querySelector('[aria-label="Demonstration role, no access control"]'),
    "borrower",
  );
  const sosLink = [...container.querySelectorAll("nav a")].find((a) =>
    a.getAttribute("href")?.includes("/borrower/sos"),
  );
  await click(sosLink);
  assert.ok(text().includes("অনুমোদিত নতুন কিস্তির পরিকল্পনা"));
  assert.ok(text().includes("রাজি আছি"));

  // Early difficulty notice on Borrower Portal -> Officer Hardship inbox
  await click(findButton("আগামী কিস্তি দিতে সমস্যা হতে পারে"));
  await click(findButton("তথ্য পাঠান"));
  assert.ok(text().includes("কর্মকর্তার ইনবক্সে"));

  await change(
    container.querySelector('[aria-label="Demonstration role, no access control"]'),
    "officer",
  );
  assert.ok(text().includes("Raised early by borrower"));
});

test("collectionInsights pure functions compute attention, forecast, and 3-item meeting brief", async () => {
  assert.equal(
    classifyBorrowerAttention(initialRepaymentsByBorrower["RB-2041"]).level,
    "high",
  );
  assert.equal(
    classifyBorrowerAttention(initialRepaymentsByBorrower["RB-2063"]).level,
    "on_track",
  );

  const forecast = computeCollectionForecast(
    [
      { id: "RB-2041", scheduled: 2500, paidToday: 0, status: "pending" },
      { id: "RB-2063", scheduled: 2500, paidToday: 2500, status: "paid" },
    ],
    initialRepaymentsByBorrower,
  );
  assert.equal(forecast.collectedPct, 50);
  // 2500 + 2500 * 0.3 = 3250 -> rounded to nearest 100 = 3300
  assert.equal(forecast.expectedByEnd, 3300);

  const brief = buildMeetingBrief(
    [
      { id: "RB-2041", name: "Rahima Begum", nameBn: "রহিমা বেগম", scheduled: 2500, paidToday: 0, status: "pending" },
      { id: "RB-2057", name: "Shahana Akter", nameBn: "শাহানা আক্তার", scheduled: 2083, paidToday: 0, status: "pending" },
      { id: "RB-2072", name: "Rokeya Sarkar", nameBn: "রোকেয়া সরকার", scheduled: 2917, paidToday: 1500, status: "partial" },
      { id: "RB-2079", name: "Jahid Sheikh", nameBn: "জাহিদ শেখ", scheduled: 1800, paidToday: 0, status: "pending" },
    ],
    initialRepaymentsByBorrower,
    applications,
  );
  assert.equal(brief.length, 3);
  assert.equal(brief[0].actionType, "open_case");
  assert.equal(brief[1].actionType, "see_group");
  assert.equal(brief[2].actionType, "remind");
  assert.equal(brief[2].targetId, "RB-2079");
  // Verify Rahima and Karim are the only overlap between Applications and Collect
  await render("/result/RB-2041");
  assert.ok(text().includes("Existing borrower · current loan: Tk 30,000"));
  assert.ok(
    text().includes("Recent repayment signals: delays rising, last instalment partial"),
  );
  assert.ok(text().includes("View repayment history"));
});

test("workspaceInsights and Workspace page render Tanvir greeting, flood watch, plan, focus, and 3 bottom cards without applications table", async () => {
  const focus = buildFocusForToday({
    applicationsList: applications,
    dueList: [],
    repaymentsByBorrower: initialRepaymentsByBorrower,
  });
  assert.equal(focus.items.length, 3);
  assert.equal(focus.totalHouseholds, 27);
  assert.equal(focus.items[0].id, "RB-2041");
  assert.ok(focus.items[0].reasonEn.includes("Delays grew from 2 to 7 days"));

  const dist = buildSafeLineDistribution();
  assert.equal(dist.comfortable, 18);
  assert.equal(dist.close, 6);
  assert.equal(dist.over, 3);
  assert.equal(buildRepaymentHealth().currentPct, 88);
  assert.equal(buildRepaymentHealth().delta, -3);
  assert.ok(buildFloodWatchAlert(applications, []).affectedCount >= 1);
  assert.equal(buildTodaysPlan({ dueList: [], repaymentsByBorrower: {}, applicationsList: applications }).length, 5);

  await render("/workspace");
  assert.ok(text().includes("Good morning, Tanvir"));
  assert.ok(text().includes("3 of 27 households"));
  assert.ok(text().includes("88%"));
  assert.ok(text().includes("−3 pts"));
  assert.ok(text().includes("Flood watch"));
  assert.ok(text().includes("Today's plan"));
  assert.ok(text().includes("Focus for today"));
  assert.ok(text().includes("Repayment health"));
  assert.ok(text().includes("Households near the safe line"));
  assert.ok(text().includes("Waiting for you"));
  assert.equal(container.querySelectorAll(".application-row").length, 0);

  // Dismiss flood watch
  await click(container.querySelector('[aria-label="Dismiss flood watch"]'));
  assert.ok(!text().includes("Flood watch"));

  // Navigate to Hardship inbox
  await click(
    [...container.querySelectorAll("a")].find((a) =>
      a.textContent.includes("Hardship inbox"),
    ),
  );
  assert.ok(text().includes("Hardship & follow-up inbox"));
  assert.ok(text().includes("Shahana Akter"));

  // Navigate to Padma Centre via Collect?centre=padma
  await click(
    [...container.querySelectorAll("a")].find((a) =>
      a.textContent.includes("Back to workspace"),
    ),
  );
  await click(
    [...container.querySelectorAll("a")].find((a) =>
      a.textContent.includes("View schedule"),
    ),
  );
  assert.ok(text().includes("Padma Centre · Group B"));
});

test("people registry has strictly unique first names and surnames across all borrowers and staff", () => {
  const all = [...Object.values(PEOPLE), ...Object.values(STAFF)];
  const firstNames = new Set();
  const surnames = new Set();
  for (const person of all) {
    const parts = person.name.trim().split(/\s+/);
    const first = parts[0];
    const last = parts[parts.length - 1];
    assert.ok(!firstNames.has(first), `Duplicate first name: ${first}`);
    assert.ok(!surnames.has(last), `Duplicate surname: ${last}`);
    firstNames.add(first);
    surnames.add(last);
  }
});

test("How It Works page renders all 7 judge sections and translates to Bangla", async () => {
  await render("/how");
  assert.ok(text().includes("How RinRekha works"));
  assert.ok(text().includes("The borrower journey"));
  assert.ok(text().includes("The safe line"));
  assert.ok(text().includes("Where AI helps"));
  assert.ok(text().includes("Data we use"));
  assert.ok(text().includes("Safeguards"));
  assert.ok(text().includes("Limits we are honest about"));
  assert.ok(text().includes("Home Credit Default Risk"));

  await change(container.querySelector('[aria-label="Language / ভাষা"]'), "bn");
  assert.ok(text().includes("ঋণরেখা কীভাবে কাজ করে"));
  assert.ok(text().includes("নিরাপদ সীমা"));
});

test("Borrower Safe Line and Offers pages show updated Bangla copy and 4 offer cards", async () => {
  await render("/borrower/safe-line");
  assert.ok(
    text().includes("নতুন ঋণের জন্য মাসে আনুমানিক ৳২,০০০ কিস্তি দিতে পারবেন"),
  );
  assert.ok(text().includes("(চলতি কিস্তি ৳৯,০০০ দেওয়ার পরে)"));
  assert.ok(text().includes("১২ মাসে সর্বোচ্চ নিরাপদ ঋণ ≈ ৳২৪,০০০"));
  assert.ok(text().includes("আপনার আবেদন"));
  assert.ok(text().includes("৳৪০,০০০ · ১২ মাস"));
  assert.ok(text().includes("মাঝামাঝি"));
  assert.ok(text().includes("৳৩০,০০০ · ১৮ মাস"));

  await click(
    [...container.querySelectorAll("a")].find(
      (a) => a.getAttribute("href") === "/borrower/journey",
    ),
  );
  assert.ok(text().includes("আপনার আবেদন"));
  assert.ok(text().includes("তানভীর হাসান"));
  assert.ok(text().includes("এখনো সিদ্ধান্ত হয়নি"));
  assert.ok(text().includes("ডেমো নিয়ন্ত্রণ · শুধু ডেমোর জন্য"));
  assert.ok(!text().includes("প্রস্তাবিত বিকল্প"));
  const demoDetails = container.querySelector(".demo-controls-details");
  assert.ok(demoDetails && !demoDetails.open);
});

test("Borrower Offers page shows 4 offer cards with benefits, trade-offs, and officer discussion note", async () => {
  await render("/borrower/offers");
  assert.ok(text().includes("মাঝামাঝি"));
  assert.ok(text().includes("কিস্তি পেছানো, মৌসুমি কিস্তি, আগের ঋণ গোছানো"));
});

test("fairness guard: shock exposure never upgrades class to Distress-driven and fairness note is visible", async () => {
  const baseline = computeAssessment(
    { income: "30000", expenses: "12000", buffer: "2000", amount: "24000", months: "12" },
    [
      { monthly: "1500", balance: "10000", purpose: "Shop" },
      { monthly: "1500", balance: "10000", purpose: "Tailoring" },
      { monthly: "1500", balance: "10000", purpose: "Seeds" },
    ],
    null,
    null,
  );
  assert.equal(baseline.category, "Productive");

  const withFlood = computeAssessment(
    { income: "30000", expenses: "12000", buffer: "2000", amount: "24000", months: "12" },
    [
      { monthly: "1500", balance: "10000", purpose: "Shop" },
      { monthly: "1500", balance: "10000", purpose: "Tailoring" },
      { monthly: "1500", balance: "10000", purpose: "Seeds" },
    ],
    null,
    { id: "flood", en: "Flood", bn: "বন্যা", cut: 0.4, extra: 0 },
  );
  assert.equal(withFlood.category, "Productive");

  await render("/result/RB-2041");
  assert.ok(
    text().includes(
      "Climate and disaster risk never cause rejection. They only change terms (amount, tenure, grace).",
    ),
  );
  assert.ok(text().includes("Instalments take 49% of household income"));
});

test("offline mode on Collect instalment queues sync and clears on reconnect", async () => {
  await render("/officer/collect");
  assert.ok(text().includes("Field officers can keep working without network."));
  await click(findButton("Online"));
  assert.ok(text().includes("Offline · demo"));

  await click(
    [...container.querySelectorAll("tbody tr")].find((r) =>
      r.textContent.includes("Shahana Akter"),
    ),
  );
  await click(findButton("Paid in full"));
  await submit();
  assert.ok(text().includes("Saved on this phone · will sync"));
  assert.ok(text().includes("Pending sync: 1"));

  await click(findButton("Offline · demo"));
  assert.ok(text().includes("1 entry synced"));
});

test("seasonal income toggle in New Assessment uses leanest month and shows DTI chip", async () => {
  await render("/applications/new");
  await submit(); // -> Step 2 (Income and Expenses)
  const seasonalToggle = container.querySelector(
    '.seasonal-income-box input[type="checkbox"]',
  );
  assert.ok(seasonalToggle);
  await click(seasonalToggle);
  assert.ok(text().includes("Based on the leanest month"));
  assert.ok(text().includes("Instalments take"));
});

test("borrower income evidence updates Monira Khatun status, officer Result, Workspace, and How It Works", async () => {
  await render("/borrower/evidence");
  assert.ok(text().includes("আয়ের প্রমাণ দিন"));
  assert.ok(
    text().includes("এগুলো দেওয়া ঐচ্ছিক। না দিলেও কর্মকর্তা আপনার তথ্য যাচাই করবেন।"),
  );

  // Share all 3 optional evidence sources
  const sampleBtns = [...container.querySelectorAll("button")].filter(
    (b) =>
      b.textContent.includes("নমুনা ফাইল যোগ করুন") ||
      b.textContent.includes("৩ মাসের সারাংশ দিন (নমুনা)"),
  );
  assert.equal(sampleBtns.length, 3);
  for (const btn of sampleBtns) {
    await click(btn);
  }
  assert.ok(text().includes("৩ মাসের গড় দৈনিক বিক্রি ≈ ৳১,৪০০ (নমুনা)"));
  assert.ok(text().includes("মাসে গড়ে ৳১৮,২০০ আসে, ৳১৫,৬০০ যায় (নমুনা)"));
  assert.ok(text().includes("শেষ ৬ মাসের বিল নিয়মিত (নমুনা)"));

  // Switch to Officer -> Applications reflects Awaiting review & recalculated Productive class for Monira Khatun
  await change(
    container.querySelector('[aria-label="Demonstration role, no access control"]'),
    "officer",
  );
  await click(
    [...container.querySelectorAll("a")].find(
      (a) => a.getAttribute("href") === "/applications",
    ),
  );
  const moniraRow = [...container.querySelectorAll(".application-row")].find(
    (r) => r.textContent.includes("Monira Khatun"),
  );
  assert.ok(moniraRow);
  assert.ok(moniraRow.textContent.includes("Awaiting review"));
  assert.ok(moniraRow.textContent.includes("Productive"));

  // Result page for RB-3012 shows Income evidence panel
  await click(moniraRow.querySelector("button.quiet-button"));
  await click(
    [...container.querySelectorAll("a")].find((a) =>
      a.getAttribute("href")?.includes("RB-3012"),
    ),
  );
  assert.ok(text().includes("Income evidence"));
  assert.ok(text().includes("Confidence: medium (3 sources)"));
  assert.ok(
    text().includes(
      "Income estimated from: sales notebook, mobile money, utility bills · officer to verify",
    ),
  );

  // How It Works Data we use mentions alternative income evidence
  await click(
    [...container.querySelectorAll("a")].find(
      (a) => a.getAttribute("href") === "/how",
    ),
  );
  assert.ok(
    text().includes(
      "Alternative income evidence shared by the borrower with consent (sales notebook, mobile money summary, utility bills)",
    ),
  );
});

test("Borrower Home is state-aware for Rahima vs Karim and uses consistent active-loan data", async () => {
  await render("/borrower");
  assert.ok(text().includes("আপনার ২৯ নভেম্বরের কিস্তি (৳৫৮০) এখনো বাকি"));
  assert.ok(text().includes("কাজীপুর শাখা · শাপলা কেন্দ্র"));
  assert.ok(text().includes("বাকি"));
  assert.ok(
    text().includes("নতুন ঋণের জন্য মাসে আনুমানিক ৳২,০০০ কিস্তি দিতে পারবেন"),
  );
  assert.ok(text().includes("(চলতি কিস্তি ৳৯,০০০ দেওয়ার পরে)"));

  // Tapping secondary apply shows gentle warning first
  await click(findButton("নতুন ঋণের আবেদন করুন"));
  assert.ok(
    text().includes(
      "এখন আপনার কিস্তির চাপ বেশি। নতুন ঋণ নেওয়ার আগে কর্মকর্তার সঙ্গে কথা বলুন।",
    ),
  );

  // Switch Demo controls to Karim (on track)
  await change(
    container.querySelector(".demo-controls-details select"),
    "RB-2063",
  );
  assert.ok(text().includes("স্বাগতম, করিম"));
  assert.ok(!text().includes("আপনার ২৯ নভেম্বরের কিস্তি (৳৫৮০) এখনো বাকি"));
});

test("microfinance realism: savings, weekly, bKash auto-recorded, sample pricing, loan cycle 4, and complaints flow", async () => {
  await render("/officer/collect");
  assert.ok(text().includes("weekly"));
  assert.ok(text().includes("Paid via bKash · auto-recorded"));
  await click(findButton("End of day summary"));
  assert.ok(text().includes("Instalments collected"));
  assert.ok(text().includes("Savings collected"));

  await act(async () => root.unmount());
  root = createRoot(container);
  await render("/result/RB-2041");
  assert.ok(text().includes("Loan cycle 4"));
  assert.ok(text().includes("Sample pricing for illustration"));

  // Borrower submits complaint -> Officer Hardship inbox shows read-only forwarded complaint
  await act(async () => root.unmount());
  root = createRoot(container);
  await render("/borrower/sos");
  await change(container.querySelector("#complaint-note"), "হিসাবে গরমিল");
  await click(findButton("অভিযোগ জমা দিন"));
  assert.ok(text().includes("আপনার অভিযোগ গৃহীত হয়েছে"));

  await change(
    container.querySelector('[aria-label="Demonstration role, no access control"]'),
    "officer",
  );
  await click(
    [...container.querySelectorAll("a")].find((a) =>
      a.getAttribute("href")?.includes("/officer/hardship"),
    ),
  );
  assert.ok(text().includes("Complaint · forwarded to branch manager"));
  assert.ok(text().includes("হিসাবে গরমিল"));

  // Applications: Rahima's Tk 40,000 request is "On hold — repayment difficulty"
  await click(
    [...container.querySelectorAll("a")].find(
      (a) => a.getAttribute("href") === "/applications",
    ),
  );
  assert.ok(text().includes("On hold — repayment difficulty"));
});

test("Landing page (#/) shows Borrower Portal button, 5 pillars, and updated Rahima label", async () => {
  await render("/");
  const borrowerBtn = container.querySelector('a.entry-borrower-btn[href="/borrower"]');
  assert.ok(borrowerBtn);
  assert.ok(borrowerBtn.textContent.includes("Open Borrower Portal"));
  assert.ok(borrowerBtn.textContent.includes("বরোয়ার পোর্টাল খুলুন"));
  assert.ok(text().includes("Room for a new loan’s instalment"));
  assert.ok(text().includes("নতুন ঋণের কিস্তির জন্য জায়গা"));
  assert.ok(text().includes("When repayment slips"));
  assert.ok(text().includes("A person decides"));
  assert.equal(container.querySelectorAll(".entry-pillars article").length, 5);
});

test("RinRekha insight: Result page shows Risk reading gauge, drivers, and RinRekha suggests", async () => {
  await render("/result/RB-2041");
  assert.ok(text().includes("Risk reading"));
  assert.ok(text().includes("72%"));
  assert.ok(text().includes("What is driving it"));
  assert.ok(text().includes("RinRekha suggests"));
  assert.ok(
    text().includes("Not advised while current repayments are under strain"),
  );
  const restructureRow = [...container.querySelectorAll(".alternative-row")].find(
    (r) => r.textContent.includes("Restructuring alternative"),
  );
  assert.ok(restructureRow?.textContent.includes("RinRekha suggests"));
});

test("RinRekha insight: Follow-up case shows 6-month risk trend", async () => {
  await render("/officer/followup/RB-2041");
  assert.ok(
    text().includes("৬ মাসের ঝুঁকির ধারা") ||
    text().includes("6-month risk trend"),
  );
  assert.ok(
    text().includes("বর্ষায় ঝুঁকি বাড়ছে") ||
    text().includes("Risk rising into the monsoon"),
  );
  assert.equal(container.querySelector("#recheck-income")?.value, "20000");
  assert.equal(container.querySelector("#recheck-other-lenders")?.value, "6500");
  const keepCard = [...container.querySelectorAll(".safer-option-card")].find(
    (c) =>
      c.textContent.includes("বর্তমান সময়সূচি বজায় রাখুন") ||
      c.textContent.includes("Keep current schedule"),
  );
  assert.ok(
    keepCard?.textContent.includes("সীমার বাইরে") ||
    keepCard?.textContent.includes("Beyond safe line"),
  );
});

test("RinRekha insight: Collect instalment shows 6-month risk trend and anomaly badge", async () => {
  await render("/officer/collect/RB-2041");
  assert.ok(
    text().includes("৬ মাসের ঝুঁকির ধারা") ||
    text().includes("6-month risk trend"),
  );
  const amountInput = container.querySelector("#collect-amount");
  await change(amountInput, "9000");
  assert.ok(
    text().includes("এটি কি ঠিক?") || text().includes("Is this correct?"),
  );
});

test("RinRekha insight: Borrower Safe Line and Offers show suggestion badge and কেন এই পরামর্শ?", async () => {
  await render("/borrower/safe-line");
  assert.ok(text().includes("ঋণরেখার পরামর্শ"));
  const whyBtn = [...container.querySelectorAll("button.why-insight-toggle")][0];
  assert.ok(whyBtn);
  await click(whyBtn);
  assert.ok(container.querySelector(".why-insight-card"));

  const offersLink = [...container.querySelectorAll("a")].find((a) =>
    a.getAttribute("href")?.includes("/borrower/offers"),
  );
  if (offersLink) {
    await click(offersLink);
    assert.ok(text().includes("ঋণরেখার পরামর্শ"));
  }
});

test("RinRekha insight: Borrower Evidence shows notebook reading step and flagged cells", async () => {
  await render("/borrower/evidence");
  const sampleBtns = [...container.querySelectorAll("button")].filter((b) =>
    b.textContent.includes("নমুনা ফাইল যোগ করুন"),
  );
  assert.ok(sampleBtns.length >= 1);
  await click(sampleBtns[0]);
  assert.ok(text().includes("খাতা পড়া হচ্ছে…"));
  await act(async () => {
    await new Promise((r) => setTimeout(r, 550));
  });
  assert.ok(text().includes("অনুগ্রহ করে যাচাই করুন"));
  assert.ok(text().includes("আনুমানিক মাসিক আয়"));
});

test("AnalysisSequence: Result overlay shows steps, Skip dismisses, and Re-run replays", async () => {
  const { resetAnalysisSession } = await import("../src/lib/aiInsights.js");
  resetAnalysisSession();

  await render("/result/RB-2041");
  assert.ok(text().includes("RinRekha is analysing…"));
  assert.ok(text().includes("Prototype: simulated analysis"));
  const skipBtn = container.querySelector(".analysis-skip-btn");
  assert.ok(skipBtn);
  await click(skipBtn);
  assert.ok(!container.querySelector(".analysis-overlay"));

  const rerunBtn = container.querySelector(".analysis-rerun-btn");
  assert.ok(rerunBtn);
  await click(rerunBtn);
  assert.ok(container.querySelector(".analysis-overlay"));
  await click(container.querySelector(".analysis-skip-btn"));
});

test("AnalysisSequence: FollowUp inline re-check triggers on income edit (600ms debounce)", async () => {
  await render("/officer/followup/RB-2041");
  const incInput = container.querySelector("#recheck-income");
  await change(incInput, "21000");
  await act(async () => {
    await new Promise((r) => setTimeout(r, 650));
  });
  assert.ok(container.querySelector(".analysis-inline"));
});

test("AnalysisSequence: Demo guide Replay AI analysis clears session flags", async () => {
  const { hasSeenAnalysis, markAnalysisSeen } = await import("../src/lib/aiInsights.js");
  markAnalysisSeen("result:RB-2041");
  assert.equal(hasSeenAnalysis("result:RB-2041"), true);
  await render("/workspace");
  await click(container.querySelector(".demo-guide-btn"));
  const replayBtn = [...container.querySelectorAll(".demo-guide-actions button")][0];
  assert.ok(replayBtn);
  await click(replayBtn);
  assert.equal(hasSeenAnalysis("result:RB-2041"), false);
});

test("AnalysisSequence: Collect instalment shows overlay on first load", async () => {
  const { resetAnalysisSession } = await import("../src/lib/aiInsights.js");
  resetAnalysisSession();
  await render("/officer/collect");
  assert.ok(container.querySelector(".analysis-overlay"));
  await click(container.querySelector(".analysis-skip-btn"));
  assert.ok(!container.querySelector(".analysis-overlay"));
});

test("AnalysisSequence: Borrower SafeLine shows Bangla overlay on first load", async () => {
  const { resetAnalysisSession } = await import("../src/lib/aiInsights.js");
  resetAnalysisSession();
  await render("/borrower/safe-line");
  assert.ok(container.querySelector(".analysis-overlay"));
  await click(container.querySelector(".analysis-skip-btn"));
  assert.ok(!container.querySelector(".analysis-overlay"));
});

test("AnalysisSequence: Workspace shows compact strip above Focus for today", async () => {
  const { resetAnalysisSession } = await import("../src/lib/aiInsights.js");
  resetAnalysisSession();
  await render("/workspace");
  assert.ok(container.querySelector(".workspace-analysis-strip"));
});

test("HowItWorks (#/how) renders interactive SystemArchitecture diagram and Follow Rahima tour", async () => {
  await render("/how");
  assert.ok(container.querySelector(".arch-panel"));
  assert.equal(container.querySelectorAll(".arch-col").length, 5);
  assert.ok(text().includes("Live in prototype"));
  assert.ok(text().includes("Simulated in prototype"));
  assert.ok(text().includes("Built in build phase (Dec 11–20)"));
  assert.ok(text().includes("React + Vite (frontend)"));

  const tourBtn = container.querySelector(".arch-tour-btn");
  assert.ok(tourBtn);
  await click(tourBtn);
  assert.ok(text().includes("1/6"));
  assert.ok(text().includes("4 lenders"));

  const nextBtn = [...container.querySelectorAll(".arch-step-controls button")].find(
    (b) => b.textContent.trim() === "Next",
  );
  assert.ok(nextBtn);
  await click(nextBtn);
  assert.ok(text().includes("2/6"));
  assert.ok(text().includes("Tk 25,000"));
});
