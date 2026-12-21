import * as THREE from "./three/three.module.min.js";
import { createWatch } from "./watch-model.mjs";

const startDepth = { movement: 0.02, dial: 0.24, hands: 0.29, bezel: 0.42, glass: 0.53 };
const separation = { movement: 1.72, dial: 3.25, hands: 4.40, bezel: 5.58, glass: 7.00 };

export function buildDisplayWatch(watch) {
  const model = createWatch(watch);
  for (const [part,depth] of Object.entries(startDepth)) model.parts[part].position.z = depth;
  return model;
}

export function lightEnvironment(renderer) {
  const room = new THREE.Scene();
  room.background = new THREE.Color(0x424e60);
  const panel = new THREE.PlaneGeometry(1, 1);
  const panels = [
    { color: 0xe7eeff, strength: 6, position: [-4, 5, 5], scale: [5, 7] },
    { color: 0xffe6be, strength: 4, position: [5, 2, 4], scale: [2, 7] },
    { color: 0x9cbbf5, strength: 3, position: [1, 1, -6], scale: [7, 5] },
    { color: 0xffffff, strength: 4, position: [0, -5, 2], scale: [4, 2] },
  ];
  for (const { color, strength, position, scale } of panels) {
    const material = new THREE.MeshBasicMaterial({
      color: new THREE.Color(color).multiplyScalar(strength),
      side: THREE.DoubleSide,
    });
    const plane = new THREE.Mesh(panel, material);
    plane.position.set(...position);
    plane.scale.set(...scale, 1);
    plane.lookAt(0, 0, 0);
    room.add(plane);
  }
  const generator = new THREE.PMREMGenerator(renderer);
  const environment = generator.fromScene(room, 0.08);
  generator.dispose();
  panel.dispose();
  for (const light of room.children) light.material.dispose();
  return environment;
}

export function mountWatch(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "low-power" });
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.87;

  const scene = new THREE.Scene();
  const environment = lightEnvironment(renderer);
  scene.environment = environment.texture;
  scene.environmentIntensity = 0.72;
  const fill = new THREE.DirectionalLight(0xf2f5ff, 1.8);
  fill.position.set(-3, 5, 7);
  scene.add(fill);

  const { root, parts } = createWatch({
    illustration: "dress",
    caseMaterial: "Нержавеющая сталь",
    strap: "Стальной браслет",
    dialColor: 0x7d9692,
  });
  const orbit = new THREE.Group();
  orbit.rotation.order = "YXZ";
  orbit.add(root);
  scene.add(orbit);

  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 70);
  const bounds = new THREE.Box3();
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  let aspect = 1;
  let visible = true;
  let drawPending = false;
  let overridden = false;
  let yaw = 0;
  let pitch = 0;
  let frameProgress = 0;
  let pointer;

  function draw() {
    drawPending = false;
    if (!visible || renderer.getContext().isContextLost()) return;
    const defaultYaw = -0.32 - 0.74 * frameProgress;
    orbit.rotation.set(overridden ? pitch : 0.25, overridden ? yaw : defaultYaw, -0.16, "YXZ");
    bounds.setFromObject(orbit);
    bounds.getSize(size);
    bounds.getCenter(center);
    const framing = Math.max(2.45, size.y * 0.58, size.x * 0.58 / aspect);
    camera.position.set(center.x, center.y, 13);
    camera.top = framing;
    camera.bottom = -framing;
    camera.left = -framing * aspect;
    camera.right = framing * aspect;
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  }

  function queueDraw() {
    if (drawPending || !visible) return;
    drawPending = true;
    requestAnimationFrame(draw);
  }

  function resize() {
    const { clientWidth: width, clientHeight: height } = canvas;
    if (!width || !height) return;
    aspect = width / height;
    renderer.setSize(width, height, false);
    queueDraw();
  }

  function rotate(dx, dy) {
    if (!overridden) {
      yaw = orbit.rotation.y;
      pitch = orbit.rotation.x;
      overridden = true;
    }
    yaw += dx;
    pitch += dy;
    queueDraw();
  }

  canvas.addEventListener("pointerdown", (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    pointer = { id: event.pointerId, x: event.clientX, y: event.clientY, dragged: false };
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener("pointermove", (event) => {
    if (pointer?.id !== event.pointerId) return;
    const dx = event.clientX - pointer.x;
    const dy = event.clientY - pointer.y;
    if (!pointer.dragged && Math.hypot(dx, dy) < 4) return;
    if (!pointer.dragged) {
      pointer.dragged = true;
      canvas.classList.add("is-dragging");
    }
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    rotate(dx * 0.009, dy * 0.009);
  });
  canvas.addEventListener("lostpointercapture", () => {
    pointer = undefined;
    canvas.classList.remove("is-dragging");
  });
  canvas.addEventListener("keydown", (event) => {
    const direction = {
      ArrowLeft: [-0.16, 0], ArrowRight: [0.16, 0],
      ArrowUp: [0, -0.16], ArrowDown: [0, 0.16],
    }[event.key];
    if (!direction) return;
    event.preventDefault();
    rotate(...direction);
  });
  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) queueDraw();
  }).observe(canvas);
  canvas.addEventListener("webglcontextrestored", queueDraw);

  function setFrame(progress, layout) {
    frameProgress = progress;
    for (const [name, fraction] of Object.entries(layout)) {
      const gap = separation[name] * fraction;
      const part = parts[name];
      part.position.set(-0.035 * gap, 0.028 * gap, startDepth[name] + gap);
    }
    queueDraw();
  }

  function resetView() {
    overridden = false;
    queueDraw();
  }

  return { setFrame, resetView, resize };
}
