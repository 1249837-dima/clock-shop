// Omega supplies transparent, registered layers for each compatible NATO strap.
export function setWatchImage(image, photo) {
  image.src = photo.head || photo.src || photo.preview;
  image.style.backgroundImage = photo.head ? 'url("' + (photo.preview || photo.src) + '")' : "";
  image.classList.toggle("assembled-watch", Boolean(photo.head));
}

function makePhoto(photo) {
  const image = new Image(photo.width, photo.height);
  image.alt = photo.alt;
  image.decoding = "async";
  setWatchImage(image, photo);
  return image;
}

function addPhoto(figure, photo, openPhoto) {
  const frame = document.createElement(openPhoto ? "button" : "div");
  frame.className = "watch-photo-frame";
  const image = makePhoto(photo);
  if (openPhoto) {
    frame.type = "button";
    frame.setAttribute("aria-label", `Увеличить фотографию ${photo.alt}`);
    frame.addEventListener("click", () => openPhoto(photo, frame));
  } else image.loading = "lazy";

  image.addEventListener("error", () => {
    frame.textContent = "Фото недоступно";
    if (openPhoto) frame.disabled = true;
  }, { once: true });
  frame.append(image);
  figure.replaceChildren(frame);
  if (photo.scope === "collection") {
    const hint = document.createElement("figcaption");
    hint.className = "photo-scope";
    hint.textContent = photo.seriesYear ? "Фото серии · " + photo.seriesYear : "Фото серии";
    figure.append(hint);
  }
}

export function showCardMedia(figure, watch) {
  const photo = watch.photos?.[0];
  if (photo) addPhoto(figure, photo);
  else {
    const fallback = document.createElement("span");
    fallback.className = "watch-photo-placeholder";
    fallback.textContent = "Фото готовится";
    figure.replaceChildren(fallback);
  }
}

export function showProductMedia(product, watch) {
  const gallery = product.querySelector(".watch-gallery");
  const figure = gallery.querySelector("[data-product-photo]");
  const photos = watch.photos ?? [];
  if (!photos.length) {
    const fallback = gallery.querySelector("[data-photo-fallback]");
    fallback.textContent = "Фото готовится";
    fallback.hidden = false;
    return;
  }
  const dialog = gallery.querySelector("dialog");
  const preview = dialog.querySelector(".photo-preview");
  const zoomButtons = dialog.querySelectorAll("[data-zoom]");
  let zoom = 1;
  let photoOpener;
  function setZoom(value, x = preview.clientWidth / 2, y = preview.clientHeight / 2) {
    const next = Math.max(1, Math.min(3, value));
    const scale = next / zoom;
    const left = (preview.scrollLeft + x) * scale - x;
    const top = (preview.scrollTop + y) * scale - y;
    zoom = next;
    preview.style.setProperty("--zoom", zoom);
    preview.scrollTo(left, top);
    dialog.querySelector("output").value = Math.round(100 * zoom) + "%";
    for (const button of zoomButtons) {
      button.disabled = Number(button.dataset.zoom) > 0 ? zoom >= 3 : zoom <= 1;
    }
  }
  for (const button of zoomButtons) {
    button.addEventListener("click", () => setZoom(zoom + Number(button.dataset.zoom) * 0.5));
  }
  preview.addEventListener("wheel", (event) => {
    if (event.ctrlKey || !event.deltaY) return;
    event.preventDefault();
    const rect = preview.getBoundingClientRect();
    setZoom(zoom - Math.sign(event.deltaY) * 0.15, event.clientX - rect.left, event.clientY - rect.top);
  }, { passive: false });
  let drag;
  preview.addEventListener("pointerdown", (event) => {
    if (event.pointerType !== "mouse" || event.button !== 0 || zoom === 1) return;
    event.preventDefault();
    preview.setPointerCapture(event.pointerId);
    drag = { x: event.clientX + preview.scrollLeft, y: event.clientY + preview.scrollTop };
  });
  preview.addEventListener("pointermove", (event) => {
    if (drag) preview.scrollTo(drag.x - event.clientX, drag.y - event.clientY);
  });
  preview.addEventListener("lostpointercapture", () => { drag = null; });
  function openPhoto(photo, opener) {
    photoOpener = opener;
    preview.replaceChildren(makePhoto(photo));
    dialog.showModal();
    setZoom(1);
  }
  dialog.querySelector("button").addEventListener("click", () => dialog.close());
  dialog.addEventListener("close", () => {
    preview.replaceChildren();
    photoOpener?.focus({ preventScroll: true });
  });

  addPhoto(figure, photos[0], openPhoto);
  figure.hidden = false;
  if (photos.length === 1) return photo => addPhoto(figure, photo, openPhoto);
  if (photos.length > 1) {
    const thumbs = gallery.querySelector("[data-photo-thumbs]");
    const controls = photos.map((photo, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.setAttribute("aria-label", `Фото ${index + 1} из ${photos.length}`);
      button.setAttribute("aria-pressed", String(index === 0));
      const image = makePhoto(photo);
      image.alt = "";
      button.append(image);
      button.addEventListener("click", () => {
        addPhoto(figure, photo, openPhoto);
        for (const control of controls) control.setAttribute("aria-pressed", String(control === button));
      });
      return button;
    });
    thumbs.append(...controls);
    thumbs.hidden = false;
  }
}
