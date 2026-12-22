import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { getWristVideo } from "../scripts/wrist-video.mjs";

test("видеоплеер принимает только публичный адрес издателя", async () => {
  const watches = JSON.parse(await readFile(new URL("../data/watches.json", import.meta.url), "utf8"));
  const cartier = watches.find(({ id }) => id === "cartier-santos-medium");
  assert.deepEqual(getWristVideo(cartier), cartier.wristVideo);
  assert.equal(getWristVideo({ wristVideo: { ...cartier.wristVideo, player: "https://embed.vhx.tv.invalid/videos/2770869" } }), null);
});
