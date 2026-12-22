import * as THREE from "./three/three.module.min.js";

const steel = new THREE.MeshStandardMaterial({ color: 0xbfc6d1, metalness: 0.94, roughness: 0.22 });
const brushed = new THREE.MeshStandardMaterial({ color: 0x8793a1, metalness: 0.86, roughness: 0.38 });
const darkSteel = new THREE.MeshStandardMaterial({ color: 0x202c3b, metalness: 0.82, roughness: 0.34 });
const brass = new THREE.MeshStandardMaterial({ color: 0xbb8643, metalness: 0.82, roughness: 0.36 });
const ruby = new THREE.MeshStandardMaterial({ color: 0xad3951, metalness: 0.37, roughness: 0.26 });
const lacquer = new THREE.MeshStandardMaterial({ color: 0x182b48, metalness: 0.6, roughness: 0.24 });
const enamel = new THREE.MeshStandardMaterial({ color: 0xe9e0ca, metalness: 0.16, roughness: 0.46 });
const leather = new THREE.MeshStandardMaterial({ color: 0x263344, roughness: 0.82, side: THREE.DoubleSide });
const lining = new THREE.MeshStandardMaterial({ color: 0x68513d, roughness: 0.94, side: THREE.DoubleSide });
const thread = new THREE.MeshStandardMaterial({ color: 0x746451, roughness: 0.88 });
const gold = new THREE.MeshStandardMaterial({ color: 0xd6ac75, roughness: 0.28, metalness: 0.9 });
const goldSatin = new THREE.MeshStandardMaterial({ color: 0xc49962, roughness: 0.44, metalness: 0.86 });
const dialColors = { chronograph: 0x18272b, diver: 0x18272b, dress: 0xf1dfbd };

function mesh(parent, geometry, material, x = 0, y = 0, z = 0) {
  const piece = new THREE.Mesh(geometry, material);
  piece.position.set(x, y, z);
  parent.add(piece);
  return piece;
}

function disk(radius, height, segments = 72) {
  return new THREE.CylinderGeometry(radius, radius, height, segments).rotateX(Math.PI / 2);
}

function ring(parent, dimensions, material, z) {
  const { outside, inside, depth, bevel = 0.035 } = dimensions;
  const front = depth / 2;
  const profile = [
    [inside, -front], [outside - bevel, -front], [outside, -front + bevel],
    [outside, front - bevel], [outside - bevel, front], [inside, front], [inside, -front],
  ].map(([radius, height]) => new THREE.Vector2(radius, height));
  const geometry = new THREE.LatheGeometry(profile, 96).rotateX(Math.PI / 2);
  return mesh(parent, geometry, material, 0, 0, z);
}

export function roundedBlock(width, height, depth, radius = 0.035) {
  const x = width / 2 - radius;
  const y = height / 2 - radius;
  const shape = new THREE.Shape();
  shape.moveTo(-x, -y);
  shape.lineTo(x, -y);
  shape.lineTo(x, y);
  shape.lineTo(-x, y);
  shape.closePath();
  return new THREE.ExtrudeGeometry(shape, {
    depth: depth - 2 * radius, bevelEnabled: true, bevelSize: radius,
    bevelThickness: radius, bevelSegments: 3, steps: 1,
  }).translate(0, 0, radius - depth / 2);
}

function strapPoint(side, t, edge, thickness = 0) {
  const start = 0.62;
  const arc = start + (Math.PI - start) * t;
  const halfWidth = 0.64 - 0.15 * t;
  return new THREE.Vector3(
    halfWidth * edge,
    side * (2.50 + thickness) * Math.sin(arc),
    -0.09 - 1.96 * (Math.cos(start) - Math.cos(arc)) + Math.cos(arc) * thickness,
  );
}

function addStrap(parent, side) {
  const vertices = [];
  const indices = [];
  const steps = 38;
  for (let i = 0; i <= steps; i++) {
    for (const [edge, thickness] of [[-1, 0.075], [1, 0.075], [1, -0.075], [-1, -0.075]]) {
      vertices.push(...strapPoint(side, i / steps, edge, thickness));
    }
  }
  const geometry = new THREE.BufferGeometry();
  for (let face = 0; face < 4; face++) {
    const start = indices.length;
    for (let i = 0; i < steps; i++) {
      const a = i * 4 + face;
      const b = i * 4 + (face + 1) % 4;
      indices.push(a, b, b + 4, a, b + 4, a + 4);
    }
    geometry.addGroup(start, indices.length - start, face === 2 ? 1 : 0);
  }
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  mesh(parent, geometry, [leather, lining]);

  for (const edge of [-0.82, 0.82]) {
    const points = Array.from({ length: 28 }, (_, i) => strapPoint(side, 0.04 + i * 0.034, edge, 0.086));
    const seam = new THREE.CatmullRomCurve3(points);
    mesh(parent, new THREE.TubeGeometry(seam, 42, 0.009, 4, false), thread);
  }
}

