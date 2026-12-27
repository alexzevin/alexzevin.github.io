// The homepage and the stories dissolve into each other. Between two story pages only the content changes.
const isStory = (url) => /\/({{ site.data.stories.people | map: "path" | join: "|" | remove: "/" }})\//.test(url || "");
const crossing = (e, other) =>
  document.documentElement.classList.toggle("crossing", !!e.viewTransition && isStory(other) !== isStory(location.href));
addEventListener("pageswap", (e) => {
  const next = e.activation?.entry?.url;
  crossing(e, next);
  const inEnglish = (url) => new URL(url).pathname.replace("/ru/", "/");
  const switchingLanguage = next && inEnglish(next) === inEnglish(location.href);
  if (switchingLanguage && e.viewTransition) {
    e.viewTransition.ready.catch(() => {});
    e.viewTransition.skipTransition();
  }
});
addEventListener("pagereveal", (e) => crossing(e, self.navigation?.activation?.from?.url || document.referrer));
