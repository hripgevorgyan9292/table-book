import { useLanguage } from "../../i18n/LanguageContext.jsx";
import { RestaurantLocation } from "../../components/Shared.jsx";

// Ռեստորանի քարտը՝ նկար, խոհանոց, անուն, հասցե, նկարագրություն և երկու կոճակ
function RestaurantCard({ restaurant, onBook, onMenu }) {
  const { t } = useLanguage();
  return (
    <div className="card photo-card">
      {restaurant.imageUrl.startsWith("https://")
        ? <img src={restaurant.imageUrl} alt={restaurant.name} loading="lazy" />
        : <div className="restaurant-noimg">🍽️</div>}
      {restaurant.cuisine && <span className="cuisine-badge">{restaurant.cuisine}</span>}
      <h3>{restaurant.name}</h3>
      <RestaurantLocation restaurant={restaurant} />
      {restaurant.description && <p>{restaurant.description}</p>}
      <div className="admin-actions">
        <button type="button" className="search-btn" onClick={() => onBook(restaurant)}>{t("bookTableBtn")}</button>
        <button type="button" className="outline-btn" onClick={() => onMenu(restaurant)}>{t("menuBtn")}</button>
      </div>
    </div>
  );
}

// «Ռեստորաններ» ներդիրը. ընտրված քաղաքի 9 պատահական ռեստորանները
export default function RestaurantGrid({ hidden, restaurants, totalCount, onBook, onMenu }) {
  const { t } = useLanguage();
  return (
    <section id="restaurants" className="tab-panel" role="tabpanel" hidden={hidden}>
      <h2>{t("restaurantsTitle")}</h2>
      <p className="section-lead">{t("restaurantsLead")}</p>
      <p className="restaurants-empty" id="restaurantsEmpty" hidden={restaurants.length > 0}>
        {t(totalCount ? "noRestaurantsInCity" : "restaurantsEmpty")}
      </p>
      <div className="grid" id="restaurantGrid">
        {restaurants.map((restaurant) => (
          <RestaurantCard key={restaurant.id} restaurant={restaurant} onBook={onBook} onMenu={onMenu} />
        ))}
      </div>
    </section>
  );
}
