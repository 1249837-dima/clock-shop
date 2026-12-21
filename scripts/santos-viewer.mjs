import * as THREE from "./three/three.module.min.js";
import { createSantos } from "./santos-model.mjs";
import { lightEnvironment, buildDisplayWatch } from "./watch-viewer.mjs";

export function mountSantos(canvas, initial) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.65));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;

  const scene = new THREE.Scene();
  scene.environment = lightEnvironment(renderer).texture;
  scene.environmentIntensity = 0.96;
  const light = new THREE.DirectionalLight(0xfff0de, 2.2);
  light.position.set(-3, 5, 6);
  scene.add(light);

  const model = initial.strap || initial.watch?.illustration === "square"
    ? createSantos()
    : {root:buildDisplayWatch(initial.watch).root, wrist:{visible:false}, straps:{}};
  scene.add(model.root);
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 60);
  const fovScale = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const starting = { pitch: -0.15, yaw: -0.43, roll: -0.21, zoom: 1 };
  let view = { ...starting };
  let pointer;
  let queued = false;

  function render() {
    queued = false;
    if (!canvas.clientWidth || renderer.getContext().isContextLost()) return;
    model.root.rotation.set(view.pitch, view.yaw, view.roll, "YXZ");
    const narrowView = THREE.MathUtils.clamp((1.12 - camera.aspect) / 0.2, 0, 1);
    const span = model.wrist.visible ? 3.63 + 0.52 * narrowView : 2.55;
    camera.position.z = span / (fovScale * Math.min(camera.aspect, 1) * view.zoom);
    camera.lookAt(0, 0, model.wrist.visible ? -0.48 : -0.12);
    renderer.render(scene, camera);
  }

  function queue() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(render);
  }

  function resize() {
    const { clientWidth: width, clientHeight: height } = canvas;
    if (!width || !height) return;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    queue();
  }

  function setStrap(id) {
    for (const [strapId, strap] of Object.entries(model.straps)) strap.visible = strapId === id;
    queue();
  }

  function setWrist(visible) {
    model.wrist.visible = visible;
    queue();
  }

  function zoomBy(amount) {
    view.zoom = THREE.MathUtils.clamp(view.zoom + amount, 0.75, 1.57);
    queue();
  }

  canvas.addEventListener("wheel", (event) => {
    event.preventDefault();
    const delta = event.deltaMode === 1 ? event.deltaY * 16 : event.deltaY;
    zoomBy(-THREE.MathUtils.clamp(delta * 0.0015, -0.18, 0.18));
  }, { passive: false });

  function rotate(x, y) {
    view.yaw += x;
    view.pitch += y;
    queue();
  }

  function resetView() {
    view = { ...starting };
    queue();
  }

  canvas.addEventListener("pointerdown", (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    pointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
    canvas.setPointerCapture(event.pointerId);
    canvas.classList.add("is-dragging");
  });
  canvas.addEventListener("pointermove", (event) => {
    if (event.pointerId !== pointer?.id) return;
    rotate((event.clientX - pointer.x) * 0.012, (event.clientY - pointer.y) * 0.012);
    pointer.x = event.clientX;
    pointer.y = event.clientY;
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
    if (direction) {
      event.preventDefault();
      rotate(...direction);
    } else if (event.key === "+" || event.key === "-") {
      event.preventDefault();
      zoomBy(event.key === "+" ? 0.17 : -0.17);
    }
  });

  new ResizeObserver(resize).observe(canvas);
  setStrap(initial.strap ?? "steel");
  setWrist(initial.wrist);
  resize();
  return { setStrap, setWrist, zoomBy, resetView, resize, isAvailable: () => !renderer.getContext().isContextLost() };
}
