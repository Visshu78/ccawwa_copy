(function () {
  "use strict";

  var prefersReduced = false;
  try {
    prefersReduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch (e) {}

  /* 1. Inject smooth UI & View-Transition styles */
  var style = document.createElement("style");
  style.id = "ccawwa-smooth-ui-styles";
  style.textContent = [
    "@view-transition { navigation: auto; }",
    "::view-transition-old(root) { animation: ccawwaFadeOut 0.22s ease both; }",
    "::view-transition-new(root) { animation: ccawwaFadeIn 0.26s ease both; }",
    "@keyframes ccawwaFadeOut { from { opacity: 1; } to { opacity: 0.88; } }",
    "@keyframes ccawwaFadeIn { from { opacity: 0.88; } to { opacity: 1; } }",
    "html { scroll-behavior: smooth; }",
    "main {",
    "  animation: ccawwaMainEnter 0.36s cubic-bezier(0.22, 1, 0.36, 1) both;",
    "}",
    "@keyframes ccawwaMainEnter {",
    "  from { opacity: 0; transform: translateY(8px); }",
    "  to { opacity: 1; transform: translateY(0); }",
    "}",
    /* Refined springy transitions for cards, buttons, and theme changes */
    ".committee-card, .venture-card, .school-card, .album-card, .photo-tile, .course-card, .quick-card, .service-card, .resource-card, .central-card, .team-card, .eic-card, .nav-item > a, .back-button, .btn-primary-pill, .btn-outline-pill, .schedule-button {",
    "  transition-timing-function: cubic-bezier(0.22, 1, 0.36, 1) !important;",
    "}",
    /* Subtle scroll-reveal for below-the-fold cards (cleaned up after reveal so :hover transforms work freely) */
    ".ccawwa-sr-hidden {",
    "  opacity: 0 !important;",
    "  transform: translateY(16px) !important;",
    "}",
    ".ccawwa-sr-anim {",
    "  transition: opacity 0.48s cubic-bezier(0.22, 1, 0.36, 1), transform 0.48s cubic-bezier(0.22, 1, 0.36, 1) !important;",
    "}",
    /* Smooth image fade-in for not-yet-loaded images */
    "img.ccawwa-img-loading { opacity: 0; transition: opacity 0.34s ease; }",
    "img.ccawwa-img-loaded { opacity: 1; transition: opacity 0.34s ease; }",
    /* Floating Back-to-Top Pill (bottom-left so it never overlaps right social dock) */
    ".ccawwa-top-btn {",
    "  position: fixed;",
    "  left: 18px;",
    "  bottom: 22px;",
    "  z-index: 998;",
    "  display: inline-flex;",
    "  align-items: center;",
    "  gap: 6px;",
    "  padding: 9px 15px;",
    "  border-radius: 999px;",
    "  background: linear-gradient(135deg, var(--primary-light, #85523c) 0%, var(--primary-dark, #432418) 100%);",
    "  color: #fffdf9;",
    "  border: 1.5px solid var(--accent, #d4a017);",
    "  font-family: inherit;",
    "  font-size: 12px;",
    "  font-weight: 800;",
    "  letter-spacing: 0.5px;",
    "  text-transform: uppercase;",
    "  cursor: pointer;",
    "  box-shadow: 0 6px 20px rgba(var(--shadow-rgb, 92, 54, 38), 0.28);",
    "  opacity: 0;",
    "  visibility: hidden;",
    "  transform: translateY(12px) scale(0.94);",
    "  transition: opacity 0.25s ease, transform 0.28s cubic-bezier(0.22, 1, 0.36, 1), visibility 0.25s ease;",
    "}",
    ".ccawwa-top-btn.visible {",
    "  opacity: 1;",
    "  visibility: visible;",
    "  transform: translateY(0) scale(1);",
    "}",
    ".ccawwa-top-btn:hover {",
    "  transform: translateY(-2px) scale(1.03);",
    "  box-shadow: 0 8px 24px rgba(var(--shadow-rgb, 92, 54, 38), 0.36);",
    "}",
    "@media (max-width: 640px) {",
    "  .ccawwa-top-btn { left: 12px; bottom: 14px; padding: 8px 12px; font-size: 11px; }",
    "}",
    "@media print {",
    "  .ccawwa-top-btn { display: none !important; }",
    "}",
    "@media (prefers-reduced-motion: reduce) {",
    "  html { scroll-behavior: auto; }",
    "  main { animation: none; }",
    "  .ccawwa-sr-hidden { opacity: 1 !important; transform: none !important; }",
    "}"
  ].join("\n");
  document.head.appendChild(style);

  function initSmoothUI() {
    /* 2. Floating Back-to-Top Button */
    if (!document.getElementById("ccawwaTopBtn")) {
      var topBtn = document.createElement("button");
      topBtn.type = "button";
      topBtn.id = "ccawwaTopBtn";
      topBtn.className = "ccawwa-top-btn";
      topBtn.setAttribute("aria-label", "Back to Top");
      topBtn.innerHTML = "&uarr; Top";
      topBtn.addEventListener("click", function () {
        window.scrollTo({ top: 0, behavior: prefersReduced ? "auto" : "smooth" });
      });
      document.body.appendChild(topBtn);

      var ticking = false;
      function updateTopBtn() {
        ticking = false;
        topBtn.classList.toggle("visible", window.scrollY > 320);
      }
      window.addEventListener("scroll", function () {
        if (!ticking) {
          ticking = true;
          window.requestAnimationFrame(updateTopBtn);
        }
      }, { passive: true });
      updateTopBtn();
    }

    if (prefersReduced) return;

    /* 3. Smooth Image Fade-In (only for images not yet finished loading) */
    var imgs = document.querySelectorAll("main img");
    imgs.forEach(function (img) {
      if (img.complete && img.naturalWidth > 0) return;
      img.classList.add("ccawwa-img-loading");
      function markLoaded() {
        img.classList.remove("ccawwa-img-loading");
        img.classList.add("ccawwa-img-loaded");
      }
      img.addEventListener("load", markLoaded, { once: true });
      img.addEventListener("error", markLoaded, { once: true });
    });

    /* 4. Subtle Scroll-Reveal for Below-the-Fold Cards */
    if (!("IntersectionObserver" in window)) return;
    var selector = [
      ".committee-card",
      ".venture-card",
      ".school-card",
      ".album-card",
      ".photo-tile",
      ".course-card",
      ".quick-card",
      ".service-card",
      ".resource-card",
      ".central-card",
      ".team-card",
      ".eic-card",
      ".hosp-card",
      ".highlight-card"
    ].join(", ");

    var targets = Array.prototype.slice.call(document.querySelectorAll(selector));
    var vh = window.innerHeight || 800;
    var toReveal = [];

    targets.forEach(function (el) {
      var rect = el.getBoundingClientRect();
      /* Only hide items genuinely below the initial viewport so above-the-fold renders instantly */
      if (rect.top > vh * 0.96) {
        el.classList.add("ccawwa-sr-hidden");
        toReveal.push(el);
      }
    });

    if (!toReveal.length) return;

    function revealEl(el, delayMs) {
      if (!el.classList.contains("ccawwa-sr-hidden")) return;
      el.classList.add("ccawwa-sr-anim");
      if (delayMs > 0) el.style.transitionDelay = delayMs + "ms";
      window.requestAnimationFrame(function () {
        el.classList.remove("ccawwa-sr-hidden");
      });
      window.setTimeout(function () {
        el.classList.remove("ccawwa-sr-anim");
        el.style.transitionDelay = "";
      }, 540 + delayMs);
    }

    var io = new IntersectionObserver(function (entries) {
      var batchIdx = 0;
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          var delay = Math.min(batchIdx * 45, 225);
          batchIdx++;
          revealEl(entry.target, delay);
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: "0px 0px -30px 0px", threshold: 0.04 });

    toReveal.forEach(function (el) { io.observe(el); });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initSmoothUI);
  } else {
    initSmoothUI();
  }
})();
