(() => {
  const root = document.documentElement;
  const memoir = document.querySelector(".memoir");
  const words = memoir.querySelector(".words");
  const rail = memoir.querySelector(".rail");
  const turns = [...words.querySelectorAll(".turn")];
  const links = [...words.querySelectorAll(".scan")];
  const calm = () => root.classList.contains("reduce-motion");

  // Beside the text, each page of his handwriting stays in view for as long as its words are being read.
  const beside = links.map((link) => {
    const place = document.createElement("div");
    place.append(link.cloneNode(true));
    rail.append(place);
    return place;
  });
  const layOut = () => {
    const top = words.getBoundingClientRect().top;
    const starts = turns.map((turn) => turn.getBoundingClientRect().top - top);
    beside.forEach((place, i) => {
      place.style.top = starts[i] + "px";
      place.style.height = (starts[i + 1] ?? words.offsetHeight) - starts[i] - 28 + "px";
    });
  };
  root.classList.add("railed");
  new ResizeObserver(layOut).observe(words);

  const view = document.querySelector(".view");
  const buttons = [...view.querySelectorAll("button")];
  const press = (name) => {
    for (const button of buttons) button.setAttribute("aria-pressed", button.dataset.view === name);
  };
  const slide = () => {
    const box = view.querySelector("[aria-pressed=true]").getBoundingClientRect();
    view.style.setProperty("--x", box.left - view.getBoundingClientRect().left + "px");
    view.style.setProperty("--w", box.width + "px");
  };
  // The highlight glides only after a choice. When the page opens or changes size, it's simply in its place.
  const sizes = new ResizeObserver(() => {
    view.classList.remove("gliding");
    slide();
  });
  for (const button of buttons) sizes.observe(button);
  let saved;
  try {
    saved = localStorage.getItem("memoir");
  } catch {}
  press(saved === "words" ? "words" : "pages");
  root.classList.toggle("words-only", saved === "words");
  view.hidden = false;
  // Once the switch has scrolled away, the line at the top of the window stays there.
  const keepPlace = (change) => {
    const edge = 80;
    const scrolled = view.getBoundingClientRect().bottom < edge;
    const reading = [...words.querySelectorAll("h3, p")].find((block) => block.getBoundingClientRect().bottom > edge);
    const before = reading?.getBoundingClientRect();
    change();
    if (!scrolled || !before) return;
    const after = reading.getBoundingClientRect();
    const part = Math.max(0, (edge - before.top) / before.height);
    const top = part ? edge - part * after.height : before.top;
    scrollBy({ top: after.top - top, behavior: "instant" });
  };
  let chosen = 0;
  view.addEventListener("click", async (e) => {
    const button = e.target.closest("button");
    if (!button || button.getAttribute("aria-pressed") === "true") return;
    const name = button.dataset.view;
    try {
      localStorage.setItem("memoir", name);
    } catch {}
    press(name);
    view.classList.add("gliding");
    slide();
    const turn = ++chosen;
    const fade = (frames, options) => [words, rail].map((part) => part.animate(frames, options));
    if (!calm()) {
      // By the end of this fade the highlight has all but arrived, so the work of changing the page doesn't hold it up.
      await Promise.all(fade([{}, { opacity: 0 }], { duration: 300, fill: "forwards" }).map((a) => a.finished));
      if (turn !== chosen) return;
    }
    keepPlace(() => root.classList.toggle("words-only", name === "words"));
    for (const part of [words, rail]) part.getAnimations().forEach((animation) => animation.cancel());
    if (!calm()) fade([{ opacity: 0 }, {}], { duration: 280, easing: "ease-out" });
  });

  // The pages at the top lead to the handwriting where it stands between the paragraphs.
  document.querySelector(".sheets").addEventListener("click", (e) => {
    const turn = turns[[...e.currentTarget.children].indexOf(e.target.closest("a"))];
    if (!turn) return;
    const scan = links[turns.indexOf(turn)].getBoundingClientRect();
    turn.style.scrollMarginTop = scan.height ? turn.getBoundingClientRect().top - scan.top + "px" : "";
  });

  // The large view: all the pages in one column that scrolls. Without it, a page opens as a picture.
  const reader = document.querySelector(".reader");
  if (!reader.showModal) return;
  const column = reader.querySelector(".reader-pages");
  const count = reader.querySelector("b");
  const button = (name) => reader.querySelector(`[data-do="${name}"]`);
  let now = 0;
  let aim = null;
  let closing = false;
  let place = 0;

  // Back closes the large view first. Opening it adds one step to the history, turning its pages adds none.
  const opened = () => history.state?.reader !== undefined;

  const pages = links.map((link) => {
    const { width, height } = link.dataset;
    const small = link.querySelector("img");
    const picture = new Image(width, height);
    picture.loading = "lazy";
    picture.alt = link.getAttribute("aria-label").split(".")[0];
    picture.style.backgroundImage = `url("${small.src}")`;
    picture.src = link.href;
    return picture;
  });

  const show = (index) => {
    if (index === now && count.textContent == now + 1) return;
    now = index;
    count.textContent = now + 1;
    button("back").disabled = !now;
    button("on").disabled = now === pages.length - 1;
    // A button that switches off would take the keyboard with it.
    if (document.activeElement?.disabled) column.focus();
    if (opened()) history.replaceState({ ...history.state, reader: now }, "");
  };
  const topOf = (index) => Math.min(pages[index].offsetTop, column.scrollHeight - column.clientHeight);
  const go = (index, smooth) => {
    if (!pages[index]) return;
    aim = index;
    column.scrollTo({ top: topOf(index), behavior: smooth && !calm() ? "smooth" : "instant" });
    show(index);
  };
  const follow = () => {
    if (aim !== null) {
      if (Math.abs(column.scrollTop - topOf(aim)) < 2) aim = null;
      return;
    }
    const middle = column.scrollTop + column.clientHeight / 2;
    show(pages.findLastIndex((picture) => picture.offsetTop <= middle));
  };
  const setZoom = (large, x = innerWidth / 2, y = innerHeight / 3) => {
    if (large === reader.classList.contains("zoomed")) return;
    const picture = pages[now];
    const from = picture.getBoundingClientRect();
    const partX = (x - from.left) / from.width;
    const partY = (y - from.top) / from.height;
    aim = null;
    reader.classList.toggle("zoomed", large);
    button("zoom").setAttribute("aria-pressed", large);
    const to = picture.getBoundingClientRect();
    column.scrollBy({
      left: to.left + to.width * partX - x,
      top: to.top + to.height * partY - y,
      behavior: "instant",
    });
  };
  const open = (index) => {
    if (!column.firstChild) column.append(...pages);
    closing = false;
    if (!opened()) {
      // The page's place is put back here, since browsers may go to the address's #page instead.
      history.scrollRestoration = "manual";
      history.pushState({ reader: index, place: scrollY }, "");
    }
    place = history.state.place;
    reader.showModal();
    go(index);
    column.focus();
    if (!calm()) reader.animate([{ opacity: 0 }, {}], { duration: 200 });
  };
  const putBack = () => scrollTo({ top: place, behavior: "instant" });
  const close = async (atOnce) => {
    if (closing) return;
    closing = true;
    if (!atOnce && !calm()) await reader.animate([{}, { opacity: 0 }], { duration: 180, fill: "forwards" }).finished;
    reader.close();
  };

  memoir.addEventListener("click", (e) => {
    const link = e.target.closest("a");
    if (!link || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    e.preventDefault();
    open(links.findIndex(({ href }) => href === link.href));
  });
  let pressed;
  reader.addEventListener("pointerdown", (e) => (pressed = e));
  reader.addEventListener("click", (e) => {
    const action = e.target.closest("button")?.dataset.do;
    const zoomed = reader.classList.contains("zoomed");
    if (action === "close") close();
    else if (action === "back") go(now - 1, true);
    else if (action === "on") go(now + 1, true);
    else if (action === "zoom") setZoom(!zoomed);
    else if (e.target.matches("img")) {
      aim = null;
      show(pages.indexOf(e.target));
      setZoom(!zoomed, e.clientX, e.clientY);
    } else if (e.target === column && pressed?.target === column && pressed.pointerType === "mouse" && e.detail < 2) {
      // With a mouse, the empty space beside the pages closes the view too. The end of a drag doesn't.
      const { left, right } = pages[0].getBoundingClientRect();
      const moved = Math.hypot(e.clientX - pressed.clientX, e.clientY - pressed.clientY);
      if (moved < 10 && (e.clientX < left || e.clientX > right)) close();
    }
  });
  reader.addEventListener("keydown", (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const zoomed = reader.classList.contains("zoomed");
    if (e.key === "ArrowLeft" && !zoomed) go(now - 1, true);
    else if (e.key === "ArrowRight" && !zoomed) go(now + 1, true);
    else if (e.key === "+" || e.key === "=") setZoom(true);
    else if (e.key === "-") setZoom(false);
    else {
      // After a click on a button, these keys still move the pages.
      if (/^(Arrow|Page|Home|End)/.test(e.key)) column.focus();
      aim = null;
      return;
    }
    e.preventDefault();
  });
  reader.addEventListener("cancel", (e) => {
    e.preventDefault();
    close();
  });
  reader.addEventListener("close", () => {
    setZoom(false);
    reader.getAnimations().forEach((animation) => animation.cancel());
    putBack();
    if (opened()) history.back();
    else history.scrollRestoration = "auto";
  });
  // A swipe back in Safari already shows the page sliding in.
  addEventListener("popstate", (e) => {
    if (opened()) return reader.open || open(history.state.reader);
    if (reader.open) return close(e.hasUAVisualTransition);
    if (history.scrollRestoration === "auto") return;
    putBack();
    // Not before the browser has finished going back.
    setTimeout(() => (history.scrollRestoration = "auto"), 100);
  });
  addEventListener("load", () => {
    if (!opened() || reader.open) return;
    open(history.state.reader);
    putBack();
  });
  for (const touch of ["pointerdown", "touchstart", "wheel"])
    column.addEventListener(touch, () => (aim = null), { passive: true });
  column.addEventListener("scroll", follow, { passive: true });
  addEventListener("resize", () => reader.open && go(now));
})();
