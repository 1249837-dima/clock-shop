import { CART_KEY, MAX_QUANTITY, getCartItems, getTotal, readCart, saveCart, setQuantity } from "./cart-state.mjs";
import { productUrl } from "./product-route.mjs";
import { fetchWatches, formatByn } from "./shop-data.mjs";

const status = document.querySelector("#cart-status");
const empty = document.querySelector("#cart-empty");
const content = document.querySelector("#cart-content");
const list = document.querySelector("#cart-items");
const template = document.querySelector("#cart-item-template");
const total = document.querySelector("#cart-total");

function showCart(watches, storage, message = "") {
  const entries = readCart(storage);
  const items = getCartItems(entries, watches);
  status.textContent = message || (items.length < entries.length
    ? "Некоторые модели больше не доступны в каталоге."
    : "");
  content.hidden = items.length === 0;
  empty.hidden = items.length > 0;
  total.textContent = formatByn(getTotal(items));
  list.replaceChildren(...items.map((item) => renderItem(item, watches, storage)));
}

function renderItem({ watch, quantity, subtotal }, watches, storage) {
  const item = template.content.cloneNode(true);
  const name = `${watch.brand} ${watch.name}`;
  const link = item.querySelector(".cart-item-name");
  const input = item.querySelector(".cart-quantity");
  const remove = item.querySelector(".cart-remove");
  const lineTotal = item.querySelector(".cart-subtotal");
  link.textContent = name;
  link.href = productUrl(watch.id);
  input.defaultValue = quantity;
  input.max = MAX_QUANTITY;
  input.setAttribute("aria-label", `Количество: ${name}`);
  remove.setAttribute("aria-label", `Удалить ${name}`);
  lineTotal.textContent = formatByn(subtotal);

  input.addEventListener("change", () => {
    if (!input.validity.valid) {
      input.value = input.defaultValue;
      status.textContent = `Введите целое количество от 1 до ${MAX_QUANTITY}.`;
      return;
    }
    if (updateQuantity(storage, watch.id, input.valueAsNumber)) {
      input.defaultValue = input.value;
      lineTotal.textContent = formatByn(watch.price * input.valueAsNumber);
      total.textContent = formatByn(getTotal(getCartItems(readCart(storage), watches)));
      status.textContent = `Количество обновлено. Итого ${total.textContent}.`;
    } else {
      input.value = input.defaultValue;
    }
  });

  remove.addEventListener("click", () => {
    if (updateQuantity(storage, watch.id, 0)) {
      showCart(watches, storage, `Удалено из корзины: ${name}.`);
      (list.querySelector(".cart-item-name") ?? empty.querySelector("a")).focus();
    }
  });
  return item;
}

function updateQuantity(storage, id, quantity) {
  try {
    saveCart(storage, setQuantity(readCart(storage), id, quantity));
    return true;
  } catch (error) {
    status.textContent = "Не удалось сохранить изменения корзины. Попробуйте ещё раз.";
    console.error(error);
    return false;
  }
}

try {
  const watches = await fetchWatches();
  const storage = window.localStorage;
  showCart(watches, storage);
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) showCart(watches, storage);
  });
  window.addEventListener("storage", (event) => {
    if (event.storageArea === storage && (event.key === CART_KEY || event.key === null)) {
      showCart(watches, storage);
    }
  });
} catch (error) {
  status.textContent = "Не удалось открыть корзину. Обновите страницу или вернитесь к коллекции.";
  console.error(error);
}
