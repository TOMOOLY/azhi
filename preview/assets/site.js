/* ==========================================================================
   造物设 · ZAOWU DESIGN — Interactive Architecture & Gallery Engine
   ========================================================================== */
(function () {
  'use strict';

  var ROOT = document.documentElement.getAttribute('data-root') || '';

  /* ------------------------------------------------------------------------
     Complete Multi-Slide Project Decks Registry (All 15 Works)
     ------------------------------------------------------------------------ */
  function makeSeq(prefix, count, ext) {
    var list = [];
    for (var i = 1; i <= count; i++) {
      var n = i < 10 ? '0' + i : String(i);
      list.push(ROOT + prefix + n + '.' + (ext || 'jpg'));
    }
    return list;
  }

  var DECKS = {
    'dao-cheng': {
      title: '稻成酸菜鱼 · 品牌战略视觉重构',
      meta: '餐饮连锁 · VI / 门头导视 / 包装 / 13P',
      slides: makeSeq('assets/img/case/dao-cheng/', 13)
    },
    'kong-bei-ji-hua': {
      title: '空杯计划 · 环保茶饮公益视觉系统',
      meta: '公益茶饮 · Logo / 包材 / 衍生品 / 13P',
      slides: makeSeq('assets/img/case/kong-bei-ji-hua/', 13)
    },
    'broadway-town': {
      title: '百老汇小镇 · 戏剧化主题餐饮全案',
      meta: '商业餐饮 · 字标 / 空间导视 / IP / 15P',
      slides: makeSeq('assets/img/case/broadway-town/', 15)
    },
    'lan-xiang-ji': {
      title: '蓝湘记 · 新式湘菜东方字形与空间',
      meta: '正餐餐饮 · 书法字形 / 器皿 / 空间 / 15P',
      slides: makeSeq('assets/img/case/lan-xiang-ji/', 15)
    },
    'muse-cup': {
      title: '灵感杯子 Muse Cup · 潮玩茶饮视觉矩阵',
      meta: '新消费茶饮 · 包装体系 / IP / 周边 / 16P',
      slides: makeSeq('assets/img/case/muse-cup/', 16)
    },
    'niu-xiao-ya': {
      title: '牛小丫 · 潮汕鲜切牛肉火锅品牌全案',
      meta: '火锅连锁 · 牛角图腾 / 吉祥物 / 导视 / 16P',
      slides: makeSeq('assets/img/case/niu-xiao-ya/', 16)
    },
    'long-zun-xuan': {
      title: '龙尊轩 · 御品海味与礼盒视觉全案',
      meta: '高端食礼 · 品牌识别 / 礼盒结构 / 6P',
      slides: makeSeq('../assets/works/long-zun-xuan/', 6)
    },
    'long-mian-guan': {
      title: '龙面馆 · 老城手作面食字标与器皿',
      meta: '快餐面食 · 字标 / 碗碟导视 / 6P',
      slides: makeSeq('../assets/works/long-mian-guan/', 5).concat([
        ROOT + 'assets/img/brands/long-mian-guan-type.jpg'
      ])
    },
    'liu-fang-cha-she': {
      title: '留芳茶社 · 当代新中式茶礼印记',
      meta: '新式茶饮 · 茶礼盒 / 印章识别 / 6P',
      slides: makeSeq('../assets/works/liu-fang-cha-she/', 5).concat([
        ROOT + 'assets/img/brands/liu-fang.jpg'
      ])
    },
    'gala': {
      title: 'Gála Yogurt · 时尚酸奶饮品全案视觉',
      meta: '新式茶饮 / 酸奶 · 杯型 / 礼袋与完整 VI · 32P',
      slides: [ROOT + 'assets/img/brands/gala.jpg'].concat(makeSeq('../job/g/gala/', 31))
    },
    'hera': {
      title: 'HERA 赫她 · 科技美肤塑形中心全案视觉',
      meta: '品牌全案 · 标准制图 / 导视与物料规范 · 41P',
      slides: [ROOT + 'assets/img/brands/hera.jpg'].concat(makeSeq('../job/g/hera/', 40))
    },
    'muman': {
      title: 'Muman Moment · 咖啡烘焙与微醺生活方式',
      meta: '咖啡烘焙 · 包装 / 空间延展 / 20P',
      slides: [ROOT + '../job/w-muman-moment-1.jpg'].concat(makeSeq('../job/g/muman/', 19))
    },
    'ben-xiao-liu': {
      title: '笨小六 · 国风餐饮 3D 角色 IP 与立体招牌',
      meta: 'IP 角色建模 · 门头延展 / 4P',
      slides: [
        ROOT + 'assets/img/brands/ben-xiao-liu.jpg',
        ROOT + 'assets/img/brands/ben-xiao-liu-3d.jpg',
        ROOT + '../job/w-ben-xiao-liu-1.jpg',
        ROOT + '../job/w-ben-xiao-liu-2.jpg'
      ]
    },
    'mei-wei': {
      title: '美味美锅 · 川香锅图腾与潮流包装识别',
      meta: '餐饮 / 零食 · 山水图腾 / 熊猫 IP / 印章',
      slides: [
        ROOT + 'assets/img/brands/mei-wei-mei-guo.jpg'
      ]
    },
    'ye-zhi-qing': {
      title: '椰知卿 & 原创商业绘本 · 东方礼盒与插画专题',
      meta: '椰香茶饮礼盒 & 原创商业绘本 · 2P',
      slides: [
        ROOT + 'assets/img/brands/ye-zhi-qing.jpg',
        ROOT + 'assets/img/brands/illustration.jpg'
      ]
    }
  };

  /* ------------------------------------------------------------------------
     Live Shanghai Telemetry Clock (GMT+8)
     ------------------------------------------------------------------------ */
  var clockEls = document.querySelectorAll('[data-clock]');
  if (clockEls.length) {
    var updateClock = function () {
      try {
        var now = new Date();
        var fmt = new Intl.DateTimeFormat('en-GB', {
          timeZone: 'Asia/Shanghai',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: false
        }).format(now);
        clockEls.forEach(function (el) {
          el.textContent = 'GMT+8 ' + fmt;
        });
      } catch (e) {}
    };
    updateClock();
    setInterval(updateClock, 1000);
  }

  /* ------------------------------------------------------------------------
     Mobile Navigation Drawer
     ------------------------------------------------------------------------ */
  var menuBtn = document.querySelector('[data-nav-toggle]');
  var drawer = document.querySelector('[data-nav-drawer]');
  if (menuBtn && drawer) {
    menuBtn.addEventListener('click', function () {
      var open = drawer.classList.toggle('is-open');
      menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      document.body.style.overflow = open ? 'hidden' : '';
    });
    drawer.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () {
        drawer.classList.remove('is-open');
        menuBtn.setAttribute('aria-expanded', 'false');
        document.body.style.overflow = '';
      });
    });
  }

  /* ------------------------------------------------------------------------
     Scroll Reveal
     ------------------------------------------------------------------------ */
  var reveals = document.querySelectorAll('[data-reveal]');
  if (reveals.length && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -40px 0px', threshold: 0.04 });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* ------------------------------------------------------------------------
     Hero Stage Project Switcher
     ------------------------------------------------------------------------ */
  var heroStage = document.querySelector('[data-hero-stage]');
  if (heroStage) {
    var stageImg = heroStage.querySelector('[data-stage-img]');
    var stageNum = heroStage.querySelector('[data-stage-num]');
    var stageTitle = heroStage.querySelector('[data-stage-title]');
    var stageSub = heroStage.querySelector('[data-stage-sub]');
    var stageLink = heroStage.querySelector('[data-stage-link]');
    var stageZoom = heroStage.querySelector('[data-stage-zoom]');
    var stageMedia = heroStage.querySelector('[data-stage-media]');
    var stageBtns = heroStage.querySelectorAll('[data-stage-btn]');

    var setStage = function (btn) {
      stageBtns.forEach(function (b) { b.classList.remove('is-active'); });
      btn.classList.add('is-active');
      var src = btn.getAttribute('data-img');
      var num = btn.getAttribute('data-num');
      var title = btn.getAttribute('data-title');
      var sub = btn.getAttribute('data-sub');
      var href = btn.getAttribute('data-href');
      var deckKey = btn.getAttribute('data-deck-key');

      if (stageImg && src) {
        stageImg.src = src;
        stageImg.alt = title + ' 品牌视觉展板';
      }
      if (stageNum) stageNum.textContent = num;
      if (stageTitle) stageTitle.textContent = title;
      if (stageSub) stageSub.textContent = sub;
      if (stageLink && href) stageLink.setAttribute('href', href);
      if (stageZoom && deckKey) stageZoom.setAttribute('data-deck', deckKey);
      if (stageMedia && deckKey) stageMedia.setAttribute('data-deck', deckKey);
    };

    stageBtns.forEach(function (btn) {
      btn.addEventListener('click', function () { setStage(btn); });
    });
  }

  /* ------------------------------------------------------------------------
     Specimen / Logo & Font Tabs
     ------------------------------------------------------------------------ */
  document.querySelectorAll('[data-tabs]').forEach(function (group) {
    var btns = group.querySelectorAll('[data-tab]');
    var panels = group.querySelectorAll('[data-panel]');
    btns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var key = btn.getAttribute('data-tab');
        btns.forEach(function (b) {
          var active = b === btn;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-selected', active ? 'true' : 'false');
        });
        panels.forEach(function (p) {
          p.hidden = p.getAttribute('data-panel') !== key;
        });
      });
    });
  });

  /* ------------------------------------------------------------------------
     Case Thumbnail Swapper (Featured 6 Cards)
     ------------------------------------------------------------------------ */
  document.querySelectorAll('[data-case-gallery]').forEach(function (card) {
    var mainImg = card.querySelector('.mu-work-frame img');
    var frame = card.querySelector('.mu-work-frame');
    var thumbs = card.querySelectorAll('.mu-thumb-btn');
    if (!mainImg || !thumbs.length) return;

    thumbs.forEach(function (t, idx) {
      t.addEventListener('click', function () {
        var imgEl = t.querySelector('img');
        if (!imgEl) return;
        mainImg.src = imgEl.getAttribute('src');
        thumbs.forEach(function (b) { b.classList.remove('is-active'); });
        t.classList.add('is-active');
        if (frame && frame.hasAttribute('data-start')) {
          frame.setAttribute('data-start', String(idx));
        }
      });
    });
  });

  /* ------------------------------------------------------------------------
     Yuanzuo Signature Accordion Ledger (Home Capabilities & FAQ)
     ------------------------------------------------------------------------ */
  document.querySelectorAll('[data-accordion]').forEach(function (acc) {
    var items = acc.querySelectorAll('.mu-acc-item');
    items.forEach(function (item) {
      var trigger = item.querySelector('.mu-acc-trigger');
      var toggleLabel = item.querySelector('.mu-acc-toggle');
      if (!trigger) return;
      trigger.addEventListener('click', function () {
        var isOpen = item.classList.contains('is-open');
        items.forEach(function (other) {
          other.classList.remove('is-open');
          var lbl = other.querySelector('.mu-acc-toggle');
          var trg = other.querySelector('.mu-acc-trigger');
          if (lbl) lbl.textContent = 'More +';
          if (trg) trg.setAttribute('aria-expanded', 'false');
        });
        if (!isOpen) {
          item.classList.add('is-open');
          if (toggleLabel) toggleLabel.textContent = 'Close —';
          trigger.setAttribute('aria-expanded', 'true');
        }
      });
    });
  });

  /* ------------------------------------------------------------------------
     Works Category Filter
     ------------------------------------------------------------------------ */
  var filterBars = document.querySelectorAll('[data-filter-bar]');
  filterBars.forEach(function (bar) {
    var btns = bar.querySelectorAll('[data-filter]');
    var targets = document.querySelectorAll('[data-cat]');
    var counter = document.querySelector('[data-filter-count]');
    btns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var cat = btn.getAttribute('data-filter');
        btns.forEach(function (b) { b.classList.remove('is-active'); });
        btn.classList.add('is-active');
        var visible = 0;
        targets.forEach(function (item) {
          var cats = (item.getAttribute('data-cat') || '').split(/\s+/);
          var match = cat === 'all' || cats.indexOf(cat) !== -1;
          item.hidden = !match;
          if (match) visible++;
        });
        if (counter) counter.textContent = visible + ' / 15 WORKS';
      });
    });
  });

  /* ------------------------------------------------------------------------
     One-Click Clipboard Copy
     ------------------------------------------------------------------------ */
  document.querySelectorAll('[data-copy]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var text = btn.getAttribute('data-copy');
      var tag = btn.querySelector('.mu-copy-tag');
      var orig = tag ? tag.textContent : '';
      var done = function () {
        btn.classList.add('is-copied');
        if (tag) tag.textContent = 'COPIED ✓';
        setTimeout(function () {
          btn.classList.remove('is-copied');
          if (tag) tag.textContent = orig;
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
     Gallery Multi-Slide Lightbox (.lb)
     ------------------------------------------------------------------------ */
  var lbEl = null;
  var lbSlides = [];
  var lbIdx = 0;
  var lbTitle = '';
  var lbMeta = '';

  function ensureLightbox() {
    if (lbEl) return lbEl;
    lbEl = document.createElement('div');
    lbEl.className = 'lb';
    lbEl.setAttribute('role', 'dialog');
    lbEl.setAttribute('aria-modal', 'true');
    lbEl.setAttribute('aria-label', '品牌展板大图预览');
    lbEl.innerHTML =
      '<div class="lb-bar">' +
        '<div><span class="lb-title"></span> <span class="lb-count" style="margin-left:12px;"></span></div>' +
        '<button type="button" class="lb-close" aria-label="关闭大图">关闭 ESC ✕</button>' +
      '</div>' +
      '<div class="lb-stage">' +
        '<button type="button" class="lb-nav" data-lb-prev aria-label="上一张">← 上一页</button>' +
        '<div class="lb-img-wrap"><img src="" alt="" /></div>' +
        '<button type="button" class="lb-nav" data-lb-next aria-label="下一张">下一页 →</button>' +
      '</div>' +
      '<div class="lb-cap"></div>';
    document.body.appendChild(lbEl);

    lbEl.querySelector('.lb-close').addEventListener('click', closeLb);
    lbEl.querySelector('[data-lb-prev]').addEventListener('click', function () { stepLb(-1); });
    lbEl.querySelector('[data-lb-next]').addEventListener('click', function () { stepLb(1); });
    lbEl.addEventListener('click', function (e) {
      if (e.target === lbEl || e.target.classList.contains('lb-stage')) closeLb();
    });
    document.addEventListener('keydown', function (e) {
      if (!lbEl.classList.contains('is-open')) return;
      if (e.key === 'Escape') closeLb();
      else if (e.key === 'ArrowLeft') stepLb(-1);
      else if (e.key === 'ArrowRight') stepLb(1);
    });
    return lbEl;
  }

  function renderLb() {
    if (!lbEl || !lbSlides.length) return;
    var img = lbEl.querySelector('.lb-img-wrap img');
    var titleEl = lbEl.querySelector('.lb-title');
    var countEl = lbEl.querySelector('.lb-count');
    var capEl = lbEl.querySelector('.lb-cap');
    var prevBtn = lbEl.querySelector('[data-lb-prev]');
    var nextBtn = lbEl.querySelector('[data-lb-next]');

    var item = lbSlides[lbIdx];
    img.src = item.src;
    img.alt = item.cap || lbTitle;
    titleEl.textContent = lbTitle;
    countEl.textContent = (lbIdx + 1) + ' / ' + lbSlides.length + (lbMeta ? ' · ' + lbMeta : '');
    capEl.textContent = item.cap || '使用键盘 ← → 切换画册展板，按 ESC 关闭';
    var multi = lbSlides.length > 1;
    prevBtn.style.visibility = multi ? 'visible' : 'hidden';
    nextBtn.style.visibility = multi ? 'visible' : 'hidden';
  }

  function openLb(title, slides, startIdx, meta) {
    ensureLightbox();
    lbTitle = title;
    lbMeta = meta || '';
    lbSlides = slides;
    lbIdx = Math.max(0, Math.min(startIdx || 0, slides.length - 1));
    renderLb();
    lbEl.classList.add('is-open');
    document.body.style.overflow = 'hidden';
  }

  function stepLb(dir) {
    if (!lbSlides.length) return;
    lbIdx = (lbIdx + dir + lbSlides.length) % lbSlides.length;
    renderLb();
  }

  function closeLb() {
    if (!lbEl) return;
    lbEl.classList.remove('is-open');
    document.body.style.overflow = '';
  }

  document.addEventListener('click', function (e) {
    var deckTrigger = e.target.closest('[data-deck]');
    if (deckTrigger) {
      if (e.target.closest('a') && e.target.closest('a') !== deckTrigger) return;
      var key = deckTrigger.getAttribute('data-deck');
      var deck = DECKS[key];
      if (deck) {
        e.preventDefault();
        var start = parseInt(deckTrigger.getAttribute('data-start') || '0', 10) || 0;
        var slides = deck.slides.map(function (src, i) {
          return { src: src, cap: deck.title + ' · Plate ' + (i + 1 < 10 ? '0' + (i + 1) : (i + 1)) };
        });
        openLb(deck.title, slides, start, deck.meta);
        return;
      }
    }

    var zoomTrigger = e.target.closest('[data-zoom]');
    if (zoomTrigger) {
      e.preventDefault();
      var grp = zoomTrigger.getAttribute('data-zoom-group');
      if (grp) {
        var nodes = Array.prototype.slice.call(document.querySelectorAll('[data-zoom][data-zoom-group="' + grp + '"]'));
        var startIdx = nodes.indexOf(zoomTrigger);
        var titleAttr = zoomTrigger.getAttribute('data-zoom-title') || document.title.split('·')[0].trim() || '案例展板';
        var slides = nodes.map(function (el) {
          var im = el.querySelector('img');
          var cap = el.getAttribute('data-zoom-caption') || (im ? im.getAttribute('alt') : '');
          return { src: im.getAttribute('src'), cap: cap };
        });
        openLb(titleAttr, slides, Math.max(0, startIdx), '高清案例展板');
      } else {
        var img = zoomTrigger.querySelector('img');
        if (img) openLb(img.getAttribute('alt') || '品牌视觉展板', [{ src: img.getAttribute('src'), cap: img.getAttribute('alt') }], 0, '');
      }
    }
  });
})();
