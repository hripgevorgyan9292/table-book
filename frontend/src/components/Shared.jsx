// Փոքր կոմպոնենտներ, որոնք օգտագործում են և՛ գլխավոր, և՛ ադմին էջերը
import { useState } from "react";
import { useLanguage } from "../i18n/LanguageContext.jsx";
import { CITIES } from "../i18n/cities.js";
import { formatPrice, MENU_ICONS, ORDER_STAGES, orderText } from "../format.js";

// Ռեստորանի տեղակայման տողը՝ «📍 Քաղաք · հասցե»
export function RestaurantLocation({ restaurant }) {
  const { cityName } = useLanguage();
  return (
    <p className="restaurant-address">
      📍 <strong>{cityName(restaurant.city)}</strong>
      {restaurant.address ? " · " + restaurant.address : null}
    </p>
  );
}

// Ուտեստի փոքր նկարը. եթե նկար չկա (կամ չի բացվում)՝ բաժնի պատկերակը
export function DishThumb({ dish }) {
  const [failed, setFailed] = useState(false);
  const hasImage = dish.imageUrl && dish.imageUrl.startsWith("https://") && !failed;
  return (
    <div className="menu-thumb">
      {hasImage
        ? <img src={dish.imageUrl} alt={dish.name} loading="lazy" onError={() => setFailed(true)} />
        : MENU_ICONS[dish.category] || "🍽️"}
    </div>
  );
}

// Ամրագրման կանխավճարի վիճակը մեկ տողով
export function PaymentLine({ payment }) {
  const { t } = useLanguage();
  if (!payment) return null;
  const vars = { amount: formatPrice(payment.amount), card: payment.cardBrand, last4: payment.cardLast4 };
  return <span className={"payment-line " + payment.status}>{"💳 " + t("payStatus_" + payment.status, vars)}</span>;
}

// Ամրագրման հետ պատվիրված ուտեստները մեկ տողով՝ «🍽 Dolma × 2, Gata × 1 · 8 200 ֏»
export function OrderLine({ order, as: Tag = "span" }) {
  if (!order || !order.length) return null;
  return <Tag className="booking-order">{orderText(order)}</Tag>;
}

// Ամրագրման մեկ պատվերը՝ համարը, ուտեստները և 4 փուլերը, որոնցից ընթացիկը նշված է։
// onStage-ով (ադմին էջ) փուլերը կոճակներ են, որոնք փոխում են պատվերի փուլը (առաջ կամ հետ)
export function OrderBlock({ order, onStage = null, busy = false }) {
  const { t } = useLanguage();
  const current = ORDER_STAGES.indexOf(order.stage);
  return (
    <div className="order-block">
      <div className="order-block-head">
        <strong>{t("orderN", { n: order.number }) + " · " + t("orderSource_" + order.source)}</strong>
        {!order.stage && <span className="order-waiting">{t("orderWaiting")}</span>}
      </div>
      <p className="order-block-dishes">{orderText(order.items)}</p>
      <ol className="order-stages">
        {ORDER_STAGES.map((stage, i) => (
          <li
            key={stage}
            className={"order-stage" + (i < current ? " done" : "") + (i === current ? " current" : "")}
            aria-current={i === current ? "step" : undefined}
          >
            {onStage
              ? <button type="button" disabled={busy} onClick={() => onStage(order, stage)}>{t("orderStage_" + stage)}</button>
              : t("orderStage_" + stage)}
          </li>
        ))}
      </ol>
    </div>
  );
}

// Ուտեստները՝ բաժիններով (categories-ի հերթականությամբ). category-ով՝ միայն այդ բաժինը։
// renderExtra-ն թույլ է տալիս ավելացնել կոճակներ ամեն ուտեստի տողում
// (օրինակ՝ ադմինի «Փոխել» և «Ջնջել», կամ հյուրի «+»/«−»)
export function MenuList({ items, categories, category = "", renderExtra = null, itemClassName = null }) {
  const { t } = useLanguage();
  return categories.filter((key) => !category || key === category).map((key) => {
    const dishes = items.filter((item) => item.category === key);
    if (!dishes.length) return null;
    return (
      <section className="menu-group" key={key}>
        <h3>{t("menuCat_" + key)}</h3>
        <ul>
          {dishes.map((dish) => (
            <li className={"menu-item" + (itemClassName ? " " + (itemClassName(dish) || "") : "")} key={dish.id}>
              <DishThumb dish={dish} />
              <div className="menu-item-text">
                <strong>{dish.name}</strong>
                {dish.description && <span>{dish.description}</span>}
              </div>
              <span className="menu-price">{formatPrice(dish.price)}</span>
              {renderExtra && renderExtra(dish)}
            </li>
          ))}
        </ul>
      </section>
    );
  });
}

// Քաղաքների ցանկի տարբերակները. allLabel-ով առաջինը «Բոլոր քաղաքները» է (դատարկ արժեքով)։
// counts-ով քաղաքի կողքին գրվում է, քանի ռեստորան կա այնտեղ
export function CityOptions({ allLabel = false, counts = null }) {
  const { t, cityName } = useLanguage();
  return (
    <>
      {allLabel && <option value="">{t("allCities")}</option>}
      {CITIES.map((city) => {
        const n = counts ? counts[city.key] || 0 : null;
        return <option key={city.key} value={city.key}>{cityName(city.key) + (n ? " (" + n + ")" : "")}</option>;
      })}
    </>
  );
}
