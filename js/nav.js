/* ===================================================================
   Horizon Symmetry: the header, on every page (21 Dec 2026)

   Two jobs:
     1. It stays with you without sitting in the way: scrolling down
        sends it up out of view, any scroll up brings it straight back,
        and near the top of the page it is always there. Once the page
        has moved it carries its shade (.is-scrolled, styles.css).
     2. On the landing page, the word for the section you are in is the
        one marked (Home, Work, Team for the Our Team section, Contact);
        the other pages mark themselves in their markup. While a project
        is open in place on the landing page (handoff.js), Work is.
   =================================================================== */

(function () {
  "use strict";

  var head = document.querySelector(".masthead");
  if (!head) return;

  var body = document.body;
  var lastY = Math.max(0, window.scrollY || 0);
  var away = false;
  var ticking = false;
  var NUDGE = 6;            // px of scroll ignored, so a trackpad's settle cannot flicker it

  function setAway(next) {
    if (next === away) return;
    away = next;
    head.classList.toggle("is-away", away);
  }

  function update() {
    ticking = false;
    var y = Math.max(0, window.scrollY || 0);
    head.classList.toggle("is-scrolled", y > 8);

    var keep = body.classList.contains("menu-open") ||
               head.contains(document.activeElement) ||
               y < head.offsetHeight * 1.5;
    if (keep) { setAway(false); lastY = y; spy(); return; }

    var dy = y - lastY;
    if (Math.abs(dy) >= NUDGE) {
      setAway(dy > 0);
      lastY = y;
    }
    spy();
  }

  window.addEventListener("scroll", function () {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(update);
  }, { passive: true });

  // a keyboard user tabbing into the header brings it back
  head.addEventListener("focusin", function () { setAway(false); });

  /* --- 2. which word is marked, on the landing page ------------------ */

  var links = Array.prototype.slice.call(document.querySelectorAll(".topnav a, .menu__list a"));
  var home = document.querySelector("main");
  var spots = [
    ["#hero-content", document.querySelector(".hero")],
    ["#work", document.getElementById("work")],
    ["team.html", document.getElementById("about")],
    ["#contact", document.getElementById("contact")]
  ].filter(function (s) { return s[1]; });
  var landing = spots.length > 1 && !!document.querySelector(".topnav a[href='#work']");

  function mark(href) {
    links.forEach(function (a) {
      if (a.getAttribute("href") === href) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
  }

  var now = null;
  function spy() {
    if (!landing) return;
    var want;
    if (body.classList.contains("case") && home && home.style.display === "none") {
      want = "#work";                       // a project is open in place
    } else {
      var line = window.innerHeight * 0.45;
      want = spots[0][0];
      for (var i = 0; i < spots.length; i++) {
        if (spots[i][1].getBoundingClientRect().top <= line) want = spots[i][0];
      }
      // the last section may be too short to ever reach the line
      var doc = document.documentElement;
      if (window.scrollY + window.innerHeight >= doc.scrollHeight - 4) want = spots[spots.length - 1][0];
    }
    if (want !== now) { now = want; mark(want); }
  }

  window.HSNav = { update: function () { lastY = Math.max(0, window.scrollY || 0); setAway(false); spy(); } };
  update();
})();
