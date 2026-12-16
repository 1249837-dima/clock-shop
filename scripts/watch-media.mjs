function sourceLink(source, label = source.label) {
  const link = document.createElement("a");
  link.href = source.url;
  link.textContent = label;
  return link;
}

function photoCredit(photo) {
  const caption = document.createElement("figcaption");
  caption.className = "watch-photo-credit";
  caption.append(
    sourceLink({ url: photo.source }, `Фото: ${photo.author}`),
    " · ",
    sourceLink({ url: photo.licenseUrl }, photo.license),
  );
  return caption;
}

function makePhoto(photo) {
  const image = new Image(photo.width, photo.height);
  image.alt = photo.alt;
  image.decoding = "async";
  image.src = photo.src;
  return image;
}

function addPhoto(figure, photo, fallback, openPhoto) {
  const frame = document.createElement(openPhoto ? "button" : "div");
  frame.className = "watch-photo-frame";
  const image = makePhoto(photo);
  if (openPhoto) {
    frame.type = "button";
    frame.setAttribute("aria-label", `Увеличить фотографию: ${photo.alt}`);
    frame.addEventListener("click", () => openPhoto(photo));
  } else {
    image.loading = "lazy";
  }
  image.addEventListener("error", () => {
    frame.replaceWith(fallback);
    figure.querySelector("figcaption")?.remove();
  }, { once: true });
  frame.append(image);
  figure.replaceChildren(frame, photoCredit(photo));
}

export function showCardMedia(figure, watch) {
  const source = watch.photoSources?.[0];
  if (!figure || !source) return;
  const fallback = sourceLink(source, "Фото модели ↗");
  fallback.className = "watch-photo-placeholder";
  fallback.setAttribute("aria-label", `Фото ${watch.brand} ${watch.name} у источника`);
  const photo = watch.photos?.[0];
  if (photo) addPhoto(figure, photo, fallback);
  else figure.replaceChildren(fallback);
}

export function showProductMedia(gallery, watch) {
  if (!gallery || !watch.photoSources?.length) return;
  const figure = gallery.querySelector("figure");
  const sources = gallery.querySelector(".photo-sources");
  for (const source of watch.photoSources) {
    const item = document.createElement("li");
    item.append(sourceLink(source));
    sources.append(item);
  }

  const photo = watch.photos?.[0];
  if (photo) {
    const dialog = gallery.querySelector("dialog");
    const preview = dialog.querySelector(".photo-preview");
    const fallback = sourceLink(watch.photoSources[0], "Открыть фотографию у источника ↗");
    addPhoto(figure, photo, fallback, (selected) => {
      preview.replaceChildren(makePhoto(selected));
      dialog.showModal();
    });
    dialog.querySelector("button").addEventListener("click", () => dialog.close());
    dialog.addEventListener("close", () => preview.replaceChildren());
    figure.hidden = false;
  }
}
