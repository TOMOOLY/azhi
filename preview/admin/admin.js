/* ==========================================================================
   造物设® ZAOWU STUDIO CMS — Visual Editor & GitHub Pages Publisher
   Zero-server workflow: reads/writes studio.json, processes local images via
   Canvas, hydrates live ?draft=1 preview, and commits directly to GitHub.
   ========================================================================== */
(function () {
  'use strict';

  var DRAFT_KEY = 'zw_admin_draft';
  var CFG_KEY = 'zw_admin_gh';
  var DEFAULT_OWNER = 'TOMOOLY';
  var DEFAULT_REPO = 'azhi';
  var DEFAULT_BRANCH = 'main';
  var QUICK_TOKEN_URL = 'https://github.com/settings/tokens/new?scopes=repo&description=ZAOWU-Studio-CMS';

  var state = {
    data: null,
    blobs: {},
    liveHash: '',
    activeTab: 'home',
    activeWorkSlug: 'dao-cheng',
    gh: loadGhConfig()
  };

  function loadGhConfig() {
    var base = { owner: DEFAULT_OWNER, repo: DEFAULT_REPO, branch: DEFAULT_BRANCH, token: '', remember: true };
    try {
      var ss = sessionStorage.getItem(CFG_KEY);
      if (ss) return Object.assign(base, JSON.parse(ss));
      var ls = localStorage.getItem(CFG_KEY);
      if (ls) return Object.assign(base, JSON.parse(ls));
    } catch (e) {}
    return base;
  }

  function saveGhConfig(cfg) {
    state.gh = Object.assign({ owner: DEFAULT_OWNER, repo: DEFAULT_REPO, branch: DEFAULT_BRANCH, token: '', remember: true }, cfg);
    try {
      sessionStorage.setItem(CFG_KEY, JSON.stringify(state.gh));
      if (state.gh.remember) {
        localStorage.setItem(CFG_KEY, JSON.stringify(state.gh));
      } else {
        localStorage.removeItem(CFG_KEY);
      }
    } catch (e) {}
    updateGhBadge();
    renderActivePane();
  }

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function imgSrc(p) {
    if (!p) return '';
    if (state.blobs[p]) return state.blobs[p];
    if (/^(https?:|data:|\/)/i.test(p)) return p;
    return '../' + p;
  }

  function toast(msg, ms) {
    var el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('is-on');
    clearTimeout(el._t);
    el._t = setTimeout(function () { el.classList.remove('is-on'); }, ms || 2800);
  }

  function computeHash(d, blobs) {
    return JSON.stringify(d) + '||' + Object.keys(blobs || {}).sort().join(',');
  }

  function pruneUnusedBlobs() {
    var dump = JSON.stringify(state.data);
    Object.keys(state.blobs).forEach(function (k) {
      if (dump.indexOf(k) === -1) delete state.blobs[k];
    });
  }

  function persistDraft() {
    if (!state.data) return;
    pruneUnusedBlobs();
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify({ data: state.data, blobs: state.blobs }));
    } catch (e) {
      toast('本地草稿图片占用接近上限，请点击「保存并发布上线」先提交本批图片。', 4200);
    }
    updateStatusBadge();
    updateCounts();
  }

  function updateStatusBadge() {
    var el = document.getElementById('draftStatus');
    if (!el || !state.data) return;
    var dirty = computeHash(state.data, state.blobs) !== state.liveHash;
    el.classList.toggle('is-dirty', dirty);
    el.querySelector('span').textContent = dirty ? '本地草稿有修改（点“保存并发布上线”同步全网）' : '已与线上保持同步';
  }

  function updateCounts() {
    var cw = document.getElementById('cntWorks');
    var cs = document.getElementById('cntSpecs');
    if (cw && state.data) cw.textContent = state.data.works.length;
    if (cs && state.data) cs.textContent = state.data.lettering.length + '+' + state.data.marks.length;
  }

  function updateGhBadge() {
    var tag = document.getElementById('ghConnTag');
    if (!tag) return;
    tag.textContent = state.gh.token ? 'Token 已配置' : '未配置';
    tag.style.color = state.gh.token ? '#10b981' : '#f59e0b';
  }

  /* ------------------------------------------------------------------------
     Accessible Button -> File Input Wireup
     ------------------------------------------------------------------------ */
  function wireUploadButtons(scopeEl) {
    scopeEl.querySelectorAll('[data-pick-btn]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var inp = btn.nextElementSibling;
        if (inp && inp.type === 'file') inp.click();
      });
    });
  }

  /* ------------------------------------------------------------------------
     Image Upload & Canvas Optimization
     ------------------------------------------------------------------------ */
  function processImageFile(file, opts) {
    opts = opts || {};
    var maxW = opts.maxW || 1680;
    var pngMode = !!opts.keepPng || file.type === 'image/png';
    var ratio = opts.ratio || 0;
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onerror = function () { reject(new Error('文件读取失败')); };
      reader.onload = function () {
        var img = new Image();
        img.onerror = function () { reject(new Error('图片格式无效')); };
        img.onload = function () {
          var sx = 0, sy = 0, sw = img.naturalWidth, sh = img.naturalHeight;
          if (ratio > 0) {
            var sr = sw / sh;
            if (sr > ratio) {
              var nw = Math.round(sh * ratio);
              sx = Math.round((sw - nw) / 2);
              sw = nw;
            } else if (sr < ratio) {
              var nh = Math.round(sw / ratio);
              sy = Math.round((sh - nh) / 2);
              sh = nh;
            }
          }
          var dw = sw, dh = sh;
          if (dw > maxW) {
            dh = Math.round(dh * (maxW / dw));
            dw = maxW;
          }
          var canvas = document.createElement('canvas');
          canvas.width = dw;
          canvas.height = dh;
          var ctx = canvas.getContext('2d');
          ctx.drawImage(img, sx, sy, sw, sh, 0, 0, dw, dh);
          var mime = pngMode ? 'image/png' : 'image/jpeg';
          var outUrl = canvas.toDataURL(mime, pngMode ? undefined : 0.88);
          resolve({ dataUrl: outUrl, ext: pngMode ? 'png' : 'jpg', width: dw, height: dh });
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function makeUploadPath(prefix, ext) {
    var d = new Date();
    var ts = d.getFullYear().toString() +
      String(d.getMonth() + 1).padStart(2, '0') +
      String(d.getDate()).padStart(2, '0') + '-' +
      String(d.getHours()).padStart(2, '0') +
      String(d.getMinutes()).padStart(2, '0') +
      String(d.getSeconds()).padStart(2, '0');
    var rand = Math.random().toString(36).slice(2, 6);
    var safePrefix = (prefix || 'upload').replace(/[^a-z0-9_-]/gi, '-').toLowerCase();
    return 'assets/img/uploads/' + safePrefix + '-' + ts + '-' + rand + '.' + ext;
  }

  function bindDropZone(el, handler) {
    if (!el) return;
    var inp = el.querySelector('input[type="file"]');
    el.addEventListener('click', function (e) {
      if (e.target.tagName !== 'INPUT' && inp) inp.click();
    });
    if (inp) {
      inp.addEventListener('change', function () {
        if (inp.files && inp.files.length) {
          handler(Array.prototype.slice.call(inp.files));
          inp.value = '';
        }
      });
    }
    el.addEventListener('dragover', function (e) { e.preventDefault(); el.classList.add('is-drag'); });
    el.addEventListener('dragleave', function () { el.classList.remove('is-drag'); });
    el.addEventListener('drop', function (e) {
      e.preventDefault();
      el.classList.remove('is-drag');
      if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) {
        handler(Array.prototype.slice.call(e.dataTransfer.files));
      }
    });
  }

  function tokenNoticeBannerHtml() {
    if (state.gh.token) return '';
    return '<div class="adm-notice">' +
      '<div><strong>提示：修改内容会立即存为本地草稿（可点上方「实时预览草稿 ↗」检验），首次「发布上线」需填写 GitHub Token</strong><br />' +
      '<span>如果还没配置 Token，可点击右侧按钮一键去 GitHub 生成后粘贴回来，1 分钟搞定。</span></div>' +
      '<div style="display:flex;gap:8px;">' +
        '<a class="btn btn--sm" href="' + QUICK_TOKEN_URL + '" target="_blank" rel="noopener">一键生成 Token ↗</a>' +
        '<button type="button" class="btn btn--sm btn--primary" data-open-settings>粘贴 Token</button>' +
      '</div>' +
    '</div>';
  }

  /* ------------------------------------------------------------------------
     Initial Load (studio.json + Draft Check)
     ------------------------------------------------------------------------ */
  function initLoad() {
    updateGhBadge();
    fetch('../data/studio.json?v=' + Date.now())
      .then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      })
      .then(function (liveData) {
        state.liveHash = computeHash(liveData, {});
        var usedDraft = false;
        try {
          var raw = localStorage.getItem(DRAFT_KEY);
          if (raw) {
            var parsed = JSON.parse(raw);
            if (parsed && parsed.data && Array.isArray(parsed.data.works) && parsed.data.works.length) {
              state.data = parsed.data;
              state.blobs = parsed.blobs || {};
              usedDraft = true;
            }
          }
        } catch (e) {}
        if (!usedDraft) {
          state.data = JSON.parse(JSON.stringify(liveData));
          state.blobs = {};
        }
        if (!state.data.works.some(function (w) { return w.slug === state.activeWorkSlug; })) {
          state.activeWorkSlug = state.data.works[0] ? state.data.works[0].slug : '';
        }
        updateStatusBadge();
        updateCounts();
        renderActivePane();
      })
      .catch(function (err) {
        document.getElementById('pane-home').innerHTML =
          '<div class="card"><h3>无法加载 studio.json</h3><p style="color:#f87171">' + esc(err.message) + '</p></div>';
      });
  }

  /* ------------------------------------------------------------------------
     Tab Routing
     ------------------------------------------------------------------------ */
  document.querySelectorAll('.adm-tab').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var tab = btn.getAttribute('data-tab');
      state.activeTab = tab;
      document.querySelectorAll('.adm-tab').forEach(function (b) { b.classList.toggle('is-on', b === btn); });
      document.querySelectorAll('.adm-pane').forEach(function (p) { p.classList.toggle('is-on', p.id === 'pane-' + tab); });
      renderActivePane();
    });
  });

  function renderActivePane() {
    if (!state.data) return;
    if (state.activeTab === 'home') renderHomePane();
    else if (state.activeTab === 'works') renderWorksPane();
    else if (state.activeTab === 'specs') renderSpecsPane();
    else if (state.activeTab === 'pages') renderPagesPane();
    else if (state.activeTab === 'publish') renderPublishPane();

    document.querySelectorAll('[data-open-settings]').forEach(function (b) {
      b.addEventListener('click', openSettingsModal);
    });
  }

  /* ------------------------------------------------------------------------
     PANE 1: HOME CONFIG
     ------------------------------------------------------------------------ */
  function renderHomePane() {
    var root = document.getElementById('pane-home');
    var d = state.data;
    var hm = d.home;
    var wmap = {};
    d.works.forEach(function (w) { wmap[w.slug] = w; });

    var heroRows = d.heroSlides.map(function (s, idx) {
      return '<div class="order-row" style="grid-template-columns:36px 96px 1fr 1fr auto;">' +
        '<span style="color:var(--mute);font-size:12px;">' + String(idx + 1).padStart(2, '0') + '</span>' +
        '<div style="display:flex;flex-direction:column;gap:4px;">' +
          '<img src="' + esc(imgSrc(s.src)) + '" style="width:96px;height:56px;border-radius:5px;object-fit:cover;" />' +
          '<button type="button" class="btn btn--sm" data-pick-btn style="height:24px;font-size:11px;">换图</button>' +
          '<input type="file" accept="image/*" class="vh-file" data-hero-img="' + idx + '" />' +
        '</div>' +
        '<div class="fg" style="margin:0;">' +
          '<label>关联作品 &amp; 标题</label>' +
          '<select class="sel" data-hero-slug="' + idx + '">' +
            d.works.map(function (w) {
              return '<option value="' + esc(w.slug) + '"' + (w.slug === s.slug ? ' selected' : '') + '>' + esc(w.name) + '</option>';
            }).join('') +
          '</select>' +
          '<input class="inp" data-hero-title="' + idx + '" value="' + esc(s.title) + '" placeholder="展示标题" style="margin-top:4px;" />' +
        '</div>' +
        '<div class="fg" style="margin:0;">' +
          '<label>轮播底栏短句</label>' +
          '<textarea class="txa" data-hero-sub="' + idx + '" style="min-height:62px;">' + esc(s.sub) + '</textarea>' +
        '</div>' +
        '<div style="display:flex;flex-direction:column;gap:4px;">' +
          '<button type="button" class="btn btn--sm" data-hero-mv="' + idx + ':-1">↑</button>' +
          '<button type="button" class="btn btn--sm" data-hero-mv="' + idx + ':1">↓</button>' +
          '<button type="button" class="btn btn--sm btn--danger" data-hero-del="' + idx + '">删</button>' +
        '</div>' +
      '</div>';
    }).join('');

    var selChecks = d.works.map(function (w) {
      var checked = hm.selectedSlugs.indexOf(w.slug) !== -1;
      return '<label class="sel-chip"><input type="checkbox" data-sel-chk="' + esc(w.slug) + '"' + (checked ? ' checked' : '') + ' /><span>' + esc(w.name) + '</span></label>';
    }).join('');

    var selOrderRows = hm.selectedSlugs.filter(function (s) { return !!wmap[s]; }).map(function (s, idx) {
      var w = wmap[s];
      return '<div class="order-row">' +
        '<span style="color:var(--mute);font-size:12px;">' + String(idx + 1).padStart(2, '0') + '</span>' +
        '<img src="' + esc(imgSrc(w.cover)) + '" />' +
        '<div><div style="font-weight:500;">' + esc(w.name) + '</div><div style="font-size:12px;color:var(--mute);">' + esc(w.desc) + '</div></div>' +
        '<div style="display:flex;gap:4px;">' +
          '<button type="button" class="btn btn--sm" data-sel-mv="' + idx + ':-1">↑</button>' +
          '<button type="button" class="btn btn--sm" data-sel-mv="' + idx + ':1">↓</button>' +
        '</div>' +
      '</div>';
    }).join('');

    root.innerHTML =
      '<div class="pane-hd"><div><h1>首页编排与核心文案</h1><p>完全对应参考站 4 段结构：全屏 Hero 展播 → 工作室宣言 → Selected Work (8 组) → Clients。</p></div></div>' +
      tokenNoticeBannerHtml() +
      '<div class="card">' +
        '<div class="card-h">工作室主页文案 <small>对应首页第二段大字与 Clients 区块</small></div>' +
        '<div class="fg"><label>页面 Title <span>&lt;title&gt;</span></label><input class="inp" id="hmTitle" value="' + esc(hm.title) + '" /></div>' +
        '<div class="fg"><label>首页宣言主文案 <span>46px 滚动点亮大标题</span></label><textarea class="txa" id="hmIntro">' + esc(hm.introStatement) + '</textarea></div>' +
        '<div class="fg"><label>Clients 区块右栏说明文案</label><textarea class="txa" id="hmClientsCopy" style="min-height:64px;">' + esc(hm.clientsCopy) + '</textarea></div>' +
      '</div>' +
      '<div class="card">' +
        '<div class="card-h">首页 Selected Work 精选作品排序 <small>已选 ' + hm.selectedSlugs.length + ' 项（建议保持 8 项双列 4 排对齐参考站）</small></div>' +
        '<div class="sel-list" style="margin-bottom:14px;">' + selChecks + '</div>' +
        '<div style="border:1px solid var(--line);border-radius:8px;overflow:hidden;">' + (selOrderRows || '<div style="padding:14px;color:var(--mute)">请至少勾选 1 个作品</div>') + '</div>' +
      '</div>' +
      '<div class="card">' +
        '<div class="card-h"><span>首屏 WebGL 轮播展播 (' + d.heroSlides.length + ' 帧)</span><button type="button" class="btn btn--sm btn--primary" id="btnAddHero">+ 添加轮播帧</button></div>' +
        '<div style="border:1px solid var(--line);border-radius:8px;overflow:hidden;">' + heroRows + '</div>' +
      '</div>';

    wireUploadButtons(root);
    root.querySelector('#hmTitle').addEventListener('input', function (e) { hm.title = e.target.value; persistDraft(); });
    root.querySelector('#hmIntro').addEventListener('input', function (e) { hm.introStatement = e.target.value; persistDraft(); });
    root.querySelector('#hmClientsCopy').addEventListener('input', function (e) { hm.clientsCopy = e.target.value; persistDraft(); });

    root.querySelectorAll('[data-sel-chk]').forEach(function (chk) {
      chk.addEventListener('change', function () {
        var slug = chk.getAttribute('data-sel-chk');
        var i = hm.selectedSlugs.indexOf(slug);
        if (chk.checked && i === -1) hm.selectedSlugs.push(slug);
        if (!chk.checked && i !== -1) hm.selectedSlugs.splice(i, 1);
        persistDraft();
        renderHomePane();
      });
    });

    root.querySelectorAll('[data-sel-mv]').forEach(function (b) {
      b.addEventListener('click', function () {
        var parts = b.getAttribute('data-sel-mv').split(':');
        var i = parseInt(parts[0], 10), dir = parseInt(parts[1], 10);
        var j = i + dir;
        if (j < 0 || j >= hm.selectedSlugs.length) return;
        var tmp = hm.selectedSlugs[i]; hm.selectedSlugs[i] = hm.selectedSlugs[j]; hm.selectedSlugs[j] = tmp;
        persistDraft();
        renderHomePane();
      });
    });

    root.querySelectorAll('[data-hero-slug]').forEach(function (sel) {
      sel.addEventListener('change', function () {
        var idx = parseInt(sel.getAttribute('data-hero-slug'), 10);
        var w = wmap[sel.value];
        d.heroSlides[idx].slug = sel.value;
        if (w) {
          d.heroSlides[idx].title = w.name;
          d.heroSlides[idx].sub = w.desc;
        }
        persistDraft();
        renderHomePane();
      });
    });
    root.querySelectorAll('[data-hero-title]').forEach(function (inp) {
      inp.addEventListener('input', function () {
        d.heroSlides[parseInt(inp.getAttribute('data-hero-title'), 10)].title = inp.value;
        persistDraft();
      });
    });
    root.querySelectorAll('[data-hero-sub]').forEach(function (tx) {
      tx.addEventListener('input', function () {
        d.heroSlides[parseInt(tx.getAttribute('data-hero-sub'), 10)].sub = tx.value;
        persistDraft();
      });
    });
    root.querySelectorAll('[data-hero-mv]').forEach(function (b) {
      b.addEventListener('click', function () {
        var p = b.getAttribute('data-hero-mv').split(':'), i = +p[0], j = i + (+p[1]);
        if (j < 0 || j >= d.heroSlides.length) return;
        var t = d.heroSlides[i]; d.heroSlides[i] = d.heroSlides[j]; d.heroSlides[j] = t;
        persistDraft(); renderHomePane();
      });
    });
    root.querySelectorAll('[data-hero-del]').forEach(function (b) {
      b.addEventListener('click', function () {
        if (d.heroSlides.length <= 1) return toast('首屏至少保留 1 帧轮播');
        d.heroSlides.splice(+b.getAttribute('data-hero-del'), 1);
        persistDraft(); renderHomePane();
      });
    });
    root.querySelectorAll('[data-hero-img]').forEach(function (inp) {
      inp.addEventListener('change', function () {
        var f = inp.files && inp.files[0]; if (!f) return;
        var idx = +inp.getAttribute('data-hero-img');
        processImageFile(f, { maxW: 1920, ratio: 16 / 9 }).then(function (res) {
          var path = makeUploadPath('hero-' + d.heroSlides[idx].slug, res.ext);
          state.blobs[path] = res.dataUrl;
          d.heroSlides[idx].src = path;
          persistDraft(); renderHomePane();
          toast('已替换 Hero 首屏视觉图');
        }).catch(function (err) { toast(err.message); });
      });
    });
    root.querySelector('#btnAddHero').addEventListener('click', function () {
      var w = d.works[0];
      d.heroSlides.push({ slug: w.slug, src: w.hero || w.cover, title: w.name, sub: w.desc });
      persistDraft(); renderHomePane();
    });
  }

  /* ------------------------------------------------------------------------
     PANE 2: WORKS BENTO ORDER & CASE EDITOR
     ------------------------------------------------------------------------ */
  function getOrderedWorks() {
    var d = state.data;
    var wmap = {};
    d.works.forEach(function (w) { wmap[w.slug] = w; });
    var res = [];
    var seen = {};
    (d.bentoOrder || []).forEach(function (s) { if (wmap[s] && !seen[s]) { res.push(wmap[s]); seen[s] = true; } });
    d.works.forEach(function (w) { if (!seen[w.slug]) { res.push(w); seen[w.slug] = true; } });
    return res;
  }

  function renderWorksPane() {
    var root = document.getElementById('pane-works');
    var d = state.data;
    var ordered = getOrderedWorks();
    d.bentoOrder = ordered.map(function (w) { return w.slug; });

    var activeWork = ordered.find(function (w) { return w.slug === state.activeWorkSlug; }) || ordered[0];
    if (activeWork) state.activeWorkSlug = activeWork.slug;

    var listHtml = ordered.map(function (w, idx) {
      var grp = Math.floor(idx / 3) + 1;
      var slotInGrp = idx % 3;
      var isPortrait = slotInGrp === 0 && (ordered.length - Math.floor(idx / 3) * 3 >= 3);
      var slotLabel = isPortrait ? ('G' + grp + ' 竖版') : ('G' + grp + ' 横版');
      var inHome = d.home.selectedSlugs.indexOf(w.slug) !== -1;
      return '<div class="witem' + (w.slug === state.activeWorkSlug ? ' is-on' : '') + '" data-pick-work="' + esc(w.slug) + '">' +
        '<img class="witem-thumb" src="' + esc(imgSrc(isPortrait && w.portraitCover ? w.portraitCover : w.cover)) + '" />' +
        '<div class="witem-meta">' +
          '<div class="witem-title">' + esc(w.name) + '</div>' +
          '<div class="witem-sub"><span class="bento-pill ' + (isPortrait ? 'bento-pill--p' : '') + '">' + slotLabel + '</span>' +
          (inHome ? '<span style="color:#ff8c66;">★ 首页</span>' : '') + '<span>' + (w.chapters || []).length + '章</span></div>' +
        '</div>' +
        '<div class="witem-move">' +
          '<button type="button" title="上移 Bento 位次" data-w-mv="' + idx + ':-1">↑</button>' +
          '<button type="button" title="下移 Bento 位次" data-w-mv="' + idx + ':1">↓</button>' +
        '</div>' +
      '</div>';
    }).join('');

    var editorHtml = activeWork ? buildWorkEditorHtml(activeWork) : '<div class="card">暂无作品，请点击左上角新建。</div>';

    root.innerHTML =
      '<div class="pane-hd"><div><h1>作品集 Bento 排序与案例编辑</h1><p>左栏顺序直接决定 /works/ 页面每组「1 竖 2 横」Bento 排列；右侧可编辑全部文案、封面图、章节与高清展板，随时新建作品。</p></div>' +
        '<button type="button" class="btn btn--primary" id="btnNewWork">+ 新建作品全案</button>' +
      '</div>' +
      tokenNoticeBannerHtml() +
      '<div class="works-bench">' +
        '<div class="works-list">' +
          '<div class="works-list-head"><strong>全部作品 (' + ordered.length + ')</strong><span style="font-size:11px;color:var(--mute);">点 ↑↓ 调 Bento 位</span></div>' +
          '<div class="works-list-body">' + listHtml + '</div>' +
        '</div>' +
        '<div id="workEditorArea">' + editorHtml + '</div>' +
      '</div>';

    root.querySelector('#btnNewWork').addEventListener('click', openNewWorkModal);

    root.querySelectorAll('[data-pick-work]').forEach(function (el) {
      el.addEventListener('click', function (e) {
        if (e.target.closest('.witem-move')) return;
        state.activeWorkSlug = el.getAttribute('data-pick-work');
        renderWorksPane();
      });
    });

    root.querySelectorAll('[data-w-mv]').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        var p = btn.getAttribute('data-w-mv').split(':'), i = +p[0], j = i + (+p[1]);
        if (j < 0 || j >= d.bentoOrder.length) return;
        var tmp = d.bentoOrder[i]; d.bentoOrder[i] = d.bentoOrder[j]; d.bentoOrder[j] = tmp;
        persistDraft(); renderWorksPane();
      });
    });

    if (activeWork) bindWorkEditorEvents(activeWork);
  }

  function buildWorkEditorHtml(w) {
    var catsDef = [
      ['catering', '餐饮连锁'], ['tea', '茶饮咖啡'],
      ['identity', '品牌全案 & VI'], ['ip', 'IP 角色 & 插画'], ['proposal', '方向提案']
    ];
    var catChks = catsDef.map(function (c) {
      var on = (w.cats || []).indexOf(c[0]) !== -1;
      return '<label class="chk"><input type="checkbox" data-we-cat="' + c[0] + '"' + (on ? ' checked' : '') + ' />' + c[1] + '</label>';
    }).join('');

    var existingPics = [w.cover, w.portraitCover, w.hero].concat(w.deckSlides || []).filter(Boolean);
    (w.chapters || []).forEach(function (ch) { (ch.figs || []).forEach(function (fg) { existingPics.push(fg.src); }); });
    var uniqPics = [];
    existingPics.forEach(function (p) { if (uniqPics.indexOf(p) === -1) uniqPics.push(p); });

    function picSelect(key, curVal) {
      return '<select class="sel" style="font-size:11px;padding:4px 8px;" data-pic-pick="' + key + '">' +
        '<option value="">— 从本案已有画册/展板快速选用 —</option>' +
        uniqPics.map(function (p) {
          var lbl = p.split('/').slice(-2).join('/');
          return '<option value="' + esc(p) + '"' + (p === curVal ? ' selected' : '') + '>' + esc(lbl) + '</option>';
        }).join('') +
      '</select>';
    }

    var chapsHtml = (w.chapters || []).map(function (ch, ci) {
      var figsHtml = (ch.figs || []).map(function (fg, fi) {
        return '<div class="fig-card">' +
          '<div class="fig-card-img"><img src="' + esc(imgSrc(fg.src)) + '" /></div>' +
          '<input class="inp" style="font-size:12px;padding:5px 8px;" data-fig-cap="' + ci + ':' + fi + '" value="' + esc(fg.caption || '') + '" placeholder="图片说明" />' +
          '<div class="fig-card-bar">' +
            '<button type="button" class="tag-toggle ' + (fg.full ? 'is-full' : '') + '" data-fig-full="' + ci + ':' + fi + '">' + (fg.full ? '通栏大图 FULL' : '双栏拼图 HALF') + '</button>' +
            '<div style="display:flex;gap:3px;">' +
              '<button type="button" class="btn btn--sm" style="height:22px;padding:0 6px;" data-fig-mv="' + ci + ':' + fi + ':-1">←</button>' +
              '<button type="button" class="btn btn--sm" style="height:22px;padding:0 6px;" data-fig-mv="' + ci + ':' + fi + ':1">→</button>' +
              '<button type="button" class="btn btn--sm btn--danger" style="height:22px;padding:0 6px;" data-fig-del="' + ci + ':' + fi + '">×</button>' +
            '</div>' +
          '</div>' +
        '</div>';
      }).join('');

      return '<div class="chap-card">' +
        '<div class="chap-top"><strong>第 ' + String(ci + 1).padStart(2, '0') + ' 章</strong>' +
          '<div style="display:flex;gap:6px;">' +
            '<button type="button" class="btn btn--sm" data-ch-mv="' + ci + ':-1">↑</button>' +
            '<button type="button" class="btn btn--sm" data-ch-mv="' + ci + ':1">↓</button>' +
            '<button type="button" class="btn btn--sm btn--danger" data-ch-del="' + ci + '">删除本章</button>' +
          '</div>' +
        '</div>' +
        '<div class="grid-2">' +
          '<div class="fg"><label>章节短标签 <span>如 挑战 / 字体</span></label><input class="inp" data-ch-lbl="' + ci + '" value="' + esc(ch.label || '') + '" /></div>' +
          '<div class="fg"><label>章节大标题</label><input class="inp" data-ch-hd="' + ci + '" value="' + esc(ch.heading || '') + '" /></div>' +
        '</div>' +
        '<div class="fg"><label>章节阐述正文</label><textarea class="txa" style="min-height:60px;" data-ch-bd="' + ci + '">' + esc(ch.body || '') + '</textarea></div>' +
        '<div class="dropzone" data-ch-drop="' + ci + '">+ 点击或拖入图片到第 ' + (ci + 1) + ' 章（支持批量多选）<input type="file" accept="image/*" multiple class="vh-file" /></div>' +
        '<div class="fig-grid">' + figsHtml + '</div>' +
      '</div>';
    }).join('');

    var deckThumbs = (w.deckSlides || []).map(function (src, si) {
      return '<div class="fig-card" style="padding:6px;">' +
        '<div class="fig-card-img" style="aspect-ratio:16/9;"><img src="' + esc(imgSrc(src)) + '" /></div>' +
        '<div class="fig-card-bar"><span style="font-size:11px;color:var(--mute);">' + String(si + 1).padStart(2, '0') + '</span>' +
          '<div style="display:flex;gap:3px;">' +
            '<button type="button" class="btn btn--sm" style="height:22px;padding:0 6px;" data-dk-mv="' + si + ':-1">←</button>' +
            '<button type="button" class="btn btn--sm" style="height:22px;padding:0 6px;" data-dk-mv="' + si + ':1">→</button>' +
            '<button type="button" class="btn btn--sm btn--danger" style="height:22px;padding:0 6px;" data-dk-del="' + si + '">×</button>' +
          '</div>' +
        '</div>' +
      '</div>';
    }).join('');

    return '<div class="card">' +
      '<div class="card-h">' +
        '<span>正在编辑：<strong>' + esc(w.name) + '</strong> <small>/' + esc(w.slug) + '/</small></span>' +
        '<div style="display:flex;gap:8px;">' +
          '<a class="btn btn--sm" id="btnPreviewCase" href="../works/view/index.html?draft=1&slug=' + encodeURIComponent(w.slug) + '" target="_blank">预览此案例页 ↗</a>' +
          '<button type="button" class="btn btn--sm btn--danger" id="btnDeleteWork">删除该作品</button>' +
        '</div>' +
      '</div>' +
      '<div class="grid-3">' +
        '<div class="fg"><label>项目中文名称</label><input class="inp" id="weName" value="' + esc(w.name) + '" /></div>' +
        '<div class="fg"><label>英文副标 / 年份标注</label><input class="inp" id="weEn" value="' + esc(w.en || '') + '" /></div>' +
        '<div class="fg"><label>年份 &amp; 分类副标题 <span>如 餐饮连锁 · 品牌重塑</span></label>' +
          '<div style="display:grid;grid-template-columns:80px 1fr;gap:6px;"><input class="inp" id="weYear" value="' + esc(w.year || '') + '" /><input class="inp" id="weCatLbl" value="' + esc(w.catLabel || '') + '" /></div>' +
        '</div>' +
      '</div>' +
      '<div class="fg"><label>案例详页主标语 Headline <span>展示在案例顶部右侧 40px</span></label><input class="inp" id="weHeadline" value="' + esc(w.headline || '') + '" /></div>' +
      '<div class="fg"><label>卡片悬停一句简介 <span>悬停在 Selected Work / Bento 卡片时显现</span></label><input class="inp" id="weDesc" value="' + esc(w.desc || '') + '" /></div>' +
      '<div class="grid-2">' +
        '<div class="fg"><label>所属分类（用于 /works 筛选）</label><div class="chk-row" style="padding:6px 0;">' + catChks + '</div></div>' +
        '<div class="fg"><label>交付范围 Service <span>英文或中文标签，以 / 分隔</span></label><input class="inp" id="weScope" value="' + esc((w.scope || []).join(' / ')) + '" /></div>' +
      '</div>' +
      '<div class="grid-2">' +
        '<div class="fg"><label>概览首段摘要 Lead Summary</label><textarea class="txa" id="weLead">' + esc(w.leadSummary || '') + '</textarea></div>' +
        '<div class="fg"><label>展开后完整策略故事 Extra Story</label><textarea class="txa" id="weStory">' + esc(w.extraStory || '') + '</textarea></div>' +
      '</div>' +
    '</div>' +
    '<div class="card">' +
      '<div class="card-h">三大视觉封面图位 <small>勾选「自动按比例裁切」上传即自动契合参考站卡片无白边比例</small></div>' +
      '<div style="margin-bottom:10px;"><label class="chk"><input type="checkbox" id="chkAutoCrop" checked />上传封面时自动居中适配画幅比例（横图 820:496 / 竖图 820:1012）</label></div>' +
      '<div class="grid-3">' +
        '<div class="cover-slot">' +
          '<div style="font-size:12px;font-weight:500;">横版列表封面 (820:496)</div>' +
          '<div class="cover-preview"><img src="' + esc(imgSrc(w.cover)) + '" /></div>' +
          '<button type="button" class="btn btn--sm" data-pick-btn style="justify-content:center;">上传替换横版封面</button>' +
          '<input type="file" accept="image/*" class="vh-file" data-cov-up="cover" />' +
          picSelect('cover', w.cover) +
        '</div>' +
        '<div class="cover-slot">' +
          '<div style="font-size:12px;font-weight:500;">Bento 竖版主图 (820:1012)</div>' +
          '<div class="cover-preview cover-preview--p"><img src="' + esc(imgSrc(w.portraitCover || w.cover)) + '" /></div>' +
          '<button type="button" class="btn btn--sm" data-pick-btn style="justify-content:center;">上传替换竖版封面</button>' +
          '<input type="file" accept="image/*" class="vh-file" data-cov-up="portraitCover" />' +
          picSelect('portraitCover', w.portraitCover) +
        '</div>' +
        '<div class="cover-slot">' +
          '<div style="font-size:12px;font-weight:500;">案例页全屏 Hero (16:9)</div>' +
          '<div class="cover-preview"><img src="' + esc(imgSrc(w.hero || w.cover)) + '" /></div>' +
          '<button type="button" class="btn btn--sm" data-pick-btn style="justify-content:center;">上传替换案例 Hero</button>' +
          '<input type="file" accept="image/*" class="vh-file" data-cov-up="hero" />' +
          picSelect('hero', w.hero) +
        '</div>' +
      '</div>' +
    '</div>' +
    '<div class="card">' +
      '<div class="card-h"><span>案例章节与展板编排 (' + (w.chapters || []).length + ' 章)</span><button type="button" class="btn btn--sm btn--primary" id="btnAddChapter">+ 新增章节</button></div>' +
      chapsHtml +
    '</div>' +
    '<div class="card">' +
      '<div class="card-h"><span>高清全屏画册 Lightbox 队列 (' + (w.deckSlides || []).length + 'P)</span>' +
        '<div style="display:flex;gap:8px;">' +
          '<button type="button" class="btn btn--sm" id="btnSyncDeckFromChaps">从上方章节图片一键同步</button>' +
          '<button type="button" class="btn btn--sm btn--primary" data-pick-btn>+ 批量添加画册图片</button>' +
          '<input type="file" accept="image/*" multiple id="inpAddDeckSlides" class="vh-file" />' +
        '</div>' +
      '</div>' +
      '<div class="fig-grid" style="grid-template-columns:repeat(auto-fill, minmax(150px, 1fr));">' + deckThumbs + '</div>' +
    '</div>';
  }

  function bindWorkEditorEvents(w) {
    var area = document.getElementById('workEditorArea');
    if (!area) return;

    wireUploadButtons(area);

    var previewLink = area.querySelector('#btnPreviewCase');
    if (previewLink) previewLink.addEventListener('click', function () { persistDraft(); });

    area.querySelector('#btnDeleteWork').addEventListener('click', function () {
      if (state.data.works.length <= 1) return toast('至少需保留 1 个作品');
      if (!confirm('确定从当前草稿删除作品「' + w.name + '」吗？（可在点“发布”前通过“还原线上版”撤销）')) return;
      state.data.works = state.data.works.filter(function (x) { return x.slug !== w.slug; });
      state.data.bentoOrder = (state.data.bentoOrder || []).filter(function (s) { return s !== w.slug; });
      state.data.home.selectedSlugs = (state.data.home.selectedSlugs || []).filter(function (s) { return s !== w.slug; });
      state.activeWorkSlug = state.data.works[0].slug;
      persistDraft(); renderWorksPane();
      toast('已移除作品「' + w.name + '」');
    });

    area.querySelector('#weName').addEventListener('input', function (e) { w.name = e.target.value; persistDraft(); });
    area.querySelector('#weEn').addEventListener('input', function (e) { w.en = e.target.value; persistDraft(); });
    area.querySelector('#weYear').addEventListener('input', function (e) { w.year = e.target.value; persistDraft(); });
    area.querySelector('#weCatLbl').addEventListener('input', function (e) { w.catLabel = e.target.value; persistDraft(); });
    area.querySelector('#weHeadline').addEventListener('input', function (e) { w.headline = e.target.value; persistDraft(); });
    area.querySelector('#weDesc').addEventListener('input', function (e) { w.desc = e.target.value; persistDraft(); });
    area.querySelector('#weLead').addEventListener('input', function (e) { w.leadSummary = e.target.value; persistDraft(); });
    area.querySelector('#weStory').addEventListener('input', function (e) { w.extraStory = e.target.value; persistDraft(); });
    area.querySelector('#weScope').addEventListener('input', function (e) {
      w.scope = e.target.value.split(/[\/,，]/).map(function (s) { return s.trim(); }).filter(Boolean);
      persistDraft();
    });
    area.querySelectorAll('[data-we-cat]').forEach(function (chk) {
      chk.addEventListener('change', function () {
        var c = chk.getAttribute('data-we-cat');
        w.cats = w.cats || [];
        var i = w.cats.indexOf(c);
        if (chk.checked && i === -1) w.cats.push(c);
        if (!chk.checked && i !== -1) w.cats.splice(i, 1);
        persistDraft();
      });
    });

    area.querySelectorAll('[data-cov-up]').forEach(function (inp) {
      inp.addEventListener('change', function () {
        var f = inp.files && inp.files[0]; if (!f) return;
        var key = inp.getAttribute('data-cov-up');
        var crop = area.querySelector('#chkAutoCrop').checked;
        var opts = { maxW: key === 'hero' ? 1800 : 1280 };
        if (crop) {
          if (key === 'cover') opts.ratio = 820 / 496;
          else if (key === 'portraitCover') opts.ratio = 820 / 1012;
          else if (key === 'hero') opts.ratio = 16 / 9;
        }
        processImageFile(f, opts).then(function (res) {
          var path = makeUploadPath(w.slug + '-' + key, res.ext);
          state.blobs[path] = res.dataUrl;
          w[key] = path;
          persistDraft(); renderWorksPane();
          toast('已上传并应用新封面');
        }).catch(function (err) { toast(err.message); });
      });
    });
    area.querySelectorAll('[data-pic-pick]').forEach(function (sel) {
      sel.addEventListener('change', function () {
        if (!sel.value) return;
        w[sel.getAttribute('data-pic-pick')] = sel.value;
        persistDraft(); renderWorksPane();
      });
    });

    area.querySelector('#btnAddChapter').addEventListener('click', function () {
      w.chapters = w.chapters || [];
      w.chapters.push({ label: '新章节', heading: '章节视觉阐述', body: '在这里补充本章节的设计思考与落地细节。', figs: [] });
      persistDraft(); renderWorksPane();
    });
    area.querySelectorAll('[data-ch-lbl]').forEach(function (inp) {
      inp.addEventListener('input', function () { w.chapters[+inp.getAttribute('data-ch-lbl')].label = inp.value; persistDraft(); });
    });
    area.querySelectorAll('[data-ch-hd]').forEach(function (inp) {
      inp.addEventListener('input', function () { w.chapters[+inp.getAttribute('data-ch-hd')].heading = inp.value; persistDraft(); });
    });
    area.querySelectorAll('[data-ch-bd]').forEach(function (tx) {
      tx.addEventListener('input', function () { w.chapters[+tx.getAttribute('data-ch-bd')].body = tx.value; persistDraft(); });
    });
    area.querySelectorAll('[data-ch-mv]').forEach(function (b) {
      b.addEventListener('click', function () {
        var p = b.getAttribute('data-ch-mv').split(':'), i = +p[0], j = i + (+p[1]);
        if (j < 0 || j >= w.chapters.length) return;
        var t = w.chapters[i]; w.chapters[i] = w.chapters[j]; w.chapters[j] = t;
        persistDraft(); renderWorksPane();
      });
    });
    area.querySelectorAll('[data-ch-del]').forEach(function (b) {
      b.addEventListener('click', function () {
        w.chapters.splice(+b.getAttribute('data-ch-del'), 1);
        persistDraft(); renderWorksPane();
      });
    });

    area.querySelectorAll('[data-ch-drop]').forEach(function (dz) {
      var ci = +dz.getAttribute('data-ch-drop');
      bindDropZone(dz, function (files) {
        Promise.all(files.map(function (f) {
          return processImageFile(f, { maxW: 1680 }).then(function (res) {
            var path = makeUploadPath(w.slug + '-ch' + (ci + 1), res.ext);
            state.blobs[path] = res.dataUrl;
            return { src: path, caption: f.name.replace(/\.[^.]+$/, ''), full: w.chapters[ci].figs.length === 0 };
          });
        })).then(function (newFigs) {
          w.chapters[ci].figs = w.chapters[ci].figs.concat(newFigs);
          w.deckSlides = (w.deckSlides || []).concat(newFigs.map(function (x) { return x.src; }));
          w.pages = Math.max(w.pages || 1, w.deckSlides.length);
          persistDraft(); renderWorksPane();
          toast('已添加 ' + newFigs.length + ' 张展板图片');
        }).catch(function (err) { toast(err.message); });
      });
    });

    area.querySelectorAll('[data-fig-cap]').forEach(function (inp) {
      inp.addEventListener('input', function () {
        var p = inp.getAttribute('data-fig-cap').split(':');
        w.chapters[+p[0]].figs[+p[1]].caption = inp.value;
        persistDraft();
      });
    });
    area.querySelectorAll('[data-fig-full]').forEach(function (b) {
      b.addEventListener('click', function () {
        var p = b.getAttribute('data-fig-full').split(':');
        var fg = w.chapters[+p[0]].figs[+p[1]];
        fg.full = !fg.full;
        persistDraft(); renderWorksPane();
      });
    });
    area.querySelectorAll('[data-fig-mv]').forEach(function (b) {
      b.addEventListener('click', function () {
        var p = b.getAttribute('data-fig-mv').split(':'), ci = +p[0], fi = +p[1], fj = fi + (+p[2]);
        var arr = w.chapters[ci].figs;
        if (fj < 0 || fj >= arr.length) return;
        var t = arr[fi]; arr[fi] = arr[fj]; arr[fj] = t;
        persistDraft(); renderWorksPane();
      });
    });
    area.querySelectorAll('[data-fig-del]').forEach(function (b) {
      b.addEventListener('click', function () {
        var p = b.getAttribute('data-fig-del').split(':');
        w.chapters[+p[0]].figs.splice(+p[1], 1);
        persistDraft(); renderWorksPane();
      });
    });

    area.querySelector('#btnSyncDeckFromChaps').addEventListener('click', function () {
      var list = [];
      (w.chapters || []).forEach(function (ch) {
        (ch.figs || []).forEach(function (fg) { if (list.indexOf(fg.src) === -1) list.push(fg.src); });
      });
      if (!list.length) return toast('章节里还没有图片可同步');
      w.deckSlides = list;
      w.pages = list.length;
      persistDraft(); renderWorksPane();
      toast('已从章节同步 ' + list.length + ' 页高清画册');
    });
    area.querySelector('#inpAddDeckSlides').addEventListener('change', function (e) {
      var files = Array.prototype.slice.call(e.target.files || []); if (!files.length) return;
      Promise.all(files.map(function (f) {
        return processImageFile(f, { maxW: 1680 }).then(function (res) {
          var path = makeUploadPath(w.slug + '-deck', res.ext);
          state.blobs[path] = res.dataUrl;
          return path;
        });
      })).then(function (paths) {
        w.deckSlides = (w.deckSlides || []).concat(paths);
        w.pages = Math.max(w.pages || 1, w.deckSlides.length);
        persistDraft(); renderWorksPane();
        toast('已添加 ' + paths.length + ' 张画册展板');
      });
    });
    area.querySelectorAll('[data-dk-mv]').forEach(function (b) {
      b.addEventListener('click', function () {
        var p = b.getAttribute('data-dk-mv').split(':'), i = +p[0], j = i + (+p[1]);
        if (j < 0 || j >= w.deckSlides.length) return;
        var t = w.deckSlides[i]; w.deckSlides[i] = w.deckSlides[j]; w.deckSlides[j] = t;
        persistDraft(); renderWorksPane();
      });
    });
    area.querySelectorAll('[data-dk-del]').forEach(function (b) {
      b.addEventListener('click', function () {
        w.deckSlides.splice(+b.getAttribute('data-dk-del'), 1);
        w.pages = Math.max(1, w.deckSlides.length);
        persistDraft(); renderWorksPane();
      });
    });
  }

  function openNewWorkModal() {
    openModal(
      '<div class="card-h"><span>新建品牌作品全案</span><button type="button" class="btn btn--sm" id="mClose">取消</button></div>' +
      '<div class="fg"><label>品牌 / 项目名称</label><input class="inp" id="nwName" placeholder="如：山海茶室 · MOUNTEA" /></div>' +
      '<div class="fg"><label>英文路径标识 Slug <span>只能用小写字母、数字和连字符 -，将生成 /works/slug/</span></label><input class="inp" id="nwSlug" placeholder="如：mountain-tea" /></div>' +
      '<div class="fg"><label>英文副标与年份</label><div class="grid-2"><input class="inp" id="nwEn" placeholder="MOUNTEA · Specialty Tea" /><input class="inp" id="nwYear" value="2026" /></div></div>' +
      '<div class="fg"><label>上传主封面图 <span>（建议先传一张代表图，随后可在右侧编辑器完善章节与多图）</span></label><input type="file" id="nwFile" accept="image/*" class="inp" /></div>' +
      '<div style="display:flex;justify-content:flex-end;gap:8px;margin-top:16px;"><button type="button" class="btn btn--primary" id="nwCreate">创建并进入编辑</button></div>',
      function (box) {
        box.querySelector('#mClose').addEventListener('click', closeModal);
        box.querySelector('#nwCreate').addEventListener('click', function () {
          var name = box.querySelector('#nwName').value.trim();
          var slug = box.querySelector('#nwSlug').value.trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-|-$/g, '');
          if (!name) return toast('请填写项目名称');
          if (!slug) slug = 'brand-' + Date.now().toString(36);
          if (state.data.works.some(function (x) { return x.slug === slug; })) return toast('该 Slug 已存在，请换一个');

          var fileInp = box.querySelector('#nwFile');
          var createWithCover = function (covPath, heroPath) {
            var newWork = {
              slug: slug,
              name: name,
              en: box.querySelector('#nwEn').value.trim() || 'Brand Identity System',
              headline: name + ' 品牌视觉识别全案',
              year: box.querySelector('#nwYear').value.trim() || '2026',
              cats: ['catering', 'identity'],
              catLabel: '品牌全案 · 视觉系统',
              scope: ['Brand Identity', 'Packaging', 'Signage'],
              pages: 1,
              desc: name + ' 全案视觉与标志系统重塑。',
              leadSummary: '围绕 ' + name + ' 品牌基因进行视觉策略梳理与识别重铸。',
              extraStory: '完整涵盖主标志字标、标准配色、包材体系与实体门店导视应用。',
              hero: heroPath,
              cover: covPath,
              portraitCover: covPath,
              chapters: [{ label: '核心识别', heading: name + ' 主视觉系统', body: '标准字标、图形比例与实景落地应用展示。', figs: [{ src: heroPath, caption: name + ' 视觉展板', full: true }] }],
              deckSlides: [heroPath]
            };
            state.data.works.unshift(newWork);
            state.data.bentoOrder = [slug].concat(state.data.bentoOrder || []);
            state.activeWorkSlug = slug;
            persistDraft();
            closeModal();
            renderWorksPane();
            toast('已新建作品「' + name + '」，可继续传图完善章节');
          };

          if (fileInp.files && fileInp.files[0]) {
            Promise.all([
              processImageFile(fileInp.files[0], { maxW: 1280, ratio: 820 / 496 }),
              processImageFile(fileInp.files[0], { maxW: 1800 })
            ]).then(function (arr) {
              var cPath = makeUploadPath(slug + '-cover', arr[0].ext);
              var hPath = makeUploadPath(slug + '-hero', arr[1].ext);
              state.blobs[cPath] = arr[0].dataUrl;
              state.blobs[hPath] = arr[1].dataUrl;
              createWithCover(cPath, hPath);
            }).catch(function (err) { toast(err.message); });
          } else {
            createWithCover('assets/img/covers/l-dao-cheng.jpg', 'assets/img/covers/l-dao-cheng.jpg');
          }
        });
      }
    );
  }

  /* ------------------------------------------------------------------------
     PANE 3: LETTERING & BRAND MARKS
     ------------------------------------------------------------------------ */
  function renderSpecsPane() {
    var root = document.getElementById('pane-specs');
    var d = state.data;

    var fontCards = d.lettering.map(function (it, idx) {
      return '<div class="spec-card">' +
        '<div class="spec-img"><img src="' + esc(imgSrc(it.src)) + '" /></div>' +
        '<input class="inp" style="font-size:12px;padding:5px 8px;" data-lt-lbl="' + idx + '" value="' + esc(it.label) + '" />' +
        '<div class="fig-card-bar">' +
          '<button type="button" class="btn btn--sm" data-lt-mv="' + idx + ':-1">←</button>' +
          '<button type="button" class="btn btn--sm" data-lt-mv="' + idx + ':1">→</button>' +
          '<button type="button" class="btn btn--sm btn--danger" data-lt-del="' + idx + '">×</button>' +
        '</div>' +
      '</div>';
    }).join('');

    var markCards = d.marks.map(function (m, idx) {
      return '<div class="spec-card">' +
        '<div class="spec-img"><img src="' + esc(imgSrc(m.src)) + '" /></div>' +
        '<input class="inp" style="font-size:12px;padding:5px 8px;" data-mk-nm="' + idx + '" value="' + esc(m.name) + '" />' +
        '<div class="fig-card-bar">' +
          '<button type="button" class="btn btn--sm" data-mk-mv="' + idx + ':-1">←</button>' +
          '<button type="button" class="btn btn--sm" data-mk-mv="' + idx + ':1">→</button>' +
          '<button type="button" class="btn btn--sm btn--danger" data-mk-del="' + idx + '">×</button>' +
        '</div>' +
      '</div>';
    }).join('');

    root.innerHTML =
      '<div class="pane-hd"><div><h1>原创字形标本 &amp; 品牌印记库</h1><p>建议上传白色或浅米色透明背景 PNG，自动呈现在深黑展柜中（支持 /works 横向画廊与首页 Clients 跑马灯）。</p></div></div>' +
      tokenNoticeBannerHtml() +
      '<div class="card">' +
        '<div class="card-h"><span>Original Lettering 原创字形 (' + d.lettering.length + ' 组)</span>' +
          '<button type="button" class="btn btn--sm btn--primary" data-pick-btn>+ 上传新字形 PNG</button>' +
          '<input type="file" accept="image/*" multiple id="inpAddLettering" class="vh-file" />' +
        '</div>' +
        '<div class="spec-grid">' + fontCards + '</div>' +
      '</div>' +
      '<div class="card">' +
        '<div class="card-h"><span>Brand Marks 标志印记 (' + d.marks.length + ' 枚)</span>' +
          '<div style="display:flex;gap:8px;">' +
            '<button type="button" class="btn btn--sm" id="btnSyncMarquee">同步更新首页 Clients 走马灯</button>' +
            '<button type="button" class="btn btn--sm btn--primary" data-pick-btn>+ 上传新标志 PNG</button>' +
            '<input type="file" accept="image/*" multiple id="inpAddMark" class="vh-file" />' +
          '</div>' +
        '</div>' +
        '<div class="spec-grid">' + markCards + '</div>' +
      '</div>';

    wireUploadButtons(root);

    root.querySelector('#inpAddLettering').addEventListener('change', function (e) {
      var files = Array.prototype.slice.call(e.target.files || []); if (!files.length) return;
      Promise.all(files.map(function (f) {
        return processImageFile(f, { maxW: 1100, keepPng: true }).then(function (res) {
          var path = makeUploadPath('lettering', res.ext);
          state.blobs[path] = res.dataUrl;
          var n = d.lettering.length + 1;
          d.lettering.push({ id: n, src: path, label: 'LETTERING · ' + String(n).padStart(2, '0') });
        });
      })).then(function () { persistDraft(); renderSpecsPane(); toast('已新增字形标本'); });
    });

    root.querySelector('#inpAddMark').addEventListener('change', function (e) {
      var files = Array.prototype.slice.call(e.target.files || []); if (!files.length) return;
      Promise.all(files.map(function (f) {
        return processImageFile(f, { maxW: 900, keepPng: true }).then(function (res) {
          var path = makeUploadPath('mark', res.ext);
          state.blobs[path] = res.dataUrl;
          var base = f.name.replace(/\.[^.]+$/, '');
          d.marks.push({ slug: base, src: path, name: String(d.marks.length + 1).padStart(2, '0') + ' · ' + base, row: 2 });
        });
      })).then(function () { persistDraft(); renderSpecsPane(); toast('已新增品牌印记'); });
    });

    root.querySelector('#btnSyncMarquee').addEventListener('click', function () {
      var half = Math.ceil(d.marks.length / 2);
      d.marqueeRow1 = d.marks.slice(0, half).map(function (m) { return { src: m.src, name: m.name }; });
      d.marqueeRow2 = d.marks.slice(half).map(function (m) { return { src: m.src, name: m.name }; });
      persistDraft();
      toast('已将当前全部 ' + d.marks.length + ' 枚印记平均分配至首页两行 Clients 走马灯');
    });

    root.querySelectorAll('[data-lt-lbl]').forEach(function (inp) {
      inp.addEventListener('input', function () { d.lettering[+inp.getAttribute('data-lt-lbl')].label = inp.value; persistDraft(); });
    });
    root.querySelectorAll('[data-lt-mv]').forEach(function (b) {
      b.addEventListener('click', function () {
        var p = b.getAttribute('data-lt-mv').split(':'), i = +p[0], j = i + (+p[1]);
        if (j < 0 || j >= d.lettering.length) return;
        var t = d.lettering[i]; d.lettering[i] = d.lettering[j]; d.lettering[j] = t;
        persistDraft(); renderSpecsPane();
      });
    });
    root.querySelectorAll('[data-lt-del]').forEach(function (b) {
      b.addEventListener('click', function () { d.lettering.splice(+b.getAttribute('data-lt-del'), 1); persistDraft(); renderSpecsPane(); });
    });

    root.querySelectorAll('[data-mk-nm]').forEach(function (inp) {
      inp.addEventListener('input', function () { d.marks[+inp.getAttribute('data-mk-nm')].name = inp.value; persistDraft(); });
    });
    root.querySelectorAll('[data-mk-mv]').forEach(function (b) {
      b.addEventListener('click', function () {
        var p = b.getAttribute('data-mk-mv').split(':'), i = +p[0], j = i + (+p[1]);
        if (j < 0 || j >= d.marks.length) return;
        var t = d.marks[i]; d.marks[i] = d.marks[j]; d.marks[j] = t;
        persistDraft(); renderSpecsPane();
      });
    });
    root.querySelectorAll('[data-mk-del]').forEach(function (b) {
      b.addEventListener('click', function () { d.marks.splice(+b.getAttribute('data-mk-del'), 1); persistDraft(); renderSpecsPane(); });
    });
  }

  /* ------------------------------------------------------------------------
     PANE 4: ABOUT / SERVICES / FAQ / CONTACT (100% Editable)
     ------------------------------------------------------------------------ */
  function renderPagesPane() {
    var root = document.getElementById('pane-pages');
    var d = state.data;
    var ct = d.contact;
    var ab = d.about;
    var sv = d.services;

    var statsHtml = ab.stats.map(function (st, i) {
      return '<div style="display:grid;grid-template-columns:80px 70px 1fr;gap:8px;margin-bottom:8px;">' +
        '<input class="inp" type="number" data-st-num="' + i + '" value="' + esc(st.num) + '" />' +
        '<input class="inp" data-st-suf="' + i + '" value="' + esc(st.suffix) + '" placeholder="单位" />' +
        '<input class="inp" data-st-lbl="' + i + '" value="' + esc(st.label) + '" />' +
      '</div>';
    }).join('');

    var discHtml = ab.disciplines.map(function (dc, i) {
      return '<div class="chap-card" style="padding:12px;">' +
        '<div style="display:grid;grid-template-columns:64px 1fr 1fr auto;gap:8px;align-items:center;margin-bottom:8px;">' +
          '<img src="' + esc(imgSrc(dc.img)) + '" style="width:64px;height:44px;border-radius:5px;object-fit:cover;" />' +
          '<input class="inp" data-dc-t="' + i + '" value="' + esc(dc.title) + '" placeholder="中文标题" />' +
          '<input class="inp" data-dc-e="' + i + '" value="' + esc(dc.en) + '" placeholder="英文标签" />' +
          '<div><button type="button" class="btn btn--sm" data-pick-btn>换图</button><input type="file" accept="image/*" class="vh-file" data-dc-img="' + i + '" /></div>' +
        '</div>' +
        '<textarea class="txa" style="min-height:50px;" data-dc-d="' + i + '">' + esc(dc.desc) + '</textarea>' +
      '</div>';
    }).join('');

    var msHtml = ab.milestones.map(function (m, i) {
      return '<div class="chap-card" style="padding:12px;">' +
        '<div style="display:grid;grid-template-columns:64px 80px 1fr 1fr auto;gap:8px;align-items:center;margin-bottom:8px;">' +
          '<img src="' + esc(imgSrc(m.img)) + '" style="width:64px;height:44px;border-radius:5px;object-fit:cover;" />' +
          '<input class="inp" data-ms-y="' + i + '" value="' + esc(m.year) + '" />' +
          '<input class="inp" data-ms-t="' + i + '" value="' + esc(m.title) + '" />' +
          '<input class="inp" data-ms-e="' + i + '" value="' + esc(m.en) + '" />' +
          '<div><button type="button" class="btn btn--sm" data-pick-btn>换图</button><input type="file" accept="image/*" class="vh-file" data-ms-img="' + i + '" /></div>' +
        '</div>' +
        '<textarea class="txa" style="min-height:48px;" data-ms-d="' + i + '">' + esc(m.desc) + '</textarea>' +
      '</div>';
    }).join('');

    var capsHtml = sv.capabilities.map(function (c, i) {
      return '<div class="chap-card" style="padding:12px;">' +
        '<div style="display:grid;grid-template-columns:64px 1fr 1fr auto;gap:8px;align-items:center;margin-bottom:8px;">' +
          '<img src="' + esc(imgSrc(c.img)) + '" style="width:64px;height:44px;border-radius:5px;object-fit:cover;" />' +
          '<input class="inp" data-cp-t="' + i + '" value="' + esc(c.title) + '" />' +
          '<input class="inp" data-cp-e="' + i + '" value="' + esc(c.en) + '" />' +
          '<div><button type="button" class="btn btn--sm" data-pick-btn>换图</button><input type="file" accept="image/*" class="vh-file" data-cp-img="' + i + '" /></div>' +
        '</div>' +
        '<input class="inp" style="margin-bottom:6px;" data-cp-l="' + i + '" value="' + esc(c.lead) + '" placeholder="核心金句" />' +
        '<textarea class="txa" style="min-height:48px;margin-bottom:6px;" data-cp-d="' + i + '">' + esc(c.desc) + '</textarea>' +
        '<input class="inp" data-cp-tags="' + i + '" value="' + esc((c.tags || []).join(' / ')) + '" placeholder="交付标签，以 / 分隔" />' +
      '</div>';
    }).join('');

    var stepsHtml = sv.steps.map(function (s, i) {
      return '<div class="grid-3" style="margin-bottom:8px;">' +
        '<input class="inp" data-sp-t="' + i + '" value="' + esc(s.title) + '" />' +
        '<input class="inp" data-sp-e="' + i + '" value="' + esc(s.en) + '" />' +
        '<input class="inp" data-sp-d="' + i + '" value="' + esc(s.desc) + '" />' +
      '</div>';
    }).join('');

    var faqHtml = d.faq.items.map(function (f, i) {
      return '<div class="chap-card" style="padding:12px;">' +
        '<div class="grid-2">' +
          '<div class="fg"><label>问题 ' + esc(f.num) + '</label><input class="inp" data-fq-q="' + i + '" value="' + esc(f.q) + '" /></div>' +
          '<div class="fg"><label>英文副标</label><input class="inp" data-fq-en="' + i + '" value="' + esc(f.en) + '" /></div>' +
        '</div>' +
        '<div class="fg" style="margin:0;"><label>回答内容</label><textarea class="txa" style="min-height:54px;" data-fq-a="' + i + '">' + esc(f.a) + '</textarea></div>' +
      '</div>';
    }).join('');

    root.innerHTML =
      '<div class="pane-hd"><div><h1>关于 / 服务 / FAQ 与联系方式</h1><p>全站 Footer 联系信息、关于页简介与年表、服务能力矩阵及 FAQ 常见问答全部可直接修改。</p></div></div>' +
      tokenNoticeBannerHtml() +
      '<div class="card">' +
        '<div class="card-h">全站 Contact 页脚与个人品牌名称</div>' +
        '<div class="grid-3">' +
          '<div class="fg"><label>手机号码（展示 / 复制）</label><div class="grid-2"><input class="inp" id="ctPhoneDisp" value="' + esc(ct.phoneDisplay) + '" /><input class="inp" id="ctPhoneRaw" value="' + esc(ct.phoneRaw) + '" /></div></div>' +
          '<div class="fg"><label>微信号</label><input class="inp" id="ctWechat" value="' + esc(ct.wechat) + '" /></div>' +
          '<div class="fg"><label>电子邮箱</label><input class="inp" id="ctEmail" value="' + esc(ct.email) + '" /></div>' +
        '</div>' +
        '<div class="grid-2">' +
          '<div class="fg"><label>地点 &amp; 在线时段</label><div class="grid-2"><input class="inp" id="ctLoc" value="' + esc(ct.location) + '" /><input class="inp" id="ctHours" value="' + esc(ct.hours) + '" /></div></div>' +
          '<div class="fg"><label>底部版权与署名</label><div class="grid-2"><input class="inp" id="stCopy" value="' + esc(d.studio.footerCopyright) + '" /><input class="inp" id="stLoc" value="' + esc(d.studio.footerLocation) + '" /></div></div>' +
        '</div>' +
        '<div class="fg"><label>Contact 左侧导语</label><textarea class="txa" id="ctLead" style="min-height:60px;">' + esc(ct.lead) + '</textarea></div>' +
      '</div>' +
      '<div class="card">' +
        '<div class="card-h">About 关于页主文案、个人简介与数字指标</div>' +
        '<div class="fg"><label>About 页大标题</label><textarea class="txa" id="abIntro">' + esc(ab.introStatement) + '</textarea></div>' +
        '<div class="fg"><label>Principal 个人简介（每行一段）</label><textarea class="txa" id="abBio" style="min-height:90px;">' + esc(ab.bioParagraphs.map(function (p) { return p.replace(/<[^>]+>/g, ''); }).join('\n')) + '</textarea></div>' +
        '<div class="fg"><label>Join Us 说明文案</label><input class="inp" id="abJoin" value="' + esc(ab.joinCopy) + '" /></div>' +
        '<div class="fg"><label>4 项数字战绩（数字 / 后缀 / 标签）</label>' + statsHtml + '</div>' +
      '</div>' +
      '<div class="card">' +
        '<div class="card-h">About 核心专长 (4 项) 与发展年表 (5 年份)</div>' +
        discHtml + msHtml +
      '</div>' +
      '<div class="card">' +
        '<div class="card-h">Services 交付体系：大标题、6 大能力与 6 步流程</div>' +
        '<div class="fg"><label>Services 页首大标题</label><textarea class="txa" id="svIntro">' + esc(sv.introStatement) + '</textarea></div>' +
        capsHtml +
        '<div class="fg"><label>六步标准工作流（标题 / 英文 / 说明）</label>' + stepsHtml + '</div>' +
      '</div>' +
      '<div class="card">' +
        '<div class="card-h">FAQ 常见问答 (' + d.faq.items.length + ' 条)</div>' +
        faqHtml +
      '</div>';

    wireUploadButtons(root);

    root.querySelector('#ctPhoneDisp').addEventListener('input', function (e) { ct.phoneDisplay = e.target.value; persistDraft(); });
    root.querySelector('#ctPhoneRaw').addEventListener('input', function (e) { ct.phoneRaw = e.target.value; persistDraft(); });
    root.querySelector('#ctWechat').addEventListener('input', function (e) { ct.wechat = e.target.value; persistDraft(); });
    root.querySelector('#ctEmail').addEventListener('input', function (e) { ct.email = e.target.value; persistDraft(); });
    root.querySelector('#ctLoc').addEventListener('input', function (e) { ct.location = e.target.value; persistDraft(); });
    root.querySelector('#ctHours').addEventListener('input', function (e) { ct.hours = e.target.value; persistDraft(); });
    root.querySelector('#ctLead').addEventListener('input', function (e) { ct.lead = e.target.value; persistDraft(); });
    root.querySelector('#stCopy').addEventListener('input', function (e) { d.studio.footerCopyright = e.target.value; persistDraft(); });
    root.querySelector('#stLoc').addEventListener('input', function (e) { d.studio.footerLocation = e.target.value; persistDraft(); });
    root.querySelector('#abIntro').addEventListener('input', function (e) { ab.introStatement = e.target.value; persistDraft(); });
    root.querySelector('#abBio').addEventListener('input', function (e) {
      ab.bioParagraphs = e.target.value.split(/\n+/).map(function (s) { return s.trim(); }).filter(Boolean);
      persistDraft();
    });
    root.querySelector('#abJoin').addEventListener('input', function (e) { ab.joinCopy = e.target.value; persistDraft(); });
    root.querySelector('#svIntro').addEventListener('input', function (e) { sv.introStatement = e.target.value; persistDraft(); });

    root.querySelectorAll('[data-st-num]').forEach(function (inp) {
      inp.addEventListener('input', function () { ab.stats[+inp.getAttribute('data-st-num')].num = parseInt(inp.value, 10) || 0; persistDraft(); });
    });
    root.querySelectorAll('[data-st-suf]').forEach(function (inp) {
      inp.addEventListener('input', function () { ab.stats[+inp.getAttribute('data-st-suf')].suffix = inp.value; persistDraft(); });
    });
    root.querySelectorAll('[data-st-lbl]').forEach(function (inp) {
      inp.addEventListener('input', function () { ab.stats[+inp.getAttribute('data-st-lbl')].label = inp.value; persistDraft(); });
    });

    root.querySelectorAll('[data-dc-t]').forEach(function (el) { el.addEventListener('input', function () { ab.disciplines[+el.getAttribute('data-dc-t')].title = el.value; persistDraft(); }); });
    root.querySelectorAll('[data-dc-e]').forEach(function (el) { el.addEventListener('input', function () { ab.disciplines[+el.getAttribute('data-dc-e')].en = el.value; persistDraft(); }); });
    root.querySelectorAll('[data-dc-d]').forEach(function (el) { el.addEventListener('input', function () { ab.disciplines[+el.getAttribute('data-dc-d')].desc = el.value; persistDraft(); }); });
    root.querySelectorAll('[data-dc-img]').forEach(function (inp) {
      inp.addEventListener('change', function () {
        var f = inp.files && inp.files[0]; if (!f) return;
        var i = +inp.getAttribute('data-dc-img');
        processImageFile(f, { maxW: 1200 }).then(function (r) {
          var p = makeUploadPath('disc-' + (i + 1), r.ext); state.blobs[p] = r.dataUrl; ab.disciplines[i].img = p; persistDraft(); renderPagesPane();
        });
      });
    });

    root.querySelectorAll('[data-ms-y]').forEach(function (el) { el.addEventListener('input', function () { ab.milestones[+el.getAttribute('data-ms-y')].year = el.value; persistDraft(); }); });
    root.querySelectorAll('[data-ms-t]').forEach(function (el) { el.addEventListener('input', function () { ab.milestones[+el.getAttribute('data-ms-t')].title = el.value; persistDraft(); }); });
    root.querySelectorAll('[data-ms-e]').forEach(function (el) { el.addEventListener('input', function () { ab.milestones[+el.getAttribute('data-ms-e')].en = el.value; persistDraft(); }); });
    root.querySelectorAll('[data-ms-d]').forEach(function (el) { el.addEventListener('input', function () { ab.milestones[+el.getAttribute('data-ms-d')].desc = el.value; persistDraft(); }); });
    root.querySelectorAll('[data-ms-img]').forEach(function (inp) {
      inp.addEventListener('change', function () {
        var f = inp.files && inp.files[0]; if (!f) return;
        var i = +inp.getAttribute('data-ms-img');
        processImageFile(f, { maxW: 1200 }).then(function (r) {
          var p = makeUploadPath('ms-' + (i + 1), r.ext); state.blobs[p] = r.dataUrl; ab.milestones[i].img = p; persistDraft(); renderPagesPane();
        });
      });
    });

    root.querySelectorAll('[data-cp-t]').forEach(function (el) { el.addEventListener('input', function () { sv.capabilities[+el.getAttribute('data-cp-t')].title = el.value; persistDraft(); }); });
    root.querySelectorAll('[data-cp-e]').forEach(function (el) { el.addEventListener('input', function () { sv.capabilities[+el.getAttribute('data-cp-e')].en = el.value; persistDraft(); }); });
    root.querySelectorAll('[data-cp-l]').forEach(function (el) { el.addEventListener('input', function () { sv.capabilities[+el.getAttribute('data-cp-l')].lead = el.value; persistDraft(); }); });
    root.querySelectorAll('[data-cp-d]').forEach(function (el) { el.addEventListener('input', function () { sv.capabilities[+el.getAttribute('data-cp-d')].desc = el.value; persistDraft(); }); });
    root.querySelectorAll('[data-cp-tags]').forEach(function (el) {
      el.addEventListener('input', function () {
        sv.capabilities[+el.getAttribute('data-cp-tags')].tags = el.value.split(/[\/,，]/).map(function (s) { return s.trim(); }).filter(Boolean);
        persistDraft();
      });
    });
    root.querySelectorAll('[data-cp-img]').forEach(function (inp) {
      inp.addEventListener('change', function () {
        var f = inp.files && inp.files[0]; if (!f) return;
        var i = +inp.getAttribute('data-cp-img');
        processImageFile(f, { maxW: 1200 }).then(function (r) {
          var p = makeUploadPath('cap-' + (i + 1), r.ext); state.blobs[p] = r.dataUrl; sv.capabilities[i].img = p; persistDraft(); renderPagesPane();
        });
      });
    });

    root.querySelectorAll('[data-sp-t]').forEach(function (el) { el.addEventListener('input', function () { sv.steps[+el.getAttribute('data-sp-t')].title = el.value; persistDraft(); }); });
    root.querySelectorAll('[data-sp-e]').forEach(function (el) { el.addEventListener('input', function () { sv.steps[+el.getAttribute('data-sp-e')].en = el.value; persistDraft(); }); });
    root.querySelectorAll('[data-sp-d]').forEach(function (el) { el.addEventListener('input', function () { sv.steps[+el.getAttribute('data-sp-d')].desc = el.value; persistDraft(); }); });

    root.querySelectorAll('[data-fq-q]').forEach(function (inp) { inp.addEventListener('input', function () { d.faq.items[+inp.getAttribute('data-fq-q')].q = inp.value; persistDraft(); }); });
    root.querySelectorAll('[data-fq-en]').forEach(function (inp) { inp.addEventListener('input', function () { d.faq.items[+inp.getAttribute('data-fq-en')].en = inp.value; persistDraft(); }); });
    root.querySelectorAll('[data-fq-a]').forEach(function (tx) { tx.addEventListener('input', function () { d.faq.items[+tx.getAttribute('data-fq-a')].a = tx.value; persistDraft(); }); });
  }

  /* ------------------------------------------------------------------------
     PANE 5: GITHUB DIRECT PUBLISH GUIDE
     ------------------------------------------------------------------------ */
  function renderPublishPane() {
    var root = document.getElementById('pane-publish');
    root.innerHTML =
      '<div class="pane-hd"><div><h1>零服务器直连 GitHub 自动发布说明</h1><p>后台不存任何密码或秘钥在代码中；Token 仅保留在你自己设备的浏览器内，通过 GitHub 官方 REST API 一次树提交同步全部静态页面与图片。</p></div></div>' +
      '<div class="card">' +
        '<div class="card-h">最简单 30 秒生成专属 Token</div>' +
        '<ol style="padding-left:18px;color:rgba(255,255,255,.84);line-height:2;">' +
          '<li>在已登录 GitHub 账号（<strong>' + esc(state.gh.owner) + '</strong>）的浏览器中，直接点击：<a href="' + QUICK_TOKEN_URL + '" target="_blank" rel="noopener" style="color:var(--accent);text-decoration:underline;">打开 GitHub 一键新建授权 Token 页面 ↗</a>（已预填 <code>repo</code> 读写权限）。</li>' +
          '<li>页面底部直接点绿色按钮 <strong>Generate token</strong>，复制生成的 <code>ghp_...</code>（或 Fine-grained <code>github_pat_...</code>）。</li>' +
          '<li>点击下方 <strong>「粘贴 Token 到后台」</strong>，点测试权限提示绿色 ✅ 后点保存。</li>' +
          '<li>之后改完任何图文字体、排序或新增作品，点击右上角 <strong>「保存并发布上线」</strong>，15 秒内全网生效！</li>' +
        '</ol>' +
        '<div style="margin-top:16px;display:flex;gap:10px;flex-wrap:wrap;">' +
          '<a class="btn" href="' + QUICK_TOKEN_URL + '" target="_blank" rel="noopener">1. 去 GitHub 一键生成 Token ↗</a>' +
          '<button type="button" class="btn btn--primary" data-open-settings>2. 粘贴 Token 到后台</button>' +
        '</div>' +
      '</div>';
  }

  /* ------------------------------------------------------------------------
     MODALS: Settings + Fast Inline-Tree Publish Pipeline
     ------------------------------------------------------------------------ */
  var modalBg = document.getElementById('modalBg');
  var modalBox = document.getElementById('modalBox');
  function openModal(html, onReady) {
    modalBox.innerHTML = html;
    modalBg.classList.add('is-open');
    modalBg.setAttribute('aria-hidden', 'false');
    if (onReady) onReady(modalBox);
  }
  function closeModal() {
    modalBg.classList.remove('is-open');
    modalBg.setAttribute('aria-hidden', 'true');
  }
  modalBg.addEventListener('click', function (e) { if (e.target === modalBg) closeModal(); });

  function openSettingsModal() {
    var g = state.gh;
    openModal(
      '<div class="card-h"><span>GitHub 仓库发布配置</span><button type="button" class="btn btn--sm" id="mClose">关闭</button></div>' +
      '<p style="font-size:12px;color:var(--mute);margin-bottom:12px;">若还没有 Token，可点 <a href="' + QUICK_TOKEN_URL + '" target="_blank" rel="noopener" style="color:var(--accent);text-decoration:underline;">这里直达 GitHub 生成页面 ↗</a>（已预选所需权限，生成后复制粘贴到下方）。</p>' +
      '<div class="grid-3">' +
        '<div class="fg"><label>Owner</label><input class="inp" id="ghOwner" value="' + esc(g.owner) + '" /></div>' +
        '<div class="fg"><label>Repo</label><input class="inp" id="ghRepo" value="' + esc(g.repo) + '" /></div>' +
        '<div class="fg"><label>Branch</label><input class="inp" id="ghBranch" value="' + esc(g.branch) + '" /></div>' +
      '</div>' +
      '<div class="fg"><label>GitHub Token <span>仅存本地浏览器</span></label><input type="password" class="inp" id="ghToken" value="' + esc(g.token) + '" placeholder="ghp_... 或 github_pat_..." /></div>' +
      '<div class="fg"><label class="chk"><input type="checkbox" id="ghRem"' + (g.remember ? ' checked' : '') + ' />在此个人设备上记住 Token</label></div>' +
      '<div id="ghTestMsg" style="font-size:12px;color:var(--mute);min-height:20px;margin-bottom:12px;"></div>' +
      '<div style="display:flex;justify-content:space-between;gap:10px;">' +
        '<button type="button" class="btn" id="btnTestGh">测试仓库写权限</button>' +
        '<button type="button" class="btn btn--primary" id="btnSaveGh">保存设置</button>' +
      '</div>',
      function (box) {
        box.querySelector('#mClose').addEventListener('click', closeModal);
        function collect() {
          return {
            owner: box.querySelector('#ghOwner').value.trim() || DEFAULT_OWNER,
            repo: box.querySelector('#ghRepo').value.trim() || DEFAULT_REPO,
            branch: box.querySelector('#ghBranch').value.trim() || DEFAULT_BRANCH,
            token: box.querySelector('#ghToken').value.trim(),
            remember: box.querySelector('#ghRem').checked
          };
        }
        box.querySelector('#btnSaveGh').addEventListener('click', function () {
          saveGhConfig(collect());
          closeModal();
          toast('GitHub 发布设置已保存');
        });
        box.querySelector('#btnTestGh').addEventListener('click', function () {
          var cfg = collect();
          var msgEl = box.querySelector('#ghTestMsg');
          if (!cfg.token) { msgEl.style.color = '#ef4444'; msgEl.textContent = '请先粘贴 Token'; return; }
          msgEl.style.color = 'var(--mute)';
          msgEl.textContent = '正在校验权限...';
          ghFetch(cfg, '/repos/' + cfg.owner + '/' + cfg.repo)
            .then(function (info) {
              var canPush = info.permissions && info.permissions.push;
              msgEl.style.color = canPush ? '#10b981' : '#f59e0b';
              msgEl.textContent = canPush
                ? ('✅ 已连接仓库 ' + info.full_name + '（具备推送权限）')
                : ('⚠ 已连上 ' + info.full_name + '，但当前 Token 缺少写入权限');
            })
            .catch(function (err) {
              msgEl.style.color = '#ef4444';
              msgEl.textContent = '❌ 检验失败：' + err.message;
            });
        });
      }
    );
  }

  function ghFetch(cfg, path, opts) {
    opts = opts || {};
    var headers = Object.assign({
      'Accept': 'application/vnd.github+json',
      'Authorization': 'Bearer ' + cfg.token
    }, opts.headers || {});
    if (opts.body && !headers['Content-Type']) headers['Content-Type'] = 'application/json';
    return fetch('https://api.github.com' + path, Object.assign({}, opts, { headers: headers }))
      .then(function (r) {
        if (!r.ok) {
          return r.text().then(function (t) {
            var msg = r.statusText;
            try { msg = JSON.parse(t).message || msg; } catch (e) {}
            throw new Error(r.status + ' ' + msg);
          });
        }
        return r.json();
      });
  }

  function openPublishModal() {
    if (!state.gh.token) {
      toast('请先填写 GitHub 发布 Token');
      openSettingsModal();
      return;
    }
    pruneUnusedBlobs();
    var uploadKeys = Object.keys(state.blobs);
    openModal(
      '<div class="card-h"><span>发布修改到线上 GitHub Pages</span><button type="button" class="btn btn--sm" id="mClose">关闭</button></div>' +
      '<div class="fg"><label>本次更新说明 Commit Message</label><input class="inp" id="pubMsg" value="cms: 更新作品集内容与版面" /></div>' +
      '<p style="font-size:12px;color:var(--mute);margin-bottom:12px;">将一次性同步提交：<code>preview/data/studio.json</code>、' + uploadKeys.length + ' 张新上传图片、以及全部生成页面（共 ' + (state.data.works.length + 6) + ' 个静态 HTML）至 <strong>' + esc(state.gh.owner + '/' + state.gh.repo + '@' + state.gh.branch) + '</strong>。</p>' +
      '<div class="log-box" id="pubLog">等待点击确认开始发布...</div>' +
      '<div style="display:flex;justify-content:flex-end;gap:10px;margin-top:16px;">' +
        '<button type="button" class="btn btn--primary" id="btnDoPublish">确认发布上线</button>' +
      '</div>',
      function (box) {
        box.querySelector('#mClose').addEventListener('click', closeModal);
        var logEl = box.querySelector('#pubLog');
        var btn = box.querySelector('#btnDoPublish');
        function log(line) { logEl.textContent += '\n' + line; logEl.scrollTop = logEl.scrollHeight; }

        btn.addEventListener('click', function () {
          btn.disabled = true;
          logEl.textContent = '[1/4] 正在读取远端最新提交...';
          var cfg = state.gh;
          var basePrefix = '/repos/' + cfg.owner + '/' + cfg.repo;
          var commitMsg = box.querySelector('#pubMsg').value.trim() || 'cms: update preview portfolio';

          var now = new Date();
          state.data.version = now.getFullYear() +
            String(now.getMonth() + 1).padStart(2, '0') +
            String(now.getDate()).padStart(2, '0') + '-' +
            String(now.getHours()).padStart(2, '0') +
            String(now.getMinutes()).padStart(2, '0');

          var htmlFiles = window.ZWBuilder.buildFullFiles(state.data);
          var treeEntries = [
            { path: 'preview/data/studio.json', mode: '100644', type: 'blob', content: JSON.stringify(state.data, null, 2) }
          ];
          Object.keys(htmlFiles).forEach(function (relPath) {
            treeEntries.push({ path: 'preview/' + relPath, mode: '100644', type: 'blob', content: htmlFiles[relPath] });
          });

          var headSha = '', baseTreeSha = '';
          ghFetch(cfg, basePrefix + '/git/ref/heads/' + encodeURIComponent(cfg.branch))
            .then(function (ref) {
              headSha = ref.object.sha;
              return ghFetch(cfg, basePrefix + '/git/commits/' + headSha);
            })
            .then(function (commit) {
              baseTreeSha = commit.tree.sha;
              if (!uploadKeys.length) {
                log('[2/4] 无需上传新图片，准备一次性提交 ' + treeEntries.length + ' 项页面与配置...');
                return treeEntries;
              }
              log('[2/4] 正在上传 ' + uploadKeys.length + ' 张新图片...');
              var chain = Promise.resolve();
              uploadKeys.forEach(function (k, idx) {
                chain = chain.then(function () {
                  var b64 = String(state.blobs[k]).replace(/^data:[^;]+;base64,/, '');
                  return ghFetch(cfg, basePrefix + '/git/blobs', {
                    method: 'POST',
                    body: JSON.stringify({ content: b64, encoding: 'base64' })
                  }).then(function (b) {
                    treeEntries.push({ path: 'preview/' + k, mode: '100644', type: 'blob', sha: b.sha });
                    log('  图片上传 ' + (idx + 1) + ' / ' + uploadKeys.length + ' (' + k.split('/').pop() + ')');
                  });
                });
              });
              return chain.then(function () { return treeEntries; });
            })
            .then(function (entries) {
              log('[3/4] 正在写入 Git Tree 与 Commit...');
              return ghFetch(cfg, basePrefix + '/git/trees', {
                method: 'POST',
                body: JSON.stringify({ base_tree: baseTreeSha, tree: entries })
              });
            })
            .then(function (tree) {
              return ghFetch(cfg, basePrefix + '/git/commits', {
                method: 'POST',
                body: JSON.stringify({ message: commitMsg, tree: tree.sha, parents: [headSha] })
              });
            })
            .then(function (newCommit) {
              return ghFetch(cfg, basePrefix + '/git/refs/heads/' + encodeURIComponent(cfg.branch), {
                method: 'PATCH',
                body: JSON.stringify({ sha: newCommit.sha })
              }).then(function () { return newCommit.sha; });
            })
            .then(function (sha) {
              log('✅ 已推送提交 ' + sha.slice(0, 7) + ' 至 ' + cfg.branch);
              state.blobs = {};
              state.liveHash = computeHash(state.data, {});
              persistDraft();
              log('[4/4] 正在等待 GitHub Pages 构建上线（约 15–30 秒）...');
              var tries = 0;
              function pollPages() {
                tries++;
                setTimeout(function () {
                  ghFetch(cfg, basePrefix + '/pages/builds/latest').then(function (b) {
                    if (b.commit === sha && b.status === 'built') {
                      log('🎉 GitHub Pages 已构建生效！可打开线上网址查看最新修改。');
                      btn.textContent = '发布完成 ✓';
                    } else if (b.commit === sha && b.status === 'errored') {
                      log('⚠ Pages 构建提示错误，请去 GitHub Actions 查看。');
                      btn.disabled = false;
                    } else if (tries < 14) {
                      log('  状态: ' + (b.status || 'building') + '...');
                      pollPages();
                    } else {
                      log('⏳ 仓库提交已完成，GitHub Pages 将在 1 分钟内自动完成同步。');
                    }
                  }).catch(function () {
                    log('✅ 已完成仓库推送！请稍候 30 秒刷新线上站点。');
                    btn.textContent = '推送成功 ✓';
                  });
                }, 3500);
              }
              pollPages();
            })
            .catch(function (err) {
              log('❌ 发布中止：' + err.message);
              btn.disabled = false;
            });
        });
      }
    );
  }

  /* ------------------------------------------------------------------------
     Global Header Actions
     ------------------------------------------------------------------------ */
  document.getElementById('btnPreviewDraft').addEventListener('click', function () {
    persistDraft();
    window.open('../index.html?draft=1', '_blank');
  });

  document.getElementById('btnExportJson').addEventListener('click', function () {
    if (!state.data) return;
    var blob = new Blob([JSON.stringify(state.data, null, 2)], { type: 'application/json;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'studio.json';
    a.click();
    toast('已导出 studio.json');
  });

  document.getElementById('btnImportJson').addEventListener('click', function () {
    document.getElementById('inpImportJson').click();
  });

  document.getElementById('inpImportJson').addEventListener('change', function (e) {
    var f = e.target.files && e.target.files[0]; if (!f) return;
    var r = new FileReader();
    r.onload = function () {
      try {
        var j = JSON.parse(r.result);
        if (!j.works || !Array.isArray(j.works)) throw new Error('非有效的 studio.json');
        state.data = j;
        persistDraft();
        renderActivePane();
        toast('已导入 studio.json 到本地草稿');
      } catch (err) { toast('导入失败：' + err.message); }
    };
    r.readAsText(f);
    e.target.value = '';
  });

  document.getElementById('btnResetDraft').addEventListener('click', function () {
    if (!confirm('确定放弃所有本地未发布修改，重新同步线上 studio.json 吗？')) return;
    localStorage.removeItem(DRAFT_KEY);
    initLoad();
    toast('已恢复为线上最新版本');
  });

  document.getElementById('btnOpenSettings').addEventListener('click', openSettingsModal);
  document.getElementById('btnPublishModal').addEventListener('click', openPublishModal);

  initLoad();
})();
