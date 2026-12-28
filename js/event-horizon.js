/* Event Horizon, the overview (event-horizon.html, built by _source/Event Horizon/build.py).

   1. The opening, from the newsletter's front page (24 Dec 2026, 18:36, Filipp: "leave this as the beginning").
      The same code as js/newsletter.js: the light comes up and the name out of it on arrival, and scrolling
      raises the dark side until it has swallowed the name. It follows the wheel or the finger; nothing plays
      with the page locked. Someone who asked for less motion gets the still page.
   2. The sign-up form. It checks the address and says what happened. NOT connected: no address is stored or
      sent anywhere, and the page says so. Connect it in send() once the provider is chosen.
   3. The filter over All issues (Filipp: "you can filter by something... very basic"): a topic (the
      categories of an issue's stories) and newest or oldest first. build.py writes data-date and data-topics
      on every tile. */

(function () {
  "use strict";

  var root = document.documentElement;
  var one = function (sel) { return document.querySelector(sel); };

  /* --- 2. signing up --------------------------------------------------- */

  /* Sign-ups go to apply.horizonsymmetry.com/api/subscribe (the onboarding
     funnel's server), which saves each address as one row in the Notion table
     "Event Horizon Subscribers", next to L E A D S. It sends no email. An
     address already on the list is not added twice, and the answer is the
     same either way, so the page cannot be used to check who subscribes. */
  var SUBSCRIBE = "https://apply.horizonsymmetry.com/api/subscribe";
  var TOLD = {
    added: "You\u2019re in. Event Horizon arrives every Sunday.",
    failed: "That didn\u2019t go through. Try again in a minute.",
    wrong: "That address doesn\u2019t look right. Check it and try again."
  };

  function send(email) {
    return fetch(SUBSCRIBE, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: email, page: location.pathname })
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (b) {
        if (r.ok && b.ok) return TOLD.added;
        return r.status === 400 ? TOLD.wrong : TOLD.failed;
      });
    }, function () { return TOLD.failed; });
  }

  Array.prototype.slice.call(document.querySelectorAll(".n-form")).forEach(function (form) {
    var input = form.querySelector("input");
    var button = form.querySelector("button");
    var say = form.querySelector(".n-form__say");
    var usual = say.innerHTML;
    var busy = false;

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (busy) return;
      input.value = input.value.trim();
      var ok = input.value && input.checkValidity();
      input.setAttribute("aria-invalid", ok ? "false" : "true");
      say.classList.add("is-told");
      if (!ok) { say.textContent = TOLD.wrong; input.focus(); return; }
      busy = true;
      button.disabled = true;
      say.textContent = "Saving\u2026";
      send(input.value).then(function (text) {
        say.textContent = text;
        if (text === TOLD.added) input.value = "";
        busy = false;
        button.disabled = false;
      });
    });
    input.addEventListener("input", function () {
      if (!say.classList.contains("is-told")) return;
      say.classList.remove("is-told");
      say.innerHTML = usual;
      input.removeAttribute("aria-invalid");
    });
  });

  /* --- 1. the opening --------------------------------------------------- */

  var still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var move = !still && window.gsap && window.ScrollTrigger && one(".n-cross");
  if (!move) { root.classList.remove("n-wait"); return; }
  gsap.registerPlugin(ScrollTrigger);
  if (window.SplitText) gsap.registerPlugin(SplitText);
  ScrollTrigger.config({ ignoreMobileResize: true });
  root.classList.add("n-anim");

  // the letters are cut once the fonts are in, or they are cut wrong
  var ready = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
  ready.then(function () {
    opening();
    ScrollTrigger.refresh();
  }).catch(function (e) { root.classList.remove("n-wait"); throw e; });

  /* the name, and the dark that rises over it */
  function opening() {
    var cross = one(".n-cross"), stage = one(".n-stage"), disc = one(".n-disc");
    var welcome = one(".n-welcome"), folio = one(".n-stage .n-folio");
    var name = one(".n-plate h1");
    var phone = window.matchMedia("(max-width: 700px), (pointer: coarse) and (max-height: 520px)").matches;   // less scroll, and the intro stays under the name
    var letters = window.SplitText ? new SplitText(name, { type: "words,chars", aria: "auto" }).chars : [name];
    gsap.set(letters, { transformOrigin: "50% 0%" });

    // a stage taller than the window (a small phone) scrolls to its end first
    var fit = function () { stage.style.setProperty("--over", Math.min(0, window.innerHeight - stage.offsetHeight) + "px"); };
    fit();
    ScrollTrigger.addEventListener("refreshInit", fit);

    // where the disc has to end up to cover the stage from corner to corner. The picture's measures, in horizon
    // radii, are on .n-disc in the CSS (--kw, --kt, --kin, printed by _source/Event Horizon/build-opening.py);
    // the solid black starts under the lit band, so it is that edge that has to clear the top corners.
    var end = function () {
      var css = getComputedStyle(disc), kw = parseFloat(css.getPropertyValue("--kw")),
          kt = parseFloat(css.getPropertyValue("--kt")), kin = parseFloat(css.getPropertyValue("--kin"));
      var W = stage.offsetWidth, H = stage.offsetHeight, r = disc.offsetWidth / kw;
      var apex = disc.offsetTop + r * kt;
      var R = Math.max(r * 1.55, H * 1.25);
      return { scale: R / r, y: -40 - R + Math.sqrt(R * kin * R * kin - W * W / 4) - apex };
    };

    // arriving: the light comes up over the edge, the letters come out of it
    root.classList.remove("n-wait");
    if (window.scrollY < 40) {
      gsap.timeline()
        .fromTo(disc.firstElementChild, { yPercent: 9, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 1.4, ease: "power3.out" })
        .fromTo(name, { opacity: 0 }, { opacity: 1, duration: 0.7, ease: "none" }, 0.15)
        .fromTo(name, { y: function () { return name.offsetHeight * 0.55; } }, { y: 0, duration: 1.3, ease: "power3.out" }, 0.15)
        .fromTo([folio, welcome], { opacity: 0 }, { opacity: 1, duration: 0.7, ease: "none" }, 0.7);
    }

    // leaving: letters nearest the middle feel it first and are pulled longest.
    // On a wider screen the planet rests lower (--drop, 26 Dec 2026), so its rise starts quicker than a plain
    // ease-in: the letters still start going a little sooner than before the drop (measured at 1920 x 990:
    // about 145 px of scroll, against 170 before). Phones keep their measured motion.
    var rise = phone ? "power1.in" : function (t) { return 0.6 * t + 0.4 * t * t; };
    gsap.timeline({
      defaults: { ease: "none" },
      scrollTrigger: { trigger: cross, start: function () { return "top top+=" + Math.min(0, window.innerHeight - stage.offsetHeight); },
                       end: function () { return "+=" + window.innerHeight * (phone ? 0.6 : 0.85); }, scrub: true, invalidateOnRefresh: true }
    })
      .to(disc, { y: function () { return end().y; }, scale: function () { return end().scale; }, duration: 1, ease: rise }, 0)
      .to(letters, { scaleY: 2.7, duration: 0.55, ease: "power1.in", stagger: { each: 0.03, from: "center" } }, 0)
      .to(folio, { opacity: 0, duration: 0.3 }, 0.45)
      .to(welcome.children, { y: function () { return -window.innerHeight * (phone ? 0.03 : 0.32); }, duration: 0.7, stagger: 0.05 }, 0)
      .to(welcome, { opacity: 0, duration: 0.3 }, phone ? 0.18 : 0.32)
      .set(welcome, { visibility: "hidden" }, 0.63);
  }
})();

