import { Section, Icon } from "../components.jsx";
const stages = [
  [
    "Data Acquisition",
    "Consent-based household information and known debt records.",
  ],
  [
    "Financial Feature Engineering",
    "Household income, essentials, repayment commitments and missing-data indicators.",
  ],
  [
    "Parallel Assessment Engines",
    "Two proposed perspectives, reviewed together.",
  ],
  [
    "Financial and Climate Stress Testing",
    "Explore hypothetical income changes and household resilience.",
  ],
  [
    "Explainable Assessment",
    "Show plain-language reasons, evidence and uncertainty.",
  ],
  [
    "Loan Optimisation",
    "Explore policy-constrained alternatives, subject to validation.",
  ],
  [
    "Human Review",
    "The authorised officer makes and explains the final lending decision.",
  ],
];
export default function HowItWorks() {
  return (
    <div className="page how-page">
      <p className="eyebrow">The thinking behind RinRekha</p>
      <h1>
        A fuller picture.
        <br />
        <span>A more responsible decision.</span>
      </h1>
      <p className="lede">
        A proposed system for household well-being and repayment capability.
        This frontend demonstrates the experience using fictional fixtures only.
      </p>
      <Section
        title="From information to understanding."
        sub="Proposed architecture · none of these engines or integrations runs in this prototype."
      >
        <ol className="architecture">
          {stages.map(([title, description], i) => (
            <li key={title}>
              <span className="architecture-icon">
                <Icon name={i === 6 ? "shield" : i === 2 ? "line" : "files"} />
              </span>
              <div>
                <h3>{title}</h3>
                <p>{description}</p>
                {i === 2 && (
                  <div className="engines">
                    <div>
                      <h4>Machine Learning Engine</h4>
                      <p>
                        Proposed XGBoost for repayment difficulty estimation.
                      </p>
                    </div>
                    <div>
                      <h4>Financial Assessment Engine</h4>
                      <p>
                        Transparent household affordability rules and financial
                        distress indicators.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </li>
          ))}
        </ol>
      </Section>
      <Section
        eyebrow="A grounded data strategy"
        title="Local validation comes first."
      >
        <dl className="data-strategy">
          {[
            ["Home Credit", "Proxy repayment difficulty model."],
            ["Bangladesh household statistics", "Scenario design."],
            ["Public climate data", "Hypothetical stress testing."],
            ["Synthetic data", "Demonstration and future functional testing."],
            [
              "Authorised institutional data",
              "Future local training and validation.",
            ],
          ].map(([title, d]) => (
            <div key={title}>
              <dt>{title}</dt>
              <dd>{d}</dd>
            </div>
          ))}
        </dl>
        <p className="notice">
          Proxy model planned. Validated Bangladesh debt spiral prediction
          requires authorised institutional data.
        </p>
      </Section>
      <Section title="Trust is part of the architecture.">
        <div className="governance">
          {[
            "Consent",
            "Privacy",
            "Fairness",
            "Missing-Data Warnings",
            "Human Review",
            "Audit Logging",
          ].map((x) => (
            <span key={x}>
              <Icon name="shield" size={18} />
              {x}
            </span>
          ))}
        </div>
        <p className="muted">
          These are proposed governance requirements. This prototype collects no
          real borrower data, connects to no financial service and stores no
          decisions. Role switching is a demonstration, with no access control.
        </p>
      </Section>
    </div>
  );
}
