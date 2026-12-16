export function readPriceRange(minInput, maxInput) {
  const min = minInput === "" ? 0 : Number(minInput);
  const max = maxInput === "" ? Infinity : Number(maxInput);
  if (!Number.isSafeInteger(min) || min < 0 ||
      (maxInput !== "" && (!Number.isSafeInteger(max) || max < 0))) {
    return { error: "Укажите цену целым неотрицательным числом в BYN." };
  }
  if (min > max) {
    return { error: "Цена «От» должна быть меньше цены «До» или равна ей." };
  }
  return { min, max, error: "" };
}

export function filterWatches(watches, { brand = "", query = "", min = 0,
                                        max = Infinity, sort = "" } = {}) {
  const normalizedQuery = query.trim().toLocaleLowerCase("ru");
  const matches = watches.filter((watch) => {
    const searchable = `${watch.brand} ${watch.name} ${watch.reference}`.toLocaleLowerCase("ru");
    return (!brand || watch.brand === brand) &&
      watch.price >= min && watch.price <= max &&
      searchable.includes(normalizedQuery);
  });

  if (sort === "price-asc") {
    matches.sort((a, b) => a.price - b.price);
  } else if (sort === "price-desc") {
    matches.sort((a, b) => b.price - a.price);
  }
  return matches;
}