// Pages of this site dissolve into each other, so the entrance is only for people arriving from elsewhere.
if (document.referrer.startsWith(location.origin + "/")) document.documentElement.classList.add("between");
// Wait for the place a link points to, so a long page doesn't show its top first and then jump.
const waitFor = (place, limit) => {
  const link = document.createElement("link");
  link.rel = "expect";
  link.blocking = "render";
  link.href = place;
  document.head.append(link);
  if (limit) setTimeout(() => link.remove(), limit);
};
if (location.hash) waitFor(location.hash);
{% include page-crossing.js %}
// Between pages of this site, wait for the whole page, but not for long.
if (cameFrom) waitFor("#motion-settings", 800);
addEventListener("load", () => setTimeout(() => loadAhead(document.querySelectorAll(".entry, .sections a")), 500));
// Closed transcripts slow Safari down while a page appears, so they join it a little later.
document.documentElement.classList.add("appearing");
addEventListener("load", () => setTimeout(() => document.documentElement.classList.remove("appearing"), 900));
// Tell the next page where the tabs were, so it knows whether the highlight can slide or should fade in.
const root = document.documentElement;
const menuTop = () => document.querySelector(".sections")?.getBoundingClientRect().top ?? 0;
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
  if (e.animationName === "show-tab") root.classList.remove("menu-moved");
});
// Once something has focus, end the opening fade, so nothing being used is hidden and it never plays twice.
addEventListener("focusin", () => root.classList.add("between"), { once: true });
addEventListener("motionchange", () => root.classList.add("between"));
// Safari only shows :active when a page listens for touches.
addEventListener("touchstart", () => {}, { passive: true });
// Coming back to a page the browser kept, find its menu closed.
addEventListener("pageshow", (e) => {
  if (e.persisted) document.getElementById("stories").hidePopover?.();
});
// Escape closes the menu without the page's own Escape handling taking the focus away.
addEventListener(
  "keydown",
  (e) => {
    if (e.key === "Escape" && document.querySelector("#stories:is(.open, :popover-open)")) e.stopPropagation();
  },
  true,
);
// Browsers without popovers get the same menu with a class.
if (!("popover" in HTMLElement.prototype)) {
  const show = (open) => {
    document.getElementById("stories").classList.toggle("open", open);
    document.querySelector(".stories-button").setAttribute("aria-expanded", open);
  };
  addEventListener("click", (e) => {
    if (e.target.closest(".stories-button")) show(!document.querySelector(".stories.open"));
  });
  addEventListener("pointerdown", (e) => {
    if (!e.target.closest(".stories, .stories-button")) show(false);
  });
  addEventListener(
    "keydown",
    (e) => {
      if (e.key !== "Escape" || !document.querySelector(".stories.open")) return;
      show(false);
      document.querySelector(".stories-button").focus();
    },
    true,
  );
  addEventListener("pageshow", () => show(false));
}
addEventListener("DOMContentLoaded", () => {
  const bar = document.querySelector(".bar");
  const watch = (element, name, gap) =>
    new IntersectionObserver(
      ([e]) => root.classList.toggle(name, !e.isIntersecting && e.boundingClientRect.top < innerHeight / 2),
      { rootMargin: `${gap - bar.offsetHeight}px 0px 9999px` },
    ).observe(element);
  watch(document.querySelector("h1"), "past", 0);
  const sections = document.querySelector(".sections");
  if (!sections) return;
  watch(sections, "gone", 20);
  // Without :has() the bar can't make room for the tabs, so they stay where they are.
  if (!CSS.supports("selector(:has(a))")) return;
  // On small screens the bar makes room bit by bit, and is ready just before the tabs reach it. With reduced motion it does
  // so at once, and browsers that can tie animations to scrolling need no help.
  const start = 112;
  const ready = 36;
  const playsItself = CSS.supports("timeline-scope: --into-bar");
  const follow = () => {
    const calm = root.classList.contains("reduce-motion");
    if (playsItself && !calm) return root.classList.remove("docked");
    const left = sections.getBoundingClientRect().top - parseFloat(getComputedStyle(sections).top);
    const pin = Math.min(Math.max((start - left) / (start - ready), 0), 1) || 0;
    root.classList.toggle("docked", calm && pin >= 0.5);
    for (const part of [bar, sections]) part.style.setProperty("--pin", pin);
  };
  root.classList.add("follow");
  follow();
  addEventListener("scroll", follow, { passive: true });
  addEventListener("resize", follow);
  addEventListener("motionchange", follow);
});
// Switching languages keeps the reader at the same paragraph. One version can have a part the other lacks, so paragraphs
// are counted from the nearest id that both have.
const blocks = () => [
  ...document.querySelectorAll(":is(main, footer) :is(p, h2, h3, h4, li, dt, dd, th, td, figcaption, summary)"),
];
const marks = () => [...document.querySelectorAll("main, main [id]")];
const isAfter = (mark, block) => !!(mark.compareDocumentPosition(block) & Node.DOCUMENT_POSITION_FOLLOWING);
const barEdge = () => document.querySelector(".bar").offsetHeight;
let reading = null;
try {
  reading = JSON.parse(sessionStorage.getItem("reading"));
  sessionStorage.removeItem("reading");
} catch {}
if (reading?.page !== location.pathname) reading = null;
if (reading) waitFor("#" + reading.until);
addEventListener("click", (e) => {
  const link = e.target.closest(".lang a");
  if (!link || !scrollY) return;
  const all = blocks();
  const edge = barEdge();
  const block = all.find(
    (b) =>
      b.getBoundingClientRect().bottom > edge &&
      b.checkVisibility() &&
      !b.matches("details[open] > summary") &&
      !b.querySelector("p, li, summary"),
  );
  if (!block) return;
  const { top, height } = block.getBoundingClientRect();
  const places = marks()
    .filter((mark) => mark === block || isAfter(mark, block))
    .slice(-40)
    .map((mark) => [mark.id, all.filter((b) => isAfter(mark, b)).indexOf(block)]);
  const page = new URL(link.href).pathname;
  // Wait for two screens past here too, or the new page may be too short to scroll this far.
  const until = marks().find((mark) => mark.getBoundingClientRect().top > 2 * innerHeight)?.id ?? "motion-settings";
  const place = { page, places, until, top, read: Math.max((edge - top) / height, 0) };
  try {
    sessionStorage.setItem("reading", JSON.stringify(place));
  } catch {}
});
addEventListener("onpagereveal" in self ? "pagereveal" : "DOMContentLoaded", () => {
  if (!reading) return;
  const [id, count] = reading.places.findLast(([id]) => !id || document.getElementById(id));
  const mark = id ? document.getElementById(id) : document.querySelector("main");
  // This version lacks the part being read, so go to the one before it.
  if (id !== reading.places.at(-1)[0]) return mark.scrollIntoView({ behavior: "instant" });
  const block = count < 0 ? mark : blocks().filter((b) => isAfter(mark, b))[count];
  if (!block) return;
  const fold = block.closest("details");
  if (fold && !block.matches("summary")) fold.open = true;
  const { top, height } = block.getBoundingClientRect();
  scrollTo({ top: scrollY + top - (reading.read ? barEdge() - reading.read * height : reading.top), behavior: "instant" });
});
// A source stays marked until the reader clicks elsewhere.
const markedSource = () => document.querySelector(".src li:target");
addEventListener("pointerup", (e) => {
  if (!markedSource()?.contains(e.target)) markedSource()?.classList.add("seen");
});
addEventListener("keydown", (e) => {
  if (e.key === "Escape") markedSource()?.classList.add("seen");
});
addEventListener("click", (e) => {
  const citation = e.target.closest('.ref a[href^="#"]');
  if (citation) document.querySelector(citation.hash).classList.remove("seen");
});
// Closing a long text from its pinned title returns to the title instead of jumping down the page.
addEventListener("click", (e) => {
  const fold = e.target.closest("summary")?.parentElement;
  if (!fold?.open) return;
  const top = fold.getBoundingClientRect().top - barEdge();
  if (top < 0) scrollTo(0, scrollY + top);
});
const goToPlace = () => {
  const target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
  if (!target) return;
  const fold = target.closest("details");
  if (fold) fold.open = true;
  target.scrollIntoView();
};
addEventListener("pagereveal", () => {
  if (self.navigation?.activation?.navigationType === "push") goToPlace();
});
addEventListener("DOMContentLoaded", () => {
  if (document.querySelector("details:not([open]) :target")) goToPlace();
});
addEventListener("hashchange", () => {
  if (document.querySelector("details:not([open]) :target")) goToPlace();
});