function addMetalBand(parent, side, polished, satin) {
  // Match each link to the chord of the bracelet, including the tight bends.
  const count = 16;
  for (let index = 0; index < count; index++) {
    const position = index / count;
    const start = strapPoint(side, position, 0, 0.028);
    const end = strapPoint(side, (index + 1) / count, 0, 0.028);
    const tangent = end.clone().sub(start);
    const length = tangent.length() - 0.008;
    const edge = 0.43 - position * 0.07;
    const link = new THREE.Group();
    link.position.lerpVectors(start, end, 0.5);
    link.rotation.x = Math.atan2(tangent.z, tangent.y);
    const outer = roundedBlock(0.39 - position * 0.06, length, 0.145, 0.032);
    mesh(link, outer, satin, -edge);
    mesh(link, roundedBlock(2 * edge - 0.40 + position * 0.06, length, 0.16, 0.035), polished);
    mesh(link, outer, satin, edge);
    const pin = new THREE.CylinderGeometry(.036,.036,2 * edge + .398 - position*.06,14);
    mesh(link, pin, polished, 0, 0, 0).rotation.z = Math.PI/2;
    parent.add(link);
  }
}

function addCase(parent, watch, metal, satin) {
  ring(parent, { outside: 1.49, inside: 1.29, depth: 0.46, bevel: 0.07 }, metal, -0.06);
  ring(parent, { outside: 1.435, inside: 1.16, depth: 0.15 }, satin, -0.36);
  mesh(parent, disk(1.165, 0.035), brushed, 0, 0, -0.42);
  ring(parent, { outside: 1.155, inside: 1.12, depth: 0.05, bevel: 0.009 }, metal, -0.435);
  for (const side of [-1, 1]) {
    if (/сталь|браслет|металл/i.test(watch?.strap ?? "")) addMetalBand(parent, side, metal, satin);
    else addStrap(parent, side);
    for (const x of [-0.72, 0.72]) {
      mesh(parent, roundedBlock(0.28, 0.89, 0.40, 0.09), metal, x, side * 1.32, -0.085).rotation.x = -side * 0.21;
    }
  }
  mesh(parent, roundedBlock(1.13, 0.31, 0.14), satin, 0, 0, -3.65);

  const crown = mesh(parent, new THREE.CylinderGeometry(0.23, 0.23, 0.30, 48), metal, 1.59, 0, -0.025);
  crown.rotation.z = Math.PI / 2;
  const ridge = new THREE.CylinderGeometry(0.023, 0.023, 0.22, 8).rotateZ(Math.PI / 2);
  for (let i = 0; i < 28; i++) {
    const angle = i * 2 * Math.PI / 28;
    mesh(parent, ridge, satin, 1.64, 0.222 * Math.cos(angle), -0.025 + 0.222 * Math.sin(angle));
  }
}

function addScrew(parent, x, y, z, radius = 0.067) {
  const head = new THREE.Group();
  head.position.set(x, y, z);
  head.rotation.z = 0.35 + x;
  parent.add(head);
  mesh(head, disk(radius, 0.04, 20), steel);
  mesh(head, new THREE.BoxGeometry(radius * 1.3, 0.013, 0.008), darkSteel, 0, 0, 0.021);
}

function addGear(parent, { x, y, radius, teeth, z, offset = 0, material = brass }) {
  const wheel = new THREE.Group();
  wheel.position.set(x,y,z);
  wheel.userData.teeth = teeth;
  parent.add(wheel);
  const shape = new THREE.Shape();
  for (let i = 0; i < teeth * 4; i++) {
    const angle = offset + i * Math.PI / (2 * teeth);
    const edge = i % 4 === 1 || i % 4 === 2 ? radius : radius * 0.9;
    const point = [edge * Math.cos(angle), edge * Math.sin(angle)];
    if (i === 0) shape.moveTo(...point);
    else shape.lineTo(...point);
  }
  shape.closePath();
  const opening = new THREE.Path();
  opening.absarc(0, 0, radius * 0.55, 0, 2 * Math.PI, true);
  shape.holes.push(opening);
  const gear = new THREE.ExtrudeGeometry(shape, {
    depth: 0.048, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.008, bevelSegments: 1,
  });
  mesh(wheel, gear, material);
  for (let i = 0; i < 3; i++) {
    const angle = i * Math.PI / 3 + offset;
    mesh(wheel, roundedBlock(radius * 1.22, radius * 0.14, 0.048, 0.012), material, 0, 0, 0.024)
      .rotation.z = angle;
  }
  mesh(parent, disk(radius * 0.25, 0.055, 22), steel, x, y, z + 0.06);
  mesh(parent, disk(radius * 0.11, 0.029, 20), ruby, x, y, z + 0.098);
}

