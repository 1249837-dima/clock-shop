export const MAX_QUANTITY = 99;
export const CART_KEY = "clock-shop-cart";
export const CART_CHANGE_EVENT = "clockshop:cart-change";

export function readCart(storage) {
  let entries;
  try {
    entries = JSON.parse(storage.getItem(CART_KEY));
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
    return [];
  }
  if (!Array.isArray(entries)) return [];

  const quantities = new Map();
  for (const entry of entries) {
    if (typeof entry?.id === "string" && entry.id &&
        Number.isSafeInteger(entry.quantity) && entry.quantity > 0) {
      const quantity = (quantities.get(entry.id) ?? 0) + entry.quantity;
      quantities.set(entry.id, Math.min(quantity, MAX_QUANTITY));
    }
  }
  return Array.from(quantities, ([id, quantity]) => ({ id, quantity }));
}

export function saveCart(storage, entries) {
  if (entries.length === 0) {
    storage.removeItem(CART_KEY);
  } else {
    storage.setItem(CART_KEY, JSON.stringify(entries));
  }
  globalThis.window?.dispatchEvent(new Event(CART_CHANGE_EVENT));
}

export function setQuantity(entries, id, quantity) {
  if (!Number.isSafeInteger(quantity) || quantity < 0 || quantity > MAX_QUANTITY) {
    throw new RangeError(`Количество должно быть от 0 до ${MAX_QUANTITY}.`);
  }
  const index = entries.findIndex((entry) => entry.id === id);
  const updated = [...entries];
  if (index >= 0) {
    if (quantity === 0) updated.splice(index, 1);
    else updated[index] = { id, quantity };
  } else if (quantity > 0) {
    updated.push({ id, quantity });
  }
  return updated;
}

export function getCartItems(entries, watches) {
  const watchesById = new Map(watches.map((watch) => [watch.id, watch]));
  return entries.flatMap(({ id, quantity }) => {
    const watch = watchesById.get(id);
    return watch ? [{ watch, quantity, subtotal: watch.price * quantity }] : [];
  });
}

export function getTotal(items) {
  return items.reduce((total, item) => total + item.subtotal, 0);
}
