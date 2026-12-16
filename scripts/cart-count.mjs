import { CART_CHANGE_EVENT, CART_KEY, readCart } from "./cart-state.mjs";

const link = document.querySelector("[data-cart-link]");
const badge = link?.querySelector("[data-cart-count]");

function updateCount() {
  if (!badge) return;
  try {
    const count = readCart(window.localStorage).reduce((sum, item) => sum + item.quantity, 0);
    badge.textContent = count;
    badge.hidden = false;
    link.setAttribute("aria-label", `Корзина, товаров: ${count}`);
  } catch {
    badge.hidden = true;
    link.removeAttribute("aria-label");
  }
}

if (link) {
  updateCount();
  window.addEventListener(CART_CHANGE_EVENT, updateCount);
  window.addEventListener("pageshow", updateCount);
  window.addEventListener("storage", (event) => {
    if (event.key === CART_KEY || event.key === null) updateCount();
  });
}
