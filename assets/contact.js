import { reduceMotion } from "./motion.js";

const dialog = document.querySelector("#contact");
const shade = dialog.querySelector(".shade");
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
    [
      { transform: "translateY(calc(var(--lip) + var(--tuck) + var(--pocket) * var(--fold-depth, .42)))" },
      { transform: "none" },
    ],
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

// The icon is drawn as a card with two edges above it. Each of its parts becomes the card in the same place.
const iconParts = [
  [9, 20.5, 30, 19.5],
  [13, 12.9, 22, 2.7],
  [17, 6.7, 14, 2.7],
];
const projects = dialog.querySelector("#projects");
const stackCards = () => [...projects.querySelectorAll(".cards > li:not(.spare)")];
function placeCards(cards) {
  cards.forEach((card, i) => {
    card.style.setProperty("--depth", i);
    card.classList.toggle("top", !i);
    if (i) card.parentNode.insertBefore(card, card.parentNode.lastElementChild);
  });
}
// Each word pair is the same text at two sizes: on a card behind, and on the front card.
const cardWords = [
  [".strip strong", "h2"],
  [".strip span", ".city"],
];
const wordsOf = (card) =>
  cardWords.map((names) => names.map((name) => card.querySelector(name))).filter(([small]) => small);
const lookOfWords = (card) => {
  const strip = getComputedStyle(card.querySelector(".strip"));
  const behind = getComputedStyle(card.querySelector(".face")).visibility === "hidden";
  return {
    strip: strip.visibility === "hidden" ? 0 : strip.opacity,
    list: behind ? 0 : getComputedStyle(card.querySelector(".list")).opacity,
    poses: wordsOf(card).map(([small, big]) => {
      if (!behind) return getComputedStyle(big).transform;
      const middle = (words) => words.offsetTop + words.offsetHeight / 2;
      const size = (words) => parseFloat(getComputedStyle(words).fontSize);
      return `translateY(${middle(small) - middle(big)}px) scale(${size(small) / size(big)})`;
    }),
  };
};
function changeWords(card, before, after, time) {
  const forward = card.classList.contains("top");
  const shown = { opacity: 1, visibility: "visible" };
  animate(card.querySelector(".face"), [shown, shown], time);
  wordsOf(card).forEach(([, big], i) =>
    animate(big, [{ transform: before.poses[i] }, { transform: after.poses[i] }], time, 0, "ease-in-out"),
  );
  const fade = (name, from, to, duration, delay) =>
    animate(
      card.querySelector(name),
      [
        { opacity: from, visibility: "visible" },
        { opacity: to, visibility: "visible" },
      ],
      duration,
      delay,
      "linear",
    );
  fade(".strip", before.strip, after.strip, 90, forward ? 0 : time - 90);
  fade(".list", before.list, after.list, forward ? 140 : 180, forward ? 0 : time * 0.65);
}
function bringForward(card) {
  if (closing) return;
  const cards = stackCards();
  const last = cards[0];
  // Reading the looks before and after lets a quick second click carry on from where the cards are.
  const looks = () =>
    new Map(
      cards.map((c) => {
        const { transform, backgroundColor, zIndex } = getComputedStyle(c);
        return [c, { transform, backgroundColor, zIndex, words: lookOfWords(c) }];
      }),
    );
  const before = looks();
  settle();
  placeCards([card, ...cards.filter((c) => c !== card)]);
  try {
    sessionStorage.setItem("projectCard", projectCards.indexOf(card));
  } catch {}
  card.querySelector("h2").focus({ preventScroll: true });
  if (reduceMotion()) return;
  const after = looks();
  const time = 620;
  const middle = 0.46;
  const move = (c, transform, [away, back]) => {
    const [from, to] = [before.get(c), after.get(c)];
    animate(
      c,
      [
        { transform: from.transform, easing: away },
        { transform, offset: middle, easing: back },
        { transform: to.transform },
      ],
      time,
      0,
      "linear",
    );
    // They change places while they don't overlap.
    animate(
      c,
      [
        { zIndex: from.zIndex },
        { zIndex: from.zIndex, offset: middle },
        { zIndex: to.zIndex, offset: middle },
        { zIndex: to.zIndex },
      ],
      time,
      0,
      "linear",
    );
  };
  const scale = new DOMMatrix(before.get(card).transform).a;
  const side = ((1 - scale) * card.offsetWidth) / 2;
  move(card, `translate(${side}px,${12 - card.offsetHeight * scale}px) scale(${scale})`, [
    "cubic-bezier(.3,0,.4,1)",
    "cubic-bezier(.45,0,.15,1)",
  ]);
  move(last, "translateY(14px)", ["ease-in-out", "cubic-bezier(.4,0,.2,1)"]);
  for (const c of cards) {
    const [from, to] = [before.get(c), after.get(c)];
    animate(
      c,
      [{ backgroundColor: from.backgroundColor }, { backgroundColor: to.backgroundColor }],
      500,
      0,
      "ease-in-out",
    );
    if (c !== card && c !== last)
      animate(c, [{ transform: from.transform }, { transform: to.transform }], time, 0, "ease-in-out");
  }
  for (const c of [card, last]) changeWords(c, before.get(c).words, after.get(c).words, time);
  animate(
    projects.querySelector(".close"),
    [{ opacity: 1 }, { opacity: 0, offset: 0.15 }, { opacity: 0, offset: 0.75 }, { opacity: 1 }],
    time,
    0,
    "linear",
  );
}
// Card transforms start at the top left corner of the stack.
function partTransform(trigger, index) {
  const icon = trigger.querySelector("svg").getBoundingClientRect();
  const home = projects.querySelector(".cards").getBoundingClientRect();
  const [x, y, width, height] = iconParts[Math.min(index, 2)].map((n) => (n * icon.width) / 48);
  return `translate(${icon.left + x - home.left}px,${icon.top + y - home.top}px) scale(${width / home.width},${height / home.height})`;
}
function dealCards(trigger) {
  const width = projects.querySelector(".cards").offsetWidth;
  stackCards().forEach((card, i) => {
    const { transform, backgroundColor } = getComputedStyle(card);
    const start = partTransform(trigger, i);
    if (i === 0) {
      animate(card, [{ transform: start }, { transform: "none" }], 400, 0, "cubic-bezier(.28,.05,.14,1)");
      animate(
        card,
        [
          { backgroundColor: "#ffffff14", boxShadow: "inset 0 0 0 28px white" },
          { backgroundColor, boxShadow: "inset 0 0 0 0 white" },
        ],
        150,
      );
    } else {
      const scale = new DOMMatrix(transform).a;
      animate(
        card,
        [
          { transform: start, easing: "cubic-bezier(.28,.05,.14,1)" },
          {
            transform: `translate(${((1 - scale) * width) / 2}px,${-9 * i}px) scale(${scale})`,
            offset: 0.46,
            easing: "cubic-bezier(.2,.9,.25,1.12)",
          },
          { transform },
        ],
        860,
        0,
        "linear",
      );
      animate(card, [{ backgroundColor: "white" }, { backgroundColor }], 300, 60);
    }
    animate(card.querySelector(i ? ".strip" : ".face"), [{ opacity: 0 }, { opacity: 1 }], i ? 220 : 150, i ? 400 : 70);
  });
  // With two cards, the icon's top edge slides in behind the second one.
  const spare = projects.querySelector(".spare");
  if (stackCards().length === 2) {
    const { transform, backgroundColor } = getComputedStyle(spare);
    const scale = new DOMMatrix(transform).a;
    animate(
      spare,
      [
        {
          visibility: "visible",
          transform: partTransform(trigger, 2),
          backgroundColor: "white",
          easing: "cubic-bezier(.28,.05,.14,1)",
        },
        {
          visibility: "visible",
          transform: `translate(${((1 - scale) * width) / 2}px,-16px) scale(${scale})`,
          backgroundColor,
          offset: 0.46,
          easing: "cubic-bezier(.2,.9,.25,1.12)",
        },
        { visibility: "visible", transform, backgroundColor },
      ],
      860,
      0,
      "linear",
    );
  }
  animate(projects.querySelector(".close"), [{ opacity: 0 }, { opacity: 1 }], 200, 260);
}
function gatherCards(trigger, from) {
  stackCards().forEach((card, i) => {
    const { backgroundColor } = getComputedStyle(card);
    animate(
      card,
      [{ transform: from[i] }, { transform: partTransform(trigger, i) }],
      320,
      0,
      "cubic-bezier(.5,.01,.2,1)",
    );
    animate(
      card,
      [
        { backgroundColor, opacity: 1 },
        { backgroundColor, opacity: 1, offset: 0.45 },
        { backgroundColor: "white", opacity: 1, offset: 0.75 },
        { backgroundColor: "white", opacity: 0 },
      ],
      320,
      0,
      "linear",
    );
    animate(card.querySelector(i ? ".strip" : ".face"), [{ opacity: 1 }, { opacity: 0 }], 170, 0, "linear");
  });
  if (from.length === 2) {
    const spare = projects.querySelector(".spare");
    const { transform, backgroundColor } = getComputedStyle(spare);
    animate(
      spare,
      [
        { visibility: "visible", transform },
        { visibility: "visible", transform: partTransform(trigger, 2) },
      ],
      320,
      0,
      "cubic-bezier(.5,.01,.2,1)",
    );
    animate(
      spare,
      [
        { backgroundColor, opacity: 1 },
        { backgroundColor: "white", opacity: 1, offset: 0.75 },
        { backgroundColor: "white", opacity: 0 },
      ],
      320,
      0,
      "linear",
    );
  }
  animate(projects.querySelector(".close"), [{ opacity: 1 }, { opacity: 0 }], 120, 0, "linear");
}
const projectCards = stackCards();
for (const card of projectCards) card.querySelector(".strip").onclick = () => bringForward(card);

