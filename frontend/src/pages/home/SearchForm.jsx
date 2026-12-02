import { useLanguage } from "../../i18n/LanguageContext.jsx";
import { CityOptions } from "../../components/Shared.jsx";
import { TIMES, isPastTime } from "./helpers.js";

const GUESTS = [1, 2, 3, 4, 5, 6, 7, 8];

// Ձախ վահանակի ամրագրման ձևը. քաղաք, ռեստորան, օր, ժամ, հյուրերի քանակ։
// Ցանկացած դաշտ փոխելիս onChange-ը թարմացնում է հատակագիծը
export default function SearchForm({ open, onToggle, form, minDate, cityCounts, restaurants, searching, onChange, onSubmit }) {
  const { t } = useLanguage();
  const change = (event) => onChange(event.target.name, event.target.value);

  return (
    <form className="side-form" id="searchForm" noValidate onSubmit={(event) => { event.preventDefault(); onSubmit(); }}>
      {/* Վերնագիրը սլաքով կոճակ է. սեղմելիս ձևը փակվում կամ բացվում է */}
      <h2 className="side-title">
        <button className="side-toggle" id="bookingToggle" type="button" aria-expanded={open} aria-controls="bookingFields" onClick={onToggle}>
          <span>{t("bookingTitle")}</span>
          <span className="my-chevron" aria-hidden="true">▾</span>
        </button>
      </h2>
      <div className="side-fields" id="bookingFields" hidden={!open}>
        <div className="field">
          <label htmlFor="bookCity">{t("labelCity")}</label>
          <select id="bookCity" name="city" value={form.city} onChange={change}>
            <CityOptions allLabel counts={cityCounts} />
          </select>
        </div>
        <div className="field">
          <label htmlFor="bookRestaurant">{t("labelRestaurant")}</label>
          <select id="bookRestaurant" name="restaurantId" value={form.restaurantId} onChange={change}>
            {restaurants.map((restaurant) => <option key={restaurant.id} value={String(restaurant.id)}>{restaurant.name}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="bookDate">{t("labelDate")}</label>
          <input type="date" id="bookDate" name="date" min={minDate} value={form.date} onChange={change} />
        </div>
        <div className="field">
          <label htmlFor="bookTime">{t("labelTime")}</label>
          {/* Այսօրվա համար արդեն անցած ժամերը թաքցված են */}
          <select id="bookTime" name="time" value={form.time} onChange={change}>
            {TIMES.map((time) => {
              const past = isPastTime(form.date, time);
              return <option key={time} value={time} disabled={past} hidden={past}>{time}</option>;
            })}
          </select>
        </div>
        <div className="field">
          <label htmlFor="bookGuests">{t("labelGuests")}</label>
          <select id="bookGuests" name="guests" value={form.guests} onChange={change}>
            {GUESTS.map((n) => <option key={n} value={String(n)}>{t("guestsOption", { n })}</option>)}
          </select>
        </div>
        <button className="search-btn" type="submit" disabled={searching}>{t("findTable")}</button>
      </div>
    </form>
  );
}
