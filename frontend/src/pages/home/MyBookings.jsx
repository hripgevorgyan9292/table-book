import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { useLanguage } from "../../i18n/LanguageContext.jsx";
import { OrderBlock, OrderLine, PaymentLine } from "../../components/Shared.jsx";
import { formatPrice } from "../../format.js";
import { STATE_TEXT, bookingState, timeRange } from "./helpers.js";

// Մեկ ամրագրման քարտը
function BookingCard({ booking, cancelling, onCancel, onOrder, onExtend }) {
  const { t, formatDate } = useLanguage();
  const state = bookingState(booking);
  const text = STATE_TEXT[state];
  // Ժամանումից հետո ամեն պատվեր երևում է առանձին՝ իր փուլերով, մինչ այդ՝ նախնական պատվերի տողը
  const arrived = booking.status === "confirmed" && booking.arrivedAt;
  const isPast = new Date(booking.date + "T" + booking.time) < new Date();
  const showPay = booking.payment && booking.payment.status === "awaiting" && booking.status !== "cancelled";

  return (
    <li className={"my-booking-card " + state}>
      <div className="my-booking-top">
        <strong>{booking.restaurantName || t("tableN", { n: booking.tableNumber })}</strong>
        <span className={"status-badge " + state}>{t(text.badge)}</span>
      </div>
      <p className="my-booking-details">
        {t("tableN", { n: booking.tableNumber }) + " · " + formatDate(booking.date) + ", " +
          timeRange(booking.time, booking.duration) + " · " + t("guestsOption", { n: booking.guests })}
      </p>
      {!arrived && <OrderLine order={booking.order} as="p" />}
      {arrived && booking.orders.length > 0 && (
        <div className="booking-orders">
          {booking.orders.map((o) => <OrderBlock key={o.id} order={o} />)}
        </div>
      )}
      <PaymentLine payment={booking.payment} />

      {/* Ռեստորանի պատասխանը. մերժման դեպքում՝ ադմինի գրած հաղորդագրությունը */}
      <div className="my-booking-message">
        <span className="my-booking-icon">{text.icon}</span>
        <div>
          <span>{t(text.message)}</span>
          {booking.rejectReason && <q>{booking.rejectReason}</q>}
        </div>
      </div>

      {showPay && (
        <Link className="search-btn pay-now-btn" to={"/pay?id=" + booking.payment.id}>
          {t("payNow", { amount: formatPrice(booking.payment.amount) })}
        </Link>
      )}

      {/* Չեղարկում. ամրագրմանը 1 ժամից պակաս մնալու դեպքում՝ միայն տեքստ */}
      {booking.canCancel ? (
        <button type="button" className="cancel-btn" disabled={cancelling} onClick={() => onCancel(booking)}>{t("cancelBtn")}</button>
      ) : (booking.status !== "cancelled" && !isPast && <span className="cancel-closed">{t("cancelTooLate")}</span>)}

      {/* Ռեստորանում գտնվելիս՝ «Պատվիրել» կոճակը, որը բացում է ճաշացանկը */}
      {booking.canOrder && (
        <button type="button" className="search-btn" onClick={() => onOrder(booking)}>{t("orderMoreBtn")}</button>
      )}

      {/* Երկարացում. դիմումն ուղարկված է, կամ «Երկարացնել ամրագրումը» կոճակը */}
      {booking.status === "confirmed" && booking.extendRequest ? (
        <span className="extend-sent">{t("extendSent", { what: t(booking.extendRequest === 60 ? "extend60" : "extend30") })}</span>
      ) : (booking.canExtend && (
        <button type="button" className="cancel-btn" onClick={() => onExtend(booking)}>{t("extendBtn")}</button>
      ))}
    </li>
  );
}

// «Իմ ամրագրումները». կոճակը բացում և փակում է քարտերի պատուհանը
export default function MyBookings({ visible, bookings, open, setOpen, cancellingId, onCancel, onOrder, onExtend }) {
  const { t } = useLanguage();
  const toggleRef = useRef(null);
  const bodyRef = useRef(null);

  // Փակել՝ պատուհանից դուրս սեղմելով կամ Esc-ով
  useEffect(() => {
    if (!open) return;
    const onClick = (event) => {
      if (!bodyRef.current.contains(event.target) && !toggleRef.current.contains(event.target)) setOpen(false);
    };
    const onKey = (event) => {
      if (event.key === "Escape") {
        setOpen(false);
        toggleRef.current.focus();
      }
    };
    document.addEventListener("click", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("click", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, setOpen]);

  // Կոճակի վրա միայն սպասող ամրագրումների քանակն է. հաստատվածներն ու մերժվածները երևում են պատուհանում
  const pending = bookings.filter((b) => bookingState(b) === "pending").length;

  return (
    <section className="my-panel" id="myBookings" hidden={!visible}>
      <div className="my-bar">
        <button className="my-toggle" id="myBookingsToggle" type="button" aria-expanded={open} aria-controls="myBookingsBody" ref={toggleRef} onClick={() => setOpen(!open)}>
          <span>{t("myBookingsTitle")}</span>
          <span className="my-summary" id="myBookingsSummary">
            {pending > 0 && (
              <span className="my-summary-chip pending" title={t(STATE_TEXT.pending.badge)}>
                {STATE_TEXT.pending.icon + " "}
                {/* Հեռախոսում անվանումը թաքցվում է, մնում են նշանն ու թիվը */}
                <span className="my-chip-label">{t(STATE_TEXT.pending.badge) + ":"}</span>
                {" " + pending}
              </span>
            )}
          </span>
          <span className="my-chevron" aria-hidden="true">▾</span>
        </button>
        <div className="my-body" id="myBookingsBody" hidden={!open} ref={bodyRef}>
          <p className="my-bookings-empty" id="myBookingsEmpty" hidden={bookings.length > 0}>{t("myBookingsEmpty")}</p>
          <ul className="my-bookings-grid" id="myBookingsList">
            {bookings.map((booking) => (
              <BookingCard
                key={booking.id}
                booking={booking}
                cancelling={cancellingId === booking.id}
                onCancel={onCancel}
                onOrder={onOrder}
                onExtend={onExtend}
              />
            ))}
          </ul>
          <p className="my-bookings-note">{t("cancelRule")}</p>
        </div>
      </div>
    </section>
  );
}
