import { readPriceRange } from "./catalog-filters.mjs";

const filterKeys = ["brand", "query", "min", "max", "sort"];
const sortOptions = new Set(["price-asc", "price-desc"]);

export function readCatalogFilters(search) {
  const query = new URLSearchParams(search);
  const min = query.get("min") ?? "";
  const max = query.get("max") ?? "";
  const range = readPriceRange(min, max);
  const sort = query.get("sort");
  return {
    brand: query.get("brand")?.trim() ?? "",
    query: query.get("query")?.trim() ?? "",
    min: !range.error && min.trim() ? String(range.min) : "",
    max: !range.error && max.trim() ? String(range.max) : "",
    sort: sortOptions.has(sort) ? sort : "",
  };
}

export function writeCatalogFilters(filters) {
  return new URLSearchParams(filterKeys.flatMap((key) => filters[key] ? [[key, filters[key]]] : []));
}

export function collectionUrl(search, focusId) {
  const params = writeCatalogFilters(readCatalogFilters(search));
  if (focusId) params.set("watch", focusId);
  const query = params.toString();
  return `catalog.html${query ? `?${query}` : ""}#collection`;
}

export function updateCatalogAddress(url, filters) {
  for (const key of [...filterKeys, "watch"]) url.searchParams.delete(key);
  for (const [key, value] of writeCatalogFilters(filters)) url.searchParams.set(key, value);
  return url;
}
