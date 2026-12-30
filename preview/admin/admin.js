/* ==========================================================================
   造物设® ZAOWU STUDIO CMS — Pure Local Prototype Workbench
   Supports:
   1. Browser-native mode (IndexedDB large media store + local RBAC accounts
      + version snapshots + instant frontend hydration on all site pages).
   2. Optional local Python server mode (local_server.py detected via meta tag:
      direct disk persistence to preview/data/studio.json + static rebuild).
   3. Collapsible optional GitHub Pages push helper (never required locally).
   ========================================================================== */
(function () {
  'use strict';

  var CFG_KEY = 'zw_admin_gh';
  var DEFAULT_OWNER = 'TOMOOLY';
  var DEFAULT_REPO = 'azhi';
  var DEFAULT_BRANCH = 'main';
  var QUICK_TOKEN_URL = 'https://github.com/settings/tokens/new?scopes=repo&description=ZAOWU-Studio-CMS';
  var IS_LOCAL_SERVER = !!document.querySelector('meta[name="zw-local-server"]');

  var state = {
    user: null,
    data: null,
    blobs: {},
    savedHash: '',
    activeTab: 'home',
    activeWorkSlug: 'dao-cheng',
    gh: loadGhConfig()
  };

  /* ------------------------------------------------------------------------
     Helpers & Local Server Fetch
     ------------------------------------------------------------------------ */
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
      if (state.gh.remember) localStorage.setItem(CFG_KEY, JSON.stringify(state.gh));
      else localStorage.removeItem(CFG_KEY);
    } catch (e) {}
  }

  function apiFetch(path, opts) {
    opts = opts || {};
    var headers = Object.assign({}, opts.headers || {});
    if (opts.body && !headers['Content-Type']) headers['Content-Type'] = 'application/json';
    return fetch('../api' + path, Object.assign({ credentials: 'same-origin' }, opts, { headers: headers }))
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (j) {
          if (!r.ok) throw new Error(j.error || ('HTTP ' + r.status));
          return j;
        });
      });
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

  function persistWorkingDraft() {
    if (!state.data) return Promise.resolve();
    pruneUnusedBlobs();
    updateStatusBadge();
    updateCounts();
    if (!IS_LOCAL_SERVER && window.ZWLocalDB) {
      return window.ZWLocalDB.saveWorkspace(state.data, state.blobs, {
        author: state.user ? state.user.username : 'admin',
        committed: false,
        snapshotNote: ''
      });
    }
    return Promise.resolve();
  }

  function updateStatusBadge() {
    var el = document.getElementById('draftStatus');
    if (!el || !state.data) return;
    var dirty = computeHash(state.data, state.blobs) !== state.savedHash;
    el.classList.toggle('is-dirty', dirty);
    el.querySelector('span').textContent = dirty
      ? '有修改待应用（点「保存并生效」生成快照并同步）'
      : (IS_LOCAL_SERVER ? '已保存至本地硬盘与静态页' : '本地数据库已保存生效');
  }

  function updateCounts() {
    var cw = document.getElementById('cntWorks');
    var cs = document.getElementById('cntSpecs');
    if (cw && state.data) cw.textContent = state.data.works.length;
    if (cs && state.data) cs.textContent = state.data.lettering.length + '+' + state.data.marks.length;
  }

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

  function makeUploadPath(prefix, ext, folder) {
    var d = new Date();
    var ts = d.getFullYear().toString() +
      String(d.getMonth() + 1).padStart(2, '0') +
      String(d.getDate()).padStart(2, '0') + '-' +
      String(d.getHours()).padStart(2, '0') +
      String(d.getMinutes()).padStart(2, '0') +
      String(d.getSeconds()).padStart(2, '0');
    var rand = Math.random().toString(36).slice(2, 6);
    var safePrefix = (prefix || 'upload').replace(/[^a-z0-9_-]/gi, '-').toLowerCase();
    var dir = folder || 'assets/img/uploads/';
    return dir + safePrefix + '-' + ts + '-' + rand + '.' + ext;
  }

  function isVideoFile(file) {
    return !!(file && (/^video\//i.test(file.type) || /\.(mp4|webm|mov|m4v|ogg)$/i.test(file.name || '')));
  }

  function isVideoSlideObj(s) {
    if (!s) return false;
    if (s.type === 'video') return true;
    var raw = String(s.src || '').toLowerCase().split('?')[0];
    return raw.indexOf('data:video/') === 0 || /\.(mp4|webm|mov|m4v|ogg)$/.test(raw);
  }

  function processVideoFile(file) {
    return new Promise(function (resolve, reject) {
      var extMatch = String(file.name || '').match(/\.(mp4|webm|mov|m4v|ogg)$/i);
      var ext = extMatch ? extMatch[1].toLowerCase() : (file.type && file.type.indexOf('webm') !== -1 ? 'webm' : 'mp4');
      var blobUrl = URL.createObjectURL(file);
      var vid = document.createElement('video');
      vid.muted = true;
      vid.playsInline = true;
      vid.preload = 'metadata';

      var settled = false;
      var seekFallback = null;
      function finishWithPoster(posterDataUrl, duration) {
        if (settled) return;
        settled = true;
        clearTimeout(seekFallback);
        URL.revokeObjectURL(blobUrl);
        var reader = new FileReader();
        reader.onerror = function () { reject(new Error('视频文件读取失败')); };
        reader.onload = function () {
          resolve({
            dataUrl: reader.result,
            posterDataUrl: posterDataUrl || '',
            ext: ext,
            duration: duration || 8,
            sizeMB: (file.size / (1024 * 1024)).toFixed(1)
          });
        };
        reader.readAsDataURL(file);
      }

      function capture() {
        clearTimeout(timer);
        clearTimeout(seekFallback);
        var posterUrl = '';
        try {
          var vw = vid.videoWidth || 1280;
          var vh = vid.videoHeight || 720;
          var maxW = 1280;
          if (vw > maxW) { vh = Math.round(vh * (maxW / vw)); vw = maxW; }
          var c = document.createElement('canvas');
          c.width = vw; c.height = vh;
          c.getContext('2d').drawImage(vid, 0, 0, vw, vh);
          posterUrl = c.toDataURL('image/jpeg', 0.85);
        } catch (e) {}
        var dur = (isFinite(vid.duration) && vid.duration > 0.5) ? Math.min(18, Math.max(4, Math.round(vid.duration))) : 8;
        finishWithPoster(posterUrl, dur);
      }

      var timer = setTimeout(function () { finishWithPoster('', 8); }, 3500);
      vid.addEventListener('error', function () { clearTimeout(timer); finishWithPoster('', 8); });
      vid.addEventListener('loadeddata', function () {
        if (isFinite(vid.duration) && vid.duration > 0.5) {
          try {
            vid.currentTime = Math.min(0.25, vid.duration * 0.1);
            seekFallback = setTimeout(capture, 450);
            return;
          } catch (e) {}
        }
        capture();
      });
      vid.addEventListener('seeked', capture);
      vid.src = blobUrl;
    });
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

  /* ------------------------------------------------------------------------
     Authentication Gate & Engine Boot
     ------------------------------------------------------------------------ */
  function renderUserChip() {
    var chip = document.getElementById('userChip');
    if (!chip) return;
    if (!state.user) { chip.innerHTML = ''; return; }
    chip.innerHTML = '<b>' + esc(state.user.displayName) + '</b>' +
      '<span style="color:var(--mute);">· ' + (state.user.role === 'owner' ? '主理人' : '设计师') + '</span>' +
      '<button type="button" id="btnLogout">退出</button>';
    document.getElementById('btnLogout').addEventListener('click', doLogout);
  }

  function showAuthScreen(show) {
    var scr = document.getElementById('authScreen');
    if (!scr) return;
    scr.classList.toggle('is-hidden', !show);
    var modeTag = document.getElementById('authModeTag');
    if (modeTag) {
      modeTag.textContent = IS_LOCAL_SERVER
        ? '已连接本地 Python 硬盘服务 (local_server.py · Cookie 会话)'
        : '浏览器本地数据库原型（IndexedDB 持久化 · 零外部配置）';
    }
  }

  function authenticateCredentials(username, password) {
    var errEl = document.getElementById('loginErr');
    if (errEl) errEl.textContent = '';
    var p = IS_LOCAL_SERVER
      ? apiFetch('/login', { method: 'POST', body: JSON.stringify({ username: username, password: password }) }).then(function (r) { return r.user; })
      : window.ZWLocalDB.authenticate(username, password);

    return p.then(function (user) {
      state.user = user;
      showAuthScreen(false);
      renderUserChip();
      initLoad();
      toast('欢迎回来，' + user.displayName);
    }).catch(function (err) {
      if (errEl) errEl.textContent = err.message || '登录失败';
    });
  }

  function doLogout() {
    var p = IS_LOCAL_SERVER ? apiFetch('/logout', { method: 'POST' }) : Promise.resolve(window.ZWLocalDB.logout());
    p.finally(function () {
      state.user = null;
      renderUserChip();
      showAuthScreen(true);
    });
  }

  function boot() {
    var sub = document.getElementById('engineSub');
    var tag = document.getElementById('engineTag');
    if (sub) sub.textContent = IS_LOCAL_SERVER ? '本地服务模式 · 写入 studio.json 并重编 HTML' : '浏览器本地数据库原型 · IndexedDB 大容量持久化';
    if (tag) tag.textContent = IS_LOCAL_SERVER ? '硬盘服务' : '本地库';

    var form = document.getElementById('loginForm');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      authenticateCredentials(
        document.getElementById('loginUser').value.trim(),
        document.getElementById('loginPass').value
      );
    });
    document.getElementById('btnQuickOwner').addEventListener('click', function () {
      document.getElementById('loginUser').value = 'admin';
      document.getElementById('loginPass').value = 'zaowu2026';
      authenticateCredentials('admin', 'zaowu2026');
    });
    document.getElementById('btnQuickEditor').addEventListener('click', function () {
      document.getElementById('loginUser').value = 'designer';
      document.getElementById('loginPass').value = 'design2026';
      authenticateCredentials('designer', 'design2026');
    });

    if (IS_LOCAL_SERVER) {
      apiFetch('/me')
        .then(function (r) {
          if (r && r.user) {
            state.user = r.user;
            showAuthScreen(false);
            renderUserChip();
            initLoad();
          } else {
            showAuthScreen(true);
          }
        })
        .catch(function () { showAuthScreen(true); });
    } else if (window.ZWLocalDB) {
      var sess = window.ZWLocalDB.getSession();
      if (sess) {
        state.user = sess;
        showAuthScreen(false);
        renderUserChip();
        initLoad();
      } else {
        showAuthScreen(true);
      }
    }
  }

  /* ------------------------------------------------------------------------
     Initial Data Load (Local Server OR IndexedDB + Seed studio.json)
     ------------------------------------------------------------------------ */
  function initLoad() {
    var loadBase = IS_LOCAL_SERVER
      ? apiFetch('/studio').then(function (r) { return r.data; })
      : fetch('../data/studio.json?v=' + Date.now()).then(function (r) {
          if (!r.ok) throw new Error('HTTP ' + r.status);
          return r.json();
        });

    loadBase
      .then(function (liveData) {
        if (!IS_LOCAL_SERVER && window.ZWLocalDB) {
          return window.ZWLocalDB.loadWorkspace().then(function (ws) {
            if (ws && ws.active && ws.data) {
              state.data = ws.data;
              state.blobs = ws.blobs || {};
              state.savedHash = ws.committed ? computeHash(ws.data, ws.blobs) : computeHash(liveData, {});
            } else {
              state.data = JSON.parse(JSON.stringify(liveData));
              state.blobs = {};
              state.savedHash = computeHash(state.data, {});
            }
          });
        } else {
          state.data = JSON.parse(JSON.stringify(liveData));
          state.blobs = {};
          state.savedHash = computeHash(state.data, {});
        }
      })
      .then(function () {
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
    else if (state.activeTab === 'system') renderSystemPane();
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
      var isVid = isVideoSlideObj(s);
      var mediaEl = isVid
        ? '<video src="' + esc(imgSrc(s.src)) + '"' + (s.poster ? (' poster="' + esc(imgSrc(s.poster)) + '"') : '') + ' muted autoplay loop playsinline style="width:112px;height:64px;border-radius:5px;object-fit:cover;background:#000;"></video>'
        : '<img src="' + esc(imgSrc(s.src)) + '" style="width:112px;height:64px;border-radius:5px;object-fit:cover;" />';

      return '<div class="order-row" style="grid-template-columns:34px 116px 1fr 1fr auto;align-items:start;gap:12px;">' +
        '<span style="color:var(--mute);font-size:12px;padding-top:4px;">' + String(idx + 1).padStart(2, '0') + '</span>' +
        '<div style="display:flex;flex-direction:column;gap:5px;">' +
          '<div style="position:relative;">' +
            mediaEl +
            (isVid ? '<span style="position:absolute;left:5px;top:5px;padding:1px 5px;border-radius:4px;background:rgba(255,66,0,.92);color:#fff;font-size:10px;font-weight:700;letter-spacing:.04em;">VIDEO</span>' : '') +
          '</div>' +
          '<button type="button" class="btn btn--sm" data-pick-btn style="height:25px;font-size:11px;">传图 / 传视频</button>' +
          '<input type="file" accept="image/*,video/mp4,video/webm,video/quicktime,video/x-m4v" class="vh-file" data-hero-img="' + idx + '" />' +
        '</div>' +
        '<div class="fg" style="margin:0;">' +
          '<label>关联作品 &amp; 展示标题</label>' +
          '<select class="sel" data-hero-slug="' + idx + '">' +
            d.works.map(function (w) {
              return '<option value="' + esc(w.slug) + '"' + (w.slug === s.slug ? ' selected' : '') + '>' + esc(w.name) + '</option>';
            }).join('') +
          '</select>' +
          '<input class="inp" data-hero-title="' + idx + '" value="' + esc(s.title) + '" placeholder="展示标题" style="margin-top:5px;" />' +
          '<div style="display:grid;grid-template-columns:84px 1fr;gap:5px;margin-top:5px;">' +
            '<select class="sel" data-hero-type="' + idx + '" style="font-size:11px;padding:5px 6px;">' +
              '<option value="image"' + (!isVid ? ' selected' : '') + '>图片</option>' +
              '<option value="video"' + (isVid ? ' selected' : '') + '>视频</option>' +
            '</select>' +
            '<input class="inp" data-hero-src="' + idx + '" value="' + esc(s.src || '') + '" placeholder="资源路径或 https://...mp4 直链" style="font-size:11px;padding:5px 8px;" />' +
          '</div>' +
        '</div>' +
        '<div class="fg" style="margin:0;">' +
          '<label>轮播底栏短句 &amp; 停留时长(秒)</label>' +
          '<textarea class="txa" data-hero-sub="' + idx + '" style="min-height:62px;">' + esc(s.sub) + '</textarea>' +
          '<div style="display:flex;align-items:center;gap:6px;margin-top:5px;">' +
            '<input class="inp" type="number" min="2" max="60" step="1" data-hero-dur="' + idx + '" value="' + esc(s.duration || '') + '" placeholder="' + (isVid ? '自动(默认8秒)' : '默认5.4秒') + '" style="width:128px;font-size:11px;padding:5px 8px;" />' +
            '<span style="font-size:11px;color:var(--mute);">秒 (留空自动适配)</span>' +
          '</div>' +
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
      '<div class="pane-hd"><div><h1>首页编排与核心文案</h1><p>完全对应 4 段首页结构：全屏 Hero 展播（支持图片与 MP4/WebM 视频混播） → 工作室宣言 → Selected Work (8 组) → Clients。</p></div></div>' +
      '<div class="card">' +
        '<div class="card-h">工作室主页文案 <small>对应首页第二段大字与 Clients 区块</small></div>' +
        '<div class="fg"><label>页面 Title <span>&lt;title&gt;</span></label><input class="inp" id="hmTitle" value="' + esc(hm.title) + '" /></div>' +
        '<div class="fg"><label>首页宣言主文案 <span>46px 滚动点亮大标题</span></label><textarea class="txa" id="hmIntro">' + esc(hm.introStatement) + '</textarea></div>' +
        '<div class="fg"><label>Clients 区块右栏说明文案</label><textarea class="txa" id="hmClientsCopy" style="min-height:64px;">' + esc(hm.clientsCopy) + '</textarea></div>' +
      '</div>' +
      '<div class="card">' +
        '<div class="card-h">首页 Selected Work 精选作品排序 <small>已选 ' + hm.selectedSlugs.length + ' 项（建议保持 8 项双列 4 排）</small></div>' +
        '<div class="sel-list" style="margin-bottom:14px;">' + selChecks + '</div>' +
        '<div style="border:1px solid var(--line);border-radius:8px;overflow:hidden;">' + (selOrderRows || '<div style="padding:14px;color:var(--mute)">请至少勾选 1 个作品</div>') + '</div>' +
      '</div>' +
      '<div class="card">' +
        '<div class="card-h"><span>首屏 WebGL 轮播展播 (' + d.heroSlides.length + ' 帧 · 图文/视频混播)</span>' +
          '<div style="display:flex;gap:8px;">' +
            '<button type="button" class="btn btn--sm" id="btnAddHeroVideo">+ 上传视频帧</button><input type="file" accept="video/mp4,video/webm,video/quicktime,video/x-m4v" id="inpAddHeroVideo" class="vh-file" />' +
            '<button type="button" class="btn btn--sm btn--primary" id="btnAddHero">+ 添加轮播帧</button>' +
          '</div>' +
        '</div>' +
        '<div style="border:1px solid var(--line);border-radius:8px;overflow:hidden;">' + heroRows + '</div>' +
      '</div>';

    wireUploadButtons(root);
    root.querySelector('#hmTitle').addEventListener('input', function (e) { hm.title = e.target.value; persistWorkingDraft(); });
    root.querySelector('#hmIntro').addEventListener('input', function (e) { hm.introStatement = e.target.value; persistWorkingDraft(); });
    root.querySelector('#hmClientsCopy').addEventListener('input', function (e) { hm.clientsCopy = e.target.value; persistWorkingDraft(); });

    root.querySelectorAll('[data-sel-chk]').forEach(function (chk) {
      chk.addEventListener('change', function () {
        var slug = chk.getAttribute('data-sel-chk');
        var i = hm.selectedSlugs.indexOf(slug);
        if (chk.checked && i === -1) hm.selectedSlugs.push(slug);
        if (!chk.checked && i !== -1) hm.selectedSlugs.splice(i, 1);
        persistWorkingDraft();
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
        persistWorkingDraft();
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
        persistWorkingDraft();
        renderHomePane();
      });
    });
    root.querySelectorAll('[data-hero-title]').forEach(function (inp) {
      inp.addEventListener('input', function () {
        d.heroSlides[parseInt(inp.getAttribute('data-hero-title'), 10)].title = inp.value;
        persistWorkingDraft();
      });
    });
    root.querySelectorAll('[data-hero-sub]').forEach(function (tx) {
      tx.addEventListener('input', function () {
        d.heroSlides[parseInt(tx.getAttribute('data-hero-sub'), 10)].sub = tx.value;
        persistWorkingDraft();
      });
    });
    root.querySelectorAll('[data-hero-type]').forEach(function (sel) {
      sel.addEventListener('change', function () {
        var idx = parseInt(sel.getAttribute('data-hero-type'), 10);
        d.heroSlides[idx].type = sel.value;
        persistWorkingDraft(); renderHomePane();
      });
    });
    root.querySelectorAll('[data-hero-src]').forEach(function (inp) {
      inp.addEventListener('change', function () {
        var idx = parseInt(inp.getAttribute('data-hero-src'), 10);
        var val = inp.value.trim();
        d.heroSlides[idx].src = val;
        if (/\.(mp4|webm|mov|m4v|ogg)(\?|#|$)/i.test(val) || /^data:video\//i.test(val)) {
          d.heroSlides[idx].type = 'video';
        }
        persistWorkingDraft(); renderHomePane();
      });
    });
    root.querySelectorAll('[data-hero-dur]').forEach(function (inp) {
      inp.addEventListener('input', function () {
        var idx = parseInt(inp.getAttribute('data-hero-dur'), 10);
        var v = parseFloat(inp.value);
        if (v > 0) d.heroSlides[idx].duration = v;
        else delete d.heroSlides[idx].duration;
        persistWorkingDraft();
      });
    });
    root.querySelectorAll('[data-hero-mv]').forEach(function (b) {
      b.addEventListener('click', function () {
        var p = b.getAttribute('data-hero-mv').split(':'), i = +p[0], j = i + (+p[1]);
        if (j < 0 || j >= d.heroSlides.length) return;
        var t = d.heroSlides[i]; d.heroSlides[i] = d.heroSlides[j]; d.heroSlides[j] = t;
        persistWorkingDraft(); renderHomePane();
      });
    });
    root.querySelectorAll('[data-hero-del]').forEach(function (b) {
      b.addEventListener('click', function () {
        if (d.heroSlides.length <= 1) return toast('首屏至少保留 1 帧轮播');
        d.heroSlides.splice(+b.getAttribute('data-hero-del'), 1);
        persistWorkingDraft(); renderHomePane();
      });
    });
    function applyMediaToSlide(idx, f) {
      if (isVideoFile(f)) {
        toast('正在解析视频并截取封面帧...', 3000);
        processVideoFile(f).then(function (res) {
          var vPath = makeUploadPath('hero-vid-' + d.heroSlides[idx].slug, res.ext, 'assets/media/uploads/');
          state.blobs[vPath] = res.dataUrl;
          d.heroSlides[idx].type = 'video';
          d.heroSlides[idx].src = vPath;
          d.heroSlides[idx].duration = res.duration;
          if (res.posterDataUrl) {
            var pPath = makeUploadPath('hero-poster-' + d.heroSlides[idx].slug, 'jpg', 'assets/img/uploads/');
            state.blobs[pPath] = res.posterDataUrl;
            d.heroSlides[idx].poster = pPath;
          }
          persistWorkingDraft(); renderHomePane();
          if (f.size > 20 * 1024 * 1024) {
            toast('已加入视频帧（' + res.sizeMB + 'MB）；若之后推 GitHub 建议压在 15MB 内更流畅', 4500);
          } else {
            toast('已替换 Hero 轮播视频（自动捕获首帧作为封面）');
          }
        }).catch(function (err) { toast(err.message); });
      } else {
        processImageFile(f, { maxW: 1920, ratio: 16 / 9 }).then(function (res) {
          var path = makeUploadPath('hero-' + d.heroSlides[idx].slug, res.ext);
          state.blobs[path] = res.dataUrl;
          d.heroSlides[idx].type = 'image';
          delete d.heroSlides[idx].poster;
          d.heroSlides[idx].src = path;
          persistWorkingDraft(); renderHomePane();
          toast('已替换 Hero 首屏视觉图');
        }).catch(function (err) { toast(err.message); });
      }
    }
    root.querySelectorAll('[data-hero-img]').forEach(function (inp) {
      inp.addEventListener('change', function () {
        var f = inp.files && inp.files[0]; if (!f) return;
        applyMediaToSlide(+inp.getAttribute('data-hero-img'), f);
      });
    });
    var addVidInp = root.querySelector('#inpAddHeroVideo');
    root.querySelector('#btnAddHeroVideo').addEventListener('click', function () {
      if (addVidInp) addVidInp.click();
    });
    if (addVidInp) {
      addVidInp.addEventListener('change', function () {
        var f = addVidInp.files && addVidInp.files[0]; if (!f) return;
        var w = d.works[0];
        d.heroSlides.unshift({ slug: w.slug, type: 'video', src: '', poster: w.hero || w.cover, title: w.name, sub: w.desc });
        applyMediaToSlide(0, f);
        addVidInp.value = '';
      });
    }
    root.querySelector('#btnAddHero').addEventListener('click', function () {
      var w = d.works[0];
      d.heroSlides.push({ slug: w.slug, type: 'image', src: w.hero || w.cover, title: w.name, sub: w.desc });
      persistWorkingDraft(); renderHomePane();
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
        persistWorkingDraft(); renderWorksPane();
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
          '<a class="btn btn--sm" id="btnPreviewCase" href="../works/view/index.html?slug=' + encodeURIComponent(w.slug) + '" target="_blank">预览此案例页 ↗</a>' +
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
      '<div class="card-h">三大视觉封面图位 <small>上传即自动按参考站无白边画幅居中裁切</small></div>' +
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
    if (previewLink) {
      previewLink.addEventListener('click', function () {
        persistWorkingDraft();
      });
    }

    area.querySelector('#btnDeleteWork').addEventListener('click', function () {
      if (state.data.works.length <= 1) return toast('至少需保留 1 个作品');
      if (!confirm('确定删除作品「' + w.name + '」吗？（可在版本历史或“还原默认版”恢复）')) return;
      state.data.works = state.data.works.filter(function (x) { return x.slug !== w.slug; });
      state.data.bentoOrder = (state.data.bentoOrder || []).filter(function (s) { return s !== w.slug; });
      state.data.home.selectedSlugs = (state.data.home.selectedSlugs || []).filter(function (s) { return s !== w.slug; });
      state.activeWorkSlug = state.data.works[0].slug;
      persistWorkingDraft(); renderWorksPane();
      toast('已移除作品「' + w.name + '」');
    });

    area.querySelector('#weName').addEventListener('input', function (e) { w.name = e.target.value; persistWorkingDraft(); });
    area.querySelector('#weEn').addEventListener('input', function (e) { w.en = e.target.value; persistWorkingDraft(); });
    area.querySelector('#weYear').addEventListener('input', function (e) { w.year = e.target.value; persistWorkingDraft(); });
    area.querySelector('#weCatLbl').addEventListener('input', function (e) { w.catLabel = e.target.value; persistWorkingDraft(); });
    area.querySelector('#weHeadline').addEventListener('input', function (e) { w.headline = e.target.value; persistWorkingDraft(); });
    area.querySelector('#weDesc').addEventListener('input', function (e) { w.desc = e.target.value; persistWorkingDraft(); });
    area.querySelector('#weLead').addEventListener('input', function (e) { w.leadSummary = e.target.value; persistWorkingDraft(); });
    area.querySelector('#weStory').addEventListener('input', function (e) { w.extraStory = e.target.value; persistWorkingDraft(); });
    area.querySelector('#weScope').addEventListener('input', function (e) {
      w.scope = e.target.value.split(/[\/,，]/).map(function (s) { return s.trim(); }).filter(Boolean);
      persistWorkingDraft();
    });
    area.querySelectorAll('[data-we-cat]').forEach(function (chk) {
      chk.addEventListener('change', function () {
        var c = chk.getAttribute('data-we-cat');
        w.cats = w.cats || [];
        var i = w.cats.indexOf(c);
        if (chk.checked && i === -1) w.cats.push(c);
        if (!chk.checked && i !== -1) w.cats.splice(i, 1);
        persistWorkingDraft();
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
          persistWorkingDraft(); renderWorksPane();
          toast('已上传并应用新封面');
        }).catch(function (err) { toast(err.message); });
      });
    });
    area.querySelectorAll('[data-pic-pick]').forEach(function (sel) {
      sel.addEventListener('change', function () {
        if (!sel.value) return;
        w[sel.getAttribute('data-pic-pick')] = sel.value;
        persistWorkingDraft(); renderWorksPane();
      });
    });

    area.querySelector('#btnAddChapter').addEventListener('click', function () {
      w.chapters = w.chapters || [];
      w.chapters.push({ label: '新章节', heading: '章节视觉阐述', body: '在这里补充本章节的设计思考与落地细节。', figs: [] });
      persistWorkingDraft(); renderWorksPane();
    });
    area.querySelectorAll('[data-ch-lbl]').forEach(function (inp) {
      inp.addEventListener('input', function () { w.chapters[+inp.getAttribute('data-ch-lbl')].label = inp.value; persistWorkingDraft(); });
    });
    area.querySelectorAll('[data-ch-hd]').forEach(function (inp) {
      inp.addEventListener('input', function () { w.chapters[+inp.getAttribute('data-ch-hd')].heading = inp.value; persistWorkingDraft(); });
    });
    area.querySelectorAll('[data-ch-bd]').forEach(function (tx) {
      tx.addEventListener('input', function () { w.chapters[+tx.getAttribute('data-ch-bd')].body = tx.value; persistWorkingDraft(); });
    });
    area.querySelectorAll('[data-ch-mv]').forEach(function (b) {
      b.addEventListener('click', function () {
        var p = b.getAttribute('data-ch-mv').split(':'), i = +p[0], j = i + (+p[1]);
        if (j < 0 || j >= w.chapters.length) return;
        var t = w.chapters[i]; w.chapters[i] = w.chapters[j]; w.chapters[j] = t;
        persistWorkingDraft(); renderWorksPane();
      });
    });
    area.querySelectorAll('[data-ch-del]').forEach(function (b) {
      b.addEventListener('click', function () {
        w.chapters.splice(+b.getAttribute('data-ch-del'), 1);
        persistWorkingDraft(); renderWorksPane();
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
          persistWorkingDraft(); renderWorksPane();
          toast('已添加 ' + newFigs.length + ' 张展板图片');
        }).catch(function (err) { toast(err.message); });
      });
    });

    area.querySelectorAll('[data-fig-cap]').forEach(function (inp) {
      inp.addEventListener('input', function () {
        var p = inp.getAttribute('data-fig-cap').split(':');
        w.chapters[+p[0]].figs[+p[1]].caption = inp.value;
        persistWorkingDraft();
      });
    });
    area.querySelectorAll('[data-fig-full]').forEach(function (b) {
      b.addEventListener('click', function () {
        var p = b.getAttribute('data-fig-full').split(':');
        var fg = w.chapters[+p[0]].figs[+p[1]];
        fg.full = !fg.full;
        persistWorkingDraft(); renderWorksPane();
      });
    });
    area.querySelectorAll('[data-fig-mv]').forEach(function (b) {
      b.addEventListener('click', function () {
        var p = b.getAttribute('data-fig-mv').split(':'), ci = +p[0], fi = +p[1], fj = fi + (+p[2]);
        var arr = w.chapters[ci].figs;
        if (fj < 0 || fj >= arr.length) return;
        var t = arr[fi]; arr[fi] = arr[fj]; arr[fj] = t;
        persistWorkingDraft(); renderWorksPane();
      });
    });
    area.querySelectorAll('[data-fig-del]').forEach(function (b) {
      b.addEventListener('click', function () {
        var p = b.getAttribute('data-fig-del').split(':');
        w.chapters[+p[0]].figs.splice(+p[1], 1);
        persistWorkingDraft(); renderWorksPane();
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
      persistWorkingDraft(); renderWorksPane();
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
        persistWorkingDraft(); renderWorksPane();
        toast('已添加 ' + paths.length + ' 张画册展板');
      });
    });
    area.querySelectorAll('[data-dk-mv]').forEach(function (b) {
      b.addEventListener('click', function () {
        var p = b.getAttribute('data-dk-mv').split(':'), i = +p[0], j = i + (+p[1]);
        if (j < 0 || j >= w.deckSlides.length) return;
        var t = w.deckSlides[i]; w.deckSlides[i] = w.deckSlides[j]; w.deckSlides[j] = t;
        persistWorkingDraft(); renderWorksPane();
      });
    });
    area.querySelectorAll('[data-dk-del]').forEach(function (b) {
      b.addEventListener('click', function () {
        w.deckSlides.splice(+b.getAttribute('data-dk-del'), 1);
        w.pages = Math.max(1, w.deckSlides.length);
        persistWorkingDraft(); renderWorksPane();
      });
    });
  }

  function openNewWorkModal() {
    openModal(
      '<div class="card-h"><span>新建品牌作品全案</span><button type="button" class="btn btn--sm" id="mClose">取消</button></div>' +
      '<div class="fg"><label>品牌 / 项目名称</label><input class="inp" id="nwName" placeholder="如：山海茶室 · MOUNTEA" /></div>' +
      '<div class="fg"><label>英文路径标识 Slug <span>只能用小写字母、数字和连字符 -，将生成 /works/slug/</span></label><input class="inp" id="nwSlug" placeholder="如：mountain-tea" /></div>' +
      '<div class="fg"><label>英文副标与年份</label><div class="grid-2"><input class="inp" id="nwEn" placeholder="MOUNTEA · Specialty Tea" /><input class="inp" id="nwYear" value="2026" /></div></div>' +
      '<div class="fg"><label>上传主封面图 <span>（建议先传一张代表图，随后可在右侧编辑器完善章节与多图）</span></label>' +
        '<div style="display:flex;align-items:center;gap:10px;"><button type="button" class="btn btn--sm" id="nwPickFile">选择图片文件</button><span id="nwFileName" style="font-size:12px;color:var(--mute);">未选择（默认使用占位图）</span></div>' +
        '<input type="file" id="nwFile" accept="image/*" class="vh-file" />' +
      '</div>' +
      '<div style="display:flex;justify-content:flex-end;gap:8px;margin-top:16px;"><button type="button" class="btn btn--primary" id="nwCreate">创建并进入编辑</button></div>',
      function (box) {
        box.querySelector('#mClose').addEventListener('click', closeModal);
        var fileInp = box.querySelector('#nwFile');
        box.querySelector('#nwPickFile').addEventListener('click', function () { fileInp.click(); });
        fileInp.addEventListener('change', function () {
          box.querySelector('#nwFileName').textContent = (fileInp.files && fileInp.files[0]) ? fileInp.files[0].name : '未选择';
        });
        box.querySelector('#nwCreate').addEventListener('click', function () {
          var name = box.querySelector('#nwName').value.trim();
          var slug = box.querySelector('#nwSlug').value.trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-|-$/g, '');
          if (!name) return toast('请填写项目名称');
          if (!slug) slug = 'brand-' + Date.now().toString(36);
          if (state.data.works.some(function (x) { return x.slug === slug; })) return toast('该 Slug 已存在，请换一个');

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
            persistWorkingDraft();
            closeModal();
            renderWorksPane();
            toast('已新建作品「' + name + '」，点「保存并生效」即可在本地官网看到');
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
      })).then(function () { persistWorkingDraft(); renderSpecsPane(); toast('已新增字形标本'); });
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
      })).then(function () { persistWorkingDraft(); renderSpecsPane(); toast('已新增品牌印记'); });
    });

    root.querySelector('#btnSyncMarquee').addEventListener('click', function () {
      var half = Math.ceil(d.marks.length / 2);
      d.marqueeRow1 = d.marks.slice(0, half).map(function (m) { return { src: m.src, name: m.name }; });
      d.marqueeRow2 = d.marks.slice(half).map(function (m) { return { src: m.src, name: m.name }; });
      persistWorkingDraft();
      toast('已将当前全部 ' + d.marks.length + ' 枚印记平均分配至首页两行 Clients 走马灯');
    });

    root.querySelectorAll('[data-lt-lbl]').forEach(function (inp) {
      inp.addEventListener('input', function () { d.lettering[+inp.getAttribute('data-lt-lbl')].label = inp.value; persistWorkingDraft(); });
    });
    root.querySelectorAll('[data-lt-mv]').forEach(function (b) {
      b.addEventListener('click', function () {
        var p = b.getAttribute('data-lt-mv').split(':'), i = +p[0], j = i + (+p[1]);
        if (j < 0 || j >= d.lettering.length) return;
        var t = d.lettering[i]; d.lettering[i] = d.lettering[j]; d.lettering[j] = t;
        persistWorkingDraft(); renderSpecsPane();
      });
    });
    root.querySelectorAll('[data-lt-del]').forEach(function (b) {
      b.addEventListener('click', function () { d.lettering.splice(+b.getAttribute('data-lt-del'), 1); persistWorkingDraft(); renderSpecsPane(); });
    });

    root.querySelectorAll('[data-mk-nm]').forEach(function (inp) {
      inp.addEventListener('input', function () { d.marks[+inp.getAttribute('data-mk-nm')].name = inp.value; persistWorkingDraft(); });
    });
    root.querySelectorAll('[data-mk-mv]').forEach(function (b) {
      b.addEventListener('click', function () {
        var p = b.getAttribute('data-mk-mv').split(':'), i = +p[0], j = i + (+p[1]);
        if (j < 0 || j >= d.marks.length) return;
        var t = d.marks[i]; d.marks[i] = d.marks[j]; d.marks[j] = t;
        persistWorkingDraft(); renderSpecsPane();
      });
    });
    root.querySelectorAll('[data-mk-del]').forEach(function (b) {
      b.addEventListener('click', function () { d.marks.splice(+b.getAttribute('data-mk-del'), 1); persistWorkingDraft(); renderSpecsPane(); });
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
        '<div class="fg"><label>项目合作邀约导语 <span>About 页底栏 Start a Project</span></label><input class="inp" id="abJoin" value="' + esc(ab.joinCopy) + '" /></div>' +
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

    root.querySelector('#ctPhoneDisp').addEventListener('input', function (e) { ct.phoneDisplay = e.target.value; persistWorkingDraft(); });
    root.querySelector('#ctPhoneRaw').addEventListener('input', function (e) { ct.phoneRaw = e.target.value; persistWorkingDraft(); });
    root.querySelector('#ctWechat').addEventListener('input', function (e) { ct.wechat = e.target.value; persistWorkingDraft(); });
    root.querySelector('#ctEmail').addEventListener('input', function (e) { ct.email = e.target.value; persistWorkingDraft(); });
    root.querySelector('#ctLoc').addEventListener('input', function (e) { ct.location = e.target.value; persistWorkingDraft(); });
    root.querySelector('#ctHours').addEventListener('input', function (e) { ct.hours = e.target.value; persistWorkingDraft(); });
    root.querySelector('#ctLead').addEventListener('input', function (e) { ct.lead = e.target.value; persistWorkingDraft(); });
    root.querySelector('#stCopy').addEventListener('input', function (e) { d.studio.footerCopyright = e.target.value; persistWorkingDraft(); });
    root.querySelector('#stLoc').addEventListener('input', function (e) { d.studio.footerLocation = e.target.value; persistWorkingDraft(); });
    root.querySelector('#abIntro').addEventListener('input', function (e) { ab.introStatement = e.target.value; persistWorkingDraft(); });
    root.querySelector('#abBio').addEventListener('input', function (e) {
      ab.bioParagraphs = e.target.value.split(/\n+/).map(function (s) { return s.trim(); }).filter(Boolean);
      persistWorkingDraft();
    });
    root.querySelector('#abJoin').addEventListener('input', function (e) { ab.joinCopy = e.target.value; persistWorkingDraft(); });
    root.querySelector('#svIntro').addEventListener('input', function (e) { sv.introStatement = e.target.value; persistWorkingDraft(); });

    root.querySelectorAll('[data-st-num]').forEach(function (inp) {
      inp.addEventListener('input', function () { ab.stats[+inp.getAttribute('data-st-num')].num = parseInt(inp.value, 10) || 0; persistWorkingDraft(); });
    });
    root.querySelectorAll('[data-st-suf]').forEach(function (inp) {
      inp.addEventListener('input', function () { ab.stats[+inp.getAttribute('data-st-suf')].suffix = inp.value; persistWorkingDraft(); });
    });
    root.querySelectorAll('[data-st-lbl]').forEach(function (inp) {
      inp.addEventListener('input', function () { ab.stats[+inp.getAttribute('data-st-lbl')].label = inp.value; persistWorkingDraft(); });
    });

    root.querySelectorAll('[data-dc-t]').forEach(function (el) { el.addEventListener('input', function () { ab.disciplines[+el.getAttribute('data-dc-t')].title = el.value; persistWorkingDraft(); }); });
    root.querySelectorAll('[data-dc-e]').forEach(function (el) { el.addEventListener('input', function () { ab.disciplines[+el.getAttribute('data-dc-e')].en = el.value; persistWorkingDraft(); }); });
    root.querySelectorAll('[data-dc-d]').forEach(function (el) { el.addEventListener('input', function () { ab.disciplines[+el.getAttribute('data-dc-d')].desc = el.value; persistWorkingDraft(); }); });
    root.querySelectorAll('[data-dc-img]').forEach(function (inp) {
      inp.addEventListener('change', function () {
        var f = inp.files && inp.files[0]; if (!f) return;
        var i = +inp.getAttribute('data-dc-img');
        processImageFile(f, { maxW: 1200 }).then(function (r) {
          var p = makeUploadPath('disc-' + (i + 1), r.ext); state.blobs[p] = r.dataUrl; ab.disciplines[i].img = p; persistWorkingDraft(); renderPagesPane();
        });
      });
    });

    root.querySelectorAll('[data-ms-y]').forEach(function (el) { el.addEventListener('input', function () { ab.milestones[+el.getAttribute('data-ms-y')].year = el.value; persistWorkingDraft(); }); });
    root.querySelectorAll('[data-ms-t]').forEach(function (el) { el.addEventListener('input', function () { ab.milestones[+el.getAttribute('data-ms-t')].title = el.value; persistWorkingDraft(); }); });
    root.querySelectorAll('[data-ms-e]').forEach(function (el) { el.addEventListener('input', function () { ab.milestones[+el.getAttribute('data-ms-e')].en = el.value; persistWorkingDraft(); }); });
    root.querySelectorAll('[data-ms-d]').forEach(function (el) { el.addEventListener('input', function () { ab.milestones[+el.getAttribute('data-ms-d')].desc = el.value; persistWorkingDraft(); }); });
    root.querySelectorAll('[data-ms-img]').forEach(function (inp) {
      inp.addEventListener('change', function () {
        var f = inp.files && inp.files[0]; if (!f) return;
        var i = +inp.getAttribute('data-ms-img');
        processImageFile(f, { maxW: 1200 }).then(function (r) {
          var p = makeUploadPath('ms-' + (i + 1), r.ext); state.blobs[p] = r.dataUrl; ab.milestones[i].img = p; persistWorkingDraft(); renderPagesPane();
        });
      });
    });

    root.querySelectorAll('[data-cp-t]').forEach(function (el) { el.addEventListener('input', function () { sv.capabilities[+el.getAttribute('data-cp-t')].title = el.value; persistWorkingDraft(); }); });
    root.querySelectorAll('[data-cp-e]').forEach(function (el) { el.addEventListener('input', function () { sv.capabilities[+el.getAttribute('data-cp-e')].en = el.value; persistWorkingDraft(); }); });
    root.querySelectorAll('[data-cp-l]').forEach(function (el) { el.addEventListener('input', function () { sv.capabilities[+el.getAttribute('data-cp-l')].lead = el.value; persistWorkingDraft(); }); });
    root.querySelectorAll('[data-cp-d]').forEach(function (el) { el.addEventListener('input', function () { sv.capabilities[+el.getAttribute('data-cp-d')].desc = el.value; persistWorkingDraft(); }); });
    root.querySelectorAll('[data-cp-tags]').forEach(function (el) {
      el.addEventListener('input', function () {
        sv.capabilities[+el.getAttribute('data-cp-tags')].tags = el.value.split(/[\/,，]/).map(function (s) { return s.trim(); }).filter(Boolean);
        persistWorkingDraft();
      });
    });
    root.querySelectorAll('[data-cp-img]').forEach(function (inp) {
      inp.addEventListener('change', function () {
        var f = inp.files && inp.files[0]; if (!f) return;
        var i = +inp.getAttribute('data-cp-img');
        processImageFile(f, { maxW: 1200 }).then(function (r) {
          var p = makeUploadPath('cap-' + (i + 1), r.ext); state.blobs[p] = r.dataUrl; sv.capabilities[i].img = p; persistWorkingDraft(); renderPagesPane();
        });
      });
    });

    root.querySelectorAll('[data-sp-t]').forEach(function (el) { el.addEventListener('input', function () { sv.steps[+el.getAttribute('data-sp-t')].title = el.value; persistWorkingDraft(); }); });
    root.querySelectorAll('[data-sp-e]').forEach(function (el) { el.addEventListener('input', function () { sv.steps[+el.getAttribute('data-sp-e')].en = el.value; persistWorkingDraft(); }); });
    root.querySelectorAll('[data-sp-d]').forEach(function (el) { el.addEventListener('input', function () { sv.steps[+el.getAttribute('data-sp-d')].desc = el.value; persistWorkingDraft(); }); });

    root.querySelectorAll('[data-fq-q]').forEach(function (inp) { inp.addEventListener('input', function () { d.faq.items[+inp.getAttribute('data-fq-q')].q = inp.value; persistWorkingDraft(); }); });
    root.querySelectorAll('[data-fq-en]').forEach(function (inp) { inp.addEventListener('input', function () { d.faq.items[+inp.getAttribute('data-fq-en')].en = inp.value; persistWorkingDraft(); }); });
    root.querySelectorAll('[data-fq-a]').forEach(function (tx) { tx.addEventListener('input', function () { d.faq.items[+tx.getAttribute('data-fq-a')].a = tx.value; persistWorkingDraft(); }); });
  }

  /* ------------------------------------------------------------------------
     PANE 5: ACCOUNTS, STORAGE & LOCAL PROTOTYPE ENGINE
     ------------------------------------------------------------------------ */
  function fetchUsersList() {
    if (IS_LOCAL_SERVER) return apiFetch('/users').then(function (r) { return r.users || []; }).catch(function () { return []; });
    return window.ZWLocalDB.listUsers();
  }

  function renderSystemPane() {
    var root = document.getElementById('pane-system');
    var isOwner = state.user && state.user.role === 'owner';

    var statsPromise = IS_LOCAL_SERVER
      ? apiFetch('/snapshots').then(function (r) {
          return {
            mediaCount: Object.keys(state.blobs || {}).length,
            snapshotsCount: (r.snapshots || []).length,
            estimatedMB: '硬盘直存'
          };
        }).catch(function () { return { mediaCount: 0, snapshotsCount: 0, estimatedMB: '硬盘直存' }; })
      : window.ZWLocalDB.getStats();

    Promise.all([statsPromise, isOwner ? fetchUsersList() : Promise.resolve([])]).then(function (res) {
      var stats = res[0];
      var users = res[1];

      var usersRows = isOwner ? users.map(function (u) {
        var isMe = state.user && u.username.toLowerCase() === state.user.username.toLowerCase();
        return '<div class="acc-row">' +
          '<div>' +
            '<strong>' + esc(u.displayName) + '</strong> <code style="color:var(--mute);font-size:12px;">@' + esc(u.username) + '</code> ' +
            '<span class="role-pill ' + (u.role === 'owner' ? 'role-pill--owner' : '') + '">' + esc(u.roleLabel) + '</span>' +
          '</div>' +
          '<div style="display:flex;gap:8px;">' +
            '<button type="button" class="btn btn--sm" data-acc-pw="' + esc(u.username) + '">改密</button>' +
            (isMe ? '' : '<button type="button" class="btn btn--sm btn--danger" data-acc-del="' + esc(u.username) + '">删除</button>') +
          '</div>' +
        '</div>';
      }).join('') : '<div style="padding:14px;color:var(--mute);font-size:13px;">当前以「设计师」角色登录。如需管理团队账号，请切换主理人账号（admin / zaowu2026）。</div>';

      var addUserForm = isOwner ? (
        '<div style="margin-top:16px;padding-top:16px;border-top:1px solid var(--line);">' +
          '<div style="font-size:13px;font-weight:600;margin-bottom:10px;">新增团队成员账号</div>' +
          '<div class="grid-4">' +
            '<input class="inp" id="newUName" placeholder="账号如 lily" />' +
            '<input class="inp" id="newUDisp" placeholder="显示名称" />' +
            '<select class="sel" id="newURole"><option value="editor">设计师（内容编辑）</option><option value="owner">主理人（全权限）</option></select>' +
            '<input class="inp" id="newUPass" type="password" placeholder="初始密码 (≥4位)" />' +
          '</div>' +
          '<div style="margin-top:10px;display:flex;justify-content:flex-end;">' +
            '<button type="button" class="btn btn--sm btn--primary" id="btnAddUser">+ 创建账号</button>' +
          '</div>' +
        '</div>'
      ) : '';

      root.innerHTML =
        '<div class="pane-hd"><div><h1>账号与本地持久化存储</h1><p>纯本地原型架构：所有作品文字、章节、本地上传图片与版本快照均存储在当前环境，点击右上角「保存并生效」即刻在前台全站生效。</p></div></div>' +
        '<div class="card">' +
          '<div class="card-h"><span>本地引擎运行状态</span><span class="role-pill ' + (IS_LOCAL_SERVER ? 'role-pill--owner' : '') + '">' + (IS_LOCAL_SERVER ? 'Python 本地硬盘服务模式' : '浏览器 IndexedDB 持久化模式') + '</span></div>' +
          '<div class="grid-4">' +
            '<div class="metric-box"><small>收录作品总数</small><strong>' + state.data.works.length + ' 组</strong></div>' +
            '<div class="metric-box"><small>字形 &amp; 标志库</small><strong>' + state.data.lettering.length + ' + ' + state.data.marks.length + '</strong></div>' +
            '<div class="metric-box"><small>已存本地上传图片</small><strong>' + stats.mediaCount + ' 张</strong></div>' +
            '<div class="metric-box"><small>本地空间 / 版本快照</small><strong>' + (IS_LOCAL_SERVER ? stats.snapshotsCount + ' 版' : stats.estimatedMB + ' MB / ' + stats.snapshotsCount + '版') + '</strong></div>' +
          '</div>' +
          '<div style="margin-top:16px;padding:12px 14px;border-radius:8px;background:#090909;border:1px solid var(--line);font-size:12px;color:rgba(255,255,255,.76);line-height:1.8;">' +
            '<strong>说明：</strong>无需连接 Google Cloud 或任何外部云平台。当前改完内容并点右上角「保存并生效」，打开任意官网页面即可实时体验改动；若将本仓库下载到个人电脑运行 <code style="color:var(--accent);">python3 preview/local_server.py</code>，后台会自动连接硬盘 REST API，保存同时直接重写 <code style="color:var(--accent);">studio.json</code> 与静态 HTML。' +
          '</div>' +
        '</div>' +
        '<div class="card">' +
          '<div class="card-h"><span>工作室团队账号与权限</span><small>预设演示：admin / zaowu2026（主理人） · designer / design2026（设计师）</small></div>' +
          '<div style="border:1px solid var(--line);border-radius:8px;overflow:hidden;">' + usersRows + '</div>' +
          addUserForm +
        '</div>' +
        '<div class="card">' +
          '<div class="card-h"><span>方式 A：正式发布上线（同步推至 GitHub Pages 全网生效）</span><span class="role-pill ' + (state.gh.token ? 'role-pill--owner' : '') + '">' + (state.gh.token ? 'Token 已配置' : '首次需配 Token') + '</span></div>' +
          '<p style="font-size:13px;color:var(--mute);margin:0 0 14px;line-height:1.7;">平时先在本地放心改版、点「保存并生效」检查预览；改满意后，把当前版本推到 GitHub 仓库 <code style="color:var(--fg);">' + esc(state.gh.owner + '/' + state.gh.repo + '@' + state.gh.branch) + '</code>，约 20 秒全网所有人打开看到的就会同步更新。</p>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
            '<a class="btn btn--sm" href="' + QUICK_TOKEN_URL + '" target="_blank" rel="noopener">1. 去 GitHub 一键生成 Token ↗</a>' +
            '<button type="button" class="btn btn--sm" id="btnOpenGhCfg">2. 填写 / 测试 Token</button>' +
            '<button type="button" class="btn btn--sm btn--primary" id="btnOptGhPush">3. 一键推上线（全网生效）</button>' +
          '</div>' +
        '</div>';

      if (isOwner) {
        root.querySelectorAll('[data-acc-del]').forEach(function (b) {
          b.addEventListener('click', function () {
            var u = b.getAttribute('data-acc-del');
            if (!confirm('确认移除账号 @' + u + ' 吗？')) return;
            var p = IS_LOCAL_SERVER ? apiFetch('/users/' + encodeURIComponent(u), { method: 'DELETE' }) : window.ZWLocalDB.deleteUser(u);
            p.then(function () { toast('已移除账号 ' + u); renderSystemPane(); }).catch(function (e) { toast(e.message); });
          });
        });
        root.querySelectorAll('[data-acc-pw]').forEach(function (b) {
          b.addEventListener('click', function () {
            var u = b.getAttribute('data-acc-pw');
            var nextPw = prompt('为账号 @' + u + ' 设置新密码（至少 4 位）：');
            if (!nextPw) return;
            var p = IS_LOCAL_SERVER
              ? apiFetch('/users', { method: 'POST', body: JSON.stringify({ username: u, password: nextPw }) })
              : window.ZWLocalDB.upsertUser({ username: u, password: nextPw });
            p.then(function () { toast('已更新 @' + u + ' 的密码'); }).catch(function (e) { toast(e.message); });
          });
        });
        var addBtn = root.querySelector('#btnAddUser');
        if (addBtn) {
          addBtn.addEventListener('click', function () {
            var payload = {
              username: root.querySelector('#newUName').value.trim(),
              displayName: root.querySelector('#newUDisp').value.trim(),
              role: root.querySelector('#newURole').value,
              password: root.querySelector('#newUPass').value
            };
            var p = IS_LOCAL_SERVER
              ? apiFetch('/users', { method: 'POST', body: JSON.stringify(payload) })
              : window.ZWLocalDB.upsertUser(payload);
            p.then(function () { toast('已新增团队账号'); renderSystemPane(); }).catch(function (e) { toast(e.message); });
          });
        }
      }

      root.querySelector('#btnOpenGhCfg').addEventListener('click', openSettingsModal);
      root.querySelector('#btnOptGhPush').addEventListener('click', openPublishModal);
    });
  }

  /* ------------------------------------------------------------------------
     SAVE & APPLY + SNAPSHOT HISTORY + EXPORT/IMPORT MODALS
     ------------------------------------------------------------------------ */
  function saveAndApply(note) {
    if (!state.data) return;
    pruneUnusedBlobs();
    var btn = document.getElementById('btnSaveApply');
    if (btn) { btn.disabled = true; btn.textContent = '保存中...'; }

    var now = new Date();
    state.data.version = now.getFullYear() +
      String(now.getMonth() + 1).padStart(2, '0') +
      String(now.getDate()).padStart(2, '0') + '-' +
      String(now.getHours()).padStart(2, '0') +
      String(now.getMinutes()).padStart(2, '0');

    var savePromise;
    if (IS_LOCAL_SERVER) {
      var uploadKeys = Object.keys(state.blobs);
      var chain = Promise.resolve();
      uploadKeys.forEach(function (k) {
        chain = chain.then(function () {
          return apiFetch('/upload', {
            method: 'POST',
            body: JSON.stringify({ path: k, dataUrl: state.blobs[k] })
          }).then(function () { delete state.blobs[k]; });
        });
      });
      savePromise = chain.then(function () {
        return apiFetch('/studio', {
          method: 'PUT',
          body: JSON.stringify({ data: state.data, note: note || '工作台保存应用' })
        });
      });
    } else {
      savePromise = window.ZWLocalDB.saveWorkspace(state.data, state.blobs, {
        author: state.user ? state.user.username : 'admin',
        committed: true,
        snapshotNote: note || ('工作台保存 (' + state.data.works.length + ' 组作品)')
      });
    }

    savePromise
      .then(function () {
        state.savedHash = computeHash(state.data, state.blobs);
        updateStatusBadge();
        updateCounts();
        if (state.activeTab === 'system') renderSystemPane();
        toast('✅ 已保存生效并生成版本快照！点「查看本地站 ↗」即可检验最新效果', 3600);
      })
      .catch(function (err) {
        toast('保存失败：' + err.message, 4000);
      })
      .finally(function () {
        if (btn) { btn.disabled = false; btn.textContent = '保存并生效'; }
      });
  }

  function openSnapshotsModal() {
    var fetchSnaps = IS_LOCAL_SERVER
      ? apiFetch('/snapshots').then(function (r) { return r.snapshots || []; })
      : window.ZWLocalDB.listSnapshots();

    fetchSnaps.then(function (snaps) {
      var rowsHtml = snaps.length ? snaps.map(function (s) {
        var dt = new Date(s.createdAt);
        var timeStr = isNaN(dt.getTime()) ? s.createdAt : dt.toLocaleString('zh-CN', { hour12: false });
        return '<div class="snap-row">' +
          '<div>' +
            '<div style="font-weight:500;">' + esc(s.note || '版本快照') + '</div>' +
            '<div style="font-size:12px;color:var(--mute);">' + esc(timeStr) + ' · 操作人 ' + esc(s.author) + ' · ' + (s.worksCount || 0) + ' 作品</div>' +
          '</div>' +
          '<button type="button" class="btn btn--sm" data-snap-restore="' + esc(s.id) + '">回滚到此版本</button>' +
        '</div>';
      }).join('') : '<div style="padding:20px;text-align:center;color:var(--mute);">暂无历史快照。点击顶部「保存并生效」会自动为你存档最近 12 个版本。</div>';

      openModal(
        '<div class="card-h"><span>本地版本历史与回滚</span><button type="button" class="btn btn--sm" id="mClose">关闭</button></div>' +
        '<div style="border:1px solid var(--line);border-radius:8px;overflow:hidden;margin-bottom:14px;">' + rowsHtml + '</div>' +
        '<div style="display:flex;justify-content:flex-end;">' +
          '<button type="button" class="btn btn--primary" id="btnSnapNow">+ 立即归档当前版本</button>' +
        '</div>',
        function (box) {
          box.querySelector('#mClose').addEventListener('click', closeModal);
          box.querySelector('#btnSnapNow').addEventListener('click', function () {
            closeModal();
            saveAndApply('手动创建快照');
          });
          box.querySelectorAll('[data-snap-restore]').forEach(function (b) {
            b.addEventListener('click', function () {
              var id = b.getAttribute('data-snap-restore');
              if (!confirm('确认回滚到该历史快照吗？当前面板未归档改动将被覆盖。')) return;
              var p = IS_LOCAL_SERVER
                ? apiFetch('/restore', { method: 'POST', body: JSON.stringify({ id: id }) }).then(function (r) { state.data = r.data; state.blobs = {}; })
                : window.ZWLocalDB.restoreSnapshot(id).then(function (snap) {
                    state.data = JSON.parse(JSON.stringify(snap.data));
                    state.blobs = JSON.parse(JSON.stringify(snap.blobs || {}));
                  });
              p.then(function () {
                state.savedHash = computeHash(state.data, state.blobs);
                updateStatusBadge();
                updateCounts();
                renderActivePane();
                closeModal();
                toast('已回滚到选定版本');
              }).catch(function (err) { toast('回滚失败：' + err.message); });
            });
          });
        }
      );
    });
  }

  function openExportModal() {
    if (!state.data) return;
    pruneUnusedBlobs();
    var blobCount = Object.keys(state.blobs).length;
    openModal(
      '<div class="card-h"><span>导出本地备份</span><button type="button" class="btn btn--sm" id="mClose">取消</button></div>' +
      '<p style="font-size:13px;color:var(--mute);margin-bottom:16px;">可导出纯配置文件（适合替换仓库中的 <code>preview/data/studio.json</code>），或导出带本地图片的完整离线备份包。</p>' +
      '<div style="display:grid;gap:10px;">' +
        '<button type="button" class="btn btn--primary" id="expBundle" style="justify-content:space-between;height:42px;"><span>下载完整离线包 (.zaowu.json)</span><small style="opacity:.85;">含全部文案 + ' + blobCount + ' 张本地图片</small></button>' +
        '<button type="button" class="btn" id="expStudio" style="justify-content:space-between;height:42px;"><span>仅下载配置文件 (studio.json)</span><small style="color:var(--mute);">兼容 build.py 构建脚本</small></button>' +
      '</div>',
      function (box) {
        box.querySelector('#mClose').addEventListener('click', closeModal);
        function triggerDownload(obj, filename) {
          var blob = new Blob([JSON.stringify(obj, null, 2)], { type: 'application/json;charset=utf-8' });
          var a = document.createElement('a');
          a.href = URL.createObjectURL(blob);
          a.download = filename;
          a.click();
          closeModal();
          toast('已导出 ' + filename);
        }
        box.querySelector('#expBundle').addEventListener('click', function () {
          triggerDownload({
            format: 'zaowu-local-bundle-v1',
            exportedAt: new Date().toISOString(),
            data: state.data,
            blobs: state.blobs
          }, 'zaowu-backup.zaowu.json');
        });
        box.querySelector('#expStudio').addEventListener('click', function () {
          triggerDownload(state.data, 'studio.json');
        });
      }
    );
  }

  /* ------------------------------------------------------------------------
     MODALS: Base + Workflow A GitHub Pages Sync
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

  function openSettingsModal(afterSave) {
    var g = state.gh;
    openModal(
      '<div class="card-h"><span>GitHub 仓库同步配置（方式 A）</span><button type="button" class="btn btn--sm" id="mClose">关闭</button></div>' +
      '<p style="font-size:12px;color:var(--mute);margin-bottom:12px;">若还没有 Token，可点 <a href="' + QUICK_TOKEN_URL + '" target="_blank" rel="noopener" style="color:var(--accent);text-decoration:underline;">这里直达 GitHub 生成页面 ↗</a>（已预选 <code>repo</code> 权限，点页面底部 Generate token 复制后粘贴到下方）。</p>' +
      '<div class="grid-3">' +
        '<div class="fg"><label>Owner</label><input class="inp" id="ghOwner" value="' + esc(g.owner) + '" /></div>' +
        '<div class="fg"><label>Repo</label><input class="inp" id="ghRepo" value="' + esc(g.repo) + '" /></div>' +
        '<div class="fg"><label>Branch</label><input class="inp" id="ghBranch" value="' + esc(g.branch) + '" /></div>' +
      '</div>' +
      '<div class="fg"><label>GitHub Token <span>仅存当前设备浏览器</span></label><input type="password" class="inp" id="ghToken" value="' + esc(g.token) + '" placeholder="ghp_... 或 github_pat_..." /></div>' +
      '<div class="fg"><label class="chk"><input type="checkbox" id="ghRem"' + (g.remember ? ' checked' : '') + ' />在此设备上记住 Token</label></div>' +
      '<div id="ghTestMsg" style="font-size:12px;color:var(--mute);min-height:20px;margin-bottom:12px;"></div>' +
      '<div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;">' +
        '<button type="button" class="btn" id="btnTestGh">测试仓库写权限</button>' +
        '<button type="button" class="btn btn--primary" id="btnSaveGh">' + (typeof afterSave === 'function' ? '保存并继续同步上线' : '保存设置') + '</button>' +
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
          var cfg = collect();
          saveGhConfig(cfg);
          closeModal();
          if (state.activeTab === 'system') renderSystemPane();
          toast('GitHub 同步设置已保存');
          if (typeof afterSave === 'function' && cfg.token) afterSave();
        });
        box.querySelector('#btnTestGh').addEventListener('click', function () {
          var cfg = collect();
          var msgEl = box.querySelector('#ghTestMsg');
          if (!cfg.token) { msgEl.style.color = '#ef4444'; msgEl.textContent = '请先粘贴 Token'; return; }
          msgEl.style.color = 'var(--mute)';
          msgEl.textContent = '正在校验...';
          ghFetch(cfg, '/repos/' + cfg.owner + '/' + cfg.repo)
            .then(function (info) {
              var canPush = info.permissions && info.permissions.push;
              msgEl.style.color = canPush ? '#10b981' : '#f59e0b';
              msgEl.textContent = canPush ? ('✅ 已连接 ' + info.full_name + '（具备推送权限）') : '⚠ 缺少写入权限';
            })
            .catch(function (err) { msgEl.style.color = '#ef4444'; msgEl.textContent = '❌ ' + err.message; });
        });
      }
    );
  }

  function openPublishModal() {
    if (!state.data) return;
    if (!state.gh.token) {
      toast('首次同步上线前，请先填写一次 GitHub Token');
      openSettingsModal(openPublishModal);
      return;
    }
    pruneUnusedBlobs();
    var uploadKeys = Object.keys(state.blobs);
    var totalHtmlCount = state.data.works.length + 6;
    openModal(
      '<div class="card-h"><span>方式 A：同步推送到 GitHub Pages（全网生效）</span><button type="button" class="btn btn--sm" id="mClose">关闭</button></div>' +
      '<p style="font-size:12px;color:var(--mute);margin-bottom:12px;">将把当前本地版本（<code>studio.json</code>、' + uploadKeys.length + ' 张新图片及全部 ' + totalHtmlCount + ' 个静态页面）一次性推送到 <strong>' + esc(state.gh.owner + '/' + state.gh.repo + '@' + state.gh.branch) + '</strong>。推送完成后，陌生人打开线上网址也将看到最新版。</p>' +
      '<div class="fg"><label>更新说明 Commit Message</label><input class="inp" id="pubMsg" value="cms: 同步作品集内容与版面" /></div>' +
      '<div class="log-box" id="pubLog">准备就绪，点右下角按钮开始同步上线...</div>' +
      '<div style="display:flex;justify-content:space-between;gap:10px;margin-top:16px;flex-wrap:wrap;">' +
        '<button type="button" class="btn btn--sm" id="btnSwitchToken">更换 Token / 仓库</button>' +
        '<button type="button" class="btn btn--primary" id="btnDoPublish">确认推送上线</button>' +
      '</div>',
      function (box) {
        box.querySelector('#mClose').addEventListener('click', closeModal);
        box.querySelector('#btnSwitchToken').addEventListener('click', function () {
          openSettingsModal(openPublishModal);
        });
        var logEl = box.querySelector('#pubLog');
        var btn = box.querySelector('#btnDoPublish');
        function log(line) { logEl.textContent += '\n' + line; logEl.scrollTop = logEl.scrollHeight; }

        btn.addEventListener('click', function () {
          btn.disabled = true;
          logEl.textContent = '[1/4] 正在生成页面并读取远端分支...';

          var now = new Date();
          state.data.version = now.getFullYear() +
            String(now.getMonth() + 1).padStart(2, '0') +
            String(now.getDate()).padStart(2, '0') + '-' +
            String(now.getHours()).padStart(2, '0') +
            String(now.getMinutes()).padStart(2, '0');

          var cfg = state.gh;
          var basePrefix = '/repos/' + cfg.owner + '/' + cfg.repo;
          var commitMsg = box.querySelector('#pubMsg').value.trim() || 'cms: update preview portfolio';
          var studioJsonStr = JSON.stringify(state.data, null, 2);
          var htmlFiles = window.ZWBuilder.buildFullFiles(state.data);
          var treeEntries = [
            { path: 'preview/data/studio.json', mode: '100644', type: 'blob', content: studioJsonStr },
            { path: 'preview/data/studio.seed.json', mode: '100644', type: 'blob', content: studioJsonStr }
          ];
          Object.keys(htmlFiles).forEach(function (rp) {
            treeEntries.push({ path: 'preview/' + rp, mode: '100644', type: 'blob', content: htmlFiles[rp] });
          });

          // Archive snapshot locally first so nothing can be lost
          var snapshotPromise = (!IS_LOCAL_SERVER && window.ZWLocalDB)
            ? window.ZWLocalDB.saveWorkspace(state.data, state.blobs, {
                author: state.user ? state.user.username : 'admin',
                committed: true,
                snapshotNote: '同步上线前归档 (' + state.data.version + ')'
              })
            : Promise.resolve();

          var headSha = '', baseTreeSha = '';
          snapshotPromise
            .then(function () { return ghFetch(cfg, basePrefix + '/git/ref/heads/' + encodeURIComponent(cfg.branch)); })
            .then(function (ref) { headSha = ref.object.sha; return ghFetch(cfg, basePrefix + '/git/commits/' + headSha); })
            .then(function (commit) {
              baseTreeSha = commit.tree.sha;
              if (!uploadKeys.length) {
                log('[2/4] 无需上传新图片，打包 ' + treeEntries.length + ' 项页面与配置...');
                return treeEntries;
              }
              log('[2/4] 正在上传 ' + uploadKeys.length + ' 张本地图片...');
              var chain = Promise.resolve();
              uploadKeys.forEach(function (k, idx) {
                chain = chain.then(function () {
                  var b64 = String(state.blobs[k]).replace(/^data:[^;]+;base64,/, '');
                  return ghFetch(cfg, basePrefix + '/git/blobs', {
                    method: 'POST', body: JSON.stringify({ content: b64, encoding: 'base64' })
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
                method: 'POST', body: JSON.stringify({ base_tree: baseTreeSha, tree: entries })
              });
            })
            .then(function (tree) {
              return ghFetch(cfg, basePrefix + '/git/commits', {
                method: 'POST', body: JSON.stringify({ message: commitMsg, tree: tree.sha, parents: [headSha] })
              });
            })
            .then(function (nc) {
              return ghFetch(cfg, basePrefix + '/git/refs/heads/' + encodeURIComponent(cfg.branch), {
                method: 'PATCH', body: JSON.stringify({ sha: nc.sha })
              }).then(function () { return nc.sha; });
            })
            .then(function (sha) {
              log('✅ 已推送提交 ' + sha.slice(0, 7) + ' 至 ' + cfg.branch);
              log('[4/4] 正在等待 GitHub Pages 构建生效（约 15–30 秒）...');

              function finishSyncState() {
                state.blobs = {};
                state.savedHash = computeHash(state.data, {});
                var clearP = (!IS_LOCAL_SERVER && window.ZWLocalDB) ? window.ZWLocalDB.clearWorkspace() : Promise.resolve();
                clearP.then(function () {
                  updateStatusBadge();
                  updateCounts();
                  if (state.activeTab === 'system') renderSystemPane();
                });
              }

              var tries = 0;
              function pollPages() {
                tries++;
                setTimeout(function () {
                  ghFetch(cfg, basePrefix + '/pages/builds/latest').then(function (b) {
                    if (b.commit === sha && b.status === 'built') {
                      log('🎉 GitHub Pages 已构建生效！全网所有人打开看到的都已是最新版。');
                      btn.textContent = '全网同步完成 ✓';
                      finishSyncState();
                    } else if (b.commit === sha && b.status === 'errored') {
                      log('⚠ Pages 构建提示错误，请去 GitHub Actions 查看。');
                      btn.disabled = false;
                    } else if (tries < 14) {
                      log('  状态: ' + (b.status || 'building') + '...');
                      pollPages();
                    } else {
                      log('⏳ 仓库提交已完成，GitHub Pages 将在 1 分钟内自动完成同步。');
                      btn.textContent = '推送成功 ✓';
                      finishSyncState();
                    }
                  }).catch(function () {
                    log('✅ 已完成仓库推送！请稍候 30 秒刷新线上站点。');
                    btn.textContent = '推送成功 ✓';
                    finishSyncState();
                  });
                }, 3500);
              }
              pollPages();
            })
            .catch(function (err) { log('❌ 同步中止：' + err.message); btn.disabled = false; });
        });
      }
    );
  }

  /* ------------------------------------------------------------------------
     Global Header Actions
     ------------------------------------------------------------------------ */
  document.getElementById('btnViewSite').addEventListener('click', function () {
    persistWorkingDraft();
  });

  document.getElementById('btnSaveApply').addEventListener('click', function () {
    saveAndApply();
  });

  document.getElementById('btnPublishOnline').addEventListener('click', openPublishModal);
  document.getElementById('btnSnapshots').addEventListener('click', openSnapshotsModal);
  document.getElementById('btnExportJson').addEventListener('click', openExportModal);

  document.getElementById('btnImportJson').addEventListener('click', function () {
    document.getElementById('inpImportJson').click();
  });

  document.getElementById('inpImportJson').addEventListener('change', function (e) {
    var f = e.target.files && e.target.files[0]; if (!f) return;
    var r = new FileReader();
    r.onload = function () {
      try {
        var j = JSON.parse(r.result);
        if (j && j.data && Array.isArray(j.data.works)) {
          state.data = j.data;
          state.blobs = j.blobs || {};
        } else if (j && Array.isArray(j.works)) {
          state.data = j;
        } else {
          throw new Error('非有效的 studio.json 或 .zaowu.json 备份文件');
        }
        persistWorkingDraft().then(function () {
          renderActivePane();
          toast('已导入本地备份（点「保存并生效」生成快照）');
        });
      } catch (err) { toast('导入失败：' + err.message); }
    };
    r.readAsText(f);
    e.target.value = '';
  });

  document.getElementById('btnResetDraft').addEventListener('click', function () {
    if (!confirm('确定放弃当前本地修改，恢复成出厂默认版吗？（历史版本快照仍会保留）')) return;
    if (IS_LOCAL_SERVER) {
      apiFetch('/reset', { method: 'POST' })
        .then(function () { initLoad(); toast('已恢复为默认版本'); })
        .catch(function (err) { toast('恢复失败：' + err.message); });
    } else if (window.ZWLocalDB) {
      window.ZWLocalDB.clearWorkspace().then(function () {
        initLoad();
        toast('已恢复为出厂默认版');
      });
    }
  });

  boot();
})();
