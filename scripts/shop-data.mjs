const byn = new Intl.NumberFormat("ru-BY", {
  style: "currency",
  currency: "BYN",
  currencyDisplay: "code",
  maximumFractionDigits: 0,
});

export function formatByn(amount) {
  return byn.format(amount);
}

export async function fetchWatches() {
  const response = await fetch("data/watches.json");
  if (!response.ok) {
    throw new Error(`Ошибка загрузки каталога: ${response.status}`);
  }
  return response.json();
}
