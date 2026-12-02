import { useLanguage } from "../../i18n/LanguageContext.jsx";

// Պատուհան մուգ ֆոնի վրա. փակվում է «×»-ով կամ ֆոնի վրա (պատուհանից դուրս) սեղմելով
export default function Modal({ id, open, onClose, labelledBy, className = "", children }) {
  const { t } = useLanguage();
  return (
    <div className="modal-overlay" id={id} hidden={!open} onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <div className={"modal" + (className ? " " + className : "")} role="dialog" aria-modal="true" aria-labelledby={labelledBy}>
        <button className="modal-close" type="button" aria-label={t("closeAria")} onClick={onClose}>×</button>
        {children}
      </div>
    </div>
  );
}
