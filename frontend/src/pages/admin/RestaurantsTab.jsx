import { useState } from "react";
import { useLanguage } from "../../i18n/LanguageContext.jsx";
import { CITIES } from "../../i18n/cities.js";
import TablesStatus from "./TablesStatus.jsx";

export const SHOWN_RESTAURANTS = 9;

// Որոնումը նայում է անվանմանը, խոհանոցին, հասցեին և քաղաքի անվանը բոլոր լեզուներով
function searchRestaurants(restaurants, query) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  return restaurants.filter((r) => {
    const city = CITIES.find((c) => c.key === r.city);
    const text = [r.name, r.cuisine, r.address, ...(city ? Object.values(city.names) : [])].join(" ").toLowerCase();
    return words.every((word) => text.includes(word));
  });
}

// Ռեստորանի նկարը կամ 🍽️, եթե նկար չկա
function RestaurantThumb({ restaurant, className }) {
  return (
    <span className={className}>
      {(restaurant.imageUrl || "").startsWith("https://") ? <img src={restaurant.imageUrl} alt="" loading="lazy" /> : "🍽️"}
    </span>
  );
}

// Ռեստորաններ և սեղաններ միասին. ձախում՝ ցուցակը, աջում՝ ընտրված ռեստորանը և նրա սեղանները
export default function RestaurantsTab({
  hidden, restaurants, city, selectedId, shownIds, tablesKey, onSelect, onMenu, onEdit, onDelete,
}) {
  const { t, cityName } = useLanguage();
  const [query, setQuery] = useState("");
  // Սկզբից ցուցակում բոլոր ռեստորաններն են. սյունակում երևում է այնքանը, որքան տեղավորվում է, մնացածը՝ թերթելով
  const [showAll, setShowAll] = useState(true);
  const [deleting, setDeleting] = useState(false);

  const trimmed = query.trim();
  const inCity = restaurants.filter((r) => !city || r.city === city);
  // Որոնելիս երևում են բոլոր գտնվածները, բացված ցուցակում՝ քաղաքի բոլոր ռեստորանները (այբբենական կարգով),
  // իսկ փակ ցուցակում՝ 9 պատահականները
  const list = trimmed
    ? searchRestaurants(restaurants, trimmed)
    : showAll
      ? [...inCity].sort((a, b) => a.name.localeCompare(b.name))
      : shownIds.map((id) => restaurants.find((r) => r.id === id)).filter(Boolean);
  // Կոճակին միայն սլաքն է, իսկ բացատրությունը՝ հուշման մեջ
  const toggleLabel = showAll ? t("restaurantListLess") : t("restaurantListAll", { n: inCity.length });
  const restaurant = restaurants.find((r) => String(r.id) === selectedId);

  async function handleDelete() {
    setDeleting(true);
    await onDelete(restaurant);
    setDeleting(false);
  }

  return (
    <section id="restaurantsTab" className="tab-panel" role="tabpanel" hidden={hidden}>
      <div className="rest-split">
        <div className="rest-list-wrap">
          {/* Որոնում և փոքր սլաքով կոճակ (9 պատահականի փոխարեն՝ բոլոր ռեստորանները) */}
          <div className="rest-list-head">
            <div className="restaurant-search">
              <input
                type="search" id="restaurantSearch" placeholder={t("restaurantSearchPlaceholder")}
                aria-label={t("restaurantSearchPlaceholder")} autoComplete="off"
                value={query} onChange={(e) => setQuery(e.target.value)}
              />
              <span className="restaurant-search-count" id="restaurantSearchCount">
                {trimmed ? t("restaurantSearchFound", { n: list.length }) : ""}
              </span>
            </div>
            <button
              className="rest-list-toggle" id="restaurantListToggle" type="button"
              hidden={Boolean(trimmed) || inCity.length <= SHOWN_RESTAURANTS}
              aria-expanded={showAll} title={toggleLabel} aria-label={toggleLabel}
              onClick={() => setShowAll((v) => !v)}
            >
              <span className="my-chevron" aria-hidden="true">▾</span>
            </button>
          </div>
          <div className="rest-list-scroll">
            <p className="restaurants-empty" id="restaurantsEmpty" hidden={list.length > 0}>
              {t(trimmed ? "restaurantSearchNone" : restaurants.length ? "noRestaurantsInCity" : "restaurantsEmpty")}
            </p>
            {/* Ռեստորանների կոմպակտ ցուցակը. ընտրվածը նույնն է, ինչ ձախ վահանակի «Ռեստորան»-ը */}
            <ul className="rest-list" id="restaurantGrid">
              {list.map((r) => (
                <li key={r.id}>
                  <button type="button" className={"rest-row" + (String(r.id) === selectedId ? " active" : "")} onClick={() => onSelect(r)}>
                    <RestaurantThumb restaurant={r} className="rest-row-thumb" />
                    <span className="rest-row-text">
                      <strong>{r.name}</strong>
                      <span>{[cityName(r.city), r.cuisine].filter(Boolean).join(" · ")}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Աջում՝ ընտրված ռեստորանը. նկար, տվյալներ, «Ճաշացանկ», «Փոխել», «Ջնջել» և սեղանները */}
        <article className="rest-detail" id="restaurantDetail" hidden={!restaurant}>
          {restaurant && (
            <>
              <div className="rest-detail-cover" id="rdCover">
                <RestaurantThumb restaurant={restaurant} className="rest-cover-img" />
              </div>
              <div className="rest-detail-body">
                <div className="rest-detail-head">
                  <div>
                    <h2 id="rdName">{restaurant.name}</h2>
                    <p className="rest-detail-meta" id="rdMeta">
                      {[restaurant.cuisine, cityName(restaurant.city), restaurant.address].filter(Boolean).join(" · ")}
                    </p>
                  </div>
                  <div className="rest-detail-actions" id="rdActions">
                    <button type="button" className="search-btn" onClick={() => onMenu(restaurant)}>{t("menuBtn")}</button>
                    <button type="button" className="outline-btn" onClick={() => onEdit(restaurant)}>{t("editBtn")}</button>
                    <button type="button" className="cancel-btn" disabled={deleting} onClick={handleDelete}>{t("deleteBtn")}</button>
                  </div>
                </div>
                <p className="rest-detail-desc" id="rdDesc">{restaurant.description}</p>
                <TablesStatus restaurantId={selectedId} reloadKey={tablesKey} />
              </div>
            </>
          )}
        </article>
        <p className="rest-detail-empty" id="restaurantDetailEmpty" hidden={Boolean(restaurant)}>{t("chooseRestaurant")}</p>
      </div>
    </section>
  );
}
