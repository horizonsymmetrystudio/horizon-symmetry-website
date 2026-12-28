/* ===================================================================
   Horizon Symmetry: entrance loader (rebuilt 22 Dec 2026)

   The hero is a Unicorn Studio scene, and building it is a chain of
   three round trips before a single pixel can be drawn: the library
   from jsDelivr, the scene from storage.googleapis.com, then its
   textures from assets.unicorn.studio. The wait is given a face. Since
   22 Dec that face follows Filipp's reference (yzavoku.com):

     1. the name, small, in the middle of the black;
     2. small stills of our work arrive one by one in a ring around it.
        How many are there is how far loading really is, and the ring
        widens and turns slowly as it fills;
     3. when everything is in, the name goes and the mark takes its
        place, its four pieces closing in on each other;
     4. the black opens from the middle onto the hero, the ring flies
        out past the edges ahead of the opening, and the mark shrinks
        and flies into its place at the top left, where the masthead's
        own mark takes over under it.

   About five and a half seconds when the page is quick, longer only
   while the scene is genuinely still loading. A click, a key, a wheel
   or a touch skips straight to the opening.

   Nothing here may ever strand the page. Every path ends at gone(),
   including two hard caps, and if this file fails to parse at all the
   page is still readable underneath for a screen reader (the loader is
   aria-hidden).
   =================================================================== */

