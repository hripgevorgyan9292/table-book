import { useLanguage } from "../../i18n/LanguageContext.jsx";

// Էջի ներքևի տողը
export default function Footer() {
  const { t } = useLanguage();
  return (
    <footer>
      <div className="container">
        <span>{t("footerText")}</span>
      </div>
    </footer>
  );
}