/* --- 3. the filter ------------------------------------------------------ */
(function () {
  var grid = document.querySelector('.eh-grid');
  if (!grid) return;
  var tiles = Array.prototype.slice.call(grid.querySelectorAll('.eh-tile'));
  var chips = Array.prototype.slice.call(document.querySelectorAll('.eh-filter__b'));
  var sort = document.querySelector('.eh-sort');
  var empty = document.querySelector('.eh-empty');
  var topic = '';
  var order = 'new';

  function show() {
    var shown = 0;
    tiles.sort(function (a, b) {
      return order === 'new' ? b.dataset.date.localeCompare(a.dataset.date) : a.dataset.date.localeCompare(b.dataset.date);
    });
    tiles.forEach(function (t) {
      var on = !topic || t.dataset.topics.split('|').indexOf(topic) !== -1;
      t.hidden = !on;
      if (on) shown++;
      grid.appendChild(t);
    });
    if (empty) empty.hidden = shown > 0;
  }

  chips.forEach(function (c) {
    c.addEventListener('click', function () {
      topic = c.dataset.topic;
      chips.forEach(function (o) { o.setAttribute('aria-pressed', o === c ? 'true' : 'false'); });
      show();
    });
  });

  if (sort) sort.addEventListener('click', function () {
    order = order === 'new' ? 'old' : 'new';
    sort.dataset.order = order;
    sort.textContent = order === 'new' ? 'Newest first' : 'Oldest first';
    sort.setAttribute('aria-label', order === 'new' ? 'Order: newest first. Show oldest first' : 'Order: oldest first. Show newest first');
    show();
  });
})();
