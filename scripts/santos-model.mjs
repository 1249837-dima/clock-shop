import * as THREE from "./three/three.module.min.js";
import { roundedBlock } from "./watch-model.mjs";

const steel = new THREE.MeshStandardMaterial({ color: 0xc9cdd1, metalness: 0.94, roughness: 0.19 });
const brushed = new THREE.MeshStandardMaterial({ color: 0xa2a9b0, metalness: 0.88, roughness: 0.39 });
const navy = new THREE.MeshStandardMaterial({ color: 0x142b54, metalness: 0.56, roughness: 0.19 });
const grooves = new THREE.MeshStandardMaterial({ color: 0x303743, metalness: 0.68, roughness: 0.39 });
const leather = new THREE.MeshStandardMaterial({ color: 0x7d492c, roughness: 0.86, side: THREE.DoubleSide });
const thread = new THREE.MeshStandardMaterial({ color: 0xceab7d, roughness: 0.9 });
const skin = new THREE.MeshStandardMaterial({ color: 0xbb8b75, roughness: 0.88 });

const unitsPerMillimeter = 2.608 / 35.1;
const caseThickness = 8.83 * unitsPerMillimeter;
const lugSpan = 41.9 * unitsPerMillimeter;
const wristCenter = -1.44;
const wristWidth = 1.09;
const wristDepth = 0.82;
const wristProfile = [
  [-3.6, 0.02], [-3.56, 0.55], [-3.46, 1.03], [-3.23, 1.26], [-2.7, 1.38],
  [-1.4, 1.35], [0, 1.33], [1.32, 1.39], [2.26, 1.47], [3.12, 1.45],
  [3.42, 1.31], [3.59, 0.94], [3.66, 0.48], [3.68, 0.02],
];

export function wristRadiusAt(x) {
  if (x < wristProfile[0][0] || x > wristProfile.at(-1)[0]) return 0;
  if (x === wristProfile[0][0]) return wristProfile[0][1];
  const end = wristProfile.findIndex(([along]) => along >= x);
  const [startX, startRadius] = wristProfile[end - 1];
  const [endX, endRadius] = wristProfile[end];
  return THREE.MathUtils.lerp(startRadius, endRadius, (x - startX) / (endX - startX));
}

export function wristClearance({ x, y, z }) {
  return Math.hypot(y / wristWidth, (z - wristCenter) / wristDepth) - wristRadiusAt(x);
}

