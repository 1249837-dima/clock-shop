import {assemblyAt, introAt, follow, cycleDuration} from "./assembly-motion.mjs";

const track=document.querySelector("#mechanism-scene");
const stage=track.querySelector(".scene-sticky");
const image=track.querySelector(".scene-preview");
const canvas=track.querySelector(".scene-canvas");
const ctx=canvas.getContext("2d");
const quiet=matchMedia("(prefers-reduced-motion: reduce)");
let elapsed=0, previous, raf, progress=0, automatic=false;
let visible=true;

// Source rectangles in the transparent artwork, including the optical axis
// of each part. Match the diameters once, then move the rigid parts as units.
const pieces = {
  case:[1168,0,606,887,1369,431,1,1],
  movement:[773,192,395,482,969,434,.84,.89],
  dial:[380,178,393,500,572,428,.892,.922],
  bezel:[0,178,380,516,193,435,1.024,.966]
};
function piece(key,x) {
  const [sx,sy,w,h,cx,cy,scaleX,scaleY]=pieces[key];
  ctx.drawImage(image,sx,sy,w,h,x+(sx-cx)*scaleX,(sy-cy)*scaleY,w*scaleX,h*scaleY);
}
function crystal(x,reveal) {
  ctx.save();
  ctx.translate(x,0);
  ctx.beginPath();
  ctx.ellipse(0,0,144,200,0,0,Math.PI*2);
  ctx.fillStyle="rgba(210,234,242,.035)";
  ctx.fill();
  ctx.lineWidth=2;
  ctx.strokeStyle="rgba(208,228,242,"+(.12+.37*reveal)+")";
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(-4,0,144,200,0,2.4,4.52);
  ctx.strokeStyle="rgba(253,254,255,"+(.14+.72*reveal)+")";
  ctx.lineWidth=4;
  ctx.stroke();
  ctx.clip();
  ctx.fillStyle="rgba(230,244,255,.075)";
  ctx.rotate(.38);
  ctx.fillRect(-120+reveal*120,-260,26,520);
  ctx.restore();
}
function draw(t) {
  const a=assemblyAt(t,canvas.width,canvas.height);
  ctx.setTransform(1,0,0,1,0,0);
  ctx.clearRect(0,0,canvas.width,canvas.height);
  ctx.translate(canvas.width/2,canvas.height/2-14*a.zoom);
  ctx.scale(a.zoom,a.zoom);
  ctx.translate(-a.center,0);
  piece("case",1369);
  piece("movement",a.movement);
  piece("dial",a.dial);
  piece("bezel",a.bezel);
  crystal(a.glass,a.shell);
}
function scrollValue() {
  const travel=track.offsetHeight-stage.offsetHeight;
  return travel>0 ? Math.max(0,Math.min(1,-track.getBoundingClientRect().top/travel)) : 0;
}
function tick(now) {
  raf=undefined;
  if (!visible || quiet.matches || document.hidden) return;
  const dt=now-(previous??now-16);
  previous=now;
  const goal=scrollValue();
  if (automatic && goal>0) automatic=false;
  if (automatic) {
    elapsed+=Math.min(100,dt);
    progress=introAt(elapsed);
    if(elapsed>=cycleDuration) automatic=false;
  } else progress=follow(progress,goal,dt);
  draw(progress);
  if (automatic || progress!==goal) queue();
}
function queue() {
  if (visible && !quiet.matches) raf??=requestAnimationFrame(tick);
}
function layout() {
  const ratio=Math.min(2, Math.max(1.5, window.devicePixelRatio || 1));
  const width=Math.round(canvas.clientWidth*ratio);
  const height=Math.round(canvas.clientHeight*ratio);
  if(width && height && (width!==canvas.width || height!==canvas.height)){
    canvas.width=width;
    canvas.height=height;
    ctx.imageSmoothingQuality="high";
    draw(progress);
  }
  track.toggleAttribute("data-scene-scroll",!quiet.matches && stage.offsetHeight<=innerHeight+1);
  if(quiet.matches) {
    automatic=false;
    progress=0;
    draw(progress);
  } else queue();
}
async function mount() {
  if (!ctx) return;
  try { await image.decode(); } catch { return; }
  draw(0);
  image.hidden=true;
  canvas.hidden=false;
  automatic=!quiet.matches && scrollY<10 && (!location.hash || location.hash==="#top");
  new ResizeObserver(layout).observe(canvas);
  document.addEventListener("visibilitychange",()=>{previous=undefined;queue();});
  addEventListener("scroll",queue,{passive:true});
  addEventListener("resize",layout);
  addEventListener("pageshow",layout);
  quiet.addEventListener("change",layout);
  new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;
    if(visible) queue();
  }).observe(track);
  layout();
}
mount();
