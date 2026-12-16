import { CART_KEY, getCartItems, getTotal, readCart, saveCart } from "./cart-state.mjs";
import { validateCheckout } from "./checkout-validation.mjs";
import { fetchWatches, formatByn } from "./shop-data.mjs";

const form = document.querySelector("#checkout-form");
const layout = document.querySelector("#checkout-layout");
const empty = document.querySelector("#checkout-empty");
const status = document.querySelector("#checkout-status");
const list = document.querySelector("#checkout-items");
const total = document.querySelector("#checkout-total");
const confirmation = document.querySelector("#order-confirmation");
const fields = ["name", "email", "address"];

function showSummary(items) {
  list.replaceChildren(...items.map(({ watch, quantity, subtotal }) => {
    const row = document.createElement("li");
    const description = document.createElement("span");
    const price = document.createElement("span");
    row.className = "order-item";
    description.textContent = `${watch.brand} ${watch.name} × ${quantity}`;
    price.textContent = formatByn(subtotal);
    row.append(description, price);
    return row;
  }));
  total.textContent = formatByn(getTotal(items));
}

function indicateError(field, message) {
  const input = form.elements.namedItem(field);
  const note = document.querySelector(`#checkout-${field}-error`);
  input.setAttribute("aria-invalid", String(Boolean(message)));
  note.hidden = !message;
  note.textContent = message ?? "";
}

function submitOrder(watches, storage) {
  let visibleEntries;

  function showCurrentOrder(message = "") {
    const entries = readCart(storage);
    const items = getCartItems(entries, watches);
    visibleEntries = JSON.stringify(entries);
    showSummary(items);
    empty.hidden = items.length > 0;
    layout.hidden = items.length === 0;
    status.textContent = message || (items.length < entries.length
      ? "Из заказа исключены модели, которых больше нет в каталоге."
      : "");
  }

  showCurrentOrder();
  for (const field of fields) {
    form.elements.namedItem(field).addEventListener("input", () => indicateError(field));
  }

  window.addEventListener("pageshow", (event) => {
    if (event.persisted && confirmation.hidden) showCurrentOrder();
  });
  window.addEventListener("storage", (event) => {
    if (confirmation.hidden && event.storageArea === storage &&
        (event.key === CART_KEY || event.key === null)) {
      showCurrentOrder("Корзина изменилась. Проверьте состав заказа.");
    }
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const errors = validateCheckout(Object.fromEntries(new FormData(form)));
    for (const field of fields) indicateError(field, errors[field]);
    const firstInvalid = fields.find((field) => errors[field]);
    if (firstInvalid) {
      status.textContent = "Проверьте обязательные поля.";
      form.elements.namedItem(firstInvalid).focus();
      return;
    }

    try {
      const entries = readCart(storage);
      if (JSON.stringify(entries) !== visibleEntries) {
        showCurrentOrder("Корзина изменилась. Проверьте состав и подтвердите заказ ещё раз.");
        return;
      }
      if (getCartItems(entries, watches).length === 0) {
        showCurrentOrder();
        return;
      }

      const bytes = crypto.getRandomValues(new Uint8Array(5));
      const number = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("").toUpperCase();
      saveCart(storage, []);

      form.reset();
      form.hidden = true;
      document.querySelector("#order-number").textContent = `CS-${number}`;
      status.textContent = "";
      confirmation.hidden = false;
      document.querySelector("#order-confirmation-title").focus();
    } catch (error) {
      status.textContent = "Не удалось завершить заказ. Проверьте доступность хранилища и попробуйте ещё раз.";
      console.error(error);
    }
  });
}

try {
  const watches = await fetchWatches();
  submitOrder(watches, window.localStorage);
} catch (error) {
  status.textContent = "Не удалось загрузить состав заказа. Вернитесь в корзину или обновите страницу.";
  console.error(error);
}
