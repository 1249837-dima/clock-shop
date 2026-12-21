export function getWristVideo(watch) {
  const { player, source, author } = watch?.wristVideo ?? {};
  if (typeof author !== "string" || !author.trim()) return null;
  try {
    const playerUrl = new URL(player);
    const sourceUrl = new URL(source);
    if (playerUrl.origin !== "https://embed.vhx.tv" ||
        !/^\/videos\/\d+$/.test(playerUrl.pathname) ||
        sourceUrl.origin !== "https://watch.the1916company.com" ||
        !sourceUrl.pathname.startsWith("/videos/")) return null;
    return { player: playerUrl.href, source: sourceUrl.href, author: author.trim() };
  } catch {
    return null;
  }
}
