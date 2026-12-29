/* Testimonials (29 Dec 2026).

   The quotes are written in index.html, one <figure class="word"> each,
   with the client's rating out of 5 in data-rating. This script:

   - drops every quote marked data-sample unless the page is served from
     this Mac (127.0.0.1 or localhost), so a placeholder can never reach
     the live site, even if it is pushed by mistake;
   - keeps the section and the hero line hidden when no real quote is
     left, so the site never shows an empty section or a made-up score;
   - works out the average and writes it into the section's score line
     and the hero corner, so the number on the page is always the one the
     quotes add up to. The count is never shown;
   - runs the row right to left: copies the cards once so the loop has
     two equal halves, places the track so a card sits in the middle of
     the screen, and moves it one transform a frame at a fixed speed. A
     hovered card (or a finger on a phone) eases the speed to nothing in
     about a tenth of a second, so the card stays where it was caught;
     letting go eases it back up. Not a CSS animation: Safari pauses one
     by snapping it back a few pixels (29 Dec 2026). Off screen nothing
     runs. With too few quotes to fill the row, or with Reduce motion on,
     the row stands still. */
(function () {
  "use strict";

  var section = document.querySelector("[data-words]");
  var heroScore = document.querySelector("[data-hero-score]");
  if (!section) return;

  var local = /^(127\.0\.0\.1|localhost)$/.test(location.hostname);
  var words = Array.prototype.slice.call(section.querySelectorAll(".word"));

  words = words.filter(function (w) {
    if (w.hasAttribute("data-sample") && !local) { w.remove(); return false; }
    return true;
  });
  if (!words.length) return;

  /* ---- stars: five faint shapes with a lit copy clipped to the score --
     each <i> is the star shape cut out of a gradient (css/words.css) */
  function stars(el, rating) {
    var five = "<i></i><i></i><i></i><i></i><i></i>";
    el.classList.add("stars");     // the filled row is placed against this
    el.innerHTML = '<span class="stars__row" aria-hidden="true">' + five + '</span>' +
      '<span class="stars__row stars__row--on" aria-hidden="true" style="width:' +
      Math.max(0, Math.min(100, rating / 5 * 100)) + '%">' + five + '</span>';
    el.setAttribute("role", "img");
    el.setAttribute("aria-label", "Rated " + fmt(rating) + " out of 5");
  }
  function fmt(n) { return (Math.round(n * 10) / 10).toFixed(1); }

  var total = 0, rated = 0;
  words.forEach(function (w) {
    var r = parseFloat(w.getAttribute("data-rating"));
    var s = w.querySelector(".word__stars");
    if (!isNaN(r)) { total += r; rated++; if (s) stars(s, r); }
    else if (s) s.remove();
  });

  /* ---- the score: section line and hero line ------------------------- */
  if (rated) {
    var avg = total / rated;
    /* the score alone, never how many gave it (Filipp, 29 Dec 2026) */
    var text = fmt(avg);
    var score = section.querySelector("[data-score]");
    if (score) {
      stars(score.querySelector(".stars"), avg);
      score.querySelector("[data-score-text]").textContent = text;
      score.hidden = false;
    }
    if (heroScore) {
      stars(heroScore.querySelector(".stars"), avg);
      heroScore.querySelector("[data-score-text]").textContent = text;
      heroScore.setAttribute("aria-label", "Rated " + fmt(avg) + " out of 5 by our clients");
      heroScore.hidden = false;
    }
  }

  /* ---- the row: a loop of the cards, right to left ------------------ */
  var SPEED = 42;                     // px a second: slow enough to read
  var rail = section.querySelector("[data-rail]");
  var track = rail && rail.querySelector(".words__track");
  var still = window.matchMedia("(prefers-reduced-motion: reduce)");
  var fine = window.matchMedia("(hover: hover) and (pointer: fine)");
  var builtFor = -1;
  var half = 0;          // width of one half of the loop, 0 = not running
  var x = 0, v = SPEED;  // where the track is, and how fast it is going
  var touching = false, onScreen = true, raf = 0, last = 0;

  function copy(w) {
    var c = w.cloneNode(true);
    c.removeAttribute("id");
    c.setAttribute("aria-hidden", "true");
    c.setAttribute("data-copy", "");
    c.inert = true;
    return c;
  }

  function build() {
    if (!track) return;
    var railW = rail.clientWidth;
    if (railW === builtFor) return;   // a phone's bar sliding away is not a resize
    builtFor = railW;

    Array.prototype.forEach.call(track.querySelectorAll("[data-copy]"),
      function (c) { c.remove(); });
    rail.classList.remove("is-moving", "is-still");
    track.style.removeProperty("--word-start");
    track.style.removeProperty("transform");
    half = 0; x = 0; v = SPEED;
    if (still.matches) return;

    var cs = getComputedStyle(words[0]);
    var cardW = words[0].getBoundingClientRect().width;
    var unit = cardW + parseFloat(cs.marginRight);
    var setW = unit * words.length;

    if (setW <= railW) { rail.classList.add("is-still"); return; }

    // one half has to cover the screen and one card more, so no gap ever
    // opens at the right while the track slides by a whole half
    var reps = Math.max(1, Math.ceil((railW + unit) / setW));
    for (var r = 1; r < reps; r++) words.forEach(function (w) { track.appendChild(copy(w)); });
    half = setW * reps;
    Array.prototype.slice.call(track.children).forEach(function (w) { track.appendChild(copy(w)); });

    // start with a card centred on the screen, a part of one either side
    var centre = (railW - cardW) / 2;
    var start = (centre % unit + unit) % unit - unit;
    track.style.setProperty("--word-start", start.toFixed(1) + "px");
    rail.classList.add("is-moving");
    run();
  }

  /* One transform a frame. The speed chases its target: fast toward a
     stop (a card caught under the pointer drifts about 3 px), gentler
     back up to speed. */
  function frame(t) {
    raf = 0;
    if (!half || !onScreen) { last = 0; return; }
    var dt = last ? Math.min(0.05, (t - last) / 1000) : 0;
    last = t;
    var held = touching || (fine.matches && track.querySelector(".word:hover"));
    var target = held ? 0 : SPEED;
    var rate = held ? 14 : 3.5;
    v += (target - v) * Math.min(1, dt * rate);
    if (v < 0.05 && held) v = 0;
    x -= v * dt;
    if (x <= -half) x += half;
    track.style.transform = "translate3d(" + x.toFixed(2) + "px, 0, 0)";
    raf = requestAnimationFrame(frame);
  }
  function run() {
    if (!raf && half && onScreen) { last = 0; raf = requestAnimationFrame(frame); }
  }

  if (track) {
    // a finger on the row holds it, the way the pointer does on a desktop
    var hold = function () { touching = true; };
    var free = function () { touching = false; };
    rail.addEventListener("touchstart", hold, { passive: true });
    rail.addEventListener("touchend", free, { passive: true });
    rail.addEventListener("touchcancel", free, { passive: true });

    // nothing runs while the section is off screen
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (es) {
        onScreen = es[0].isIntersecting;
        run();
      }, { rootMargin: "200px 0px" }).observe(rail);
    }

    var t;
    window.addEventListener("resize", function () {
      clearTimeout(t);
      t = setTimeout(build, 200);
    });
    var onMotion = function () { builtFor = -1; build(); };
    if (still.addEventListener) still.addEventListener("change", onMotion);
  }

  section.hidden = false;
  build();                            // measured once the section is shown
})();
