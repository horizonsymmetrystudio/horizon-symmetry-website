/* ===================================================================
   Horizon Symmetry: Event Horizon (v2, 23 Dec 2026)

   1. The sign-up forms. They check the address and say what happened.
      NOT connected: no address is stored or sent anywhere, and the page
      says so. Connect it in send() once the provider is chosen.
   2. The date and kind filters over the archive.
   3. The clip plays only while it is on screen.
   4. The scroll, with GSAP. Every scroll scene follows the wheel or the
      finger; nothing plays with the page locked, nothing follows the
      pointer. Someone who asked for less motion gets the still page.
   =================================================================== */

(function () {
  "use strict";

  var root = document.documentElement;
  var still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var lib = window.gsap && window.ScrollTrigger;
  var move = !still && lib;
  var all = function (sel, el) { return Array.prototype.slice.call((el || document).querySelectorAll(sel)); };
  var one = function (sel) { return document.querySelector(sel); };

  /* --- 1. signing up --------------------------------------------------- */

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

  all(".n-form").forEach(function (form) {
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

  /* --- 2. the filters --------------------------------------------------- */

  var archive = one(".n-archive");
  if (archive) {
    var pick = { kind: "", month: "" };
    var months = all(".n-month", archive);
    var rows = all(".n-row", archive);
    var none = archive.querySelector(".n-none");
    var buttons = all(".n-filter button", archive);

    var apply = function () {
      var count = 0;
      months.forEach(function (m) {
        var shown = 0;
        all(".n-row", m).forEach(function (r) {
          var on = (!pick.kind || r.dataset.kind === pick.kind) && (!pick.month || m.dataset.month === pick.month);
          r.hidden = !on;
          r.classList.toggle("is-first", on && !shown);
          if (on) shown++;
        });
        m.hidden = !shown;
        count += shown;
      });
      buttons.forEach(function (b) {
        var key = "kind" in b.dataset ? "kind" : "month";
        b.setAttribute("aria-pressed", String(b.dataset[key] === pick[key]));
      });
      none.hidden = count > 0;
      if (!count) {
        var m = buttons.filter(function (b) { return b.dataset.month === pick.month; })[0];
        none.firstElementChild.textContent = "No " + (pick.kind === "issue" ? "issues" : "studio news") + " from " + m.textContent + ".";
      }
    };

    var choose = function (key, value) {
      if (pick[key] === value) return;
      pick[key] = value;
      if (!move || !window.Flip) { apply(); return; }
      gsap.killTweensOf(rows);
      gsap.set(rows, { clearProps: "opacity,transform" });
      rows.forEach(shown);
      var before = Flip.getState(rows.concat(all(".n-month__name", archive)));
      apply();
      Flip.from(before, {
        duration: 0.55, ease: "power3.inOut", simple: true,
        onEnter: function (els) { return gsap.fromTo(els, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.5, delay: 0.15, stagger: 0.05, ease: "power2.out", clearProps: "opacity,transform" }); }
      });
      ScrollTrigger.refresh();
    };

    // a row the filter has touched is simply there: no waiting for the scroll
    var shown = function (r) {
      r.style.setProperty("--drawn", 1);
      if (move) gsap.set(r.querySelectorAll(".n-day b, .n-row__pic, .n-row__pic img"), { clearProps: "all" });
      r.classList.add("is-in");
    };

    buttons.forEach(function (b) {
      b.addEventListener("click", function () {
        if ("kind" in b.dataset) choose("kind", b.dataset.kind); else choose("month", b.dataset.month);
      });
    });
    none.querySelector("button").addEventListener("click", function () {
      pick.kind = ""; pick.month = "x"; choose("month", "");
    });
    apply();
  }

  /* --- 3. the clip ------------------------------------------------------ */

  if (!still && "IntersectionObserver" in window) {
    var vio = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          var p = e.target.play();
          if (p && p.catch) p.catch(function () {});   // the poster stays
        } else e.target.pause();
      });
    }, { threshold: 0.2 });
    all("video[data-clip]").forEach(function (v) { vio.observe(v); });
  }

  /* --- 4. the scroll ----------------------------------------------------- */

  if (!move) { root.classList.remove("n-wait"); return; }
  gsap.registerPlugin(ScrollTrigger);
  if (window.Flip) gsap.registerPlugin(Flip);
  if (window.SplitText) gsap.registerPlugin(SplitText);
  ScrollTrigger.config({ ignoreMobileResize: true });
  root.classList.add("n-anim");

  // lines and words are cut once the fonts are in, or they are cut wrong
  var ready = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
  ready.then(function () {
    if (one(".n-cross")) { opening(); frontPage(); byDate(); goodbye(); }
    if (one(".n-issue")) issue();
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

    // where the disc has to end up to cover the stage from corner to corner
    var end = function () {
      var W = stage.offsetWidth, H = stage.offsetHeight, w = disc.offsetWidth, r = w / 2.9;
      var apex = disc.offsetTop + r * 0.62;
      var R = Math.max(r * 1.55, H * 1.25);
      return { scale: R / r, y: -(R - Math.sqrt(R * R - W * W / 4)) - 40 - apex };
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

    // leaving: letters nearest the middle feel it first and are pulled longest
    gsap.timeline({
      defaults: { ease: "none" },
      scrollTrigger: { trigger: cross, start: function () { return "top top+=" + Math.min(0, window.innerHeight - stage.offsetHeight); },
                       end: function () { return "+=" + window.innerHeight * (phone ? 0.6 : 0.85); }, scrub: true, invalidateOnRefresh: true }
    })
      .to(disc, { y: function () { return end().y; }, scale: function () { return end().scale; }, duration: 1, ease: "power1.in" }, 0)
      .to(letters, { scaleY: 2.7, duration: 0.55, ease: "power1.in", stagger: { each: 0.03, from: "center" } }, 0)
      .to(folio, { opacity: 0, duration: 0.3 }, 0.45)
      .to(welcome.children, { y: function () { return -window.innerHeight * (phone ? 0.03 : 0.32); }, duration: 0.7, stagger: 0.05 }, 0)
      .to(welcome, { opacity: 0, duration: 0.3 }, phone ? 0.18 : 0.32)
      .set(welcome, { visibility: "hidden" }, 0.63);
  }

  function lines(el, vars) {
    if (!window.SplitText) return;
    SplitText.create(el, {
      type: "lines", mask: "lines", autoSplit: true,
      onSplit: function (s) {
        return gsap.from(s.lines, Object.assign({ yPercent: 105, duration: 1, stagger: 0.1, ease: "power4.out",
          scrollTrigger: { trigger: el, start: "top 88%", once: true } }, vars || {}));
      }
    });
  }

  function openPicture(box, from, end) {
    var pic = box.querySelector("img, video");
    gsap.timeline({ defaults: { ease: "none" }, scrollTrigger: { trigger: box, start: "top bottom", end: end || "top 22%", scrub: true } })
      .fromTo(box, { clipPath: from }, { clipPath: "inset(0% 0% 0% 0%)" }, 0)
      .fromTo(pic, { scale: 1.35 }, { scale: 1 }, 0);
  }

  function frontPage() {
    var mm = gsap.matchMedia();

    // the lead picture opens like a shutter as it comes up
    openPicture(one(".n-lead__pic"), window.matchMedia("(max-width: 700px), (pointer: coarse) and (max-height: 520px)").matches ? "inset(14% 16% 14% 16%)" : "inset(30% 34% 30% 34%)");
    lines(one(".n-lead__head"));

    // the news column: its rule is drawn, the items land one by one
    gsap.fromTo(".n-news", { "--drawn": 0 }, { "--drawn": 1, ease: "none", scrollTrigger: { trigger: ".n-news", start: "top 80%", end: "bottom 75%", scrub: true } });
    all(".n-news li").forEach(function (li) {
      gsap.from(li.firstElementChild, { x: 46, opacity: 0, duration: 0.8, ease: "power3.out", scrollTrigger: { trigger: li, start: "top 86%", once: true } });
    });

    // four columns come off the press at four speeds and level out
    mm.add("(min-width: 1001px)", function () {
      gsap.timeline({ defaults: { ease: "none" }, scrollTrigger: { trigger: ".n-read ul", start: "top 95%", end: "top 45%", scrub: true } })
        .fromTo(".n-read li", { "--drawn": 0 }, { "--drawn": 1, stagger: 0.12 }, 0)
        .from(".n-read li a", { y: function (i) { return 90 + i * 70; }, opacity: 0.15, stagger: 0.04 }, 0);
    });
    mm.add("(max-width: 1000px)", function () {
      all(".n-read li a").forEach(function (a) {
        gsap.from(a, { y: 40, opacity: 0, duration: 0.8, ease: "power3.out", scrollTrigger: { trigger: a, start: "top 90%", once: true } });
      });
    });
  }

  // each day turns up like a calendar leaf, its picture opens beside it
  function byDate() {
    all(".n-row").forEach(function (r) {
      gsap.set(r, { "--drawn": 0 });
      gsap.set(r.querySelector(".n-day b"), { yPercent: 60, opacity: 0 });
      gsap.set(r.querySelector(".n-row__pic"), { clipPath: "inset(0% 0% 100% 0%)" });
      gsap.set(r.querySelector(".n-row__pic img"), { scale: 1.3 });
      ScrollTrigger.create({ trigger: r, start: "top 88%", once: true, onEnter: function () {
        if (r.classList.contains("is-in")) return;
        gsap.timeline()
          .to(r, { "--drawn": 1, duration: 0.9, ease: "power3.inOut" }, 0)
          .to(r.querySelector(".n-day b"), { yPercent: 0, opacity: 1, duration: 0.7, ease: "power3.out" }, 0.1)
          .to(r.querySelector(".n-row__pic"), { clipPath: "inset(0% 0% 0% 0%)", duration: 0.9, ease: "power4.inOut" }, 0.05)
          .to(r.querySelector(".n-row__pic img"), { scale: 1, duration: 1.2, ease: "power3.out" }, 0.05)
          .set([r.querySelector(".n-row__pic"), r.querySelector(".n-row__pic img")], { clearProps: "all" });
      } });
    });
  }

  function goodbye() {
    gsap.fromTo(".n-bye__sky img", { yPercent: 95 }, { yPercent: 0, ease: "none", scrollTrigger: { trigger: ".n-bye", start: "top 85%", end: "bottom 92%", scrub: true } });
    lines(one("#n-bye"));
  }

  /* an issue: the cover opens, the rail beside the text keeps your place */
  function issue() {
    root.classList.remove("n-wait");
    var cover = one(".n-issue__cover"), pic = cover.firstElementChild;
    if (window.SplitText) {
      SplitText.create(".n-issue .n-title", { type: "lines", mask: "lines", autoSplit: true,
        onSplit: function (s) { return gsap.from(s.lines, { yPercent: 105, duration: 1, stagger: 0.1, ease: "power4.out" }); } });
    }
    gsap.from(".n-issue__line", { opacity: 0, duration: 0.8, delay: 0.45 });
    // it opens by itself once: half of it is on screen from the start
    gsap.fromTo(cover, { clipPath: "inset(0% 0% 100% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 1.3, delay: 0.25, ease: "power4.inOut" });
    gsap.fromTo(pic, { scale: 1.25 }, { scale: 1, duration: 1.6, delay: 0.25, ease: "power3.out" });

    var text = one(".n-body"), nav = one(".n-rail nav"), parts = all(".n-rail li");
    gsap.fromTo(nav, { "--read": 0 }, { "--read": 1, ease: "none", scrollTrigger: { trigger: text, start: "top 45%", end: "bottom 60%", scrub: true } });
    all(".n-body > h2").forEach(function (h, i) {
      ScrollTrigger.create({ trigger: h, start: "top 45%",
        onEnter: function () { mark(i); }, onLeaveBack: function () { mark(i - 1); } });
    });
    function mark(n) { parts.forEach(function (p, i) { p.classList.toggle("is-on", i === n); }); }

    all(".n-fig").forEach(function (f) { openPicture(f, "inset(22% 18% 22% 18%)", "top 35%"); });
    all(".n-next").forEach(function (n) {
      gsap.from(n, { x: 46, opacity: 0, duration: 0.8, ease: "power3.out", scrollTrigger: { trigger: n, start: "top 90%", once: true } });
    });
  }
})();
