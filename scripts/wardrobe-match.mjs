// Editorial pairings, ordered by strength. No popularity or sales data.
export const pairings = {
  "rolex-datejust-36":["suit city evening","Синий циферблат сочетается с тёмным пиджаком, а сталь — со светлой джинсовой тканью."],
  "omega-speedmaster-moonwatch":["sport city travel","Шкала и три счётчика поддержат спортивный силуэт куртки."],
  "cartier-santos-medium":["suit evening city","Попробуйте кожу под пиджак, а стальной браслет — с открытым манжетом рубашки."],
  "longines-spirit-zulu-time-39":["travel city suit","Для поездок со сменой часовых поясов. Сочетайте с лёгким пиджаком без галстука."],
  "breitling-navitimer-b01-43":["travel sport","Крупный хронограф лучше оставить главным акцентом и выбрать однотонный верх."],
  "audemars-piguet-royal-oak-41":["city evening sport","Грани браслета перекликаются с чётким кроем жакета."],
  "patek-philippe-calatrava-6119g":["suit evening","Классический круглый корпус и кожаный ремешок подойдут к строгим туфлям."],
  "rolex-air-king-126900":["city sport","Контрастная разметка хорошо читается на фоне однотонного трикотажа."],
  "rolex-oyster-perpetual-126000":["city suit","Сдержанный синий циферблат дополнит и белую рубашку, и тёмный деним."],
  "rolex-explorer-ii-1655":["travel sport city","Сочетайте с полевой курткой и плотными натуральными тканями."],
  "rolex-gmt-master-ii-16710":["travel city","Красный участок безеля можно повторить в небольшой детали одежды."],
  "rolex-cellini-moonphase-50535":["evening suit","Лунная фаза добавляет деталь, заметную вблизи, а кожа поддерживает строгий образ."],
  "rolex-milgauss-1019":["city suit","Сталь и умеренный диаметр подходят к рубашке с узкой манжетой."],
  "omega-planet-ocean-blue":["sport travel","Синий акцент сочетается со светлой ветровкой и морской палитрой."],
  "omega-planet-ocean-black":["sport city","Тёмный циферблат и крупный корпус дополнят монохромный спортивный образ."],
  "omega-ploprof-166077":["sport travel","Выразительный асимметричный корпус лучше носить с открытым запястьем."],
  "omega-speedmaster-145012":["sport city","Винтажный хронограф сочетается с потёртым денимом и кожаной курткой."],
  "cartier-pasha-2324":["evening city suit","Компактный круглый корпус оставит место для других украшений."],
  "cartier-santos-galbee-1564":["evening suit","Миниатюрный силуэт и углы корпуса подчёркивают геометрию вечернего костюма."],
  "longines-pulsometer-l2801":["suit city","Кожаный ремешок можно подобрать в тон ремню, а хронограф оживит строгий комплект."],
  "longines-legend-diver-bronze":["city travel sport","Бронза и кожа особенно хорошо сочетаются с оттенками табака и хаки."],
  "patek-world-time-5131r":["travel evening suit","Мировое время и выразительный циферблат — акцент для вечернего выхода в поездке."],
  "patek-calatrava-officier-3960":["suit evening","Небольшой диаметр и кожаный ремешок сочетаются с классической сорочкой."],
  "tudor-black-bay-58-gold":["sport evening","Золотой корпус добавит тёплый акцент к тёмному спортивному жакету."],
  "tissot-pr516-gl":["city sport","Стальной винтажный браслет подойдёт к повседневной одежде в стиле ретро."]
};

export function rank(watches, {looks = [], size = "", budget = ""}) {
  const choices = new Set(looks);
  const matches = [];
  for (const watch of watches) {
    if (budget !== "" && watch.price > Number(budget)) continue;
    const mm = parseFloat(watch.size.replace(",","."));
    const group = !Number.isFinite(mm) ? "" : mm <= 36 ? "small" : mm <= 40 ? "medium" : "large";
    if (size && group !== size) continue;
    const [tags,tip] = pairings[watch.id] ?? ["",watch.strap];
    const styles = tags.split(" ");
    const fit = styles.filter(tag => choices.has(tag));
    if (choices.size && !fit.length) continue;
    const score = fit.length * 10 + Number(choices.has(styles[0]));
    matches.push({watch,tip,fit,score});
  }
  return matches.sort((a,b) => b.score - a.score || a.watch.price - b.watch.price);
}

// Two different watches, one total budget. Each needs its own occasion.
export function weeklyPair(matches, looks, budget) {
  if (looks.length < 2) return null;
  let best = null;
  for (const [i,a] of matches.entries()) {
    for (const b of matches.slice(i+1)) {
      const total = a.watch.price + b.watch.price;
      if (budget !== "" && total > Number(budget)) continue;
      if (new Set([...a.fit,...b.fit]).size !== looks.length) continue;
      for (const left of a.fit) for (const right of b.fit) {
        if (left === right) continue;
        const primary = m => pairings[m.watch.id][0].split(" ")[0];
        const score = Number(primary(a) === left) + Number(primary(b) === right);
        if (!best || score > best.score || (score === best.score && total < best.total)) {
          best = {total,score,items:[{watch:a.watch,look:left},{watch:b.watch,look:right}]};
        }
      }
    }
  }
  return best;
}
