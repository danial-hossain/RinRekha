import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  clearAnalysisSeen,
  hasSeenAnalysis,
  markAnalysisSeen,
} from "../lib/aiInsights.js";
import {
  applications,
  bnDigits,
  initialRepaymentsByBorrower,
  initialTodaysDueList,
  shocks,
} from "../data.js";
import { Icon } from "../components.jsx";
import { STAFF } from "../data/people.js";
import { SceneHero } from "../immersive.jsx";
import {
  buildFloodWatchAlert,
  buildFocusForToday,
  buildRepaymentHealth,
  buildSafeLineDistribution,
  buildTodaysPlan,
  buildWaitingItems,
} from "../lib/workspaceInsights.js";

const useWords = (language) => (bn, en) => (language === "bn" ? bn : en);

export default function Workspace({
  hardship = false,
  language = "en",
  repaymentsByBorrower = initialRepaymentsByBorrower,
  applicationsList = applications,
  dueList = initialTodaysDueList,
  earlyHardshipCases = [],
  followupPlans = {},
}) {
  const t = useWords(language);
  const bn = language === "bn";
  const [floodDismissed, setFloodDismissed] = useState(false);

  const floodAlert = buildFloodWatchAlert(applicationsList, shocks);
  const planEvents = buildTodaysPlan({
    dueList,
    repaymentsByBorrower,
    applicationsList,
  });
  const focus = buildFocusForToday({
    applicationsList,
    dueList,
    repaymentsByBorrower,
    earlyHardshipCases,
  });
  const health = buildRepaymentHealth();
  const safeDist = buildSafeLineDistribution();
  const waitingItems = buildWaitingItems({
    earlyHardshipCases,
    hardship,
    followupPlans,
    applicationsList,
  });
  const workspaceAnalysisKey = "workspace:focus";
  const [focusScanning, setFocusScanning] = useState(
    () => !hasSeenAnalysis(workspaceAnalysisKey),
  );

  useEffect(() => {
    const onReplay = () => setFocusScanning(true);
    window.addEventListener("rinrekha:replay-analysis", onReplay);
    return () => window.removeEventListener("rinrekha:replay-analysis", onReplay);
  }, []);

  useEffect(() => {
    if (!focusScanning) return undefined;
    const tmr = setTimeout(() => {
      markAnalysisSeen(workspaceAnalysisKey);
      setFocusScanning(false);
    }, 1100);
    return () => clearTimeout(tmr);
  }, [focusScanning]);

  return (
    <div className="page workspace-v2" lang={language}>
      <div className="workspace-meta">
        <span>
          {t("কাজীপুর শাখা", "Kazipur branch")}{" "}
          <span className="separator">/</span>{" "}
          {t("কর্মকর্তার কর্মক্ষেত্র", "Officer workspace")}
        </span>
        <span>
          {t("নমুনা দিন · ৩০ নভেম্বর ২০২৬", "Sample day · 30 November 2026")}
          {" · "}
          {t("কাল্পনিক নমুনা তথ্য", "Fictional sample data")}
        </span>
      </div>

      <SceneHero flood={!floodDismissed} className="workspace-hero">
        <div>
          <h1>
            {t(
              `শুভ সকাল, ${STAFF.officer.firstNameBn}`,
              `Good morning, ${STAFF.officer.firstName}`,
            )}
          </h1>
          <p className="lede">
            {t(
              "প্রতিটি পরিবারের জন্য সচেতন সিদ্ধান্ত।",
              "Better decisions. One household at a time.",
            )}
          </p>
        </div>

        {!floodDismissed && (
          <aside className="flood-watch-alert" role="status">
            <Icon name="water" size={20} />
            <div>
              <strong>{t("বন্যা সতর্কতা", "Flood watch")}</strong>
              <p className="fine">
                {bn
                  ? `${floodAlert.districtBn} · নিম্নাঞ্চলে ${bnDigits(floodAlert.affectedCount)}টি পরিবার`
                  : `${floodAlert.districtEn} · ${floodAlert.affectedCount} households in low-lying areas`}
              </p>
            </div>
            <button
              type="button"
              className="clear-filter-btn"
              aria-label={t("সতর্কতা বন্ধ করুন", "Dismiss flood watch")}
              onClick={() => setFloodDismissed(true)}
            >
              ×
            </button>
          </aside>
        )}
      </SceneHero>

      <div className="workspace-main-grid">
        <section
          className="repayments-form-card workspace-plan-card"
          aria-labelledby="plan-title"
        >
          <div className="history-head">
            <h2 id="plan-title">{t("আজকের পরিকল্পনা", "Today's plan")}</h2>
            <span className="fine">
              {bn ? bnDigits(planEvents.length) : planEvents.length}{" "}
              {t("টি ধাপ", "stops")}
            </span>
          </div>

          <ol className="plan-timeline">
            {planEvents.map((ev) => (
              <li
                key={ev.id}
                className={`plan-event ${ev.state === "now" ? "is-now" : ""} ${ev.state === "done" ? "is-done" : ""}`}
              >
                <div className="plan-time">
                  <strong>{bn ? ev.timeBn : ev.time}</strong>
                  <span className="fine">
                    {bn ? ev.durationBn : ev.durationEn}
                  </span>
                </div>
                <div className="plan-body">
                  <div className="plan-title-row">
                    <strong>{bn ? ev.titleBn : ev.titleEn}</strong>
                    {ev.state === "now" && (
                      <span className="badge good">{t("এখন", "Now")}</span>
                    )}
                  </div>
                  <p className="fine">{bn ? ev.detailBn : ev.detailEn}</p>
                  {ev.chips.length > 0 && (
                    <div className="plan-chips">
                      {ev.chips.map((c) => (
                        <span key={c.en} className={`badge ${c.tone}`}>
                          {bn ? c.bn : c.en}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                {ev.actionTo && (
                  <Link className="quiet-button" to={ev.actionTo}>
                    {bn ? ev.actionBn : ev.actionEn}
                  </Link>
                )}
              </li>
            ))}
          </ol>
        </section>

        <aside
          className="collect-brief-card workspace-focus-card"
          aria-labelledby="focus-title"
        >
          <div className="workspace-analysis-strip" role="status" aria-live="polite">
            <span>
              ✦{" "}
              {focusScanning
                ? t(
                    `${bnDigits(focus.totalHouseholds)}টি পরিবারের অগ্রাধিকার নির্ধারণ হচ্ছে…`,
                    `Prioritising ${focus.totalHouseholds} households…`,
                  )
                : t(
                    `${bnDigits(focus.totalHouseholds)}টি পরিবারের অগ্রাধিকার নির্ধারণ হয়েছে → আজ ${bnDigits(focus.items.length)}টি পরিবারে মনোযোগ প্রয়োজন`,
                    `Prioritising ${focus.totalHouseholds} households… → ${focus.items.length} need attention today`,
                  )}
            </span>
            {!focusScanning && (
              <button
                type="button"
                className="analysis-rerun-btn"
                onClick={() => {
                  clearAnalysisSeen(workspaceAnalysisKey);
                  setFocusScanning(true);
                }}
              >
                ↻ {t("আবার দেখুন", "Re-run")}
              </button>
            )}
          </div>
          <div className="brief-header">
            <div className="brief-title-row">
              <div>
                <p className="insight-eyebrow">
                  {t("ঋণরেখার অন্তর্দৃষ্টি", "RinRekha insight")}
                </p>
                <h2 id="focus-title">
                  {t("আজকের অগ্রাধিকার", "Focus for today")}
                </h2>
              </div>
            </div>
            <span className="brief-updated">
              {bn
                ? `${bnDigits(focus.totalHouseholds)}টি পরিবারের মধ্যে ${bnDigits(focus.items.length)}টি`
                : `${focus.items.length} of ${focus.totalHouseholds} households`}
            </span>
          </div>

          <ol className="brief-list focus-ranked-list">
            {focus.items.map((item, idx) => (
              <li key={item.id} className="brief-item focus-item">
                <span className="focus-rank" aria-hidden="true">
                  {bn ? bnDigits(idx + 1) : idx + 1}
                </span>
                <div className="brief-item-body">
                  <strong>{bn ? item.headlineBn : item.headlineEn}</strong>
                  <p>{bn ? item.reasonBn : item.reasonEn}</p>
                  {item.dtiPct !== undefined && (
                    <span
                      className={`badge ${item.dtiPct > 40 ? "bad" : item.dtiPct >= 30 ? "warn" : "neutral"}`}
                    >
                      {t(
                        `কিস্তি পরিবারের আয়ের ${bnDigits(item.dtiPct)}%`,
                        `Instalments take ${item.dtiPct}% of household income`,
                      )}
                    </span>
                  )}
                </div>
                <Link className="brief-action-btn" to={item.actionTo}>
                  {bn ? item.actionBn : item.actionEn}
                </Link>
              </li>
            ))}
          </ol>

          <p className="brief-footer">
            {t(
              "পরিবারের ঝুঁকি ও জরুরি পদক্ষেপের প্রয়োজনীয়তা অনুযায়ী ক্রমবিন্যাস · চূড়ান্ত সিদ্ধান্ত কর্মকর্তার",
              "Ranked by risk to the household and how soon action is needed · the officer decides",
            )}
          </p>
        </aside>
      </div>

      <section
        className="workspace-bottom-row"
        aria-label={t("শাখার সারসংক্ষেপ", "Branch indicators")}
      >
        <article className="repayments-form-card">
          <h3>{t("কিস্তি পরিশোধের স্বাস্থ্য", "Repayment health")}</h3>
          <div className="health-kpi-row">
            <strong className="health-big-num">
              {bn ? bnDigits(health.currentPct) : health.currentPct}%
            </strong>
            <span className={`badge ${health.delta >= 0 ? "good" : "warn"}`}>
              {health.delta >= 0 ? "+" : "−"}
              {bn
                ? bnDigits(Math.abs(health.delta))
                : Math.abs(health.delta)}{" "}
              {t("শতাংশ", "pts")}
            </span>
          </div>
          <div
            className="health-bars"
            role="img"
            aria-label={t(
              "৮ সপ্তাহের কিস্তি পরিশোধের হার",
              "8-week on-time repayment bar strip",
            )}
          >
            {health.weeks.map((w) => (
              <div key={w.labelEn} className="health-bar-col">
                {w.flood && (
                  <span className="flood-week-tag">
                    {t("বন্যা", "Flood week")}
                  </span>
                )}
                <div className="health-bar-track">
                  <span
                    className={`health-bar-fill ${w.pct < 90 ? "warn" : "good"}`}
                    style={{ height: `${w.pct}%` }}
                  />
                </div>
                <small className="fine">{bn ? w.labelBn : w.labelEn}</small>
              </div>
            ))}
          </div>
        </article>

        <article className="repayments-form-card">
          <h3>
            {t("নিরাপদ সীমার কাছাকাছি পরিবার", "Households near the safe line")}
          </h3>
          <div
            className="safe-dots-row"
            aria-label={t("পরিবারগুলোর অবস্থা", "Household safe line status")}
          >
            {safeDist.dots.map((d) => (
              <span
                key={d.id}
                className={`safe-dot ${d.tone}`}
                title={d.name}
              />
            ))}
          </div>
          <div className="plan-chips">
            <span className="badge good">
              {t("স্বচ্ছন্দ", "Comfortable")}:{" "}
              {bn ? bnDigits(safeDist.comfortable) : safeDist.comfortable}
            </span>
            <span className="badge warn">
              {t("সীমার কাছে", "Close to line")}:{" "}
              {bn ? bnDigits(safeDist.close) : safeDist.close}
            </span>
            <span className="badge bad">
              {t("সীমার বাইরে", "Over the line")}:{" "}
              {bn ? bnDigits(safeDist.over) : safeDist.over}
            </span>
          </div>
        </article>

        <article className="repayments-form-card">
          <div className="history-head">
            <h3>{t("আপনার অপেক্ষায়", "Waiting for you")}</h3>
            <Link className="text-link" to="/officer/hardship">
              {t("কঠিন সময়ের ইনবক্স", "Hardship inbox")}
            </Link>
          </div>
          <ul className="waiting-list">
            {waitingItems.map((item) => (
              <li key={item.id} className="waiting-row">
                <Link to={item.to}>{bn ? item.titleBn : item.titleEn}</Link>
                <span className={`badge ${item.tone}`}>
                  {bn ? item.chipBn : item.chipEn}
                </span>
              </li>
            ))}
          </ul>
        </article>
      </section>
    </div>
  );
}
