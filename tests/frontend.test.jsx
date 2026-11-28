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
} from "../src/data.js";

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
      window.getComputedStyle(container.querySelector(".borrower-primary"))
        .display,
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
    ["/how", "A fuller picture."],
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
    assert.ok(text().includes("Prototype — Sample Data"), path);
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
  await change(
    container.querySelector('[aria-label="Search sample applications"]'),
    "Nasima",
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
