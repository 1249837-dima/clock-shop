import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { findWatch, productUrl } from "../scripts/product-route.mjs";

const catalog = new URL("../data/watches.json", import.meta.url);
const watches = JSON.parse(await readFile(catalog, "utf8"));

test("ссылка каждой карточки открывает соответствующую модель", () => {
  for (const watch of watches) {
    const url = new URL(productUrl(watch.id), "http://localhost/");
    assert.equal(url.pathname, "/product.html");
    assert.equal(findWatch(watches, url.search), watch);
  }
});

test("неизвестный или пустой ID не выбирает товар", () => {
  for (const query of ["?id=unknown", "?id=", "", "?brand=Longines"]) {
    assert.equal(findWatch(watches, query), undefined);
  }
});

test("спецсимволы в ID не меняют параметры ссылки", () => {
  const watch = { id: "пример & коллекция" };
  const url = new URL(productUrl(watch.id), "http://localhost/");
  assert.equal(findWatch([watch], url.search), watch);
});
