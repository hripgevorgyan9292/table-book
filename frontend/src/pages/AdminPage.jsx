// ---------- Ադմին պանել ----------
import { useCallback, useEffect, useRef, useState } from "react";
import { useLanguage, usePageTitle } from "../i18n/LanguageContext.jsx";
import { useToast } from "../components/Toast.jsx";
import { CityOptions } from "../components/Shared.jsx";
import { adminAuth as auth } from "../auth/createAuth.js";
import { useBodyClass } from "../hooks.js";
import AdminHeader from "./admin/AdminHeader.jsx";
import AdminLogin from "./admin/AdminLogin.jsx";
import BookingsTab from "./admin/BookingsTab.jsx";
import RestaurantsTab, { SHOWN_RESTAURANTS } from "./admin/RestaurantsTab.jsx";
import RejectModal from "./admin/RejectModal.jsx";
import AdminOrderModal from "./admin/AdminOrderModal.jsx";
import RestaurantModal from "./admin/RestaurantModal.jsx";
import MenuEditorModal from "./admin/MenuEditorModal.jsx";
import { fetchMenu, postJson } from "./admin/adminApi.js";

const BOOKINGS_REFRESH_MS = 30 * 1000;
// 9 պատահական ռեստորանը նորից ընտրվում է ամեն 10 րոպեն մեկ
const RESTAURANTS_REFRESH_MS = 10 * 60 * 1000;

// Ինչպես գլխավոր էջում՝ 9 պատահական ռեստորան ընտրված քաղաքից
function pickShownRestaurants(restaurants, city) {
  const list = restaurants.filter((r) => !city || r.city === city);
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list.slice(0, SHOWN_RESTAURANTS).map((r) => r.id);
}

