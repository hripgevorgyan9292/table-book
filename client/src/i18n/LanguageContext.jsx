import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { TRANSLATIONS } from "./translations.js";
import { CITIES } from "./cities.js";
import { SERVER_MESSAGES } from "./serverMessages.js";

export const LANGUAGES = ["en", "hy", "ru"];

// Պահված լեզուն, իսկ եթե չկա՝ անգլերեն (հիմնական լեզուն)
function detectLanguage() {
  let saved = null;
  try { saved = localStorage.getItem("lang"); } catch (e) {}
  return LANGUAGES.includes(saved) ? saved : "en";
}

// Վերադարձնում է տեքստը ընտրված լեզվով. {name}-ի պես տեղերը փոխարինվում են vars-ից
export function translate(lang, key, vars = {}) {
  const value = TRANSLATIONS[lang][key] ?? TRANSLATIONS.en[key] ?? key;
  if (typeof value === "function") return value(vars);
  return value.replace(/\{(\w+)\}/g, (match, name) => (name in vars ? vars[name] : match));
}

const LanguageContext = createContext(null);

// Լեզուն պահվում է այստեղ. այն փոխելիս բոլոր կոմպոնենտները, որոնք օգտագործում են t()-ն,
// ինքնաբերաբար նորից են նկարվում նոր լեզվով
export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(detectLanguage);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = useCallback((next) => {
    setLangState(next);
    try { localStorage.setItem("lang", next); } catch (e) {}
  }, []);

  const value = useMemo(() => {
    const t = (key, vars) => translate(lang, key, vars);

    // Սերվերը սխալները ուղարկում է հայերեն. այստեղ դրանք թարգմանվում են ընտրված լեզվով
    const translateServer = (message) => {
      if (!message) return t("networkError");
      if (SERVER_MESSAGES[message]) return t(SERVER_MESSAGES[message]);
      const maxSeats = /առավելագույնը (\d+) հոգի/.exec(message);
      if (maxSeats) return t("errMaxSeats", { n: maxSeats[1] });
      return message;
    };

    const cityName = (key) => {
      const city = CITIES.find((c) => c.key === key);
      return city ? city.names[lang] || city.names.en : key;
    };

    // «2026-11-28» → «28 նոյեմբերի»
    const formatDate = (date) => {
      const [, month, day] = date.split("-").map(Number);
      return t("formatDate", { day, month: month - 1 });
    };

    return { lang, setLang, t, translateServer, cityName, formatDate };
  }, [lang, setLang]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  return useContext(LanguageContext);
}

// Էջի վերնագիրը (բրաուզերի ներդիրում)՝ ընտրված լեզվով
export function usePageTitle(key) {
  const { t } = useLanguage();
  useEffect(() => {
    document.title = t(key);
  }, [t, key]);
}
