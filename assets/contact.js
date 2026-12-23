const dialog = document.querySelector("#contact");
const shade = dialog.querySelector(".shade");
const systemMotion = matchMedia("(prefers-reduced-motion: reduce)");
const email = document.querySelector("#email");
const copy = email.querySelector(".copy");
const manual = email.querySelector("#manual");
const address = manual.querySelector("input");
const status = email.querySelector("[role=status]");
const previous = dialog.querySelector(".previous");
const employers = dialog.querySelector("#employers");
const toggle = previous.querySelector(".toggle");
let active;
let closing = false;
let copyTimeout;
let copyRequest = 0;
const motion = [];

function mailto() {
  return decodeURIComponent(atob("bWFpbHRvOnJlc3VtZSU0MGFsZXh6ZXZpbi5jb20="));
}
function launchMail() {
  location.href = mailto();
}

function resetCopy() {
  clearTimeout(copyTimeout);
  copyRequest++;
  copy.classList.remove("success");
  status.textContent = "";
  manual.hidden = true;
  address.value = "";
  email.querySelector(".actions").hidden = false;
}

copy.onclick = async () => {
  const request = ++copyRequest;
  clearTimeout(copyTimeout);
  const value = mailto().slice(7);
  try {
    await navigator.clipboard.writeText(value);
    if (request !== copyRequest) return;
    copy.classList.add("success");
    status.textContent = "Email address copied";
    copyTimeout = setTimeout(resetCopy, 1800);
  } catch {
    if (request !== copyRequest) return;
    resetCopy();
    email.querySelector(".actions").hidden = true;
    manual.hidden = false;
    address.value = value;
    address.focus();
    address.select();
  }
};
manual.querySelector("button").onclick = () => {
  resetCopy();
  copy.focus();
};
email.querySelector(".launch").onclick = launchMail;

function animate(element, frames, duration, delay = 0, easing = "cubic-bezier(.22,.75,.15,1)") {
  const animation = element.animate(frames, {
    duration,
    delay,
    easing,
    fill: closing ? "both" : "backwards",
  });
  motion.push(animation);
  return animation;
}

function settle() {
  for (const animation of motion) {
    animation.onfinish = null;
    animation.cancel();
  }
  motion.length = 0;
  dialog.querySelector(".ghost")?.remove();
}
function transformBetween(start, end) {
  const x = start.left + start.width / 2 - end.left - end.width / 2;
  const y = start.top + start.height / 2 - end.top - end.height / 2;
  return `translate(${x}px,${y}px) scale(${start.width / end.width},${start.height / end.height})`;
}
function expandCard(card, origin) {
  const easing = "cubic-bezier(.28,.05,.14,1)";
  animate(
    card,
    [{ transform: transformBetween(origin, card.getBoundingClientRect()) }, { transform: "none" }],
    350,
    0,
    easing,
  );
  animate(
    card,
    [
      { borderRadius: "50%", backgroundColor: "#ffffff14", boxShadow: "inset 0 0 0 5px white" },
      {
        borderRadius: "21px",
        backgroundColor: getComputedStyle(card).backgroundColor,
        boxShadow: "inset 0 0 0 0 transparent",
      },
    ],
    110,
    0,
    easing,
  );
  for (const child of card.children) animate(child, [{ opacity: 0 }, { opacity: 1 }], 100, 30);
}

function setEmployersExpanded(expanded) {
  previous.setAttribute("aria-expanded", expanded);
  employers.setAttribute("aria-hidden", !expanded);
}

previous.onclick = () => {
  toggle.getAnimations?.().forEach((animation) => animation.cancel());
  setEmployersExpanded(previous.getAttribute("aria-expanded") !== "true");
};

function animateEmployers() {
  const easing = "cubic-bezier(.2,.72,.25,1)";
  const badges = previous.querySelectorAll(".badge");
  const step = badges[1].offsetLeft - badges[0].offsetLeft;
  badges.forEach((badge, index) => {
    const distance = index - (badges.length - 1) / 2;
    animate(
      badge,
      [
        { transform: `translateX(${-distance * step}px) scale(.7)`, opacity: 0 },
        { transform: `translate(${distance * 2}px,-3px) scale(1.04)`, opacity: 1, offset: 0.68 },
        { transform: "none", opacity: 1 },
      ],
      585,
      245 + index * 45,
      easing,
    );
  });
  animate(
    toggle,
    [
      { transform: "scale(1) rotate(0deg)" },
      {
        transform: "scale(1.18) rotate(100deg)",
        color: "var(--accent)",
        backgroundColor: "var(--wash)",
        offset: 0.48,
      },
      { transform: "scale(1) rotate(180deg)" },
    ],
    550,
    795,
    easing,
  );
}

