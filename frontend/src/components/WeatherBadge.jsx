// ---------- Երևանի եղանակը գլխավոր էջի hero-ում ----------
import { useEffect, useState } from "react";

// Ընթացող հարցումը. StrictMode-ը useEffect-ը կանչում է երկու անգամ, բայց հարցումը մեկն է
let pending = null;

function loadWeather() {
  if (!pending) {
    // Միայն մեր սերվերին. Open-Meteo-ին էջից ուղիղ չենք դիմում
    pending = fetch("/api/weather")
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(res.status))))
      .then((data) => {
        if (typeof data.temperature !== "number" || typeof data.text !== "string") throw new Error("bad data");
        return data;
      })
      .finally(() => {
        pending = null;
      });
  }
  return pending;
}

export default function WeatherBadge() {
  // null՝ բեռնվում է, false՝ սխալ, օբյեկտ՝ { temperature, text }
  const [weather, setWeather] = useState(null);

  // Էջը բացվելիս մեկ անգամ բերում ենք եղանակը
  useEffect(() => {
    let active = true;
    loadWeather()
      .then((data) => {
        if (active) setWeather(data);
      })
      .catch(() => {
        if (active) setWeather(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Ցանկացած սխալի դեպքում ոչինչ չենք ցույց տալիս
  if (weather === false) return null;

  if (weather === null) return <p className="weather-badge">Եղանակը բեռնվում է…</p>;

  return (
    <p className="weather-badge">
      Երևան՝ {weather.temperature}°C, {weather.text}
    </p>
  );
}
