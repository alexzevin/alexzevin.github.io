// Maps wider than the screen: open on the first place in the story, and slide into position once to show they move.
document.querySelectorAll(".map .scroll").forEach((view) => {
  const bar = document.createElement("div");
  bar.className = "swipe";
  bar.setAttribute("aria-hidden", "true");
  view.after(bar);
  const room = () => view.scrollWidth - view.clientWidth;
  const show = () => {
    const at = Math.min(Math.max(view.scrollLeft, 0), room());
    bar.hidden = room() < 2;
    bar.style.setProperty("--size", view.clientWidth / view.scrollWidth);
    bar.style.setProperty("--at", at / (room() || 1));
    view.style.setProperty("--left", Math.min(at, 36) + "px");
    view.style.setProperty("--right", Math.min(room() - at, 36) + "px");
  };
  const center = (li) => Math.min(Math.max(li.offsetLeft - view.clientWidth / 2, 0), room());

  let touched = false;
  let frame = 0;
  const stop = () => {
    touched = true;
    cancelAnimationFrame(frame);
  };
  ["pointerdown", "wheel", "focusin"].forEach((type) => view.addEventListener(type, stop, { passive: true }));

  const start = () => center(view.querySelector(".points li"));
  const still = () =>
    matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.matches(".reduce-motion");
  // Begin a little to the side that has more room, so the slide ends on the first place.
  const aside = () => (still() ? 0 : start() > room() / 2 ? -110 : 110);
  const slide = () => {
    const to = start();
    const from = view.scrollLeft;
    const began = performance.now();
    const step = (now) => {
      const t = Math.min(Math.max((now - began) / 1100, 0), 1);
      view.scrollLeft = to + (from - to) * (1 - t) ** 4;
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
  };
  const seen = new IntersectionObserver(
    ([e]) => {
      if (!e.isIntersecting) return;
      seen.disconnect();
      if (!touched && !still()) slide();
    },
    { threshold: 0.45 },
  );
  seen.observe(view);

  view.addEventListener("scroll", show, { passive: true });
  let width = 0;
  new ResizeObserver(() => {
    if (view.clientWidth !== width && !touched) view.scrollLeft = start() + (width ? 0 : aside());
    width = view.clientWidth;
    show();
  }).observe(view);

  // Tapping a place near the edge brings it, and its name, fully into view.
  view.addEventListener("click", (e) => {
    const li = e.target.closest(".points li");
    if (!li || room() < 2) return;
    const box = view.getBoundingClientRect();
    const name = li.querySelector("span").getBoundingClientRect();
    const dot = li.getBoundingClientRect().left;
    const left = Math.min(name.left, dot - 14);
    const right = Math.max(name.right, dot + 14);
    if (left < box.left + 24 || right > box.right - 24)
      view.scrollBy({ left: (left + right - box.left - box.right) / 2, behavior: still() ? "auto" : "smooth" });
  });
});
