function makePhoto(photo) {
  const image = new Image(photo.width, photo.height);
  image.alt = photo.alt;
  image.decoding = "async";
  image.src = photo.src;
  return image;
}

function addPhoto(figure, photo, openPhoto) {
  const frame = document.createElement(openPhoto ? "button" : "div");
  frame.className = "watch-photo-frame";
  const image = makePhoto(photo);
  if (openPhoto) {
    frame.type = "button";
    frame.setAttribute("aria-label", `Увеличить фотографию ${photo.alt}`);
    frame.addEventListener("click", () => openPhoto(photo));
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
    hint.textContent = "Фото серии";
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

export function showProductMedia(product, watch, hasTryOn) {
  const gallery = product.querySelector(".watch-gallery");
  const figure = gallery.querySelector("[data-product-photo]");
  const photo = watch.photos?.[0];
  if (photo) {
    const dialog = gallery.querySelector("dialog");
    const preview = dialog.querySelector(".photo-preview");
    addPhoto(figure, photo, (selected) => {
      preview.replaceChildren(makePhoto(selected));
      dialog.showModal();
    });
    dialog.querySelector("button").addEventListener("click", () => dialog.close());
    dialog.addEventListener("close", () => preview.replaceChildren());
    figure.hidden = false;
  } else if (!hasTryOn) {
    const fallback = gallery.querySelector("[data-photo-fallback]");
    fallback.textContent = `${watch.brand} · ${watch.reference}`;
    fallback.hidden = false;
  }
}
