import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import {
  CART_KEY, MAX_QUANTITY, getCartItems, getTotal, readCart, saveCart, setQuantity,
} from "../scripts/cart-state.mjs";
import { validateCheckout } from "../scripts/checkout-validation.mjs";
import { formatByn } from "../scripts/shop-data.mjs";

function createStorage() {
  const data = new Map();
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
    removeItem: (key) => data.delete(key),
  };
}

async function loadCatalog() {
  return JSON.parse(await readFile(new URL("../data/watches.json", import.meta.url), "utf8"));
}

test("корзина сохраняет количество, пересчитывает сумму и удаляет позиции", () => {
  const storage = createStorage();
  const watches = [{ id: "first", price: 250 }, { id: "second", price: 120 }];
  const original = setQuantity([], "first", 1);
  const updated = setQuantity(original, "first", 2);
  saveCart(storage, setQuantity(updated, "second", 1));
  assert.deepEqual(original, [{ id: "first", quantity: 1 }]);
  assert.equal(getTotal(getCartItems(readCart(storage), watches)), 620);
  saveCart(storage, setQuantity(readCart(storage), "first", 0));
  assert.equal(getTotal(getCartItems(readCart(storage), watches)), 120);
  saveCart(storage, []);
  assert.equal(storage.getItem(CART_KEY), null);
});

test("два ремешка Cartier сохраняются как разные позиции с независимым количеством", async () => {
  const watches = await loadCatalog();
  const id = "cartier-santos-medium";
  const storage = createStorage();
  let entries = setQuantity([], id, 1, "steel");
  entries = setQuantity(entries, id, 1, "leather");
  saveCart(storage, entries);

  const stored = readCart(storage, watches);
  assert.deepEqual(stored, [
    { id, quantity: 1, strapId: "steel" },
    { id, quantity: 1, strapId: "leather" },
  ]);
  const items = getCartItems(stored, watches);
  assert.deepEqual(items.map((item) => item.strap.label), ["Стальной браслет", "Кожаный ремешок"]);
  assert.equal(getTotal(items), 55800);

  entries = setQuantity(stored, id, 2, "leather");
  assert.deepEqual(entries.map((entry) => entry.quantity), [1, 2]);
  assert.equal(getTotal(getCartItems(entries, watches)), 83700);
  assert.deepEqual(setQuantity(entries, id, 0, "steel"), [{ id, quantity: 2, strapId: "leather" }]);
});

test("старые и неизвестные варианты Cartier объединяются со стальным браслетом", async () => {
  const watches = await loadCatalog();
  const id = "cartier-santos-medium";
  const storage = createStorage();
  saveCart(storage, [
    { id, quantity: 1 },
    { id, quantity: 1, strapId: "old-option" },
    { id, quantity: MAX_QUANTITY, strapId: "steel" },
    { id, quantity: 1, strapId: "leather" },
    { id: "rolex-datejust-36", quantity: 2, strapId: "leather" },
  ]);
  const normalized = readCart(storage, watches);
  assert.deepEqual(normalized, [
    { id, quantity: MAX_QUANTITY, strapId: "steel" },
    { id, quantity: 1, strapId: "leather" },
    { id: "rolex-datejust-36", quantity: 2 },
  ]);
  assert.equal(getCartItems(normalized, watches)[2].strap, undefined);
});

test("некорректное количество и неизвестные модели не влияют на сумму", () => {
  const storage = createStorage();
  storage.setItem(CART_KEY, "broken");
  assert.deepEqual(readCart(storage), []);
  storage.setItem(CART_KEY, JSON.stringify([
    null, { id: "first", quantity: 0 }, { id: "first", quantity: 5.5 },
    { id: "first", quantity: 2 }, { id: "first", quantity: 3 },
    { id: "missing", quantity: 1 },
  ]));
  assert.equal(getTotal(getCartItems(readCart(storage), [{ id: "first", price: 250 }])), 1250);
  assert.throws(() => setQuantity([], "first", MAX_QUANTITY + 1), RangeError);
  assert.throws(() => setQuantity([], "first", 1.5), RangeError);
});

test("оформление проверяет обязательные поля и формат email", () => {
  assert.deepEqual(Object.keys(validateCheckout({})), ["name", "email", "address"]);
  const testDetails = {
    name: " Тестовый Покупатель ",
    email: " test@example.com ",
    address: " г. Минск, учебная улица, 1 ",
  };
  assert.deepEqual(validateCheckout(testDetails), {});
  assert.deepEqual(Object.keys(validateCheckout({ ...testDetails, email: "test@" })), ["email"]);
});

test("итог доступен перед формой, а большая сумма сохраняет валюту и все цифры", async () => {
  const checkout = await readFile(new URL("../checkout.html", import.meta.url), "utf8");
  const summary = checkout.indexOf('id="checkout-summary-title"');
  const form = checkout.indexOf('id="checkout-form"');
  assert.ok(summary !== -1 && form !== -1 && summary < form);

  const watches = [{ id: "breitling-navitimer-b01-43", price: 34900 }];
  const entries = setQuantity([], watches[0].id, MAX_QUANTITY);
  const total = getTotal(getCartItems(entries, watches));
  assert.equal(formatByn(total).replace(/\s/g, ""), "3455100BYN");
});
