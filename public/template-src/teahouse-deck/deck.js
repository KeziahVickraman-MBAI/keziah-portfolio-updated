/* Deck navigation. Plain script, no dependencies.
   Every slide is <section class="slide"> at 1280 x 720. On screen one slide is shown,
   scaled to the window. Print shows every slide, one per page (see styles.css).
   Keys: ← → PageUp PageDown Space Home End, F for full screen. Swipe on touch screens.
   The slide number is kept in the URL hash (#3). */
(function () {
  if (document.documentElement.hasAttribute("data-preview")) return;
  var slides = Array.prototype.slice.call(document.querySelectorAll(".slide"));
  if (!slides.length) return;
  var W = 1280, H = 720, current = 0;

  var css = document.createElement("style");
  css.textContent =
    "@media screen{" +
    "html.is-deck,html.is-deck body{margin:0;width:100%;height:100%;overflow:hidden}" +
    "html.is-deck body{transition:background-color .2s}" +
    "html.is-deck .slide{position:absolute;left:50%;top:50%;margin:0;transform:translate(-50%,-50%) scale(var(--deck-scale,1));visibility:hidden}" +
    "html.is-deck .slide.is-current{visibility:visible}" +
    ".deck-nav{position:fixed;right:16px;bottom:14px;display:flex;gap:6px;align-items:center;font:12px/1 system-ui,sans-serif;opacity:.35;transition:opacity .2s;z-index:10}" +
    ".deck-nav:hover,.deck-nav:focus-within{opacity:1}" +
    ".deck-nav button{all:unset;cursor:pointer;width:28px;height:28px;border-radius:50%;display:grid;place-items:center;background:rgba(0,0,0,.55);color:#fff}" +
    ".deck-nav button:focus-visible{outline:2px solid #fff;outline-offset:2px}" +
    ".deck-nav span{background:rgba(0,0,0,.55);color:#fff;padding:7px 9px;border-radius:14px;min-width:44px;text-align:center}" +
    "}" +
    "@media print{.deck-nav{display:none}}" +
    "@media (prefers-reduced-motion:reduce){html.is-deck body{transition:none}}";
  document.head.appendChild(css);
  document.documentElement.classList.add("is-deck");

  var nav = document.createElement("nav");
  nav.className = "deck-nav";
  nav.setAttribute("aria-label", "Slides");
  nav.innerHTML =
    '<button type="button" data-step="-1" aria-label="Previous slide">‹</button>' +
    '<span aria-live="polite"></span>' +
    '<button type="button" data-step="1" aria-label="Next slide">›</button>';
  document.body.appendChild(nav);
  var counter = nav.querySelector("span");
  nav.addEventListener("click", function (e) {
    var b = e.target.closest("button");
    if (b) go(current + Number(b.getAttribute("data-step")));
  });

  function fit() {
    var s = Math.min(window.innerWidth / W, window.innerHeight / H);
    document.documentElement.style.setProperty("--deck-scale", String(s));
  }
  function go(i, fromHash) {
    i = Math.max(0, Math.min(slides.length - 1, i));
    slides[current].classList.remove("is-current");
    slides[current].setAttribute("aria-hidden", "true");
    current = i;
    var el = slides[current];
    el.classList.add("is-current");
    el.removeAttribute("aria-hidden");
    document.body.style.backgroundColor = getComputedStyle(el).backgroundColor;
    counter.textContent = current + 1 + " / " + slides.length;
    if (!fromHash) history.replaceState(null, "", "#" + (current + 1));
  }
  function fromHash() {
    var n = parseInt(location.hash.slice(1), 10);
    return isNaN(n) ? 0 : n - 1;
  }

  slides.forEach(function (s) { s.setAttribute("aria-hidden", "true"); });
  document.addEventListener("keydown", function (e) {
    if (e.target.closest && e.target.closest("input,textarea,select,[contenteditable]")) return;
    var k = e.key;
    if (k === "ArrowRight" || k === "PageDown" || (k === " " && !e.shiftKey)) go(current + 1);
    else if (k === "ArrowLeft" || k === "PageUp" || (k === " " && e.shiftKey)) go(current - 1);
    else if (k === "Home") go(0);
    else if (k === "End") go(slides.length - 1);
    else if (k === "f" || k === "F") {
      if (document.fullscreenElement) document.exitFullscreen();
      else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen();
    } else return;
    e.preventDefault();
  });
  var x0 = null;
  document.addEventListener("touchstart", function (e) { x0 = e.touches[0].clientX; }, { passive: true });
  document.addEventListener("touchend", function (e) {
    if (x0 === null) return;
    var dx = e.changedTouches[0].clientX - x0;
    if (Math.abs(dx) > 40) go(current + (dx < 0 ? 1 : -1));
    x0 = null;
  });
  window.addEventListener("resize", fit);
  window.addEventListener("hashchange", function () { go(fromHash(), true); });
  fit();
  go(fromHash(), true);
})();