function addMovement(parent) {
  mesh(parent, disk(1.23, 0.19), brushed, 0, 0, -0.14);
  ring(parent, { outside: 1.265, inside: 1.14, depth: 0.11, bevel: 0.019 }, steel, -0.043);
  mesh(parent, disk(1.12, 0.03), brushed, 0, 0, -0.038);
  for (const [x, y, radius, teeth, offset] of [
    [-0.50, 0.22, 0.51, 36, 0],
    [0.26, 0.21, 0.31, 24, 0.10],
    [0.61, -0.14, 0.23, 18, 0.19],
    [-0.03, -0.51, 0.49, 40, 0.08],
    [0.49, 0.65, 0.22, 18, 0.18],
  ]) {
    addGear(parent, { x, y, radius, teeth, offset, z: 0.003 });
  }
  for (let n=0;n<12;n++) {
    const a=n*Math.PI/6;
    addScrew(parent,1.19*Math.sin(a),1.19*Math.cos(a),.018,.04);
  }
  mesh(parent, roundedBlock(0.87, 0.17, 0.10, 0.035), brushed, 0.11, 0.78, 0.075).rotation.z = 0.28;
  mesh(parent, roundedBlock(0.52, 0.16, 0.095, 0.035), brushed, -0.74, -0.43, 0.074).rotation.z = -0.87;
  for (const [x, y] of [[0.38, 0.85], [-0.20, 0.71], [-0.84, -0.30], [-0.59, -0.58], [0.78, -0.54]]) {
    addScrew(parent, x, y, 0.131);
  }
}

function dialTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1024;
  const context = canvas.getContext("2d");
  const gradient = context.createRadialGradient(408, 295, 15, 512, 512, 510);
  gradient.addColorStop(0, "#206aa0");
  gradient.addColorStop(0.7, "#073459");
  gradient.addColorStop(1, "#041525");
  context.fillStyle = gradient;
  context.fillRect(0, 0, 1024, 1024);
  context.translate(512, 512);
  for (let i = 0; i < 1800; i++) {
    const angle = (i / 1800) * Math.PI * 2;
    context.strokeStyle = i % 3 ? "rgba(255,255,255,0.045)" : "rgba(0,0,0,0.14)";
    context.beginPath();
    context.moveTo(Math.cos(angle) * 29, Math.sin(angle) * 29);
    context.lineTo(Math.cos(angle) * 510, Math.sin(angle) * 510);
    context.stroke();
  }
  context.textAlign = "center";
  context.fillStyle = "#e3edf3";
  context.font = "42px Georgia";
  context.fillText("Clock Shop", 0, -176);
  context.font = "18px Arial";
  context.fillText("M E C H A N I C A L", 0, 192);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function addDial(parent, watch) {
  const style = watch?.illustration;
  const sport = style === "chronograph" || style === "diver";
  const dialColor = watch?.dialColor ?? (watch?.id?.includes("blue") ? 0x213f70 : (dialColors[style] ?? 0xefeadc));
  mesh(parent, disk(1.35, 0.052), steel, 0, 0, -0.015);
  const face = new THREE.MeshStandardMaterial({
    map: sport ? null : dialTexture(), color: dialColor,
    metalness: 0.17, roughness: 0.52,
  });
  mesh(parent, new THREE.CircleGeometry(1.335, 96), face, 0, 0, 0.012).name = "sunburst";
  mesh(parent, disk(.141,.012),darkSteel,0,0,.022);
  mesh(parent, disk(.066,.015),steel,0,0,.033);
  const inset = new THREE.BoxGeometry(0.052, 0.19, 0.008);
  const minute = new THREE.BoxGeometry(0.014, 0.055, 0.015);
  const hour = roundedBlock(0.096, 0.26, 0.036, 0.012);
  for (let i = 0; i < 60; i++) {
    const angle = i * Math.PI / 30;
    const isHour = i % 5 === 0;
    const radius = isHour ? 1.105 : 1.263;
    const mark = mesh(parent, isHour ? hour : minute, isHour ? (sport ? enamel : steel) : enamel,
      Math.sin(angle) * radius, Math.cos(angle) * radius, isHour ? 0.034 : 0.025);
    mark.rotation.z = -angle;
    if (isHour) mesh(mark, inset, enamel, 0, 0, 0.019);
    if (i % 15 === 0) {
      const pair = mark.clone();
      mark.translateX(-0.054);
      pair.translateX(0.054);
      parent.add(pair);
    }
  }
  ring(parent, { outside: 1.325, inside: 1.307, depth: 0.023, bevel: 0.003 }, brushed, 0.025);
  if (style === "chronograph") {
    for (const [x,y] of [[-.59,0],[.59,0],[0,-.55]]) {
      mesh(parent,disk(.249,.013,48),brushed,x,y,.032);
      mesh(parent,disk(.218,.014,48),darkSteel,x,y,.042);
      for (let i=0;i<12;i++) {
        const angle=i*Math.PI/6;
        const marker=mesh(parent,new THREE.BoxGeometry(.012,.035,.01),enamel,x+.176*Math.sin(angle),y+.176*Math.cos(angle),.055);
        marker.rotation.z=-angle;
      }
    }
  }
}

