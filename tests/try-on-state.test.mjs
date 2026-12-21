import test from "node:test";
import assert from "node:assert/strict";
import { getTryOn, selectStrap } from "../scripts/try-on-state.mjs";

const steel = { id: "steel", label: "Стальной браслет", preview: "assets/santos-steel.webp" };
const leather = { id: "leather", label: "Кожаный ремешок", preview: "assets/santos-leather.webp" };
const tryOn = { model: "santos-medium", defaultStrap: "steel", straps: [steel, leather] };

test("примерка восстанавливает известный вариант и возвращает основной для старого значения", () => {
  const options = getTryOn({ tryOn });
  assert.equal(selectStrap(options, "leather"), leather);
  assert.equal(selectStrap(options, "obsolete"), steel);
  assert.equal(getTryOn({}), null);
});

test("примерка отклоняет несовместимую модель, повторы и некорректные пути", () => {
  for (const changes of [
    { model: "unknown" },
    { defaultStrap: "unknown" },
    { straps: [steel, steel] },
    { straps: [steel, { ...leather, preview: steel.preview }] },
    { straps: [steel, { ...leather, preview: "../santos-leather.webp" }] },
  ]) {
    assert.equal(getTryOn({ tryOn: { ...tryOn, ...changes } }), null);
  }
});
