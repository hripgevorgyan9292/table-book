import { useCallback, useEffect, useRef, useState } from "react";
import { useLanguage } from "../i18n/LanguageContext.jsx";
import { formatPrice } from "../format.js";

// Ծանուցման տեքստը ընտրված լեզվով՝ նրա տեսակից և տվյալներից (ռեստորան, սեղան, օր, ժամ, գումար)
function useNotificationText() {
  const { t, formatDate } = useLanguage();
  return (notification) => {
    const p = notification.params || {};
    const vars = { ...p, amount: formatPrice(p.amount || 0) };
    if (p.date) vars.date = formatDate(p.date);
    if (p.stage) vars.stage = t("orderStage_" + p.stage);
    return t("notif_" + notification.type, vars);
  };
}

const REFRESH_MS = 30 * 1000;

// 🔔 Զանգակը վերևի ժապավենում. ցույց է տալիս չկարդացածների քանակը, բացելիս՝ ցուցակը,
// իսկ նոր ծանուցում գալիս կանչում է onNew-ը։ request-ը էջի auth.fetch-ն է (token-ով)։
// Ցուցակը թարմանում է ամեն 30 վայրկյան, երբ էջը երևում է։
// reloadKey-ը փոխելիս ցուցակն անմիջապես թարմանում է։
// Զանգակը պետք է նկարել միայն մուտք գործած օգտատիրոջ համար
export default function NotificationBell({ listUrl, readUrl, request, onNew, reloadKey = 0 }) {
  const { t, lang } = useLanguage();
  const notificationText = useNotificationText();
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  // Բացված ցուցակում նոր կարդացածները մնում են ընդգծված մինչև փակելը
  const [shownItems, setShownItems] = useState([]);
  const lastId = useRef(null);
  const wrap = useRef(null);
  // Վերջին onNew-ը և տեքստի ֆունկցիան՝ առանց load-ը ամեն անգամ նորից ստեղծելու
  const latest = useRef({});
  latest.current = { onNew, notificationText };

  const load = useCallback(async () => {
    try {
      const response = await request(listUrl);
      if (!response.ok) return;
      const list = (await response.json()).notifications;
      const newest = list[0];
      // Նոր ծանուցում է եկել էջը բաց լինելու ժամանակ
      if (lastId.current !== null && newest && newest.id > lastId.current && !newest.read && latest.current.onNew) {
        latest.current.onNew(latest.current.notificationText(newest));
      }
      lastId.current = newest ? newest.id : 0;
      setItems(list);
    } catch (e) {}
  }, [request, listUrl]);

  useEffect(() => {
    load();
    const id = setInterval(() => {
      if (!document.hidden) load();
    }, REFRESH_MS);
    return () => clearInterval(id);
  }, [load]);

  useEffect(() => {
    if (reloadKey) load();
  }, [reloadKey, load]);

  // Դրսում սեղմելիս ցուցակը փակվում է
  useEffect(() => {
    if (!open) return;
    const onClick = (event) => {
      if (wrap.current && !wrap.current.contains(event.target)) setOpen(false);
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [open]);

  // Բացելիս բոլորը նշվում են կարդացած
  async function toggle() {
    if (open) return setOpen(false);
    setShownItems(items);
    setOpen(true);
    if (!items.some((n) => !n.read)) return;
    try {
      await request(readUrl, { method: "POST" });
      setItems((list) => list.map((n) => ({ ...n, read: true })));
    } catch (e) {}
  }

  const unread = items.filter((n) => !n.read).length;
  const list = open ? shownItems : items;

  return (
    <div className="notif" id="notif" ref={wrap}>
      <button
        className="outline-btn notif-btn" id="notifBtn" type="button"
        aria-expanded={open} aria-controls="notifPanel"
        aria-label={t("notifTitle") + (unread ? " (" + unread + ")" : "")}
        onClick={toggle}
      >
        🔔<span className="notif-count" id="notifCount" hidden={unread === 0}>{unread > 9 ? "9+" : unread}</span>
      </button>
      <div className="notif-panel" id="notifPanel" hidden={!open}>
        <strong className="notif-title">{t("notifTitle")}</strong>
        <p className="notif-empty" id="notifEmpty" hidden={list.length > 0}>{t("notifEmpty")}</p>
        <ul className="notif-list" id="notifList">
          {list.map((n) => {
            const at = new Date(n.createdAt);
            return (
              <li key={n.id} className={"notif-item" + (n.read ? "" : " unread")}>
                <span>{notificationText(n)}</span>
                <time>{at.toLocaleDateString(lang) + " " + at.toTimeString().slice(0, 5)}</time>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
