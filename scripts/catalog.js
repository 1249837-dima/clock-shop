import { filterWatches, readPriceRange } from "./catalog-filters.mjs";
import { collectionUrl, readCatalogFilters, updateCatalogAddress, writeCatalogFilters } from "./catalog-url.mjs";
import { accountUrl, api, notifyShop, watchShop } from "./account-client.mjs";
import { revealItems } from "./site-navigation.mjs";
import { findWatch, productUrl } from "./product-route.mjs";
import { connectTryOn } from "./product-try-on.mjs";
import { fetchWatches, formatByn } from "./shop-data.mjs";
import { showCardMedia, showProductMedia } from "./watch-media.mjs";

const grid = document.querySelector("#catalog-grid");

function createCard(watch, template, params) {
  const card = template.content.cloneNode(true);
  showCardMedia(card.querySelector(".watch-card-media"), watch);
  card.querySelector(".watch-brand").textContent = watch.brand;
  card.querySelector(".watch-name").textContent = watch.name;
  const link = card.querySelector(".watch-open");
  card.querySelector(".watch-summary").textContent = `${watch.size} · ${watch.winding}`;
  card.querySelector(".watch-price").textContent = formatByn(watch.price);
  link.href = productUrl(watch.id, params);
  link.dataset.watchId = watch.id;
  link.setAttribute("aria-label", `${watch.brand} ${watch.name}`);
  return card;
}

function showCatalog(watches, status) {
  const filters = document.querySelector("#catalog-filters");
  const brandFilter = document.querySelector("#brand");
  const search = document.querySelector("#query");
  const minPrice = document.querySelector("#price-min");
  const maxPrice = document.querySelector("#price-max");
  const sort = document.querySelector("#catalog-sort");
  const priceError = document.querySelector("#price-error");
  const template = document.querySelector("#watch-template");

  const brands = [...new Set(watches.map((watch) => watch.brand))].sort();
  for (const brand of brands) {
    brandFilter.add(new Option(brand, brand));
  }

  const initialAddress = new URL(location.href);
  const returningWatch = initialAddress.searchParams.get("watch") ?? history.state?.catalogWatch;

  function restoreFilters() {
    const state = readCatalogFilters(location.search);
    brandFilter.value = brands.includes(state.brand) ? state.brand : "";
    search.value = state.query;
    minPrice.value = state.min;
    maxPrice.value = state.max;
    sort.value = state.sort;
  }

  function restoreWatchFocus(watchId) {
    if (!watchId) return;
    requestAnimationFrame(() => {
      const link = Array.from(grid.querySelectorAll(".watch-open"))
        .find((element) => element.dataset.watchId === watchId);
      if (link) {
        link.focus({ preventScroll: true });
        link.scrollIntoView({ block: "nearest" });
      }
    });
  }

  function renderCatalog() {
    const range = readPriceRange(minPrice.value, maxPrice.value);
    let error = range.error;
    if (minPrice.validity.badInput || maxPrice.validity.badInput) {
      error = "Укажите цену целым числом в BYN.";
    }
    priceError.hidden = !error;
    priceError.textContent = error;
    minPrice.setAttribute("aria-invalid", String(Boolean(error)));
    maxPrice.setAttribute("aria-invalid", String(Boolean(error)));

    const state = {
      brand: brandFilter.value,
      query: search.value.trim(),
      min: error ? "" : minPrice.value,
      max: error ? "" : maxPrice.value,
      sort: sort.value,
    };
    const url = updateCatalogAddress(new URL(location.href), state);
    if (url.href !== location.href) history.replaceState(history.state, "", url);

    if (error) {
      grid.replaceChildren();
      status.textContent = "";
      return;
    }

    const matchingWatches = filterWatches(watches, {
      brand: state.brand,
      query: state.query,
      min: range.min,
      max: range.max,
      sort: state.sort,
    });

    const params = writeCatalogFilters(state);
    grid.replaceChildren(...matchingWatches.map((watch) => createCard(watch, template, params)));
    revealItems(grid);
    status.textContent = matchingWatches.length
      ? `Моделей в подборке: ${matchingWatches.length}`
      : "Модели не найдены. Измените запрос или сбросьте фильтры.";
  }

  filters.addEventListener("submit", (event) => event.preventDefault());
  filters.addEventListener("input", renderCatalog);
  filters.addEventListener("reset", () => {
    history.replaceState({ ...history.state, catalogWatch: null }, "");
    requestAnimationFrame(renderCatalog);
  });
  grid.addEventListener("click", (event) => {
    const link = event.target.closest(".watch-open");
    if (link && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
      history.replaceState({ ...history.state, catalogWatch: link.dataset.watchId }, "");
    }
  });
  window.addEventListener("popstate", () => {
    restoreFilters();
    renderCatalog();
    restoreWatchFocus(history.state?.catalogWatch);
  });
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) restoreWatchFocus(history.state?.catalogWatch);
  });
  restoreFilters();
  renderCatalog();
  filters.hidden = false;
  restoreWatchFocus(returningWatch);
}

