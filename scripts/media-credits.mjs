import { fetchWatches } from "./shop-data.mjs";
import { getWristVideo } from "./wrist-video.mjs";

const list = document.querySelector("[data-media-credits]");
for (const watch of await fetchWatches()) {
  for (const photo of watch.photos ?? []) {
    const item=document.createElement("li");
    const file=document.createElement("a");
    const license=document.createElement("a");
    file.href=photo.source;
    file.textContent=`${watch.brand} ${watch.name}`;
    license.href=photo.licenseUrl;
    license.textContent=photo.license;
    item.append(file,` · ${photo.author} · `,license, photo.src.endsWith(".webp") ? " · уменьшено, конвертировано в WebP" : "");
    list.append(item);
  }
  const video = getWristVideo(watch);
  if (video) {
    const item = document.createElement("li");
    const source = document.createElement("a");
    source.href = video.source;
    source.textContent = `${watch.brand} ${watch.reference} · видеообзор ${video.author}`;
    item.append(source);
    list.append(item);
  }
}
