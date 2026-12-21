import assert from "node:assert/strict";
import test from "node:test";
import { Vector3 } from "../scripts/three/three.module.min.js";
import { createSantos, wristClearance } from "../scripts/santos-model.mjs";
import { getWristVideo } from "../scripts/wrist-video.mjs";

test("корпус Cartier и оба ремешка остаются снаружи запястья", () => {
  const { root, caseAssembly, straps } = createSantos(null);
  root.updateMatrixWorld(true);
  const triangle = [new Vector3(), new Vector3(), new Vector3()];
  const probe = new Vector3();

  for (const [name, group] of Object.entries({ case: caseAssembly, ...straps })) {
    let clearance = Infinity;
    group.traverse((mesh) => {
      if (!mesh.isMesh) return;
      const positions = mesh.geometry.getAttribute("position");
      const indices = mesh.geometry.index;
      for (let i = 0; i < (indices?.count ?? positions.count); i += 3) {
        triangle.forEach((point, offset) => {
          point.fromBufferAttribute(positions, indices ? indices.getX(i + offset) : i + offset)
            .applyMatrix4(mesh.matrixWorld);
        });
        for (const [a, b, c] of [[1, 0, 0], [0, 1, 0], [0, 0, 1], [1 / 3, 1 / 3, 1 / 3],
          [0.5, 0.5, 0], [0, 0.5, 0.5], [0.5, 0, 0.5]]) {
          probe.copy(triangle[0]).multiplyScalar(a).addScaledVector(triangle[1], b).addScaledVector(triangle[2], c);
          clearance = Math.min(clearance, wristClearance(probe));
        }
      }
    });
    assert.ok(clearance > 0, `${name}: пересечение с запястьем (${clearance.toFixed(4)})`);
  }
});

test("видеоплеер принимает только публичный адрес издателя", () => {
  const wristVideo = {
    player: "https://embed.vhx.tv/videos/2770869",
    source: "https://watch.the1916company.com/videos/cartier-santos-de-cartier-medium-wssa0029",
    author: "The 1916 Company",
  };
  assert.deepEqual(getWristVideo({ wristVideo }), wristVideo);
  assert.equal(getWristVideo({ wristVideo: { ...wristVideo, player: "https://embed.vhx.tv.invalid/videos/2770869" } }), null);
});
