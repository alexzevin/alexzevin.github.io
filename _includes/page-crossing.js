// The homepage and the stories dissolve into each other. Between two story pages only the content changes.
const isStory = (url) => /\/({{ site.data.stories.people | map: "path" | join: "|" | remove: "/" }})\//.test(url || "");
const inEnglish = (url) => new URL(url).pathname.replace("/ru/", "/");
const crossing = (e, other) =>
  document.documentElement.classList.toggle("crossing", !!e.viewTransition && isStory(other) !== isStory(location.href));
addEventListener("pageswap", (e) => {
  const next = e.activation?.entry?.url;
  crossing(e, next);
  const switchingLanguage = next && inEnglish(next) === inEnglish(location.href);
  if (switchingLanguage && e.viewTransition) {
    e.viewTransition.ready.catch(() => {});
    e.viewTransition.skipTransition();
  }
});
addEventListener("pagereveal", (e) => crossing(e, self.navigation?.activation?.from?.url || document.referrer));

// On iPhones the new page fades in by itself, with as much of it as has changed; see page-crossing.css.
const cameFrom = document.referrer.startsWith(location.origin + "/") ? document.referrer : null;
if ((isStory(cameFrom) || isStory(location.href)) && cameFrom && inEnglish(cameFrom) !== inEnglish(location.href)) {
  const [from, to] = [cameFrom, location.href].map((url) => isStory(url) && new URL(url).pathname.split("/")[1]);
  document.documentElement.dataset.arriving = from === to ? "section" : from && to ? "person" : "site";
  // Drawing a long page for the first time takes a moment, so start fading after that.
  document.documentElement.classList.add("drawing");
  const drawn = () => document.documentElement.classList.remove("drawing");
  requestAnimationFrame(() => requestAnimationFrame(drawn));
  setTimeout(drawn, 1500);
  // Then forget it, so turning reduced motion off later doesn't replay the fade.
  setTimeout(() => delete document.documentElement.dataset.arriving, 2500);
}
// Load pages one tap away and their first pictures early, so they arrive whole.
const loadAhead = (links) => {
  if (navigator.connection?.saveData) return;
  for (const url of new Set([...links].map((link) => link.pathname))) {
    if (url === location.pathname) continue;
    fetch(url, { priority: "low" })
      .then((response) => response.text())
      .then((page) => {
        const picture = page.match(/<img[^>]*fetchpriority="high"[^>]*>/)?.[0].match(/ src="([^"]+)"/)?.[1];
        if (picture) new Image().src = picture;
      })
      .catch(() => {});
  }
};
