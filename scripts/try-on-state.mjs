const santosStraps = ["steel", "leather"];

export function getTryOn(watch) {
  const options = watch?.tryOn;
  if (options?.model !== "santos-medium" || !Array.isArray(options.straps) ||
      options.straps.length !== santosStraps.length ||
      !santosStraps.every((id) => options.straps.some((strap) => strap?.id === id)) ||
      !santosStraps.includes(options.defaultStrap)) return null;

  const valid = options.straps.every((strap) =>
    typeof strap.label === "string" && strap.label.trim() &&
    typeof strap.preview === "string" && /^assets\/[a-z0-9-]+\.webp$/.test(strap.preview));
  if (!valid || new Set(options.straps.map(({ preview }) => preview)).size !== options.straps.length) {
    return null;
  }
  return options;
}

export function selectStrap(options, id) {
  return options.straps.find((strap) => strap.id === id) ??
    options.straps.find((strap) => strap.id === options.defaultStrap);
}
