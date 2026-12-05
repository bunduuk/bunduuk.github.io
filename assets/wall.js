/* Procedural abstract wallpapers, in the spirit of Driftwall.
   Two styles (fluid, geometric), six palettes, seeded so a wallpaper is repeatable. */
(function () {
  "use strict";

  var PALETTES = [
    { name: "Teal and orange", bg: "#0a3236", c: ["#157878", "#f08a3c", "#f6c28b", "#0d5555", "#3fb5ae"], ink: "light" },
    { name: "Indigo and coral", bg: "#1b1740", c: ["#4a3fb5", "#ff6f59", "#ffc2b0", "#2c2570", "#8f86ff"], ink: "light" },
    { name: "Forest and sand", bg: "#10261c", c: ["#2f6b4f", "#e8d5a8", "#c8a45a", "#1c4733", "#7fb08f"], ink: "light" },
    { name: "Plum and peach", bg: "#2a0f2e", c: ["#7a2e6b", "#ff9a76", "#ffd9a8", "#4d1a50", "#d65f8a"], ink: "light" },
    { name: "Sky and blush", bg: "#e9eef7", c: ["#9db7e8", "#f4b6c2", "#fff1d6", "#c6d4f2", "#f7d1a8"], ink: "dark" },
    { name: "Ice and ink", bg: "#eef2f1", c: ["#c9d6d3", "#0e2a2b", "#4aa59c", "#a7c4bf", "#f08a3c"], ink: "dark" }
  ];

  function rng(seed) {
    return function () {
      seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  var grain;
  function grainPattern(ctx) {
    if (!grain) {
      grain = document.createElement("canvas");
      grain.width = grain.height = 200;
      var g = grain.getContext("2d"), img = g.createImageData(200, 200), r = rng(7);
      for (var i = 0; i < img.data.length; i += 4) {
        var v = r() * 255;
        img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
        img.data[i + 3] = 255;
      }
      g.putImageData(img, 0, 0);
    }
    return ctx.createPattern(grain, "repeat");
  }

  function fluid(ctx, w, h, pal, r) {
    var big = Math.max(w, h);
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, w, h);
    for (var i = 0; i < 7; i++) {
      var x = r() * w, y = r() * h, rad = big * (0.22 + r() * 0.38);
      var col = pal.c[i % pal.c.length];
      var g = ctx.createRadialGradient(x, y, 0, x, y, rad);
      g.addColorStop(0, col + "ee");
      g.addColorStop(0.55, col + "66");
      g.addColorStop(1, col + "00");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    }
  }

  function geometric(ctx, w, h, pal, r) {
    var big = Math.max(w, h);
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, w, h);
    var cx = w * (0.55 + r() * 0.35), cy = h * (0.15 + r() * 0.5);
    var rings = 5 + Math.floor(r() * 3);
    for (var i = rings; i >= 1; i--) {
      ctx.beginPath();
      ctx.arc(cx, cy, (big * 0.62) * (i / rings), 0, Math.PI * 2);
      ctx.fillStyle = pal.c[(rings - i + Math.floor(r() * 2)) % pal.c.length];
      ctx.fill();
    }
    ctx.save();
    ctx.translate(w * (0.05 + r() * 0.25), h * (0.55 + r() * 0.3));
    ctx.rotate((Math.PI / 12) * Math.floor(r() * 6));
    var s = big * (0.18 + r() * 0.1);
    ctx.fillStyle = pal.c[1];
    ctx.fillRect(-s / 2, -s / 2, s, s);
    ctx.fillStyle = pal.bg;
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    ctx.moveTo(-s / 2, s / 2); ctx.lineTo(s / 2, s / 2); ctx.lineTo(s / 2, -s / 2);
    ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = pal.c[2]; ctx.lineWidth = Math.max(2, big * 0.002);
    for (var k = 0; k < 3; k++) {
      ctx.beginPath();
      ctx.arc(cx, cy, big * (0.68 + k * 0.05), Math.PI * 0.9, Math.PI * 1.6);
      ctx.stroke();
    }
  }

  function render(canvas, w, h, palIdx, style, seed) {
    canvas.width = w; canvas.height = h;
    var ctx = canvas.getContext("2d"), r = rng(seed), pal = PALETTES[palIdx];
    if (!ctx) return false;
    (style === "geometric" ? geometric : fluid)(ctx, w, h, pal, r);
    ctx.globalAlpha = 0.07;
    ctx.fillStyle = grainPattern(ctx);
    ctx.globalCompositeOperation = "overlay";
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
    return true;
  }

  /* ---- hero ---- */
  var hero = document.getElementById("hero");
  var layers = hero ? hero.querySelectorAll(":scope > canvas") : [];
  var btn = document.getElementById("next-wall");
  var label = document.getElementById("wall-label");
  var state = { pal: 0, style: "fluid", seed: 11, front: 0 };

  function size() {
    var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    return [Math.round(hero.clientWidth * dpr), Math.round(hero.clientHeight * dpr)];
  }

  var screen = document.querySelector(".doodle-screen");
  function paintScreen(flash) {
    if (!screen) return;
    render(screen, 640, 400, state.pal, state.style, state.seed);
    if (flash) { screen.classList.remove("flash"); void screen.offsetWidth; screen.classList.add("flash"); }
  }
  var drawn = "", freeT;
  function show(animate, onlyIfResized) {
    var s = size(), key = s[0] + "x" + s[1];
    if (onlyIfResized && key === drawn) return; /* phones fire resize when the address bar slides */
    drawn = key;
    if (!onlyIfResized) paintScreen(animate);
    var back = animate ? 1 - state.front : state.front;
    render(layers[back], s[0], s[1], state.pal, state.style, state.seed);
    if (animate) {
      var old = layers[state.front];
      layers[back].classList.add("on");
      old.classList.remove("on");
      state.front = back;
      /* after the crossfade, free the hidden full-size layer */
      clearTimeout(freeT);
      freeT = setTimeout(function () { if (!old.classList.contains("on")) old.width = old.height = 1; }, 1200);
    } else {
      layers[back].classList.add("on");
    }
    hero.setAttribute("data-ink", PALETTES[state.pal].ink);
    if (label) label.textContent = PALETTES[state.pal].name + ", " + (state.style === "geometric" ? "geometric" : "fluid");
  }

  if (hero && layers.length === 2) {
    show(false);
    if (btn) btn.addEventListener("click", function () {
      var next;
      do { next = Math.floor(Math.random() * PALETTES.length); } while (next === state.pal);
      state.pal = next;
      state.style = Math.random() < 0.5 ? "fluid" : "geometric";
      state.seed = Math.floor(Math.random() * 1e6);
      show(true);
    });
    if (screen && btn) screen.addEventListener("click", function () { btn.click(); });
    var t;
    window.addEventListener("resize", function () {
      clearTimeout(t); t = setTimeout(function () { show(false, true); }, 200);
    });
  }

  /* ---- save the current wallpaper as a real 4K PNG ---- */
  var saveBtn = document.getElementById("save-wall");
  var labelTimer;
  function say(t) { if (label) label.textContent = t; }
  if (saveBtn && hero) saveBtn.addEventListener("click", function () {
    if (saveBtn.disabled) return;
    saveBtn.disabled = true;
    say("Saving 4K PNG");
    /* let the label paint before the heavy 4K draw */
    setTimeout(function () {
    var c = document.createElement("canvas");
    if (!render(c, 3840, 2160, state.pal, state.style, state.seed) || !c.toBlob) {
      saveBtn.disabled = false; say("Could not save this wallpaper. Try again."); return;
    }
    c.toBlob(function (blob) {
      saveBtn.disabled = false;
      c.width = c.height = 0; /* free the 33 MB canvas right away */
      if (!blob) { say("Could not save this wallpaper. Try again."); return; }
      var url = URL.createObjectURL(blob), a = document.createElement("a");
      a.href = url;
      a.download = "bunduuk-" + PALETTES[state.pal].name.toLowerCase().replace(/[^a-z]+/g, "-") + "-" + state.style + ".png";
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
      say("Saved 3840 by 2160 PNG");
      clearTimeout(labelTimer);
      labelTimer = setTimeout(function () {
        say(PALETTES[state.pal].name + ", " + (state.style === "geometric" ? "geometric" : "fluid"));
      }, 3500);
    }, "image/png");
    }, 30);
  });

  /* ---- library thumbnails in the Driftwall window ---- */
  var thumbs = document.querySelectorAll("canvas[data-thumb]");
  var specs = [[0, "fluid", 11], [1, "geometric", 23], [4, "fluid", 5], [3, "geometric", 41], [2, "fluid", 8], [5, "geometric", 3]];
  function drawThumbs() {
    Array.prototype.forEach.call(thumbs, function (c, i) {
      var sp = specs[i % specs.length];
      render(c, 360, 225, sp[0], sp[1], sp[2]);
    });
  }
  /* portrait ones in the iPhone app picture */
  var pthumbs = document.querySelectorAll("canvas[data-pthumb]");
  var pspecs = [[0, "fluid", 11], [0, "fluid", 11], [1, "geometric", 23], [4, "fluid", 5]];
  function drawPhoneThumbs() {
    Array.prototype.forEach.call(pthumbs, function (c) {
      var sp = pspecs[+c.getAttribute("data-pthumb") % pspecs.length];
      render(c, 240, 420, sp[0], sp[1], sp[2]);
    });
  }
  /* draw them just before they scroll into view, not during page load */
  if (thumbs.length && "IntersectionObserver" in window) {
    var tio = new IntersectionObserver(function (es) {
      if (es.some(function (e) { return e.isIntersecting; })) { tio.disconnect(); drawThumbs(); }
    }, { rootMargin: "600px 0px" });
    tio.observe(thumbs[0].closest(".win") || thumbs[0]);
  } else drawThumbs();
  if (pthumbs.length && "IntersectionObserver" in window) {
    var pio = new IntersectionObserver(function (es) {
      if (es.some(function (e) { return e.isIntersecting; })) { pio.disconnect(); drawPhoneThumbs(); }
    }, { rootMargin: "600px 0px" });
    pio.observe(pthumbs[0].closest(".win") || pthumbs[0]);
  } else drawPhoneThumbs();

  /* ---- Doddy's window: the bars fill once when it scrolls into view ---- */
  var win = document.querySelector(".win.doddy");
  if (win && "IntersectionObserver" in window && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { win.classList.add("go"); io.disconnect(); } });
    }, { threshold: 0.5 });
    io.observe(win);
  } else if (win) {
    win.classList.add("go", "still");
  }

  /* ---- hand-drawn notes draw themselves once, when they come into view ---- */
  var draws = document.querySelectorAll("[data-draw]");
  if (draws.length && "IntersectionObserver" in window && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    Array.prototype.forEach.call(draws, function (d) { d.classList.add("armed"); });
    var dio = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); dio.unobserve(e.target); } });
    }, { threshold: 0, rootMargin: "0px 0px -12% 0px" });
    /* threshold 0: a note that never fits 70% on screen (narrow or short windows) still appears */
    Array.prototype.forEach.call(draws, function (d) { dio.observe(d); });
  }
})();
