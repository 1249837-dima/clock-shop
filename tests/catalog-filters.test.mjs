import assert from "node:assert/strict";
import { test } from "node:test";
import { filterWatches, readPriceRange } from "../scripts/catalog-filters.mjs";

const watches = [
  { brand: "Rolex", name: "Datejust", reference: "126200", price: 28500 },
  { brand: "Omega", name: "Speedmaster", reference: "3861", price: 25900 },
  { brand: "Cartier", name: "Santos", reference: "WSSA0029", price: 27900 },
];

test("пустые границы открывают весь диапазон", () => {
  assert.deepEqual(readPriceRange("", ""), { min: 0, max: Infinity, error: "" });
});

test("отрицательные, дробные и перевёрнутые диапазоны отклоняются", () => {
  for (const [min, max] of [["-1", ""], ["", "1.5"], ["30000", "20000"], ["1e20", ""]]) {
    assert.notEqual(readPriceRange(min, max).error, "");
  }
});

test("границы цены включены, равные границы выбирают одну цену", () => {
  assert.deepEqual(filterWatches(watches, { min: 25900, max: 28500 }), watches);
  assert.deepEqual(filterWatches(watches, { min: 27900, max: 27900 }), [watches[2]]);
});

test("бренд, поиск и цена применяются одновременно", () => {
  assert.deepEqual(filterWatches(watches, { brand: "Cartier", query: "wssa0029", max: 27900 }), [watches[2]]);
  assert.deepEqual(filterWatches(watches, { brand: "Cartier", query: "Datejust", max: 27900 }), []);
});

test("сортировка в обоих направлениях сохраняет исходный массив", () => {
  assert.deepEqual(filterWatches(watches, { sort: "price-asc" }).map(w => w.price), [25900, 27900, 28500]);
  assert.deepEqual(filterWatches(watches, { sort: "price-desc" }).map(w => w.price), [28500, 27900, 25900]);
  assert.deepEqual(watches.map(w => w.price), [28500, 25900, 27900]);
});