function unfoldLetter(origin, ghost) {
  const back = email.querySelector(".back").getBoundingClientRect();
  const from = transformBetween(origin, back);
  // The folded envelope is centered on the pocket.
  const pivot = "50% calc(100% - var(--pocket) / 2)";
  const duration = 445;
  const easing = "cubic-bezier(.26,.64,.22,1)";
  const corners = [{ borderRadius: "50%" }, { borderRadius: "0 0 8px 8px" }];

  Object.assign(ghost.style, {
    width: back.width + "px",
    height: back.height + "px",
    top: back.top + "px",
    left: back.left + "px",
    opacity: "0",
  });
  animate(
    ghost,
    [
      { ...corners[0], transform: from, backgroundColor: "#ffffff12", color: "white" },
      { ...corners[1], transform: "none", backgroundColor: "#a8ccef", color: "transparent" },
    ],
    duration,
    0,
    easing,
  );
  animate(ghost, [{ opacity: 1 }, { opacity: 0 }], 250, 75, "ease-in-out").onfinish = () => ghost.remove();

  animate(
    email,
    [
      { transform: from, transformOrigin: pivot },
      { transform: "none", transformOrigin: pivot },
    ],
    duration,
    0,
    easing,
  );
  animate(email, [{ opacity: 0 }, { opacity: 1 }], 210, 65, "ease-in-out");
  for (const part of email.querySelectorAll(".back, .front, .outer")) {
    animate(part, corners, duration, 0, easing);
  }

  const edge = { transform: "perspective(1100px) rotateX(90deg)" };
  animate(
    email.querySelector(".outer"),
    [{ transform: "perspective(1100px) rotateX(0deg)" }, edge],
    211,
    350,
    "cubic-bezier(.42,0,.78,.65)",
  );
  animate(
    email.querySelector(".inner"),
    [edge, { transform: "perspective(1100px) rotateX(180deg)" }],
    221,
    561,
    "cubic-bezier(.22,.36,.48,1)",
  );
  animate(
    email.querySelector(".letter"),
    [{ transform: "translateY(calc(var(--lip) + var(--tuck) + var(--pocket) * var(--fold-depth, .42)))" }, { transform: "none" }],
    565,
    522,
    "cubic-bezier(.36,.02,.18,1)",
  );
  for (const child of email.querySelectorAll(".close,.actions,h2")) {
    const start = { opacity: 0 };
    if (child.matches(".actions")) start.visibility = "hidden";
    animate(child, [start, { opacity: 1 }], 210, 795);
  }
  animate(
    email.querySelector(".postmark-city"),
    [
      { opacity: 0, transform: "scale(1.3)" },
      { opacity: 1, transform: "scale(1)" },
    ],
    180,
    755,
  );
  animate(
    email.querySelector(".postmark-lines"),
    [{ clipPath: "inset(0 0 0 100%)" }, { clipPath: "inset(0)" }],
    380,
    855,
  );
}

function openPanel(trigger) {
  finishEntrance();
  if (dialog.open) return;
  const panel = document.getElementById(trigger.dataset.panel);
  active = { trigger, panel };
  panel.hidden = false;
  dialog.setAttribute("aria-label", trigger.getAttribute("aria-label"));
  panel.querySelector("h2").autofocus = true;
  dialog.showModal();
  panel.querySelector("h2").focus({ preventScroll: true });
  dialog.scrollTop = 0;
  if (reduceMotion() || !panel.animate) return;
  const origin = trigger.getBoundingClientRect();
  const ghost = document.createElement("div");
  ghost.className = "ghost";
  ghost.setAttribute("aria-hidden", "true");
  ghost.append(trigger.querySelector("svg").cloneNode(true));
  ghost.style.fontSize = getComputedStyle(trigger.querySelector("svg")).fontSize;
  dialog.append(ghost);
  trigger.classList.add("launching");
  animate(shade, [{ opacity: 0 }, { opacity: 1 }], panel === email ? 410 : 350);
  if (panel === email) unfoldLetter(origin, ghost);
  else {
    Object.assign(ghost.style, {
      left: origin.left + "px",
      top: origin.top + "px",
      width: origin.width + "px",
      height: origin.height + "px",
    });
    animate(ghost, [{ opacity: 1 }, { opacity: 0 }], 85).onfinish = () => ghost.remove();
    expandCard(panel, origin);
    if (panel.id === "linkedin") animateEmployers();
  }
}

