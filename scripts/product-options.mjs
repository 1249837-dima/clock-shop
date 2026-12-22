import { setWatchImage } from "./watch-media.mjs";
import { getTryOn, selectStrap } from "./try-on-state.mjs";
import { getWristVideo } from "./wrist-video.mjs";

export function connectStrapSelection(product, watch, showPhoto) {
  const options = getTryOn(watch);
  if (!options) return null;

  const fieldset = product.querySelector("[data-strap-options]");
  const storageKey = `clock-shop:try-on:${watch.id}`;
  const strapInUrl = new URLSearchParams(location.search).get("strap");
  let remembered;
  try { remembered = sessionStorage.getItem(storageKey); } catch { /* The URL can also carry the selection. */ }
  let selected = options.straps.find((strap) => strap.id === strapInUrl) ?? selectStrap(options, remembered);

  const legend = fieldset.querySelector("legend");
  function paint() {
    legend.textContent = "Ремешок · " + selected.label;
    showPhoto?.({
      ...watch.photos[0],
      src: selected.preview,
      head: selected.head,
      alt: watch.brand + " " + watch.name + " · " + selected.label,
    });
  }
  for (const strap of options.straps) {
    const field = document.createElement("input");
    field.type = "radio";
    field.name = "strap";
    field.value = strap.id;
    field.checked = strap.id === selected.id;
    const thumbnail = new Image(62, 78);
    setWatchImage(thumbnail, strap);
    thumbnail.alt = "";
    const label = document.createElement("label");
    label.title = strap.label;
    field.setAttribute("aria-label", strap.label);
    label.append(field, thumbnail);
    fieldset.append(label);
    field.addEventListener("change", () => {
      selected = strap;
      paint();
      const url = new URL(location.href);
      url.searchParams.set("strap", selected.id);
      history.replaceState(history.state, "", url);
      try { sessionStorage.setItem(storageKey, selected.id); } catch { /* The URL still carries the selection. */ }
    });
  }
  fieldset.hidden = false;
  paint();
  return () => selected;
}

export function connectProductFilm(product, watch) {
  const film = getWristVideo(watch);
  if (!film) return;

  const opener = product.querySelector("[data-open-film]");
  const dialog = product.querySelector(".product-film-dialog");
  const screen = dialog.querySelector("[data-film-screen]");
  dialog.querySelector("[data-film-source]").href = film.source;
  dialog.querySelector("h2").textContent = `Видеообзор ${watch.reference}`;
  opener.addEventListener("click", () => {
    const frame = document.createElement("iframe");
    frame.title = `${watch.name} ${watch.reference} · ${film.author}`;
    frame.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
    frame.referrerPolicy = "strict-origin-when-cross-origin";
    frame.allowFullscreen = true;
    frame.src = film.player;
    screen.replaceChildren(frame);
    dialog.showModal();
  });
  dialog.querySelector("button").addEventListener("click", () => dialog.close());
  dialog.addEventListener("close", () => {
    screen.replaceChildren();
    opener.focus({ preventScroll: true });
  });
  opener.hidden = false;
}
