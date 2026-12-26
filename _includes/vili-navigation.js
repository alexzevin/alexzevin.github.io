// Tell the next page where the menu was, so it knows whether the line under it can slide or should open in place.
const root = document.documentElement;
const menuTop = () => document.querySelector("nav").getBoundingClientRect().top;
addEventListener("pageswap", () => {
  root.classList.remove("menu-moved");
  try {
    sessionStorage.setItem("menuTop", menuTop());
  } catch {}
});
addEventListener("pagereveal", (e) => {
  let last = null;
  try {
    last = sessionStorage.getItem("menuTop");
    sessionStorage.removeItem("menuTop");
  } catch {}
  // Ignore a few pixels, since the title can settle while its font loads.
  root.classList.toggle("menu-moved", !!e.viewTransition && last !== null && Math.abs(last - menuTop()) > 8);
});
addEventListener("animationend", (e) => {
  if (e.animationName === "open-line") root.classList.remove("menu-moved");
});
// Once something has focus, end the opening fade, so nothing being used is hidden and it never plays twice.
addEventListener("focusin", () => root.classList.add("between"), { once: true });
// Switching languages keeps the reader in the same section.
addEventListener("click", (e) => {
  const link = e.target.closest(".lang a");
  if (!link) return;
  const here = [...document.querySelectorAll("main :is(h2, h3, section, details, .tr p)[id]")]
    .filter((s) => !s.parentElement.closest("details:not([open])") && s.getBoundingClientRect().top < innerHeight / 4)
    .pop();
  link.hash = here && scrollY > innerHeight / 2 ? here.id : "";
});
