import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { getTryOn } from "../scripts/try-on-state.mjs";
import { getCartItems, getTotal } from "../scripts/cart-state.mjs";

const watches = JSON.parse(await readFile(new URL("../data/watches.json", import.meta.url), "utf8"));

test("базовая комплектация и все сменные ремешки сохраняются отдельными позициями", () => {
  assert.ok(watches.some(w => w.tryOn));
  for (const watch of watches) {
    if (!watch.tryOn) {
      const [item] = getCartItems([{id:watch.id, strapId:"navy", quantity:1}], watches);
      assert.equal(item.strap, undefined);
      continue;
    }
    const { straps, defaultStrap } = getTryOn(watch);
    for (const variant of straps.filter(s => s.id !== defaultStrap)) {
      assert.match(variant.source, /^https:\/\//);
      assert.ok(!variant.preview.includes("/nato-") || variant.head);
    }
    assert.equal(straps.find(s => s.id === defaultStrap).preview, watch.photos[0].src);
    const entries = straps.map(({ id }) => ({ id: watch.id, strapId: id, quantity: 1 }));
    entries.push({ id: watch.id, quantity: 1 });
    const items = getCartItems(entries, watches);
    assert.deepEqual(items.map(item => item.strap.id), straps.map(s => s.id));
    assert.equal(items.find(item => item.strap.id === defaultStrap).quantity, 2);
    assert.equal(getTotal(items), entries.length * watch.price);
  }
});

test("конфигуратор отклоняет повторный идентификатор и внешний путь к миниатюре", () => {
  const watch = watches.find(w => w.tryOn?.model === "strap-options");
  for (const patch of [{id: "standard"}, {request:true}, {example:"other"}, {head:"assets/watches/wrong-head.png"}, {preview: "https://example.org/a.png"}]) {
    const copy = structuredClone(watch);
    Object.assign(copy.tryOn.straps[1], patch);
    assert.equal(getTryOn(copy), null);
  }
});
