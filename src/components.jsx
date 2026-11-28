import { useEffect, useRef, useId } from "react";
import { tk } from "./data.js";
export function Icon({ name = "line", size = 22 }) {
  const paths = {
    line: (
      <>
        <path d="M3 17h18M4 14l5-6 5 4 6-8" />
        <path d="M17 4h3v3" />
      </>
    ),
    grid: (
      <>
        <rect x="3" y="3" width="7" height="7" rx="1" />
        <rect x="14" y="3" width="7" height="7" rx="1" />
        <rect x="3" y="14" width="7" height="7" rx="1" />
        <rect x="14" y="14" width="7" height="7" rx="1" />
      </>
    ),
    files: (
      <>
        <rect x="5" y="3" width="14" height="18" rx="2" />
        <path d="M9 8h6M9 12h6M9 16h4" />
      </>
    ),
    plus: <path d="M12 5v14M5 12h14" />,
    info: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 11v6M12 7v1" />
      </>
    ),
    home: (
      <>
        <path d="m3 10 9-7 9 7v11H3zM9 21v-8h6v8" />
      </>
    ),
    heart: (
      <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z" />
    ),
    check: <path d="m5 12 4 4L19 6" />,
    search: (
      <>
        <circle cx="10" cy="10" r="6" />
        <path d="m15 15 5 5" />
      </>
    ),
    water: (
      <>
        <path d="M3 15q3-4 6 0t6 0 6 0M3 20q3-4 6 0t6 0 6 0M12 3v6m-3-3 3 3 3-3" />
      </>
    ),
    close: <path d="m6 6 12 12M6 18 18 6" />,
    calendar: (
      <>
        <rect x="3" y="5" width="18" height="16" rx="2" />
        <path d="M7 3v5M17 3v5M3 11h18M7 15h2M13 15h2" />
      </>
    ),
    shield: (
      <>
        <path d="m12 2 8 4v6c0 5-8 10-8 10S4 17 4 12V6z" />
        <path d="m8 12 3 3 5-6" />
      </>
    ),
    wind: <path d="M3 8h11a3 3 0 1 0-3-3M3 12h15a3 3 0 1 1-3 3M3 16h7" />,
    land: <path d="M3 9h7l2 3h9M3 15q3-3 6 0t6 0 6 0M3 20q3-3 6 0t6 0 6 0" />,
    sun: (
      <>
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
      </>
    ),
    cross: (
      <>
        <rect x="3" y="3" width="18" height="18" rx="4" />
        <path d="M12 8v8M8 12h8" />
      </>
    ),
    tag: (
      <>
        <path d="M3 12V4h8l10 10-8 8z" />
        <circle cx="7.5" cy="7.5" r="1.5" />
      </>
    ),
    send: <path d="M4 12 20 4l-6 16-3-7z" />,
    flame: (
      <path d="M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-3 2-4 2-6 1 1 2 2 2 3 1-2 1-4 1-7Z" />
    ),
  };
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name] || paths.line}
    </svg>
  );
}
export function Badge({ category, label }) {
  return (
    <span
      className={`badge ${category === "Productive" ? "good" : category === "Stretched" ? "warn" : category === "Distress-driven" ? "bad" : "neutral"}`}
    >
      {label || category}
    </span>
  );
}
export function Section({ eyebrow, title, sub, children, className = "", id }) {
  return (
    <section id={id} className={`story-section ${className}`}>
      <header className="section-heading">
        <div>
          {eyebrow && <p className="eyebrow">{eyebrow}</p>}
          <h2>{title}</h2>
          {sub && <p className="muted">{sub}</p>}
        </div>
      </header>
      {children}
    </section>
  );
}
export function Toggle({ options, value, onChange, label }) {
  return (
    <div className="toggle" role="group" aria-label={label}>
      {options.map((o) => (
        <button
          key={String(o.value)}
          type="button"
          className={value === o.value ? "selected" : ""}
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
export function SafeLine({
  scenario,
  compact = false,
  existing = 9000,
  capacity = 11000,
}) {
  const chartId = useId().replaceAll(":", "");
  const obligations = scenario.existing ?? existing;
  const x = (n) => (n / 14000) * 1000;
  return (
    <div
      className={`safe-line ${compact ? "compact" : ""}`}
      role="img"
      aria-label={`Existing monthly instalments ${tk(obligations)}. New principal within capacity ${tk(scenario.within)}. Exceeding capacity ${tk(scenario.over)}. Total capacity ${tk(capacity)}.`}
    >
      {!compact && (
        <div className="safe-caption">
          <span>Total monthly instalments</span>
          <strong>
            {tk(scenario.total)} <small>/ month</small>
          </strong>
        </div>
      )}
      <div className="safe-plot">
        {!compact && (
          <div
            className="safe-marker-label"
            style={{ left: `${(capacity / 14000) * 100}%` }}
          >
            <b>Safe Line · {tk(capacity)}</b>
            <small>Total instalment capacity</small>
          </div>
        )}
        <svg
          className="safe-chart"
          viewBox="0 65 1000 75"
          aria-hidden="true"
          preserveAspectRatio="none"
        >
          <defs>
            <pattern
              id={chartId}
              width="9"
              height="9"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(40)"
            >
              <rect width="9" height="9" className="chart-over" />
              <line
                x1="0"
                x2="0"
                y1="0"
                y2="9"
                stroke="#ffffff"
                strokeOpacity=".28"
                strokeWidth="2"
              />
            </pattern>
          </defs>
          <rect x="0" y="90" width="1000" height="28" className="chart-track" />
          <rect
            x="0"
            y="90"
            width={x(obligations)}
            height="28"
            className="chart-existing"
          />
          <rect
            x={x(obligations)}
            y="90"
            width={x(scenario.within)}
            height="28"
            className="chart-within"
          />
          <rect
            x={x(obligations + scenario.within)}
            y="90"
            width={x(scenario.over)}
            height="28"
            fill={`url(#${chartId})`}
          />
          <line
            x1={x(capacity)}
            x2={x(capacity)}
            y1="76"
            y2="133"
            className="chart-marker"
          />
        </svg>
      </div>
      {!compact && (
        <div className="axis">
          <span>Tk 0</span>
          <span>Tk 7,000</span>
          <span>Tk 14,000</span>
        </div>
      )}
      {!compact && (
        <div className="legend">
          <span>
            <i className="existing-segment" />
            {scenario.id === "restructure"
              ? "Revised existing"
              : "Existing"} · {tk(obligations)}
          </span>
          <span>
            <i className="within-segment" />
            New within capacity · {tk(scenario.within)}
          </span>
          <span>
            <i className="over-segment" />
            Exceeding · {tk(scenario.over)}
          </span>
        </div>
      )}
    </div>
  );
}
export function Modal({
  title,
  children,
  close,
  drawer = false,
  className = "",
  eyebrow = "Demonstration · Sample data",
}) {
  const ref = useRef(null),
    titleId = useId();
  useEffect(() => {
    const prev = document.activeElement;
    ref.current?.showModal();
    return () => prev?.focus();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      className={`${drawer ? "drawer" : "modal"} ${className}`}
      onCancel={close}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div className="modal-top">
        <p className="eyebrow">{eyebrow}</p>
        <button
          className="icon-button"
          aria-label="Close dialog"
          onClick={close}
        >
          <Icon name="close" />
        </button>
      </div>
      <h2 id={titleId}>{title}</h2>
      {children}
    </dialog>
  );
}
export function Field({ label, value, onChange, hint, ...rest }) {
  const hintId = useId();
  return (
    <label className="field">
      <span>{label}</span>
      <input
        value={value}
        onChange={onChange}
        aria-describedby={hint ? hintId : undefined}
        {...rest}
      />
      {hint && <small id={hintId}>{hint}</small>}
    </label>
  );
}