function openPanel(trigger) {
  finishEntrance();
  if (dialog.open) return;
  const panel = document.getElementById(trigger.dataset.panel);
  active = { trigger, panel };
  panel.hidden = false;
  if (panel === projects) {
    let front = projectCards[0];
    try {
      front = projectCards[sessionStorage.getItem("projectCard")] ?? front;
    } catch {}
    placeCards([front, ...projectCards.filter((c) => c !== front)]);
  }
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
    if (panel === projects) dealCards(trigger);
    else expandCard(panel, origin);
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
  closedAt = performance.now();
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
  const stacked = panel === projects && stackCards().map((card) => getComputedStyle(card).transform);
  settle();
  if (stacked) {
    trigger.classList.remove("launching");
    gatherCards(trigger, stacked);
    animate(shade, [{ opacity: dim }, { opacity: 0 }], 320).onfinish = finishClose;
    return;
  }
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
  if (e.target.closest(".close") || e.target.matches("dialog,.frame,.shade,#projects,.cards")) dismissPanel();
};
dialog.onkeydown = (e) => {
  if (e.key === "Tab") stopMotion();
};
window.addEventListener("resize", stopMotion);

function traceProfile(slow = false) {
  const icon = document.querySelector(".profile-icon");
  const pace = slow ? 1.5 : 1;

  function write(path, delay, duration, opacity) {
    const ink = path.cloneNode();
    const length = path.getTotalLength() + 2;
    ink.style.opacity = "0";
    path.after(ink);
    const dim = slow ? 0.3 : 0.18;
    path.animate([{ opacity: 1 }, { opacity, offset: dim }, { opacity, offset: 1 - dim }, { opacity: 1 }], {
      delay: delay * pace,
      duration: (duration + 125) * pace,
      easing: "ease-in-out",
    });
    ink.style.strokeDasharray = String(length);
    const stroke = ink.animate(
      [
        { strokeDashoffset: length, opacity: 1, easing: "ease-in-out" },
        { strokeDashoffset: 0, opacity: 1, offset: duration / (duration + 65) },
        { strokeDashoffset: 0, opacity: 0 },
      ],
      { delay: (delay + 78) * pace, duration: (duration + 65) * pace },
    );
    stroke.onfinish = stroke.oncancel = () => ink.remove();
  }

  const [outline, ...lines] = icon.querySelectorAll("path");
  write(outline, 0, 570, slow ? 0.55 : 0.37);
  lines.forEach((line, i) => write(line, 178 + i * 100, 175, slow ? 0.4 : 0.12));
  const badge = icon.querySelector("use");
  badge.style.transformOrigin = "34.5px 34px";
  badge.animate(
    [
      { transform: "scale(1)" },
      { transform: "scale(.88)", offset: 0.29 },
      { transform: "scale(1.055)", offset: 0.76 },
      { transform: "scale(1)" },
    ],
    { duration: 690 * pace, easing: "ease-in-out" },
  );
}
function spreadStack(icon) {
  icon.querySelectorAll("path").forEach((part, i) => {
    const move = (y) => ({ transform: `translateY(${y}px)` });
    part.animate(
      [
        { ...move(0), easing: "cubic-bezier(.3,.1,.3,1)" },
        { ...move([1.7, -1.5, -4][i]), offset: 0.36, easing: "cubic-bezier(.45,0,.3,1)" },
        { ...move([-0.4, 0.4, 0.9][i]), offset: 0.76, easing: "ease-in-out" },
        move(0),
      ],
      { duration: 640, delay: i * 35 },
    );
  });
}
// The tail is part of the cat's outline, so it bends by moving points, more towards the tip.
function wagTail(icon) {
  const path = icon.querySelector("path");
  const rest = path.getAttribute("d");
  const root = [187, 400];
  const bend = (angle) =>
    rest.replace(/[CM][^a-zA-Z]+/g, (part) => {
      const n = part
        .slice(1)
        .match(/-?\d*\.?\d+/g)
        .map(Number);
      for (let i = 0; i < n.length; i += 2) {
        const [x, y] = [n[i] - root[0], n[i + 1] - root[1]];
        if (x >= 0 || y < -80) continue;
        const turn = angle * Math.min(-x / 113, 1);
        n[i] = root[0] + x * Math.cos(turn) - y * Math.sin(turn);
        n[i + 1] = root[1] + x * Math.sin(turn) + y * Math.cos(turn);
      }
      return part[0] + n.map((v) => v.toFixed(2)).join(" ");
    });
  const wag = icon.animate([], { duration: 760 });
  const step = () => {
    if (wag.playState !== "running") return path.setAttribute("d", rest);
    const t = wag.effect.getComputedTiming().progress ?? 0;
    path.setAttribute("d", bend(0.3 * Math.sin(t * 4 * Math.PI) * Math.sin(Math.PI * Math.sqrt(t))));
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
function liftFlap(icon) {
  const [body, flap] = icon.querySelectorAll("path");
  flap.style.transformOrigin = "256px 64px";
  const lift = (part, frames) =>
    part.animate(
      [
        { transform: "none", easing: "cubic-bezier(.3,.1,.3,1)" },
        { transform: frames[0], offset: 0.38, easing: "cubic-bezier(.45,0,.3,1)" },
        { transform: frames[1], offset: 0.78, easing: "ease-in-out" },
        { transform: "none" },
      ],
      { duration: 680 },
    );
  lift(flap, ["scaleY(.7)", "scaleY(1.05)"]);
  lift(body, ["translateY(14px)", "translateY(-3px)"]);
}
let closedAt = -Infinity;
function playIcon(trigger) {
  const icon = trigger.querySelector("svg");
  if (reduceMotion() || !icon.getAnimations || icon.getAnimations({ subtree: true }).length) return;
  ({ linkedin: () => traceProfile(), projects: spreadStack, github: wagTail, email: liftFlap })[trigger.dataset.panel](
    icon,
  );
}
let busy = false;
async function inviteToProfile() {
  const arriving = document.querySelector("main").getAnimations?.({ subtree: true }) ?? [];
  await Promise.allSettled(arriving.map((animation) => animation.finished));
  await new Promise((done) => setTimeout(done, 700));
  if (!busy && !active && !document.hidden && !reduceMotion()) traceProfile(true);
}

function finishEntrance() {
  for (const animation of preferences.getAnimations?.() ?? []) animation.finish();
  for (const animation of document.querySelector("main").getAnimations?.({ subtree: true }) ?? []) {
    if (animation.animationName) animation.finish();
    else if (animation.effect?.target?.closest(".trigger svg")) animation.cancel();
  }
}

const preferences = document.querySelector(".accessibility");
const root = document.documentElement;
preferences.addEventListener("focusin", finishEntrance);
addEventListener("motionchange", () => {
  finishEntrance();
  stopMotion();
});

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
  nav.querySelector("[data-panel=projects]").hidden = false;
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
  if (currentRoute()?.panel) {
    syncRoute();
    if (root.classList.contains("entered")) settle();
  }
} else {
  emailTrigger.onclick = launchMail;
}
for (const trigger of nav.querySelectorAll(".trigger")) {
  trigger.addEventListener("pointerenter", (e) => {
    // Closing a card over its own button isn't a new hover.
    if (e.pointerType !== "touch" && performance.now() - closedAt > 300) playIcon(trigger);
    busy = true;
  });
  trigger.addEventListener("keyup", (e) => {
    if (e.key === "Tab") playIcon(trigger);
  });
}
for (const type of ["pointerdown", "keydown"]) addEventListener(type, () => (busy = true), { once: true });
if (!active && !reduceMotion() && !root.classList.contains("entered")) inviteToProfile();
