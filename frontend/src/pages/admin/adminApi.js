// Ադմին էջի փոքր օգնական ֆունկցիաները
import { adminAuth as auth } from "../../auth/createAuth.js";
import { CITIES } from "../../i18n/cities.js";

// Ամրագրման վիճակի տեքստի բանալին
export const STATUS_KEYS = { pending: "statusPending", confirmed: "statusConfirmed", cancelled: "statusCancelled" };

// POST հարցում JSON-ով (ադմինի token-ով). վերադարձնում է { ok, result }
export async function postJson(url, data) {
  const response = await auth.fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  return { ok: response.ok, result: await response.json() };
}

// Ռեստորանի ճաշացանկը՝ { ok, result } (result-ում items և categories)
export async function fetchMenu(restaurantId) {
  const response = await auth.fetch("/api/menu?restaurantId=" + restaurantId);
  return { ok: response.ok, result: await response.json() };
}

// Ամրագրման ժամանակահատվածը, օրինակ՝ 19:00–20:00
export function timeRange(time, duration) {
  const [h, m] = time.split(":").map(Number);
  const end = h * 60 + m + duration;
  return time + "–" + String(Math.floor(end / 60)).padStart(2, "0") + ":" + String(end % 60).padStart(2, "0");
}

// Էջի տեղանքը («Gyumri», «Գյումրի», «Гюмри», ...) համեմատվում է քաղաքների անուններին բոլոր լեզուներով
export function matchCity(...texts) {
  const haystack = texts.join(" ").toLowerCase();
  if (!haystack.trim()) return "";
  const city = CITIES.find((c) => Object.values(c.names).some((name) => haystack.includes(name.replace(/\s*\(.*\)$/, "").toLowerCase())));
  return city ? city.key : "";
}