(function () {
  "use strict";

  var el = document.getElementById("loader");
  if (!el || !el.classList.contains("is-armed")) return;

  var root   = document.documentElement;
  var veil   = el.querySelector(".loader__veil");
  var ring   = el.querySelector(".loader__ring");
  var word   = el.querySelector(".loader__word");
  var mark   = el.querySelector(".loader__mark");
  var pieces = Array.prototype.slice.call(el.querySelectorAll(".loader__piece"));
  var thumbs = Array.prototype.slice.call(el.querySelectorAll(".loader__thumb"));
  var scene  = document.querySelector(".hero__scene");

  var still = window.matchMedia &&
              matchMedia("(prefers-reduced-motion: reduce)").matches;
  var motion = !still && !!(mark && mark.animate);

  /* --- timing (ms) --------------------------------------------------- */
  var WORD_IN  = 700;    // the name fades up
  var RING_AT  = 650;    // the first still may arrive
  var MIN_FILL = 2500;   // the ring never fills faster than this
  var POP_GAP  = 80;     // at least this long between two stills
  var SETTLE   = 420;    // the full ring is held this long before the swap
  var WORD_OUT = 360;    // the name leaves
  var MARK_IN  = 640;    // one piece of the mark arrives
  var STAGGER  = 45;     // between pieces
  var HOLD     = 260;    // the mark is held before it flies
  var CAP      = 7000;   // stop waiting for the scene
  var EXIT     = 1100;   // the opening and the flight to the corner
  var GAP      = 150;    // how far apart the pieces start, in mark units
  var TURN     = 0.00016;  // the ring's turn, radians per ms (about 9 deg a second)
  var EASE_OUT = "cubic-bezier(0.16, 1, 0.3, 1)";
  var EASE_IO  = "cubic-bezier(0.7, 0, 0.2, 1)";
  var EASE_IRIS = "cubic-bezier(0.65, 0, 0.35, 1)";
  var TAU = Math.PI * 2;

  /* The four pieces, in the order they are written in index.html, and the
     corner each one belongs to. */
  var DIRS = { tl: [-1, -1], tr: [1, -1], bl: [-1, 1], br: [1, 1] };

  var t0 = performance.now();
  var real = 0;          // what loading has actually reached, 0..1
  var shown = 0;         // what the ring shows, eases toward real
  var phase = "load";    // load, then swap, then exit
  var finished = false;
  var raf = 0;
  var swapTimer = 0;

  function set(v) { if (v > real) real = v > 1 ? 1 : v; }

  /* --- the real stages ------------------------------------------------
     Milestones, not a timer pretending to be one. The phone is not shown
     the scene at all (styles.css), so there it has nothing to wait for
     beyond its own hero frame and the window load event. */
  set(0.16);
  var wantsScene = scene && getComputedStyle(scene).display !== "none";
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () { set(wantsScene ? 0.34 : 0.7); });
  }
  addEventListener("load", function () { set(wantsScene ? 0.5 : 1); });
  if (!wantsScene) {
    setTimeout(function () { set(1); }, 900);
  } else {
    var canvasSeen = 0;
    (function poll() {
      if (phase !== "load") return;
      if (window.UnicornStudio) set(0.55);
      var c = scene.querySelector("canvas");
      if (c) {
        if (!canvasSeen) canvasSeen = Date.now();
        /* The scene fades itself up over about a second after the canvas
           lands; riding that out means the black opens onto artwork. */
        var since = Date.now() - canvasSeen;
        set(0.8 + Math.min(since / 1100, 1) * 0.2);
        if (since > 1100) { set(1); return; }
      }
      requestAnimationFrame(poll);
    })();
  }

  /* --- 2. the ring: its state (the name's measure() below needs it) ----
     A phone shows the first 16 stills, a wider screen all 24. A still is
     only shown once the sprite it is cut from has arrived; if the sprite
     never comes, the loader runs without a ring rather than waiting. */
  var small = innerWidth < 700;
  var N = Math.min(thumbs.length, small ? 16 : 24);
  var items = thumbs.slice(0, N).map(function (t) { return { el: t, o: 0 }; });
  var count = 0;         // stills on the ring now
  var lastPop = 0;
  var spriteReady = false;
  var rot = -1.15;       // where the first still sits, a little right of the top
  var R0 = 96, R1 = 320; // the ring's radius with one still, and with all
  var r = 0;
  var last = t0;

  function measure() {
    var vmin = Math.min(innerWidth, innerHeight);
    var tw = thumbs[0] ? thumbs[0].offsetWidth : 24;
    var half = word.getBoundingClientRect().width / 2;
    R1 = Math.min(vmin * (innerWidth < 700 ? 0.4 : 0.34), 400);
    /* never closer to the name than its own end plus a little air */
    R0 = Math.max(R1 * 0.3, half + tw / 2 + 14);
    if (R1 < R0 + 24) R1 = R0 + 24;
    if (!count) r = R0;
  }
  measure();
  addEventListener("resize", measure);

  /* --- 1. the name ----------------------------------------------------
     Held until its typeface is in, so it never swaps face on screen. The
     font is preloaded in the head; the cap is for the day it is not. */
  var wordUp = false;
  function showWord() {
    if (wordUp) return;
    wordUp = true;
    measure();
    if (!motion) { word.style.opacity = "1"; return; }
    word.animate([{ opacity: 0 }, { opacity: 1 }],
      { duration: WORD_IN, easing: EASE_OUT, fill: "forwards" });
  }
  if (motion && document.fonts && document.fonts.load) {
    document.fonts.load('500 16px "Space Grotesk"').then(showWord, showWord);
    setTimeout(showWord, 450);
  } else {
    showWord();
  }

  /* --- 2. the ring ---------------------------------------------------- */
  if (motion && items.length) {
    var probe = items[0].el.firstElementChild;
    var m = probe && /url\((["']?)(.*?)\1\)/.exec(getComputedStyle(probe).backgroundImage);
    if (m) {
      var img = new Image();
      img.onload = function () { spriteReady = true; };
      img.src = m[2];
      if (img.complete && img.naturalWidth) spriteReady = true;
    }
  }

  function pop(now) {
    var it = items[count];
    count += 1;
    lastPop = now;
    /* it arrives in the gap the others are opening for it */
    it.o = (count - 1) * TAU / count;
    it.el.classList.add("is-in");
  }

  function place(dt) {
    var k = 1 - Math.exp(-dt / 230);
    var goalR = R0 + (R1 - R0) * (count > 1 ? (count - 1) / (N - 1) : 0);
    r += (goalR - r) * k;
    rot += dt * TURN;
    for (var i = 0; i < count; i++) {
      var it = items[i];
      it.o += (i * TAU / count - it.o) * k;
      var a = rot + it.o;
      it.el.style.transform = "translate3d(" + (Math.cos(a) * r).toFixed(2) + "px," +
                              (Math.sin(a) * r).toFixed(2) + "px,0)";
    }
  }

  function frame(now) {
    raf = 0;
    if (finished) return;
    var dt = Math.max(0, Math.min(now - last, 64));
    last = now;
    var t = now - t0;

    if (phase === "load") {
      var cap = Math.max(0, Math.min(1, (t - RING_AT) / MIN_FILL));
      if (t > CAP) set(1);
      var goal = Math.min(real, cap);
      shown += (goal - shown) * 0.14;
      if (goal - shown < 0.002) shown = goal;

      if (!motion) {
        if (shown >= 1 && real >= 1) return leaveStill();
      } else {
        var want = spriteReady ? Math.min(N, Math.ceil(shown * N - 0.0001)) : 0;
        if (count < want && now - lastPop >= POP_GAP) pop(now);
        var ringFull = !spriteReady || (count >= N && now - lastPop >= SETTLE);
        if (shown >= 1 && real >= 1 && ringFull) swap();
      }
    }

    if (motion) place(dt);
    raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);

  /* --- 3. the name gives way to the mark ------------------------------ */
  function swap() {
    if (phase !== "load") return;
    phase = "swap";
    word.animate([
      { opacity: 1, transform: "scale(1)" },
      { opacity: 0, transform: "scale(0.94)" }
    ], { duration: WORD_OUT, easing: "cubic-bezier(0.5, 0, 0.75, 0)", fill: "forwards" });

    var at = WORD_OUT * 0.7;
    pieces.forEach(function (p, i) {
      var d = DIRS[p.getAttribute("data-p")] || [0, 0];
      p.animate([
        { transform: "translate(" + (d[0] * GAP) + "px," + (d[1] * GAP) + "px)", opacity: 0 },
        { transform: "translate(0px,0px)", opacity: 1 }
      ], { duration: MARK_IN, delay: at + i * STAGGER, easing: EASE_OUT, fill: "both" });
    });
    mark.animate([{ transform: "scale(0.86)" }, { transform: "scale(1)" }],
      { duration: MARK_IN + 3 * STAGGER, delay: at, easing: EASE_OUT, fill: "backwards" });

    swapTimer = setTimeout(exit, at + MARK_IN + 3 * STAGGER + HOLD);
  }

  /* --- 4. the opening and the flight to the corner ------------------- */
  function replayHero() {
    /* The headline entrance is CSS gated on body.is-ready, and by now it
       has already played behind the black. Taking the class off and
       putting it back on the next frame replays it, so the type arrives
       with the artwork. */
    var b = document.body;
    b.classList.remove("is-ready");
    requestAnimationFrame(function () {
      requestAnimationFrame(function () { b.classList.add("is-ready"); });
    });
  }

  function leaveStill() {
    phase = "exit";
    el.style.transition = "opacity 0.4s";
    el.style.opacity = "0";
    replayHero();
    setTimeout(gone, 450);
  }

  function exit() {
    if (phase === "exit") return;
    phase = "exit";
    clearTimeout(swapTimer);
    if (!motion) return leaveStill();

    /* Whatever was still under way lands first: the name is gone and
       every piece of the mark is where it belongs. */
    word.getAnimations().forEach(function (a) { a.cancel(); });
    word.style.opacity = "0";
    mark.getAnimations().forEach(function (a) { a.finish(); });
    pieces.forEach(function (p) {
      p.getAnimations().forEach(function (a) { a.finish(); });
      p.style.opacity = "1";
    });

    /* Read where the masthead's mark sits now, at this scroll. */
    var target = document.querySelector(".masthead .brand__mark");
    var from = mark.getBoundingClientRect();
    var flight = null;
    if (target) {
      var to = target.getBoundingClientRect();
      var onScreen = to.bottom > 0 && to.top < innerHeight && to.width > 0;
      if (onScreen) {
        var dx = (to.left + to.width / 2) - (from.left + from.width / 2);
        var dy = (to.top + to.height / 2) - (from.top + from.height / 2);
        var s = to.width / from.width;
        flight = mark.animate([
          { transform: "translate(0px,0px) scale(1)" },
          { transform: "translate(" + dx + "px," + dy + "px) scale(" + s + ")" }
        ], { duration: EXIT, delay: 120, easing: EASE_IO, fill: "forwards" });
      }
    }
    if (!flight) {
      flight = mark.animate([{ opacity: 1 }, { opacity: 0 }],
        { duration: 500, fill: "forwards" });
    }

    /* The black opens from the middle, under the mark. */
    var far = (Math.hypot(innerWidth, innerHeight) / 2 + 60) / 0.82;
    veil.animate([
      { "--ld-iris": "0px" }, { "--ld-iris": far + "px" }
    ], { duration: EXIT - 80, delay: 60, easing: EASE_IRIS, fill: "forwards" });
    /* An engine that cannot animate a registered property still opens. */
    if (!window.CSS || !CSS.registerProperty && !(CSS.supports && CSS.supports("(--a: 0px)"))) {
      veil.animate([{ opacity: 1 }, { opacity: 0 }],
        { duration: EXIT - 200, delay: 60, fill: "forwards" });
    }

    /* The ring grows on the same clock as the opening and ends at the same
       radius, so it stays on the black just ahead of the edge and is
       pushed out of the screen by it. It keeps turning (place) meanwhile. */
    if (count) {
      ring.animate([
        { transform: "scale(1)", opacity: 1 },
        { opacity: 1, offset: 0.55 },
        { transform: "scale(" + (far / Math.max(r, 60)).toFixed(3) + ")", opacity: 0 }
      ], { duration: EXIT - 80, delay: 60, easing: EASE_IRIS, fill: "forwards" });
    }

    setTimeout(replayHero, 120);
    el.style.pointerEvents = "none";

    flight.addEventListener("finish", gone);
    setTimeout(gone, EXIT + 600);
  }

  function gone() {
    if (finished) return;
    finished = true;
    if (raf) cancelAnimationFrame(raf);
    removeEventListener("resize", measure);
    root.classList.remove("ld-hold");
    root.classList.add("ld-landed");
    el.classList.add("is-gone");
  }

  /* A skip: any deliberate input while the loader is up. */
  function skip() { if (phase !== "exit") { set(1); shown = 1; exit(); } }
  ["pointerdown", "keydown", "wheel", "touchstart"].forEach(function (ev) {
    addEventListener(ev, skip, { passive: true, once: true });
  });

  /* The belt: nothing above is allowed to hold the page. */
  setTimeout(function () { if (phase === "load") skip(); }, CAP + 1500);
  setTimeout(gone, CAP + 5000);
})();
