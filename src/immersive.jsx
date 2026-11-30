// Ambient, decorative layer for RinRekha. Everything here is aria-hidden or
// progressive: content stays fully visible without JavaScript, without
// IntersectionObserver (tests, old browsers) and under reduced motion.
import { useEffect, useState } from "react";
import { applications, bnDigits } from "./data.js";

const reducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/* Reveal story blocks as they scroll into view. Elements are only hidden once
   the observer is known to work, so nothing can get stuck invisible. */
export function useScrollReveal(key) {
  useEffect(() => {
    if (typeof window === "undefined" || !("IntersectionObserver" in window))
      return;
    if (reducedMotion()) return;
    const targets = document.querySelectorAll(
      ".story-section, .priority-panel, .branch-pulse, .queue-item, .entry-budget, .entry-borrower, .architecture > li, .borrower-shell > *:not(.borrower-page-meta), .scene-band, .workspace-main-grid > *, .workspace-bottom-row > *, .repayments-page > section, .collect-page > section, .collect-top-row > *",
    );
    const io = new window.IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("is-visible");
            io.unobserve(e.target);
          }
        }),
      { rootMargin: "0px 0px -8% 0px", threshold: 0.06 },
    );
    const fold = window.innerHeight * 0.92;
    targets.forEach((el, i) => {
      // Already on screen: show at once so nothing waits on the observer.
      if (el.getBoundingClientRect().top < fold) {
        el.classList.add("is-visible");
        return;
      }
      el.classList.add("reveal");
      el.style.setProperty("--reveal-delay", `${Math.min(i % 6, 5) * 60}ms`);
      io.observe(el);
    });
    return () => io.disconnect();
  }, [key]);
}

/* Header gains a frosted surface once the page scrolls. */
export function useScrolledFlag() {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 12);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  return scrolled;
}

/* Thin reading-progress line used on the long assessment story. */
export function ScrollProgress() {
  const [p, setP] = useState(0);
  useEffect(() => {
    const on = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setP(max > 0 ? Math.min(1, window.scrollY / max) : 0);
    };
    on();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => {
      window.removeEventListener("scroll", on);
      window.removeEventListener("resize", on);
    };
  }, []);
  return (
    <div className="scroll-progress" aria-hidden="true">
      <i style={{ transform: `scaleX(${p})` }} />
    </div>
  );
}

/* Sticky chapter navigation with scroll-spy for the household assessment. */
export function ChapterNav({ chapters }) {
  const [active, setActive] = useState(chapters[0][0]);
  useEffect(() => {
    if (!("IntersectionObserver" in window)) return;
    const io = new window.IntersectionObserver(
      (entries) => {
        const hit = entries
          .filter((e) => e.isIntersecting)
          .sort(
            (a, b) => a.boundingClientRect.top - b.boundingClientRect.top,
          )[0];
        if (hit) setActive(hit.target.id);
      },
      { rootMargin: "-30% 0px -60% 0px" },
    );
    chapters.forEach(([id]) => {
      const el = document.getElementById(id);
      if (el) io.observe(el);
    });
    return () => io.disconnect();
  }, [chapters]);
  return (
    <nav className="story-nav chapter-nav" aria-label="Assessment sections">
      <ScrollProgress />
      <div className="chapter-track">
        {chapters.map(([id, label], i) => (
          <button
            key={id}
            className={active === id ? "active" : ""}
            aria-current={active === id ? "true" : undefined}
            onClick={() =>
              document.getElementById(id)?.scrollIntoView({
                behavior: reducedMotion() ? "auto" : "smooth",
              })
            }
          >
            <span aria-hidden="true">{String(i + 1).padStart(2, "0")}</span>
            {label}
          </button>
        ))}
      </div>
    </nav>
  );
}

/* Nakshi-kantha running stitch: a quilted, hand-made divider. */
export function Stitch({ className = "" }) {
  return (
    <svg
      className={`stitch ${className}`}
      viewBox="0 0 400 14"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <path d="M0 7 H400" className="stitch-run" />
      <path d="M0 3 H400" className="stitch-fine" />
      <path d="M0 11 H400" className="stitch-fine" />
    </svg>
  );
}

/* Jamuna char-land at golden hour: homestead, paddy rows, a nouka on the
   river and the Safe Line as a protective high-water mark. */
