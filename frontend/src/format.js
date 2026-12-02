// Գինը դրամով՝ «3 500 ֏»
export function formatPrice(price) {
  return String(price).replace(/\B(?=(\d{3})+(?!\d))/g, " ") + " ֏";
}

// Ուտեստի բաժնի պատկերակը, երբ նկար չկա
export const MENU_ICONS = { starters: "🥖", salads: "🥗", soups: "🍲", mains: "🍽️", grill: "🍖", desserts: "🍰", drinks: "🥤" };

// Պատվերի փուլերը՝ հերթականությամբ
export const ORDER_STAGES = ["accepted", "preparing", "soon", "served"];

// Ուտեստների ընդհանուր գինը
export function orderTotal(items) {
  return items.reduce((sum, dish) => sum + dish.price * dish.qty, 0);
}

// «🍽 Dolma × 2, Gata × 1 · 8 200 ֏»
export function orderText(items) {
  return "🍽 " + items.map((dish) => dish.name + " × " + dish.qty).join(", ") + " · " + formatPrice(orderTotal(items));
}

// Ամրագրման օրը՝ YYYY-MM-DD, այսօրվանից daysAhead օր հետո (տեղական ժամով)
export function todayString(daysAhead = 0) {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}
