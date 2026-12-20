/* ==========================================================================
   造物设 · ZAOWU DESIGN — Interactive Studio Engine
   WebGL2/1 chromatic showreel, spring cursor, inertial scroll, sticky lists,
   scroll-pinned lettering gallery, deck lightbox & page transitions.
   ========================================================================== */
(function () {
  'use strict';

  var docEl = document.documentElement;
  var ROOT = docEl.getAttribute('data-root') || '';
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var canHover = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* ------------------------------------------------------------------------
     Complete Multi-Slide Project & Specimen Registry (All 15 Works + Types)
     ------------------------------------------------------------------------ */
  function seq(prefix, count, ext) {
    var out = [];
    for (var i = 1; i <= count; i++) {
      out.push(ROOT + prefix + (i < 10 ? '0' + i : String(i)) + '.' + (ext || 'jpg'));
    }
    return out;
  }
  function plainSeq(prefix, count, ext) {
    var out = [];
    for (var i = 1; i <= count; i++) {
      out.push(ROOT + prefix + i + '.' + (ext || 'png'));
    }
    return out;
  }

  var DECKS = {
    'dao-cheng': {
      title: '稻成酸菜鱼 · dab-pa 品牌重塑全案',
      meta: '餐饮连锁 · 字标 / IP 小白 / 色彩 / VI 与门店空间 · 13P',
      slides: seq('assets/img/case/dao-cheng/', 13)
    },
    'kong-bei-ji-hua': {
      title: '空杯计划 · 校园快咖啡品牌视觉',
      meta: '茶饮咖啡 · 空杯负空间符号 / 包材 / 门店导视 · 13P',
      slides: seq('assets/img/case/kong-bei-ji-hua/', 13)
    },
    'broadway-town': {
      title: '百老汇小镇 · 城市艺术型生活区提案',
      meta: '商业空间 · 三套视觉方向 / 城堡与B标 / 户外导视 · 15P',
      slides: seq('assets/img/case/broadway-town/', 15)
    },
    'lan-xiang-ji': {
      title: '兰香记 · 新式面馆双稿品牌全案',
      meta: '正餐面馆 · 书法字标 / 人物与山水插画 / 物料 · 15P',
      slides: seq('assets/img/case/lan-xiang-ji/', 15)
    },
    'muse-cup': {
      title: '灵感杯子 Muse Cup · 潮艺咖啡视觉',
      meta: '咖啡店 · 调色盘杯子 IP / 字体 / 包装与周边 · 16P',
      slides: seq('assets/img/case/muse-cup/', 16)
    },
    'niu-xiao-ya': {
      title: '牛小丫 · 潮汕鲜牛肉火锅全案',
      meta: '火锅连锁 · 网格牛头图腾 / 门头与包装系统 · 16P',
      slides: seq('assets/img/case/niu-xiao-ya/', 16)
    },
    'long-zun-xuan': {
      title: '龙尊轩 · 宋式极简 × 粤派精奢食礼',
      meta: '高端粤菜 · 品牌识别 / 窗棂纹样 / 瓷器海报 · 6P',
      slides: seq('../assets/works/long-zun-xuan/', 6)
    },
    'long-mian-guan': {
      title: '龙面馆 · 香港鲜熬私房面全案',
      meta: '面食连锁 · 定制篆意字标 / 菜单与碗碟 · 6P',
      slides: seq('../assets/works/long-mian-guan/', 5).concat([ROOT + 'assets/img/brands/long-mian-guan-type.jpg'])
    },
    'liu-fang-cha-she': {
      title: '留芳茶社 · 泰州早茶文化茶叙空间',
      meta: '新中式茶社 · 茶礼盒 / 印章识别系统 · 6P',
      slides: seq('../assets/works/liu-fang-cha-she/', 5).concat([ROOT + 'assets/img/brands/liu-fang.jpg'])
    },
    'gala': {
      title: 'Gála Yogurt · 面向 Z 世代的希腊酸奶',
      meta: '新式茶饮 · 莫兰迪与荧光撞色 / 杯体全案 · 32P',
      slides: [ROOT + 'assets/img/brands/gala.jpg'].concat(seq('../job/g/gala/', 31))
    },
    'hera': {
      title: 'HERA 赫她 · 「水核力场」科技美肤中心',
      meta: '美业护肤 · 品牌视觉识别 / 空间导视与手册 · 41P',
      slides: [ROOT + 'assets/img/brands/hera.jpg'].concat(seq('../job/g/hera/', 40))
    },
    'muman': {
      title: 'Muman Moment · 慕漫咖啡烘焙生活方式',
      meta: '咖啡烘焙 · 蜗牛可颂与街头门头 / 延展全案 · 20P',
      slides: [ROOT + '../job/w-muman-moment-1.jpg'].concat(seq('../job/g/muman/', 19))
    },
    'ben-xiao-liu': {
      title: '笨小六 · 下饭湘菜国风 IP 与 3D 门头',
      meta: '餐饮连锁 · 原创 IP 建模 / 门头与堂食空间 · 4P',
      slides: [
        ROOT + 'assets/img/brands/ben-xiao-liu.jpg',
        ROOT + 'assets/img/brands/ben-xiao-liu-3d.jpg',
        ROOT + '../job/w-ben-xiao-liu-1.jpg',
        ROOT + '../job/w-ben-xiao-liu-2.jpg'
      ]
    },
    'mei-wei': {
      title: '美味美锅 · 川香锅图腾与熊猫 IP 包装',
      meta: '餐饮 / 零食 · 山水图腾 / 熊猫 IP / 印章 · 1P',
      slides: [ROOT + 'assets/img/brands/mei-wei-mei-guo.jpg']
    },
    'ye-zhi-qing': {
      title: '椰知卿 & 原创商业绘本 · 自然美学食研所',
      meta: '茶饮礼盒 & 原创商业绘本插画 · 2P',
      slides: [ROOT + 'assets/img/brands/ye-zhi-qing.jpg', ROOT + 'assets/img/brands/illustration.jpg']
    },
    'fonts': {
      title: '商业原创字形标本库 · CUSTOM LETTERING',
      meta: '原创商业标准字与标题字形设计 · 18P',
      slides: plainSeq('assets/fonts-work/', 18, 'png')
    },
    'marks': {
      title: '品牌标志印记集 · SELECTED MARKS',
      meta: '造物设历年主导商业品牌核心标志 · 16P',
      slides: [
        'daocheng', 'kongbei', 'broadway-town', 'broadway-castle',
        'broadway-b', 'lanxiangji-a', 'lanxiangji-b', 'musecup',
        'niuxiaoya', 'niuxiaoya-bull', 'longzunxuan', 'longmianguan',
        'liufang', 'meiwei-mountain', 'meiwei-panda', 'meiwei-seal'
      ].map(function (n) { return ROOT + 'assets/logos/' + n + '.png'; })
    }
  };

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
        }, 950);
      });
    });
  }

  if (pl && docEl.classList.contains('first')) {
    var numEl = pl.querySelector('.pl-num');
    var barEl = pl.querySelector('.pl-bar');
    var pct = 0;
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
        }, 1150);
      }, 180);
    }

    function tickPreloader(now) {
      if (finished) return;
      var t = Math.min(1, (now - startT) / 920);
      var eased = 1 - Math.pow(1 - t, 3);
      pct = Math.round(eased * 100);
      if (numEl) numEl.textContent = (pct < 10 ? '00' : pct < 100 ? '0' : '') + pct + '%';
      if (barEl) barEl.style.transform = 'scaleX(' + eased.toFixed(4) + ')';
      if (t < 1) {
        requestAnimationFrame(tickPreloader);
      } else {
        finishPreloader();
      }
    }
    requestAnimationFrame(tickPreloader);
    setTimeout(finishPreloader, 1600);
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
    }, reduced ? 20 : 620);
  });

  /* ------------------------------------------------------------------------
     Header Solid/Hide & Live Shanghai Clock & Mobile Overlay Menu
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

  var clockEls = document.querySelectorAll('[data-clock]');
  if (clockEls.length) {
    var drawClock = function () {
      try {
        var fmt = new Intl.DateTimeFormat('en-GB', {
          timeZone: 'Asia/Shanghai',
          hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
        }).format(new Date());
        clockEls.forEach(function (el) { el.textContent = 'SH ' + fmt; });
      } catch (e) {}
    };
    drawClock();
    setInterval(drawClock, 1000);
  }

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
     Split Text Helper
     ------------------------------------------------------------------------ */
  function splitEl(el, text) {
    if (!el) return;
    var str = typeof text === 'string' ? text : el.textContent.trim();
    el.classList.add('split-t');
    el.innerHTML = '';
    var idx = 0;
    for (var i = 0; i < str.length; i++) {
      var ch = str.charAt(i);
      if (ch === ' ') {
        el.appendChild(document.createTextNode(' '));
      } else {
        var outer = document.createElement('span');
        outer.className = 'ch';
        var inner = document.createElement('span');
        inner.textContent = ch;
        inner.style.setProperty('--i', idx++);
        outer.appendChild(inner);
        el.appendChild(outer);
      }
    }
  }
  document.querySelectorAll('[data-split]').forEach(function (el) {
    splitEl(el);
  });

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
        // Split Chinese per-char / English per-word cleanly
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
    var dur = 1200;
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
      if (r.top < vh * 1.04 && r.bottom > -40) {
        el.classList.add('is-in');
        revealTargets.splice(i, 1);
      }
    }
    countTargets.forEach(function (el) {
      if (el.dataset.counted) return;
      var r = el.getBoundingClientRect();
      if (r.top < vh * 1.04) animateCount(el);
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
    }, { rootMargin: '80px 0px -10px 0px', threshold: 0.01 });

    revealTargets.forEach(function (el) { io.observe(el); });
    countTargets.forEach(function (el) { io.observe(el); });
  } else {
    revealTargets.forEach(function (el) { el.classList.add('is-in'); });
    countTargets.forEach(animateCount);
  }
  triggerVisibleReveals();

  // Case study hero slow settle
  var chHero = document.querySelector('.ch-hero');
  if (chHero) {
    requestAnimationFrame(function () { chHero.classList.add('is-in'); });
  }

  /* ------------------------------------------------------------------------
     Custom Spring Cursor & Magnetic Buttons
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
      var onReel = target.closest('.reel') && !target.closest('.reel-title, .reel-actions, .reel-bars, .reel-toggle');
      var onLink = target.closest('a, button, [role="button"], .row-btn');

      cur.classList.remove('is-label', 'is-reel', 'is-link');
      if (labelHost) {
        cur.classList.add('is-label');
        if (curLabel) curLabel.textContent = labelHost.getAttribute('data-cursor') || 'VIEW ↗';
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
      cx += (tx - cx) * 0.2;
      cy += (ty - cy) * 0.2;
      cur.style.transform = 'translate3d(' + cx.toFixed(1) + 'px,' + cy.toFixed(1) + 'px,0)';
      requestAnimationFrame(cursorLoop);
    })();

    // Magnetic elements
    document.querySelectorAll('[data-mag]').forEach(function (el) {
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        var dx = (e.clientX - (r.left + r.width / 2)) * 0.26;
        var dy = (e.clientY - (r.top + r.height / 2)) * 0.26;
        el.style.transform = 'translate3d(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px,0)';
      });
      el.addEventListener('pointerleave', function () {
        el.style.transform = '';
      });
    });
  }

  /* ------------------------------------------------------------------------
     WebGL Hero Shader Showreel (Liquid Chromatic Prism Wipe + Parallax)
     ------------------------------------------------------------------------ */
  var reel = document.querySelector('[data-reel]');
  if (reel) {
    var slideEls = Array.prototype.slice.call(reel.querySelectorAll('.reel-slide'));
    var slides = slideEls.map(function (s, idx) {
      return {
        src: s.getAttribute('src'),
        title: s.getAttribute('data-title') || '',
        sub: s.getAttribute('data-sub') || '',
        cat: s.getAttribute('data-cat') || '',
        year: s.getAttribute('data-year') || '',
        href: s.getAttribute('data-href') || 'works/index.html',
        deck: s.getAttribute('data-deck') || '',
        num: (idx + 1 < 10 ? '0' : '') + (idx + 1) + ' / 0' + slideEls.length
      };
    });

    var rCanvas = reel.querySelector('.reel-gl');
    var rTitle = reel.querySelector('[data-reel-title]');
    var rSub = reel.querySelector('[data-reel-sub]');
    var rNum = reel.querySelector('[data-reel-num]');
    var rCat = reel.querySelector('[data-reel-cat]');
    var rYear = reel.querySelector('[data-reel-year]');
    var rDeckBtn = reel.querySelector('[data-reel-deck]');
    var rCaseBtn = reel.querySelector('[data-reel-case]');
    var rBarsWrap = reel.querySelector('.reel-bars');
    var rToggle = reel.querySelector('[data-reel-toggle]');

    var curIdx = 0;
    var nextIdx = 0;
    var isPaused = false;
    var DURATION = 5600;
    var TRANS_MS = 1050;
    var slideStart = performance.now();
    var transStart = 0;
    var isTransitioning = false;
    var bars = [];
    var inView = true;

    if (rBarsWrap) {
      slides.forEach(function (_, i) {
        var b = document.createElement('button');
        b.type = 'button';
        b.setAttribute('aria-label', '切换到第 ' + (i + 1) + ' 个精选案例');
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
      if (rNum) rNum.textContent = s.num;
      if (rCat) rCat.textContent = s.cat;
      if (rYear) rYear.textContent = s.year;
      if (rSub) rSub.textContent = s.sub;
      if (rCaseBtn) rCaseBtn.setAttribute('href', s.href);
      if (rTitle) {
        rTitle.classList.remove('is-in');
        rTitle.setAttribute('href', s.href);
        splitEl(rTitle, s.title);
        void rTitle.offsetWidth;
        rTitle.classList.add('is-in');
      }
      if (rDeckBtn) rDeckBtn.setAttribute('data-deck', s.deck);
    }

    // Fallback image switcher
    function syncFallback(idx) {
      slideEls.forEach(function (img, i) {
        img.classList.toggle('is-on', i === idx);
      });
    }

    // WebGL setup
    var gl = null, glProg = null, textures = [], imgDims = [], uLoc = {};
    var pointerX = 0.5, pointerY = 0.5, targetPX = 0.5, targetPY = 0.5, pointerVel = 0;

    if (rCanvas && !reduced) {
      try {
        gl = rCanvas.getContext('webgl', { alpha: false, antialias: true, powerPreference: 'high-performance' })
          || rCanvas.getContext('experimental-webgl', { alpha: false });
      } catch (err) { gl = null; }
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
        '  vec2 mOff = (uMouse - 0.5) * 0.018;',
        '  float n = noise(vUv * 5.0 + vec2(uTime * 0.14, -uTime * 0.09));',
        '  float wipe = smoothstep(0.0, 1.0, uProg);',
        '  float edge = vUv.x * 0.72 + vUv.y * 0.28 + (n - 0.5) * 0.22;',
        '  float sweep = wipe * 1.64 - 0.32;',
        '  float mask = uProg <= 0.001 ? 1.0 : (uProg >= 0.999 ? 0.0 : smoothstep(sweep - 0.14, sweep + 0.14, edge));',
        '  float wave = sin(wipe * 3.14159265);',
        '  vec2 distort = (d * ripple * 0.16) + vec2((n - 0.5) * 0.055 * wave, (n - 0.5) * 0.025 * wave);',
        '  float z0 = 1.02 + sin(uTime * 0.18) * 0.02 + wipe * 0.06;',
        '  float z1 = 1.08 - wipe * 0.05;',
        '  vec2 uv0 = coverUv(vUv, uRes, uImg0, z0, mOff) + distort;',
        '  vec2 uv1 = coverUv(vUv, uRes, uImg1, z1, mOff) - distort * 0.7;',
        '  vec2 chroma = vec2(0.011 * wave + ripple * 0.014, 0.004 * wave);',
        '  vec3 c0 = sampleChroma(uTex0, uv0, chroma);',
        '  vec3 c1 = sampleChroma(uTex1, uv1, chroma);',
        '  vec3 col = mix(c1, c0, mask);',
        '  float grain = (hash(vUv * uRes * 0.5 + fract(uTime) * 100.0) - 0.5) * 0.025;',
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

            var im = new Image();
            im.onload = function () {
              gl.bindTexture(gl.TEXTURE_2D, tex);
              gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
              imgDims[idx] = [im.naturalWidth || 1600, im.naturalHeight || 900];
              if (idx === 0) reel.classList.add('gl-on');
            };
            im.src = s.src;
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
        } else {
          gl = null;
        }
      } else {
        gl = null;
      }
    }

    function goSlide(target) {
      var idx = (target + slides.length) % slides.length;
      if (idx === curIdx && !isTransitioning) return;
      nextIdx = idx;
      isTransitioning = true;
      transStart = performance.now();
      slideStart = transStart;
      applySlideText(slides[idx]);
      syncFallback(idx);
      if (!gl) {
        curIdx = idx;
        isTransitioning = false;
      }
    }

    function togglePause() {
      isPaused = !isPaused;
      reel.classList.toggle('is-paused', isPaused);
      if (cur) cur.classList.toggle('is-paused', isPaused);
      if (!isPaused) slideStart = performance.now() - (savedProgress * DURATION);
    }

    var savedProgress = 0;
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
      }, { threshold: 0.02 }).observe(reel);
    }

    applySlideText(slides[0]);
    syncFallback(0);

    (function reelLoop(now) {
      requestAnimationFrame(reelLoop);
      if (document.hidden || !inView) return;

      var activeIdx = isTransitioning ? nextIdx : curIdx;
      var elapsed = isPaused ? savedProgress * DURATION : (now - slideStart);
      var p = Math.min(1, Math.max(0, elapsed / DURATION));
      if (!isPaused) savedProgress = p;

      bars.forEach(function (b, i) {
        b.btn.classList.toggle('is-past', i < activeIdx);
        b.fill.style.transform = i === activeIdx ? 'scaleX(' + p.toFixed(4) + ')' : (i < activeIdx ? 'scaleX(1)' : 'scaleX(0)');
      });

      if (!isPaused && !isTransitioning && p >= 1) {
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
          }
        }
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
    })(performance.now());
  }

  /* ------------------------------------------------------------------------
     Horizontal Scroll-Pinned Lettering Gallery (.hs)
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
    sizeHS();
  }

  /* ------------------------------------------------------------------------
     Unified Scroll Physics Loop (Parallax, Scrub, Horizontal, Band, Footer Mark)
     ------------------------------------------------------------------------ */
  var pcMediaImgs = Array.prototype.slice.call(document.querySelectorAll('.pc-media img'));
  var bandTrack = document.querySelector('.band-track');
  var bandDrift = 0;
  var ftMark = document.querySelector('.ft-mark');
  var ftLetters = ftMark ? Array.prototype.slice.call(ftMark.querySelectorAll('span')) : [];

  function scrollLoop() {
    var vh = window.innerHeight || 800;
    if (revealTargets.length) triggerVisibleReveals();

    // 1. Word scrub lighting
    for (var s = 0; s < scrubEls.length; s++) {
      var item = scrubEls[s];
      var rect = item.el.getBoundingClientRect();
      var prog = Math.min(1, Math.max(0, (vh * 0.85 - rect.top) / Math.max(rect.height + vh * 0.25, 1)));
      var lit = Math.floor(prog * item.words.length);
      for (var w = 0; w < item.words.length; w++) {
        item.words[w].classList.toggle('on', w <= lit);
      }
    }

    // 2. Subtle card media parallax (desktop)
    if (!reduced && window.innerWidth > 767) {
      for (var i = 0; i < pcMediaImgs.length; i++) {
        var img = pcMediaImgs[i];
        var box = img.parentElement.getBoundingClientRect();
        if (box.bottom < -100 || box.top > vh + 100) continue;
        var norm = ((box.top + box.height * 0.5) / vh - 0.5) * -28;
        img.style.setProperty('--py', norm.toFixed(1) + 'px');
      }
    }

    // 3. Horizontal lettering gallery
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

    // 4. Kinetic band marquee
    if (bandTrack && !reduced) {
      bandDrift = (bandDrift + 0.55) % (bandTrack.scrollWidth * 0.5 || 1000);
      var sy = (window.scrollY || 0) * 0.18;
      var half = bandTrack.scrollWidth * 0.5 || 1;
      var tx = -((bandDrift + sy) % half);
      bandTrack.style.transform = 'translate3d(' + tx.toFixed(1) + 'px,0,0)';
    }

    // 5. Footer giant wordmark rise
    if (ftMark && ftLetters.length) {
      var fr = ftMark.getBoundingClientRect();
      var fp = Math.min(1, Math.max(0, (vh - fr.top) / Math.max(fr.height * 0.85, 1)));
      for (var k = 0; k < ftLetters.length; k++) {
        var delay = k * 0.08;
        var lp = Math.min(1, Math.max(0, (fp - delay) / Math.max(1 - delay, 0.2)));
        ftLetters[k].style.setProperty('--p', lp.toFixed(3));
      }
    }

    requestAnimationFrame(scrollLoop);
  }
  requestAnimationFrame(scrollLoop);

  /* ------------------------------------------------------------------------
     Sticky-Frame Swap Lists (Capabilities, Archive Index, Team, Awards)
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
     Case Study "View More" Expandable Copy
     ------------------------------------------------------------------------ */
  document.querySelectorAll('[data-more-btn]').forEach(function (btn) {
    var extra = btn.parentElement.querySelector('.cs-extra');
    if (!extra) return;
    btn.addEventListener('click', function () {
      var open = extra.classList.toggle('is-open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      btn.textContent = open ? '收起策略详述 —' : '展开完整策略详述 +';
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
    }, 120);

    lbCur.textContent = pad2(lbIdx + 1);
    Array.prototype.forEach.call(lbThumbs.children, function (btn, idx) {
      btn.classList.toggle('is-on', idx === lbIdx);
      if (idx === lbIdx && btn.scrollIntoView) {
        btn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
      }
    });

    // Preload neighbours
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

    // FLIP fly effect from clicked thumbnail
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
        setTimeout(function () { if (fly.parentNode) fly.parentNode.removeChild(fly); }, 780);
      }
    }

    lb.classList.add('is-open');
    lb.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  function closeLightbox() {
    lb.classList.remove('is-open');
    lb.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  lb.querySelector('.lb-close').addEventListener('click', closeLightbox);
  lb.querySelector('.lb-prev').addEventListener('click', function () { showLbSlide(lbIdx - 1, -1); });
  lb.querySelector('.lb-next').addEventListener('click', function () { showLbSlide(lbIdx + 1, 1); });
  lb.querySelector('.lb-stage').addEventListener('click', function (e) {
    if (e.target === e.currentTarget) closeLightbox();
  });

  // Swipe inside lightbox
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

  // Bind [data-deck] triggers
  document.addEventListener('click', function (e) {
    var trig = e.target.closest('[data-deck]');
    if (!trig) return;
    var key = trig.getAttribute('data-deck');
    var deck = DECKS[key];
    if (!deck) return;
    e.preventDefault();
    var start = parseInt(trig.getAttribute('data-start') || '0', 10) || 0;
    var origin = trig.querySelector('img');
    var slides = deck.slides.map(function (s, i) {
      return { src: s, alt: deck.title + ' · 第 ' + (i + 1) + ' 帧' };
    });
    openLightbox(deck.title, deck.meta, slides, start, origin);
  });

  // Bind [data-zoom] triggers (Case Study figures)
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
})();
