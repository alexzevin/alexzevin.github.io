// On phones and tablets the browser's own controls run the video. On computers the page has its own, with the chapters
// marked on the line. Both share the subtitles, the chapters and the transcript.
// A browser too old for this layout keeps its own player, with subtitles.
if (window.CSS && CSS.supports("container-type", "size") && [].findLastIndex) {
  const { chapters, paragraphs, youtube, length: end, cuts = [] } = interview;
  const root = document.querySelector(".watch");
  const $ = (s) => root.querySelector(s);
  const video = $("video");
  const screen = $(".screen");
  const sub = $(".sub");
  const seek = $(".seek");
  const panel = { chapters: $("#chapters"), transcript: $("#transcript") };
  const native = matchMedia("(hover: none) and (pointer: coarse)").matches || !screen.requestFullscreen;
  const still = () =>
    document.documentElement.classList.contains("reduce-motion") ||
    matchMedia("(prefers-reduced-motion: reduce)").matches;
  const clock = (t) => {
    t = Math.floor(t + 0.001);
    const h = Math.floor(t / 3600);
    const m = Math.floor(t / 60) % 60;
    return (h ? h + ":" + String(m).padStart(2, "0") : m) + ":" + String(t % 60).padStart(2, "0");
  };
  const store = {
    get(k) {
      try {
        return localStorage.getItem("interview-" + k);
      } catch {}
    },
    set(k, v) {
      try {
        localStorage.setItem("interview-" + k, v);
      } catch {}
    },
  };
  const page = document.documentElement.lang;
  // From this video's time to the whole one's on YouTube, and back.
  const onTape = (t) => cuts.reduce((sum, { at, skip }) => (t < at ? sum : sum + skip), t);
  const fromTape = (t) => cuts.reduce((left, { at, skip }) => (left <= at ? left : Math.max(at, left - skip)), t);
  let captions = store.get("captions-" + page) ?? page;
  let shown = "";
  // Kept in the whole video's time, so it stays right if the cuts change.
  const keep = (t) => store.set("time", Math.round(onTape(t)));
  let time = Math.min(fromTape(+store.get("time") || 0), end);
  let cue = -2;
  let chapter = -1;
  let follow = true;
  let dragging = false;
  if (time < 10 || time > end - 10) time = 0;
  // A link can ask for a moment, in whole seconds of the whole video: ?t=739. Coming back to the page or loading it again
  // goes on from where the reader was instead.
  const asked = Math.floor(new URLSearchParams(location.search).get("t"));
  const [visit] = performance.getEntriesByType("navigation");
  let sent = asked > 0 && asked < onTape(end) && visit?.type === "navigate";
  if (sent) time = fromTape(asked);

  const texts = {};
  const load = async (lang) => {
    try {
      const file = await fetch(video.querySelector(`track[srclang=${lang}]`).src);
      if (!file.ok) throw file.status;
      const at = (t) => t.split(":").reduce((sum, n) => sum * 60 + +n, 0);
      texts[lang] = (await file.text())
        .trim()
        .split(/\n\n+/)
        .slice(1)
        // The line that announces a new tape is only for where the browser draws the subtitles.
        .filter((block) => !block.startsWith("tape"))
        .map((block) => {
          const [times, ...words] = block.split("\n");
          const [a, b] = times.split(" --> ").map(at);
          return { a, b, words };
        });
    } catch {
      delete files[lang];
    }
  };
  const files = {};
  const read = (lang) => (files[lang] ??= load(lang));
  const both = (words) => words.length === 2 && words.every((w) => w.startsWith("- "));
  const spoken = () => (captions === "off" ? page : captions);
  const cues = () => texts[spoken()] ?? [];

  chapters.forEach((c) => {
    const li = document.createElement("li");
    const b = document.createElement("button");
    const at = document.createElement("small");
    b.type = "button";
    b.className = "chapter";
    at.textContent = clock(c.at);
    b.append(at, c[page]);
    // Chapters start on whole seconds, sometimes a moment before their first words.
    b.onclick = () => go(cues().find(({ a }) => a >= c.at && a < c.at + 1)?.a ?? c.at, true);
    li.append(b);
    panel.chapters.firstElementChild.append(li);
  });
  const bars = chapters.map(({ at }, i) => {
    const to = chapters[i + 1]?.at ?? end;
    const bar = document.createElement("i");
    bar.style.flex = to - at + " 1 0";
    return { from: at, to, bar };
  });
  seek.prepend(...bars.map((b) => b.bar));

  const spans = [];
  const write = () => {
    const lang = spoken();
    const box = panel.transcript.firstElementChild;
    if (shown !== "transcript" || box.lang === lang || !cues().length) return;
    box.lang = lang;
    box.replaceChildren();
    spans.length = 0;
    // One entry for each subtitle, or for each speaker in it.
    const parts = cues().flatMap(({ a, words }, n) =>
      both(words) ? words.map((w) => ({ a, n, words: w.slice(2) })) : { a, n, words: words.join(" ") },
    );
    let next = 0;
    let before;
    for (const count of paragraphs[lang]) {
      const said = parts.splice(0, Math.abs(count));
      const from = said[0].a;
      if (from >= (chapters[next]?.from ?? chapters[next]?.at)) {
        const h = document.createElement("h3");
        h.textContent = chapters[next++][lang];
        box.append(h);
      }
      const b = document.createElement("button");
      const text = document.createElement("div");
      b.type = "button";
      b.textContent = clock(from);
      b.onclick = () => go(from, true);
      for (const { a, n, words } of said) {
        const s = document.createElement("span");
        s.textContent = words;
        s.onclick = () => getSelection().isCollapsed && go(a, true);
        text.append(s, " ");
        (spans[n] ??= []).push(s);
      }
      const line = document.createElement("div");
      line.className = count < 0 ? "line ask" : "line";
      line.append(from === before ? document.createElement("i") : b, text);
      before = from;
      box.append(line);
    }
    cue = -2;
  };

  // How far a panel has to scroll to bring something to its place, a third of the way down.
  const away = (el) => {
    const box = panel[shown];
    const b = box.getBoundingClientRect();
    const top = box.scrollTop + el.getBoundingClientRect().top - b.top - b.height * 0.36;
    return Math.min(Math.max(top, 0), box.scrollHeight - box.clientHeight) - box.scrollTop;
  };
  const reveal = (el) => {
    const box = panel[shown];
    if (!el || !follow || !box || box.hidden) return;
    const top = away(el);
    if (Math.abs(top) > 8) box.scrollBy({ top, behavior: still() ? "auto" : "smooth" });
  };
  // The button shows only while the words being spoken are out of view, on the side where they are.
  const back = $(".now-button");
  let side = 0;
  let turning;
  const place = (to) => {
    if (to === side) return;
    side = to;
    if (back === document.activeElement) move(buttons.find((b) => b.dataset.panel === shown));
    back.classList.add("off");
    clearTimeout(turning);
    if (!to) return;
    // It fades out where it was before it comes in on the other side.
    turning = setTimeout(() => {
      back.style.transition = "none";
      back.classList.toggle("up", to < 0);
      void back.offsetWidth;
      back.style.transition = "";
      back.classList.remove("off");
    }, 200);
  };
  // 0 when the words can be read, -1 when they are further up and 1 when they are further down. While the button shows,
  // they have to come clear of its place too, so it doesn't blink at the border.
  const where = () => {
    const words = spans[cue] ?? spans[last()];
    if (!words || Math.abs(away(words[0])) < 8) return 0;
    const box = panel.transcript.getBoundingClientRect();
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
    const from = box.top + (side ? 3 : 0.875) * rem;
    const to = box.bottom - (side ? 3 : 1.75) * rem;
    const { top } = words[0].getBoundingClientRect();
    const { bottom } = words.at(-1).getBoundingClientRect();
    const long = bottom - top > to - from;
    if (top >= from && (long ? top < to - 2 * rem : bottom <= to)) return 0;
    if (long && top < from && bottom > to) return 0;
    return top < from ? -1 : 1;
  };
  // Scrolling by hand stops the panel from following. It follows again once the words are in view and the reader has
  // been still for a moment, with no finger on the text, nothing selected and no key's focus in it.
  let near = false;
  let moved = 0;
  let touching = false;
  let resting;
  const selecting = () => {
    const s = getSelection();
    return !s.isCollapsed && panel.transcript.contains(s.anchorNode);
  };
  const busy = () =>
    touching ||
    selecting() ||
    (root.classList.contains("keys") && panel.transcript.firstElementChild.contains(document.activeElement));
  const look = () => {
    clearTimeout(resting);
    if (follow || shown !== "transcript") return;
    const to = where();
    near = !to;
    place(to);
    if (near)
      resting = setTimeout(() => {
        if (busy()) return look();
        follow = true;
        draw();
      }, 1200);
  };
  const leave = () => {
    if (shown !== "transcript" || !root.classList.contains("started")) return;
    moved = performance.now();
    if (follow) {
      follow = false;
      draw();
    }
    look();
  };
  const current = () =>
    shown === "chapters" ? panel.chapters.querySelector("[aria-current]") : (spans[cue] ?? spans[last()])?.[0];
  const last = () =>
    Math.max(
      0,
      cues().findLastIndex((c) => c.a <= time),
    );

  // Before the video starts, a place it will continue from stands under the button. The browser's own controls don't show
  // one, so there they wait until then.
  const start = $(".start");
  const later = start.querySelector("small");
  const name = start.getAttribute("aria-label");
  const wait = () => {
    const on = time > 0 && !start.hidden;
    root.classList.toggle("later", on || !!video.error);
    video.controls = native && !on && !frame && !video.error;
    later.hidden = !on;
    later.textContent = (sent ? later.dataset.link : later.dataset.text) + " " + clock(time);
    start.setAttribute("aria-label", !on ? name : sent ? later.textContent : name + ". " + later.textContent);
  };

  // He sits differently on each tape, so the next one is announced as it begins, by a subtitle or else over the picture.
  const tape = $(".tape");
  const announce = () => {
    const n = cuts.findLastIndex(({ at }) => at > 0 && time > at - 1.6 && time < at + 2.4);
    const on = n > 0 && root.classList.contains("started") && !(alone() && captions !== "off");
    if (on) tape.textContent = tape.dataset.text.replace("#", n + 1);
    tape.classList.toggle("on", on);
  };

  const draw = () => {
    if (!root.classList.contains("started")) wait();
    announce();
    const n = cues().findLastIndex((c) => c.a <= time + 0.02);
    const now = n >= 0 && time < cues()[n].b ? n : -1;
    if (now !== cue) {
      spans[cue]?.forEach((s) => s.classList.remove("now"));
      cue = now;
      spans[cue]?.forEach((s) => s.classList.add("now"));
      const say = captions !== "off" && now >= 0 && root.classList.contains("started") ? cues()[now].words : [];
      const words = say.join("\n");
      sub.firstElementChild.textContent = words;
      sub.firstElementChild.hidden = !words;
      if (shown === "transcript") {
        // The next words may start just out of view.
        if (!follow && near && performance.now() - moved > 300 && !busy()) follow = true;
        if (now >= 0) reveal(spans[now]?.[0]);
        look();
      }
    }
    // Short pauses between his words change nothing.
    const reading = follow && n >= 0 && time < cues()[n].b + 4 && root.classList.contains("started");
    panel.transcript.classList.toggle("reading", reading);
    const c = Math.max(
      0,
      chapters.findLastIndex((c) => c.at <= time + 0.02),
    );
    if (c !== chapter) {
      chapter = c;
      panel.chapters.querySelectorAll("button").forEach((b, i) => {
        if (i === c) b.setAttribute("aria-current", "true");
        else b.removeAttribute("aria-current");
      });
      if (shown === "chapters") reveal(current());
    }
    bars.forEach(({ from, to, bar }) =>
      bar.style.setProperty("--done", Math.min(Math.max((time - from) / (to - from), 0), 1)),
    );
    $(".seek b").style.left = (time / end) * 100 + "%";
    $(".time b").textContent = clock(time > end - 0.2 ? Math.round(end) : time);
    seek.setAttribute("aria-valuenow", Math.round(time));
    seek.setAttribute("aria-valuetext", clock(time) + ", " + chapters[chapter][page]);
  };

  const play = () => {
    // It failed before anyone pressed Play.
    if (video.error) {
      on = true;
      return broken();
    }
    video.play().catch(() => {});
  };
  let ready = false;
  video.addEventListener("loadedmetadata", () => {
    ready = true;
    if (Math.abs(video.currentTime - time) > 1) video.currentTime = time;
  });
  const toggle = () => (video.paused ? play() : video.pause());
  const go = (t, run) => {
    time = Math.min(Math.max(t, 0), end - 0.1);
    follow = true;
    place(0);
    if (ready) video.currentTime = time;
    draw();
    reveal(current());
    if (frame) return tube();
    if (run) play();
    awake();
  };
  const tick = () => {
    if (ready && !dragging && !video.seeking) time = Math.min(video.currentTime, end);
    if (!dragging) draw();
    if (!video.paused) requestAnimationFrame(tick);
  };
  // The browser's own controls jump without going through this page.
  video.addEventListener("seeking", () => {
    if (ready && !dragging) time = Math.min(video.currentTime, end);
  });
  let saved = 0;
  video.addEventListener("timeupdate", () => {
    if (video.paused && !dragging && !video.seeking && ready) tick();
    if (Math.abs(time - saved) > 4) keep((saved = time));
  });
  video.addEventListener("play", () => {
    if (!root.classList.contains("started")) cue = -2;
    root.classList.add("playing", "started");
    start.hidden = true;
    wait();
    tick();
    awake();
  });
  video.addEventListener("pause", () => {
    root.classList.remove("playing");
    awake();
  });
  video.addEventListener("ended", () => keep(0));
  for (const e of ["waiting", "seeking"])
    video.addEventListener(e, () => root.classList.toggle("waiting", !video.paused));
  for (const e of ["playing", "seeked", "canplay", "pause"])
    video.addEventListener(e, () => root.classList.remove("waiting"));
  // If the connection breaks, or nothing arrives for a while, try once more. If the video still can't be played, YouTube's
  // takes its place.
  let tried = -Infinity;
  let on = false;
  let frame;
  let jumped = 0;
  const embed = () => {
    const q = new URLSearchParams({
      autoplay: 1,
      playsinline: 1,
      rel: 0,
      hl: page,
      cc_load_policy: captions === "off" ? 0 : 1,
      cc_lang_pref: spoken(),
      start: Math.floor(onTape(time)),
      enablejsapi: 1,
      origin: location.origin,
    });
    frame.src = `https://www.youtube-nocookie.com/embed/${youtube}?${q}`;
  };
  let tube = embed;
  const file = video.src;
  // YouTube's player speaks up as soon as it has loaded, even if it then waits for a click.
  let answered;
  addEventListener("message", (e) => frame && e.source === frame.contentWindow && answered());
  video.addEventListener("play", () => (on = true));
  // A broken connection pauses the video too, but that isn't someone's choice.
  video.addEventListener("pause", () => (on = !!video.error));
  const broken = () => {
    if (frame) return;
    if (ready && performance.now() - tried > 60000) {
      tried = performance.now();
      ready = false;
      return setTimeout(() => {
        if (frame) return;
        video.load();
        if (on) play();
      }, 1500);
    }
    const active = document.activeElement;
    const lost = screen.contains(active) || (wide() && root.contains(active));
    ready = false;
    frame = document.createElement("iframe");
    frame.title = root.getAttribute("aria-label");
    frame.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
    frame.referrerPolicy = "strict-origin-when-cross-origin";
    const left = document.fullscreenElement && document.exitFullscreen();
    if (video.webkitDisplayingFullscreen) video.webkitExitFullscreen();
    if (wide()) open("");
    offer(false);
    root.classList.remove("beside", "playing", "idle");
    root.classList.add("elsewhere", "started", "waiting");
    start.hidden = true;
    video.controls = false;
    embed();
    screen.before(frame);
    const told = $(".told");
    const silent = setTimeout(() => {
      tube = again;
      root.classList.remove("started", "waiting");
      root.classList.add("failed");
      start.hidden = false;
      told.textContent = told.dataset.failed;
      draw();
      if (lost) move(start);
    }, 20000);
    answered = () => {
      answered = () => {};
      clearTimeout(silent);
      tube = embed;
      root.classList.remove("waiting", "failed");
      root.classList.add("started");
      screen.hidden = true;
      told.textContent = told.dataset.text;
      // Nothing outside the screen can take the focus before full screen has ended.
      if (lost) Promise.resolve(left).then(() => move(frame));
    };
    video.removeAttribute("src");
    video.load();
    connect();
  };
  const again = () => {
    frame.remove();
    frame = undefined;
    tube = embed;
    root.classList.remove("elsewhere", "failed");
    $(".told").textContent = "";
    video.src = file;
    play();
  };
  // With YouTube's script the chapters and the transcript follow its player too. Without it, a tap on a time loads the
  // player again from there.
  const attach = () => {
    const mine = frame;
    if (!mine) return;
    const player = new YT.Player(mine, {
      events: {
        onReady() {
          if (video.muted) player.mute();
          tube = () => {
            jumped = performance.now();
            player.seekTo(onTape(time), true);
            player.playVideo();
          };
          const timer = setInterval(() => {
            if (frame !== mine) return clearInterval(timer);
            if (player.getPlayerState() !== 1 || performance.now() - jumped < 1000) return;
            const now = player.getCurrentTime();
            time = Math.min(fromTape(now), end);
            // It has reached a blank stretch, or the one after the end.
            if (onTape(time) - now > 1) tube();
            if (now > onTape(end)) player.pauseVideo();
            draw();
            keep(time);
          }, 250);
        },
        onStateChange: ({ data }) => data === 1 && root.classList.add("youtube"),
        onError: () => root.classList.remove("youtube"),
      },
    });
  };
  const connect = () => {
    if (window.YT?.Player) return attach();
    window.onYouTubeIframeAPIReady = attach;
    const script = document.createElement("script");
    script.src = "https://www.youtube.com/iframe_api";
    // Without its script, YouTube's player only speaks when asked.
    script.onerror = () => {
      script.remove();
      const ask = () => frame?.contentWindow?.postMessage('{"event":"listening","id":1,"channel":"widget"}', "*");
      frame.addEventListener("load", ask);
      ask();
    };
    document.head.append(script);
  };
  video.addEventListener("error", () => {
    if (!video.hasAttribute("src")) return;
    if (root.classList.contains("started")) broken();
    else draw();
  });
  let quiet;
  const listen = () => {
    clearTimeout(quiet);
    if (video.paused || video.ended) return;
    const from = video.currentTime;
    quiet = setTimeout(() => (video.currentTime === from ? broken() : listen()), 20000);
  };
  for (const e of ["play", "waiting", "seeking", "progress", "playing", "canplay", "timeupdate", "pause"])
    video.addEventListener(e, listen);
  // Safari empties the video of a page that's left, so coming back to it starts from the still picture and the saved place.
  addEventListener("pagehide", () => {
    if (!ready) return;
    keep(video.ended ? 0 : time);
    ready = false;
    video.pause();
  });
  addEventListener("pageshow", (e) => {
    if (!e.persisted || frame) return;
    root.classList.remove("started", "playing", "waiting");
    root.classList.add("idle");
    sent = false;
    start.hidden = false;
    cue = -2;
    video.load();
    draw();
  });
  // The keys work from here on.
  const focus = () => $(".play").focus({ preventScroll: true });
  // A finger brings the controls or puts them away, since it can't hover. A mouse plays or stops.
  if (!native)
    video.onclick = (e) => {
      if (closing) return;
      if (e.pointerType === "touch") return root.classList.contains("idle") || video.paused ? awake() : rest();
      toggle();
      focus();
    };
  start.onclick = () => {
    if (frame) return again();
    video.addEventListener("play", focus, { once: true });
    play();
  };
  $(".play").onclick = toggle;
  $(".back").onclick = () => go(time - 10);
  $(".forward").onclick = () => go(time + 10);
  $(".sound").onclick = () => (video.muted = !video.muted);
  // Sliding to nothing mutes, and keeps the level from before for when the sound comes back.
  const volume = $(".volume");
  let level = 1;
  volume.oninput = () => {
    video.muted = volume.value === "0";
    if (!video.muted) video.volume = volume.value / 100;
    awake();
  };
  volume.onchange = () => {
    if (video.muted) video.volume = level;
    else level = video.volume;
  };
  const loud = () => {
    const now = video.muted ? 0 : Math.round(video.volume * 100);
    root.classList.toggle("muted", !now);
    volume.value = now;
    volume.style.setProperty("--level", now / 100);
    volume.setAttribute("aria-valuetext", now + "%");
  };
  video.addEventListener("volumechange", loud);

  const at = (e) => {
    const r = seek.getBoundingClientRect();
    return Math.min(Math.max((e.clientX - r.left) / r.width, 0), 1) * end;
  };
  const label = (e) => {
    const t = at(e);
    const o = seek.querySelector("output");
    const c =
      chapters[
        Math.max(
          0,
          chapters.findLastIndex((c) => c.at <= t),
        )
      ];
    o.firstElementChild.textContent = clock(t);
    o.lastChild.textContent = c[page];
    const w = seek.clientWidth;
    const x = (t / end) * w;
    o.style.transform = `translateX(${Math.min(Math.max(x - o.offsetWidth / 2, 0), w - o.offsetWidth)}px)`;
  };
  seek.addEventListener("pointerdown", (e) => {
    if (e.button) return;
    seek.setPointerCapture(e.pointerId);
    seek.classList.add("dragging");
    dragging = true;
    time = at(e);
    draw();
    label(e);
  });
  seek.addEventListener("pointermove", (e) => {
    label(e);
    if (!dragging) return;
    time = at(e);
    draw();
    awake();
  });
  const drop = (e) => {
    if (!dragging) return;
    dragging = false;
    seek.classList.remove("dragging");
    go(e.type === "pointerup" ? at(e) : time);
  };
  seek.addEventListener("pointerup", drop);
  seek.addEventListener("pointercancel", drop);

  const picks = root.querySelectorAll(".pick");
  const slide = () => {
    for (const pick of picks) {
      const on = pick.querySelector("[aria-pressed=true], [aria-expanded=true]");
      if (!on) continue;
      const box = on.getBoundingClientRect();
      pick.style.setProperty("--x", box.left - pick.getBoundingClientRect().left + "px");
      pick.style.setProperty("--w", box.width + "px");
    }
  };
  const menu = $(".say select");
  const speaker = $(".speak .word");
  const speak = () => {
    root
      .querySelectorAll("[data-captions]")
      .forEach((b) => b.setAttribute("aria-pressed", b.dataset.captions === captions));
    speaker.setAttribute(
      "aria-label",
      `${speaker.textContent.trim()}: ${$(`[data-captions=${captions}]`).textContent}`,
    );
    menu.value = captions;
    root.querySelectorAll("[data-word]").forEach((b) => b.classList.toggle("on", b.dataset.word === captions));
    if (captions !== "off") sub.lang = captions;
    const lang = spoken();
    const show = () => {
      write();
      cue = -2;
      draw();
    };
    show();
    read(lang).then(() => lang === spoken() && show());
    hand();
  };
  const choose = (name) => {
    if (name === captions) return;
    captions = name;
    store.set("captions-" + page, captions);
    speak();
    slide();
    requestAnimationFrame(() => reveal(current()));
  };
  // The languages open over their button, and close on a choice, on a click anywhere else or on Escape.
  const choosing = () => root.classList.contains("choosing");
  const offer = (yes) => {
    root.classList.toggle("choosing", yes);
    speaker.setAttribute("aria-expanded", yes);
  };
  speaker.onclick = () => offer(!choosing());
  root.querySelectorAll("[data-captions]").forEach((b) => {
    b.onclick = () => {
      choose(b.dataset.captions);
      offer(false);
      move(speaker);
    };
  });
  let closing = false;
  addEventListener(
    "pointerdown",
    (e) => {
      closing = choosing() && !$(".speak").contains(e.target);
      if (closing) offer(false);
    },
    true,
  );
  addEventListener(
    "keydown",
    (e) => {
      if (e.key !== "Escape" || !choosing()) return;
      e.stopPropagation();
      if ($(".languages").contains(document.activeElement)) move(speaker);
      offer(false);
    },
    true,
  );
  $(".speak").addEventListener("focusout", (e) => {
    if (e.relatedTarget && !$(".speak").contains(e.relatedTarget)) offer(false);
  });
  addEventListener("keydown", () => root.classList.add("keys"), true);
  addEventListener("pointerdown", () => root.classList.remove("keys"), true);
  menu.onchange = () => choose(menu.value);
  const buttons = [...root.querySelectorAll("[data-panel]")];
  const open = (name) => {
    shown = name;
    buttons.forEach((b) => b.setAttribute("aria-expanded", b.dataset.panel === name));
    slide();
    // The mark in the pill appears in its place, and glides only from one panel to the other.
    void root.offsetWidth;
    root.classList.toggle("open", !!name);
    // A closing panel keeps its contents while it fades.
    opener.setAttribute("aria-expanded", !!name);
    if (!name) return;
    latest = name;
    for (const key in panel) panel[key].hidden = key !== name;
    write();
    follow = true;
    place(0);
    const box = panel[name];
    const el = current();
    if (el) box.scrollTop += el.getBoundingClientRect().top - box.getBoundingClientRect().top - box.clientHeight * 0.36;
    draw();
  };
  // On a wide page one button among the video's controls opens and closes the panel beside it.
  const opener = $(".opener");
  const wide = () => getComputedStyle(root).display === "grid";
  let latest = "chapters";
  const move = (el) => el.focus({ preventScroll: true });
  const shut = () => {
    const button = buttons.find((b) => b.dataset.panel === shown);
    open("");
    move(wide() ? opener : button);
  };
  buttons.forEach((b) => {
    b.onclick = () => (b.dataset.panel === shown ? shut() : open(b.dataset.panel));
  });
  $(".fold").onclick = shut;
  opener.onclick = () => {
    if (shown) return shut();
    open(latest);
    move(opener);
  };
  root.addEventListener("keydown", (e) => e.key === "Escape" && shown && !document.fullscreenElement && shut());
  for (const e of ["wheel", "touchmove"]) panel.transcript.addEventListener(e, leave, { passive: true });
  for (const e of ["touchstart", "touchend", "touchcancel"])
    panel.transcript.addEventListener(e, ({ touches }) => (touching = touches.length > 0), { passive: true });
  panel.transcript.addEventListener("scroll", () => {
    moved = performance.now();
    look();
  });
  // Its scrollbar, and the keys that scroll or move through it.
  panel.transcript.addEventListener("pointerdown", (e) => e.target === panel.transcript && leave());
  panel.transcript.addEventListener("focusin", () => root.classList.contains("keys") && leave());
  panel.transcript.addEventListener("keydown", (e) => /^(Arrow(Up|Down)|Page|Home|End)/.test(e.key) && leave());
  document.addEventListener("selectionchange", () => selecting() && leave());
  back.onclick = () => {
    follow = true;
    place(0);
    draw();
    reveal(current());
  };

  // Next to the browser's own controls, and wherever only the video is visible, the browser draws the subtitles. Otherwise
  // the page does, and the browser follows its own copy without showing it.
  const tracks = [...video.textTracks];
  const alone = () =>
    native || document.fullscreenElement === video || (video.webkitPresentationMode ?? "inline") !== "inline";
  const hand = () => {
    const on = alone() ? "showing" : "hidden";
    for (const t of tracks) {
      const mode = t.language === captions ? on : "disabled";
      if (t.mode !== mode) t.mode = mode;
    }
  };
  // Safari may turn on a track in the phone's language by itself, unless the page has set that track before.
  for (const t of tracks) t.mode = "hidden";
  // Someone chose a language in the browser's own menu.
  video.textTracks.addEventListener("change", () => {
    if (!root.classList.contains("started")) return hand();
    const on = tracks.find((t) => t.mode === "showing" && t.language !== captions);
    if (on) choose(on.language);
    else if (tracks.every((t) => t.mode === "disabled")) choose("off");
    else hand();
  });
  for (const e of ["webkitpresentationmodechanged", "loadedmetadata"]) video.addEventListener(e, hand);
  document.addEventListener("fullscreenchange", hand);

  // The controls go after a moment, unless the video is paused or they are in use. Before the video starts, they are
  // there while the mouse is over the still picture.
  let timer;
  let finger = false;
  const controls = $(".controls");
  const started = () => root.classList.contains("started");
  const used = () =>
    dragging ||
    choosing() ||
    (!finger && (started() ? controls : screen).matches(":hover")) ||
    controls.querySelector(started() ? ":focus-visible:not(.play)" : ":focus-visible");
  const rest = () => {
    clearTimeout(timer);
    if (video.paused && started()) return;
    if (used()) awake();
    else root.classList.add("idle");
  };
  const awake = () => {
    root.classList.remove("idle");
    clearTimeout(timer);
    timer = setTimeout(rest, 2600);
  };

  const whole = () => document.fullscreenElement === screen;
  const enlarge = () =>
    whole() ? document.exitFullscreen() : screen.requestFullscreen({ navigationUI: "hide" }).catch(() => {});
  $(".whole").onclick = enlarge;
  document.addEventListener("fullscreenchange", () => {
    root.classList.toggle("big", whole());
    offer(false);
    const b = $(".whole");
    b.setAttribute("aria-label", whole() ? b.dataset.out : b.dataset.in);
    awake();
    requestAnimationFrame(slide);
  });
  for (const e of ["pointerdown", "pointermove"])
    screen.addEventListener(
      e,
      ({ type, pointerType }) => {
        finger = pointerType === "touch";
        if (!finger || (type === "pointerdown" && !root.classList.contains("idle"))) awake();
      },
      true,
    );
  screen.addEventListener("pointerleave", (e) => {
    if (e.pointerType !== "mouse") return;
    clearTimeout(timer);
    timer = setTimeout(rest, 500);
  });
  screen.addEventListener("focusin", awake);

  root.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (screen.contains(e.target)) awake();
    const k = e.key.toLowerCase();
    if (native || frame || (e.target === volume && k.startsWith("arrow"))) return;
    if (e.target === seek && k === "home") go(0);
    else if (e.target === seek && k === "end") go(end);
    else if (k === " " && !e.target.closest("button")) toggle();
    else if (k === "k") toggle();
    else if (k === "f") enlarge();
    else if (k === "m") $(".sound").click();
    else if (k === "arrowleft") go(time - 5);
    else if (k === "arrowright") go(time + 5);
    else return;
    e.preventDefault();
  });

  new ResizeObserver(() => {
    slide();
    look();
  }).observe(root);
  $(".time span").textContent = " / " + clock(Math.round(end));
  seek.setAttribute("aria-valuemin", 0);
  seek.setAttribute("aria-valuemax", end);
  root.classList.add("on", "idle", native ? "native" : "beside");
  speak();
  // The moment a link asks for is where the words of that second start. The picture waits there, with the time under the
  // button, unless the browser lets the video start by itself.
  if (sent)
    read(spoken()).then(() => {
      if (start.hidden || frame) return;
      time = cues().find(({ a }) => Math.floor(onTape(a) + 0.001) === asked)?.a ?? time;
      if (ready) video.currentTime = time;
      draw();
      if (document.referrer.startsWith(location.origin + "/")) play();
    });
  slide();
  loud();
  requestAnimationFrame(() => picks.forEach((pick) => pick.classList.add("ready")));
  // What a phone shows on its lock screen.
  if ("mediaSession" in navigator)
    navigator.mediaSession.metadata = new MediaMetadata({
      title: root.getAttribute("aria-label"),
      artwork: [{ src: video.poster, sizes: "640x480", type: "image/webp" }],
    });
}
