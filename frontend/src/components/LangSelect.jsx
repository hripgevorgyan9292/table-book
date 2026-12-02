import { useLanguage } from "../i18n/LanguageContext.jsx";

// Լեզվի ընտրություն վերևի ժապավենում
export default function LangSelect() {
  const { lang, setLang, t } = useLanguage();
  return (
    <select className="lang-select" id="langSelect" aria-label={t("langAria")} value={lang} onChange={(e) => setLang(e.target.value)}>
      <option value="en">ENG</option>
      <option value="hy">ՀԱՅ</option>
      <option value="ru">РУС</option>
    </select>
  );
}
