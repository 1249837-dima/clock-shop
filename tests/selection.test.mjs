import test from "node:test";
import assert from "node:assert/strict";
import {validIds,shareUrl} from "../scripts/selection.mjs";

const watches = ["a","b","c","d"].map(id=>({id}));

test("Подборка сохраняет порядок и принимает до трёх известных моделей", () => {
  assert.deepEqual(validIds(["b","x","b","a","c","d"], watches),["b","a","c"]);
  assert.deepEqual(validIds("a,b", watches),[]);
  assert.deepEqual(validIds(null, watches),[]);
});

test("Ссылка содержит только выбранные модели", () => {
  const url = new URL(shareUrl("https://example.test/shop/product.html?id=a&query=foo#details",["b","a"]));
  assert.equal(url.pathname,"/shop/catalog.html");
  assert.deepEqual([...url.searchParams],[["compare","b,a"]]);
  assert.equal(url.hash,"");
});
