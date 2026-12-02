import { useEffect, useRef } from "react";
import { useLanguage } from "../../i18n/LanguageContext.jsx";

// Պատուհան (modal). փակվում է ×-ով, Esc-ով կամ դրսում սեղմելով։
// modalRef-ով ծնողը կարող է հասնել .modal տարրին (օրինակ՝ scrollTop = 0)
export default function Modal({ id, className = "modal", labelledBy, onClose, modalRef, closeRef, children }) {
  const { t } = useLanguage();
  // Վերջին onClose-ը՝ առանց Esc-ի լսիչը ամեն անգամ նորից կցելու
  const latestClose = useRef(onClose);
  latestClose.current = onClose;

  useEffect(() => {
    const onKey = (event) => {
      if (event.key === "Escape") latestClose.current();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="modal-overlay" id={id} onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <div className={className} role="dialog" aria-modal="true" aria-labelledby={labelledBy} ref={modalRef}>
        <button className="modal-close" type="button" aria-label={t("closeAria")} onClick={onClose} ref={closeRef}>×</button>
        {children}
      </div>
    </div>
  );
}