function finishClose() {
  settle();
  const { trigger, panel } = active;
  dialog.close();
  panel.querySelector("h2").autofocus = false;
  panel.hidden = true;
  if (panel.id === "linkedin") setEmployersExpanded(false);
  trigger.classList.remove("launching");
  trigger.focus({ preventScroll: true });
  active = null;
  closing = false;
  resetCopy();
}

function closePanel() {
  if (closing || !active) return;
  closing = true;
  const { trigger, panel } = active;
  if (reduceMotion() || !panel.animate) {
    finishClose();
    return;
  }
  const current = panel.getBoundingClientRect();
  const opacity = getComputedStyle(panel).opacity;
  const dim = getComputedStyle(shade).opacity;
  settle();
  const box = panel.getBoundingClientRect();
  const target = trigger.getBoundingClientRect();
  const x = target.left + target.width / 2 - box.left - box.width / 2;
  const y = target.top + target.height / 2 - box.top - box.height / 2;
  trigger.classList.remove("launching");
  animate(shade, [{ opacity: dim }, { opacity: 0 }], 280);
  animate(
    panel,
    [
      { transform: transformBetween(current, box), opacity },
      { transform: `translate(${x}px,${y}px) scale(.13)`, opacity: 0 },
    ],
    280,
    0,
    "cubic-bezier(.5,.01,.5,1)",
  ).onfinish = finishClose;
}

function stopMotion() {
  if (closing) finishClose();
  else settle();
}

dialog.oncancel = (e) => {
  e.preventDefault();
  dismissPanel();
};
dialog.onclick = (e) => {
  if (e.target.closest(".close") || e.target.matches("dialog,.frame,.shade")) dismissPanel();
};
dialog.onkeydown = (e) => {
  if (e.key === "Tab") stopMotion();
};
window.addEventListener("resize", stopMotion);

function traceProfile() {
  const icon = document.querySelector(".profile-icon");
  if (reduceMotion() || !icon.animate) return;

  function write(path, delay, duration, opacity) {
    const ink = path.cloneNode();
    const length = path.getTotalLength() + 2;
    ink.style.opacity = "0";
    path.after(ink);
    path.animate(
      [{ opacity: 1 }, { opacity, offset: 0.18 }, { opacity, offset: 0.81 }, { opacity: 1 }],
      { delay, duration: duration + 125, easing: "ease-in-out" },
    );
    ink.style.strokeDasharray = String(length);
    const stroke = ink.animate(
      [
        { strokeDashoffset: length, opacity: 1, easing: "ease-in-out" },
        { strokeDashoffset: 0, opacity: 1, offset: duration / (duration + 65) },
        { strokeDashoffset: 0, opacity: 0 },
      ],
      { delay: delay + 78, duration: duration + 65 },
    );
    stroke.onfinish = stroke.oncancel = () => ink.remove();
  }

  const start = 3150;
  const [outline, ...lines] = icon.querySelectorAll("path");
  write(outline, start, 570, 0.37);
  lines.forEach((line, i) => write(line, start + 178 + i * 100, 175, 0.12));
  const badge = icon.querySelector("use");
  badge.style.transformOrigin = "34.5px 34px";
  badge.animate(
    [
      { transform: "scale(1)" },
      { transform: "scale(.88)", offset: 0.29 },
      { transform: "scale(1.055)", offset: 0.76 },
      { transform: "scale(1)" },
    ],
    { delay: start, duration: 690, easing: "ease-in-out" },
  );
}

function finishEntrance() {
  for (const animation of preferences.getAnimations?.() ?? []) animation.finish();
  for (const animation of document.querySelector("main").getAnimations?.({ subtree: true }) ?? []) {
    if (animation.animationName) animation.finish();
    else if (animation.effect?.target?.closest(".profile-icon")) animation.cancel();
  }
}

const preferences = document.querySelector(".accessibility");
const disclosure = preferences.querySelector("button");
const settings = document.getElementById("motion-settings");
const motionSwitch = settings.querySelector("button");
const motionNote = document.getElementById("motion-note");
const root = document.documentElement;
let siteMotionReduced = root.classList.contains("reduce-motion");

