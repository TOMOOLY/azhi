/* ==========================================================================
   造物设® ZAOWU DESIGN — Shared Static HTML Builder & Draft Hydrator
   Browser-side mirror of preview/build.py for instant ?draft=1 live preview
   and zero-server static page publishing via GitHub API.
   ========================================================================== */
(function (global) {
  'use strict';

  var LOGO_SVG = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
    '<rect x="2" y="2" width="20" height="20" rx="4" stroke="currentColor" stroke-width="1.8"/>' +
    '<path d="M6.5 8h11l-11 8h11" stroke="currentColor" stroke-width="1.8" stroke-linecap="square" stroke-linejoin="round"/>' +
    '</svg>';

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function pad2(n) { return n < 10 ? '0' + n : String(n); }

  function rel(root, p, blobMap) {
    if (!p) return '';
    if (blobMap && blobMap[p]) return blobMap[p];
    if (/^(https?:|data:|\/)/i.test(p)) return p;
    if (root === './') return p;
    return root + p;
  }

  function isDraftFlag(mode) {
    return mode === true || mode === 'draft';
  }

  function navSuffix(mode) {
    return isDraftFlag(mode) ? '?draft=1' : '';
  }

  function caseHref(root, slug, mode) {
    if (isDraftFlag(mode)) return root + 'works/view/index.html?draft=1&slug=' + encodeURIComponent(slug);
    if (mode === 'local') return root + 'works/view/index.html?slug=' + encodeURIComponent(slug);
    return root + 'works/' + esc(slug) + '/index.html';
  }

  function headHtml(data, root, title, desc, ogImg, isHome) {
    var ver = data.version || '20261226-v7';
    var st = data.studio;
    var og = ogImg || st.ogImage || 'assets/img/covers/l-dao-cheng.jpg';
    var preScript = 'var d=document.documentElement;d.classList.add("js");' +
      'try{if(sessionStorage.getItem("zw_nav")){d.classList.add("pt-in");sessionStorage.removeItem("zw_nav");}' +
      (isHome ? 'else{d.classList.add("first");}' : '') + '}catch(e){}';

    return [
      '<!doctype html>',
      '<html lang="zh-CN" data-root="' + esc(root) + '">',
      '<head>',
      '  <meta charset="utf-8" />',
      '  <meta name="viewport" content="width=device-width, initial-scale=1.0" />',
      '  <meta name="robots" content="noindex" />',
      '  <title>' + esc(title) + '</title>',
      '  <meta name="description" content="' + esc(desc) + '" />',
      '  <meta property="og:type" content="website" />',
      '  <meta property="og:site_name" content="' + esc(st.fullName) + '" />',
      '  <meta property="og:title" content="' + esc(title) + '" />',
      '  <meta property="og:description" content="' + esc(desc) + '" />',
      '  <meta property="og:image" content="https://tomooly.github.io/azhi/preview/' + esc(og) + '" />',
      '  <meta name="theme-color" content="#000000" />',
      '  <link rel="icon" href="' + root + 'assets/favicon.svg" type="image/svg+xml" />',
      '  <link rel="apple-touch-icon" href="' + root + 'assets/apple-touch-icon.png" />',
      '  <link rel="preconnect" href="https://fonts.googleapis.com" />',
      '  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />',
      '  <link href="https://fonts.googleapis.com/css2?family=Inter+Tight:wght@400;500;600&family=Noto+Sans+SC:wght@400;500;700&family=Roboto+Serif:ital,opsz,wght@0,8..144,400;1,8..144,400&display=swap" rel="stylesheet" />',
      '  <link rel="stylesheet" href="' + root + 'assets/site.css?v=' + esc(ver) + '" />',
      '  <script>' + preScript + '</script>',
      '</head>'
    ].join('\n');
  }

  function chromeTop(data, root, active, isHome, draftMode) {
    var st = data.studio;
    var ct = data.contact;
    var worksCnt = data.works.length;
    var q = navSuffix(draftMode);
    function cur(k) { return active === k ? ' aria-current="page"' : ''; }

    var preHtml = isHome ? [
      '  <div class="pl" aria-hidden="true">',
      '    <div class="pl-word"><span>Z</span><span>A</span><span>O</span><span>W</span><span>U</span></div>',
      '    <div class="pl-meta">',
      '      <span>SHANGHAI · BRAND DESIGN STUDIO · ' + esc(st.cn) + '®</span>',
      '      <span class="pl-num">000%</span>',
      '    </div>',
      '    <div class="pl-bar"></div>',
      '  </div>'
    ].join('\n') : '';

    return [
      '<body>',
      '  <a class="skip" href="#main">跳到主要内容</a>',
      preHtml,
      '  <div class="pt" aria-hidden="true"><span>' + esc(st.en) + '</span></div>',
      '  <div class="cur" aria-hidden="true"><div class="cur-c"></div><div class="cur-l">VIEW</div><div class="cur-i"></div></div>',
      '  <header class="hd">',
      '    <div class="wrap hd-in">',
      '      <a class="hd-logo" href="' + root + 'index.html' + q + '" data-pt="' + esc(st.en) + '">',
      '        ' + LOGO_SVG,
      '        <span class="hd-logo-en">' + esc(st.en) + '</span>',
      '        <span class="hd-logo-cn">' + esc(st.cn) + '</span>',
      '      </a>',
      '      <nav class="hd-nav" aria-label="主导航">',
      '        <a href="' + root + 'works/index.html' + q + '"' + cur('works') + ' data-pt="WORK">WORK</a>',
      '        <a href="' + root + 'services/index.html' + q + '"' + cur('services') + ' data-pt="SERVICES">SERVICES</a>',
      '        <a href="' + root + 'about/index.html' + q + '"' + cur('about') + ' data-pt="ABOUT">ABOUT</a>',
      '        <a href="' + root + 'faq/index.html' + q + '"' + cur('faq') + ' data-pt="FAQ">FAQ</a>',
      '      </nav>',
      '      <button type="button" class="hd-burger" data-nav-toggle aria-expanded="false" aria-label="打开菜单"><span></span><span></span></button>',
      '    </div>',
      '  </header>',
      '  <div class="menu" aria-hidden="true">',
      '    <div class="wrap menu-top">',
      '      <a class="hd-logo" href="' + root + 'index.html' + q + '" data-pt="' + esc(st.en) + '">',
      '        ' + LOGO_SVG,
      '        <span class="hd-logo-en">' + esc(st.en) + '</span>',
      '        <span class="hd-logo-cn" style="color:rgba(255,255,255,.78)">' + esc(st.cn) + '</span>',
      '      </a>',
      '      <button type="button" class="menu-close" data-nav-close aria-label="关闭菜单">×</button>',
      '    </div>',
      '    <nav class="wrap menu-links" aria-label="移动导航">',
      '      <a href="' + root + 'index.html' + q + '" data-pt="HOME"><span>HOME <small>01</small></span></a>',
      '      <a href="' + root + 'works/index.html' + q + '" data-pt="WORK"><span>WORK <small>' + pad2(worksCnt) + '</small></span></a>',
      '      <a href="' + root + 'services/index.html' + q + '" data-pt="SERVICES"><span>SERVICES <small>03</small></span></a>',
      '      <a href="' + root + 'about/index.html' + q + '" data-pt="ABOUT"><span>ABOUT <small>04</small></span></a>',
      '      <a href="' + root + 'faq/index.html' + q + '" data-pt="FAQ"><span>FAQ <small>05</small></span></a>',
      '      <a href="#contact" data-close><span>CONTACT <small>06</small></span></a>',
      '    </nav>',
      '    <div class="wrap menu-foot">',
      '      <div><p>Contact us</p><p><a href="tel:+86' + esc(ct.phoneRaw) + '">' + esc(ct.phoneDisplay) + '</a></p></div>',
      '      <div><p>Get in touch</p><p><a href="mailto:' + esc(ct.email) + '">' + esc(ct.email) + '</a></p></div>',
      '    </div>',
      '  </div>'
    ].filter(Boolean).join('\n');
  }

  function footerInnerHtml(data, root, draftMode) {
    var st = data.studio;
    var ct = data.contact;
    var worksCnt = data.works.length;
    var q = navSuffix(draftMode);
    return [
      '    <div class="wrap">',
      '      <div class="sec-rule" data-rv></div>',
      '      <div class="ft-grid">',
      '        <div class="ft-left">',
      '          <div>',
      '            <h2 class="ft-t" data-rv>Contact</h2>',
      '            <p class="ft-lead" data-rv>' + esc(ct.lead) + '</p>',
      '            <div class="ft-sublinks" data-rv>',
      '              <a class="ul" href="' + root + 'faq/index.html' + q + '" data-pt="FAQ">合作与交付 FAQ →</a>',
      '              <a class="ul" href="' + root + 'services/index.html' + q + '" data-pt="SERVICES">全案服务与流程 →</a>',
      '            </div>',
      '          </div>',
      '        </div>',
      '        <div class="ft-cols" data-rv>',
      '          <div>',
      '            <div class="ft-k">Find us</div>',
      '            <div class="ft-v">' + esc(ct.location) + '<br />' + esc(ct.hours) + '</div>',
      '          </div>',
      '          <div>',
      '            <div class="ft-k">Directory</div>',
      '            <div class="ft-v">',
      '              <a class="ul" href="' + root + 'works/index.html' + q + '" data-pt="WORK">Work Archive (' + worksCnt + ')</a>',
      '              <a class="ul" href="' + root + 'services/index.html' + q + '" data-pt="SERVICES">Capabilities &amp; Services</a>',
      '              <a class="ul" href="' + root + 'about/index.html' + q + '" data-pt="ABOUT">About Studio</a>',
      '              <a class="ul" href="' + root + 'faq/index.html' + q + '" data-pt="FAQ">FAQ</a>',
      '            </div>',
      '          </div>',
      '          <div>',
      '            <div class="ft-k">Contact us</div>',
      '            <div class="ft-v">',
      '              <button type="button" class="copy" data-copy="' + esc(ct.phoneRaw) + '"><span>' + esc(ct.phoneDisplay) + '</span><small>COPY</small></button>',
      '              <button type="button" class="copy" data-copy="' + esc(ct.wechat) + '" style="margin-top:6px;"><span>微信 ' + esc(ct.wechat) + '</span><small>COPY</small></button>',
      '            </div>',
      '          </div>',
      '          <div>',
      '            <div class="ft-k">Get in touch</div>',
      '            <div class="ft-v">',
      '              <a class="ul" href="mailto:' + esc(ct.email) + '">' + esc(ct.email) + '</a>',
      '              <button type="button" class="copy" data-copy="' + esc(ct.email) + '" style="margin-top:6px;"><span>复制邮箱</span><small>COPY</small></button>',
      '            </div>',
      '          </div>',
      '          <div class="ft-bottom">',
      '            <span>' + esc(st.footerCopyright) + '</span>',
      '            <span>' + esc(st.footerLocation) + ' · <a class="ft-cv" href="' + root + '../job.html">Resume</a></span>',
      '          </div>',
      '        </div>',
      '      </div>',
      '    </div>'
    ].join('\n');
  }

  function footerHtml(data, root) {
    var ver = data.version || '20261226-v7';
    return '  <footer class="ft" id="contact">\n' +
      footerInnerHtml(data, root, false) + '\n  </footer>\n' +
      '  <script src="' + root + 'assets/localdb.js?v=' + esc(ver) + '" defer></script>\n' +
      '  <script src="' + root + 'assets/builder.js?v=' + esc(ver) + '" defer></script>\n' +
      '  <script src="' + root + 'assets/site.js?v=' + esc(ver) + '" defer></script>\n</body>\n</html>';
  }

  function workCardHtml(w, root, portrait, blobMap, draftMode) {
    var cls = portrait ? 'pc pc--p' : 'pc';
    var imgPath = rel(root, (portrait && w.portraitCover) ? w.portraitCover : w.cover, blobMap);
    var cats = (w.cats || []).join(' ');
    return '          <a class="' + cls + '" href="' + caseHref(root, w.slug, draftMode) + '" data-pt="' + esc(w.name) + '" data-cat="' + esc(cats) + '" data-cursor="VIEW" data-rv>\n' +
      '            <div class="pc-media"><img src="' + esc(imgPath) + '" alt="' + esc(w.name) + '" loading="eager" decoding="async" /></div>\n' +
      '            <div class="pc-cap">\n' +
      '              <h3 class="pc-name">' + esc(w.name) + '</h3>\n' +
      '              <p class="pc-desc">' + esc(w.desc) + '</p>\n' +
      '            </div>\n' +
      '          </a>';
  }

  function logosMarqueeHtml(data, root, blobMap) {
    function rowItems(items) {
      var imgs = (items || []).map(function (it) {
        return '<div class="lm-item"><img src="' + esc(rel(root, it.src, blobMap)) + '" alt="' + esc(it.name) + '" loading="eager" decoding="async" /></div>';
      }).join('');
      return imgs + imgs;
    }
    return '      <div class="lm" data-rv="fade">\n' +
      '        <div class="lm-row">' + rowItems(data.marqueeRow1) + '</div>\n' +
      '        <div class="lm-row lm-row--r">' + rowItems(data.marqueeRow2) + '</div>\n' +
      '      </div>';
  }

  function isVideoSlide(s) {
    if (!s) return false;
    if (s.type === 'video') return true;
    var raw = String(s.src || '').toLowerCase().split('?')[0];
    return raw.indexOf('data:video/') === 0 || /\.(mp4|webm|mov|m4v|ogg)$/.test(raw);
  }

  function renderHomeMain(data, blobMap, draftMode) {
    var root = './';
    var wmap = {};
    data.works.forEach(function (w) { wmap[w.slug] = w; });
    var slides = data.heroSlides || [];
    var hm = data.home;
    var q = navSuffix(draftMode);

    var fbImgs = slides.map(function (s, i) {
      var onCls = i === 0 ? ' is-on' : '';
      var durAttr = s.duration ? (' data-duration="' + esc(s.duration) + '"') : '';
      var href = caseHref(root, s.slug, draftMode);
      var srcUrl = esc(rel(root, s.src, blobMap));
      if (isVideoSlide(s)) {
        var posterAttr = s.poster ? (' poster="' + esc(rel(root, s.poster, blobMap)) + '"') : '';
        var autoAttr = i === 0 ? ' autoplay' : '';
        return '        <video class="reel-slide' + onCls + '" src="' + srcUrl + '"' + posterAttr + ' muted playsinline loop preload="metadata"' + autoAttr + ' data-type="video" data-title="' + esc(s.title) + '" data-sub="' + esc(s.sub) + '" data-href="' + href + '"' + durAttr + '></video>';
      }
      return '        <img class="reel-slide' + onCls + '" src="' + srcUrl + '" alt="' + esc(s.title) + '" data-type="image" data-title="' + esc(s.title) + '" data-sub="' + esc(s.sub) + '" data-href="' + href + '"' + durAttr + ' />';
    }).join('\n');

    var first = slides[0] || { slug: (data.works[0] && data.works[0].slug) || '', title: '', sub: '' };
    var selectedCards = (hm.selectedSlugs || []).filter(function (s) { return !!wmap[s]; }).map(function (s) {
      return workCardHtml(wmap[s], root, false, blobMap, draftMode);
    }).join('\n');

    return [
      '    <section class="reel" data-reel aria-label="代表品牌视觉展播">',
      '      <canvas class="reel-gl" aria-hidden="true"></canvas>',
      '      <div class="reel-fb">\n' + fbImgs + '\n      </div>',
      '      <div class="reel-shade" aria-hidden="true"></div>',
      '      <div class="wrap reel-ui">',
      '        <div class="reel-left">',
      '          <span class="reel-meta" data-reel-num>01 / ' + pad2(slides.length || 1) + '</span>',
      '          <a class="reel-title" href="' + caseHref(root, first.slug, draftMode) + '" data-reel-title data-pt="' + esc(first.title) + '">' + esc(first.title) + '</a>',
      '          <span class="reel-sub" data-reel-sub>' + esc(first.sub) + '</span>',
      '        </div>',
      '        <div class="reel-right">',
      '          <div class="reel-bars" role="group" aria-label="切换代表案例"></div>',
      '          <button type="button" class="reel-toggle" data-reel-toggle aria-label="暂停或继续展播"></button>',
      '        </div>',
      '      </div>',
      '    </section>',
      '    <section class="intro"><div class="wrap"><h1 class="intro-t" data-scrub>' + esc(hm.introStatement) + '</h1></div></section>',
      '    <section class="sec" id="work">',
      '      <div class="wrap">',
      '        <div class="sec-rule" data-rv></div>',
      '        <div class="sec-hd sec-hd--solo"><h2 class="sec-t" data-rv>Selected Work</h2></div>',
      '        <div class="grid2">\n' + selectedCards + '\n        </div>',
      '        <div class="pill-row" data-rv><a class="pill" href="works/index.html' + q + '" data-pt="WORK (' + data.works.length + ')" data-mag><span>View More</span></a></div>',
      '      </div>',
      '    </section>',
      '    <section class="sec" id="clients">',
      '      <div class="wrap">',
      '        <div class="sec-rule" data-rv></div>',
      '        <div class="sec-hd">',
      '          <h2 class="sec-t" data-rv>' + esc(hm.clientsTitle) + '</h2>',
      '          <p class="sec-aside" data-rv>' + esc(hm.clientsCopy) + '</p>',
      '        </div>',
      '      </div>',
      logosMarqueeHtml(data, root, blobMap),
      '      <div class="wrap"><div class="pill-row" data-rv><a class="pill" href="about/index.html' + q + '" data-pt="ABOUT" data-mag><span>View More</span></a></div></div>',
      '    </section>'
    ].join('\n');
  }

  function renderWorksMain(data, blobMap, draftMode) {
    var root = '../';
    var wp = data.worksPage;
    var works = data.works;
    var wmap = {};
    works.forEach(function (w) { wmap[w.slug] = w; });

    var ordered = [];
    var seen = {};
    (data.bentoOrder || []).forEach(function (s) {
      if (wmap[s] && !seen[s]) { ordered.push(wmap[s]); seen[s] = true; }
    });
    works.forEach(function (w) {
      if (!seen[w.slug]) { ordered.push(w); seen[w.slug] = true; }
    });

    var bentoHtml = [];
    var idx = 0, gi = 0;
    while (idx < ordered.length) {
      var chunk = ordered.slice(idx, idx + 3);
      idx += 3;
      var gCls = (chunk.length === 3 && gi % 2 === 1) ? 'bento-g bento-g--flip' : 'bento-g';
      var cards = chunk.map(function (w, i) {
        return workCardHtml(w, root, chunk.length === 3 && i === 0, blobMap, draftMode);
      }).join('\n');
      bentoHtml.push('          <div class="' + gCls + '">\n' + cards + '\n          </div>');
      gi++;
    }

    var filterDefs = [
      ['all', 'ALL WORKS'], ['catering', '餐饮连锁'], ['tea', '茶饮咖啡'],
      ['identity', '品牌全案 & VI'], ['ip', 'IP 角色 & 插画'], ['proposal', '方向提案']
    ];
    var filterBtns = filterDefs.map(function (pair) {
      var k = pair[0], lbl = pair[1];
      var cnt = k === 'all' ? ordered.length : ordered.filter(function (w) { return (w.cats || []).indexOf(k) !== -1; }).length;
      return '          <button type="button"' + (k === 'all' ? ' class="is-on"' : '') + ' data-cat="' + esc(k) + '">' + esc(lbl) + ' <sup>' + cnt + '</sup></button>';
    }).join('\n');

    var hsItems = (data.lettering || []).map(function (item, i) {
      return '          <button type="button" class="hs-item" data-deck="fonts" data-start="' + i + '" data-cursor="ZOOM">\n' +
        '            <img src="' + esc(rel(root, item.src, blobMap)) + '" alt="' + esc(item.label) + '" loading="eager" decoding="async" />\n' +
        '            <figcaption>' + esc(item.label) + '</figcaption>\n' +
        '          </button>';
    }).join('\n');

    var marksGrid = (data.marks || []).map(function (m, i) {
      return '          <button type="button" class="hs-item" data-deck="marks" data-start="' + i + '" data-cursor="ZOOM" data-rv>\n' +
        '            <img src="' + esc(rel(root, m.src, blobMap)) + '" alt="' + esc(m.name) + '" loading="eager" decoding="async" />\n' +
        '            <figcaption>' + esc(m.name) + '</figcaption>\n' +
        '          </button>';
    }).join('\n');

    return [
      '    <section class="page-intro page-intro--compact"><div class="wrap"><h1 class="intro-t" data-scrub>' + esc(wp.introStatement) + '</h1></div></section>',
      '    <section class="sec">',
      '      <div class="wrap">',
      '        <div class="filter" data-filter role="group" aria-label="按行业或专长筛选作品" data-rv>\n' + filterBtns + '\n        </div>',
      '        <div class="bento">\n' + bentoHtml.join('\n') + '\n        </div>',
      '      </div>',
      '    </section>',
      '    <section class="hs" id="lettering" data-hs aria-label="原创商业字形横向陈列">',
      '      <div class="hs-sticky">',
      '        <div class="wrap">',
      '          <div class="sec-rule" data-rv></div>',
      '          <div class="hs-hd">',
      '            <div>',
      '              <h2 class="sec-t" data-rv>' + esc(wp.letteringTitle) + '</h2>',
      '              <span class="hs-count"><b data-hs-num>01</b> / ' + pad2((data.lettering || []).length) + ' · 原创定制中文标准字 · 点击放大检视</span>',
      '            </div>',
      '            <p class="sec-aside sec-aside--mute" data-rv>' + esc(wp.letteringCopy) + '</p>',
      '          </div>',
      '        </div>',
      '        <div class="hs-track">\n' + hsItems + '\n        </div>',
      '        <div class="wrap"><div class="hs-progress"><i></i></div></div>',
      '      </div>',
      '    </section>',
      '    <section class="sec" id="marks">',
      '      <div class="wrap">',
      '        <div class="sec-rule" data-rv></div>',
      '        <div class="sec-hd sec-hd--tight">',
      '          <h2 class="sec-t" data-rv>' + esc(wp.marksTitle) + '</h2>',
      '          <p class="sec-aside sec-aside--mute" data-rv>' + esc(wp.marksCopy) + '</p>',
      '        </div>',
      '        <div class="marks-grid">\n' + marksGrid + '\n        </div>',
      '      </div>',
      '    </section>'
    ].join('\n');
  }

  function renderCaseMain(data, w, prevW, nextW, moreList, blobMap, draftMode) {
    var root = '../../';
    var q = navSuffix(draftMode);
    var title = w.name;
    var heroSub = w.leadSummary || w.headline;
    var scopeStr = (w.scope || []).join(' / ');
    var pages = Math.max(w.pages || 1, (w.deckSlides || []).length || 1);
    var figCounter = 0;

    var chapBlocks = (w.chapters || []).map(function (ch, ci) {
      var figsHtml = (ch.figs || []).map(function (fg) {
        figCounter++;
        var cls = fg.full ? 'fig fig--full' : 'fig';
        var srcUrl = rel(root, fg.src, blobMap);
        return '          <figure class="' + cls + '" data-rv>\n' +
          '            <button type="button" class="fig-frame" data-zoom data-zoom-group="case" data-zoom-title="' + esc(title) + '" data-zoom-caption="' + esc(fg.caption || '') + '" data-cursor="ZOOM">\n' +
          '              <img src="' + esc(srcUrl) + '" alt="' + esc(title + ' ' + (fg.caption || '')) + '" loading="eager" decoding="async" />\n' +
          '            </button>\n' +
          '            <figcaption><span>' + pad2(figCounter) + '</span>' + esc(fg.caption || '') + '</figcaption>\n' +
          '          </figure>';
      }).join('\n');
      return [
        '    <section class="chap">',
        '      <div class="wrap">',
        '        <div class="chap-hd">',
        '          <div>',
        '            <div class="chap-label" data-rv><b>' + pad2(ci + 1) + '</b> / ' + esc(ch.label || '') + '</div>',
        '            <h2 class="chap-h" data-rv>' + esc(ch.heading || '') + '</h2>',
        '          </div>',
        '          <p class="chap-body" data-rv>' + esc(ch.body || '') + '</p>',
        '        </div>',
        '        <div class="chap-media">\n' + figsHtml + '\n        </div>',
        '      </div>',
        '    </section>'
      ].join('\n');
    }).join('\n');

    var moreCards = moreList.map(function (mw) {
      return workCardHtml(mw, root, false, blobMap, draftMode);
    }).join('\n');

    var prevHref = caseHref(root, prevW.slug, draftMode);
    var nextHref = caseHref(root, nextW.slug, draftMode);

    return [
      '    <section class="ch-hero">',
      '      <img src="' + esc(rel(root, w.hero, blobMap)) + '" alt="' + esc(title) + ' 品牌主视觉" loading="eager" decoding="async" />',
      '      <a class="ch-hero-back" href="../index.html' + q + '" data-pt="WORK">← Work</a>',
      '      <button type="button" class="ch-hero-deck" data-deck="' + esc(w.slug) + '">浏览完整 ' + pages + ' 页展板 ↗</button>',
      '    </section>',
      '    <section class="wrap cs-info">',
      '      <h1 class="cs-name" data-rv>' + esc(title) + '</h1>',
      '      <h2 class="cs-title" data-rv>' + esc(w.headline) + '</h2>',
      '      <dl class="cs-details" data-rv>',
      '        <div><dt>Client</dt><dd>' + esc(w.name) + '</dd></div>',
      '        <div><dt>Year &amp; Discipline</dt><dd>' + esc(w.year) + ' · ' + esc(w.catLabel) + '</dd></div>',
      '        <div><dt>Service</dt><dd>' + esc(scopeStr) + '</dd></div>',
      '      </dl>',
      '      <div class="cs-summary-col" data-rv>',
      '        <div class="cs-summary">',
      '          <p>' + esc(heroSub) + '</p>',
      '          <p>' + esc(w.extraStory || '') + '</p>',
      '          <p>本案共收录 ' + pages + ' 页真实设计过程稿与落地展板。点击下方或任意展板即可开启全屏高清画册切换检验细节。</p>',
      '        </div>',
      '        <button type="button" class="pill cs-more-btn" data-more-btn aria-expanded="false" data-mag>View More</button>',
      '      </div>',
      '    </section>',
      chapBlocks,
      '    <nav class="wrap turn" aria-label="相邻案例">',
      '      <a href="' + prevHref + '" rel="prev" data-pt="' + esc(prevW.name) + '"><small>← Previous</small><span>' + esc(prevW.name) + '</span></a>',
      '      <a href="' + nextHref + '" rel="next" data-pt="' + esc(nextW.name) + '"><small>Next →</small><span>' + esc(nextW.name) + '</span></a>',
      '    </nav>',
      '    <section class="sec" style="padding-top:clamp(70px, 7vw, 110px);">',
      '      <div class="wrap">',
      '        <div class="sec-rule" data-rv></div>',
      '        <div class="sec-hd sec-hd--tight"><h2 class="sec-t" data-rv>More</h2></div>',
      '        <div class="grid3">\n' + moreCards + '\n        </div>',
      '      </div>',
      '    </section>'
    ].join('\n');
  }

  function renderAboutMain(data, blobMap, draftMode) {
    var root = '../';
    var ab = data.about;
    var ct = data.contact;
    var q = navSuffix(draftMode);

    var statsHtml = ab.stats.map(function (st) {
      return '          <div class="stat"><b data-count="' + st.num + '" data-suffix="' + esc(st.suffix) + '">' + st.num + esc(st.suffix) + '</b><span>' + esc(st.label) + '</span></div>';
    }).join('\n');

    var stripItems = ab.strip.concat(ab.strip).map(function (s) {
      return '        <figure><div><img src="' + esc(rel(root, s.src, blobMap)) + '" alt="' + esc(s.title) + '" loading="eager" decoding="async" /></div><figcaption>' + esc(s.title) + '<span>' + esc(s.sub) + '</span></figcaption></figure>';
    }).join('\n');

    var discFrames = ab.disciplines.map(function (d, i) {
      return '              <img class="' + (i === 0 ? 'is-on' : '') + '" data-idx="' + esc(d.num) + '" src="' + esc(rel(root, d.img, blobMap)) + '" alt="' + esc(d.title) + '" loading="eager" />';
    }).join('\n');

    var discRows = ab.disciplines.map(function (d, i) {
      return '            <div class="row' + (i === 0 ? ' is-active' : '') + '" data-idx="' + esc(d.num) + '" data-tag="' + esc(d.num + ' · ' + d.en) + '">\n' +
        '              <button type="button" class="row-btn" aria-expanded="' + (i === 0 ? 'true' : 'false') + '"><span class="row-n">(' + esc(d.num) + ')</span><span>' + esc(d.title) + '</span><span class="row-b">' + esc(d.en) + '</span></button>\n' +
        '              <div class="row-body"><div><p>' + esc(d.desc) + '</p></div></div>\n' +
        '            </div>';
    }).join('\n');

    var msFrames = ab.milestones.map(function (m, i) {
      return '              <img class="' + (i === 0 ? 'is-on' : '') + '" data-idx="' + esc(m.year) + '" src="' + esc(rel(root, m.img, blobMap)) + '" alt="' + esc(m.title) + '" loading="eager" />';
    }).join('\n');

    var msRows = ab.milestones.map(function (m, i) {
      return '            <div class="row' + (i === 0 ? ' is-active' : '') + '" data-idx="' + esc(m.year) + '" data-tag="' + esc(m.year + ' · ' + m.en) + '">\n' +
        '              <button type="button" class="row-btn" aria-expanded="' + (i === 0 ? 'true' : 'false') + '"><span class="row-n">' + esc(m.year) + '</span><span>' + esc(m.title) + '</span><span class="row-b">' + esc(m.en) + '</span></button>\n' +
        '              <div class="row-body"><div><p>' + esc(m.desc) + '</p></div></div>\n' +
        '            </div>';
    }).join('\n');

    var catering = data.works.filter(function (w) { return (w.cats || []).indexOf('catering') !== -1; });
    var tea = data.works.filter(function (w) { return (w.cats || []).indexOf('tea') !== -1 && catering.indexOf(w) === -1; });
    var space = data.works.filter(function (w) { return catering.indexOf(w) === -1 && tea.indexOf(w) === -1; });
    function dirList(arr) {
      return arr.map(function (w) { return '<li><a href="' + caseHref(root, w.slug, draftMode) + '">' + esc(w.name) + '</a></li>'; }).join('');
    }
    var firstD = ab.disciplines[0] || { num: '01', en: '' };
    var firstM = ab.milestones[0] || { year: '2025', en: '' };

    return [
      '    <section class="page-intro"><div class="wrap"><h1 class="intro-t" data-scrub>' + esc(ab.introStatement) + '</h1></div></section>',
      '    <section class="sec"><div class="wrap"><div class="stats" data-rv>\n' + statsHtml + '\n</div></div></section>',
      '    <div class="reelstrip" data-rv="fade"><div class="reelstrip-track">\n' + stripItems + '\n</div></div>',
      '    <section class="sec"><div class="wrap"><div class="sec-rule" data-rv></div><div class="sec-hd sec-hd--tight"><h2 class="sec-t" data-rv>Principal</h2><div class="prose" data-rv>' + ab.bioParagraphs.map(function (p) { return '<p>' + p + '</p>'; }).join('') + '</div></div><div class="split" data-split-list data-collapsible><div class="split-l"><div class="split-frame" data-rv>\n' + discFrames + '\n<span class="split-frame-tag">' + esc(firstD.num + ' · ' + firstD.en) + '</span></div></div><div class="rows" data-rv>\n' + discRows + '\n</div></div></div></section>',
      '    <section class="sec"><div class="wrap"><div class="sec-rule" data-rv></div><div class="sec-hd sec-hd--tight"><h2 class="sec-t" data-rv>Clients</h2><div class="dir" data-rv><div><h3>Food &amp; Catering</h3><ul>' + dirList(catering) + '</ul></div><div><h3>Tea, Coffee &amp; Bakery</h3><ul>' + dirList(tea) + '</ul></div><div><h3>Lifestyle &amp; Beauty</h3><ul>' + dirList(space) + '</ul></div><div><h3>Custom Lettering</h3><ul><li><a href="../works/index.html' + q + '#lettering">全部商业定制标准字形 (' + data.lettering.length + ') ↗</a></li><li><a href="../works/index.html' + q + '#marks">全部品牌标志印记集 (' + data.marks.length + ') ↗</a></li></ul></div></div></div></div>\n' + logosMarqueeHtml(data, root, blobMap) + '\n</section>',
      '    <section class="sec"><div class="wrap"><div class="sec-rule" data-rv></div><div class="split" data-split-list data-collapsible><div class="split-l"><h2 class="sec-t" data-rv>Timeline</h2><div class="split-frame" data-rv>\n' + msFrames + '\n<span class="split-frame-tag">' + esc(firstM.year + ' · ' + firstM.en) + '</span></div></div><div class="rows" data-rv>\n' + msRows + '\n</div></div></div></section>',
      '    <section class="sec"><div class="wrap"><div class="sec-rule" data-rv></div><div class="join"><h2 class="sec-t" data-rv>Start a Project</h2><div class="join-links" data-rv><p class="prose" style="margin-bottom:14px;">' + esc(ab.joinCopy) + '</p><a class="ul" href="mailto:' + esc(ct.email) + '">' + esc(ct.email) + '</a><a class="ul" href="tel:+86' + esc(ct.phoneRaw) + '">+86 ' + esc(ct.phoneDisplay) + '</a><a class="ul" href="../services/index.html' + q + '" data-pt="SERVICES">全案服务体系与流程 →</a></div></div></div></section>'
    ].join('\n');
  }

  function renderServicesMain(data, blobMap, draftMode) {
    var root = '../';
    var sv = data.services;
    var q = navSuffix(draftMode);
    var capFrames = sv.capabilities.map(function (c, i) {
      return '              <img class="' + (i === 0 ? 'is-on' : '') + '" data-idx="' + esc(c.num) + '" src="' + esc(rel(root, c.img, blobMap)) + '" alt="' + esc(c.title) + '" loading="eager" />';
    }).join('\n');
    var capRows = sv.capabilities.map(function (c, i) {
      var tags = (c.tags || []).map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('');
      return '            <div class="row' + (i === 0 ? ' is-active' : '') + '" data-idx="' + esc(c.num) + '" data-tag="' + esc(c.num + ' · ' + c.en) + '">\n' +
        '              <button type="button" class="row-btn" aria-expanded="' + (i === 0 ? 'true' : 'false') + '"><span class="row-n">(' + esc(c.num) + ')</span><span>' + esc(c.title) + '</span><span class="row-b">' + esc(c.en) + '</span></button>\n' +
        '              <div class="row-body"><div><p><strong style="color:#fff">' + esc(c.lead) + '</strong> — ' + esc(c.desc) + '</p><ul class="tags">' + tags + '</ul></div></div>\n' +
        '            </div>';
    }).join('\n');
    var stepCards = sv.steps.map(function (s) {
      return '          <div class="stat" style="border-bottom:1px solid var(--line2); padding:28px 20px;" data-rv><b>' + esc(s.num) + '</b><div style="margin-top:16px; font-size:20px; font-weight:500; color:#fff;">' + esc(s.title) + '</div><div style="font-size:12px; color:var(--accent); letter-spacing:.08em; text-transform:uppercase; margin-top:4px;">' + esc(s.en) + '</div><span>' + esc(s.desc) + '</span></div>';
    }).join('\n');
    var firstC = sv.capabilities[0] || { num: '01', en: '' };

    return [
      '    <section class="page-intro"><div class="wrap"><h1 class="intro-t" data-scrub>' + esc(sv.introStatement) + '</h1></div></section>',
      '    <section class="sec"><div class="wrap"><div class="sec-rule" data-rv></div><div class="sec-hd sec-hd--tight"><h2 class="sec-t" data-rv>Two Pillars</h2><div class="dir" data-rv><div><h3>Phase 01 · Brand Building</h3><p class="prose" style="margin-bottom:14px;">先厘清品牌是谁、对谁说话、凭什么从整条街的竞争中跳脱而出。</p><ul><li>品牌诊断与差异定位 — 拆解赛道门头与货架心智</li><li>语系与 Slogan 梳理 — 统筹中文气口与副标卖点</li><li>视觉气质锚定 — 界定色彩、字体性格与材质情绪版</li><li>连锁扩展评估 — 预留多城市复制与外卖扩展余地</li></ul></div><div><h3>Phase 02 · Brand Design</h3><p class="prose" style="margin-bottom:14px;">把策略转化为可印刷、可立柱发光、可握持触摸的高识别资产。</p><ul><li>Logo 与专属标准字 — 手工推演笔画与网格制图</li><li>CIS / VI 标准手册 — 色彩/工服/台卡/禁用规范全交付</li><li>手绘插画与 IP 造型 — 吉祥物三视图及 3D 门头模具延展</li><li>包装开发与门店导视 — 刀版结构、门头主招及印厂跟色</li></ul></div></div></div></div></section>',
      '    <section class="sec"><div class="wrap"><div class="sec-rule" data-rv></div><div class="split" data-split-list data-collapsible><div class="split-l"><h2 class="sec-t" data-rv>Capabilities</h2><div class="split-frame" data-rv>\n' + capFrames + '\n<span class="split-frame-tag">' + esc(firstC.num + ' · ' + firstC.en) + '</span></div></div><div class="rows" data-rv>\n' + capRows + '\n</div></div></div></section>',
      '    <section class="sec"><div class="wrap"><div class="sec-rule" data-rv></div><div class="sec-hd sec-hd--tight"><h2 class="sec-t" data-rv>Workflow</h2><p class="sec-aside" data-rv>六步透明推进节奏，每阶段均结合真实门店尺度或包装打样材质验收。</p></div><div class="grid3" style="border-top:1px solid var(--line2);">\n' + stepCards + '\n</div><div class="pill-row" data-rv><a class="pill" href="../faq/index.html' + q + '" data-pt="FAQ" data-mag><span>合作 FAQ</span></a></div></div></section>'
    ].join('\n');
  }

  function renderFaqMain(data, draftMode) {
    var fq = data.faq;
    var ct = data.contact;
    var q = navSuffix(draftMode);
    var rows = fq.items.map(function (f, i) {
      return '          <div class="row' + (i === 0 ? ' is-active' : '') + '" data-idx="' + esc(f.num) + '">\n' +
        '            <button type="button" class="row-btn" aria-expanded="' + (i === 0 ? 'true' : 'false') + '"><span class="row-n">(' + esc(f.num) + ')</span><span>' + esc(f.q) + '<span class="row-sub">' + esc(f.en) + '</span></span><span class="pm" aria-hidden="true"></span></button>\n' +
        '            <div class="row-body"><div><p>' + esc(f.a) + '</p></div></div>\n' +
        '          </div>';
    }).join('\n');

    return [
      '    <section class="page-intro"><div class="wrap"><h1 class="intro-t" data-scrub>' + esc(fq.introStatement) + '</h1></div></section>',
      '    <section class="sec"><div class="wrap"><div class="sec-rule" data-rv></div><div class="sec-hd sec-hd--tight"><h2 class="sec-t" data-rv>FAQ</h2><p class="sec-aside" data-rv>' + esc(fq.lead) + '</p></div><div class="rows acc" data-split-list data-collapsible data-click-only data-rv>\n' + rows + '\n</div><div class="pill-row" style="gap:14px; flex-wrap:wrap;" data-rv><a class="pill" href="../works/index.html' + q + '" data-pt="WORK" data-mag><span>View More Work</span></a><a class="pill pill--accent" href="mailto:' + esc(ct.email) + '?subject=%E9%80%A0%E7%89%A9%E8%AE%BE%20%C2%B7%20%E9%A1%B9%E7%9B%AE%E5%92%A8%E8%AF%A2" data-mag><span>Email Inquiry</span></a></div></div></section>'
    ].join('\n');
  }

  function buildFullFiles(data) {
    var files = {};
    var hm = data.home;
    files['index.html'] = headHtml(data, './', hm.title, hm.desc, null, true) + '\n' +
      chromeTop(data, './', 'home', true, false) + '\n  <main id="main">\n' +
      renderHomeMain(data, null, false) + '\n  </main>\n' + footerHtml(data, './');

    var wp = data.worksPage;
    files['works/index.html'] = headHtml(data, '../', wp.title, wp.introStatement) + '\n' +
      chromeTop(data, '../', 'works', false, false) + '\n  <main id="main">\n' +
      renderWorksMain(data, null, false) + '\n  </main>\n' + footerHtml(data, '../');

    var works = data.works;
    for (var i = 0; i < works.length; i++) {
      var w = works[i];
      var prevW = works[(i - 1 + works.length) % works.length];
      var nextW = works[(i + 1) % works.length];
      var moreList = [works[(i + 1) % works.length], works[(i + 2) % works.length], works[(i + 3) % works.length]];
      var caseHtml = headHtml(data, '../../', w.name + ' · ' + data.studio.siteTitleSuffix, w.leadSummary || w.headline, w.hero, false) + '\n' +
        chromeTop(data, '../../', 'works', false, false) + '\n  <main id="main">\n' +
        renderCaseMain(data, w, prevW, nextW, moreList, null, false) + '\n  </main>\n' + footerHtml(data, '../../');
      files['works/' + w.slug + '/index.html'] = caseHtml;
      if (i === 0) files['works/view/index.html'] = caseHtml;
    }

    var ab = data.about;
    files['about/index.html'] = headHtml(data, '../', 'About · 石强强 · ' + data.studio.siteTitleSuffix, ab.introStatement) + '\n' +
      chromeTop(data, '../', 'about', false, false) + '\n  <main id="main">\n' +
      renderAboutMain(data, null, false) + '\n  </main>\n' + footerHtml(data, '../');

    var sv = data.services;
    files['services/index.html'] = headHtml(data, '../', 'Services · 交付体系 · ' + data.studio.siteTitleSuffix, sv.introStatement) + '\n' +
      chromeTop(data, '../', 'services', false, false) + '\n  <main id="main">\n' +
      renderServicesMain(data, null, false) + '\n  </main>\n' + footerHtml(data, '../');

    var fq = data.faq;
    files['faq/index.html'] = headHtml(data, '../', 'FAQ · 合作问答 · ' + data.studio.siteTitleSuffix, fq.introStatement) + '\n' +
      chromeTop(data, '../', 'faq', false, false) + '\n  <main id="main">\n' +
      renderFaqMain(data, false) + '\n  </main>\n' + footerHtml(data, '../');

    return files;
  }

  function buildDecks(data, root, blobMap) {
    var out = {};
    (data.works || []).forEach(function (w) {
      out[w.slug] = {
        title: w.name + ' · ' + (w.en || ''),
        meta: w.catLabel + ' · ' + Math.max(w.pages || 1, (w.deckSlides || []).length) + 'P',
        slides: (w.deckSlides || []).map(function (s) { return rel(root, s, blobMap); })
      };
    });
    out.fonts = {
      title: '商业原创字形标本库 · CUSTOM LETTERING',
      meta: '原创商业标准字与标题字形设计 · ' + (data.lettering || []).length + 'P',
      slides: (data.lettering || []).map(function (it) { return rel(root, it.src, blobMap); })
    };
    out.marks = {
      title: '品牌标志印记集 · SELECTED MARKS',
      meta: '造物设历年主导商业品牌核心标志 · ' + (data.marks || []).length + 'P',
      slides: (data.marks || []).map(function (m) { return rel(root, m.src, blobMap); })
    };
    return out;
  }

  global.ZWBuilder = {
    footerInnerHtml: footerInnerHtml,
    renderHomeMain: renderHomeMain,
    renderWorksMain: renderWorksMain,
    renderCaseMain: renderCaseMain,
    renderAboutMain: renderAboutMain,
    renderServicesMain: renderServicesMain,
    renderFaqMain: renderFaqMain,
    buildFullFiles: buildFullFiles,
    buildDecks: buildDecks
  };
})(window);
