// Map notes open on hover, tap or keyboard focus, and close on Escape.
const open = (li) => document.querySelectorAll(".points li").forEach((l) => l.classList.toggle("open", l === li));
document.querySelectorAll(".points li").forEach((li) => {
  li.addEventListener("pointerenter", (e) => {
    if (e.pointerType === "mouse") open(li);
  });
  li.addEventListener("pointerleave", (e) => {
    if (e.pointerType === "mouse") open();
  });
  li.addEventListener("click", () => open(li));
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
document.addEventListener("pointerdown", (e) => {
  if (!e.target.closest(".points li")) open();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    open();
    document.activeElement.blur();
  }
});