export function RiverScene({ variant = "hero", flood = false, mode = "" }) {
  return (
    <div
      className={`river-scene ${variant} ${flood ? "flooding" : ""} ${mode}`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 1440 380" preserveAspectRatio="xMidYMax slice">
        <defs>
          <linearGradient id="rs-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#f5f1e7" stopOpacity="0" />
            <stop offset="0.55" stopColor="#f3e2c4" stopOpacity="0.9" />
            <stop offset="1" stopColor="#ebcf9f" />
          </linearGradient>
          <linearGradient id="rs-water" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#3f8197" />
            <stop offset="1" stopColor="#15566a" />
          </linearGradient>
          <radialGradient id="rs-sun" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor="#f4b26f" />
            <stop offset="0.6" stopColor="#e99551" stopOpacity="0.75" />
            <stop offset="1" stopColor="#d97732" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="1440" height="380" fill="url(#rs-sky)" />
        <circle
          className="rs-sun"
          cx="1040"
          cy="190"
          r="120"
          fill="url(#rs-sun)"
        />
        <g
          className="rs-birds"
          fill="none"
          stroke="#765b30"
          strokeWidth="1.6"
          strokeLinecap="round"
        >
          <path d="M300 92q8-8 16 0q8-8 16 0" />
          <path d="M346 72q6-6 12 0q6-6 12 0" />
          <path d="M268 118q5-5 10 0q5-5 10 0" />
        </g>
        {/* distant tree line with palms */}
        <path
          className="rs-far"
          d="M0 232c40-10 70-22 110-14s60-18 100-12 70 16 110 6 80-24 120-14 60 22 100 14 90-26 140-18 70 20 120 12 80-22 130-16 70 18 120 10 90-20 130-14 60 14 110 10 70-12 120-8V270H0Z"
        />
        <g className="rs-palms">
          <path d="M214 228v-52M214 176c-14-6-26-4-34 4M214 176c12-10 26-10 34-2M214 176c-6-12-2-22 6-28M214 176c-16 4-22 14-24 22" />
          <path d="M1268 226v-44M1268 182c-12-6-22-4-30 4M1268 182c10-9 22-9 30-2M1268 182c-4-10 0-20 6-24" />
        </g>
        {/* homestead: tin roof hut on a raised plinth (bhiti) */}
        <g className="rs-home">
          <path d="M520 246h104v-30h-104z" className="rs-wall" />
          <path d="M508 218l64-34 64 34z" className="rs-roof" />
          <path d="M562 246v-20h18v20" className="rs-door" />
          <path d="M498 248h148" className="rs-plinth" />
        </g>
        {/* paddy field rows, stitched like a kantha */}
        <path
          className="rs-field"
          d="M0 262c220-16 520-20 760-14s500 10 680-2V300H0Z"
        />
        <g className="rs-paddy">
          {Array.from({ length: 6 }, (_, i) => (
            <path
              key={i}
              d={`M0 ${268 + i * 6}c260-10 560-14 820-8s440 8 620-2`}
            />
          ))}
        </g>
        {/* Safe Line: the mark a household should never be pushed beyond */}
        <g className="rs-safe">
          <path d="M0 286H1440" />
          {variant !== "borrower" && (
            <text x="1412" y="279" textAnchor="end">
              SAFE LINE · ঋণরেখা
            </text>
          )}
        </g>
        {/* the river, in three moving layers */}
        <g className="rs-river">
          <path
            className="rs-wave w1"
            d="M0 300c60-8 120-8 180 0s120 8 180 0 120-8 180 0 120 8 180 0 120-8 180 0 120 8 180 0 120-8 180 0 120 8 180 0 120-8 180 0 120 8 180 0 120-8 180 0 120 8 180 0 120-8 180 0 120 8 180 0 120-8 180 0 120 8 180 0V380H0Z"
          />
          <path
            className="rs-wave w2"
            d="M0 318c80-10 160-10 240 0s160 10 240 0 160-10 240 0 160 10 240 0 160-10 240 0 160 10 240 0 160-10 240 0 160 10 240 0 160-10 240 0 160 10 240 0 160-10 240 0 160 10 240 0V380H0Z"
          />
          <path
            className="rs-wave w3"
            d="M0 342c50-6 100-6 150 0s100 6 150 0 100-6 150 0 100 6 150 0 100-6 150 0 100 6 150 0 100-6 150 0 100 6 150 0 100-6 150 0 100 6 150 0 100-6 150 0 100 6 150 0 100-6 150 0 100 6 150 0 100-6 150 0 100 6 150 0 100-6 150 0 100 6 150 0 100-6 150 0 100 6 150 0V380H0Z"
          />
          <g className="rs-glints">
            <path d="M980 330h40M1060 352h28M880 360h22M1130 336h18" />
          </g>
        </g>
        {/* nouka with a woven sail */}
        <g className="rs-boat">
          <path
            d="M318 312c40 12 110 12 150 0l-14 14c-40 6-82 6-122 0z"
            className="rs-hull"
          />
          <path d="M392 310V236" className="rs-mast" />
          <path d="M394 240c26 18 34 44 30 66h-30z" className="rs-sail" />
          <path
            d="M398 256h18M398 272h24M398 288h26"
            className="rs-sail-weave"
          />
        </g>
      </svg>
    </div>
  );
}

/* Page header set inside the Jamuna scene. The scene is decorative and
   reflects the page's situation: `flood` raises the water past the Safe
   Line, `mood` ("storm", "dry", "smoke") recolours the sky. */
export function SceneHero({
  children,
  tagline,
  flood = false,
  mood = "",
  compact = false,
  className = "",
}) {
  return (
    <header
      className={`scene-hero ${compact ? "compact" : ""} ${flood ? "is-flooding" : ""} ${className}`}
    >
      <RiverScene variant="band" flood={flood} mode={mood} />
      <div className="scene-hero-body">
        {children}
        {tagline && <p className="scene-hero-tagline">{tagline}</p>}
      </div>
    </header>
  );
}

/* Branch day at a glance, derived from the fictional queue. */
export function BranchPulse({ hardship, language = "en" }) {
  const bn = language === "bn";
  const beyond = applications.filter((a) => a.over > 0).length;
  const missing = applications.filter((a) => a.capacity == null).length;
  const within = applications.filter((a) => a.capacity && !a.over).length;
  const n = (v) => {
    const s = String(v).padStart(2, "0");
    return bn ? bnDigits(s) : s;
  };
  const items = [
    [
      n(applications.length),
      bn ? "আজকের তালিকায় পরিবার" : "Households in today’s queue",
      "petrol",
    ],
    [
      n(beyond),
      bn ? "ঋণরেখার বাইরে আবেদন" : "Requests beyond their Safe Line",
      "distress",
    ],
    [
      n(within),
      bn ? "আনুমানিক সামর্থ্যের মধ্যে আবেদন" : "Requests within estimated capacity",
      "positive",
    ],
    [
      n(missing),
      bn ? "জরুরি তথ্যের অপেক্ষায়" : "Profiles awaiting essential records",
      "bronze",
    ],
    [
      n(hardship ? 2 : 1),
      bn ? "কঠিন সময়ের আলাপ বাকি" : "Hardship conversations to hold",
      "orange",
    ],
  ];
  return (
    <section
      className="branch-pulse"
      aria-label={
        bn ? "আজকের শাখার সংক্ষিপ্ত চিত্র" : "Sample branch day at a glance"
      }
    >
      {items.map(([v, label, tone]) => (
        <div key={tone} className={`pulse-item ${tone}`}>
          <strong>{v}</strong>
          <span>{label}</span>
        </div>
      ))}
    </section>
  );
}

/* Gentle bilingual principle ticker; the second copy is decorative. */
const principles = [
  ["Household needs first", "পরিবারের প্রয়োজন আগে"],
  ["Human judgement decides", "সিদ্ধান্ত নেন মানুষ"],
  ["Verify before deciding", "যাচাই করে সিদ্ধান্ত"],
  ["Speak early about hardship", "সমস্যার আগেই কথা বলুন"],
  ["Missing data is not zero risk", "তথ্য নেই মানে ঝুঁকি নেই নয়"],
];
export function PrincipleTicker() {
  const row = (hidden) => (
    <ul aria-hidden={hidden || undefined}>
      {principles.map(([en, bn]) => (
        <li key={en}>
          <span>{en}</span>
          <span lang="bn">{bn}</span>
        </li>
      ))}
    </ul>
  );
  return (
    <div className="ticker" aria-label="RinRekha principles">
      <div className="ticker-track">
        {row(false)}
        {row(true)}
      </div>
    </div>
  );
}
