import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { rank, pairings, weeklyPair } from "../scripts/wardrobe-match.mjs";
const watches = JSON.parse(readFileSync(new URL("../data/watches.json",import.meta.url),"utf8"));

test("каждая модель имеет рекомендацию по стилю",()=>{
  assert.equal(rank(watches,{}).length,watches.length);
  for (const w of watches) assert.ok(pairings[w.id]?.[1].length > 20);
});

test("подбор учитывает ширину Cartier, дробные размеры и неизвестный размер",()=>{
  const small = rank(watches,{size:"small"});
  assert.ok(small.some(m=>m.watch.id==="cartier-santos-medium"));
  assert.ok(small.every(m=>parseFloat(m.watch.size.replace(",","."))<=36));
  assert.ok(rank(watches,{size:"large"}).some(m=>m.watch.size==="43,5 мм"));
  for (const size of ["small","medium","large"])
    assert.ok(!rank(watches,{size}).some(m=>m.watch.id==="tissot-pr516-gl"));
});

test("бюджет строго ограничен, совпадение двух образов важнее цены",()=>{
  const options = {budget:"27900",looks:["suit","city"]};
  const rows = rank(watches,options);
  assert.ok(rows.every(m=>m.watch.price<=27900 && m.fit.length));
  assert.ok(rows.some(m=>m.watch.price===27900));
  assert.equal(rows[0].fit.length,2);
  assert.deepEqual(rank(watches,{budget:"0"}),[]);
  assert.deepEqual(rank(watches,{budget:"1000"}),[]);
});

test("пара на неделю использует общий бюджет и разные образы",()=>{
  const looks = ["suit","sport"];
  const matches = rank(watches,{looks});
  const pair = weeklyPair(matches,looks,"20000");
  assert.ok(pair.total<=20000);
  assert.notEqual(pair.items[0].watch.id,pair.items[1].watch.id);
  assert.notEqual(pair.items[0].look,pair.items[1].look);
  assert.equal(weeklyPair(matches,looks,"5000"),null);
  assert.equal(weeklyPair(matches,["suit"],""),null);
});
