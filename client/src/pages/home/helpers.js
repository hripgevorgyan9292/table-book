// Գլխավոր էջի օգնական ֆունկցիաներ և հաստատուններ
import { userAuth as auth } from "../../auth/createAuth.js";
import { todayString } from "../../format.js";

// POST հարցում JSON-ով. վերադարձնում է { ok, result }
export async function postJson(url, data) {
  const response = await auth.fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  return { ok: response.ok, result: await response.json() };
}

// Սեղանների տեղը հատակագծում (տոկոսներով), գոտին և նկարագրությունը՝ ըստ սեղանի համարի
export const TABLE_LAYOUT = {
  1: { x: 14, y: 20, zone: "zoneWindow", desc: "desc1" },
  2: { x: 34, y: 20, zone: "zoneWindow", desc: "desc2" },
  3: { x: 54, y: 20, zone: "zoneWindow", desc: "desc3" },
  4: { x: 14, y: 47, zone: "zoneCenter", desc: "desc4" },
  5: { x: 34, y: 47, zone: "zoneCenter", desc: "desc5" },
  6: { x: 54, y: 47, zone: "zoneCenter", desc: "desc6" },
  7: { x: 22, y: 78, zone: "zoneSofa", desc: "desc7" },
  8: { x: 55, y: 80, zone: "zoneBig", desc: "desc8" },
};

// Սեղանի տեղը. եթե համարը TABLE_LAYOUT-ում չկա՝ ներքևի շարքում
export function tablePlace(table, i) {
  return TABLE_LAYOUT[table.number] || { x: 12 + (i % 4) * 20, y: 92, zone: "zoneHall", desc: "" };
}

// Սեղանի չափերը (px)՝ ըստ տեղերի քանակի
const TABLE_SIZES = { 2: [52, 52], 4: [64, 64], 6: [116, 58], 8: [156, 62] };

export function tableSize(seats) {
  const key = [2, 4, 6, 8].find((n) => seats <= n) || 8;
  return { key, size: TABLE_SIZES[key] };
}

// Աթոռների դիրքերը սեղանի շուրջը
export function chairPositions(key, w, h) {
  const left = [-12, h / 2];
  const right = [w + 12, h / 2];
  const row = (y) => [0.2, 0.5, 0.8].map((p) => [w * p, y]);
  if (key === 2) return [left, right];
  if (key === 4) return [[w / 2, -12], [w / 2, h + 12], left, right];
  if (key === 6) return [...row(-12), ...row(h + 12)];
  return [...row(-12), ...row(h + 12), left, right];
}

// Ժամեր՝ 10:00-ից 22:00, ամեն 30 րոպեն մեկ
export const TIMES = [];
for (let h = 10; h <= 22; h++) {
  ["00", "30"].forEach((m) => {
    if (h === 22 && m === "30") return;
    TIMES.push(String(h).padStart(2, "0") + ":" + m);
  });
}

// Այսօրվա համար արդեն անցած ժամը հնարավոր չէ ընտրել
export function isPastTime(date, time) {
  if (date !== todayString()) return false;
  const now = new Date();
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m <= now.getHours() * 60 + now.getMinutes();
}

// Եթե ընտրված ժամն անցել է՝ վերցնել առաջին ազատ ժամը
export function fixTime(date, time) {
  if (!isPastTime(date, time)) return time;
  return TIMES.find((option) => !isPastTime(date, option)) || time;
}

// Էջը բացելիս՝ այսօրը, իսկ եթե այսօր ազատ ժամ այլևս չկա (22:00-ից հետո)՝ վաղը
export function initialDateTime() {
  const today = todayString();
  if (TIMES.every((time) => isPastTime(today, time))) {
    const tomorrow = todayString(1);
    return { minDate: tomorrow, date: tomorrow, time: "19:00" };
  }
  return { minDate: today, date: today, time: fixTime(today, "19:00") };
}

// Ամրագրման ժամանակահատվածը, օրինակ՝ 19:00–20:00 (յուրաքանչյուր ամրագրում 1 ժամ է)
export function timeRange(time, duration = 60) {
  const [h, m] = time.split(":").map(Number);
  const end = h * 60 + m + duration;
  return time + "–" + String(Math.floor(end / 60)).padStart(2, "0") + ":" + String(end % 60).padStart(2, "0");
}

// Ամրագրման վիճակը հյուրի համար. մերժվածը պահվում է որպես «cancelled»՝ ադմինի հաղորդագրությամբ
export const STATE_TEXT = {
  pending: { badge: "statusPending", icon: "⏳", message: "msgPending" },
  confirmed: { badge: "statusConfirmed", icon: "✅", message: "msgConfirmed" },
  rejected: { badge: "statusRejected", icon: "✖", message: "msgRejected" },
  cancelled: { badge: "statusCancelled", icon: "↩", message: "msgCancelled" },
};

export function bookingState(booking) {
  return booking.rejectReason ? "rejected" : (STATE_TEXT[booking.status] ? booking.status : "pending");
}

// Զամբյուղ. { restaurantId: { dishId: { id, name, price, qty } } }
export const MAX_DISH_QTY = 20;

export function cartLines(carts, key) {
  return Object.values(carts[key] || {});
}

export function cartTotal(lines) {
  return lines.reduce((sum, line) => sum + line.price * line.qty, 0);
}

// Էջում ցույց է տրվում ընտրված քաղաքի ռեստորաններից 9 պատահական ռեստորան
export const SHOWN_RESTAURANTS = 9;
export const RESTAURANTS_REFRESH_MS = 10 * 60 * 1000;

export const inCity = (city) => (restaurant) => !city || restaurant.city === city;

export function pickShownRestaurants(restaurants, city) {
  const list = restaurants.filter(inCity(city));
  // Ֆիշեր–Յեյթսի խառնում, որից վերցվում են առաջին 9-ը
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list.slice(0, SHOWN_RESTAURANTS).map((r) => r.id);
}
