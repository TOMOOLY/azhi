/* ==========================================================================
   造物设® ZAOWU DESIGN — Interactive Studio Engine
   Dynamic studio.json + ?draft=1 hydration, WebGL chromatic prism showreel,
   spring cursor, card micro-parallax, scroll luminosity, horizontal gallery,
   sticky lists & multi-slide lightbox.
   ========================================================================== */
(function () {
  'use strict';

  var docEl = document.documentElement;
  var ROOT = docEl.getAttribute('data-root') || '';
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var canHover = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* ------------------------------------------------------------------------
     Local Prototype & Draft Hydration (IndexedDB ZWLocalDB + ?draft=1)
     Runs automatically whenever local edits exist (unless ?live=1 is set).
     ------------------------------------------------------------------------ */
  var DECKS = null;
  var params = null;
  try { params = new URLSearchParams(window.location.search); } catch (e) {}
  var isDraftMode = !!(params && params.get('draft') === '1');
  var forceLive = !!(params && params.get('live') === '1');
  var hasLocalActive = !!(window.ZWLocalDB && window.ZWLocalDB.hasActiveFlag());
  var shouldHydrate = !forceLive && (isDraftMode || hasLocalActive) && !!window.ZWBuilder;

  function detectPageType() {
    var p = window.location.pathname.replace(/\/+$/, '');
    if (/\/works\/view(\/index\.html)?$/i.test(p)) return { type: 'case', slug: params && params.get('slug') };
    var m = p.match(/\/works\/([^/]+)(\/index\.html)?$/i);
    if (m && m[1] !== 'index.html') return { type: 'case', slug: m[1] };
    if (/\/works(\/index\.html)?$/i.test(p)) return { type: 'works' };
    if (/\/about(\/index\.html)?$/i.test(p)) return { type: 'about' };
    if (/\/services(\/index\.html)?$/i.test(p)) return { type: 'services' };
    if (/\/faq(\/index\.html)?$/i.test(p)) return { type: 'faq' };
    return { type: 'home' };
  }

  function applyHydratedState(data, blobs) {
    if (!data || !Array.isArray(data.works) || !data.works.length) return false;
    var routeMode = isDraftMode ? 'draft' : 'local';
    var page = detectPageType();
    var mainEl = document.getElementById('main');
    var ftEl = document.querySelector('footer.ft');

    if (mainEl) {
      if (page.type === 'home') {
        mainEl.innerHTML = window.ZWBuilder.renderHomeMain(data, blobs, routeMode);
        document.title = (isDraftMode ? '[本地预览] ' : '') + data.home.title;
      } else if (page.type === 'works') {
        mainEl.innerHTML = window.ZWBuilder.renderWorksMain(data, blobs, routeMode);
        document.title = (isDraftMode ? '[本地预览] ' : '') + data.worksPage.title;
      } else if (page.type === 'about') {
        mainEl.innerHTML = window.ZWBuilder.renderAboutMain(data, blobs, routeMode);
        document.title = (isDraftMode ? '[本地预览] ' : '') + 'About · ' + data.studio.siteTitleSuffix;
      } else if (page.type === 'services') {
        mainEl.innerHTML = window.ZWBuilder.renderServicesMain(data, blobs, routeMode);
        document.title = (isDraftMode ? '[本地预览] ' : '') + 'Services · ' + data.studio.siteTitleSuffix;
      } else if (page.type === 'faq') {
        mainEl.innerHTML = window.ZWBuilder.renderFaqMain(data, routeMode);
        document.title = (isDraftMode ? '[本地预览] ' : '') + 'FAQ · ' + data.studio.siteTitleSuffix;
      } else if (page.type === 'case') {
        var idx = -1;
        for (var wi = 0; wi < data.works.length; wi++) {
          if (data.works[wi].slug === page.slug) { idx = wi; break; }
        }
        if (idx === -1) idx = 0;
        var w = data.works[idx];
        var prevW = data.works[(idx - 1 + data.works.length) % data.works.length];
        var nextW = data.works[(idx + 1) % data.works.length];
        var moreList = [
          data.works[(idx + 1) % data.works.length],
          data.works[(idx + 2) % data.works.length],
          data.works[(idx + 3) % data.works.length]
        ];
        mainEl.innerHTML = window.ZWBuilder.renderCaseMain(data, w, prevW, nextW, moreList, blobs, routeMode);
        document.title = (isDraftMode ? '[本地预览] ' : '') + w.name + ' · ' + data.studio.siteTitleSuffix;
      }
    }
    if (ftEl) {
      ftEl.innerHTML = window.ZWBuilder.footerInnerHtml(data, ROOT, routeMode);
    }
    if (isDraftMode) {
      document.querySelectorAll('.hd a[href], .menu a[href]').forEach(function (a) {
        var h = a.getAttribute('href');
        if (h && h.indexOf('../job.html') === -1 && h.indexOf('?draft=1') === -1 && /\.html($|#)/i.test(h)) {
          a.setAttribute('href', h.replace(/\.html(#|$)/, '.html?draft=1$1'));
        }
      });
    }
    DECKS = window.ZWBuilder.buildDecks(data, ROOT, blobs || null);
    docEl.classList.remove('first', 'pt-in', 'pt-out');

    var hidePill = false;
    try { hidePill = sessionStorage.getItem('zw_hide_local_pill') === '1'; } catch (e) {}
    if (!hidePill && !document.getElementById('zwLocalPill')) {
      var localBanner = document.createElement('div');
      localBanner.id = 'zwLocalPill';
      localBanner.style.cssText = 'position:fixed;right:24px;top:92px;z-index:450;display:flex;align-items:center;gap:8px;padding:6px 12px;border-radius:999px;background:rgba(16,16,16,.88);border:1px solid rgba(255,66,0,.55);color:#fff;font-size:12px;font-weight:500;letter-spacing:.02em;box-shadow:0 8px 24px rgba(0,0,0,.45);backdrop-filter:blur(10px);';
      localBanner.innerHTML = '<span style="width:7px;height:7px;border-radius:50%;background:#10b981;display:inline-block;"></span>' +
        '<span>本地原型修改已同步</span>' +
        '<a href="' + ROOT + 'admin/index.html" style="padding:2px 9px;border-radius:999px;background:#ff4200;color:#fff;font-weight:600;">返回后台</a>' +
        '<button type="button" id="zwClosePill" aria-label="隐藏提示" style="padding:0 4px;color:rgba(255,255,255,.6);font-size:14px;line-height:1;">×</button>';
      document.body.appendChild(localBanner);
      var closePillBtn = document.getElementById('zwClosePill');
      if (closePillBtn) {
        closePillBtn.addEventListener('click', function () {
          localBanner.remove();
          try { sessionStorage.setItem('zw_hide_local_pill', '1'); } catch (e) {}
        });
      }
    }
    return true;
  }

  /* ------------------------------------------------------------------------
     Async DECKS Loader from studio.json (single source of truth)
     ------------------------------------------------------------------------ */
  var decksPromise = null;
  function loadDecks() {
    if (DECKS) return Promise.resolve(DECKS);
    if (decksPromise) return decksPromise;
    decksPromise = fetch(ROOT + 'data/studio.json?v=' + Date.now().toString().slice(0, -4))
      .then(function (r) { return r.json(); })
      .then(function (data) {
        if (window.ZWBuilder) {
          DECKS = window.ZWBuilder.buildDecks(data, ROOT, null);
        }
        return DECKS || {};
      })
      .catch(function () { return DECKS || {}; });
    return decksPromise;
  }

  var uiBooted = false;
  function safeBoot() {
    if (uiBooted) return;
    uiBooted = true;
    var hydStyle = document.getElementById('zw-hyd-style');
    if (hydStyle && hydStyle.parentNode) hydStyle.parentNode.removeChild(hydStyle);
    if (!DECKS && window.fetch) loadDecks();
    bootInteractiveUI();
  }

  if (shouldHydrate) {
    var s = document.createElement('style');
    s.id = 'zw-hyd-style';
    s.textContent = '#main,footer.ft{opacity:0}';
    document.head.appendChild(s);

    var safetyTimer = setTimeout(safeBoot, 1200);
    if (window.ZWLocalDB) {
      window.ZWLocalDB.loadWorkspace()
        .then(function (ws) {
          clearTimeout(safetyTimer);
          if (ws && ws.active && ws.data) {
            applyHydratedState(ws.data, ws.blobs || {});
          }
          safeBoot();
        })
        .catch(function () {
          clearTimeout(safetyTimer);
          safeBoot();
        });
    } else {
      try {
        var rawDraft = localStorage.getItem('zw_admin_draft');
        if (rawDraft) {
          var parsed = JSON.parse(rawDraft);
          applyHydratedState(parsed && parsed.data ? parsed.data : parsed, (parsed && parsed.blobs) || {});
        }
      } catch (err) {}
      clearTimeout(safetyTimer);
      safeBoot();
    }
  } else {
    safeBoot();
  }

  function bootInteractiveUI() {
  /* ------------------------------------------------------------------------
     Preloader & Page Curtain
     ------------------------------------------------------------------------ */
  var pl = document.querySelector('.pl');
  var ptLabel = document.querySelector('.pt span');

  if (docEl.classList.contains('pt-in')) {
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        docEl.classList.remove('pt-in');
        docEl.classList.add('pt-out');
        setTimeout(function () {
          docEl.classList.remove('pt-out');
        }, 880);
      });
    });
  }

  if (pl && docEl.classList.contains('first')) {
    var numEl = pl.querySelector('.pl-num');
    var barEl = pl.querySelector('.pl-bar');
    var finished = false;
    var startT = performance.now();

    function finishPreloader() {
      if (finished) return;
      finished = true;
      try { sessionStorage.setItem('zw_seen', '1'); } catch (e) {}
      if (numEl) numEl.textContent = '100%';
      if (barEl) barEl.style.transform = 'scaleX(1)';
      setTimeout(function () {
        pl.classList.add('is-done');
        pl.style.pointerEvents = 'none';
        triggerVisibleReveals();
        setTimeout(function () {
          pl.style.display = 'none';
          docEl.classList.remove('first');
        }, 1050);
      }, 120);
    }

    function tickPreloader(now) {
      if (finished) return;
      var t = Math.min(1, (now - startT) / 760);
      var eased = 1 - Math.pow(1 - t, 3);
      var pct = Math.round(eased * 100);
      if (numEl) numEl.textContent = (pct < 10 ? '00' : pct < 100 ? '0' : '') + pct + '%';
      if (barEl) barEl.style.transform = 'scaleX(' + eased.toFixed(4) + ')';
      if (t < 1) {
        requestAnimationFrame(tickPreloader);
      } else {
        finishPreloader();
      }
    }
    requestAnimationFrame(tickPreloader);
    setTimeout(finishPreloader, 1300);
  }

  window.addEventListener('pageshow', function (e) {
    if (e.persisted) {
      docEl.classList.remove('is-leaving', 'pt-in', 'pt-out');
    }
  });

  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    var a = e.target.closest('a[href]');
    if (!a) return;
    var href = a.getAttribute('href');
    if (!href || href.charAt(0) === '#' || /^(mailto:|tel:|javascript:)/i.test(href) || a.target === '_blank' || a.hasAttribute('download')) return;
    if (a.hasAttribute('data-deck') || a.hasAttribute('data-zoom')) return;
    var dest;
    try { dest = new URL(a.href, window.location.href); } catch (err) { return; }
    if (dest.origin !== window.location.origin) return;
    if (dest.pathname === window.location.pathname && dest.hash) return;

    e.preventDefault();
    var isLeavingPreview = dest.pathname.indexOf('/preview') === -1 && window.location.pathname.indexOf('/preview') !== -1;
    try {
      if (!isLeavingPreview) sessionStorage.setItem('zw_nav', '1');
    } catch (err) {}
    if (ptLabel) ptLabel.textContent = a.getAttribute('data-pt') || 'ZAOWU';
    docEl.classList.add('is-leaving');
    setTimeout(function () {
      window.location.href = dest.href;
    }, reduced ? 20 : 540);
  });

  /* ------------------------------------------------------------------------
     Header Solid/Hide & Mobile Overlay Menu
     ------------------------------------------------------------------------ */
  var hd = document.querySelector('.hd');
  var lastY = window.scrollY || 0;
  function updateHeader() {
    if (!hd) return;
    var y = window.scrollY || 0;
    hd.classList.toggle('is-solid', y > 36);
    if (y > 260 && y - lastY > 8) {
      hd.classList.add('is-hidden');
    } else if (lastY - y > 6 || y < 120) {
      hd.classList.remove('is-hidden');
    }
    lastY = y;
  }
  window.addEventListener('scroll', updateHeader, { passive: true });
  updateHeader();

  var menu = document.querySelector('.menu');
  var burger = document.querySelector('[data-nav-toggle]');
  var menuClose = document.querySelector('[data-nav-close]');
  function setMenu(open) {
    if (!menu || !burger) return;
    menu.classList.toggle('is-open', open);
    burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    menu.setAttribute('aria-hidden', open ? 'false' : 'true');
    document.body.style.overflow = open ? 'hidden' : '';
  }
  if (burger && menu) {
    burger.addEventListener('click', function () { setMenu(!menu.classList.contains('is-open')); });
    if (menuClose) menuClose.addEventListener('click', function () { setMenu(false); });
    menu.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () { setMenu(false); });
    });
  }

  /* ------------------------------------------------------------------------
     Scroll Scrub Words
     ------------------------------------------------------------------------ */
  var scrubEls = [];
  document.querySelectorAll('[data-scrub]').forEach(function (el) {
    el.classList.add('scrub');
    var nodes = Array.prototype.slice.call(el.childNodes);
    var spans = [];
    el.innerHTML = '';
    nodes.forEach(function (node) {
      if (node.nodeType === 3) {
        var txt = node.nodeValue;
        var tokens = txt.match(/[A-Za-z0-9&®+\-./]+|\s+|[^\sA-Za-z0-9]/g) || [];
        tokens.forEach(function (tok) {
          if (/^\s+$/.test(tok)) {
            el.appendChild(document.createTextNode(tok));
          } else {
            var sp = document.createElement('span');
            sp.className = 'w';
            sp.textContent = tok;
            el.appendChild(sp);
            spans.push(sp);
          }
        });
      } else if (node.nodeType === 1) {
        var sp2 = document.createElement(node.tagName.toLowerCase());
        sp2.className = 'w';
        sp2.textContent = node.textContent;
        el.appendChild(sp2);
        spans.push(sp2);
      }
    });
    scrubEls.push({ el: el, words: spans });
  });

  /* ------------------------------------------------------------------------
     Reveal & Count-Up Observer
     ------------------------------------------------------------------------ */
  var revealTargets = Array.prototype.slice.call(document.querySelectorAll('[data-rv], .sec-rule, .split-t'));
  var countTargets = Array.prototype.slice.call(document.querySelectorAll('[data-count]'));

  function animateCount(el) {
    if (el.dataset.counted) return;
    el.dataset.counted = '1';
    var target = parseFloat(el.getAttribute('data-count')) || 0;
    var suffix = el.getAttribute('data-suffix') || '';
    if (reduced) {
      el.innerHTML = target + (suffix ? '<sup>' + suffix + '</sup>' : '');
      return;
    }
    var dur = 1100;
    var t0 = performance.now();
    function step(now) {
      var p = Math.min(1, (now - t0) / dur);
      var v = Math.round((1 - Math.pow(1 - p, 3)) * target);
      el.innerHTML = v + (suffix ? '<sup>' + suffix + '</sup>' : '');
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  function triggerVisibleReveals() {
    var vh = window.innerHeight || 800;
    for (var i = revealTargets.length - 1; i >= 0; i--) {
      var el = revealTargets[i];
      if (el.classList.contains('is-in')) {
        revealTargets.splice(i, 1);
        continue;
      }
      var r = el.getBoundingClientRect();
      if (r.top < vh * 1.22) {
        el.classList.add('is-in');
        revealTargets.splice(i, 1);
      }
    }
    countTargets.forEach(function (el) {
      if (el.dataset.counted) return;
      var r = el.getBoundingClientRect();
      if (r.top < vh * 1.15) animateCount(el);
    });
  }

  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          if (entry.target.hasAttribute('data-count')) animateCount(entry.target);
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: '220px 0px -10px 0px', threshold: 0.01 });

    revealTargets.forEach(function (el) { io.observe(el); });
    countTargets.forEach(function (el) { io.observe(el); });
  } else {
    revealTargets.forEach(function (el) { el.classList.add('is-in'); });
    countTargets.forEach(animateCount);
  }
  triggerVisibleReveals();

  var chHero = document.querySelector('.ch-hero');
  if (chHero) {
    requestAnimationFrame(function () { chHero.classList.add('is-in'); });
  }

  /* ------------------------------------------------------------------------
     Custom Spring Cursor + Card Magnetic Depth
     ------------------------------------------------------------------------ */
  var cur = document.querySelector('.cur');
  var curLabel = cur ? cur.querySelector('.cur-l') : null;
  function syncCursorDesktop() {
    docEl.classList.toggle('has-cursor', !!(cur && canHover && !reduced && window.innerWidth > 767));
  }
  if (cur && canHover && !reduced) {
    syncCursorDesktop();
    window.addEventListener('resize', syncCursorDesktop);
    var tx = -200, ty = -200, cx = -200, cy = -200, curStarted = false;

    function updateCursorTarget(target) {
      if (!target || window.innerWidth <= 767) return;
      var labelHost = target.closest('[data-cursor]');
      var onReel = target.closest('.reel') && !target.closest('.reel-ui');
      var onLink = target.closest('a, button, [role="button"], .row-btn');

      cur.classList.remove('is-label', 'is-reel', 'is-link');
      if (labelHost) {
        cur.classList.add('is-label');
        if (curLabel) curLabel.textContent = labelHost.getAttribute('data-cursor') || 'VIEW';
      } else if (onReel) {
        cur.classList.add('is-reel');
      } else if (onLink) {
        cur.classList.add('is-link');
      }
    }

    window.addEventListener('pointermove', function (e) {
      if (window.innerWidth <= 767) return;
      tx = e.clientX;
      ty = e.clientY;
      if (!curStarted) {
        cx = tx; cy = ty; curStarted = true;
      }
      updateCursorTarget(e.target);
    }, { passive: true });

    window.addEventListener('scroll', function () {
      if (!curStarted || window.innerWidth <= 767) return;
      var el = document.elementFromPoint(tx, ty);
      if (el) updateCursorTarget(el);
    }, { passive: true });

    window.addEventListener('pointerdown', function () { cur.classList.add('is-down'); });
    window.addEventListener('pointerup', function () { cur.classList.remove('is-down'); });
    document.addEventListener('mouseleave', function () { cur.style.opacity = '0'; });
    document.addEventListener('mouseenter', function () { cur.style.opacity = '1'; });

    (function cursorLoop() {
      cx += (tx - cx) * 0.22;
      cy += (ty - cy) * 0.22;
      cur.style.transform = 'translate3d(' + cx.toFixed(1) + 'px,' + cy.toFixed(1) + 'px,0)';
      requestAnimationFrame(cursorLoop);
    })();

    document.querySelectorAll('[data-mag]').forEach(function (el) {
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        var dx = (e.clientX - (r.left + r.width / 2)) * 0.2;
        var dy = (e.clientY - (r.top + r.height / 2)) * 0.2;
        el.style.transform = 'translate3d(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px,0)';
      });
      el.addEventListener('pointerleave', function () {
        el.style.transform = '';
      });
    });

    document.querySelectorAll('.pc').forEach(function (card) {
      var img = card.querySelector('.pc-media img');
      if (!img) return;
      card.addEventListener('pointermove', function (e) {
        var r = card.getBoundingClientRect();
        var nx = ((e.clientX - r.left) / Math.max(r.width, 1) - 0.5) * -10;
        var ny = ((e.clientY - r.top) / Math.max(r.height, 1) - 0.5) * -10;
        img.style.setProperty('--mx', nx.toFixed(1) + 'px');
        img.style.setProperty('--my', ny.toFixed(1) + 'px');
      }, { passive: true });
      card.addEventListener('pointerleave', function () {
        img.style.setProperty('--mx', '0px');
        img.style.setProperty('--my', '0px');
      });
    });
  }

  /* ------------------------------------------------------------------------
     WebGL Hero Chromatic Prism Reel ([data-reel]) — Supports Images & Videos
     ------------------------------------------------------------------------ */
  var reel = document.querySelector('[data-reel]');
  if (reel) {
    var slideEls = Array.prototype.slice.call(reel.querySelectorAll('.reel-slide'));
    var slides = slideEls.map(function (el, idx) {
      var isVideo = el.tagName === 'VIDEO' || el.getAttribute('data-type') === 'video';
      var customDur = parseFloat(el.getAttribute('data-duration')) || 0;
      return {
        el: el,
        isVideo: isVideo,
        src: el.getAttribute('src') || '',
        poster: el.getAttribute('poster') || '',
        title: el.getAttribute('data-title') || '',
        sub: el.getAttribute('data-sub') || '',
        href: el.getAttribute('data-href') || 'works/index.html',
        customDurMs: customDur > 0 ? Math.round(customDur * 1000) : 0,
        num: (idx + 1 < 10 ? '0' : '') + (idx + 1) + ' / ' + (slideEls.length < 10 ? '0' : '') + slideEls.length
      };
    });

    var rCanvas = reel.querySelector('.reel-gl');
    var rTitle = reel.querySelector('[data-reel-title]');
    var rSub = reel.querySelector('[data-reel-sub]');
    var rNum = reel.querySelector('[data-reel-num]');
    var rBarsWrap = reel.querySelector('.reel-bars');
    var rToggle = reel.querySelector('[data-reel-toggle]');

    var curIdx = 0;
    var nextIdx = 0;
    var isPaused = false;
    var TRANS_MS = 1000;
    var slideStart = performance.now();
    var transStart = 0;
    var isTransitioning = false;
    var bars = [];
    var inView = true;

    function getSlideDuration(idx) {
      var s = slides[idx];
      if (!s) return 5400;
      if (s.customDurMs > 0) return s.customDurMs;
      if (s.isVideo && s.el && isFinite(s.el.duration) && s.el.duration > 1.2) {
        return Math.min(18000, Math.max(5400, Math.round(s.el.duration * 1000)));
      }
      return s.isVideo ? 8000 : 5400;
    }

    function isCrossOriginSrc(u) {
      if (!u || u.indexOf('data:') === 0 || u.indexOf('blob:') === 0) return false;
      try {
        return new URL(u, window.location.href).origin !== window.location.origin;
      } catch (e) {
        return false;
      }
    }

    function syncMediaPlayback() {
      var needPlay = {};
      if (!isPaused && inView && !document.hidden) {
        needPlay[curIdx] = true;
        if (isTransitioning) needPlay[nextIdx] = true;
      }
      slides.forEach(function (s, i) {
        if (!s.isVideo) return;
        if (needPlay[i]) {
          s.el.muted = true;
          s.el.playsInline = true;
          s.el.loop = true;
          if (s.el.paused) {
            var pr = s.el.play();
            if (pr && pr.catch) pr.catch(function () {});
          }
        } else if (!s.el.paused) {
          s.el.pause();
        }
      });
    }

    if (rBarsWrap) {
      slides.forEach(function (_, i) {
        var b = document.createElement('button');
        b.type = 'button';
        b.setAttribute('aria-label', '切换到第 ' + (i + 1) + ' 个代表案例');
        var fill = document.createElement('i');
        b.appendChild(fill);
        b.addEventListener('click', function (e) {
          e.stopPropagation();
          goSlide(i);
        });
        rBarsWrap.appendChild(b);
        bars.push({ btn: b, fill: fill });
      });
    }

    function applySlideText(s) {
      if (!s) return;
      if (rNum) rNum.textContent = s.num;
      if (rSub) rSub.textContent = s.sub;
      if (rTitle) {
        rTitle.textContent = s.title;
        rTitle.setAttribute('href', s.href);
        rTitle.setAttribute('data-pt', s.title);
      }
    }

    function syncFallback(idx) {
      slideEls.forEach(function (el, i) {
        el.classList.toggle('is-on', i === idx);
      });
    }

    var gl = null, glProg = null, glReady = false, textures = [], imgDims = [], uLoc = {};
    var videoGlBlocked = [];
    var pointerX = 0.5, pointerY = 0.5, targetPX = 0.5, targetPY = 0.5, pointerVel = 0;

    if (rCanvas && !reduced && slides.length) {
      try {
        gl = rCanvas.getContext('webgl', { alpha: false, antialias: true, powerPreference: 'high-performance' })
          || rCanvas.getContext('experimental-webgl', { alpha: false });
      } catch (err) { gl = null; }
    }

    function refreshGlState() {
      var blocked = !!(videoGlBlocked[curIdx] || (isTransitioning && videoGlBlocked[nextIdx]));
      reel.classList.toggle('gl-on', !!(gl && glProg && glReady && !blocked));
    }

    if (gl) {
      var vsSrc = 'attribute vec2 aPos; varying vec2 vUv; void main(){ vUv = aPos * 0.5 + 0.5; vUv.y = 1.0 - vUv.y; gl_Position = vec4(aPos, 0.0, 1.0); }';
      var fsSrc = [
        'precision highp float;',
        'varying vec2 vUv;',
        'uniform sampler2D uTex0;',
        'uniform sampler2D uTex1;',
        'uniform vec2 uRes;',
        'uniform vec2 uImg0;',
        'uniform vec2 uImg1;',
        'uniform float uProg;',
        'uniform float uTime;',
        'uniform vec2 uMouse;',
        'uniform float uVel;',
        'vec2 coverUv(vec2 uv, vec2 res, vec2 img, float zoom, vec2 pan){',
        '  float rs = res.x / max(res.y, 1.0);',
        '  float ri = img.x / max(img.y, 1.0);',
        '  vec2 scale = rs > ri ? vec2(1.0, ri / rs) : vec2(rs / ri, 1.0);',
        '  vec2 c = (uv - 0.5) * scale / zoom + 0.5 + pan;',
        '  return clamp(c, 0.001, 0.999);',
        '}',
        'float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453123); }',
        'float noise(vec2 p){',
        '  vec2 i = floor(p), f = fract(p);',
        '  vec2 u = f*f*(3.0-2.0*f);',
        '  return mix(mix(hash(i), hash(i+vec2(1.,0.)), u.x), mix(hash(i+vec2(0.,1.)), hash(i+vec2(1.,1.)), u.x), u.y);',
        '}',
        'vec3 sampleChroma(sampler2D tex, vec2 uv, vec2 disp){',
        '  float r = texture2D(tex, clamp(uv + disp, 0.001, 0.999)).r;',
        '  float g = texture2D(tex, clamp(uv, 0.001, 0.999)).g;',
        '  float b = texture2D(tex, clamp(uv - disp, 0.001, 0.999)).b;',
        '  return vec3(r, g, b);',
        '}',
        'void main(){',
        '  vec2 d = vUv - uMouse;',
        '  float dist = length(vec2(d.x * (uRes.x / max(uRes.y, 1.0)), d.y));',
        '  float ripple = exp(-dist * 4.5) * uVel;',
        '  vec2 mOff = (uMouse - 0.5) * 0.015;',
        '  float n = noise(vUv * 5.0 + vec2(uTime * 0.12, -uTime * 0.08));',
        '  float wipe = smoothstep(0.0, 1.0, uProg);',
        '  float edge = vUv.x * 0.72 + vUv.y * 0.28 + (n - 0.5) * 0.22;',
        '  float sweep = wipe * 1.64 - 0.32;',
        '  float mask = uProg <= 0.001 ? 1.0 : (uProg >= 0.999 ? 0.0 : smoothstep(sweep - 0.14, sweep + 0.14, edge));',
        '  float wave = sin(wipe * 3.14159265);',
        '  vec2 distort = (d * ripple * 0.15) + vec2((n - 0.5) * 0.05 * wave, (n - 0.5) * 0.024 * wave);',
        '  float z0 = 1.015 + sin(uTime * 0.16) * 0.018 + wipe * 0.05;',
        '  float z1 = 1.065 - wipe * 0.045;',
        '  vec2 uv0 = coverUv(vUv, uRes, uImg0, z0, mOff) + distort;',
        '  vec2 uv1 = coverUv(vUv, uRes, uImg1, z1, mOff) - distort * 0.7;',
        '  vec2 chroma = vec2(0.01 * wave + ripple * 0.012, 0.003 * wave);',
        '  vec3 c0 = sampleChroma(uTex0, uv0, chroma);',
        '  vec3 c1 = sampleChroma(uTex1, uv1, chroma);',
        '  vec3 col = mix(c1, c0, mask);',
        '  float grain = (hash(vUv * uRes * 0.5 + fract(uTime) * 100.0) - 0.5) * 0.02;',
        '  gl_FragColor = vec4(col + grain, 1.0);',
        '}'
      ].join('\n');

      function compile(type, src) {
        var s = gl.createShader(type);
        gl.shaderSource(s, src);
        gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) return null;
        return s;
      }
      var vs = compile(gl.VERTEX_SHADER, vsSrc);
      var fs = compile(gl.FRAGMENT_SHADER, fsSrc);
      if (vs && fs) {
        glProg = gl.createProgram();
        gl.attachShader(glProg, vs);
        gl.attachShader(glProg, fs);
        gl.linkProgram(glProg);
        if (gl.getProgramParameter(glProg, gl.LINK_STATUS)) {
          gl.useProgram(glProg);
          var buf = gl.createBuffer();
          gl.bindBuffer(gl.ARRAY_BUFFER, buf);
          gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
          var aPos = gl.getAttribLocation(glProg, 'aPos');
          gl.enableVertexAttribArray(aPos);
          gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

          ['uTex0', 'uTex1', 'uRes', 'uImg0', 'uImg1', 'uProg', 'uTime', 'uMouse', 'uVel'].forEach(function (k) {
            uLoc[k] = gl.getUniformLocation(glProg, k);
          });

          slides.forEach(function (s, idx) {
            var tex = gl.createTexture();
            gl.bindTexture(gl.TEXTURE_2D, tex);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([14, 14, 14, 255]));
            textures[idx] = tex;
            imgDims[idx] = [1600, 900];
            videoGlBlocked[idx] = false;

            if (s.isVideo) {
              if (isCrossOriginSrc(s.src)) {
                videoGlBlocked[idx] = true;
              }
              if (s.poster && !isCrossOriginSrc(s.poster)) {
                var pIm = new Image();
                pIm.onload = function () {
                  gl.bindTexture(gl.TEXTURE_2D, tex);
                  try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, pIm); } catch (e) {}
                  imgDims[idx] = [pIm.naturalWidth || 1600, pIm.naturalHeight || 900];
                  if (idx === 0) { glReady = true; refreshGlState(); }
                };
                pIm.src = s.poster;
              }
              var onVidReady = function () {
                if (s.el.videoWidth && s.el.videoHeight) {
                  imgDims[idx] = [s.el.videoWidth, s.el.videoHeight];
                }
                if (idx === 0) { glReady = true; refreshGlState(); }
              };
              s.el.addEventListener('loadeddata', onVidReady);
              s.el.addEventListener('canplay', onVidReady);
              if (s.el.readyState >= 2) onVidReady();
            } else {
              var im = new Image();
              im.onload = function () {
                gl.bindTexture(gl.TEXTURE_2D, tex);
                gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
                imgDims[idx] = [im.naturalWidth || 1600, im.naturalHeight || 900];
                if (idx === 0) { glReady = true; refreshGlState(); }
              };
              im.src = s.src;
            }
          });

          function resizeGL() {
            var dpr = Math.min(window.devicePixelRatio || 1, 1.75);
            var w = Math.max(1, Math.round(reel.clientWidth * dpr));
            var h = Math.max(1, Math.round(reel.clientHeight * dpr));
            if (rCanvas.width !== w || rCanvas.height !== h) {
              rCanvas.width = w;
              rCanvas.height = h;
              gl.viewport(0, 0, w, h);
            }
          }
          window.addEventListener('resize', resizeGL);
          resizeGL();

          reel.addEventListener('pointermove', function (e) {
            var r = reel.getBoundingClientRect();
            var nx = (e.clientX - r.left) / Math.max(r.width, 1);
            var ny = (e.clientY - r.top) / Math.max(r.height, 1);
            var dx = nx - targetPX, dy = ny - targetPY;
            pointerVel = Math.min(1.0, pointerVel + Math.hypot(dx, dy) * 5.0);
            targetPX = nx;
            targetPY = ny;
          }, { passive: true });
        } else { gl = null; }
      } else { gl = null; }
    }

    function goSlide(target) {
      if (!slides.length) return;
      var idx = (target + slides.length) % slides.length;
      if (idx === curIdx && !isTransitioning) return;
      nextIdx = idx;
      isTransitioning = true;
      transStart = performance.now();
      slideStart = transStart;
      savedProgress = 0;
      if (slides[idx].isVideo && slides[idx].el.readyState >= 1) {
        try { slides[idx].el.currentTime = 0; } catch (e) {}
      }
      applySlideText(slides[idx]);
      syncFallback(idx);
      syncMediaPlayback();
      refreshGlState();
      if (!gl) {
        curIdx = idx;
        isTransitioning = false;
        syncMediaPlayback();
      }
    }

    var savedProgress = 0;
    function togglePause() {
      isPaused = !isPaused;
      reel.classList.toggle('is-paused', isPaused);
      if (cur) cur.classList.toggle('is-paused', isPaused);
      var dur = getSlideDuration(isTransitioning ? nextIdx : curIdx);
      if (!isPaused) slideStart = performance.now() - (savedProgress * dur);
      syncMediaPlayback();
    }

    if (rToggle) {
      rToggle.addEventListener('click', function (e) {
        e.stopPropagation();
        togglePause();
      });
    }
    reel.addEventListener('click', function (e) {
      if (e.target.closest('.reel-ui') || e.target.closest('a') || e.target.closest('button')) return;
      togglePause();
    });

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        inView = entries[0].isIntersecting;
        syncMediaPlayback();
      }, { threshold: 0.02 }).observe(reel);
    }
    document.addEventListener('visibilitychange', syncMediaPlayback);

    applySlideText(slides[0]);
    syncFallback(0);
    syncMediaPlayback();

    function syncVideoTexture(idx) {
      var s = slides[idx];
      if (!s || !s.isVideo || videoGlBlocked[idx] || s.el.readyState < 2) return;
      try {
        gl.bindTexture(gl.TEXTURE_2D, textures[idx]);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, s.el);
        if (s.el.videoWidth && s.el.videoHeight) {
          imgDims[idx] = [s.el.videoWidth, s.el.videoHeight];
        }
      } catch (e) {
        videoGlBlocked[idx] = true;
        refreshGlState();
      }
    }

    (function reelLoop(now) {
      requestAnimationFrame(reelLoop);
      if (document.hidden || !inView || !slides.length) return;

      var activeIdx = isTransitioning ? nextIdx : curIdx;
      var curDur = getSlideDuration(activeIdx);
      var elapsed = isPaused ? savedProgress * curDur : (now - slideStart);
      var p = Math.min(1, Math.max(0, elapsed / curDur));
      if (!isPaused) savedProgress = p;

      bars.forEach(function (b, i) {
        b.btn.classList.toggle('is-past', i < activeIdx);
        b.fill.style.transform = i === activeIdx ? 'scaleX(' + p.toFixed(4) + ')' : (i < activeIdx ? 'scaleX(1)' : 'scaleX(0)');
      });

      if (!isPaused && !isTransitioning && p >= 1 && slides.length > 1) {
        goSlide(curIdx + 1);
      }

      if (gl && glProg) {
        var transP = 0;
        if (isTransitioning) {
          transP = Math.min(1, (now - transStart) / TRANS_MS);
          if (transP >= 1) {
            curIdx = nextIdx;
            isTransitioning = false;
            transP = 0;
            syncMediaPlayback();
            refreshGlState();
          }
        }
        var blocked = videoGlBlocked[curIdx] || (isTransitioning && videoGlBlocked[nextIdx]);
        if (!blocked) {
          syncVideoTexture(curIdx);
          if (isTransitioning) syncVideoTexture(nextIdx);
          pointerX += (targetPX - pointerX) * 0.08;
          pointerY += (targetPY - pointerY) * 0.08;
          pointerVel *= 0.92;

          gl.activeTexture(gl.TEXTURE0);
          gl.bindTexture(gl.TEXTURE_2D, textures[curIdx]);
          gl.uniform1i(uLoc.uTex0, 0);

          gl.activeTexture(gl.TEXTURE1);
          gl.bindTexture(gl.TEXTURE_2D, textures[nextIdx]);
          gl.uniform1i(uLoc.uTex1, 1);

          gl.uniform2f(uLoc.uRes, rCanvas.width, rCanvas.height);
          gl.uniform2f(uLoc.uImg0, imgDims[curIdx][0], imgDims[curIdx][1]);
          gl.uniform2f(uLoc.uImg1, imgDims[nextIdx][0], imgDims[nextIdx][1]);
          gl.uniform1f(uLoc.uProg, transP);
          gl.uniform1f(uLoc.uTime, now * 0.001);
          gl.uniform2f(uLoc.uMouse, pointerX, pointerY);
          gl.uniform1f(uLoc.uVel, pointerVel);
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        }
      }
    })(performance.now());
  }

  /* ------------------------------------------------------------------------
     Horizontal Scroll-Pinned Lettering Gallery (.hs on /works)
     ------------------------------------------------------------------------ */
  var hs = document.querySelector('[data-hs]');
  var hsTrack = hs ? hs.querySelector('.hs-track') : null;
  var hsFill = hs ? hs.querySelector('.hs-progress i') : null;
  var hsNum = hs ? hs.querySelector('[data-hs-num]') : null;
  var hsItems = hs ? Array.prototype.slice.call(hs.querySelectorAll('.hs-item')) : [];
  var hsDist = 0, hsCurr = 0, hsTarget = 0;

  function sizeHS() {
    if (!hs || !hsTrack) return;
    if (window.innerWidth <= 767) {
      hs.style.height = '';
      hsTrack.style.transform = '';
      return;
    }
    var dist = Math.max(0, hsTrack.scrollWidth - window.innerWidth + 40);
    hsDist = dist;
    hs.style.height = (window.innerHeight + dist) + 'px';
  }
  if (hs && hsTrack) {
    window.addEventListener('resize', sizeHS);
    window.addEventListener('load', sizeHS);
    if ('ResizeObserver' in window) {
      new ResizeObserver(sizeHS).observe(hsTrack);
    }
    hsItems.forEach(function (btn) {
      var im = btn.querySelector('img');
      if (im && !im.complete) im.addEventListener('load', sizeHS);
    });
    sizeHS();
  }

  /* ------------------------------------------------------------------------
     Unified Scroll Physics Loop
     ------------------------------------------------------------------------ */
  var pcMediaImgs = Array.prototype.slice.call(document.querySelectorAll('.pc-media img'));

  function scrollLoop() {
    var vh = window.innerHeight || 800;
    if (revealTargets.length) triggerVisibleReveals();

    for (var s = 0; s < scrubEls.length; s++) {
      var item = scrubEls[s];
      var rect = item.el.getBoundingClientRect();
      var prog = Math.min(1, Math.max(0, (vh * 0.88 - rect.top) / Math.max(rect.height + vh * 0.2, 1)));
      var lit = Math.floor(prog * item.words.length);
      for (var w = 0; w < item.words.length; w++) {
        item.words[w].classList.toggle('on', w <= lit);
      }
    }

    if (!reduced && window.innerWidth > 767) {
      for (var i = 0; i < pcMediaImgs.length; i++) {
        var img = pcMediaImgs[i];
        var box = img.parentElement.getBoundingClientRect();
        if (box.bottom < -80 || box.top > vh + 80) continue;
        var norm = ((box.top + box.height * 0.5) / vh - 0.5) * -10;
        img.style.setProperty('--py', norm.toFixed(1) + 'px');
      }
    }

    if (hs && hsTrack && window.innerWidth > 767 && hsDist > 0) {
      var hr = hs.getBoundingClientRect();
      var maxScroll = hs.offsetHeight - vh;
      var hp = maxScroll > 0 ? Math.min(1, Math.max(0, -hr.top / maxScroll)) : 0;
      hsTarget = hp * hsDist;
      hsCurr += (hsTarget - hsCurr) * (reduced ? 1 : 0.14);
      hsTrack.style.transform = 'translate3d(' + (-hsCurr).toFixed(2) + 'px,0,0)';
      if (hsFill) hsFill.style.transform = 'scaleX(' + (hsDist ? (hsCurr / hsDist) : 0).toFixed(4) + ')';
      if (hsNum && hsItems.length) {
        var curItem = Math.min(hsItems.length, Math.max(1, Math.round((hsCurr / Math.max(hsDist, 1)) * (hsItems.length - 1)) + 1));
        hsNum.textContent = (curItem < 10 ? '0' : '') + curItem;
      }
    }

    requestAnimationFrame(scrollLoop);
  }
  requestAnimationFrame(scrollLoop);

  /* ------------------------------------------------------------------------
     Sticky-Frame Swap Lists (/about, /services, /faq)
     ------------------------------------------------------------------------ */
  document.querySelectorAll('[data-split-list]').forEach(function (group) {
    var rows = Array.prototype.slice.call(group.querySelectorAll('.row'));
    var frames = Array.prototype.slice.call(group.querySelectorAll('.split-frame img'));
    var tag = group.querySelector('.split-frame-tag');

    function activate(row, toggleIfOpen) {
      var idx = row.getAttribute('data-idx');
      var wasActive = row.classList.contains('is-active');
      if (toggleIfOpen && wasActive && group.hasAttribute('data-collapsible')) {
        row.classList.remove('is-active');
        var btn0 = row.querySelector('.row-btn');
        if (btn0) btn0.setAttribute('aria-expanded', 'false');
        return;
      }
      rows.forEach(function (r) {
        var match = r === row;
        r.classList.toggle('is-active', match);
        var b = r.querySelector('.row-btn');
        if (b) b.setAttribute('aria-expanded', match ? 'true' : 'false');
      });
      if (idx && frames.length) {
        frames.forEach(function (im) {
          im.classList.toggle('is-on', im.getAttribute('data-idx') === idx);
        });
      }
      if (tag && row.getAttribute('data-tag')) {
        tag.textContent = row.getAttribute('data-tag');
      }
    }

    rows.forEach(function (row) {
      var btn = row.querySelector('.row-btn');
      if (!btn) return;
      btn.addEventListener('mouseenter', function () {
        if (window.innerWidth > 767 && !group.hasAttribute('data-click-only')) {
          activate(row, false);
        }
      });
      btn.addEventListener('click', function () {
        activate(row, true);
      });
    });
  });

  /* ------------------------------------------------------------------------
     Case Study "View More" Masked Summary Toggle
     ------------------------------------------------------------------------ */
  document.querySelectorAll('[data-more-btn]').forEach(function (btn) {
    var summary = btn.parentElement.querySelector('.cs-summary');
    if (!summary) return;
    btn.addEventListener('click', function () {
      var open = summary.classList.toggle('is-open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      btn.textContent = open ? 'Close' : 'View More';
    });
  });

  /* ------------------------------------------------------------------------
     Works Category Filter
     ------------------------------------------------------------------------ */
  var filterBar = document.querySelector('[data-filter]');
  var bento = document.querySelector('.bento');
  if (filterBar && bento) {
    var fBtns = Array.prototype.slice.call(filterBar.querySelectorAll('button[data-cat]'));
    var cards = Array.prototype.slice.call(bento.querySelectorAll('.pc[data-cat]'));
    fBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var cat = btn.getAttribute('data-cat');
        fBtns.forEach(function (b) { b.classList.toggle('is-on', b === btn); });
        bento.classList.toggle('is-filtered', cat !== 'all');
        cards.forEach(function (c) {
          var cats = (c.getAttribute('data-cat') || '').split(/\s+/);
          var show = cat === 'all' || cats.indexOf(cat) !== -1;
          c.hidden = !show;
          if (show) c.classList.add('is-in');
        });
        sizeHS();
      });
    });
  }

  /* ------------------------------------------------------------------------
     One-Click Copy Buttons
     ------------------------------------------------------------------------ */
  document.querySelectorAll('[data-copy]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var text = btn.getAttribute('data-copy');
      var badge = btn.querySelector('small');
      var done = function () {
        btn.classList.add('is-copied');
        if (badge) badge.textContent = 'COPIED';
        setTimeout(function () {
          btn.classList.remove('is-copied');
          if (badge) badge.textContent = 'COPY';
        }, 1800);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done).catch(done);
      } else {
        done();
      }
    });
  });

  /* ------------------------------------------------------------------------
     Multi-Slide Deck Lightbox & Case Study Zoom Viewer (.lb)
     ------------------------------------------------------------------------ */
  var lb = document.createElement('div');
  lb.className = 'lb';
  lb.setAttribute('role', 'dialog');
  lb.setAttribute('aria-modal', 'true');
  lb.setAttribute('aria-hidden', 'true');
  lb.innerHTML = [
    '<div class="lb-top">',
      '<div class="lb-title"><b></b><small></small></div>',
      '<div class="lb-right">',
        '<span class="lb-count"><b class="lb-cur">01</b> / <span class="lb-tot">01</span></span>',
        '<button type="button" class="lb-close" aria-label="关闭画册">关闭 ESC</button>',
      '</div>',
    '</div>',
    '<div class="lb-stage">',
      '<button type="button" class="lb-nav lb-prev" aria-label="上一张">←</button>',
      '<img src="" alt="" />',
      '<button type="button" class="lb-nav lb-next" aria-label="下一张">→</button>',
    '</div>',
    '<div class="lb-thumbs"></div>'
  ].join('');
  document.body.appendChild(lb);

  var lbTitle = lb.querySelector('.lb-title b');
  var lbMeta = lb.querySelector('.lb-title small');
  var lbCur = lb.querySelector('.lb-cur');
  var lbTot = lb.querySelector('.lb-tot');
  var lbImg = lb.querySelector('.lb-stage img');
  var lbThumbs = lb.querySelector('.lb-thumbs');
  var lbSlides = [];
  var lbIdx = 0;

  function pad2(n) { return n < 10 ? '0' + n : String(n); }

  function showLbSlide(i, dir) {
    if (!lbSlides.length) return;
    lbIdx = (i + lbSlides.length) % lbSlides.length;
    var slide = lbSlides[lbIdx];
    lb.style.setProperty('--dir', dir || 1);
    lbImg.classList.add('is-swap');
    setTimeout(function () {
      lbImg.src = slide.src;
      lbImg.alt = slide.alt || '';
      if (slide.caption && lbMeta) lbMeta.textContent = slide.caption;
      lbImg.onload = function () { lbImg.classList.remove('is-swap'); };
      setTimeout(function () { lbImg.classList.remove('is-swap'); }, 80);
    }, 100);

    lbCur.textContent = pad2(lbIdx + 1);
    Array.prototype.forEach.call(lbThumbs.children, function (btn, idx) {
      btn.classList.toggle('is-on', idx === lbIdx);
      if (idx === lbIdx && btn.scrollIntoView) {
        btn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
      }
    });

    [-1, 1].forEach(function (offset) {
      var nIdx = (lbIdx + offset + lbSlides.length) % lbSlides.length;
      var pre = new Image();
      pre.src = lbSlides[nIdx].src;
    });
  }

  function openLightbox(title, meta, slides, startIdx, originImg) {
    if (!slides || !slides.length) return;
    lbSlides = slides;
    lbTitle.textContent = title;
    lbMeta.textContent = meta || '';
    lbTot.textContent = pad2(slides.length);

    lbThumbs.innerHTML = '';
    slides.forEach(function (s, idx) {
      var b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('aria-label', '第 ' + (idx + 1) + ' 张');
      var im = document.createElement('img');
      im.src = s.src;
      im.alt = '';
      im.loading = 'lazy';
      b.appendChild(im);
      b.addEventListener('click', function () { showLbSlide(idx, idx > lbIdx ? 1 : -1); });
      lbThumbs.appendChild(b);
    });

    lbIdx = startIdx || 0;
    lbImg.src = slides[lbIdx].src;
    lbImg.alt = slides[lbIdx].alt || title;
    if (slides[lbIdx].caption && lbMeta) lbMeta.textContent = slides[lbIdx].caption;
    lbCur.textContent = pad2(lbIdx + 1);
    if (lbThumbs.children[lbIdx]) lbThumbs.children[lbIdx].classList.add('is-on');

    if (originImg && !reduced) {
      var r = originImg.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        var fly = document.createElement('img');
        fly.src = originImg.currentSrc || originImg.src;
        fly.className = 'lb-fly';
        fly.style.left = r.left + 'px';
        fly.style.top = r.top + 'px';
        fly.style.width = r.width + 'px';
        fly.style.height = r.height + 'px';
        document.body.appendChild(fly);
        fly.getBoundingClientRect();
        var vw = window.innerWidth, vh = window.innerHeight;
        var tw = Math.min(vw * 0.84, 1280), th = vh * 0.72;
        fly.style.left = ((vw - tw) / 2) + 'px';
        fly.style.top = ((vh - th) / 2) + 'px';
        fly.style.width = tw + 'px';
        fly.style.height = th + 'px';
        fly.style.opacity = '0';
        setTimeout(function () { if (fly.parentNode) fly.parentNode.removeChild(fly); }, 720);
      }
    }

    lb.classList.add('is-open');
    docEl.classList.add('lb-open');
    lb.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  function closeLightbox() {
    lb.classList.remove('is-open');
    docEl.classList.remove('lb-open');
    lb.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  lb.querySelector('.lb-close').addEventListener('click', closeLightbox);
  lb.querySelector('.lb-prev').addEventListener('click', function () { showLbSlide(lbIdx - 1, -1); });
  lb.querySelector('.lb-next').addEventListener('click', function () { showLbSlide(lbIdx + 1, 1); });
  lb.querySelector('.lb-stage').addEventListener('click', function (e) {
    if (e.target === e.currentTarget) closeLightbox();
  });

  var sx = 0;
  lb.querySelector('.lb-stage').addEventListener('touchstart', function (e) {
    if (e.touches[0]) sx = e.touches[0].clientX;
  }, { passive: true });
  lb.querySelector('.lb-stage').addEventListener('touchend', function (e) {
    if (!e.changedTouches[0]) return;
    var dx = e.changedTouches[0].clientX - sx;
    if (Math.abs(dx) > 45) showLbSlide(lbIdx + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
  });

  document.addEventListener('keydown', function (e) {
    if (lb.classList.contains('is-open')) {
      if (e.key === 'Escape') closeLightbox();
      if (e.key === 'ArrowLeft') showLbSlide(lbIdx - 1, -1);
      if (e.key === 'ArrowRight') showLbSlide(lbIdx + 1, 1);
    } else if (menu && menu.classList.contains('is-open') && e.key === 'Escape') {
      setMenu(false);
    }
  });

  document.addEventListener('click', function (e) {
    var trig = e.target.closest('[data-deck]');
    if (!trig) return;
    var key = trig.getAttribute('data-deck');
    e.preventDefault();
    var start = parseInt(trig.getAttribute('data-start') || '0', 10) || 0;
    var origin = trig.querySelector('img');
    loadDecks().then(function (decksMap) {
      var deck = decksMap && decksMap[key];
      if (!deck) return;
      var slides = deck.slides.map(function (s, i) {
        return { src: s, alt: deck.title + ' · 第 ' + (i + 1) + ' 帧' };
      });
      openLightbox(deck.title, deck.meta, slides, start, origin);
    });
  });

  document.addEventListener('click', function (e) {
    var trig = e.target.closest('[data-zoom]');
    if (!trig) return;
    e.preventDefault();
    var grp = trig.getAttribute('data-zoom-group') || 'case';
    var groupBtns = Array.prototype.slice.call(document.querySelectorAll('[data-zoom][data-zoom-group="' + grp + '"]'));
    if (!groupBtns.length) groupBtns = [trig];
    var slides = groupBtns.map(function (b) {
      var im = b.querySelector('img');
      return {
        src: b.getAttribute('data-zoom-src') || (im ? im.getAttribute('src') : ''),
        alt: im ? im.getAttribute('alt') : '',
        caption: b.getAttribute('data-zoom-caption') || ''
      };
    });
    var start = Math.max(0, groupBtns.indexOf(trig));
    var title = trig.getAttribute('data-zoom-title') || document.title;
    openLightbox(title, slides[start].caption, slides, start, trig.querySelector('img'));
  });
  }
})();
