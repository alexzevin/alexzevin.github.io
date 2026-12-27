const system = matchMedia("(prefers-reduced-motion: reduce)");
const preferences = document.querySelector(".accessibility");
const disclosure = preferences.querySelector("button");
const settings = document.getElementById("motion-settings");
const motionSwitch = settings.querySelector("button");
const note = document.getElementById("motion-note");
const root = document.documentElement;
let chosen = root.classList.contains("reduce-motion");

export function reduceMotion() {
  return system.matches || chosen;
}

function sync() {
  const reduce = reduceMotion();
  root.classList.toggle("reduce-motion", reduce);
  motionSwitch.setAttribute("aria-checked", reduce);
  motionSwitch.setAttribute("aria-disabled", system.matches);
  note.hidden = !system.matches;
  if (system.matches) motionSwitch.setAttribute("aria-describedby", note.id);
  else motionSwitch.removeAttribute("aria-describedby");
}

function update() {
  // Turning motion back on doesn't replay the entrance.
  root.classList.add("entered");
  sync();
  dispatchEvent(new Event("motionchange"));
}

// The setting may have changed on another page or in another tab.
function reload() {
  try {
    const saved = localStorage.getItem("reduceMotion") === "true";
    if (saved === chosen) return;
    chosen = saved;
    update();
  } catch {}
}

function showSettings(open) {
  settings.hidden = !open;
  disclosure.setAttribute("aria-expanded", open);
  if (open) motionSwitch.focus({ preventScroll: true });
}

disclosure.onclick = () => showSettings(settings.hidden);
motionSwitch.onclick = () => {
  if (system.matches) return;
  chosen = !chosen;
  update();
  try {
    if (chosen) localStorage.setItem("reduceMotion", "true");
    else localStorage.removeItem("reduceMotion");
  } catch {}
};
preferences.onkeydown = (event) => {
  if (event.key === "Escape" && !settings.hidden) {
    showSettings(false);
    disclosure.focus({ preventScroll: true });
  }
};

function dismissSettings(event) {
  if (!settings.hidden && !preferences.contains(event.target)) showSettings(false);
}

document.addEventListener("pointerdown", dismissSettings);
document.addEventListener("focusin", dismissSettings);
system.addEventListener?.("change", update);
addEventListener("storage", reload);
addEventListener("pageshow", (event) => event.persisted && reload());
sync();
disclosure.hidden = false;
