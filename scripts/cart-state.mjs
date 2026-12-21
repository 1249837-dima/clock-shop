import { getTryOn, selectStrap } from "./try-on-state.mjs";

export const MAX_QUANTITY = 99;
export const CART_KEY = "clock-shop-cart";
export const CART_CHANGE_EVENT = "clockshop:cart-change";

function makeEntry(id, quantity, strapId) {
  return strapId === undefined ? { id, quantity } : { id, quantity, strapId };
}

function normalizeCart(entries, watchesById) {
  const lines = new Map();
  for (const entry of entries) {
    if (typeof entry?.id !== "string" || !entry.id ||
        !Number.isSafeInteger(entry.quantity) || entry.quantity <= 0) continue;

    const watch = watchesById?.get(entry.id);
    const options = getTryOn(watch);
    let strapId = typeof entry.strapId === "string" && entry.strapId ? entry.strapId : undefined;
    if (watch) strapId = options ? selectStrap(options, strapId).id : undefined;
    const key = JSON.stringify([entry.id, strapId]);
    const quantity = Math.min((lines.get(key)?.quantity ?? 0) + entry.quantity, MAX_QUANTITY);
    lines.set(key, makeEntry(entry.id, quantity, strapId));
  }
  return Array.from(lines.values());
}

export function readCart(storage, watches) {
  let entries;
  try {
    entries = JSON.parse(storage.getItem(CART_KEY));
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
    return [];
  }
  if (!Array.isArray(entries)) return [];

  const watchesById = watches && new Map(watches.map((watch) => [watch.id, watch]));
  return normalizeCart(entries, watchesById);
}

export function saveCart(storage, entries) {
  if (entries.length === 0) {
    storage.removeItem(CART_KEY);
  } else {
    storage.setItem(CART_KEY, JSON.stringify(entries));
  }
  globalThis.window?.dispatchEvent(new Event(CART_CHANGE_EVENT));
}

export function setQuantity(entries, id, quantity, strapId) {
  if (!Number.isSafeInteger(quantity) || quantity < 0 || quantity > MAX_QUANTITY) {
    throw new RangeError(`Количество должно быть от 0 до ${MAX_QUANTITY}.`);
  }
  const index = entries.findIndex((entry) => entry.id === id && entry.strapId === strapId);
  const updated = [...entries];
  if (index >= 0) {
    if (quantity === 0) updated.splice(index, 1);
    else updated[index] = makeEntry(id, quantity, strapId);
  } else if (quantity > 0) {
    updated.push(makeEntry(id, quantity, strapId));
  }
  return updated;
}

export function getCartItems(entries, watches) {
  const watchesById = new Map(watches.map((watch) => [watch.id, watch]));
  return normalizeCart(entries, watchesById).flatMap(({ id, quantity, strapId }) => {
    const watch = watchesById.get(id);
    if (!watch) return [];
    const options = getTryOn(watch);
    const strap = options ? selectStrap(options, strapId) : undefined;
    return [{ watch, strap, quantity, subtotal: watch.price * quantity }];
  });
}

export function getTotal(items) {
  return items.reduce((total, item) => total + item.subtotal, 0);
}