function addHands(parent, finish = lacquer) {
  function hand(length, width, angle, z) {
    const shape = new THREE.Shape();
    shape.moveTo(-width * 0.36, -0.13);
    shape.lineTo(width * 0.36, -0.13);
    shape.lineTo(width / 2, length * 0.77);
    shape.lineTo(0, length);
    shape.lineTo(-width / 2, length * 0.77);
    shape.closePath();
    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth: 0.028, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.012, bevelSegments: 2,
    });
    const pointer = mesh(parent, geometry, finish, 0, 0, z);
    pointer.rotation.z = -angle;
    mesh(pointer, new THREE.BoxGeometry(width * 0.43, length * 0.57, 0.01), enamel, 0, length * 0.46, 0.034);
  }
  hand(0.72, 0.12, 5.27, 0);
  hand(1.05, 0.091, 0.88, 0.045);
  const seconds = new THREE.Group();
  seconds.rotation.z = Math.PI * 0.85;
  parent.add(seconds);
  mesh(seconds, new THREE.BoxGeometry(0.015, 1.45, 0.018), gold, 0, 0.48, 0.091);
  const counterweight = ring(seconds, { outside: 0.058, inside: 0.035, depth: 0.012, bevel: 0.003 }, gold, 0.092);
  counterweight.position.y = -0.25;
  mesh(parent, disk(0.084, 0.066, 36), lacquer, 0, 0, 0.094);
  mesh(parent, disk(0.036, 0.029, 24), steel, 0, 0, 0.13);
}

export function createWatch(watch) {
  const root = new THREE.Group();
  const parts = {};
  for (const name of ["case", "movement", "dial", "hands", "bezel", "glass"]) {
    parts[name] = new THREE.Group();
    root.add(parts[name]);
  }
  const warm = /розовое золото|жёлтое золото|бронза/i.test(watch?.caseMaterial ?? "");
  const metal = warm ? gold : steel;
  addCase(parts.case, watch, metal, warm ? goldSatin : brushed);
  addMovement(parts.movement);
  addDial(parts.dial, watch);
  addHands(parts.hands, steel);
  const bezel = watch?.illustration === "diver" ? lacquer : metal;
  ring(parts.bezel, { outside: 1.505, inside: 1.345, depth: 0.17, bevel: 0.045 }, bezel, 0);
  ring(parts.bezel, { outside: 1.38, inside: 1.345, depth: 0.028, bevel: 0.006 }, steel, 0.078);
  ring(parts.bezel, { outside: 1.49, inside: 1.395, depth: 0.032, bevel: 0.014 }, brushed, 0.079);
  if (watch?.illustration === "diver") {
    const tick = new THREE.BoxGeometry(.024,.068,.015);
    for (let i=0;i<60;i+=5) {
      const angle=i*Math.PI/30;
      const marker=mesh(parts.bezel,tick,enamel,1.42*Math.sin(angle),1.42*Math.cos(angle),.089);
      marker.rotation.z=-angle;
    }
  }
  ring(parts.glass, { outside: 1.354, inside: 1.322, depth: 0.07, bevel: 0.012 }, brushed, 0);
  const sapphire = new THREE.MeshPhysicalMaterial({
    color: 0xc3e6ee, metalness: 0.05, roughness: 0.12, clearcoat: 1,
    transparent: true, opacity: 0.055, depthWrite: false, side: THREE.DoubleSide,
  });
  mesh(parts.glass, disk(1.329, 0.035), sapphire);
  return { root, parts };
}
