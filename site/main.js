// Wind-down's landing page: the stars, the night demo, the screenshots and the copy buttons.
// No dependencies, and nothing is sent anywhere.
(() => {
  "use strict";

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // The top bar gets a background once the page scrolls.
  const topbar = document.querySelector("[data-topbar]");
  if (topbar) {
    const onScroll = () => topbar.classList.toggle("is-scrolled", window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  // Stars, in the same places on every visit, more of them higher up.
  const seeded = (seed) => () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  document.querySelectorAll("[data-stars]").forEach((svg, n) => {
    const random = seeded(7 + n * 101);
    const count = Number(svg.dataset.count) || 60;
    for (let i = 0; i < count; i++) {
      const star = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      const y = random() ** 1.7 * 80;
      const opacity = (0.3 + random() * 0.65 * (1 - y / 100)).toFixed(2);
      star.setAttribute("cx", `${(random() * 100).toFixed(2)}%`);
      star.setAttribute("cy", `${y.toFixed(2)}%`);
      star.setAttribute("r", (0.5 + random() * 1.1).toFixed(2));
      star.setAttribute("opacity", opacity);
      if (random() < 0.35) {
        star.classList.add("tw");
        star.style.setProperty("--o", opacity);
        star.style.setProperty("--d", `${(3 + random() * 4).toFixed(1)}s`);
        star.style.setProperty("--delay", `${(-random() * 6).toFixed(1)}s`);
      }
      svg.appendChild(star);
    }
  });

  // Copy buttons.
  const check = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>';
  document.querySelectorAll("[data-copy]").forEach((button) => {
    const icon = button.innerHTML;
    const label = button.getAttribute("aria-label");
    let timer = 0;
    button.addEventListener("click", async () => {
      const text = button.dataset.copy;
      try {
        await navigator.clipboard.writeText(text);
      } catch {
        const area = document.createElement("textarea");
        area.value = text;
        area.setAttribute("readonly", "");
        area.style.cssText = "position:fixed;opacity:0;pointer-events:none";
        document.body.appendChild(area);
        area.select();
        document.execCommand("copy");
        area.remove();
      }
      button.classList.add("is-done");
      button.innerHTML = check;
      button.setAttribute("aria-label", "Copied");
      clearTimeout(timer);
      timer = setTimeout(() => {
        button.classList.remove("is-done");
        button.innerHTML = icon;
        button.setAttribute("aria-label", label);
      }, 1600);
    });
  });

  // The screenshots: tabs, and Light or Dark.
  const gallery = document.querySelector("[data-gallery]");
  if (gallery) {
    const tabs = [...gallery.querySelectorAll('[role="tab"]')];
    const select = (tab, focus) => {
      tabs.forEach((t) => {
        const on = t === tab;
        t.setAttribute("aria-selected", String(on));
        t.tabIndex = on ? 0 : -1;
        document.getElementById(t.getAttribute("aria-controls")).hidden = !on;
      });
      if (focus) tab.focus();
    };
    tabs.forEach((tab, i) => {
      tab.addEventListener("click", () => select(tab));
      tab.addEventListener("keydown", (event) => {
        const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[event.key];
        if (to === undefined) return;
        event.preventDefault();
        select(tabs[(to + tabs.length) % tabs.length], true);
      });
    });

    const modes = [...gallery.querySelectorAll("[data-appearance]")];
    modes.forEach((button) => {
      button.addEventListener("click", () => {
        const mode = button.dataset.appearance;
        modes.forEach((m) => m.setAttribute("aria-pressed", String(m === button)));
        gallery.querySelectorAll("[data-shot]").forEach((img) => {
          img.src = `screenshots/${img.dataset.shot}-${mode}.webp`;
        });
      });
    });
  }

  // A night with Wind-down.
  const demo = document.querySelector("[data-demo]");
  if (!demo) return;

  const $ = (selector) => demo.querySelector(selector);
  const range = $("[data-range]");
  const playButton = $("[data-play]");
  const clock = $("[data-clock]");
  const phaseLabel = $("[data-phase]");
  const caption = $("[data-caption]");
  const menuBarClock = $("[data-mbclock]");
  const tint = $("[data-tint]");
  const off = $("[data-off]");
  const swatch = $("[data-swatch]");
  const scenes = [...demo.querySelectorAll("[data-scene]")];
  const jumps = [...demo.querySelectorAll("[data-jump]")];
  const value = (key) => $(`[data-val="${key}"]`);
  const meter = (key) => $(`[data-meter="${key}"]`);

  // Minutes from the start of the evening's day; morning times fall on the next day.
  const DAY = 24 * 60;
  const at = (hhmm) => {
    const [h, m] = hhmm.split(":").map(Number);
    const t = h * 60 + m;
    return t < 12 * 60 ? t + DAY : t;
  };
  const two = (n) => String(n).padStart(2, "0");
  const format = (t) => `${two(Math.floor(t / 60) % 24)}:${two(Math.floor(t) % 60)}`;

  // The sample rule of the screenshots (Sources/WindDown/Snapshots.swift).
  const RULE = {
    remindAt: at("22:15"),
    start: at("22:30"),
    end: at("07:00"),
    fadeIn: 30,
    fadeBack: 15,
    dim: 0.45,
    warmth: 0.6,
    countdownAt: at("23:29"),
    lightsOut: at("23:30"),
    volume: 0.7,
  };

  // Where each time sits on the track (0 to 1000): the hours between lights out and the
  // morning take only a sliver of it.
  const KEYS = [
    [0, "21:05"], [150, "22:10"], [190, "22:15"], [270, "22:29"], [300, "22:30"],
    [480, "23:00"], [560, "23:28"], [600, "23:29"], [680, "23:30"], [720, "23:35"],
    [800, "06:55"], [830, "07:00"], [930, "07:15"], [1000, "07:25"],
  ].map(([p, t]) => [p, at(t)]);

  const lerp = (a, b, f) => a + (b - a) * f;
  const timeAt = (pos) => {
    for (let i = 1; i < KEYS.length; i++) {
      const [p0, t0] = KEYS[i - 1];
      const [p1, t1] = KEYS[i];
      if (pos <= p1) return lerp(t0, t1, (pos - p0) / (p1 - p0));
    }
    return KEYS[KEYS.length - 1][1];
  };
  const posAt = (t) => {
    for (let i = 1; i < KEYS.length; i++) {
      const [p0, t0] = KEYS[i - 1];
      const [p1, t1] = KEYS[i];
      if (t <= t1) return lerp(p0, p1, (t - t0) / (t1 - t0));
    }
    return 1000;
  };

  // The app's own colour maths (Sources/WindDownCore/ScreenMath.swift): a black body's colour
  // from 6500 K down to 2300 K, and how much of each channel the gamma tables keep.
  const blackbody = (kelvin) => {
    const t = Math.min(Math.max(kelvin, 1000), 40000) / 100;
    const r = t <= 66 ? 255 : 329.698727446 * Math.pow(t - 60, -0.1332047592);
    const g = t <= 66 ? 99.4708025861 * Math.log(t) - 161.1195681661 : 288.1221695283 * Math.pow(t - 60, -0.0755148492);
    const b = t >= 66 ? 255 : t <= 19 ? 0 : 138.5177312231 * Math.log(t - 10) - 305.0447927307;
    const unit = (v) => Math.min(Math.max(v, 0), 255) / 255;
    return [unit(r), unit(g), unit(b)];
  };
  const kelvinFor = (warmth) => 6500 - Math.min(Math.max(warmth, 0), 1) * (6500 - 2300);
  const channels = (dim, warmth) => {
    const brightness = 1 - Math.min(Math.max(dim, 0), 0.85);
    const neutral = blackbody(6500);
    const warm = blackbody(kelvinFor(warmth));
    return warm.map((c, i) => brightness * (neutral[i] > 0 ? Math.min(1, c / neutral[i]) : 1));
  };
  const rgb = (c) => `rgb(${c.map((v) => Math.round(v * 255)).join(",")})`;
  const percent = (v) => `${Math.round(v * 100)}%`;

  const until = (t) => {
    const minutes = Math.max(0, RULE.start - Math.floor(t));
    const h = Math.floor(minutes / 60);
    return h ? `${h}h ${minutes % 60}m` : `${minutes}m`;
  };

  const PHASES = {
    evening: { label: (t) => `Bedtime in ${until(t)}`, show: ["desk", "evening"],
      text: "Evening. The moon in the menu bar counts down to bedtime, and its menu shows tonight's rule and the next nights." },
    reminder: { label: () => "Reminder", show: ["reminder"],
      text: "Time to wind down: a card over a blurred screen, 15 minutes before bedtime. Snooze it, or skip tonight." },
    bedtime: { label: () => "Bedtime", show: ["desk", "night"],
      text: "Slack and Mail quit, the way ⌘Q does, and the Sleep Focus turns on. The sound and the screen fade over half an hour." },
    wound: { label: () => "Wound down", show: ["desk", "night"],
      text: "The sound is muted, and every display is 45% dimmer and warm. The menu says what's on, and when it all comes back." },
    countdown: { label: () => "Lights out", show: ["sleep"],
      text: "An hour after bedtime, a one-minute countdown, then the displays turn off. Not tonight puts it off." },
    off: { label: () => "Good night", show: ["desk", "night"],
      text: "The displays are off. If the Mac sleeps through the morning, the night still ends properly as it wakes." },
    morning: { label: () => "Morning", show: ["desk"],
      text: "Slack and Mail open again in the background, and the Focus turns off. The screen and the sound come back over 15 minutes." },
    back: { label: () => "As it was", show: ["desk"],
      text: "Every speaker and headphone gets back exactly the volume it had. Nothing to undo, nothing to remember." },
  };

  const phaseAt = (t) => {
    const r = RULE;
    if (t < r.remindAt) return "evening";
    if (t < r.start) return "reminder";
    if (t < r.start + r.fadeIn) return "bedtime";
    if (t < r.countdownAt) return "wound";
    if (t < r.lightsOut) return "countdown";
    if (t < r.end) return "off";
    if (t < r.end + r.fadeBack) return "morning";
    return "back";
  };

  let shownPhase = "";

  const render = (t) => {
    const r = RULE;
    const on = t >= r.start && t < r.end;
    // How far the rule has faded in, 0 to 1.
    let level = 0;
    if (on) level = Math.min(1, (t - r.start) / r.fadeIn);
    else if (t >= r.end && t < r.end + r.fadeBack) level = 1 - (t - r.end) / r.fadeBack;
    const phase = phaseAt(t);
    const info = PHASES[phase];

    clock.textContent = format(t);
    menuBarClock.textContent = `Sat ${format(t)}`;
    phaseLabel.textContent = info.label(t);
    range.setAttribute("aria-valuetext", `${format(t)}, ${info.label(t)}`);
    if (phase !== shownPhase) {
      shownPhase = phase;
      caption.textContent = info.text;
      scenes.forEach((el) => el.classList.toggle("is-on", info.show.includes(el.dataset.scene)));
      off.classList.toggle("is-on", phase === "off");
    }

    tint.style.backgroundColor = rgb(channels(r.dim * level, r.warmth * level));

    // The sound: down on SoundMath's curve, then muted; back the same way.
    const volume = r.volume * (1 - level) ** 2;
    let sound;
    if (on && level >= 1) sound = "Muted";
    else if (t < r.start) sound = percent(r.volume);
    else if (on) sound = `Going down, ${percent(volume)}`;
    else if (level > 0) sound = `Coming back, ${percent(volume)}`;
    else sound = `${percent(r.volume)}, as it was`;
    value("sound").textContent = sound;
    value("sound").classList.toggle("is-quiet", on && level >= 1);
    meter("sound").style.width = percent(volume);

    // The screen.
    const displaysOff = t >= r.lightsOut && t < r.end;
    const dim = r.dim * level;
    value("screen").textContent = displaysOff ? "Off" : dim > 0.005 ? `Dimmed ${percent(dim)}` : "Normal";
    value("screen").classList.toggle("is-quiet", displaysOff);
    meter("screen").style.width = displaysOff ? "0%" : percent(1 - dim);

    const kelvin = Math.round(kelvinFor(r.warmth * level) / 10) * 10;
    value("warmth").textContent = `${kelvin} K`;
    swatch.style.backgroundColor = rgb(channels(0, r.warmth * level));

    value("focus").textContent = on ? "Sleep, on" : "Off";
    value("focus").classList.toggle("is-quiet", !on);
    value("apps").textContent = t < r.start ? "Open" : on ? "Quit until 07:00" : "Open again";
    value("apps").classList.toggle("is-quiet", on);

    let current = null;
    jumps.forEach((b) => { if (at(b.dataset.jump) <= t + 0.001) current = b; });
    jumps.forEach((b) => b.classList.toggle("is-current", b === current));
  };

  let pos = 0;
  const set = (p) => {
    pos = Math.min(Math.max(p, 0), 1000);
    range.value = String(Math.round(pos));
    render(timeAt(pos));
  };

  // Playing: the whole night in about 18 seconds.
  const SPEED = 1000 / 18000;
  let playing = false;
  let frame = 0;
  let last = 0;
  const step = (now) => {
    if (!playing) return;
    const dt = Math.min(now - last, 64);
    last = now;
    set(pos + dt * SPEED);
    if (pos >= 1000) return stop();
    frame = requestAnimationFrame(step);
  };
  const play = () => {
    cancelAnimationFrame(frame);
    if (pos >= 1000) set(0);
    playing = true;
    playButton.classList.add("is-playing");
    playButton.setAttribute("aria-label", "Pause");
    last = performance.now();
    frame = requestAnimationFrame(step);
  };
  const stop = () => {
    playing = false;
    cancelAnimationFrame(frame);
    playButton.classList.remove("is-playing");
    playButton.setAttribute("aria-label", "Play the night");
  };

  // Jumping to a moment glides there, unless motion is reduced.
  const glide = (target) => {
    stop();
    if (reduceMotion) return set(target);
    const from = pos;
    const began = performance.now();
    const ease = (x) => 1 - (1 - x) ** 3;
    const tick = (now) => {
      const f = Math.min(1, (now - began) / 650);
      set(lerp(from, target, ease(f)));
      if (f < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
  };

  playButton.addEventListener("click", () => (playing ? stop() : play()));
  range.addEventListener("input", () => {
    stop();
    set(Number(range.value));
  });
  jumps.forEach((b) => b.addEventListener("click", () => glide(posAt(at(b.dataset.jump)))));

  set(0);

  // Play the night once, the first time it comes into view.
  if (!reduceMotion && "IntersectionObserver" in window) {
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        observer.disconnect();
        if (pos === 0) play();
      }
    }, { threshold: 0.55 });
    observer.observe($(".screen"));
  }
})();
