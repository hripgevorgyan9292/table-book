import { useState } from "react";
import { useLanguage } from "../../i18n/LanguageContext.jsx";
import { useToast } from "../../components/Toast.jsx";
import { OrderBlock, OrderLine, PaymentLine } from "../../components/Shared.jsx";
import { postJson, STATUS_KEYS, timeRange } from "./adminApi.js";

// Ամրագրման տողը՝ հյուրը, պատվերը, վիճակը և «Հաստատել»/«Մերժել» կոճակները։
// reloadBookings և reloadTables՝ ցուցակները թարմացնելու համար, onReject և onAddOrder՝ պատուհանները բացելու համար
export default function BookingItem({ booking, reloadBookings, reloadTables, onReject, onAddOrder }) {
  const { t, translateServer, formatDate } = useLanguage();
  const showToast = useToast();
  // Սեղմված կոճակները անջատվում են մինչև պատասխանը
  const [busy, setBusy] = useState(false);
  // Այն պատվերի id-ն, որի փուլը հիմա փոխվում է
  const [stageBusy, setStageBusy] = useState(null);

  // Ընդհանուր ձև՝ հարցում, հաղորդագրություն, ցուցակների թարմացում
  async function send(url, okText, alsoTables) {
    setBusy(true);
    try {
      const { ok, result } = await postJson(url, { id: booking.id });
      showToast(ok ? okText : translateServer(result.error));
      if (alsoTables) reloadTables();
      await reloadBookings();
    } catch (e) {
      showToast(t("networkError"));
    } finally {
      setBusy(false);
    }
  }

  const confirmBooking = () => send("/api/admin/reservations/confirm", t("bookingConfirmed"), true);
  // Պատասխան երկարացման դիմումին. answer-ը «approve» է կամ «reject»
  const answerExtend = (answer) =>
    send("/api/admin/reservations/extend/" + answer, t(answer === "approve" ? "extendApproved" : "extendRejected"), true);
  const markArrived = () => send("/api/admin/reservations/arrived", t("arrivedMarked"), false);

  // Պատվերի փուլի փոփոխություն. հյուրը ստանում է ծանուցում
  async function setOrderStage(order, stage) {
    if (order.stage === stage) return;
    setStageBusy(order.id);
    try {
      const { ok, result } = await postJson("/api/admin/orders/stage", { id: order.id, stage });
      showToast(ok ? t("orderStageSaved", { stage: t("orderStage_" + stage) }) : translateServer(result.error));
      await reloadBookings();
    } catch (e) {
      showToast(t("networkError"));
    } finally {
      setStageBusy(null);
    }
  }

  // Հաստատել կարելի է միայն վճարված (սառեցված) կանխավճարով ամրագրումը
  const needsPayment = Boolean(booking.payment && booking.payment.status !== "held");
  const showExtend = booking.status === "confirmed" && booking.extendRequest;

  return (
    <li className={"booking-item" + (booking.status === "cancelled" ? " is-cancelled" : "")}>
      <div className="booking-main">
        <strong>{(booking.restaurantName ? booking.restaurantName + " · " : "") + t("tableN", { n: booking.tableNumber })}</strong>
        <span>
          {formatDate(booking.date) + ", " + timeRange(booking.time, booking.duration) + " · " + t("guestsOption", { n: booking.guests })}
        </span>
        <span className="booking-guest">{"👤 " + booking.guestName + " · " + booking.guestEmail}</span>
        {/* Ուտեստները, որոնք հյուրը պատվիրել է ամրագրման հետ (ժամանումից հետո դրանք երևում են պատվերների մեջ) */}
        {!booking.arrivedAt && <OrderLine order={booking.order} />}
        {booking.arrivedAt && <span className="arrived-line">{"✓ " + t("guestArrived")}</span>}
        {/* Կանխավճարի վիճակը՝ սպասում է վճարման, սառեցված է, գանձված է, վերադարձված է */}
        <PaymentLine payment={booking.payment} />
        {booking.rejectReason && (
          <span className="reject-reason">{t("rejectReasonShown", { reason: booking.rejectReason })}</span>
        )}
        {showExtend && (
          <span className="extend-request">
            {t("extendRequestShown", { what: t(booking.extendRequest === 60 ? "extend60" : "extend30") })}
          </span>
        )}
      </div>

      <span className={"status-badge " + booking.status}>
        {t(booking.rejectReason ? "statusRejected" : STATUS_KEYS[booking.status] || "statusPending")}
      </span>

      {booking.status === "pending" && (
        <>
          <button
            type="button" className="search-btn" disabled={busy || needsPayment}
            title={needsPayment ? t("confirmNeedsPayment") : undefined} onClick={confirmBooking}
          >
            {t("confirmBtn")}
          </button>
          <button type="button" className="cancel-btn" onClick={() => onReject(booking)}>{t("rejectBtn")}</button>
        </>
      )}

      {/* Հյուրի երկարացման դիմումը՝ «Թույլատրել» և «Մերժել» կոճակներով */}
      {showExtend && (
        <>
          <button type="button" className="search-btn" disabled={busy} onClick={() => answerExtend("approve")}>{t("extendApproveBtn")}</button>
          <button type="button" className="cancel-btn" disabled={busy} onClick={() => answerExtend("reject")}>{t("rejectBtn")}</button>
        </>
      )}

      {/* Ամրագրման օրը ադմինը նշում է, որ հյուրը եկել է */}
      {booking.canMarkArrived && (
        <button type="button" className="search-btn" disabled={busy} onClick={markArrived}>{t("markArrivedBtn")}</button>
      )}

      {/* Ժամանումից հետո՝ պատվերները իրենց փուլերով և «Ավելացնել պատվեր» կոճակը */}
      {booking.arrivedAt && booking.status === "confirmed" && (
        <div className="booking-orders">
          {booking.orders.map((order) => (
            <OrderBlock key={order.id} order={order} onStage={setOrderStage} busy={stageBusy === order.id} />
          ))}
          {!booking.orders.length && <p className="orders-empty">{t("noOrdersYet")}</p>}
          <button type="button" className="outline-btn" onClick={() => onAddOrder(booking)}>{"+ " + t("addOrderBtn")}</button>
        </div>
      )}
    </li>
  );
}
