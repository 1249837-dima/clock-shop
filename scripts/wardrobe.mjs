import { rank, weeklyPair } from "./wardrobe-match.mjs";
import { fetchWatches, formatByn } from "./shop-data.mjs";
import { productUrl } from "./product-route.mjs";
import { selection, shareUrl } from "./selection.mjs";
import { showCardMedia } from "./watch-media.mjs";

const form = document.querySelector("#style-form");
const title = document.querySelector("#matches");
const result = document.querySelector("#looks-result");
const inputs = [...form.querySelectorAll("[name=look]")];
const labels = new Map(inputs.map(input => [input.value,input.parentNode.textContent]));
function start(watches) {
  const picks = selection(watches);
  const query = new URLSearchParams(location.search);
  inputs.forEach(input => input.checked = query.getAll("look").includes(input.value));
  form.elements.size.value = query.get("size") || "";
  if (form.elements.size.selectedIndex < 0) form.elements.size.selectedIndex = 0;
  if (/^\d{1,10}$/.test(query.get("budget"))) form.elements.budget.value = query.get("budget");

  function update() {
    document.querySelector(".duo")?.remove();
    result.replaceChildren();
    if (!form.checkValidity()) {
      title.textContent = "Укажите бюджет целым числом от 0 BYN.";
      return;
    }
    const data = new FormData(form);
    const looks = data.getAll("look");
    const options = {looks, budget:data.get("budget"), size:data.get("size")};
    const matches = rank(watches,options);
    const params = new URLSearchParams(data);
    if (!options.budget) params.delete("budget");
    if (!options.size) params.delete("size");
    history.replaceState(null,"","wardrobe.html" + (params.size ? "?" + params : ""));
    params.set("origin","wardrobe");
    if (!matches.length) {
      const first = rank(watches,{...options,budget:""}).sort((a,b)=>a.watch.price-b.watch.price)[0];
      title.textContent = first ? "Ближайшая цена — " + formatByn(first.watch.price) + ". Увеличьте бюджет или смените образ." : "Попробуйте другой размер или образ.";
      return;
    }
    const full = matches.filter(m => m.fit.length === looks.length);
    title.textContent = !looks.length ? "По возрастанию цены" : !full.length ? "Подходят для части образов" : "Лучшие сочетания";
    const pair = weeklyPair(matches, looks, options.budget);
    if (pair) {
      const panel = document.createElement("details");
      panel.className = "duo";
      const head = document.createElement("summary");
      head.textContent = "Пара на неделю · " + formatByn(pair.total);
      panel.append(head);
      for (const {watch,look} of pair.items) {
        const link = document.createElement("a");
        link.href = productUrl(watch.id,params);
        const pic = new Image(54,65);
        pic.alt = "";
        pic.src = watch.photos[0].src;
        link.append(pic,labels.get(look) + " — " + watch.brand + " " + watch.name);
        panel.append(link);
      }
      const compare = document.createElement("a");
      compare.href = shareUrl(location.href,pair.items.map(item => item.watch.id));
      compare.textContent = "Сравнить обе модели";
      panel.append(compare);
      title.after(panel);
    }
    let count = 0;
    function more() {
      const next = matches.slice(count,count+3);
      for (const {watch,tip,fit} of next) {
        const card = document.createElement("article");
        card.className = "outfit";
        card.innerHTML = '<a><figure class="watch-card-media"></figure><div><small></small><h3></h3><span></span><p></p><strong></strong></div></a>';
        const link = card.querySelector("a");
        link.href = productUrl(watch.id,params);
        showCardMedia(card.querySelector("figure"),watch);
        card.querySelector("small").textContent = fit.length ? fit.map(tag => labels.get(tag)).join(" · ") : watch.winding;
        card.querySelector("h3").textContent = watch.brand + " " + watch.name;
        card.querySelector("span").textContent = watch.size + " · " + watch.strap;
        card.querySelector("p").textContent = tip;
        card.querySelector("strong").textContent = formatByn(watch.price);
        card.append(picks.control(watch));
        result.append(card);
      }
      count += next.length;
      picks.refresh();
      if (count < matches.length) {
        const btn = document.createElement("button");
        btn.className = "text-button";
        btn.textContent = "Ещё варианты (" + (matches.length-count) + ")";
        btn.onclick = () => {
          const index = count;
          btn.remove();
          more();
          result.children[index].querySelector("a").focus();
        };
        result.append(btn);
      }
    }
    more();
    const id = query.get("id");
    const target = matches.findIndex(m=>m.watch.id===id);
    if (target >= 0) {
      while (count <= target) {
        result.lastElementChild.remove();
        more();
      }
      result.children[target].querySelector("a").focus();
    }
    query.delete("id");
  }
  form.oninput = update;
  form.onsubmit = e => { e.preventDefault(); title.focus(); title.scrollIntoView({block:"start"}); };
  form.onreset = () => requestAnimationFrame(update);
  update();
}
fetchWatches().then(start).catch(error=>{title.textContent = "Не удалось открыть коллекцию. Обновите страницу."; console.error(error);});
