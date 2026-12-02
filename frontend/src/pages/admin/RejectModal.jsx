import { useEffect, useRef, useState } from "react";
import { useLanguage } from "../../i18n/LanguageContext.jsx";
import { useToast } from "../../components/Toast.jsx";
import Modal from "./Modal.jsx";
import { postJson, timeRange } from "./adminApi.js";

// Պատրաստի պատասխաններ. ընտրվածը լցվում է դաշտում, որտեղ ադմինը կարող է այն փոխել
const REJECT_TEMPLATES = ["rejectTplBusy", "rejectTplClosed", "rejectTplGuests", "rejectTplTime"];

// Ամրագրման մերժում՝ հյուրին ուղարկվող հաղորդագրությամբ. onDone-ը կանչվում է հաջող մերժումից հետո
export default function RejectModal({ booking, onClose, onDone }) {
  const { t, translateServer, formatDate } = useLanguage();
  const showToast = useToast();
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [selected, setSelected] = useState(null);
  const [sending, setSending] = useState(false);
  const reasonRef = useRef(null);

  // Բացելիս կուրսորը դաշտում է
  useEffect(() => {
    reasonRef.current.focus();
  }, []);

  function pickTemplate(key) {
    setReason(t(key));
    setError("");
    setSelected(key);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const text = reason.trim();
    if (!text) return setError(t("errRejectReason"));

    setSending(true);
    try {
      const { ok, result } = await postJson("/api/admin/reservations/reject", { id: booking.id, reason: text });
      if (ok) {
        onClose();
        showToast(t("bookingRejected"));
        onDone();
      } else {
        setError(translateServer(result.error));
      }
    } catch (e) {
      showToast(t("networkError"));
    } finally {
      setSending(false);
    }
  }

  return (
    <Modal id="rejectModal" labelledBy="rejectFormTitle" onClose={onClose}>
      <h2 id="rejectFormTitle">{t("rejectTitle")}</h2>
      <p className="reject-booking" id="rejectBookingInfo">
        {"👤 " + booking.guestName + " · " + (booking.restaurantName ? booking.restaurantName + " · " : "") +
          t("tableN", { n: booking.tableNumber }) + " · " + formatDate(booking.date) + ", " + timeRange(booking.time, booking.duration)}
      </p>
      <form id="rejectForm" noValidate onSubmit={handleSubmit}>
        <p className="reject-label">{t("rejectTemplatesLabel")}</p>
        <div className="reject-templates" id="rejectTemplates">
          {REJECT_TEMPLATES.map((key) => (
            <button key={key} type="button" className={"reject-template" + (selected === key ? " selected" : "")} onClick={() => pickTemplate(key)}>
              {t(key + "Title")}
            </button>
          ))}
        </div>
        <div className={"field" + (error ? " invalid" : "")}>
          <label htmlFor="rejectReason">{t("rejectReasonLabel")}</label>
          <textarea
            id="rejectReason" name="reason" rows={4} maxLength={300} ref={reasonRef} value={reason}
            onChange={(e) => { setReason(e.target.value); setError(""); }}
          />
          <small className="error-msg" id="rejectReasonError">{error}</small>
        </div>
        <button className="submit-btn" type="submit" disabled={sending}>{t("rejectSubmit")}</button>
      </form>
    </Modal>
  );
}
