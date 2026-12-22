const clamp = x => Math.max(0, Math.min(1,x));
function ease(t, start, end) {
  const x = clamp((t-start)/(end-start));
  return x*x*x*(10+x*(6*x-15));
}

// Orthographic projection along the axis of the crown-facing three-quarter view.
// Each successive clearance carries all the components in front of it.
export function assemblyAt(progress, width=1774, height=1260) {
  const shell = ease(progress, 0, .52);
  const plate = ease(progress, .18, .77);
  const calibre = ease(progress, .42, .99);
  const movement = 1369 - 411*calibre;
  const dial = movement - 8 - 399*plate;
  const bezel = dial - 5 - 396*shell;
  const glass = bezel - 8 - 132*ease(progress,0,.37);
  const left = glass - 172;
  const right = 1764;
  // Fit the current spread instead of reserving the full exploded width at rest.
  const vertical = height / 862;
  const horizontal = width / (right - left + 20);
  // Smooth minimum keeps the camera speed continuous as the limiting axis changes.
  const ratio = Math.min(vertical,horizontal)/Math.max(vertical,horizontal);
  const zoom = Math.min(vertical,horizontal) / Math.pow(1+ratio**10, .1);
  return { movement, dial, bezel, glass, center:(left+right)/2,
    zoom, shell, plate, calibre };
}

export const cycleDuration = 7600;
export function introAt(ms) {
  if (ms < 400) return 0;
  if (ms < 4000) return (ms-400)/3600;
  if (ms < 5000) return 1;
  return Math.max(0,(cycleDuration-ms)/2600);
}

export function follow(current, destination, dt) {
  const gap = destination-current;
  return Math.abs(gap)<0.0002 ? destination : current + gap * (1-Math.exp(-Math.min(dt,70)/150));
}
