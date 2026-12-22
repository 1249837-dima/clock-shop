import { fetchWatches } from "./shop-data.mjs";
import { getWristVideo } from "./wrist-video.mjs";

const credited = new Set();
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
    item.append(file,` · ${photo.author} · `,license);
    list.append(item);
  }
  for (const strap of watch.tryOn?.straps ?? []) {
    if (!strap.source || credited.has(strap.preview)) continue;
    credited.add(strap.preview);
    const item = document.createElement("li");
    const link = document.createElement("a");
    link.href = strap.source;
    link.textContent = strap.label + " · " + link.hostname;
    item.append(link);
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
