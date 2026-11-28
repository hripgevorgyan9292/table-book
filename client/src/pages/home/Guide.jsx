import { useLanguage } from "../../i18n/LanguageContext.jsx";

const STEPS = [1, 2, 3, 4];
const PAY_RULES = [1, 2, 3, 4, 5, 6];
const FEATURES = [
  { icon: "📅", n: 1 },
  { icon: "🪑", n: 2 },
  { icon: "⏰", n: 3 },
  { icon: "📋", n: 4 },
  { icon: "✅", n: 5 },
  { icon: "📱", n: 6 },
];

// Ուղեցույց՝ ամրագրման քայլերը, վճարման կարգը և հնարավորությունները, սլաքով վերնագրով
export default function Guide({ open, onToggle }) {
  const { t } = useLanguage();
  return (
    <section className="side-guide" id="how">
      <h2 className="side-title">
        <button className="side-toggle" id="guideToggle" type="button" aria-expanded={open} aria-controls="guideBody" onClick={onToggle}>
          <span>{t("guideTitle")}</span>
          <span className="my-chevron" aria-hidden="true">▾</span>
        </button>
      </h2>
      <div className="side-fields" id="guideBody" hidden={!open}>
        <p className="side-lead">{t("howLead")}</p>
        <ol className="steps">
          {STEPS.map((n) => (
            <li key={n}>
              <div className="step-num">{n}</div>
              <div>
                <h3>{t("how" + n + "Title")}</h3>
                <p>{t("how" + n + "Text")}</p>
              </div>
            </li>
          ))}
        </ol>

        {/* Վճարման կարգը՝ կանխավճարի կանոնները */}
        <h3 className="side-subtitle side-mark">{t("payRulesTitle")}</h3>
        <ol className="pay-rules">
          {PAY_RULES.map((n) => <li key={n}>{t("payRule" + n)}</li>)}
        </ol>

        {/* Հնարավորությունները՝ նույն ուղեցույցում, քայլերից հետո */}
        <h3 className="side-subtitle" id="features">{t("featTitle")}</h3>
        <div className="side-features">
          {FEATURES.map(({ icon, n }) => (
            <div className="card" key={n}>
              <div className="icon">{icon}</div>
              <h3>{t("feat" + n + "Title")}</h3>
              <p>{t("feat" + n + "Text")}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
