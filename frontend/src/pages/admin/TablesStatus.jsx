import { useEffect, useState } from "react";
import { useLanguage } from "../../i18n/LanguageContext.jsx";
import { adminAuth as auth } from "../../auth/createAuth.js";
import { todayString } from "../../format.js";
import { STATUS_KEYS, timeRange } from "./adminApi.js";

// Ազատ և զբաղված սեղանները ընտրված ռեստորանում. վիճակը միշտ այսօրվա համար է՝ ամբողջ օրով։
// reloadKey-ը փոխելիս (հաստատում, մերժում, երկարացում) ցուցակը նորից է բեռնվում
export default function TablesStatus({ restaurantId, reloadKey }) {
  const { t, translateServer } = useLanguage();
  const [tables, setTables] = useState([]);
  // Սխալի տեքստը. երբ այն կա, ցույց է տրվում ամփոփման փոխարեն
  const [message, setMessage] = useState("");

  useEffect(() => {
    let cancelled = false;
    async function load() {
      if (!restaurantId) {
        setTables([]);
        setMessage("");
        return;
      }
      try {
        const response = await auth.fetch("/api/admin/tables?restaurantId=" + restaurantId +
          "&date=" + encodeURIComponent(todayString()));
        const result = await response.json();
        if (cancelled) return;
        if (!response.ok) {
          setTables([]);
          setMessage(translateServer(result.error));
          return;
        }
        setTables(result.tables);
        setMessage("");
      } catch (e) {
        if (!cancelled) setMessage(t("networkError"));
      }
    }
    load();
    return () => { cancelled = true; };
    // t-ն և translateServer-ը փոխվում են միայն լեզուն փոխելիս. դրա համար նորից բեռնել պետք չէ
  }, [restaurantId, reloadKey]);

  const busy = tables.filter((table) => !table.free).length;
  const summary = message || (tables.length ? t("adminTablesSummaryDay", { busy, total: tables.length }) : "");

  return (
    <>
      <div className="rest-tables-head">
        <h3>{t("adminTablesTitle")}</h3>
        <p className="booking-status" id="adminTablesSummary" role="status">{summary}</p>
      </div>
      <div className="admin-tables-grid" id="adminTablesGrid">
        {tables.map((table) => (
          <div key={table.id ?? table.number} className={"admin-table-card " + (table.free ? "free" : "busy")}>
            <div className="admin-table-head">
              <strong>{t("tableN", { n: table.number }) + " · " + t("seatsShort", { n: table.seats })}</strong>
              <span className="admin-table-state">{t(table.free ? "freeAllDay" : "legendBusy")}</span>
            </div>
            {/* Յուրաքանչյուր ամրագրում՝ երբ, ով, քանի հոգով և ինչ ստատուսով */}
            {table.bookings.map((booking, i) => (
              <span key={booking.id ?? i} className="booking-guest">
                {timeRange(booking.time, booking.duration) + " · 👤 " + booking.guestName + " · " +
                  t("guestsOption", { n: booking.guests }) + " · " + t(STATUS_KEYS[booking.status] || "statusPending")}
              </span>
            ))}
          </div>
        ))}
      </div>
    </>
  );
}