function add(parent, geometry, material, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

function roundedRect(path, w, h, radius) {
  const x = w / 2;
  const y = h / 2;
  path.moveTo(-x + radius, -y);
  path.lineTo(x - radius, -y);
  path.quadraticCurveTo(x, -y, x, -y + radius);
  path.lineTo(x, y - radius);
  path.quadraticCurveTo(x, y, x - radius, y);
  path.lineTo(-x + radius, y);
  path.quadraticCurveTo(-x, y, -x, y - radius);
  path.lineTo(-x, -y + radius);
  path.quadraticCurveTo(-x, -y, -x + radius, -y);
  path.closePath();
  return path;
}

function caseProfile(w, h, depth, bevel) {
  return new THREE.ExtrudeGeometry(roundedRect(new THREE.Shape(), w, h, 0.34), {
    curveSegments: 14, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4, depth,
  });
}

function bezel() {
  const rim = roundedRect(new THREE.Shape(), 2.43, 2.62, 0.34);
  const face = roundedRect(new THREE.Path(), 1.94, 2.03, 0.25);
  rim.holes.push(face);
  return new THREE.ExtrudeGeometry(rim, {
    curveSegments: 13, depth: 0.085, bevelEnabled: true, bevelSize: 0.073,
    bevelThickness: 0.041, bevelSegments: 4,
  });
}

const screwHead = new THREE.CylinderGeometry(0.074, 0.074, 0.028, 24).rotateX(Math.PI / 2);
const screwSlot = new THREE.BoxGeometry(0.105, 0.012, 0.006);
function addScrew(parent, x, y, z, angle) {
  const mount = new THREE.Group();
  mount.position.set(x, y, z);
  mount.rotation.z = angle;
  parent.add(mount);
  add(mount, screwHead, brushed);
  add(mount, screwSlot, grooves, 0, 0, 0.016);
}

function dialTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 768;
  const context = canvas.getContext("2d");
  const gradient = context.createRadialGradient(225, 180, 5, 396, 399, 575);
  gradient.addColorStop(0, "#f6f5f2");
  gradient.addColorStop(1, "#cececa");
  context.fillStyle = gradient;
  context.fillRect(0, 0, 768, 768);
  context.translate(384, 384);

  context.strokeStyle = "#47494a";
  context.lineWidth = 2;
  context.strokeRect(-183, -190, 366, 380);
  context.strokeRect(-174, -181, 348, 362);
  context.lineWidth = 1.5;
  for (let n = -7; n <= 7; n++) {
    const tick = n * 23;
    for (const sign of [-1, 1]) {
      context.beginPath();
      context.moveTo(tick, 190 * sign);
      context.lineTo(tick, 181 * sign);
      context.moveTo(183 * sign, tick);
      context.lineTo(174 * sign, tick);
      context.stroke();
    }
  }

  const numerals = ["XII", "I", "II", "III", "IIII", "V", "VI", "VII", "VIII", "IX", "X", "XI"];
  context.fillStyle = "#1f2224";
  context.font = "700 68px Georgia";
  context.textAlign = "center";
  context.textBaseline = "middle";
  for (const [i, roman] of numerals.entries()) {
    const angle = i * Math.PI / 6;
    const scale = 1 / Math.max(Math.abs(Math.cos(angle)), Math.abs(Math.sin(angle)));
    context.save();
    context.translate(Math.sin(angle) * scale * 270, -Math.cos(angle) * scale * 272);
    context.rotate(angle);
    context.fillText(roman, 0, 0);
    context.restore();
  }
  context.font = "31px Georgia";
  context.fillText("CARTIER", 0, -112);
  context.font = "17px Arial";
  context.fillText("AUTOMATIC", 0, 122);
  const result = new THREE.CanvasTexture(canvas);
  result.colorSpace = THREE.SRGBColorSpace;
  return result;
}

function addSantosCase(parent, texture) {
  add(parent, caseProfile(2.44, 2.62, 0.30, 0.084), brushed, 0, 0, -0.15);
  add(parent, caseProfile(2.29, 2.53, 0.050, 0.043), steel, 0, 0, 0.38 - caseThickness + 0.043);
  for (const side of [-1, 1]) {
    add(parent, roundedBlock(1.48, 0.34, 0.18, 0.05), brushed, 0, side * (lugSpan / 2 - 0.17), -0.080);
  }
  add(parent, bezel(), steel, 0, 0, 0.19);
  const face = new THREE.MeshStandardMaterial({
    map: texture, color: 0xf3f2ef, metalness: 0.09, roughness: 0.68, envMapIntensity: 0.65,
  });
  add(parent, new THREE.PlaneGeometry(1.97, 2.09), face, 0, 0, 0.246);
  for (const [i, [x, y]] of [
    [-0.71, 1.17], [0.71, 1.17], [-1.10, 0.61], [1.10, 0.61],
    [-1.10, -0.61], [1.10, -0.61], [-0.71, -1.17], [0.71, -1.17],
  ].entries()) addScrew(parent, x, y, 0.322, 0.33 + i * 0.59);

  for (const [length, angle, z] of [[0.59, 0.98, 0.271], [0.78, -0.93, 0.302]]) {
    const shape = new THREE.Shape();
    shape.moveTo(-0.027, -0.11);
    shape.lineTo(0.027, -0.11);
    shape.lineTo(0.07, length * 0.70);
    shape.lineTo(0, length);
    shape.lineTo(-0.07, length * 0.70);
    shape.closePath();
    const hand = new THREE.ExtrudeGeometry(shape, { depth: 0.021, bevelEnabled: false });
    add(parent, hand, navy, 0, 0, z).rotation.z = angle;
  }
  const seconds = add(parent, new THREE.BoxGeometry(0.013, 1.04, 0.012), navy, 0, 0, 0.338);
  seconds.geometry.translate(0, 0.37, 0);
  seconds.rotation.z = -2.31;
  add(parent, new THREE.CylinderGeometry(0.054, 0.054, 0.027, 24).rotateX(Math.PI / 2), steel, 0, 0, 0.345);
  const crystal = new THREE.MeshPhysicalMaterial({
    color: 0xe9f3ff, roughness: 0.07, clearcoat: 1, transparent: true, opacity: 0.045, depthWrite: false,
  });
  add(parent, caseProfile(1.96, 2.07, 0.013, 0.012), crystal, 0, 0, 0.355);
  add(parent, new THREE.CylinderGeometry(0.17, 0.19, 0.16, 8).rotateZ(Math.PI / 2), steel, 1.33, 0, 0.13);
  add(parent, new THREE.SphereGeometry(0.11, 24, 16).scale(0.68, 0.9, 0.9), navy, 1.45, 0, 0.13);
}