export default function AdminPage() {
  useBodyClass("admin-page");
  usePageTitle("adminPageTitle");
  const { t, translateServer } = useLanguage();
  const showToast = useToast();

  // undefined՝ դեռ ստուգվում է, null՝ մուտք չի գործել, այլապես՝ օգտատերը
  const [user, setUser] = useState(undefined);
  const isAdmin = Boolean(user && user.isAdmin);

  const [bookings, setBookings] = useState([]);
  const [restaurants, setRestaurants] = useState([]);
  const [shownIds, setShownIds] = useState([]);
  // Ձախ վահանակի քաղաքը և ռեստորանը
  const [city, setCity] = useState("");
  const [restaurantId, setRestaurantId] = useState("");
  // Փոխելիս սեղանների ցուցակը նորից է բեռնվում
  const [tablesKey, setTablesKey] = useState(0);
  const [tab, setTab] = useState("bookingsTab");

  // Բաց պատուհանները. null՝ փակ
  const [rejecting, setRejecting] = useState(null);
  const [adminOrder, setAdminOrder] = useState(null);
  const [restaurantForm, setRestaurantForm] = useState(null); // { restaurant } (restaurant=null՝ նոր)
  const [menuEditor, setMenuEditor] = useState(null);

  // Ընթացիկ քաղաքը՝ ֆունկցիաների համար, որոնք կանչվում են ժամաչափով
  const cityRef = useRef(city);
  cityRef.current = city;

  // Ընտրված քաղաքի ռեստորանները՝ ձախ վահանակի «Ռեստորան» ցանկի համար։
  // Եթե նախկին ռեստորանն այս ցանկում չկա, ընտրվում է առաջինը
  const cityRestaurants = restaurants.filter((r) => !city || r.city === city);
  const selectedId = cityRestaurants.some((r) => String(r.id) === restaurantId)
    ? restaurantId
    : cityRestaurants.length ? String(cityRestaurants[0].id) : "";

  // Պահել իրականում ընտրվածը, որ քաղաքը հետ փոխելիս նախկին ռեստորանը չվերադառնա
  useEffect(() => {
    if (selectedId !== restaurantId) setRestaurantId(selectedId);
  }, [selectedId, restaurantId]);

  const reloadTables = useCallback(() => setTablesKey((k) => k + 1), []);

  const loadBookings = useCallback(async () => {
    try {
      const response = await auth.fetch("/api/admin/reservations");
      if (!response.ok) return;
      setBookings((await response.json()).reservations);
    } catch (e) {}
  }, []);

  // keep՝ պահել ցույց տրվողները (ավելացնելուց, փոխելուց, ջնջելուց հետո), addedId՝ նոր ռեստորանը դնել առաջինը
  const loadRestaurants = useCallback(async ({ keep = false, addedId = null } = {}) => {
    try {
      const response = await auth.fetch("/api/restaurants");
      if (!response.ok) return;
      const list = (await response.json()).restaurants;
      setRestaurants(list);
      if (keep) {
        if (addedId) setShownIds((prev) => [addedId, ...prev].slice(0, SHOWN_RESTAURANTS));
      } else {
        setShownIds(pickShownRestaurants(list, cityRef.current));
      }
      reloadTables();
    } catch (e) {}
  }, [reloadTables]);

  // Ադմինը մուտք գործելիս՝ ամրագրումները և ռեստորանները
  useEffect(() => {
    if (!isAdmin) return;
    loadBookings();
    loadRestaurants();
  }, [isAdmin, loadBookings, loadRestaurants]);

  // Ցանկը թարմանում է ինքն իրեն. երևում են նոր ամրագրումները, իսկ մերժվածները
  // անհետանում են 2 րոպե հետո, երբ սերվերը ջնջում է դրանք (ծանուցումները թարմացնում է զանգակը)
  useEffect(() => {
    if (!isAdmin) return;
    const id = setInterval(() => {
      if (!document.hidden) loadBookings();
    }, BOOKINGS_REFRESH_MS);
    return () => clearInterval(id);
  }, [isAdmin, loadBookings]);

  useEffect(() => {
    if (!isAdmin) return;
    const id = setInterval(() => loadRestaurants(), RESTAURANTS_REFRESH_MS);
    return () => clearInterval(id);
  }, [isAdmin, loadRestaurants]);

  // Էջը բացելիս ստուգել՝ արդյոք արդեն մուտք է գործած
  useEffect(() => {
    auth.fetch("/api/admin/me")
      .then((response) => response.json())
      .then((result) => setUser(result.user || null))
      .catch(() => setUser(null));
  }, []);

  async function logout() {
    try {
      await fetch("/api/admin/logout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refreshToken: auth.refreshToken() }),
      });
    } catch (e) {}
    auth.clear();
    setUser(null);
  }

  // 🔔 Նոր ծանուցում՝ հյուրը վճարեց կանխավճարը, հյուրը չեղարկեց ամրագրումը
  function handleNotification(text) {
    showToast(text);
    loadBookings();
  }

  // Քաղաքը փոխում է և՛ ռեստորանների ցանկը ձախում, և՛ 9 պատահականները
  function changeCity(next) {
    setCity(next);
    setShownIds(pickShownRestaurants(restaurants, next));
    reloadTables();
  }

  // Ռեստորան ընտրելիս բացվում է «Ռեստորաններ» ներդիրը՝ ընտրված ռեստորանով և նրա սեղաններով
  function changeRestaurant(id) {
    setRestaurantId(id);
    reloadTables();
    setTab("restaurantsTab");
  }

  // Ցուցակից ընտրելիս ձախ վահանակի քաղաքը և ռեստորանը փոխվում են
  function selectRestaurant(restaurant) {
    if (city && city !== restaurant.city) setCity(restaurant.city);
    setRestaurantId(String(restaurant.id));
    reloadTables();
  }

  // Ադմինի պատվերի պատուհանը բացվում է ճաշացանկը բեռնելուց հետո
  async function openAdminOrder(booking) {
    try {
      const { ok, result } = await fetchMenu(booking.restaurantId);
      if (!ok) return showToast(translateServer(result.error));
      setAdminOrder({ booking, items: result.items, categories: result.categories });
    } catch (e) {
      showToast(t("networkError"));
    }
  }

  async function openMenuEditor(restaurant) {
    try {
      const { ok, result } = await fetchMenu(restaurant.id);
      if (!ok) return showToast(translateServer(result.error));
      setMenuEditor({ restaurant, items: result.items, categories: result.categories });
    } catch (e) {
      showToast(t("networkError"));
    }
  }

  async function deleteRestaurant(restaurant) {
    if (!window.confirm(t("deleteConfirm", { name: restaurant.name }))) return;
    try {
      const { ok, result } = await postJson("/api/restaurants/delete", { id: restaurant.id });
      showToast(ok ? t("restaurantDeleted") : translateServer(result.error));
      // Ջնջված ռեստորանի ամրագրումները չեղարկվում են, թարմացնել ցուցակը
      loadBookings();
      await loadRestaurants({ keep: true });
    } catch (e) {
      showToast(t("networkError"));
    }
  }

  const restaurantCounts = {};
  restaurants.forEach((r) => { restaurantCounts[r.city] = (restaurantCounts[r.city] || 0) + 1; });
  const userName = user ? user.firstName + " " + user.lastName : "";

  return (
    <>
      <AdminHeader user={user} onNotification={handleNotification} onLogout={logout} />

      <main className="admin-main">
        {/* Մուտքի պատուհան */}
        <AdminLogin hidden={user !== null} onLogin={setUser} />

        {/* Մուտք է գործել ոչ ադմին */}
        <section className="admin-box" id="deniedView" hidden={!user || user.isAdmin}>
          <h1>{t("accessDenied")}</h1>
          <p className="section-lead">{t("accessDeniedText")}</p>
        </section>

        {/* Ադմինի պանել. ձախում՝ գործիքները, աջում՝ ներդիրներ (միաժամանակ մեկ հատված) */}
        {isAdmin && (
          <section id="panelView" className="app-layout">
            <aside className="sidebar" aria-label="Filters">
              {/* Քաղաք և ռեստորան՝ սեղանների և ռեստորանների ցուցակի համար */}
              <form className="side-form" id="adminTablesForm" noValidate onSubmit={(e) => e.preventDefault()}>
                <div className="field">
                  <label htmlFor="atCity">{t("labelCity")}</label>
                  <select id="atCity" name="city" value={city} onChange={(e) => changeCity(e.target.value)}>
                    <CityOptions allLabel counts={restaurantCounts} />
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="atRestaurant">{t("labelRestaurant")}</label>
                  <select id="atRestaurant" name="restaurant" value={selectedId} onChange={(e) => changeRestaurant(e.target.value)}>
                    {cityRestaurants.map((r) => <option key={r.id} value={String(r.id)}>{r.name}</option>)}
                  </select>
                </div>
              </form>

              <button className="search-btn" id="addRestaurantBtn" type="button" onClick={() => setRestaurantForm({ restaurant: null })}>
                {t("addRestaurant")}
              </button>
            </aside>

            <div className="content">
              <h1 id="adminWelcome">{t("adminWelcome", { name: userName })}</h1>

              <nav className="content-tabs" id="contentTabs" role="tablist">
                {[["bookingsTab", "adminBookingsTitle"], ["restaurantsTab", "restaurantsTitle"]].map(([name, label]) => (
                  <button
                    key={name} className={"content-tab" + (tab === name ? " active" : "")} type="button" role="tab"
                    aria-selected={tab === name} onClick={() => setTab(name)}
                  >
                    {t(label)}
                  </button>
                ))}
              </nav>

              <BookingsTab
                hidden={tab !== "bookingsTab"} bookings={bookings}
                reloadBookings={loadBookings} reloadTables={reloadTables}
                onReject={setRejecting} onAddOrder={openAdminOrder}
              />

              <RestaurantsTab
                hidden={tab !== "restaurantsTab"} restaurants={restaurants} city={city} selectedId={selectedId}
                shownIds={shownIds} tablesKey={tablesKey} onSelect={selectRestaurant}
                onMenu={openMenuEditor} onEdit={(restaurant) => setRestaurantForm({ restaurant })} onDelete={deleteRestaurant}
              />
            </div>
          </section>
        )}
      </main>

      {restaurantForm && (
        <RestaurantModal
          restaurant={restaurantForm.restaurant} defaultCity={city}
          onClose={() => setRestaurantForm(null)}
          onSaved={(addedId) => loadRestaurants({ keep: true, addedId })}
        />
      )}
      {menuEditor && <MenuEditorModal data={menuEditor} onClose={() => setMenuEditor(null)} />}
      {adminOrder && <AdminOrderModal data={adminOrder} onClose={() => setAdminOrder(null)} onDone={loadBookings} />}
      {rejecting && (
        <RejectModal
          booking={rejecting} onClose={() => setRejecting(null)}
          onDone={() => { loadBookings(); reloadTables(); }}
        />
      )}
    </>
  );
}
