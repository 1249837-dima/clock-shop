const partWindows = {
  glass: [0.15, 0.30],
  bezel: [0.22, 0.40],
  hands: [0.40, 0.57],
  dial: [0.48, 0.70],
  movement: [0.62, 0.88],
};

function clamp(value) {
  return Math.min(1, Math.max(0, value));
}

function interval(progress, from, to) {
  const fraction = clamp((progress - from) / (to - from));
  return fraction * fraction * (3 - 2 * fraction);
}

export function scrollProgress(top, trackHeight, stickyHeight) {
  const travel = trackHeight - stickyHeight;
  return travel > 0 ? clamp(-top / travel) : 0;
}

export function introProgress(elapsed) {
  if (elapsed < 1700) return clamp(elapsed / 1700);
  if (elapsed <= 2200) return 1;
  if (elapsed < 3400) return 1 - (elapsed - 2200) / 1200;
  return null;
}

export function mechanismFrame(progress) {
  const phase = progress >= 0.70 ? 3 : progress >= 0.40 ? 2 : progress >= 0.15 ? 1 : 0;
  const parts = Object.fromEntries(
    Object.entries(partWindows).map(([name, [from, to]]) => [name, interval(progress, from, to)]),
  );
  return { phase, parts };
}