function contact(side, t, edge, surface = 0) {
  const angle = 0.86 + t * (Math.PI - 0.86);
  const x = edge * (0.72 - t * 0.15);
  const radius = wristRadiusAt(x) + 0.10 + surface;
  return new THREE.Vector3(
    x,
    side * wristWidth * radius * Math.sin(angle),
    wristCenter + wristDepth * radius * Math.cos(angle) + 0.47 * (1 - t) ** 5,
  );
}

function createSteelBracelet() {
  const band = new THREE.Group();
  const count = 15;
  for (const side of [-1, 1]) {
    for (let i = 0; i < count; i++) {
      const t = (i + 0.42) / count;
      const anchor = contact(side, t, 0, 0.027);
      const tangent = contact(side, t + 0.012, 0, 0.027).sub(anchor);
      const link = new THREE.Group();
      link.position.copy(anchor);
      link.rotation.x = Math.atan2(tangent.z, tangent.y) + (side < 0 ? Math.PI : 0);
      band.add(link);
      add(link, roundedBlock(1.43 - t * 0.29, Math.max(0.17, tangent.length() * 5.45), 0.125, 0.037), brushed);
      addScrew(link, -0.49 + t * 0.09, 0, 0.065, -0.67);
      addScrew(link, 0.49 - t * 0.09, 0, 0.065, 0.67);
    }
  }
  return band;
}

function createLeatherStrap() {
  const band = new THREE.Group();
  for (const side of [-1, 1]) {
    const steps = 38;
    const vertices = [];
    const triangles = [];
    for (let i = 0; i <= steps; i++) {
      for (const [edge, surface] of [[-1, 0.041], [1, 0.041], [1, -0.04], [-1, -0.04]]) {
        vertices.push(...contact(side, i / steps, edge, surface));
      }
      if (i === steps) continue;
      for (let row = 0; row < 4; row++) {
        const a = i * 4 + row;
        const b = i * 4 + (row + 1) % 4;
        triangles.push(a, b, b + 4, a, b + 4, a + 4);
      }
    }
    const strip = new THREE.BufferGeometry();
    strip.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
    strip.setIndex(triangles);
    strip.computeVertexNormals();
    add(band, strip, leather);
    for (const edge of [-0.84, 0.84]) {
      const seam = new THREE.CatmullRomCurve3(Array.from({ length: 28 }, (_, i) =>
        contact(side, 0.05 + i * 0.033, edge, 0.052)));
      add(band, new THREE.TubeGeometry(seam, 34, 0.012, 5, false), thread);
    }
  }
  return band;
}

export function createSantos(texture = dialTexture()) {
  const root = new THREE.Group();
  const caseAssembly = new THREE.Group();
  addSantosCase(caseAssembly, texture);
  const straps = { steel: createSteelBracelet(), leather: createLeatherStrap() };
  const claspZ = wristCenter - wristDepth * (wristRadiusAt(0.58) + 0.14);
  add(straps.steel, roundedBlock(1.16, 0.31, 0.11, 0.04), brushed, 0, 0, claspZ);
  add(straps.leather, roundedBlock(1.16, 0.31, 0.10, 0.04), steel, 0, 0, claspZ);
  root.add(caseAssembly, straps.steel, straps.leather);
  const profile = wristProfile.map(([along, radius]) => new THREE.Vector2(radius, along));
  const wristGeometry = new THREE.LatheGeometry(profile, 84).rotateZ(-Math.PI / 2).scale(1, wristWidth, wristDepth);
  const wrist = add(root, wristGeometry, skin, 0, 0, wristCenter);
  return { root, caseAssembly, straps, wrist };
}