function showProduct(watches, status) {
  const watch = findWatch(watches, window.location.search);
  for (const link of document.querySelectorAll('a[href="catalog.html#collection"]')) {
    link.href = collectionUrl(location.search, watch?.id);
  }
  if (!watch) {
    status.textContent = "Модель не найдена. Выберите часы в коллекции.";
    return;
  }

  const product = document.querySelector("#product-details");
  document.title = `${watch.brand} ${watch.name} — Clock Shop`;
  const selectedStrap = connectTryOn(product, watch);
  showProductMedia(product, watch, Boolean(selectedStrap));
  product.querySelector("#watch-brand").textContent = watch.brand;
  product.querySelector("#watch-title").textContent = watch.name;
  product.querySelector("#watch-reference").textContent = `Референс ${watch.reference}`;
  product.querySelector("#watch-detail-reference").textContent = watch.reference;
  product.querySelector("#watch-summary").textContent = `${watch.size} · ${watch.winding}`;
  product.querySelector("#watch-price").textContent = formatByn(watch.price);
  const source = product.querySelector("#watch-source");
  if (source && URL.canParse(watch.source)) {
    const address = new URL(watch.source);
    if (address.protocol === "https:") {
      source.href = address.href;
      source.hidden = false;
    }
  }

  const specs = product.querySelector("#watch-specs");
  for (const [label, value] of [
    ["Референс", watch.reference],
    [watch.sizeLabel, watch.size],
    ["Механизм", watch.winding],
    ["Корпус", watch.caseMaterial],
    ["Браслет или ремешок", watch.strap],
  ]) {
    const term = document.createElement("dt");
    const description = document.createElement("dd");
    term.textContent = label;
    description.textContent = value;
    specs.append(term, description);
  }

  connectPurchase(watch, selectedStrap);
  document.querySelector("[data-specs-link]").hidden = false;
  product.hidden = false;
  status.hidden = true;
}

function connectPurchase(watch, selectedStrap) {
  const purchase = document.querySelector("#product-purchase");
  if (!purchase) return;

  const button = purchase.querySelector("#add-to-cart");
  const status = purchase.querySelector("#product-cart-status");
  const label = button.querySelector("[data-purchase-label]");
  let busy = false;
  let email;
  async function update() {
    try {
      ({email} = await api("session"));
    } catch {
      email = null;
    }
    label.textContent = email ? "Добавить в корзину" : "Войти";
  }
  button.addEventListener("click", async () => {
    if (busy) return;
    if (!email) {
      location.assign(accountUrl());
      return;
    }
    busy = button.disabled = true;
    try {
      const strap = selectedStrap?.();
      const {entries} = await api("cart",{action:"add",id:watch.id,strapId:strap?.id});
      const quantity = entries.find((entry) => entry.id === watch.id && entry.strapId === strap?.id).quantity;
      status.textContent = strap
        ? `Добавлено в корзину. ${strap.label} · ${quantity} шт.`
        : `Добавлено в корзину. ${quantity} шт.`;
      notifyShop();
    } catch (error) {
      if (error.status === 401) location.assign(accountUrl());
      else status.textContent = error.message;
    } finally {
      busy = button.disabled = false;
    }
  });
  button.disabled = true;
  update().finally(() => {button.disabled = false;});
  watchShop(update);
  purchase.hidden = false;
}

async function loadWatches() {
  const status = document.querySelector(grid ? "#catalog-status" : "#product-status");
  try {
    const watches = await fetchWatches();
    if (grid) {
      showCatalog(watches, status);
    } else {
      showProduct(watches, status);
    }
  } catch (error) {
    status.textContent = "Не удалось загрузить данные часов. Обновите страницу или проверьте запуск сайта через HTTP.";
    console.error(error);
  }
}

loadWatches();
