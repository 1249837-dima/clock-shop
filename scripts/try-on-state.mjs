const santosStraps = ["steel", "leather"];

export function getTryOn(watch) {
  const options = watch?.tryOn;
  if (!Array.isArray(options?.straps) || options.straps.length < 2) return null;
  const ids = options.straps.map((strap) => strap?.id);
  if (!ids.every(id => typeof id === "string" && /^[a-z][a-z0-9-]*$/.test(id)) ||
      new Set(ids).size !== ids.length || !ids.includes(options.defaultStrap)) return null;
  if (options.model === "santos-medium") {
    if (ids.length !== santosStraps.length || !santosStraps.every(id => ids.includes(id))) return null;
  } else if (options.model !== "strap-options" || options.defaultStrap !== "standard") return null;

  const valid = options.straps.every(strap => {
    if (strap.request || strap.example || typeof strap.label !== "string" || !strap.label.trim() ||
        typeof strap.preview !== "string" ||
        !/^assets\/(?:watches\/)?[a-z0-9-]+\.(?:jpg|png|webp)$/.test(strap.preview)) return false;
    if (strap.head === undefined) return !strap.preview.includes("/nato-");
    return typeof strap.head === "string" && /^assets\/watches\/[a-z0-9-]+-head\.png$/.test(strap.head) &&
      strap.head === "assets/watches/" + watch.id + "-head.png" &&
      typeof strap.sku === "string" && /^031[A-Z]{3}\d{6}$/.test(strap.sku) &&
      strap.preview === "assets/watches/nato-" + strap.sku.toLowerCase() + ".png";
  });
  if (!valid || new Set(options.straps.map(({ preview }) => preview)).size !== options.straps.length) {
    return null;
  }
  return options;
}

export function selectStrap(options, id) {
  return options.straps.find((strap) => strap.id === id) ??
    options.straps.find((strap) => strap.id === options.defaultStrap);
}
