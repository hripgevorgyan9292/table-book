// ---------- Գլխավոր էջ՝ հյուրերի համար ----------
// Այստեղ պահվում է էջի ամբողջ վիճակը (մուտք, ռեստորաններ, ամրագրման ձև, սեղաններ, զամբյուղ,
// «Իմ ամրագրումները», բաց պատուհանը), իսկ մասերը նկարում են home/ թղթապանակի կոմպոնենտները
import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useLanguage, usePageTitle } from "../i18n/LanguageContext.jsx";
import { useToast } from "../components/Toast.jsx";
import { userAuth as auth } from "../auth/createAuth.js";
import { formatPrice } from "../format.js";
import Header from "./home/Header.jsx";
import { LoginModal, SignupModal } from "./home/AuthModals.jsx";
import MyBookings from "./home/MyBookings.jsx";
import SearchForm from "./home/SearchForm.jsx";
import Guide from "./home/Guide.jsx";
import RestaurantGrid from "./home/RestaurantGrid.jsx";
import Hall, { tableState } from "./home/Hall.jsx";
import TablePanel from "./home/TablePanel.jsx";
import MenuModal from "./home/MenuModal.jsx";
import ExtendModal from "./home/ExtendModal.jsx";
import Footer from "./home/Footer.jsx";
import WeatherBadge from "../components/WeatherBadge.jsx";
import {
  MAX_DISH_QTY, RESTAURANTS_REFRESH_MS, bookingState, cartLines, fixTime, inCity,
  initialDateTime, pickShownRestaurants, postJson, timeRange,
} from "./home/helpers.js";

const BOOKINGS_REFRESH_MS = 30 * 1000;

