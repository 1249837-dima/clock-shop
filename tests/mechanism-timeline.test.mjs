import assert from "node:assert/strict";
import test from "node:test";
import { introProgress, mechanismFrame, scrollProgress } from "../scripts/mechanism-timeline.mjs";

test("автопоказ раскрывает часы один раз, удерживает кадр и возвращается к началу", () => {
  assert.equal(introProgress(0), 0);
  assert.equal(introProgress(850), 0.5);
  assert.equal(introProgress(1700), 1);
  assert.equal(introProgress(2200), 1);
  assert.equal(introProgress(2800), 0.5);
  assert.ok(introProgress(3399) < 0.01);
  assert.equal(introProgress(3400), null);
});

test("прокрутка ограничена началом и концом закреплённой сцены", () => {
  assert.equal(scrollProgress(200, 1500, 600), 0);
  assert.equal(scrollProgress(-450, 1500, 600), 0.5);
  assert.equal(scrollProgress(-900, 1500, 600), 1);
  assert.equal(scrollProgress(-1400, 1500, 600), 1);
  assert.equal(scrollProgress(-20, 600, 600), 0);
});

test("детали раскрываются в порядке стекло, безель, стрелки, циферблат, механизм", () => {
  const initial = mechanismFrame(0.15);
  assert.ok(Object.values(initial.parts).every((fraction) => fraction === 0));
  assert.equal(initial.phase, 1);
  assert.ok(mechanismFrame(0.20).parts.glass > 0);
  assert.equal(mechanismFrame(0.20).parts.bezel, 0);
  assert.equal(mechanismFrame(0.40).parts.bezel, 1);
  assert.equal(mechanismFrame(0.47).parts.dial, 0);
  assert.ok(mechanismFrame(0.47).parts.hands > 0);
  assert.ok(mechanismFrame(0.71).parts.movement > 0);
  const final = mechanismFrame(1);
  assert.ok(Object.values(final.parts).every((fraction) => fraction === 1));
  assert.equal(final.phase, 3);
});

test("обратная прокрутка возвращает те же промежуточные кадры", () => {
  const stops = [0, -180, -400, -650, -1000];
  const frameAt = (top) => mechanismFrame(scrollProgress(top, 1500, 600));
  const forward = stops.map(frameAt);
  const backward = [...stops].reverse().map(frameAt);
  assert.deepEqual(backward, forward.reverse());
  assert.deepEqual([0, 0.15, 0.40, 0.70].map((progress) => mechanismFrame(progress).phase), [0, 1, 2, 3]);
});
