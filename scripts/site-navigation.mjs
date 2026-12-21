const menu = document.querySelector("#mobile-menu");
const openMenu = document.querySelector("[data-menu-open]");
const narrowScreen = matchMedia("(max-width: 960px)");
let followingLink = false;

if (typeof menu.showModal === "function") {
  document.documentElement.classList.add("has-menu");
  openMenu.hidden = false;

  function closeMenu() {
    menu.close();
    openMenu.setAttribute("aria-expanded", "false");
  }

  openMenu.addEventListener("click", () => {
    followingLink = false;
    menu.showModal();
    menu.scrollTop = 0;
    openMenu.setAttribute("aria-expanded", "true");
  });
  menu.querySelector("[data-menu-close]").addEventListener("click", closeMenu);
  menu.addEventListener("cancel", (event) => {
    event.preventDefault();
    closeMenu();
  });
  menu.addEventListener("close", () => {
    if (!followingLink && narrowScreen.matches) openMenu.focus({ preventScroll: true });
  });
  menu.addEventListener("click", (event) => {
    const link = event.target.closest("a[href]");
    if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    followingLink = true;
    closeMenu();
    const destination = new URL(link.href);
    if (destination.origin === location.origin && destination.pathname === location.pathname && destination.hash) {
      requestAnimationFrame(() => document.getElementById(destination.hash.slice(1))?.focus({ preventScroll: true }));
    }
  });
  narrowScreen.addEventListener("change", (event) => {
    if (!event.matches && menu.open) closeMenu();
  });
}

// Animated Content (React Bits) adapted to native IntersectionObserver and CSS.
const reveal = "IntersectionObserver" in window && !matchMedia("(prefers-reduced-motion: reduce)").matches
  ? new IntersectionObserver((entries, observer) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.setAttribute("data-reveal-visible", "");
      observer.unobserve(entry.target);
    }
  }, { threshold: 0.12 }) : null;

export function revealItems(root = document) {
  if (!reveal) return;
  for (const section of root.querySelectorAll("[data-reveal]")) reveal.observe(section);
}
revealItems();
