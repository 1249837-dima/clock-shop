import { getTryOn, selectStrap } from "./try-on-state.mjs";
import { getWristVideo } from "./wrist-video.mjs";

export function connectTryOn(product, watch) {
  const options = getTryOn(watch);

  const panel = product.querySelector("#product-try-on");
  const opener = panel.querySelector("[data-open-tryon]");
  const dialog = product.querySelector("#tryon-dialog");
  const canvas = dialog.querySelector("canvas");
  const poster = dialog.querySelector("[data-tryon-poster]");
  const preview = product.querySelector("[data-tryon-preview]");
  const status = dialog.querySelector("[data-tryon-status]");
  const tools = dialog.querySelector("[data-tryon-tools]");
  const wristControl = dialog.querySelector("[data-tryon-wrist]");
  const film = getWristVideo(watch);
  const filmScreen = dialog.querySelector("[data-tryon-film]");
  const filmActions = dialog.querySelector("[data-tryon-film-actions]");
  const filmToggle = dialog.querySelector("[data-tryon-film-toggle]");
  const filmSource = dialog.querySelector("[data-tryon-film-source]");
  const storageKey = `clock-shop:try-on:${watch.id}`;
  const strapInUrl = new URLSearchParams(location.search).get("strap");
  let selected;
  let onWrist = Boolean(options);
  let viewer;
  let opening;
  let playingFilm = false;

  if (options) {
    let remembered;
    try { remembered = sessionStorage.getItem(storageKey); } catch { /* Storage is optional. */ }
    selected = options.straps.find((strap) => strap.id === strapInUrl) ?? selectStrap(options, remembered);
  } else {
    for (const field of product.querySelectorAll("[data-strap-options]")) field.hidden = true;
    wristControl.hidden = true;
    const photo = watch.photos?.[0];
    if (photo) {
      poster.src = photo.src;
      poster.alt = photo.alt;
    } else {
      poster.hidden = true;
    }
  }

  function applyStrap() {
    for (const field of product.querySelectorAll(".strap-options input")) {
      field.checked = field.value === selected.id;
    }
    for (const img of [preview.querySelector("img"), poster]) {
      img.alt = `Учебная модель ${watch.name} · ${selected.label}`;
      if (img.getAttribute("src") !== selected.preview) img.src = selected.preview;
    }
    viewer?.setStrap(selected.id);
  }

  for (const [index, group] of [...product.querySelectorAll("[data-strap-options]")].entries()) {
    if (!options) break;
    for (const strap of options.straps) {
      const field = document.createElement("input");
      field.type = "radio";
      field.name = `strap-${index}`;
      field.value = strap.id;
      const label = document.createElement("label");
      if (panel.contains(group)) {
        const thumbnail = new Image(120, 84);
        thumbnail.src = strap.preview;
        thumbnail.alt = "";
        label.append(field, thumbnail, strap.label);
      } else {
        const swatch = document.createElement("span");
        swatch.className = "strap-swatch";
        swatch.dataset.strap = strap.id;
        swatch.setAttribute("aria-hidden", "true");
        label.append(field, swatch, strap.label);
      }
      group.append(label);
      field.addEventListener("change", () => {
        selected = selectStrap(options, field.value);
        try {
          sessionStorage.setItem(storageKey, selected.id);
        } catch {
          // A selection still applies to both controls until the page closes.
        }
        if (strapInUrl !== null) {
          const url = new URL(location.href);
          url.searchParams.set("strap", selected.id);
          history.replaceState(history.state, "", url);
        }
        applyStrap();
      });
    }
  }

  function showStill() {
    canvas.hidden = true;
    poster.hidden = !poster.getAttribute("src");
    tools.hidden = true;
    status.textContent = options ? "3D недоступно. Можно переключать изображения ремешков." : "Осмотр в 3D недоступен в этом браузере.";
  }

  function showLive() {
    canvas.hidden = false;
    poster.hidden = true;
    tools.hidden = false;
    status.textContent = options ? `3D-реконструкция ${watch.reference}` : "Модель для осмотра формы корпуса и ремешка.";
    viewer.resize();
  }

  async function showInspection() {
    if (viewer) {
      if (canvas.hidden && !viewer.isAvailable()) showStill();
      else showLive();
      return;
    }
    if (opening) return;

    status.textContent = "Загружаем 3D-модель…";
    opening = import("./santos-viewer.mjs");
    try {
      const { mountSantos } = await opening;
      if (!dialog.open) return;
      canvas.hidden = false;
      viewer = mountSantos(canvas, { strap: selected?.id, wrist: onWrist, watch });
      if (!playingFilm) showLive();
    } catch {
      if (!playingFilm) showStill();
    } finally {
      opening = undefined;
    }
  }

  function closeFilm() {
    playingFilm = false;
    filmScreen.replaceChildren();
    filmScreen.hidden = true;
    filmSource.hidden = true;
    filmToggle.textContent = "Видеообзор";
    filmToggle.setAttribute("aria-pressed", "false");
  }

  if (film) {
    filmActions.hidden = false;
    filmSource.href = film.source;
    filmToggle.addEventListener("click", () => {
      if (playingFilm) {
        closeFilm();
        void showInspection();
        return;
      }
      playingFilm = true;
      canvas.hidden = true;
      poster.hidden = true;
      tools.hidden = true;
      status.textContent = "";
      filmScreen.hidden = false;
      filmSource.hidden = false;
      filmToggle.textContent = "Вернуться к 3D";
      filmToggle.setAttribute("aria-pressed", "true");
      const frame = document.createElement("iframe");
      frame.title = `${watch.name} ${watch.reference} · ${film.author}`;
      frame.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
      frame.referrerPolicy = "strict-origin-when-cross-origin";
      frame.allowFullscreen = true;
      frame.src = film.player;
      filmScreen.append(frame);
    });
  }

  opener.addEventListener("click", () => {
    dialog.showModal();
    void showInspection();
  });

  canvas.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
    if (!playingFilm) showStill();
  });
  canvas.addEventListener("webglcontextrestored", () => {
    if (!playingFilm) showLive();
  });
  dialog.querySelector("[data-close-tryon]").addEventListener("click", () => dialog.close());
  dialog.addEventListener("close", () => {
    if (dialog.open) return;
    if (playingFilm) closeFilm();
    opener.focus({ preventScroll: true });
  });
  wristControl.addEventListener("click", () => {
    onWrist = !onWrist;
    wristControl.setAttribute("aria-pressed", String(onWrist));
    viewer?.setWrist(onWrist);
  });
  for (const button of dialog.querySelectorAll("[data-tryon-zoom]")) {
    button.addEventListener("click", () => viewer?.zoomBy(button.dataset.tryonZoom === "in" ? 0.17 : -0.17));
  }
  dialog.querySelector("[data-tryon-reset]").addEventListener("click", () => viewer?.resetView());
  dialog.querySelector("[data-tryon-reference]").textContent = `${watch.brand} · ${watch.reference}`;
  if (selected) {
    applyStrap();
    preview.hidden = Boolean(watch.photos?.length);
  }
  panel.hidden = false;
  return selected ? () => selected : null;
}
