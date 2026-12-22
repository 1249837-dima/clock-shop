export const SHOP_UPDATE = "clockshop:shop-update";
export const SHOP_SYNC = "clockshop:shop-sync";

export async function api(endpoint, value) {
  const response = await fetch(`/api/${endpoint}`, value === undefined ? undefined : {
    method: "POST",
    headers: {"Content-Type":"application/json"},
    body: JSON.stringify(value),
  });
  const result = await response.json();
  if (!response.ok) {
    const error = new Error(result.error);
    error.status = response.status;
    throw error;
  }
  return result;
}

export function accountUrl(next = location.pathname + location.search + location.hash) {
  return `profile.html?${new URLSearchParams({next})}`;
}

export function returnPath(search) {
  const next = new URLSearchParams(search).get("next");
  if (next && /^\/(?:index|catalog|product|cart|checkout|wardrobe|movement|about)\.html(?:[?#][^\\]*)?$/.test(next)) return next;
  return "/catalog.html";
}

export function notifyShop() {
  window.dispatchEvent(new Event(SHOP_UPDATE));
  try {
    localStorage.setItem(SHOP_SYNC, `${Date.now()}:${Math.random()}`);
  } catch {
    // The current page updates even if browser storage is disabled.
  }
}

export function watchShop(callback) {
  window.addEventListener(SHOP_UPDATE, callback);
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) callback();
  });
  window.addEventListener("storage", (event) => {
    if (event.key === SHOP_SYNC) callback();
  });
}
