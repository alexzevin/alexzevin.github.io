// Map notes open on hover, tap or keyboard focus, and close on Escape.
// On small screens the note is one shared box beside the point, on whichever side has room.
const small = matchMedia("(max-width: 800px)");
const hover = matchMedia("(hover: hover)");
let current = null;
let touch = false;
let onNote = false;

document.querySelectorAll(".map").forEach((map) => {
  const tip = document.createElement("p");
  tip.className = "card tip";
  tip.setAttribute("aria-hidden", "true"); // Screen readers get the same text from the point itself.
  map.append(tip);
  map.querySelector(".scroll")?.addEventListener("scroll", () => current && map.contains(current) && place(current));
});

const place = (li) => {
  const map = li.closest(".map");
  const tip = map.querySelector(".tip");
  const frame = map.getBoundingClientRect();
  const point = li.getBoundingClientRect();
  const x = point.left - frame.left;
  if (x < 0 || x > frame.width) return open();
  const height = tip.offsetHeight + 34;
  const top = Math.max(0, ...[...document.querySelectorAll(".bar, nav")].map((e) => e.getBoundingClientRect().bottom));
  const above = innerHeight - point.top < height && point.top - top >= height;
  tip.classList.toggle("up", above);
  tip.style.setProperty("--x", Math.min(Math.max(x, 18), frame.width - 18) + "px");
  tip.style.top = point.top - frame.top + (above ? -22 - tip.offsetHeight : 22) + "px";
};
const open = (li = null) => {
  if (li === current) return;
  current = li;
  document.querySelectorAll(".points li").forEach((l) => l.classList.toggle("open", l === li));
  document.querySelectorAll(".tip").forEach((t) => t.classList.toggle("on", !!li && t.parentElement.contains(li)));
  if (!li || !small.matches) return;
  const tip = li.closest(".map").querySelector(".tip");
  tip.innerHTML = li.querySelector(".card").innerHTML;
  place(li);
  const below = tip.getBoundingClientRect().bottom + 12 - innerHeight;
  if (below > 0) scrollBy({ top: below, behavior: "smooth" });
};

document.querySelectorAll(".points li").forEach((li) => {
  li.addEventListener("pointerenter", (e) => {
    if (e.pointerType === "mouse" && hover.matches) open(li);
  });
  li.addEventListener("pointerleave", (e) => {
    if (e.pointerType === "mouse" && hover.matches) open();
  });
  li.addEventListener("click", () => {
    if (!onNote) open(touch && li === current ? null : li);
    onNote = false;
  });
  li.addEventListener("focusin", (e) => {
    if (!touch && e.target.matches(":focus-visible")) open(li);
  });
  li.addEventListener("focusout", () => {
    if (!touch) open();
  });
});
document.addEventListener("pointerdown", (e) => {
  touch = e.pointerType !== "mouse";
  onNote = touch && !!e.target.closest(".tip"); // A tap on the note only closes it, not opening what it covered.
  if (!e.target.closest(".points li")) open();
});
document.addEventListener("keydown", (e) => {
  touch = onNote = false;
  if (e.key === "Escape") {
    open();
    document.activeElement.blur();
  }
});
let width = innerWidth;
addEventListener("resize", () => {
  if (innerWidth !== width) open();
  width = innerWidth;
});

// Pulse the points briefly when a map first comes into view, to show they respond.
const seen = new IntersectionObserver(
  (entries) =>
    entries.forEach((e) => {
      if (e.isIntersecting) {
        e.target.classList.add("pulse");
        seen.unobserve(e.target);
      }
    }),
  { threshold: 0.4 },
);
document.querySelectorAll(".points").forEach((p) => seen.observe(p.parentElement));

// Times open the video at that moment, once the videos have YouTube IDs in _data/babushka.yml.
const player = document.querySelector("#player");
const ids = [videos?.first, videos?.second];
document.querySelectorAll(".at").forEach((span) => {
  const { v, t } = span.dataset;
  if (!ids[v]) return;
  const button = document.createElement("button");
  button.type = "button";
  button.className = "at";
  button.textContent = span.textContent;
  button.addEventListener("click", () => {
    const frame = document.createElement("iframe");
    const lang = document.documentElement.lang;
    frame.src = `https://www.youtube-nocookie.com/embed/${ids[v]}?start=${t}&autoplay=1&rel=0&cc_load_policy=1&cc_lang_pref=${lang}&hl=${lang}`;
    frame.title = names[v];
    frame.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
    frame.referrerPolicy = "strict-origin-when-cross-origin";
    player.firstElementChild.replaceChildren(frame);
    player.querySelector("span").textContent = names[v];
    player.hidden = false;
  });
  span.replaceWith(button);
});
player.querySelector("button").addEventListener("click", () => {
  player.hidden = true;
  player.firstElementChild.replaceChildren();
});

// Closing a long text from its pinned title returns to the title instead of jumping down the page.
document.querySelectorAll("summary").forEach((summary) =>
  summary.addEventListener("click", () => {
    const fold = summary.parentElement;
    if (fold.open && fold.getBoundingClientRect().top < 0) scrollTo(0, scrollY + fold.getBoundingClientRect().top);
  }),
);

// Switching languages keeps the reader in the same chapter.
document.querySelector(".lang a").addEventListener("click", (e) => {
  const here = [...document.querySelectorAll("section[id]")]
    .filter((s) => s.getBoundingClientRect().top < innerHeight / 2)
    .pop();
  if (here && scrollY > innerHeight / 2) e.currentTarget.hash = here.id;
});
