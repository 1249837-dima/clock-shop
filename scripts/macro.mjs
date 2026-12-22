const section = document.querySelector("#macro");
const details = [
  ["Безель",17,36,"Полированный ободок обрамляет циферблат и защищает край стекла."],
  ["Стрелки",31,48,"Часовая и минутная стрелки закреплены на соосных втулках. За один оборот минутной стрелки часовая проходит одну отметку."],
  ["Циферблат",30,39,"Сквозь фигурное окно в зелёном циферблате видны детали механизма. Такую конструкцию называют открытым сердцем."],
  ["Механизм",53,43,"Энергия заводной пружины передаётся через зубчатые колёса. Спуск дозирует её в такт колебаниям баланса."],
  ["Корпус",91,48,"Рифлёная головка связана с механизмом через заводной вал. С её помощью заводят часы и выставляют время."]
];
section.innerHTML = `<div class="frame macro-inner">
  <div class="macro-copy"><p>Устройство часов</p><h2></h2><p aria-live="polite"></p>
    <div class="macro-tabs" role="group" aria-label="Деталь"></div>
  </div>
  <div class="macro-image">
    <img width="1774" height="887" loading="lazy" src="assets/jazzmaster-study.png" alt="Разобранные часы с зелёным циферблатом и коричневым ремешком">
    <div class="lens" aria-hidden="true"></div>
  </div>
</div>`;
const tabs = section.querySelector(".macro-tabs");
const image = section.querySelector(".macro-image");
const lens = image.querySelector(".lens");
function magnify(x,y) {
  const size = lens.offsetWidth;
  const w = image.clientWidth, h = image.clientHeight;
  const left = Math.max(0, Math.min(w-size,w*x-size/2));
  const top = Math.max(0, Math.min(h-size,h*y-size/2));
  lens.style.transform = "translate("+left+"px,"+top+"px)";
  lens.style.backgroundPosition = (w*x* -1.4-left)+"px "+(h*y* -1.4-top)+"px";
  lens.style.backgroundSize = w*2.4+"px auto";
}
let selected = 3;
function choose(i) {
  selected = i;
  const [name,x,y,description] = details[i];
  section.querySelector("h2").textContent = name;
  section.querySelector("[aria-live]").textContent = description;
  [...tabs.children].forEach((el,k)=>el.setAttribute("aria-pressed", String(i===k)));
  magnify(x/100,y/100);
}
details.forEach(([name],i) => {
  const button = document.createElement("button");
  button.textContent = name;
  button.onclick = () => choose(i);
  tabs.append(button);
});
image.onpointermove = image.onpointerdown = e => {
  const rect = image.getBoundingClientRect();
  magnify((e.clientX-rect.left)/rect.width,(e.clientY-rect.top)/rect.height);
};
image.onpointerleave = () => choose(selected);
new ResizeObserver(()=>choose(selected)).observe(image);
choose(selected);
