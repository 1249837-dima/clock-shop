export function productUrl(watchId, filters) {
  const params = new URLSearchParams(filters);
  params.set("id", watchId);
  return `product.html?${params}`;
}

export function findWatch(watches, queryString) {
  const id = new URLSearchParams(queryString).get("id");
  return watches.find((watch) => watch.id === id);
}
