import { useLanguage } from "../../i18n/LanguageContext.jsx";
import { MenuList } from "../../components/Shared.jsx";
import { formatPrice } from "../../format.js";
import Modal from "./Modal.jsx";
import { MAX_DISH_QTY, cartLines, cartTotal } from "./helpers.js";

// «−  2  +» կոճակները ճաշացանկի ամեն ուտեստի կողքին
function DishQty({ dish, qty, onQty }) {
  const { t } = useLanguage();
  const button = (label, aria, delta, className = "dish-qty-btn") => (
    <button
      type="button"
      className={className}
      aria-label={t(aria, { name: dish.name })}
      disabled={qty + delta > MAX_DISH_QTY}
      onClick={() => onQty(dish, qty + delta)}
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
      ) : button("+ " + t("dishAdd"), "dishMore", 1, "dish-qty-btn dish-add-btn")}
    </div>
  );
}

// Ռեստորանի ճաշացանկը՝ բաժիններով և գներով, ընտրված ուտեստներով։
// menu.orderFor-ով (հյուրը ռեստորանում է) ներքևի կոճակը ուղարկում է նոր պատվեր
export default function MenuModal({ open, onClose, menu, carts, onCategory, onQty, onClear, onMainButton, sending }) {
  const { t, cityName } = useLanguage();
  const restaurant = menu ? menu.restaurant : null;
  const items = menu ? menu.items : [];
  const categories = menu ? menu.categories : [];
  const cart = menu ? carts[menu.cartKey] || {} : {};
  const lines = menu ? cartLines(carts, menu.cartKey) : [];
  const count = lines.reduce((sum, line) => sum + line.qty, 0);

  // Բաժինների կոճակներ՝ «Բոլորը» և միայն այն բաժինները, որտեղ ուտեստ կա
  const tabs = ["", ...categories.filter((key) => items.some((item) => item.category === key))];

  let mainText = t(count ? "bookWithOrder" : "bookTableBtn");
  let mainDisabled = false;
  if (menu && menu.orderFor) {
    // Ռեստորանում՝ «Ուղարկել պատվերը», որը աշխատում է միայն ընտրված ուտեստներով
    mainText = t("orderSend");
    mainDisabled = count === 0 || sending;
  }

  return (
    <Modal id="menuModal" open={open} onClose={onClose} labelledBy="menuTitle" className="menu-modal">
      <h2 id="menuTitle">{restaurant ? restaurant.name : ""}</h2>
      <p className="menu-meta" id="menuMeta">{restaurant ? [restaurant.cuisine, cityName(restaurant.city)].filter(Boolean).join(" · ") : ""}</p>
      <div className="menu-tabs" id="menuTabs" hidden={items.length === 0}>
        {menu && tabs.map((key) => (
          <button key={key || "all"} type="button" className={"menu-tab" + (key === menu.category ? " active" : "")} onClick={() => onCategory(key)}>
            {key ? t("menuCat_" + key) : t("menuAll")}
          </button>
        ))}
      </div>
      <p className="menu-empty" id="menuEmpty" hidden={!menu || items.length > 0}>{t("menuEmpty")}</p>
      <div className="menu-list" id="menuList">
        {menu && (
          <MenuList
            items={items}
            categories={categories}
            category={menu.category}
            itemClassName={(dish) => (cart[dish.id] ? "chosen" : "")}
            renderExtra={(dish) => <DishQty dish={dish} qty={cart[dish.id]?.qty || 0} onQty={(d, qty) => onQty(menu.cartKey, d, qty)} />}
          />
        )}
      </div>

      {/* Ներքևում՝ ինչ է ընտրված, ամեն տողի գինը, ընդհանուր գինը և «×»՝ տողը հանելու համար */}
      <div className="menu-order-bar" id="menuOrderBar" hidden={count === 0}>
        <div className="menu-order-head">
          <strong>{t("orderTitle")}</strong>
          <button className="link-btn" id="menuOrderClear" type="button" onClick={onClear}>{t("orderClear")}</button>
        </div>
        <ul className="menu-order-list" id="menuOrderList">
          {lines.map((line) => (
            <li key={line.id}>
              <span className="menu-order-name">{line.name + " × " + line.qty}</span>
              <span className="menu-order-unit">{formatPrice(line.price)}</span>
              <span className="menu-order-sum">{formatPrice(line.price * line.qty)}</span>
              <button type="button" className="menu-order-remove" aria-label={t("orderRemove", { name: line.name })} onClick={() => onQty(menu.cartKey, line, 0)}>×</button>
            </li>
          ))}
        </ul>
        <p className="menu-order-total" id="menuOrderSummary">{t("orderSummary", { n: count, total: formatPrice(cartTotal(lines)) })}</p>
      </div>
      <button className="search-btn menu-book-btn" id="menuBookBtn" type="button" disabled={mainDisabled} onClick={onMainButton}>{mainText}</button>
    </Modal>
  );
}
