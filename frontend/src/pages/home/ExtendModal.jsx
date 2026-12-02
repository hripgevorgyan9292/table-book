import { useState } from "react";
import { useLanguage } from "../../i18n/LanguageContext.jsx";
import { useToast } from "../../components/Toast.jsx";
import Modal from "./Modal.jsx";
import { postJson, timeRange } from "./helpers.js";

// Ամրագրման երկարացման դիմում՝ +30 րոպե կամ +1 ժամ
export default function ExtendModal({ open, onClose, booking, onSent }) {
  const { t, translateServer, formatDate } = useLanguage();
  const showToast = useToast();
  const [sending, setSending] = useState(false);

  async function send(minutes) {
    setSending(true);
    try {
      const { ok, result } = await postJson("/api/reservations/extend-request", { id: booking.id, minutes });
      showToast(ok ? t("extendRequestSent") : translateServer(result.error));
      if (ok) onClose();
      onSent();
    } catch (e) {
      showToast(t("networkError"));
    }
    setSending(false);
  }

  const info = booking
    ? (booking.restaurantName ? booking.restaurantName + " · " : "") +
      t("tableN", { n: booking.tableNumber }) + " · " + formatDate(booking.date) + ", " + timeRange(booking.time, booking.duration)
    : "";

  return (
    <Modal id="extendModal" open={open} onClose={onClose} labelledBy="extendTitle">
      <h2 id="extendTitle">{t("extendTitle")}</h2>
      <p className="extend-booking-info" id="extendBookingInfo">{info}</p>
      <div className="extend-options">
        <button className="search-btn" type="button" disabled={sending} onClick={() => send(30)}>{t("extend30")}</button>
        <button className="search-btn" type="button" disabled={sending} onClick={() => send(60)}>{t("extend60")}</button>
      </div>
      <p className="extend-note">{t("extendNote")}</p>
    </Modal>
  );
}
