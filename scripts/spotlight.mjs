import { fetchWatches, formatByn } from "./shop-data.mjs";
import { showCardMedia } from "./watch-media.mjs";
import { productUrl } from "./product-route.mjs";

const section = document.querySelector(".spotlight");
const stories = new Map([
  ["omega-speedmaster-moonwatch","Три малых счётчика, контрастная шкала и механизм с ручным заводом."],
  ["cartier-santos-medium","Скруглённые углы, открытые винты и два характера одной модели. Сравните стальной браслет с кожаным ремешком."],
  ["rolex-datejust-36","Синий циферблат и окошко даты под увеличительной линзой в корпусе диаметром 36 мм."],
  ["audemars-piguet-royal-oak-41","Восьмигранный безель и браслет, который продолжает линии корпуса."]
]);
function start(watches) {
  const items = [...stories.keys()].map(id => watches.find(w => w.id === id)).filter(Boolean);
  if (!items.length) return;
  const image = section.querySelector(".spot-photo");
  const copy = section.querySelector("[data-focus-copy]");
  const controls = section.querySelectorAll("button");
  let index = 0;
  function show(step) {
    index = (index + step + items.length) % items.length;
    const watch = items[index];
    image.href = productUrl(watch.id);
    showCardMedia(image.querySelector("figure"),watch);
    copy.innerHTML = "<h2></h2><p></p><a></a>";
    copy.querySelector("h2").textContent = watch.name.includes(watch.brand) ? watch.name : watch.brand + " " + watch.name;
    copy.querySelector("p").textContent = stories.get(watch.id);
    const link = copy.querySelector("a");
    link.textContent = "Смотреть модель · " + formatByn(watch.price);
    link.href = image.href;
    section.querySelector(".spot-controls span").textContent = "0" + (index + 1) + " / 0" + items.length;
    if (step && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      for (const el of [copy,image]) el.animate([{opacity:.25,transform:"translateX(" + step*14 + "px)"},{opacity:1,transform:"none"}],{duration:420,easing:"ease-out"});
    }
  }
  controls[0].onclick = () => show(-1);
  controls[1].onclick = () => show(1);
  section.onkeydown = event => {
    if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
      event.preventDefault();
      const restore = event.target === copy.querySelector("a");
      show(event.key === "ArrowRight" ? 1 : -1);
      if (restore) copy.querySelector("a").focus({preventScroll:true});
    }
  };
  let startX;
  image.onpointerdown = event => {startX = event.clientX;};
  image.onpointercancel = () => {startX = undefined;};
  image.onpointerup = event => {
    const diff = event.clientX - startX;
    if (Math.abs(diff) > 48) {
      image.onclick = click => click.preventDefault();
      setTimeout(() => image.onclick = null,350);
      show(diff < 0 ? 1 : -1);
    }
    startX = undefined;
  };
  show(0);
  section.hidden = false;
}
fetchWatches().then(start).catch(() => {section.hidden = true;});
