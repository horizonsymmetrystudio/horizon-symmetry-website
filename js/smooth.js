/* ===================================================================
   Smooth wheel scrolling, on every page (29 Dec 2026)

   A mouse wheel moves a page in fixed jumps (about 100px a notch), so
   each notch is a hard step. Lenis (assets/vendor/lenis.min.js, v1.1.13,
   MIT, the same build Blacktower Street and Filipp's portfolio run)
   takes the wheel over and glides the page to where the notches add up
   to, easing out over 1.15 s. It still scrolls the real page, so sticky
   sections, the deck, the case views and the GSAP scenes all read the
   normal scroll position and need nothing of their own.

   - Phones and trackpads already glide on their own: touch is left
     native (syncTouch off), and a trackpad's small steps pass through
     the same easing without feeling different.
   - Anything that scrolls inside itself (the phone menu on a short
     screen, the case rail) keeps its own scrolling.
   - Reduce motion turns it off.
   - A click stops the glide where it is, so a card, a fold or a link
     that moves the page (handoff.js, case.js) starts from a still page.
   - While the menu is open the page under it does not move.
   =================================================================== */

(function () {
  "use strict";

  if (typeof window.Lenis !== "function") return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  function scrollsItself(node) {
    if (!(node instanceof HTMLElement) || node === document.body) return false;
    if (node.scrollHeight <= node.clientHeight + 1) return false;
    var y = getComputedStyle(node).overflowY;
    return y === "auto" || y === "scroll";
  }

  var lenis = new window.Lenis({
    duration: 1.15,
    easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); },
    smoothWheel: true,
    syncTouch: false,
    prevent: scrollsItself
  });
  window.HSSmooth = lenis;

  /* One clock: on the pages that run GSAP, its ticker drives Lenis and
     ScrollTrigger hears every frame; elsewhere the browser's own frames. */
  if (window.gsap && window.ScrollTrigger) {
    lenis.on("scroll", window.ScrollTrigger.update);
    window.gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
    window.gsap.ticker.lagSmoothing(0);
  } else {
    requestAnimationFrame(function frame(t) {
      lenis.raf(t);
      requestAnimationFrame(frame);
    });
  }

  /* a press stops the glide in place (stop + start resets to where the
     page actually is) */
  addEventListener("pointerdown", function () {
    if (lenis.isScrolling === "smooth") { lenis.stop(); lenis.start(); }
  }, { capture: true, passive: true });

  /* the menu: body.menu-open is set by menu.js */
  new MutationObserver(function () {
    if (document.body.classList.contains("menu-open")) lenis.stop();
    else lenis.start();
  }).observe(document.body, { attributes: true, attributeFilter: ["class"] });
})();
