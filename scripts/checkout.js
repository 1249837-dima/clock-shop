import { setWatchImage } from "./watch-media.mjs";
import { getCartItems, getTotal } from "./cart-state.mjs";
import { validateCheckout } from "./checkout-validation.mjs";
import { fetchWatches, formatByn } from "./shop-data.mjs";
import { accountUrl, api, notifyShop, watchShop } from "./account-client.mjs";

const form = document.querySelector("#checkout-form");
const layout = document.querySelector("#checkout-layout");
const empty = document.querySelector("#checkout-empty");
const guest = document.querySelector("[data-cart-guest]");
const status = document.querySelector("#checkout-status");
const list = document.querySelector("#checkout-items");
const total = document.querySelector("#checkout-total");
const summaryTitle = document.querySelector("#checkout-summary-title");
const confirmation = document.querySelector("#order-confirmation");
const submit = form.querySelector("button[type=submit]");
const fields = ["name", "email", "address"];
let watches;
let entries = [];
let needsReview = false;
let reading = 0;

function showSummary(items) {
  list.replaceChildren(...items.map(({watch,strap,quantity,subtotal})=>{
    const row=document.createElement("li");
    const description=document.createElement("div");
    const price=document.createElement("span");
    row.className="order-item";
    description.className="order-item-description";
    description.textContent=`${watch.brand} ${watch.name}`;
    if(strap) {
      const variant=document.createElement("span");
      variant.className="item-strap";
      variant.textContent=strap.label;
      description.append(variant);
    }
    const preview=strap?.preview ?? watch.photos?.[0]?.src;
    if (preview) {
      const thumbnail=new Image(48,58);
      thumbnail.alt="";
      setWatchImage(thumbnail, strap ?? watch.photos[0]);
      row.append(thumbnail);
    }
    const units=document.createElement("span");
    units.className="order-units";
    units.textContent=quantity+" шт.";
    price.className="order-item-price";
    price.textContent=formatByn(subtotal);
    row.append(description,units,price);
    return row;
  }));
  total.textContent=formatByn(getTotal(items));
}

function showGuest() {
  layout.hidden=empty.hidden=true;
  guest.hidden=false;
  guest.querySelector("a").href=accountUrl();
  status.textContent="";
}

async function refresh(review=false) {
  if(!confirmation.hidden) return;
  const revision=++reading;
  try {
    const next=(await api("cart")).entries;
    if(revision!==reading || !confirmation.hidden) return;
    if(review && JSON.stringify(entries)!==JSON.stringify(next)) {
      needsReview=true;
      status.textContent="Корзина изменилась. Проверьте обновлённый состав.";
    } else if(!needsReview) status.textContent="";
    entries=next;
    const items=getCartItems(entries,watches);
    showSummary(items);
    guest.hidden=true;
    empty.hidden=items.length>0;
    layout.hidden=items.length===0;
  } catch(error) {
    if(revision!==reading) return;
    if(error.status===401) showGuest();
    else status.textContent="Не удалось загрузить состав заказа.";
  }
}

function showError(field,message) {
  const input=form.elements.namedItem(field);
  const note=document.querySelector(`#checkout-${field}-error`);
  input.setAttribute("aria-invalid",String(Boolean(message)));
  note.hidden=!message;
  note.textContent=message ?? "";
}

for(const field of fields) form.elements.namedItem(field).addEventListener("input",()=>showError(field));
submit.addEventListener("click", (event) => {
  if (event.detail > 1) event.preventDefault();
});
form.addEventListener("keydown", (event) => {
  if (event.repeat && (event.key === "Enter" || (event.key === " " && event.target === submit))) {
    event.preventDefault();
  }
});
form.addEventListener("submit",async(event)=>{
  event.preventDefault();
  if(submit.disabled || !confirmation.hidden) return;
  const details=Object.fromEntries(new FormData(form));
  const errors=validateCheckout(details);
  for(const field of fields) showError(field,errors[field]);
  const first=fields.find((field)=>errors[field]);
  if(first) {
    status.textContent="Проверьте обязательные поля.";
    form.elements.namedItem(first).focus();
    return;
  }
  if(needsReview) {
    needsReview=false;
    status.textContent="Подтвердите обновлённый состав заказа ещё раз.";
    return;
  }
  submit.disabled=true;
  const items=getCartItems(entries,watches);
  try {
    const {number}=await api("order",{entries,details});
    showSummary(items);
    summaryTitle.textContent="Состав оформленного заказа";
    form.reset();
    form.hidden=true;
    document.querySelector("#order-number").textContent=number;
    status.textContent="";
    confirmation.hidden=false;
    document.querySelector("#order-confirmation-title").focus();
    notifyShop();
  } catch(error) {
    if(error.status===409) {
      await refresh();
      needsReview=false;
    }
    if(error.status===401) showGuest();
    else status.textContent=error.message;
  } finally {
    submit.disabled=false;
  }
});

try {
  watches=await fetchWatches();
  await refresh();
  watchShop(()=>refresh(true));
} catch {
  status.textContent="Не удалось загрузить состав заказа.";
}
