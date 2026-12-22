import {showCardMedia} from "./watch-media.mjs";
import {formatByn} from "./shop-data.mjs";
import {productUrl} from "./product-route.mjs";

const reduced = matchMedia("(prefers-reduced-motion: reduce)");
export function collectionView(grid,picks,create) {
  const cache = new Map();
  const dialog = document.querySelector("#inspection");
  const arrows = dialog.querySelectorAll(".inspect-nav button");
  const photo = dialog.querySelector("figure");
  let models = [], filters, current = 0;
  let previousIds = "";
  const reveal = new IntersectionObserver((entries, observer) => {
    let n=0;
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const card = entry.target;
      observer.unobserve(card);
      if (!reduced.matches && !card.matches(":focus-within")) {
        card.querySelector("figure").animate([
          {opacity:.35, transform:"translateY(10px)"},
          {opacity:1,transform:"none"}
        ],{duration:350,delay:Math.min(n++,2)*45,easing:"cubic-bezier(.2,.7,.25,1)",fill:"backwards"});
      }
    }
  },{rootMargin:"0px 0px 40px"});
  function updateLayout(change) {
    const before = new Map();
    if (!reduced.matches) for (const card of grid.children) {
      const rect=card.getBoundingClientRect();
      if (rect.bottom>0 && rect.top<innerHeight) before.set(card,rect);
    }
    change();
    for (const [card,old] of before) {
      if (!card.isConnected) continue;
      const now=card.getBoundingClientRect();
      if (now.top>innerHeight || now.bottom<0) continue;
      const dx=old.left-now.left, dy=old.top-now.top;
      if (Math.abs(dx)+Math.abs(dy)<2) continue;
      card.getAnimations().forEach(animation=>animation.cancel());
      card.animate([{transform:"translate("+dx+"px,"+dy+"px)"},{transform:"none"}],
        {duration:270,easing:"cubic-bezier(.2,.7,.25,1)"});
    }
  }
  function render(items,params) {
    models=items;
    filters=params;
    const ids=items.map(w=>w.id).join(",");
    const cards=items.map(watch=>{
      if(!cache.has(watch.id)) {
        const card=create(watch,params).firstElementChild;
        const inspect=card.querySelector(".inspect");
        inspect.setAttribute("aria-label","Осмотр "+watch.brand+" "+watch.name);
        inspect.onclick=()=>{
          current=models.indexOf(watch);
          display(0);
          dialog.showModal();
        };
        cache.set(watch.id,card);
        reveal.observe(card);
      }
      const card=cache.get(watch.id);
      card.querySelector(".watch-open").href=productUrl(watch.id,params);
      return card;
    });
    if (ids!==previousIds) updateLayout(()=>{
      const next=new Set(cards);
      for(const old of [...grid.children]) if (!next.has(old)) old.remove();
      cards.forEach((card,i)=>{
        if(grid.children[i]!==card) grid.insertBefore(card,grid.children[i]??null);
      });
    });
    previousIds=ids;
  }
  function display(step) {
    current=(current+step+models.length)%models.length;
    const w=models[current];
    showCardMedia(photo,w);
    photo.append(picks.control(w));
    picks.refresh();
    dialog.querySelector(".watch-brand").textContent=w.brand+" · "+w.reference;
    dialog.querySelector("h2").textContent=w.name;
    dialog.querySelector(".inspect-spec").textContent=[w.size,w.caseMaterial,w.winding,w.strap].join(" · ");
    dialog.querySelector(".watch-price").textContent=formatByn(w.price);
    dialog.querySelector("a").href=productUrl(w.id,filters);
    dialog.querySelector("output").value=(current+1)+" / "+models.length;
    arrows.forEach(btn=>btn.disabled=models.length===1);
    if(step && !reduced.matches) photo.animate([{opacity:.55,transform:"translateX("+step*8+"px)"},{opacity:1,transform:"none"}],{duration:200});
  }
  dialog.querySelector("a").onclick=event=>{
    if(event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    history.replaceState({...history.state,catalogWatch:models[current].id},"");
    dialog.close();
  };
  dialog.querySelector(".dismiss").onclick=()=>dialog.close();
  arrows[0].onclick=()=>display(-1);
  arrows[1].onclick=()=>display(1);
  dialog.onkeydown=event=>{
    if(models.length>1 && ["ArrowRight","ArrowLeft"].includes(event.key)) {
      event.preventDefault();
      display(event.key==="ArrowRight"?1:-1);
    }
  };
  let touch;
  photo.addEventListener("touchstart",e=>{touch=e.touches[0];},{passive:true});
  photo.addEventListener("touchend",e=>{
    if(!touch || models.length<2) return;
    const dx=e.changedTouches[0].clientX-touch.clientX;
    if(Math.abs(dx)>50 && Math.abs(dx)>Math.abs(e.changedTouches[0].clientY-touch.clientY)) display(dx<0?1:-1);
    touch=null;
  });
  return {render,updateLayout};
}
