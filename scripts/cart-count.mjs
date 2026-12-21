import { api, watchShop } from "./account-client.mjs";

const links = [...document.querySelectorAll("[data-cart-link]")];
let revision = 0;

async function update() {
  const request = ++revision;
  let email;
  let count;
  try {
    ({email} = await api("session"));
    if (email) {
      const {entries} = await api("cart");
      count = entries.reduce((sum,item)=>sum+item.quantity,0);
    }
  } catch {
    // Links stay usable when the preview server is unavailable.
  }
  if (request !== revision) return;
  for (const link of links) {
    const badge = link.querySelector("[data-cart-count]");
    badge.hidden = count === undefined;
    if (count === undefined) link.removeAttribute("aria-label");
    else {
      badge.textContent = count;
      link.setAttribute("aria-label", `Корзина, товаров: ${count}`);
    }
  }
  for (const label of document.querySelectorAll("[data-account-label]")) {
    label.textContent = email ? "Профиль" : "Войти";
    label.dataset.accountLabel = email ? "member" : "";
  }
}

update();
watchShop(update);
