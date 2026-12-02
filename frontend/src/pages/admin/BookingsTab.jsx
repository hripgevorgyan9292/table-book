import { useState } from "react";
import { useLanguage } from "../../i18n/LanguageContext.jsx";
import { CITIES } from "../../i18n/cities.js";
import BookingItem from "./BookingItem.jsx";

const cityOrder = (key) => CITIES.findIndex((c) => c.key === key);
const newCount = (list) => list.filter((b) => b.status === "pending").length;

// Բոլոր հյուրերի առաջիկա ամրագրումները՝ ըստ քաղաքների. նոր ամրագրում ունեցող քաղաքի կոճակը փայլում է
export default function BookingsTab({ hidden, bookings, ...itemProps }) {
  const { t } = useLanguage();
  // Քաղաքները, որոնց ցանկը ադմինը բացել է (մնում են բաց 30 վայրկյանը մեկ թարմանալիս)
  const [openCities, setOpenCities] = useState(() => new Set());

  // Խմբեր ըստ քաղաքների. նախ այն քաղաքները, որտեղ կան նոր (սպասող) ամրագրումներ, հետո մնացածը՝ ցանկի կարգով
  const groups = {};
  bookings.forEach((booking) => { (groups[booking.restaurantCity] ||= []).push(booking); });
  const cities = Object.keys(groups).sort(
    (a, b) => (newCount(groups[b]) > 0) - (newCount(groups[a]) > 0) || cityOrder(a) - cityOrder(b)
  );

  function toggleCity(city) {
    setOpenCities((prev) => {
      const next = new Set(prev);
      if (next.has(city)) next.delete(city);
      else next.add(city);
      return next;
    });
  }

  return (
    <section id="bookingsTab" className="tab-panel" role="tabpanel" hidden={hidden}>
      <h2>{t("adminBookingsTitle")}</h2>
      <p className="restaurants-empty" id="adminBookingsEmpty" hidden={bookings.length > 0}>{t("adminBookingsEmpty")}</p>
      <div className="booking-city-groups" id="adminBookingsList">
        {cities.map((city) => (
          <BookingCityGroup
            key={city} city={city} bookings={groups[city]} fresh={newCount(groups[city])}
            open={openCities.has(city)} onToggle={() => toggleCity(city)} itemProps={itemProps}
          />
        ))}
      </div>
    </section>
  );
}

// Քաղաքի կոճակը (անուն, քանակ, «N նոր») և դրա տակ բացվող ամրագրումները
function BookingCityGroup({ city, bookings, fresh, open, onToggle, itemProps }) {
  const { t, cityName } = useLanguage();
  return (
    <section className="booking-city">
      <button type="button" className={"booking-city-toggle" + (fresh ? " has-new" : "")} aria-expanded={open} onClick={onToggle}>
        <span className="booking-city-name">{"📍 " + (city ? cityName(city) : t("cityUnknown"))}</span>
        <span className="booking-city-count">{t("bookingsCount", { n: bookings.length })}</span>
        {fresh > 0 && <span className="booking-city-new">{t("newBookings", { n: fresh })}</span>}
        <span className="my-chevron" aria-hidden="true">▾</span>
      </button>
      <ul className="my-bookings-list booking-city-list" hidden={!open}>
        {bookings.map((booking) => <BookingItem key={booking.id} booking={booking} {...itemProps} />)}
      </ul>
    </section>
  );
}
