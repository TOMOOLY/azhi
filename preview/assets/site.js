(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  /* ——— 1. Adaptive Topbar & Mobile Menu ——— */
  var nav = document.querySelector("[data-nav]");
  var cover = document.querySelector("[data-cover]");
  var toggle = document.querySelector("[data-nav-toggle]");
  var links = document.getElementById("nav-links");

  if (nav && cover && "IntersectionObserver" in window) {
    nav.classList.add("is-hero-top");
    new IntersectionObserver(function (entries) {
      nav.classList.toggle("is-hero-top", entries[0].isIntersecting);
    }, { rootMargin: "-68px 0px 0px 0px", threshold: 0.01 }).observe(cover);
  }

  function setMenuOpen(open) {
    if (!toggle || !links) return;
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
    links.classList.toggle("is-open", open);
    var sr = toggle.querySelector(".sr");
    if (sr) sr.textContent = open ? "关闭菜单" : "打开菜单";
  }

  if (toggle && links) {
    toggle.addEventListener("click", function () {
      setMenuOpen(toggle.getAttribute("aria-expanded") !== "true");
    });
    links.addEventListener("click", function (e) {
      if (e.target.closest("a")) setMenuOpen(false);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && links.classList.contains("is-open")) {
        setMenuOpen(false);
        toggle.focus();
      }
    });
  }

  /* ——— 2. Cover Logo & Type Wall Controls ——— */
  var pause = document.querySelector("[data-wall-pause]");
  if (cover && pause && !reduceMotion.matches) {
    pause.hidden = false;
    var label = pause.querySelector("[data-wall-pause-label]");
    var paused = false;
    try { paused = localStorage.getItem("zw-wall-paused") === "1"; } catch (e) {}
    function setPaused(v) {
      paused = v;
      cover.classList.toggle("is-paused", v);
      pause.setAttribute("aria-pressed", v ? "true" : "false");
      if (label) label.textContent = v ? "继续滚动" : "暂停滚动";
      try { localStorage.setItem("zw-wall-paused", v ? "1" : "0"); } catch (e) {}
    }
    setPaused(paused);
    pause.addEventListener("click", function () { setPaused(!paused); });
  }
  if (cover && "IntersectionObserver" in window) {
    new IntersectionObserver(function (entries) {
      cover.classList.toggle("is-off", !entries[0].isIntersecting);
    }).observe(cover);
  }

  /* ——— 3. Tabs (Featured Cases & Deliverables) ——— */
  document.querySelectorAll("[data-tabs]").forEach(function (box) {
    var list = box.querySelector("[data-tablist]");
    var tabs = list ? Array.prototype.slice.call(list.querySelectorAll("[data-tab]")) : [];
    if (!tabs.length) return;
    list.hidden = false;
    list.setAttribute("role", "tablist");
    list.setAttribute("aria-orientation", window.matchMedia("(max-width: 860px)").matches && box.classList.contains("tabs-case") ? "horizontal" : "vertical");

    tabs.forEach(function (t) {
      var p = document.getElementById(t.getAttribute("data-tab"));
      if (!p) return;
      t.setAttribute("role", "tab");
      t.setAttribute("aria-controls", p.id);
      p.setAttribute("role", "tabpanel");
      p.setAttribute("aria-labelledby", t.id);
      p.setAttribute("tabindex", "0");
    });

    function select(i, focus) {
      tabs.forEach(function (t, j) {
        var on = i === j;
        t.setAttribute("aria-selected", on ? "true" : "false");
        t.tabIndex = on ? 0 : -1;
        var panel = document.getElementById(t.getAttribute("data-tab"));
        if (panel) panel.hidden = !on;
      });
      if (focus) tabs[i].focus();
    }

    tabs.forEach(function (t, i) {
      t.addEventListener("click", function () { select(i, false); });
      t.addEventListener("keydown", function (e) {
        var n = tabs.length, k = e.key, to = -1;
        if (k === "ArrowDown" || k === "ArrowRight") to = (i + 1) % n;
        else if (k === "ArrowUp" || k === "ArrowLeft") to = (i - 1 + n) % n;
        else if (k === "Home") to = 0;
        else if (k === "End") to = n - 1;
        if (to > -1) { e.preventDefault(); select(to, true); }
      });
    });

    select(0, false);
    box.classList.add("is-ready");
  });

  /* ——— 4. Interactive Case Thumbnail Swapper ——— */
  document.querySelectorAll("[data-case-gallery]").forEach(function (gallery) {
    var mainImg = gallery.querySelector("[data-case-main-img]");
    var mainBtn = gallery.querySelector("[data-case-main-btn]");
    var capEl = gallery.querySelector("[data-case-caption]");
    var countEl = gallery.querySelector("[data-case-count]");
    var thumbs = Array.prototype.slice.call(gallery.querySelectorAll("[data-case-thumb]"));
    if (!mainImg || !thumbs.length) return;

    var currentIndex = 0;
    function activateThumb(idx) {
      currentIndex = idx;
      var btn = thumbs[idx];
      var src = btn.getAttribute("data-src");
      var cap = btn.getAttribute("data-caption") || "";
      mainImg.src = src;
      mainImg.alt = cap;
      if (capEl) capEl.textContent = cap;
      if (countEl) countEl.textContent = String(idx + 1).padStart(2, "0") + " / " + String(thumbs.length).padStart(2, "0");
      thumbs.forEach(function (b, j) {
        b.setAttribute("aria-pressed", j === idx ? "true" : "false");
      });
    }

    thumbs.forEach(function (btn, idx) {
      btn.addEventListener("click", function () { activateThumb(idx); });
    });

    if (mainBtn) {
      mainBtn.addEventListener("click", function () {
        var title = gallery.getAttribute("data-case-title") || "案例细节";
        var slides = thumbs.map(function (b) {
          return { src: b.getAttribute("data-src"), caption: b.getAttribute("data-caption") || title };
        });
        openLightbox(title, slides, currentIndex, mainBtn);
      });
    }
  });

  /* ——— 5. Multi-Slide Lightbox Inspector ——— */
  var lbEl = null;
  var lbTitleEl, lbCountEl, lbImgEl, lbCapEl, lbPrevBtn, lbNextBtn, lbCloseBtn;
  var lbSlides = [];
  var lbIndex = 0;
  var lbReturnFocus = null;
  var touchStartX = 0;

  function ensureLightbox() {
    if (lbEl) return;
    lbEl = document.createElement("div");
    lbEl.className = "lb";
    lbEl.hidden = true;
    lbEl.setAttribute("role", "dialog");
    lbEl.setAttribute("aria-modal", "true");
    lbEl.setAttribute("aria-label", "作品大图浏览");
    lbEl.innerHTML =
      '<div class="lb-head">' +
        '<div class="lb-title-wrap"><span class="lb-title"></span><span class="lb-count"></span></div>' +
        '<button type="button" class="lb-close" aria-label="关闭大图">关闭 ESC</button>' +
      '</div>' +
      '<div class="lb-stage">' +
        '<button type="button" class="lb-nav lb-prev" aria-label="上一张">←</button>' +
        '<div class="lb-img-wrap"><img src="" alt="" /></div>' +
        '<button type="button" class="lb-nav lb-next" aria-label="下一张">→</button>' +
      '</div>' +
      '<div class="lb-foot">' +
        '<span class="lb-cap"></span>' +
        '<span class="lb-hint">← / → 切换 · ESC 关闭</span>' +
      '</div>';
    document.body.appendChild(lbEl);

    lbTitleEl = lbEl.querySelector(".lb-title");
    lbCountEl = lbEl.querySelector(".lb-count");
    lbImgEl = lbEl.querySelector(".lb-img-wrap img");
    lbCapEl = lbEl.querySelector(".lb-cap");
    lbPrevBtn = lbEl.querySelector(".lb-prev");
    lbNextBtn = lbEl.querySelector(".lb-next");
    lbCloseBtn = lbEl.querySelector(".lb-close");

    lbCloseBtn.addEventListener("click", closeLightbox);
    lbPrevBtn.addEventListener("click", function () { stepLightbox(-1); });
    lbNextBtn.addEventListener("click", function () { stepLightbox(1); });
    lbEl.addEventListener("click", function (e) {
      if (e.target === lbEl || e.target.classList.contains("lb-img-wrap")) closeLightbox();
    });
    lbEl.addEventListener("touchstart", function (e) {
      if (e.changedTouches && e.changedTouches[0]) touchStartX = e.changedTouches[0].clientX;
    }, { passive: true });
    lbEl.addEventListener("touchend", function (e) {
      if (!e.changedTouches || !e.changedTouches[0]) return;
      var dx = e.changedTouches[0].clientX - touchStartX;
      if (Math.abs(dx) > 48) stepLightbox(dx < 0 ? 1 : -1);
    }, { passive: true });

    document.addEventListener("keydown", function (e) {
      if (!lbEl || lbEl.hidden) return;
      if (e.key === "Escape") { e.preventDefault(); closeLightbox(); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); stepLightbox(-1); }
      else if (e.key === "ArrowRight") { e.preventDefault(); stepLightbox(1); }
    });
  }

  function preloadSlide(idx) {
    if (idx < 0 || idx >= lbSlides.length) return;
    var im = new Image();
    im.src = lbSlides[idx].src;
  }

  function renderLightbox() {
    var s = lbSlides[lbIndex];
    if (!s) return;
    lbImgEl.src = s.src;
    lbImgEl.alt = s.caption || lbTitleEl.textContent;
    lbCapEl.textContent = s.caption || "";
    var total = lbSlides.length;
    lbCountEl.textContent = String(lbIndex + 1).padStart(2, "0") + " / " + String(total).padStart(2, "0");
    lbPrevBtn.hidden = total <= 1;
    lbNextBtn.hidden = total <= 1;
    lbPrevBtn.disabled = lbIndex <= 0;
    lbNextBtn.disabled = lbIndex >= total - 1;
    preloadSlide(lbIndex + 1);
    preloadSlide(lbIndex - 1);
  }

  function openLightbox(title, slides, startIdx, triggerEl) {
    if (!slides || !slides.length) return;
    ensureLightbox();
    lbReturnFocus = triggerEl || document.activeElement;
    lbTitleEl.textContent = title || "细节检视";
    lbSlides = slides;
    lbIndex = Math.max(0, Math.min(startIdx || 0, slides.length - 1));
    renderLightbox();
    lbEl.hidden = false;
    document.body.style.overflow = "hidden";
    lbCloseBtn.focus();
  }

  function stepLightbox(delta) {
    var next = lbIndex + delta;
    if (next < 0 || next >= lbSlides.length) return;
    lbIndex = next;
    renderLightbox();
  }

  function closeLightbox() {
    if (!lbEl || lbEl.hidden) return;
    lbEl.hidden = true;
    document.body.style.overflow = "";
    if (lbReturnFocus && typeof lbReturnFocus.focus === "function") {
      lbReturnFocus.focus();
    }
  }

  /* Bind single/group zoomable frames */
  var zoomTriggers = Array.prototype.slice.call(document.querySelectorAll("[data-zoom]"));
  zoomTriggers.forEach(function (el) {
    el.addEventListener("click", function () {
      var group = el.getAttribute("data-zoom-group");
      var title = el.getAttribute("data-zoom-title") || document.title.split(" · ")[0];
      var list = group
        ? zoomTriggers.filter(function (x) { return x.getAttribute("data-zoom-group") === group; })
        : [el];
      var slides = list.map(function (x) {
        var img = x.querySelector("img");
        return {
          src: x.getAttribute("data-zoom-src") || (img ? img.getAttribute("src") : ""),
          caption: x.getAttribute("data-zoom-caption") || (img ? img.getAttribute("alt") : "")
        };
      });
      var start = Math.max(0, list.indexOf(el));
      openLightbox(title, slides, start, el);
    });
  });

  /* Bind multi-slide brand archive cards */
  document.querySelectorAll("[data-deck]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var title = btn.getAttribute("data-deck-title") || "品牌档案";
      var prefix = btn.getAttribute("data-deck-prefix");
      var count = parseInt(btn.getAttribute("data-deck-count") || "0", 10);
      var listAttr = btn.getAttribute("data-deck-list");
      var slides = [];

      if (listAttr) {
        listAttr.split("|").forEach(function (item, idx) {
          var parts = item.split("::");
          slides.push({
            src: parts[0],
            caption: parts[1] || (title + " · 画面 " + String(idx + 1).padStart(2, "0"))
          });
        });
      } else if (prefix && count > 0) {
        for (var i = 1; i <= count; i++) {
          var num = String(i).padStart(2, "0");
          slides.push({
            src: prefix + num + ".jpg",
            caption: title + " · 第 " + num + " / " + String(count).padStart(2, "0") + " 页"
          });
        }
      }
      openLightbox(title, slides, 0, btn);
    });
  });

  /* ——— 6. Works Category Filter ——— */
  var filterBtns = Array.prototype.slice.call(document.querySelectorAll("[data-filter]"));
  var filterItems = Array.prototype.slice.call(document.querySelectorAll("[data-cat]"));
  if (filterBtns.length && filterItems.length) {
    filterBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var cat = btn.getAttribute("data-filter");
        filterBtns.forEach(function (b) {
          b.setAttribute("aria-pressed", b === btn ? "true" : "false");
        });
        filterItems.forEach(function (item) {
          var cats = (item.getAttribute("data-cat") || "").split(/\s+/);
          item.hidden = cat !== "all" && cats.indexOf(cat) === -1;
        });
      });
    });
  }

  /* ——— 7. Copy Email / Phone Buttons ——— */
  document.querySelectorAll("[data-copy]").forEach(function (btn) {
    var orig = btn.textContent;
    btn.addEventListener("click", function () {
      var val = btn.getAttribute("data-copy");
      if (!val) return;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(val).then(function () {
          btn.textContent = "已复制 ✓";
          btn.classList.add("is-copied");
          setTimeout(function () {
            btn.textContent = orig;
            btn.classList.remove("is-copied");
          }, 1800);
        });
      }
    });
  });

  /* ——— 8. Subtle Scroll Reveal ——— */
  var reveals = document.querySelectorAll("[data-reveal]");
  if (reveals.length && "IntersectionObserver" in window && !reduceMotion.matches) {
    var rio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add("is-in");
          rio.unobserve(en.target);
        }
      });
    }, { threshold: 0.08, rootMargin: "0px 0px -32px 0px" });
    reveals.forEach(function (el) { rio.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add("is-in"); });
  }
})();