function reduceMotion() {
  return systemMotion.matches || siteMotionReduced;
}

function syncMotion() {
  const reduce = reduceMotion();
  root.classList.toggle("reduce-motion", reduce);
  motionSwitch.setAttribute("aria-checked", reduce);
  motionSwitch.setAttribute("aria-disabled", systemMotion.matches);
  motionNote.hidden = !systemMotion.matches;
  if (systemMotion.matches) motionSwitch.setAttribute("aria-describedby", motionNote.id);
  else motionSwitch.removeAttribute("aria-describedby");
}

function updateMotion() {
  finishEntrance();
  stopMotion();
  root.classList.add("entered");
  syncMotion();
}

function showSettings(open) {
  settings.hidden = !open;
  disclosure.setAttribute("aria-expanded", open);
  if (open) motionSwitch.focus({ preventScroll: true });
}

disclosure.onclick = () => showSettings(settings.hidden);
motionSwitch.onclick = () => {
  if (systemMotion.matches) return;
  siteMotionReduced = !siteMotionReduced;
  updateMotion();
  try {
    if (siteMotionReduced) localStorage.setItem("reduceMotion", "true");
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
systemMotion.addEventListener?.("change", updateMotion);
syncMotion();
preferences.addEventListener("focusin", finishEntrance);
disclosure.hidden = false;

function upgradeLink(link) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = link.className;
  button.dataset.panel = link.dataset.panel;
  button.setAttribute("aria-label", link.getAttribute("aria-label"));
  button.append(...link.childNodes);
  const focused = document.activeElement === link;
  link.replaceWith(button);
  if (focused) button.focus({ preventScroll: true });
}

const nav = document.querySelector("nav");
const routes = JSON.parse(document.getElementById("routes")?.textContent ?? "{}");

function currentRoute() {
  const path = location.pathname.replace(/\/(index\.html)?$/, "") + "/";
  if (path === "/resume/") return routes.profile;
  return Object.values(routes).find((route) => route.path === path);
}

function updateMetadata(route) {
  document.title = route.title;
  const canonical = document.querySelector('link[rel="canonical"]');
  canonical.href = new URL(route.path, canonical.href);
  document.querySelector('[property="og:url"]').content = canonical.href;
  for (const meta of document.querySelectorAll('[property="og:title"], [name="twitter:title"]')) {
    meta.content = route.title;
  }
  const descriptions = 'meta[name="description"], [property="og:description"], [name="twitter:description"]';
  for (const meta of document.querySelectorAll(descriptions)) {
    meta.content = route.description;
  }
  document.querySelector('meta[name="robots"]').content = route.noindex ? "noindex" : "index,follow";
}

function navigate(route) {
  try {
    if (route === routes.home) history.replaceState(null, "", route.path);
    else history.pushState({ fromHome: true }, "", route.path);
  } catch {
    return;
  }
  updateMetadata(route);
}

function syncRoute() {
  const route = currentRoute();
  if (!route) return;
  updateMetadata(route);
  if (!route.panel) {
    closePanel();
    return;
  }
  if (active?.panel.id === route.panel && !closing) return;
  if (active) finishClose();
  openPanel(nav.querySelector(`[data-panel="${route.panel}"]`));
}

function dismissPanel() {
  if (!active || closing) return;
  if (history.state?.fromHome) {
    history.back();
  } else if (currentRoute()?.panel) {
    navigate(routes.home);
  }
  closePanel();
}

nav.addEventListener("focusin", finishEntrance);
const emailTrigger = nav.querySelector("[data-panel=email]");
emailTrigger.hidden = false;
if (dialog.showModal) {
  for (const link of nav.querySelectorAll("a[data-panel]")) upgradeLink(link);
  for (const trigger of nav.querySelectorAll("button[data-panel]")) {
    trigger.setAttribute("aria-haspopup", "dialog");
    trigger.setAttribute("aria-controls", dialog.id);
    trigger.onclick = () => {
      const route = Object.values(routes).find((item) => item.panel === trigger.dataset.panel);
      if (route && currentRoute() === routes.home) navigate(route);
      openPanel(trigger);
    };
  }
  window.addEventListener("popstate", syncRoute);
  if (currentRoute()?.panel) syncRoute();
} else {
  emailTrigger.onclick = launchMail;
}
if (!active) traceProfile();
