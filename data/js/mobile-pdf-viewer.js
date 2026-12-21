(function () {
  "use strict";

  /* Local file:// protocol blocks PDF.js XHR/fetch via browser CORS — keep native iframe locally */
  if (window.location.protocol === "file:") return;

  var ua = navigator.userAgent || "";
  var isMobileUA = /Android|iPhone|iPad|iPod|Mobile|webOS|BlackBerry|IEMobile|Opera Mini/i.test(ua);
  var canNativePdf = !isMobileUA && navigator.pdfViewerEnabled !== false;

  /* Universal inline PDF.js viewer — runs on http(s) across Mobile, Mobile Desktop View, Tablet & Desktop */

  var PDFJS_URL = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js";
  var WORKER_URL = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
  var pdfjsPromise = null;

  /* Inject responsive themed styles for the mobile PDF canvas viewer */
  var style = document.createElement("style");
  style.id = "ccawwa-mobile-pdf-styles";
  style.textContent = [
    ".mobile-pdf-shell {",
    "  width: 100%;",
    "  height: 100%;",
    "  display: flex;",
    "  flex-direction: column;",
    "  background: var(--surface-soft, #faf7f5);",
    "}",
    ".mobile-pdf-bar {",
    "  display: flex;",
    "  align-items: center;",
    "  justify-content: space-between;",
    "  flex-wrap: wrap;",
    "  gap: 8px;",
    "  padding: 8px 12px;",
    "  background: var(--tint-bg, #f8f2ee);",
    "  border-bottom: 1px solid var(--border, #e6dcd5);",
    "  font-size: 12px;",
    "  font-weight: 700;",
    "  color: var(--primary, #5c3626);",
    "  flex-shrink: 0;",
    "}",
    ".mobile-pdf-controls {",
    "  display: inline-flex;",
    "  align-items: center;",
    "  gap: 6px;",
    "}",
    ".mobile-pdf-btn {",
    "  display: inline-flex;",
    "  align-items: center;",
    "  justify-content: center;",
    "  padding: 5px 11px;",
    "  border-radius: 999px;",
    "  border: 1.5px solid var(--border-strong, #d4c3b7);",
    "  background: var(--surface, #ffffff);",
    "  color: var(--primary, #5c3626);",
    "  font-family: inherit;",
    "  font-size: 11.5px;",
    "  font-weight: 700;",
    "  cursor: pointer;",
    "  text-decoration: none;",
    "}",
    ".mobile-pdf-btn-primary {",
    "  background: linear-gradient(135deg, var(--primary-light, #85523c) 0%, var(--primary-dark, #432418) 100%);",
    "  color: #fffdf9;",
    "  border-color: var(--accent, #d4a017);",
    "}",
    ".mobile-pdf-pages {",
    "  flex: 1;",
    "  overflow: auto;",
    "  -webkit-overflow-scrolling: touch;",
    "  padding: 12px 8px 18px;",
    "  display: flex;",
    "  flex-direction: column;",
    "  align-items: center;",
    "  gap: 12px;",
    "}",
    ".mobile-pdf-pages canvas {",
    "  display: block;",
    "  max-width: 100%;",
    "  height: auto !important;",
    "  background: #ffffff;",
    "  border-radius: 8px;",
    "  border: 1px solid var(--border, #e6dcd5);",
    "  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.10);",
    "}",
    ".mobile-pdf-pages.zoomed canvas {",
    "  max-width: none;",
    "}",
    ".mobile-pdf-status {",
    "  padding: 36px 18px;",
    "  text-align: center;",
    "  color: var(--text-muted, #574137);",
    "  font-size: 14px;",
    "  font-weight: 600;",
    "}",
    ".mobile-pdf-fallback {",
    "  padding: 28px 18px;",
    "  text-align: center;",
    "  display: flex;",
    "  flex-direction: column;",
    "  align-items: center;",
    "  gap: 12px;",
    "  color: var(--text-main, #241813);",
    "}"
  ].join("\n");
  document.head.appendChild(style);

  function loadPdfJs() {
    if (window.pdfjsLib) {
      window.pdfjsLib.GlobalWorkerOptions.workerSrc = WORKER_URL;
      return Promise.resolve(window.pdfjsLib);
    }
    if (pdfjsPromise) return pdfjsPromise;
    pdfjsPromise = new Promise(function (resolve, reject) {
      var s = document.createElement("script");
      s.src = PDFJS_URL;
      s.async = true;
      s.onload = function () {
        if (window.pdfjsLib) {
          window.pdfjsLib.GlobalWorkerOptions.workerSrc = WORKER_URL;
          resolve(window.pdfjsLib);
        } else {
          reject(new Error("PDF.js unavailable"));
        }
      };
      s.onerror = function () {
        reject(new Error("Failed to load PDF.js"));
      };
      document.head.appendChild(s);
    });
    return pdfjsPromise;
  }

  function extractPdfUrl(rawSrc) {
    if (!rawSrc) return "";
    var clean = rawSrc.split("#")[0].trim();
    if (!/\.pdf(\?.*)?$/i.test(clean)) return "";
    return clean;
  }

  function getOrCreateShell(iframe) {
    var parent = iframe.parentElement;
    if (!parent) return null;
    var shell = parent.querySelector(":scope > .mobile-pdf-shell");
    if (!shell) {
      shell = document.createElement("div");
      shell.className = "mobile-pdf-shell";
      shell.innerHTML =
        '<div class="mobile-pdf-bar">' +
        '<span class="mobile-pdf-info">Loading PDF&hellip;</span>' +
        '<div class="mobile-pdf-controls">' +
        '<button type="button" class="mobile-pdf-btn" data-act="zoom-out" aria-label="Zoom Out">&minus;</button>' +
        '<button type="button" class="mobile-pdf-btn" data-act="zoom-in" aria-label="Zoom In">+</button>' +
        '<a class="mobile-pdf-btn mobile-pdf-btn-primary" data-act="open" target="_blank" rel="noopener noreferrer">Open Full</a>' +
        "</div>" +
        "</div>" +
        '<div class="mobile-pdf-pages"><div class="mobile-pdf-status">Loading document&hellip;</div></div>';
      parent.appendChild(shell);
    }
    return shell;
  }

  function renderIntoShell(iframe, pdfUrl) {
    var shell = getOrCreateShell(iframe);
    if (!shell) return;

    iframe.style.display = "none";
    shell.style.display = "flex";

    var infoEl = shell.querySelector(".mobile-pdf-info");
    var pagesEl = shell.querySelector(".mobile-pdf-pages");
    var openLink = shell.querySelector('[data-act="open"]');
    var zoomInBtn = shell.querySelector('[data-act="zoom-in"]');
    var zoomOutBtn = shell.querySelector('[data-act="zoom-out"]');

    if (openLink) openLink.href = pdfUrl;

    var renderToken = String(Date.now()) + "-" + Math.random();
    shell.dataset.renderToken = renderToken;
    shell.dataset.pdfUrl = pdfUrl;
    var zoomMultiplier = 1;

    function showFallback() {
      if (shell.dataset.renderToken !== renderToken) return;
      /* If PDF.js CDN is blocked/unavailable on a browser with native inline PDF support, restore the iframe directly */
      if (canNativePdf) {
        shell.style.display = "none";
        iframe.style.display = "";
        return;
      }
      if (infoEl) infoEl.textContent = "PDF Document";
      pagesEl.innerHTML =
        '<div class="mobile-pdf-fallback">' +
        "<p>Tap below to view or download this PDF document on your device.</p>" +
        '<div class="mobile-pdf-controls">' +
        '<a class="mobile-pdf-btn mobile-pdf-btn-primary" href="' + pdfUrl + '" target="_blank" rel="noopener noreferrer">Open PDF</a>' +
        '<a class="mobile-pdf-btn" href="' + pdfUrl + '" download>Download PDF</a>' +
        "</div>" +
        "</div>";
    }

    function renderAllPages(pdfDoc) {
      if (shell.dataset.renderToken !== renderToken) return;
      pagesEl.innerHTML = "";
      pagesEl.classList.toggle("zoomed", zoomMultiplier > 1);

      var rawWidth = Math.max((pagesEl.clientWidth || window.innerWidth || 340) - 24, 260);
      var containerWidth = Math.min(rawWidth, 920);
      /* Cap canvas DPR on wide viewports so multi-page PDFs never exceed mobile GPU memory */
      var maxDpr = containerWidth > 620 ? 1.4 : 1.8;
      var dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
      var total = pdfDoc.numPages;
      if (infoEl) {
        infoEl.textContent = total + (total === 1 ? " Page" : " Pages") + " (" + Math.round(zoomMultiplier * 100) + "%)";
      }

      var chain = Promise.resolve();
      for (var p = 1; p <= total; p++) {
        (function (pageNum) {
          chain = chain.then(function () {
            if (shell.dataset.renderToken !== renderToken) return;
            return pdfDoc.getPage(pageNum).then(function (page) {
              if (shell.dataset.renderToken !== renderToken) return;
              var unscaled = page.getViewport({ scale: 1 });
              var cssScale = (containerWidth / unscaled.width) * zoomMultiplier;
              var viewport = page.getViewport({ scale: cssScale * dpr });

              var canvas = document.createElement("canvas");
              var ctx = canvas.getContext("2d");
              canvas.width = Math.floor(viewport.width);
              canvas.height = Math.floor(viewport.height);
              canvas.style.width = Math.floor(unscaled.width * cssScale) + "px";
              canvas.style.height = Math.floor(unscaled.height * cssScale) + "px";
              pagesEl.appendChild(canvas);

              return page.render({ canvasContext: ctx, viewport: viewport }).promise;
            });
          });
        })(p);
      }
    }

    if (infoEl) infoEl.textContent = "Loading PDF\u2026";
    pagesEl.innerHTML = '<div class="mobile-pdf-status">Loading PDF pages&hellip;</div>';

    var loadedDoc = null;
    loadPdfJs()
      .then(function (pdfjsLib) {
        return pdfjsLib.getDocument(pdfUrl).promise;
      })
      .then(function (pdfDoc) {
        if (shell.dataset.renderToken !== renderToken) return;
        loadedDoc = pdfDoc;
        renderAllPages(pdfDoc);
      })
      .catch(function () {
        showFallback();
      });

    if (zoomInBtn) {
      zoomInBtn.onclick = function () {
        if (!loadedDoc) return;
        zoomMultiplier = Math.min(2.25, +(zoomMultiplier + 0.25).toFixed(2));
        renderAllPages(loadedDoc);
      };
    }
    if (zoomOutBtn) {
      zoomOutBtn.onclick = function () {
        if (!loadedDoc) return;
        zoomMultiplier = Math.max(0.75, +(zoomMultiplier - 0.25).toFixed(2));
        renderAllPages(loadedDoc);
      };
    }
  }

  function handleIframe(iframe) {
    var rawSrc = iframe.getAttribute("src") || "";
    var pdfUrl = extractPdfUrl(rawSrc);
    var parent = iframe.parentElement;
    var existingShell = parent ? parent.querySelector(":scope > .mobile-pdf-shell") : null;

    if (!pdfUrl) {
      if (existingShell) existingShell.style.display = "none";
      iframe.style.display = "";
      return;
    }

    /* Prevent mobile browser from trying to load/print the raw PDF URL in the iframe */
    if (existingShell && existingShell.dataset.pdfUrl === pdfUrl && existingShell.style.display !== "none") {
      return;
    }
    renderIntoShell(iframe, pdfUrl);
  }

  function attachToAllIframes() {
    var iframes = document.querySelectorAll("iframe");
    iframes.forEach(function (iframe) {
      handleIframe(iframe);
      var observer = new MutationObserver(function (mutations) {
        for (var i = 0; i < mutations.length; i++) {
          if (mutations[i].attributeName === "src") {
            handleIframe(iframe);
            break;
          }
        }
      });
      observer.observe(iframe, { attributes: true, attributeFilter: ["src"] });
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", attachToAllIframes);
  } else {
    attachToAllIframes();
  }
})();
