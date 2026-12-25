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
