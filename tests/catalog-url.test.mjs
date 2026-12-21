import assert from "node:assert/strict";
import test from "node:test";
import { collectionUrl, readCatalogFilters, updateCatalogAddress, writeCatalogFilters } from "../scripts/catalog-url.mjs";
import { productUrl } from "../scripts/product-route.mjs";

test("карточка возвращает в ту же подборку и передаёт ID для фокуса", () => {
  const filters = readCatalogFilters("?brand=Cartier&query=WSSA0029&min=25900&max=28500&sort=price-desc");
  const product = new URL(productUrl("cartier-santos-medium", writeCatalogFilters(filters)), "https://shop.example/");
  const back = new URL(collectionUrl(product.search, "cartier-santos-medium"), product);
  assert.deepEqual(readCatalogFilters(back.search), filters);
  assert.equal(back.hash, "#collection");
  assert.equal(back.searchParams.get("watch"), "cartier-santos-medium");
  assert.equal(back.searchParams.has("id"), false);
});

test("сброс убирает параметры фильтров, а посторонние параметры остаются на той же странице", () => {
  const url = new URL("https://shop.example/?brand=Cartier&min=3&watch=selected&other=keep#collection");
  assert.equal(updateCatalogAddress(url, readCatalogFilters("")).href, "https://shop.example/?other=keep#collection");
});

test("некорректный диапазон, неизвестная сортировка и внешние ссылки не передаются", () => {
  assert.equal(collectionUrl("?query=Datejust&min=500&max=100&sort=random&next=https://example.com"), "catalog.html?query=Datejust#collection");
});
