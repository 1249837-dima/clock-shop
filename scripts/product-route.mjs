export function productUrl(watchId) {
  return `product.html?${new URLSearchParams({ id: watchId })}`;
}

export function findWatch(watches, queryString) {
  const id = new URLSearchParams(queryString).get("id");
  return watches.find((watch) => watch.id === id);
}
