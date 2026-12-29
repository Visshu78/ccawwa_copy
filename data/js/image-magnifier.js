(function () {
  "use strict";

  /* Inject themed styles for Click-to-Popup Image Zoom Modal */
  var style = document.createElement("style");
  style.id = "ccawwa-img-popup-styles";
  style.textContent = [
    "img[data-popup-zoom='1'] {",
    "  cursor: zoom-in;",
    "  transition: transform 0.24s ease, filter 0.24s ease;",
    "}",
    "img[data-popup-zoom='1']:hover {",
    "  filter: brightness(1.03);",
    "}",
    ".ccawwa-img-modal {",
    "  position: fixed;",
    "  inset: 0;",
    "  z-index: 99999;",
    "  display: none;",
    "  align-items: center;",
    "  justify-content: center;",
    "  padding: 24px;",
    "  background: rgba(16, 12, 10, 0.78);",
    "  backdrop-filter: blur(6px);",
    "  -webkit-backdrop-filter: blur(6px);",
    "}",
    ".ccawwa-img-modal.open {",
    "  display: flex;",
    "  animation: ccawwaModalFade 0.2s ease both;",
    "}",
    "@keyframes ccawwaModalFade {",
    "  from { opacity: 0; }",
    "  to { opacity: 1; }",
    "}",
    ".ccawwa-img-dialog {",
    "  position: relative;",
    "  display: flex;",
    "  flex-direction: column;",
    "  align-items: center;",
    "  max-width: min(84vw, 1040px);",
    "  max-height: 86vh;",
    "  background: var(--surface, #ffffff);",
    "  border: 2.5px solid var(--accent, #d4a017);",
    "  border-radius: 18px;",
    "  padding: 14px 14px 12px;",
    "  box-shadow: 0 24px 64px rgba(0, 0, 0, 0.55);",
    "  transform: scale(0.88);",
    "  transition: transform 0.24s cubic-bezier(0.22, 1, 0.36, 1);",
    "}",
    ".ccawwa-img-modal.open .ccawwa-img-dialog {",
    "  transform: scale(1);",
    "}",
    ".ccawwa-img-stage {",
    "  position: relative;",
    "  overflow: auto;",
    "  max-width: min(80vw, 1000px);",
    "  max-height: 74vh;",
    "  border-radius: 12px;",
    "  background: #141210;",
    "  display: flex;",
    "  align-items: center;",
    "  justify-content: center;",
    "}",
    ".ccawwa-img-stage img {",
    "  display: block;",
    "  max-width: min(80vw, 1000px);",
    "  max-height: 74vh;",
    "  width: auto;",
    "  height: auto;",
    "  object-fit: contain;",
    "  cursor: zoom-in;",
    "  transition: transform 0.25s ease;",
    "  transform-origin: center center;",
    "}",
    ".ccawwa-img-stage.zoomed {",
    "  align-items: flex-start;",
    "  justify-content: flex-start;",
    "}",
    ".ccawwa-img-stage.zoomed img {",
    "  max-width: none;",
    "  max-height: none;",
    "  width: 155%;",
    "  cursor: zoom-out;",
    "}",
    ".ccawwa-img-bar {",
    "  width: 100%;",
    "  display: flex;",
    "  align-items: center;",
    "  justify-content: space-between;",
    "  gap: 12px;",
    "  margin-top: 10px;",
    "  padding: 0 4px;",
    "}",
    ".ccawwa-img-caption {",
    "  font-family: Georgia, 'Times New Roman', serif;",
    "  font-size: 14px;",
    "  font-weight: 700;",
    "  color: var(--primary, #5c3626);",
    "  line-height: 1.35;",
    "  overflow: hidden;",
    "  text-overflow: ellipsis;",
    "  white-space: nowrap;",
    "}",
    ".ccawwa-img-actions {",
    "  display: inline-flex;",
    "  align-items: center;",
    "  gap: 8px;",
    "  flex-shrink: 0;",
    "}",
    ".ccawwa-img-btn {",
    "  display: inline-flex;",
    "  align-items: center;",
    "  justify-content: center;",
    "  gap: 5px;",
    "  padding: 6px 14px;",
    "  border-radius: 999px;",
    "  font-family: inherit;",
    "  font-size: 12px;",
    "  font-weight: 700;",
    "  cursor: pointer;",
    "  border: 1.5px solid var(--border-strong, #d4c3b7);",
    "  background: var(--tint-bg, #f8f2ee);",
    "  color: var(--primary, #5c3626);",
    "  transition: all 0.18s ease;",
    "}",
    ".ccawwa-img-btn:hover {",
    "  border-color: var(--accent, #d4a017);",
    "  background: var(--tint-pill, #f6ede7);",
    "}",
    ".ccawwa-img-btn-close {",
    "  background: linear-gradient(135deg, var(--primary-light, #85523c) 0%, var(--primary-dark, #432418) 100%);",
    "  color: #fffdf9;",
    "  border-color: var(--accent, #d4a017);",
    "}",
    ".ccawwa-img-btn-close:hover {",
    "  background: linear-gradient(135deg, var(--primary-hover, #996047) 0%, var(--primary, #5c3626) 100%);",
    "}",
    "@media (max-width: 640px) {",
    "  .ccawwa-img-modal { padding: 12px; }",
    "  .ccawwa-img-dialog { max-width: 96vw; max-height: 90vh; padding: 10px; }",
    "  .ccawwa-img-stage, .ccawwa-img-stage img { max-width: 91vw; max-height: 74vh; }",
    "  .ccawwa-img-caption { font-size: 12.5px; }",
    "}"
  ].join("\n");
  document.head.appendChild(style);

  /* Build popup modal */
  var modal = document.createElement("div");
  modal.className = "ccawwa-img-modal";
  modal.id = "ccawwaImgPopupModal";
  modal.setAttribute("role", "dialog");
  modal.setAttribute("aria-modal", "true");
  modal.setAttribute("aria-label", "Enlarged Photo View");
  modal.hidden = true;
  modal.innerHTML =
    '<div class="ccawwa-img-dialog">' +
      '<div class="ccawwa-img-stage" id="ccawwaImgStage">' +
        '<img id="ccawwaImgPopupTarget" src="" alt="">' +
      "</div>" +
      '<div class="ccawwa-img-bar">' +
        '<span class="ccawwa-img-caption" id="ccawwaImgCaption"></span>' +
        '<div class="ccawwa-img-actions">' +
          '<button type="button" class="ccawwa-img-btn" id="ccawwaImgZoomToggle">Zoom In +</button>' +
          '<button type="button" class="ccawwa-img-btn ccawwa-img-btn-close" id="ccawwaImgClose">&times; Close</button>' +
        "</div>" +
      "</div>" +
    "</div>";
  document.body.appendChild(modal);

  var stage = document.getElementById("ccawwaImgStage");
  var popupImg = document.getElementById("ccawwaImgPopupTarget");
  var captionEl = document.getElementById("ccawwaImgCaption");
  var zoomToggleBtn = document.getElementById("ccawwaImgZoomToggle");
  var closeBtn = document.getElementById("ccawwaImgClose");

  function isViewableImage(img) {
    if (!img || img.tagName !== "IMG") return false;
    if (img.id === "ccawwaImgPopupTarget") return false;
    if (!img.complete || !img.naturalWidth || !img.naturalHeight) return false;
    if (img.hasAttribute("data-no-magnify")) return false;
    var src = (img.getAttribute("src") || "").toLowerCase();
    if (src.indexOf("images/logos/") !== -1 || src.indexOf("images/icons/") !== -1) return false;
    /* Do not hijack navigation links, buttons, or pages with their own lightbox */
    if (img.closest("a[href], button, .lightbox-modal, .header-logo, .header-right, .footer-crest, .astc-thumb, .quick-icon, .social-icons-bar")) {
      return false;
    }
    var rect = img.getBoundingClientRect();
    if (rect.width < 85 || rect.height < 65) return false;
    return true;
  }

  function setZoomed(zoomed) {
    stage.classList.toggle("zoomed", zoomed);
    zoomToggleBtn.textContent = zoomed ? "Fit to View" : "Zoom In +";
  }

  function openPopup(img) {
    var src = img.currentSrc || img.src;
    if (!src) return;
    popupImg.src = src;
    popupImg.alt = img.alt || "AWWA Central Command Photo";
    captionEl.textContent = img.alt || "Photo View";
    setZoomed(false);
    modal.hidden = false;
    modal.classList.add("open");
    document.body.style.overflow = "hidden";
  }

  function closePopup() {
    modal.classList.remove("open");
    modal.hidden = true;
    document.body.style.overflow = "";
    setZoomed(false);
  }

  /* Mark viewable images with zoom-in cursor on hover */
  document.addEventListener("mouseover", function (e) {
    var target = e.target;
    if (target && target.tagName === "IMG" && isViewableImage(target)) {
      target.setAttribute("data-popup-zoom", "1");
    }
  }, { passive: true });

  /* Open popup on click */
  document.addEventListener("click", function (e) {
    var target = e.target;
    if (target && target.tagName === "IMG" && isViewableImage(target)) {
      e.preventDefault();
      openPopup(target);
    }
  });

  popupImg.addEventListener("click", function () {
    setZoomed(!stage.classList.contains("zoomed"));
  });

  zoomToggleBtn.addEventListener("click", function () {
    setZoomed(!stage.classList.contains("zoomed"));
  });

  closeBtn.addEventListener("click", closePopup);

  modal.addEventListener("click", function (e) {
    if (e.target === modal) closePopup();
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && modal.classList.contains("open")) {
      closePopup();
    }
  });
})();
