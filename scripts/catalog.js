import { findWatch, productUrl } from "./product-route.mjs";

const grid = document.querySelector("#catalog-grid");
const mechanism = document.querySelector("#mechanism");
const mechanismToggle = document.querySelector("#mechanism-toggle");

mechanismToggle?.addEventListener("click", () => {
  const exploded = mechanism.classList.toggle("is-exploded");
  mechanismToggle.setAttribute("aria-pressed", String(exploded));
});

function formatPrice(watch) {
  return new Intl.NumberFormat("ru-BY", {
    style: "currency",
    currency: watch.currency,
    currencyDisplay: "code",
    maximumFractionDigits: 0,
  }).format(watch.price);
}

function createCard(watch, template) {
  const card = template.content.cloneNode(true);
  card.querySelector(".watch-illustration").dataset.style = watch.illustration;
  card.querySelector(".watch-brand").textContent = watch.brand;
  card.querySelector(".watch-name").textContent = watch.name;
  card.querySelector(".watch-summary").textContent = `${watch.size} · ${watch.winding}`;
  card.querySelector(".watch-price").textContent = formatPrice(watch);
  const link = card.querySelector(".watch-open");
  link.href = productUrl(watch.id);
  link.setAttribute("aria-label", `Подробнее о ${watch.brand} ${watch.name}`);
  return card;
}

function showCatalog(watches, status) {
  const filters = document.querySelector("#catalog-filters");
  const brandFilter = document.querySelector("#brand");
  const search = document.querySelector("#query");
  const template = document.querySelector("#watch-template");

  const brands = [...new Set(watches.map((watch) => watch.brand))].sort();
  for (const brand of brands) {
    brandFilter.add(new Option(brand, brand));
  }

  function renderCatalog() {
    const query = search.value.trim().toLocaleLowerCase("ru");
    const matchingWatches = watches.filter((watch) => {
      const searchableText = `${watch.brand} ${watch.name} ${watch.reference}`.toLocaleLowerCase("ru");
      return (!brandFilter.value || watch.brand === brandFilter.value) && searchableText.includes(query);
    });

    grid.replaceChildren(...matchingWatches.map((watch) => createCard(watch, template)));
    status.textContent = matchingWatches.length
      ? `Моделей в подборке: ${matchingWatches.length}`
      : "Модели не найдены. Измените запрос или сбросьте фильтры.";
  }

  filters.addEventListener("submit", (event) => event.preventDefault());
  filters.addEventListener("input", renderCatalog);
  filters.addEventListener("reset", () => requestAnimationFrame(renderCatalog));
  renderCatalog();
  filters.hidden = false;
}

function showProduct(watches, status) {
  const watch = findWatch(watches, window.location.search);
  if (!watch) {
    status.textContent = "Модель не найдена. Выберите часы в коллекции.";
    return;
  }

  const product = document.querySelector("#product-details");
  document.title = `${watch.brand} ${watch.name} — Clock Shop`;
  product.querySelector(".watch-illustration").dataset.style = watch.illustration;
  product.querySelector("#watch-brand").textContent = watch.brand;
  product.querySelector("#watch-title").textContent = watch.name;
  product.querySelector("#watch-price").textContent = formatPrice(watch);
  product.querySelector("#watch-source").href = watch.source;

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

  product.hidden = false;
  status.hidden = true;
}

async function loadWatches() {
  const status = document.querySelector(grid ? "#catalog-status" : "#product-status");
  try {
    const response = await fetch("data/watches.json");
    if (!response.ok) {
      throw new Error(`Ошибка загрузки каталога: ${response.status}`);
    }

    const watches = await response.json();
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
