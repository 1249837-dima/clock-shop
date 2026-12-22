import { selection } from "./selection.mjs";
import { filterWatches, readPriceRange } from "./catalog-filters.mjs";
import { collectionUrl, readCatalogFilters, updateCatalogAddress, writeCatalogFilters } from "./catalog-url.mjs";
import { accountUrl, api, notifyShop, watchShop } from "./account-client.mjs";
import { collectionView } from "./collection-view.mjs";
import { pairings } from "./wardrobe-match.mjs";
import { findWatch, productUrl } from "./product-route.mjs";
import { connectProductFilm, connectStrapSelection } from "./product-options.mjs";
import { fetchWatches, formatByn } from "./shop-data.mjs";
import { showCardMedia, showProductMedia } from "./watch-media.mjs";

const grid = document.querySelector("#catalog-grid");

function createCard(watch, template, params, picks) {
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
  card.querySelector(".watch-card").append(picks.control(watch));
  return card;
}

function showCatalog(watches, status) {
  const picks = selection(watches);
  const view = collectionView(grid,picks,(watch,params)=>createCard(watch,document.querySelector("#watch-template"),params,picks));
  const modes = document.createElement("div");
  modes.className = "grid-modes";
  modes.setAttribute("role","group");
  modes.setAttribute("aria-label","Размер карточек");
  const chips = document.createElement("div");
  chips.className = "filter-chips";
  status.before(chips);
  status.after(modes);
  function setMode(compact) {
    grid.classList.toggle("compact",compact);
    [...modes.children].forEach((btn,i) => btn.setAttribute("aria-pressed", String(Boolean(i) === compact)));
    try { localStorage.setItem("clockshop.compact",String(compact)); } catch {}
  }
  for (const label of ["Крупно","Компактно"]) {
    const btn = document.createElement("button");
    btn.textContent = label;
    btn.onclick = () => {
      if (btn.getAttribute("aria-pressed") === "true") return;
      view.updateLayout(()=>setMode(label === "Компактно"));
    };
    modes.append(btn);
  }
  let compact = false;
  try { compact = localStorage.getItem("clockshop.compact") === "true"; } catch {}
  setMode(compact);
  const filters = document.querySelector("#catalog-filters");
  const toggle = document.createElement("button");
  toggle.className = "filter-toggle";
  toggle.type = "button";
  toggle.setAttribute("aria-expanded","false");
  toggle.onclick = () => {
    toggle.setAttribute("aria-expanded",String(filters.classList.toggle("expanded")));
  };
  filters.querySelector('label[for="query"]').after(toggle);
  const brandFilter = document.querySelector("#brand");
  const search = document.querySelector("#query");
  const minPrice = document.querySelector("#price-min");
  const maxPrice = document.querySelector("#price-max");
  const sort = document.querySelector("#catalog-sort");
  const priceError = document.querySelector("#price-error");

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
    chips.replaceChildren();
    for (const field of [brandFilter,search,minPrice,maxPrice,sort]) {
      if (!field.value.trim()) continue;
      const chip = document.createElement("button");
      const label = field === sort ? sort.selectedOptions[0].textContent :
        field === minPrice ? "От " + field.value + " BYN" :
        field === maxPrice ? "До " + field.value + " BYN" : field.value.trim();
      chip.textContent = label + " ×";
      chip.setAttribute("aria-label","Убрать фильтр " + label);
      chip.onclick = () => { field.value = ""; renderCatalog(); (field.getClientRects().length ? field : toggle).focus(); };
      chips.append(chip);
    }
    const count = [brandFilter,minPrice,maxPrice,sort].filter(field => field.value).length;
    toggle.textContent = "Фильтры" + (count ? " · " + count : "");
    const url = updateCatalogAddress(new URL(location.href), state);
    if (url.href !== location.href) history.replaceState(history.state, "", url);

    if (error) {
      view.render([],new URLSearchParams());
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
    view.render(matchingWatches,params);
    picks.refresh();

    status.textContent = matchingWatches.length
      ? `Найдено моделей: ${matchingWatches.length}`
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
  const from = new URLSearchParams(location.search).get("from");
  const returnId = watches.some((item) => item.id === from) ? from : watch?.id;
  for (const link of document.querySelectorAll('a[href="catalog.html#collection"]')) {
    link.href = collectionUrl(location.search, returnId);
  }
  if (!watch) {
    status.textContent = "Модель не найдена. Выберите часы в коллекции.";
    return;
  }

  const source = new URLSearchParams(location.search);
  if (source.get("origin") === "wardrobe") {
    const back = document.querySelector(".product-back");
    source.set("id",returnId);
    source.delete("from");
    source.delete("origin");
    source.delete("strap");
    back.href = "wardrobe.html?" + source;
    back.lastChild.textContent = " К подбору";
  }
  const product = document.querySelector("#product-details");
  document.title = `${watch.brand} ${watch.name} — Clock Shop`;
  const picks = selection(watches);
  product.querySelector(".product-media").append(picks.control(watch));
  picks.refresh();
  const showPhoto = showProductMedia(product, watch);
  const selectedStrap = connectStrapSelection(product, watch, showPhoto);
  connectProductFilm(product, watch);
  product.querySelector("#watch-brand").textContent = watch.brand;
  product.querySelector("#watch-title").textContent = watch.name;
  const reference = document.querySelector("[data-current-reference]");
  reference.textContent = `${watch.brand} / ${watch.reference}`;
  reference.hidden = false;
  product.querySelector("#watch-detail-reference").textContent = watch.reference;
  product.querySelector("#watch-summary").textContent = `${watch.size} · ${watch.caseMaterial}`;
  product.querySelector("#watch-winding").textContent = selectedStrap ? watch.winding : [watch.winding, watch.strap].join(" · ");
  product.querySelector("#watch-price").textContent = formatByn(watch.price);

  const note = product.querySelector(".styling-note");
  if (pairings[watch.id]) {
    const [tags,tip] = pairings[watch.id];
    note.querySelector("p").textContent=tip;
    note.querySelector("a").href="wardrobe.html?look="+tags.split(" ")[0];
    note.hidden=false;
  }
  const specs = product.querySelector("#watch-specs");
  for (const [label, value] of [
    ["Референс", watch.reference],
    [watch.sizeLabel, watch.size],
    ["Механизм", watch.winding],
    ["Корпус", watch.caseMaterial],
    ["Базовая комплектация", watch.strap],
  ]) {
    const term = document.createElement("dt");
    const description = document.createElement("dd");
    term.textContent = label;
    description.textContent = value;
    specs.append(term, description);
  }

  connectPurchase(watch, selectedStrap);
  showRelatedWatches(product, watch, watches);
  product.hidden = false;
  status.hidden = true;
}

function showRelatedWatches(product, watch, watches) {
  const others = watches.filter((item) => item.brand === watch.brand && item.id !== watch.id);
  const similar = watches
    .filter((item) => item.brand !== watch.brand)
    .sort((a, b) => Math.abs(a.price - watch.price) - Math.abs(b.price - watch.price));
  if (!similar.length) return;

  const section = product.querySelector("[data-related]");
  const list = section.querySelector("[data-related-list]");
  const source = new URLSearchParams(location.search);
  const params = source.get("origin") === "wardrobe" ? source : writeCatalogFilters(readCatalogFilters(location.search));
  params.delete("strap");
  const from = new URLSearchParams(location.search).get("from");
  params.set("from", watches.some((item) => item.id === from) ? from : watch.id);
  section.querySelector("h2").textContent = "Близкие по цене";
  section.querySelector("[data-related-catalog]").href = "catalog.html#collection";

  if (others.length) {
    const strip = product.querySelector(".model-strip");
    const title = document.createElement("span");
    title.textContent = "Другие модели " + watch.brand;
    strip.append(title);
    for (const item of others.slice(0, 4)) {
      const link = document.createElement("a");
      link.href = productUrl(item.id, params);
      link.title = item.name + " · " + item.reference;
      link.setAttribute("aria-label", link.title);
      const photo = item.photos?.[0];
      if (photo) {
        const image = new Image(60, 74);
        image.alt = "";
        image.src = photo.src;
        link.append(image);
      } else link.textContent = item.reference;
      strip.append(link);
    }
    const all = document.createElement("a");
    all.href = "catalog.html?" + new URLSearchParams({ brand: watch.brand }) + "#collection";
    all.textContent = "Все";
    all.setAttribute("aria-label", "Все модели " + watch.brand);
    strip.append(all);
    strip.hidden = false;
  }

  for (const item of similar.slice(0, 4)) {
    const row = document.createElement("li");
    const link = document.createElement("a");
    link.href = productUrl(item.id, params);
    const figure = document.createElement("figure");
    showCardMedia(figure, item);
    figure.querySelector("img")?.setAttribute("alt", "");
    const name = document.createElement("span");
    name.textContent = `${item.brand} ${item.name}`;
    const reference = document.createElement("small");
    reference.textContent = item.reference;
    const price = document.createElement("strong");
    price.textContent = formatByn(item.price);
    link.append(figure, name, reference, price);
    row.append(link);
    list.append(row);
  }
  section.hidden = false;
}

function connectPurchase(watch, selectedStrap) {
  const purchase = document.querySelector("#product-purchase");
  if (!purchase) return;

  const button = purchase.querySelector("#add-to-cart");
  const status = purchase.querySelector("#product-cart-status");
  const cartLink = purchase.querySelector(".product-cart-link");
  const label = button.querySelector("[data-purchase-label]");
  let busy = false;
  let email;
  let revision = 0;
  async function update() {
    const request = ++revision;
    const strap = selectedStrap?.();
    try {
      const session = await api("session");
      if (request !== revision) return;
      email = session.email;
      label.textContent = email ? "Добавить в корзину" : "Войти для покупки";
      const entries = email ? (await api("cart")).entries : [];
      if (request !== revision) return;
      const line = entries.find((item) => item.id === watch.id && item.strapId === strap?.id);
      cartLink.hidden = !entries.length;
      status.textContent = line
        ? ["В корзине", strap?.label, line.quantity + " шт."].filter(Boolean).join(" · ")
        : "";
    } catch (error) {
      if (request !== revision) return;
      cartLink.hidden = true;
      if (error.status === 401) {
        email = null;
        label.textContent = "Войти для покупки";
      }
      status.textContent = "Не удалось обновить корзину.";
    }
  }
  purchase.addEventListener("change", update);
  button.addEventListener("click", async () => {
    if (busy) return;
    if (!email) {
      location.assign(accountUrl());
      return;
    }
    ++revision;
    busy = button.disabled = true;
    try {
      const strap = selectedStrap?.();
      await api("cart",{action:"add",id:watch.id,strapId:strap?.id});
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
