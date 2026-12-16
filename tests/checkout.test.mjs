import assert from "node:assert/strict";
import test from "node:test";
import {
  CART_KEY, MAX_QUANTITY, getCartItems, getTotal, readCart, saveCart, setQuantity,
} from "../scripts/cart-state.mjs";
import { validateCheckout } from "../scripts/checkout-validation.mjs";

function createStorage() {
  const data = new Map();
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
    removeItem: (key) => data.delete(key),
  };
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
