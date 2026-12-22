import {formatByn} from "./shop-data.mjs";
import {productUrl} from "./product-route.mjs";

const key = "clockshop.selection.v1";
export function validIds(values, watches) {
  if (!Array.isArray(values)) return [];
  const known = new Set(watches.map(w => w.id));
  return [...new Set(values.filter(id => known.has(id)))].slice(0, 3);
}
export function shareUrl(base, ids) {
  const url = new URL("catalog.html", base);
  url.searchParams.set("compare", ids.join(","));
  return url.href;
}
function element(tag, text, cls) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (cls) node.className = cls;
  return node;
}
function button(text, action) {
  const node = element("button", text);
  node.type = "button";
  node.onclick = action;
  return node;
}

export function selection(watches) {
  const catalog = document.querySelector(".collection-heading");
  const host = catalog || document.querySelector(".product-navigation");
  const dialog = element("dialog", null, "selection");
  dialog.setAttribute("aria-labelledby","list-title");
  const title = element("h2","Моя подборка");
  title.id = "list-title";
  const close = button("Закрыть", () => dialog.close());
  const head = element("div", null, "list-head");
  head.append(title, close);
  const content = element("div");
  const notice = element("p");
  notice.setAttribute("role","status");
  dialog.append(head, content, notice);
  document.body.append(dialog);
  const trigger = button("", () => open());
  trigger.className = "list-trigger";
  const dock = button("", () => open());
  dock.className = "compare-dock";
  if (catalog) {
    const grid = document.querySelector("#catalog-grid, #looks-result");
    grid.after(dock);
    const observer = new IntersectionObserver(([entry]) => {
      dock.classList.toggle("in-view",entry.isIntersecting);
    }, {rootMargin:"0px 0px -160px 0px"});
    observer.observe(grid);
  }
  host.append(trigger);
  let memory = [];
  function read() {
    try { return validIds(JSON.parse(localStorage.getItem(key)), watches); }
    catch { return memory; }
  }
  let ids = read();
  let temporary = false;
  function refresh() {
    trigger.textContent = "Моя подборка · " + ids.length;
    dock.hidden = ids.length < 1;
    dock.textContent = ids.length === 1 ? "Подборка · 1 из 3" : "Сравнить · " + ids.length;
    for (const item of document.querySelectorAll("[data-pick]")) {
      const active = ids.includes(item.dataset.pick);
      item.setAttribute("aria-pressed", String(active));
      item.querySelector("use").setAttribute("href","assets/iconsax.svg#" + (active ? "tick-circle" : "add"));
      item.querySelector("span").textContent = active ? "В подборке" : "В подборку";
      item.setAttribute("aria-label", (active ? "Убрать из подборки " : "В подборку ") + item.dataset.label);
    }
  }
  function save(next) {
    ids = memory = next;
    try { localStorage.setItem(key,JSON.stringify(ids)); }
    catch { temporary = true; }
    refresh();
  }
  function open(list = ids, shared = false, message = "") {
    content.replaceChildren();
    title.textContent = shared ? "Подборка по ссылке" : "Моя подборка";
    notice.textContent = message || (temporary ? "Подборка доступна только на этой странице." : "");
    const models = list.map(id => watches.find(w => w.id === id));
    if (models.length < 2) content.append(element("p",models.length ?
      "Добавьте ещё одни часы для сравнения." : "Выберите до трёх моделей в коллекции, чтобы сравнить их характеристики."));
    if (models.length) {
      const table = element("div",null,"compare-table");
      table.style.setProperty("--columns",models.length);
      for (const watch of models) {
        const cell = element("div");
        const link = element("a");
        link.href = productUrl(watch.id);
        const photo = new Image();
        photo.src = watch.photos[0].src;
        photo.alt = watch.photos[0].alt;
        link.append(photo,element("small",watch.brand),element("strong",watch.name));
        if (watch.photos[0].scope === "collection") link.append(element("small","Фото серии"));
        cell.append(link);
        if (!shared) {
          const remove = button("Убрать", () => {
            save(ids.filter(id => id !== watch.id));
            open();
            close.focus();
          });
          remove.setAttribute("aria-label","Убрать " + watch.name);
          cell.append(remove);
        }
        table.append(cell);
      }
      const minimum = Math.min(...models.map(w => w.price));
      for (const [label, value] of [
        ["Цена", w => formatByn(w.price)], ["Размер", w => w.sizeLabel.replace(" корпуса","") + " · " + w.size.replace(" мм"," мм")],
        ["Механизм", w => w.winding], ["Корпус", w => w.caseMaterial],
        ["Браслет или ремешок", w => w.strap], ["Референс", w => w.reference]
      ]) {
        table.append(element("h3",label));
        for (const watch of models) {
          const field = element("span",value(watch));
          if (label === "Цена" && models.length > 1) {
            const delta = watch.price - minimum;
            field.append(element("small", delta ? "+" + formatByn(delta) : "Мин. цена", "price-gap"));
          }
          table.append(field);
        }
      }
      content.append(table);
    }
    const actions = element("div",null,"list-actions");
    if (shared && models.length) actions.append(button(ids.length ? "Заменить мою подборку" : "Сохранить подборку", () => {
      save(list); open(); close.focus();
    }));
    if (models.length) actions.append(button("Скопировать ссылку", async () => {
      const url = shareUrl(location.href,list);
      try { await navigator.clipboard.writeText(url); notice.textContent = "Ссылка скопирована"; }
      catch {
        const field = element("input");
        field.readOnly = true;
        field.value = url;
        field.setAttribute("aria-label","Ссылка на подборку");
        notice.replaceChildren(field);
        field.select();
      }
    }));
    if (catalog) actions.append(button(document.querySelector("#style-form") ? "К подбору" : "К коллекции", () => dialog.close()));
    else {
      const link = element("a",document.querySelector(".product-back").textContent.trim());
      link.href = document.querySelector(".product-back").href;
      actions.append(link);
    }
    content.append(actions);
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    showingShared = shared;
  }
  let showingShared = false;
  function sync() {
    if (!temporary) ids = read();
    refresh();
    if (dialog.open && !showingShared) open();
  }
  window.addEventListener("storage", event => { if (!event.key || event.key === key) sync(); });
  window.addEventListener("pageshow", sync);
  refresh();
  const url = new URL(location.href);
  if (url.searchParams.has("compare")) {
    const shared = validIds(url.searchParams.get("compare").split(","),watches);
    open(shared,true,shared.length ? "" : "В подборке нет доступных моделей.");
    url.searchParams.delete("compare");
    history.replaceState(history.state,"",url);
  }
  return {
    refresh,
    control(watch) {
      const item = button("", () => {
        if (!temporary) ids = read();
        if (ids.includes(watch.id)) save(ids.filter(id => id !== watch.id));
        else if (ids.length === 3) open(ids,false,"Уберите одну модель, чтобы добавить другую.");
        else save([...ids,watch.id]);
      });
      item.dataset.pick = watch.id;
      item.dataset.label = watch.brand + " " + watch.name;
      item.innerHTML = '<svg class="icon" aria-hidden="true"><use></use></svg><span></span>';
      return item;
    }
  };
}
