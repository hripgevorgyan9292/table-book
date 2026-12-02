import { useEffect, useRef, useState } from "react";
import { useLanguage } from "../../i18n/LanguageContext.jsx";
import { useToast } from "../../components/Toast.jsx";
import { MenuList } from "../../components/Shared.jsx";
import { formatPrice } from "../../format.js";
import Modal from "./Modal.jsx";
import { postJson } from "./adminApi.js";

const MAX_QTY = 20;

// Պատվերի ավելացում՝ ռեստորանի ճաշացանկից (հյուրը պատվիրել է մատուցողին).
// data = { booking, items, categories }, onDone-ը կանչվում է հաջող ուղարկելուց հետո
export default function AdminOrderModal({ data, onClose, onDone }) {
  const { t, translateServer } = useLanguage();
  const showToast = useToast();
  const { booking, items, categories } = data;
  // cart: { dishId: { id, name, price, qty } }
  const [cart, setCart] = useState({});
  const [sending, setSending] = useState(false);
  const modalRef = useRef(null);
  const closeRef = useRef(null);

  // Բացելիս՝ վերևից և կուրսորը × կոճակի վրա
  useEffect(() => {
    modalRef.current.scrollTop = 0;
    closeRef.current.focus();
  }, []);

  function setQty(dish, qty) {
    setCart((prev) => {
      const next = { ...prev };
      if (qty <= 0) delete next[dish.id];
      else next[dish.id] = { id: dish.id, name: dish.name, price: dish.price, qty: Math.min(qty, MAX_QTY) };
      return next;
    });
  }

  // «+ Ավելացնել» կամ «− քանակ +» կոճակները ուտեստի տողում
  function renderQty(dish) {
    const qty = cart[dish.id]?.qty || 0;
    const button = (label, aria, delta, extraClass = "") => (
      <button
        type="button" className={"dish-qty-btn" + extraClass} aria-label={t(aria, { name: dish.name })}
        disabled={qty + delta > MAX_QTY} onClick={() => setQty(dish, qty + delta)}
      >
        {label}
      </button>
    );
    return (
      <div className={"dish-qty" + (qty ? " has-qty" : "")}>
        {qty ? (
          <>
            {button("−", "dishLess", -1)}
            <span className="dish-qty-count">{qty}</span>
            {button("+", "dishMore", 1)}
          </>
        ) : (
          button("+ " + t("dishAdd"), "dishMore", 1, " dish-add-btn")
        )}
      </div>
    );
  }

  const lines = Object.values(cart);
  const count = lines.reduce((sum, line) => sum + line.qty, 0);
  const total = lines.reduce((sum, line) => sum + line.price * line.qty, 0);

  async function submit() {
    const order = lines.map((line) => ({ id: line.id, qty: line.qty }));
    setSending(true);
    try {
      const { ok, result } = await postJson("/api/admin/reservations/order", { id: booking.id, order });
      if (ok) {
        onClose();
        showToast(t("orderAdded"));
        onDone();
        return;
      }
      showToast(translateServer(result.error));
    } catch (e) {
      showToast(t("networkError"));
    }
    setSending(false);
  }

  return (
    <Modal id="adminOrderModal" className="modal menu-modal" labelledBy="adminOrderTitle" onClose={onClose} modalRef={modalRef} closeRef={closeRef}>
      <h2 id="adminOrderTitle">{t("addOrderBtn")}</h2>
      <p className="menu-meta" id="adminOrderInfo">
        {(booking.restaurantName ? booking.restaurantName + " · " : "") + t("tableN", { n: booking.tableNumber }) + " · 👤 " + booking.guestName}
      </p>
      <p className="menu-empty" id="adminOrderEmpty" hidden={items.length > 0}>{t("menuEmpty")}</p>
      <div className="menu-list" id="adminOrderList">
        <MenuList items={items} categories={categories} renderExtra={renderQty} itemClassName={(dish) => (cart[dish.id] ? "chosen" : "")} />
      </div>
      <div className="menu-order-bar admin-order-bar">
        <p className="menu-order-total" id="adminOrderSummary">
          {count ? t("orderSummary", { n: count, total: formatPrice(total) }) : t("orderPickDishes")}
        </p>
        <button className="search-btn" id="adminOrderSubmit" type="button" disabled={count === 0 || sending} onClick={submit}>
          {t("orderSend")}
        </button>
      </div>
    </Modal>
  );
}