export default function HomePage() {
  usePageTitle("pageTitle");
  const { t, translateServer, formatDate } = useLanguage();
  const showToast = useToast();
  const navigate = useNavigate();
  const [params] = useSearchParams();

  // ---------- Բաց պատուհանը (գրանցում, մուտք, ճաշացանկ, երկարացում) ----------

  const [modal, setModal] = useState(null);
  const modalRef = useRef(null);
  const lastFocused = useRef(null);
  const restoreFocus = useRef(false);

  const openModal = useCallback((id) => {
    if (!modalRef.current) lastFocused.current = document.activeElement;
    modalRef.current = id;
    setModal(id);
  }, []);

  const closeModal = useCallback(() => {
    if (!modalRef.current) return;
    modalRef.current = null;
    restoreFocus.current = true;
    setModal(null);
  }, []);

  // Բացելիս ֆոկուսը գնում է առաջին դաշտին. ճաշացանկում դաշտեր չկան, այնտեղ՝ առաջին կոճակին։
  // Փակելիս ֆոկուսը վերադառնում է այն կոճակին, որով պատուհանը բացվել էր
  useEffect(() => {
    if (modal) {
      const box = document.getElementById(modal);
      const first = box.querySelector("input") || box.querySelector("button");
      if (first) first.focus();
    } else if (restoreFocus.current) {
      restoreFocus.current = false;
      const el = lastFocused.current;
      if (el && !el.hidden && el.isConnected) el.focus();
    }
  }, [modal]);

  useEffect(() => {
    const onKey = (event) => {
      if (event.key === "Escape") closeModal();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [closeModal]);

  // ---------- Մուտք և ելք ----------

  const [user, setUser] = useState(null);
  const loginBtnRef = useRef(null);
  const focusLogin = useRef(false);

  // Էջը բացելիս սերվերից ստուգել՝ արդյոք օգտատերը մուտք է գործած
  useEffect(() => {
    let active = true;
    auth.fetch("/api/me")
      .then((response) => response.json())
      .then((result) => { if (active && result.user) setUser(result.user); })
      .catch(() => {});
    // Ջնջել բրաուզերում մնացած հին տվյալները, հիմա դրանք պահվում են սերվերում
    try {
      localStorage.removeItem("registeredEmails");
      localStorage.removeItem("currentUser");
    } catch (e) {}
    return () => { active = false; };
  }, []);

  // Վճարման էջից վերադառնալիս (?paid=1)՝ հաղորդագրություն, որ գումարը սառեցված է
  useEffect(() => {
    if (params.get("paid") !== "1") return;
    const timer = setTimeout(() => showToast(t("paidToast")), 300);
    navigate("/", { replace: true });
    return () => clearTimeout(timer);
    // Միայն էջը բացելիս
  }, []);

  // Գրանցումից կամ մուտքից հետո
  function loggedIn(result, message) {
    auth.save(result);
    closeModal();
    setUser(result.user);
    showToast(message);
  }

  async function logout() {
    try {
      await postJson("/api/logout", { refreshToken: auth.refreshToken() });
      auth.clear();
      // «Մուտք» և «Գրանցվել» կոճակները նորից երևում են, ֆոկուսը՝ «Մուտք»-ի վրա
      focusLogin.current = true;
      bookingsRef.current = [];
      setBookings([]);
      setUser(null);
      showToast(t("loggedOut"));
    } catch (e) {
      showToast(t("networkError"));
    }
  }

  useEffect(() => {
    if (!user && focusLogin.current) {
      focusLogin.current = false;
      loginBtnRef.current.focus();
    }
  }, [user]);

  function askToLogin() {
    showToast(t("askLogin"));
    openModal("loginModal");
  }

  // ---------- Ձախ վահանակի բաժինները և աջ կողմի ներդիրները ----------

  const [bookingOpen, setBookingOpen] = useState(true);
  const [guideOpen, setGuideOpen] = useState(false);
  // Աջ կողմում միաժամանակ երևում է միայն մեկ հատված՝ «restaurants» կամ «booking»
  const [tab, setTab] = useState("restaurants");
  // Էջը նկարվելուց հետո՝ թերթել դեպի այս տարրը
  const [scrollTarget, setScrollTarget] = useState(null);

  useEffect(() => {
    if (scrollTarget) document.getElementById(scrollTarget.id).scrollIntoView(scrollTarget.options);
  }, [scrollTarget]);

  // Վերևի մենյուի «Ուղեցույց» հղումը բացում է ձախ վահանակի ուղեցույցը
  function openGuide() {
    setGuideOpen(true);
    setScrollTarget({ id: "how", options: { behavior: "smooth", block: "nearest" } });
  }

  // ---------- Ռեստորաններ (ցուցակը պահվում է բազայում, փոխվում է միայն ադմին պանելից) ----------

  const [restaurants, setRestaurants] = useState([]);
  const [restaurantsLoaded, setRestaurantsLoaded] = useState(false);
  // Քարտերում երևացող 9 պատահական ռեստորանները. նորից են ընտրվում բեռնելիս, քաղաքը փոխելիս և ամեն 10 րոպեն մեկ
  const [shownIds, setShownIds] = useState([]);
  const initial = useState(initialDateTime)[0];
  const [form, setForm] = useState({ city: "", restaurantId: "", date: initial.date, time: initial.time, guests: "2" });
  const cityRef = useRef("");

  useEffect(() => {
    cityRef.current = form.city;
  }, [form.city]);

  const loadRestaurants = useCallback(async () => {
    try {
      const response = await auth.fetch("/api/restaurants");
      if (!response.ok) return;
      const list = (await response.json()).restaurants;
      setRestaurants(list);
      setShownIds(pickShownRestaurants(list, cityRef.current));
      setRestaurantsLoaded(true);
    } catch (e) {}
  }, []);

  useEffect(() => {
    loadRestaurants();
    const id = setInterval(loadRestaurants, RESTAURANTS_REFRESH_MS);
    return () => clearInterval(id);
  }, [loadRestaurants]);

  // Քաղաքների ցանկում՝ ամեն քաղաքի կողքին այնտեղի ռեստորանների քանակը
  const cityCounts = {};
  restaurants.forEach((r) => { cityCounts[r.city] = (cityCounts[r.city] || 0) + 1; });

  // «Ռեստորան» ցանկը՝ ընտրված քաղաքի ռեստորաններից. եթե ընտրվածը այնտեղ չկա՝ առաջինը
  const cityRestaurants = restaurants.filter(inCity(form.city));
  const restaurantId = cityRestaurants.some((r) => String(r.id) === form.restaurantId)
    ? form.restaurantId
    : (cityRestaurants[0] ? String(cityRestaurants[0].id) : "");
  const restaurant = restaurants.find((r) => String(r.id) === restaurantId) || null;
  const restaurantName = restaurant ? restaurant.name : "";

  useEffect(() => {
    if (restaurantId !== form.restaurantId) setForm((f) => ({ ...f, restaurantId }));
  }, [restaurantId, form.restaurantId]);

  // Նույն 9-ը մնում են, երբ էջը միայն վերագծվում է (օրինակ՝ լեզուն փոխելիս)
  const shownRestaurants = shownIds.map((id) => restaurants.find((r) => r.id === id)).filter(Boolean);

  // ---------- Սեղանի որոնում ----------

  const [searchNonce, setSearchNonce] = useState(0);
  const [search, setSearch] = useState(null); // վերջին հաջող որոնումը
  const [tables, setTables] = useState(null);
  const [selectedId, setSelectedId] = useState(null);
  // Կարգավիճակի տողը պահում է բանալին, որ լեզուն փոխելիս նորից թարգմանվի
  const [status, setStatus] = useState(null);
  const [searching, setSearching] = useState(false);
  const searchSeq = useRef(0);
  const researchTables = () => setSearchNonce((n) => n + 1);

  // Ռեստորանը, օրը, ժամը կամ հյուրերի քանակը փոխելիս սխեման թարմացվում է ինքնաբերաբար
  useEffect(() => {
    if (!restaurantsLoaded) return;
    const s = { restaurantId: Number(restaurantId), restaurantName, date: form.date, time: form.time, guests: Number(form.guests) };
    // Միայն վերջին հարցման պատասխանն է ցույց տրվում
    const seq = ++searchSeq.current;

    if (!s.restaurantId) {
      setTables(null);
      setSelectedId(null);
      setSearch(null);
      setStatus({ key: "statusChooseRestaurant" });
      return;
    }
    if (!s.date) {
      setStatus({ key: "statusChooseDay" });
      return;
    }

    setStatus({ key: "statusLoading" });
    setSearching(true);
    (async () => {
      try {
        const response = await auth.fetch("/api/tables?restaurantId=" + s.restaurantId +
          "&date=" + encodeURIComponent(s.date) + "&time=" + encodeURIComponent(s.time));
        const result = await response.json();
        if (seq !== searchSeq.current) return;
        if (!response.ok) {
          setStatus({ server: result.error });
          return;
        }
        setSearch(s);
        setTables(result.tables);
        setSelectedId(null);
        const fitting = result.tables.filter((table) => tableState(table, s.guests) === "free").length;
        setStatus(fitting ? { key: "statusFree", vars: { n: fitting } } : { key: "statusNone" });
      } catch (e) {
        if (seq === searchSeq.current) setStatus({ key: "networkError" });
      } finally {
        if (seq === searchSeq.current) setSearching(false);
      }
    })();
  }, [restaurantsLoaded, restaurantId, restaurantName, form.date, form.time, form.guests, searchNonce]);

  // Ձևի ցանկացած դաշտ փոխելիս. այսօրվա անցած ժամը փոխարինվում է առաջին ազատով, և սխեման թարմացվում է
  function changeForm(name, value) {
    setForm((f) => {
      const next = { ...f, [name]: value };
      next.time = fixTime(next.date, next.time);
      return next;
    });
    // Քաղաքը փոխում է նաև ռեստորանների քարտերը
    if (name === "city") setShownIds(pickShownRestaurants(restaurants, value));
    researchTables();
  }

  function submitSearch() {
    researchTables();
    setTab("booking");
  }

  // Քարտի «Book a table» կոճակը ընտրում է ռեստորանը և տանում ամրագրման բաժին
  function bookAtRestaurant(r) {
    setForm((f) => ({ ...f, city: f.city && f.city !== r.city ? r.city : f.city, restaurantId: String(r.id) }));
    researchTables();
    setTab("booking");
    setScrollTarget({ id: "contentTabs", options: { behavior: "smooth" } });
  }

  const selectedIndex = tables ? tables.findIndex((table) => table.id === selectedId) : -1;
  const selectedTable = selectedIndex >= 0 ? tables[selectedIndex] : null;

  // ---------- Զամբյուղ (ճաշացանկից ընտրված ուտեստները՝ ամեն ռեստորանի համար առանձին) ----------

  const [carts, setCarts] = useState({});

  function setDishQty(key, dish, qty) {
    setCarts((all) => {
      const cart = { ...(all[key] || {}) };
      if (qty <= 0) delete cart[dish.id];
      else cart[dish.id] = { id: dish.id, name: dish.name, price: dish.price, qty: Math.min(qty, MAX_DISH_QTY) };
      return { ...all, [key]: cart };
    });
  }

  function clearCart(key) {
    setCarts((all) => {
      const next = { ...all };
      delete next[key];
      return next;
    });
  }

  // Ամրագրման վահանակում՝ այն ռեստորանի պատվերը, որը ընտրված է ձևում
  const panelOrderLines = cartLines(carts, Number(restaurantId));

  // ---------- Ամրագրում ----------

  const [booking, setBooking] = useState(false);

  async function bookTable() {
    if (!selectedTable || !search) return;
    if (!user) {
      askToLogin();
      return;
    }

    setBooking(true);
    try {
      const response = await auth.fetch("/api/reservations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date: search.date,
          time: search.time,
          guests: search.guests,
          tableId: selectedTable.id,
          // Ուտեստները, որոնք հյուրն ընտրել է այս ռեստորանի ճաշացանկից
          order: cartLines(carts, search.restaurantId).map((line) => ({ id: line.id, qty: line.qty })),
        }),
      });
      const result = await response.json();

      if (response.status === 401) {
        askToLogin();
        return;
      }
      if (!response.ok) {
        showToast(translateServer(result.error));
        // Սեղանը կարող էր զբաղվել այդ ընթացքում, թարմացնել ցուցակը
        if (response.status === 409) researchTables();
        return;
      }

      const r = result.reservation;
      // Պատվերն ուղարկվեց ամրագրման հետ, զամբյուղը դատարկվում է
      clearCart(search.restaurantId);
      // Կանխավճարը վճարվում է թեստային վճարման էջում՝ 15 րոպեի ընթացքում
      if (result.payment) {
        navigate("/pay?id=" + result.payment.id);
        return;
      }
      showToast(t("booked", {
        restaurant: r.restaurantName, n: r.tableNumber, date: formatDate(r.date), time: timeRange(r.time, r.duration),
      }));
      researchTables();
      loadMyBookings();
    } catch (e) {
      showToast(t("networkError"));
    } finally {
      setBooking(false);
    }
  }

  // ---------- Իմ ամրագրումները ----------

  const [bookings, setBookings] = useState([]);
  const bookingsRef = useRef([]);
  const [myOpen, setMyOpen] = useState(false);
  const [cancellingId, setCancellingId] = useState(null);

  async function loadMyBookings() {
    try {
      const response = await auth.fetch("/api/reservations");
      if (!response.ok) return;
      const previous = new Map(bookingsRef.current.map((b) => [b.id, bookingState(b)]));
      const list = (await response.json()).reservations;
      bookingsRef.current = list;
      // Ռեստորանը պատասխանել է սպասող ամրագրմանը, մինչ էջը բաց էր
      const answered = list.some((b) => previous.get(b.id) === "pending" && ["confirmed", "rejected"].includes(bookingState(b)));
      if (answered) {
        showToast(t("msgAnswered"));
        setMyOpen(true);
      }
      setBookings(list);
    } catch (e) {}
  }

  // Ժամաչափը միշտ կանչում է վերջին loadMyBookings-ը (ընթացիկ լեզվով)
  const loadBookingsRef = useRef(loadMyBookings);
  useEffect(() => {
    loadBookingsRef.current = loadMyBookings;
  });

  // Մուտքից հետո՝ ամրագրումները, իսկ ադմինի պատասխանը երևում է առանց էջը թարմացնելու (ամեն 30 վայրկյան)
  useEffect(() => {
    if (!user) return;
    loadBookingsRef.current();
    const id = setInterval(() => {
      if (!document.hidden) loadBookingsRef.current();
    }, BOOKINGS_REFRESH_MS);
    return () => clearInterval(id);
  }, [user]);

  // Նոր ծանուցում՝ հաղորդագրություն և թարմացված ամրագրումներ
  function onNotification(text) {
    showToast(text);
    loadMyBookings();
  }

  async function cancelBooking(b) {
    const question = t("cancelConfirm", { n: b.tableNumber, date: formatDate(b.date), time: timeRange(b.time, b.duration) });
    if (!window.confirm(question)) return;

    setCancellingId(b.id);
    try {
      const { ok, result } = await postJson("/api/reservations/cancel", { id: b.id });
      if (ok && result.returned) showToast(t("cancelledReturned", { amount: formatPrice(result.returned) }));
      else showToast(ok ? t("cancelled") : translateServer(result.error));
      loadMyBookings().finally(() => setCancellingId(null));
      // Չեղարկված սեղանը նորից ազատ է, թարմացնել հատակագիծը
      if (ok) researchTables();
    } catch (e) {
      showToast(t("networkError"));
      setCancellingId(null);
    }
  }

  // Ռեստորանում գտնվելիս՝ «Պատվիրել» կոճակը բացում է ճաշացանկը այդ ամրագրման համար
  function orderFromBooking(b) {
    const r = restaurants.find((item) => item.id === b.restaurantId) || { id: b.restaurantId, name: b.restaurantName };
    setMyOpen(false);
    openMenu(r, b);
  }

  // ---------- Ամրագրման երկարացման դիմում ----------

  const [extending, setExtending] = useState(null);

  function openExtendForm(b) {
    setExtending(b);
    setMyOpen(false);
    openModal("extendModal");
  }

  // ---------- Ճաշացանկ ----------

  const [menu, setMenu] = useState(null);
  const [menuSending, setMenuSending] = useState(false);

  // orderFor-ով (հյուրը ռեստորանում է) ճաշացանկից ուղարկվում է նոր պատվեր այդ ամրագրման համար,
  // և ընտրված ուտեստները պահվում են առանձին, ոչ թե ամրագրման պատվերի հետ
  async function openMenu(r, orderFor = null) {
    try {
      const response = await auth.fetch("/api/menu?restaurantId=" + r.id);
      const result = await response.json();
      if (!response.ok) return showToast(translateServer(result.error));
      setMenu({
        restaurant: r, items: result.items, categories: result.categories, category: "",
        orderFor, cartKey: orderFor ? "booking-" + orderFor.id : r.id,
      });
      openModal("menuModal");
    } catch (e) {
      showToast(t("networkError"));
    }
  }

  function editPanelOrder() {
    if (restaurant) openMenu(restaurant);
  }

  // Ճաշացանկի ներքևի կոճակը. «Ամրագրել սեղան» կամ (ռեստորանում) «Ուղարկել պատվերը»
  async function menuMainButton() {
    const { restaurant: r, orderFor, cartKey } = menu;
    if (!orderFor) {
      closeModal();
      bookAtRestaurant(r);
      return;
    }
    // Նոր պատվեր ռեստորանում գտնվելիս
    setMenuSending(true);
    try {
      const order = cartLines(carts, cartKey).map((line) => ({ id: line.id, qty: line.qty }));
      const { ok, result } = await postJson("/api/reservations/order", { id: orderFor.id, order });
      if (ok) {
        clearCart(cartKey);
        closeModal();
        showToast(t("orderSentGuest"));
        loadMyBookings();
      } else {
        showToast(translateServer(result.error));
      }
    } catch (e) {
      showToast(t("networkError"));
    } finally {
      setMenuSending(false);
    }
  }

  // ---------- Էջը ----------

  let statusText = "";
  if (status) statusText = "server" in status ? translateServer(status.server) : t(status.key, status.vars);

  return (
    <>
      <Header
        user={user}
        loginBtnRef={loginBtnRef}
        onLogin={() => openModal("loginModal")}
        onSignup={() => openModal("signupModal")}
        onLogout={logout}
        onGuideLink={openGuide}
        onNotification={onNotification}
      />

      <main className="app-layout">
        {/* Ձախում՝ ամրագրման գործիքները և «Իմ ամրագրումները» */}
        <aside className="sidebar" aria-label="Booking">
          <MyBookings
            visible={!!user}
            bookings={bookings}
            open={myOpen}
            setOpen={setMyOpen}
            cancellingId={cancellingId}
            onCancel={cancelBooking}
            onOrder={orderFromBooking}
            onExtend={openExtendForm}
          />
          <SearchForm
            open={bookingOpen}
            onToggle={() => setBookingOpen(!bookingOpen)}
            form={{ ...form, restaurantId }}
            minDate={initial.minDate}
            cityCounts={cityCounts}
            restaurants={cityRestaurants}
            searching={searching}
            onChange={changeForm}
            onSubmit={submitSearch}
          />
          <Guide open={guideOpen} onToggle={() => setGuideOpen(!guideOpen)} />
        </aside>

        {/* Աջում՝ նկարը և ներդիրները. միաժամանակ երևում է միայն մեկ հատված */}
        <div className="content">
          <div className="hero">
            <div className="container">
              <h1>{t("heroTitle")}</h1>
              <p>{t("heroText")}</p>
              <WeatherBadge />
            </div>
          </div>

          <nav className="content-tabs" id="contentTabs" role="tablist">
            <button
              className={"content-tab" + (tab === "restaurants" ? " active" : "")}
              type="button" role="tab" data-tab="restaurants"
              aria-selected={tab === "restaurants"}
              onClick={() => setTab("restaurants")}
            >
              {t("restaurantsTitle")}
            </button>
          </nav>

          <RestaurantGrid
            hidden={tab !== "restaurants"}
            restaurants={shownRestaurants}
            totalCount={restaurants.length}
            onBook={bookAtRestaurant}
            onMenu={(r) => openMenu(r)}
          />

          <section id="booking" className="tab-panel" role="tabpanel" hidden={tab !== "booking"}>
            <h2>{t("hallTab")}</h2>
            <p className="section-lead">{t("bookingLead")}</p>
            <p className="booking-status" id="bookingStatus" role="status">{statusText}</p>
            <div className="booking-layout">
              <Hall tables={tables} guests={search ? search.guests : 0} selectedId={selectedId} onSelect={(table) => setSelectedId(table.id)} />
              <TablePanel
                search={search}
                table={selectedTable}
                tableIndex={selectedIndex}
                orderLines={panelOrderLines}
                booking={booking}
                onEditOrder={editPanelOrder}
                onBook={bookTable}
              />
            </div>
          </section>
        </div>
      </main>

      <SignupModal open={modal === "signupModal"} onClose={closeModal} onSwitch={() => openModal("loginModal")} onDone={loggedIn} />
      <LoginModal open={modal === "loginModal"} onClose={closeModal} onSwitch={() => openModal("signupModal")} onDone={loggedIn} />
      <MenuModal
        open={modal === "menuModal"}
        onClose={closeModal}
        menu={menu}
        carts={carts}
        onCategory={(category) => setMenu((m) => ({ ...m, category }))}
        onQty={setDishQty}
        onClear={() => clearCart(menu.cartKey)}
        onMainButton={menuMainButton}
        sending={menuSending}
      />
      <ExtendModal open={modal === "extendModal"} onClose={closeModal} booking={extending} onSent={loadMyBookings} />

      <Footer />
    </>
  );
}
