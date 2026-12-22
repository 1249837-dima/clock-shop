import assert from "node:assert/strict";
import test from "node:test";
import {assemblyAt,introAt,follow} from "../scripts/assembly-motion.mjs";

test("Один автоматический цикл с удержанием разбора",()=>{
  assert.equal(introAt(0),0);
  assert.equal(introAt(2200),.5);
  assert.equal(introAt(4600),1);
  assert.equal(introAt(6300),.5);
  assert.equal(introAt(7600),0);
});
test("Весь ремешок и стекло помещаются в кадр на протяжении хода",()=>{
  for (let i=0;i<=1000;i++) {
    const a=assemblyAt(i/1000);
    assert.ok(a.glass<a.bezel && a.bezel<a.dial && a.dial<a.movement);
    assert.ok((a.center-a.glass+150)*a.zoom < 887);
    assert.ok((1764-a.center)*a.zoom < 887);
    assert.ok(430*a.zoom < 630);
  }
});
test("Переход от вступления к прокрутке не перескакивает через цель",()=>{
  let t=.9;
  for(let i=0;i<100;i++){
    const next=follow(t,.2,16);
    assert.ok(next<=t && next>=.2 && t-next<.1);
    t=next;
  }
  assert.equal(t,.2);
});

test("На экранах разной формы часы заполняют доступную высоту и не обрезаются",()=>{
  for (const [width,height] of [[350,340],[720,590],[960,650],[610,740]]) {
    const first=assemblyAt(0,width,height);
    assert.ok(820*first.zoom>height*.9);
    for(let i=0;i<=100;i++){
      const a=assemblyAt(i/100,width,height);
      assert.ok((a.center-a.glass+150)*a.zoom < width/2);
      assert.ok((1764-a.center)*a.zoom < width/2);
      assert.ok(430*a.zoom < height/2);
    }
  }
});
