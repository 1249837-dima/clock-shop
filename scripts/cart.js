import { setWatchImage } from "./watch-media.mjs";
import { MAX_QUANTITY, getCartItems, getTotal } from "./cart-state.mjs";
import { productUrl } from "./product-route.mjs";
import { fetchWatches, formatByn } from "./shop-data.mjs";
import { accountUrl, api, notifyShop, watchShop, SHOP_UPDATE } from "./account-client.mjs";

const status = document.querySelector("#cart-status");
const empty = document.querySelector("#cart-empty");
const content = document.querySelector("#cart-content");
const guest = document.querySelector("[data-cart-guest]");
const list = document.querySelector("#cart-items");
const template = document.querySelector("#cart-item-template");
const total = document.querySelector("#cart-total");
let watches;
let reading=0;

function showCart(entries, message = "") {
  const items = getCartItems(entries, watches);
  guest.hidden=true;
  status.textContent = message || (items.length < entries.length ? "Некоторые модели больше не доступны." : "");
  content.hidden = items.length === 0;
  empty.hidden = items.length > 0;
  total.textContent = formatByn(getTotal(items));
  list.replaceChildren(...items.map(renderItem));
}

function showGuest() {
  content.hidden=true;
  empty.hidden=true;
  guest.hidden=false;
  guest.querySelector("a").href=accountUrl();
  status.textContent="";
}

async function refresh() {
  const revision=++reading;
  try {
    const {entries}=await api("cart");
    if (revision===reading) showCart(entries);
  } catch(error) {
    if (revision!==reading) return;
    if (error.status===401) showGuest();
    else status.textContent="Не удалось загрузить корзину.";
  }
}

function renderItem({ watch, strap, quantity, subtotal }) {
  const item = template.content.cloneNode(true);
  const name = `${watch.brand} ${watch.name}`;
  const lineName = strap ? `${name} · ${strap.label}` : name;
  const link = item.querySelector(".cart-item-name");
  const input = item.querySelector(".cart-quantity");
  const remove = item.querySelector(".cart-remove");
  link.textContent = name;
  link.href = productUrl(watch.id, strap ? {strap:strap.id} : undefined);
  if (strap) {
    link.setAttribute("aria-label",lineName);
    const thumbnail=item.querySelector(".cart-item-thumb");
    const variant=item.querySelector(".item-strap");
    setWatchImage(thumbnail, strap);
    thumbnail.hidden=false;
    variant.textContent=strap.label;
    variant.hidden=false;
  } else if (watch.photos?.length) {
    const thumbnail=item.querySelector(".cart-item-thumb");
    thumbnail.src=watch.photos[0].src;
    thumbnail.hidden=false;
  }
  input.defaultValue=quantity;
  input.max=MAX_QUANTITY;
  input.setAttribute("aria-label",`Количество ${lineName}`);
  remove.setAttribute("aria-label",`Удалить ${lineName}`);
  item.querySelector(".cart-subtotal").textContent=formatByn(subtotal);

  async function change(quantity, deleted, focusStep) {
    const controls = input.closest(".cart-quantity-label");
    controls.inert = true;
    remove.disabled = true;
    try {
      const {entries}=await api("cart",{action:"set",id:watch.id,strapId:strap?.id,quantity});
      ++reading;
      showCart(entries,deleted ? `Удалено из корзины. ${lineName}.` : "Количество обновлено.");
      notifyShop();
      if (deleted) (list.querySelector(".cart-item-name") ?? empty.querySelector("a")).focus();
      if (focusStep) {
        const updated = [...list.querySelectorAll(".cart-quantity")].find((field) => field.getAttribute("aria-label") === input.getAttribute("aria-label"));
        const step = updated?.parentElement.querySelector('[data-step="' + focusStep + '"]');
        if (step) (step.disabled ? updated : step).focus({ preventScroll: true });
      }
    } catch (error) {
      input.value=input.defaultValue;
      if(error.status===401) showGuest();
      else status.textContent=error.message;
    } finally {
      controls.inert = false;
      remove.disabled = false;
    }
  }
  for (const step of item.querySelectorAll("[data-step]")) {
    const delta = Number(step.dataset.step);
    step.disabled = quantity + delta < 1 || quantity + delta > MAX_QUANTITY;
    step.setAttribute("aria-label", (delta > 0 ? "Увеличить" : "Уменьшить") + " количество " + lineName);
    step.addEventListener("click", () => change(quantity + delta, false, delta));
  }
  input.addEventListener("change",()=>{
    if(!input.validity.valid) {
      input.value=input.defaultValue;
      status.textContent=`Введите целое количество от 1 до ${MAX_QUANTITY}.`;
      return;
    }
    change(input.valueAsNumber,false);
  });
  remove.addEventListener("click",()=>change(0,true));
  return item;
}

try {
  watches=await fetchWatches();
  await refresh();
  watchShop((event) => {
    if (event?.type !== SHOP_UPDATE) refresh();
  });
} catch {
  status.textContent="Не удалось открыть корзину.";
}
