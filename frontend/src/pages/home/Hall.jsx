import { useLanguage } from "../../i18n/LanguageContext.jsx";
import { chairPositions, tablePlace, tableSize } from "./helpers.js";

// Սեղանի վիճակը. ազատ, զբաղված կամ փոքր՝ հյուրերի քանակի համար
export function tableState(table, guests) {
  if (!table.free) return "busy";
  if (table.seats < guests) return "small";
  return "free";
}

const STATE_LABEL = { free: "stateFree", busy: "stateBusy", small: "stateSmall" };

// Մեկ սեղանը՝ իր աթոռներով
function HallTable({ table, index, guests, selected, onSelect }) {
  const { t } = useLanguage();
  const place = tablePlace(table, index);
  const state = tableState(table, guests);
  const { key, size: [w, h] } = tableSize(table.seats);
  const title = t("tableN", { n: table.number }) + " · " + t("seatsShort", { n: table.seats }) + " · " + t(place.zone) + " · " + t(STATE_LABEL[state]);

  return (
    <button
      type="button"
      className={"hall-table seats-" + key + " " + (selected ? "selected" : state)}
      data-id={table.id}
      style={{ left: place.x + "%", top: place.y + "%" }}
      disabled={state !== "free"}
      aria-pressed={selected}
      title={title}
      aria-label={title}
      onClick={() => onSelect(table)}
    >
      {chairPositions(key, w, h).map(([cx, cy], i) => (
        <span key={i} className="chair" style={{ left: cx + "px", top: cy + "px" }} />
      ))}
      <span className="top">
        <span className="t-num">{table.number}</span>
        <span className="t-seats">{t("seatsShort", { n: table.seats })}</span>
      </span>
    </button>
  );
}

// Սրահի հատակագիծը (պատեր, պատուհաններ, դուռ, բար, բազմոց, բույսեր) և սեղանները
export default function Hall({ tables, guests, selectedId, onSelect }) {
  const { t } = useLanguage();
  return (
    <div className="hall-wrap">
      <ul className="hall-legend">
        <li><span className="dot free"></span><span>{t("legendFree")}</span></li>
        <li><span className="dot selected"></span><span>{t("legendSelected")}</span></li>
        <li><span className="dot busy"></span><span>{t("legendBusy")}</span></li>
        <li><span className="dot small"></span><span>{t("legendSmall")}</span></li>
      </ul>
      <div className="hall-scroll">
        <div className="hall" id="hall">
          <svg className="hall-plan" viewBox="0 0 160 100" aria-hidden="true">
            <defs>
              <pattern id="planTiles" width="5" height="5" patternUnits="userSpaceOnUse">
                <path d="M5 0H0V5" fill="none" className="plan-grid" />
              </pattern>
            </defs>
            <rect x="2" y="2" width="156" height="96" className="plan-floor" />
            <rect x="2" y="2" width="156" height="96" fill="url(#planTiles)" />

            {/* Պատեր */}
            <rect x="2" y="2" width="156" height="96" className="plan-wall" />

            {/* Պատուհաններ վերևի պատում */}
            <g className="plan-window">
              <rect x="9" y="0.8" width="18" height="2.4" />
              <rect x="33" y="0.8" width="18" height="2.4" />
              <rect x="57" y="0.8" width="18" height="2.4" />
              <rect x="81" y="0.8" width="18" height="2.4" />
            </g>

            {/* Մուտքի դուռ և բացվելու աղեղը */}
            <rect x="131" y="96.8" width="15" height="2.4" className="plan-floor" />
            <line x1="131" y1="98" x2="131" y2="84" className="plan-door" />
            <path d="M131 84 A14 14 0 0 1 145 98" className="plan-door-arc" />

            {/* Բար՝ դարակով և աթոռակներով */}
            <rect x="151" y="6" width="5" height="58" rx="1" className="plan-shelf" />
            <rect x="136" y="8" width="12" height="54" rx="2" className="plan-bar" />
            <g className="plan-stool">
              <circle cx="131" cy="14" r="2.2" />
              <circle cx="131" cy="24" r="2.2" />
              <circle cx="131" cy="34" r="2.2" />
              <circle cx="131" cy="44" r="2.2" />
              <circle cx="131" cy="54" r="2.2" />
            </g>

            {/* Բորդո բազմոց ձախ անկյունում */}
            <path d="M3 62 H9 V91 H16 V97 H3 Z" className="plan-sofa" />

            {/* Բույսեր */}
            <g className="plan-plant">
              <circle cx="7" cy="33" r="3.2" />
              <circle cx="118" cy="93" r="3.2" />
              <circle cx="106" cy="6.5" r="3" />
            </g>
          </svg>
          <div className="hall-window">{t("hallWindows")}</div>
          <div className="hall-bar">{t("hallBar")}</div>
          <div className="hall-door">{t("hallDoor")}</div>

          {(tables || []).map((table, i) => (
            <HallTable key={table.id} table={table} index={i} guests={guests} selected={table.id === selectedId} onSelect={onSelect} />
          ))}
        </div>
      </div>
    </div>
  );
}
