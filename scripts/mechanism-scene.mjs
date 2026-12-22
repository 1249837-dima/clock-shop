import { introProgress, mechanismFrame, scrollProgress } from "./mechanism-timeline.mjs";

const track=document.querySelector("#mechanism-scene");
const sticky=track.querySelector(".scene-sticky");
const canvas=track.querySelector("canvas");
const preview=track.querySelector(".scene-preview");
const motion=matchMedia("(prefers-reduced-motion: reduce)");
let viewer;
let frame;
let introStart;
let autoplay=scrollY<12 && !motion.matches;
let last=-1;
let previousTime;

function render(progress) {
  if (progress === last) return;
  last = progress;
  preview.toggleAttribute("data-expanded", progress >= 0.5);
  viewer?.setFrame(progress, mechanismFrame(progress).parts);
}

function draw(time) {
  frame=undefined;
  const scroll=scrollProgress(track.getBoundingClientRect().top,track.offsetHeight,sticky.offsetHeight);
  if (motion.matches) {
    render(0);
    return;
  }
  if (autoplay && scroll<0.015) {
    introStart ??= time;
    const value=introProgress(time-introStart);
    if(value!==null) {
      render(value);
      queue();
      return;
    }
  }
  autoplay=false;
  // Ease into scroll control even when the intro is interrupted mid-flight.
  const dt = Math.min(64, time - (previousTime ?? time - 16));
  previousTime = time;
  if (last < 0 || Math.abs(last-scroll) < 0.001) render(scroll);
  else {
    render(last + (scroll-last) * (1-Math.exp(-dt/95)));
    queue();
  }
}

function queue() {
  frame ??= requestAnimationFrame(draw);
}

function resize() {
  track.toggleAttribute("data-scene-scroll", Boolean(viewer) && !motion.matches && sticky.offsetHeight <= innerHeight);
  queue();
}

window.addEventListener("scroll",queue,{passive:true});
window.addEventListener("resize",resize);
motion.addEventListener("change",()=>{autoplay=false;resize();});

try {
  const {mountWatch}=await import("./watch-viewer.mjs");
  canvas.hidden=false;
  viewer=mountWatch(canvas);
  preview.hidden=true;
  canvas.addEventListener("webglcontextlost", event => {
    event.preventDefault();
    preview.hidden=false;
    canvas.style.visibility="hidden";
    track.removeAttribute("data-scene-scroll");
  });
  canvas.addEventListener("webglcontextrestored", () => {
    canvas.style.visibility="";
    preview.hidden=true;
    resize();
  });
  last=-1;
} catch {
  canvas.hidden=true;
  autoplay=false;
}
resize();
