import { useLanguage } from "../../i18n/LanguageContext.jsx";
import { formatPrice } from "../../format.js";
import { cartTotal, tablePlace, timeRange } from "./helpers.js";

// Աջ վահանակը. ընտրված սեղանի տվյալները, պատվերը և «Ամրագրել» կոճակը
export default function TablePanel({ search, table, tableIndex, orderLines, booking, onEditOrder, onBook }) {
  const { t, formatDate } = useLanguage();
  const place = table ? tablePlace(table, tableIndex) : null;

  return (
    <aside className="table-panel" aria-live="polite">
      <div id="panelEmpty" hidden={!!table}>
        <h3>{t("panelChoose")}</h3>
        <p>{t("panelChooseText")}</p>
      </div>
      <div id="panelDetails" hidden={!table}>
        {table && (
          <>
            <p className="panel-zone" id="panelZone">{search.restaurantName + " · " + t(place.zone)}</p>
            <h3 id="panelTitle">{t("tableN", { n: table.number })}</h3>
            <p className="panel-desc" id="panelDesc">{place.desc ? t(place.desc) : ""}</p>
            <dl className="panel-facts">
              <div><dt>{t("factSeats")}</dt><dd id="panelSeats">{table.seats}</dd></div>
              <div><dt>{t("factDate")}</dt><dd id="panelDate">{formatDate(search.date)}</dd></div>
              <div><dt>{t("factTime")}</dt><dd id="panelTime">{timeRange(search.time)}</dd></div>
              <div><dt>{t("factGuests")}</dt><dd id="panelGuests">{search.guests}</dd></div>
            </dl>
          </>
        )}
        {/* Ճաշացանկից ընտրված ուտեստները, որոնք կուղարկվեն ամրագրման հետ */}
        <div className="panel-order" id="panelOrder">
          <div className="panel-order-head">
            <span>{t("orderTitle")}</span>
            <button className="link-btn" id="panelOrderEdit" type="button" onClick={onEditOrder}>{t(orderLines.length ? "orderChange" : "orderAdd")}</button>
          </div>
          <ul className="panel-order-list" id="panelOrderList">
            {orderLines.map((line) => (
              <li key={line.id}>
                <span>{line.name + " × " + line.qty}</span>
                <span>{formatPrice(line.price * line.qty)}</span>
              </li>
            ))}
          </ul>
          <p className="panel-order-total" id="panelOrderTotal" hidden={orderLines.length === 0}>
            {t("orderTotal", { total: formatPrice(cartTotal(orderLines)) })}
          </p>
        </div>
        <p className="panel-deposit">{t("panelDeposit")}</p>
        <button className="search-btn" id="bookBtn" type="button" disabled={booking} onClick={onBook}>{t("bookAndPay")}</button>
      </div>
    </aside>
  );
}
