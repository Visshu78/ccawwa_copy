(function () {
  "use strict";

  /* Local file:// protocol blocks PDF.js XHR/fetch via browser CORS — keep native iframe locally */
  if (window.location.protocol === "file:") return;

  var ua = navigator.userAgent || "";
  var isMobileUA = /Android|iPhone|iPad|iPod|Mobile|webOS|BlackBerry|IEMobile|Opera Mini/i.test(ua);
  var canNativePdf = !isMobileUA && navigator.pdfViewerEnabled !== false;

  /* Universal inline PDF.js viewer — fast single-fetch + lazy scroll rendering on Mobile, Desktop View & PC */

  var PDFJS_URL = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js";
  var WORKER_URL = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
  var pdfjsPromise = null;

  /* Inject responsive themed styles for the inline PDF canvas viewer */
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
    ".mobile-pdf-page-slot {",
    "  position: relative;",
    "  display: flex;",
    "  align-items: center;",
    "  justify-content: center;",
    "  max-width: 100%;",
    "  background: #ffffff;",
    "  border-radius: 8px;",
    "  border: 1px solid var(--border, #e6dcd5);",
    "  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.10);",
    "  overflow: hidden;",
    "  flex-shrink: 0;",
    "}",
    ".mobile-pdf-page-slot canvas {",
    "  display: block;",
    "  max-width: 100%;",
    "  height: auto !important;",
    "}",
    ".mobile-pdf-pages.zoomed .mobile-pdf-page-slot,",
    ".mobile-pdf-pages.zoomed .mobile-pdf-page-slot canvas {",
    "  max-width: none;",
    "}",
    ".mobile-pdf-slot-label {",
    "  color: var(--text-muted, #8a7266);",
    "  font-size: 12.5px;",
    "  font-weight: 600;",
    "}",
    ".mobile-pdf-status {",
    "  padding: 36px 18px;",
    "  text-align: center;",
    "  color: var(--text-muted, #574137);",
    "  font-size: 14px;",
    "  font-weight: 600;",
    "}",
    ".mobile-pdf-progress-track {",
    "  width: min(260px, 75vw);",
    "  height: 6px;",
    "  margin: 12px auto 0;",
    "  border-radius: 999px;",
    "  background: var(--border, #e6dcd5);",
    "  overflow: hidden;",
    "}",
    ".mobile-pdf-progress-fill {",
    "  height: 100%;",
    "  width: 8%;",
    "  border-radius: 999px;",
    "  background: linear-gradient(90deg, var(--primary-light, #85523c), var(--accent, #d4a017));",
    "  transition: width 0.2s ease;",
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
        pdfjsPromise = null;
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

  function cancelIframeDownload(iframe) {
    /* Stop the browser from downloading the PDF a second time inside the hidden iframe */
    iframe._pdfViewerResetting = true;
    try {
      iframe.setAttribute("src", "about:blank");
    } finally {
      setTimeout(function () {
        iframe._pdfViewerResetting = false;
      }, 0);
    }
  }

  function cleanupShell(shell) {
    if (!shell) return;
    if (shell._pageObserver) {
      try { shell._pageObserver.disconnect(); } catch (e) {}
      shell._pageObserver = null;
    }
    if (shell._loadingTask) {
      try { shell._loadingTask.destroy(); } catch (e) {}
      shell._loadingTask = null;
    }
    if (shell._pdfDoc) {
      try { shell._pdfDoc.destroy(); } catch (e) {}
      shell._pdfDoc = null;
    }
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

    cleanupShell(shell);
    iframe.style.display = "none";
    cancelIframeDownload(iframe);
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
      /* If PDF.js CDN is blocked on a browser with native inline PDF support, restore the iframe directly */
      if (canNativePdf) {
        shell.style.display = "none";
        iframe._pdfViewerResetting = true;
        iframe.setAttribute("src", pdfUrl);
        setTimeout(function () { iframe._pdfViewerResetting = false; }, 0);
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

    function setupLazyPages(pdfDoc) {
      if (shell.dataset.renderToken !== renderToken) return;
      if (shell._pageObserver) {
        try { shell._pageObserver.disconnect(); } catch (e) {}
        shell._pageObserver = null;
      }

      pagesEl.innerHTML = "";
      pagesEl.classList.toggle("zoomed", zoomMultiplier > 1);

      var rawWidth = Math.max((pagesEl.clientWidth || window.innerWidth || 340) - 24, 260);
      var containerWidth = Math.min(rawWidth, 920);
      /* Cap canvas DPR on wide viewports so multi-page PDFs stay fast and never exceed mobile GPU memory */
      var maxDpr = containerWidth > 620 ? 1.35 : 1.7;
      var dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
      var total = pdfDoc.numPages;

      if (infoEl) {
        infoEl.textContent = total + (total === 1 ? " Page" : " Pages") + " (" + Math.round(zoomMultiplier * 100) + "%)";
      }

      /* Measure Page 1 to size placeholders accurately, then lazy-render pages as they approach the viewport */
      pdfDoc.getPage(1).then(function (firstPage) {
        if (shell.dataset.renderToken !== renderToken) return;
        var firstUnscaled = firstPage.getViewport({ scale: 1 });
        var baseCssW = Math.floor(containerWidth * zoomMultiplier);
        var baseCssH = Math.floor((firstUnscaled.height / firstUnscaled.width) * baseCssW);

        var slots = [];
        var frag = document.createDocumentFragment();
        for (var p = 1; p <= total; p++) {
          var slot = document.createElement("div");
          slot.className = "mobile-pdf-page-slot";
          slot.dataset.pageNum = String(p);
          slot.style.width = baseCssW + "px";
          slot.style.minHeight = baseCssH + "px";
          slot.innerHTML = '<span class="mobile-pdf-slot-label">Page ' + p + " of " + total + "</span>";
          frag.appendChild(slot);
          slots.push(slot);
        }
        pagesEl.appendChild(frag);

        var renderChain = Promise.resolve();
        var queued = {};

        function queuePageRender(pageNum, slotEl) {
          if (queued[pageNum] || shell.dataset.renderToken !== renderToken) return;
          queued[pageNum] = true;
          renderChain = renderChain.then(function () {
            if (shell.dataset.renderToken !== renderToken) return;
            var pagePromise = pageNum === 1 ? Promise.resolve(firstPage) : pdfDoc.getPage(pageNum);
            return pagePromise.then(function (page) {
              if (shell.dataset.renderToken !== renderToken) return;
              var unscaled = page.getViewport({ scale: 1 });
              var cssScale = (containerWidth / unscaled.width) * zoomMultiplier;
              var viewport = page.getViewport({ scale: cssScale * dpr });
              var cssW = Math.floor(unscaled.width * cssScale);
              var cssH = Math.floor(unscaled.height * cssScale);

              var canvas = document.createElement("canvas");
              var ctx = canvas.getContext("2d", { alpha: false });
              canvas.width = Math.floor(viewport.width);
              canvas.height = Math.floor(viewport.height);
              canvas.style.width = cssW + "px";
              canvas.style.height = cssH + "px";

              slotEl.style.width = cssW + "px";
              slotEl.style.minHeight = cssH + "px";

              return page.render({ canvasContext: ctx, viewport: viewport }).promise.then(function () {
                if (shell.dataset.renderToken !== renderToken) return;
                slotEl.innerHTML = "";
                slotEl.appendChild(canvas);
              });
            });
          }).catch(function () {});
        }

        /* Render pages 1 & 2 immediately so user sees content right away */
        queuePageRender(1, slots[0]);
        if (slots.length > 1) queuePageRender(2, slots[1]);

        if ("IntersectionObserver" in window && slots.length > 2) {
          var observer = new IntersectionObserver(
            function (entries) {
              entries.forEach(function (entry) {
                if (entry.isIntersecting) {
                  var el = entry.target;
                  var num = parseInt(el.dataset.pageNum, 10);
                  observer.unobserve(el);
                  queuePageRender(num, el);
                }
              });
            },
            { root: pagesEl, rootMargin: "700px 0px" }
          );
          for (var i = 2; i < slots.length; i++) {
            observer.observe(slots[i]);
          }
          shell._pageObserver = observer;
        } else {
          for (var j = 2; j < slots.length; j++) {
            queuePageRender(j + 1, slots[j]);
          }
        }
      });
    }

    if (infoEl) infoEl.textContent = "Loading PDF\u2026";
    pagesEl.innerHTML =
      '<div class="mobile-pdf-status">' +
      '<div class="mobile-pdf-progress-text">Loading PDF&hellip;</div>' +
      '<div class="mobile-pdf-progress-track"><div class="mobile-pdf-progress-fill"></div></div>' +
      "</div>";

    var progressText = pagesEl.querySelector(".mobile-pdf-progress-text");
    var progressFill = pagesEl.querySelector(".mobile-pdf-progress-fill");

    var loadedDoc = null;
    loadPdfJs()
      .then(function (pdfjsLib) {
        if (shell.dataset.renderToken !== renderToken) return null;
        var loadingTask = pdfjsLib.getDocument({
          url: pdfUrl,
          disableStream: false,
          disableAutoFetch: false
        });
        shell._loadingTask = loadingTask;

        loadingTask.onProgress = function (data) {
          if (shell.dataset.renderToken !== renderToken || !data) return;
          if (data.total && data.total > 0) {
            var pct = Math.min(99, Math.round((data.loaded / data.total) * 100));
            if (infoEl) infoEl.textContent = "Loading PDF\u2026 " + pct + "%";
            if (progressText) progressText.textContent = "Loading PDF\u2026 " + pct + "%";
            if (progressFill) progressFill.style.width = Math.max(8, pct) + "%";
          } else if (data.loaded) {
            var mb = (data.loaded / 1048576).toFixed(1);
            if (infoEl) infoEl.textContent = "Loading PDF (" + mb + " MB)\u2026";
            if (progressText) progressText.textContent = "Loading PDF (" + mb + " MB)\u2026";
          }
        };

        return loadingTask.promise;
      })
      .then(function (pdfDoc) {
        if (!pdfDoc || shell.dataset.renderToken !== renderToken) return;
        shell._loadingTask = null;
        shell._pdfDoc = pdfDoc;
        loadedDoc = pdfDoc;
        setupLazyPages(pdfDoc);
      })
      .catch(function () {
        showFallback();
      });

    if (zoomInBtn) {
      zoomInBtn.onclick = function () {
        if (!loadedDoc) return;
        zoomMultiplier = Math.min(2.25, +(zoomMultiplier + 0.25).toFixed(2));
        setupLazyPages(loadedDoc);
      };
    }
    if (zoomOutBtn) {
      zoomOutBtn.onclick = function () {
        if (!loadedDoc) return;
        zoomMultiplier = Math.max(0.75, +(zoomMultiplier - 0.25).toFixed(2));
        setupLazyPages(loadedDoc);
      };
    }
  }

  function handleIframe(iframe) {
    if (iframe._pdfViewerResetting) return;
    var rawSrc = iframe.getAttribute("src") || "";
    var pdfUrl = extractPdfUrl(rawSrc);
    var parent = iframe.parentElement;
    var existingShell = parent ? parent.querySelector(":scope > .mobile-pdf-shell") : null;

    if (!pdfUrl) {
      if (rawSrc === "about:blank" && existingShell && existingShell.style.display !== "none") {
        return;
      }
      if (existingShell) {
        cleanupShell(existingShell);
        existingShell.dataset.pdfUrl = "";
        existingShell.style.display = "none";
      }
      iframe.style.display = "";
      return;
    }

    if (existingShell && existingShell.dataset.pdfUrl === pdfUrl && existingShell.style.display !== "none") {
      cancelIframeDownload(iframe);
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

    /* Warm up PDF.js in the background after page settles so the first click opens immediately */
    if (iframes.length > 0) {
      var warmup = function () { loadPdfJs().catch(function () {}); };
      if ("requestIdleCallback" in window) {
        window.requestIdleCallback(warmup, { timeout: 1500 });
      } else {
        setTimeout(warmup, 500);
      }
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", attachToAllIframes);
  } else {
    attachToAllIframes();
  }
})();
