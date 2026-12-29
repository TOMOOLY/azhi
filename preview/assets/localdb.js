/* ==========================================================================
   造物设® ZAOWU LOCAL PROTOTYPE ENGINE
   Browser-native persistence & auth store using IndexedDB (no 5MB limit)
   with localStorage sync flags, user roles, and version snapshots.
   ========================================================================== */
(function (global) {
  'use strict';

  var DB_NAME = 'zaowu_local_cms';
  var DB_VER = 1;
  var ACTIVE_KEY = 'zw_local_active';
  var SESSION_KEY = 'zw_local_session';
  var LEGACY_DRAFT_KEY = 'zw_admin_draft';
  var MAX_SNAPSHOTS = 12;

  function hashSecret(username, password) {
    var input = 'zw2026:' + String(username || '').toLowerCase() + ':' + String(password || '');
    var h1 = 0xdeadbeef;
    var h2 = 0x41c6ce57;
    for (var i = 0; i < input.length; i++) {
      var ch = input.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (h2 >>> 0).toString(16).padStart(8, '0') + (h1 >>> 0).toString(16).padStart(8, '0');
  }

  function defaultUsers() {
    return [
      {
        username: 'admin',
        displayName: '石强强 · 主理人',
        role: 'owner',
        roleLabel: '主理人（全权限）',
        passwordHash: hashSecret('admin', 'zaowu2026'),
        createdAt: '2026-01-01T00:00:00.000Z'
      },
      {
        username: 'designer',
        displayName: '造物设设计师',
        role: 'editor',
        roleLabel: '设计师（内容编辑）',
        passwordHash: hashSecret('designer', 'design2026'),
        createdAt: '2026-01-01T00:00:00.000Z'
      }
    ];
  }

  function lsGet(k) {
    try { return localStorage.getItem(k); } catch (e) { return null; }
  }
  function lsSet(k, v) {
    try { localStorage.setItem(k, v); } catch (e) {}
  }
  function lsDel(k) {
    try { localStorage.removeItem(k); } catch (e) {}
  }

  var dbPromise = null;
  function openDB() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise(function (resolve, reject) {
      if (!global.indexedDB) {
        return reject(new Error('INDEXEDDB_UNAVAILABLE'));
      }
      try {
        var req = global.indexedDB.open(DB_NAME, DB_VER);
        req.onupgradeneeded = function (e) {
          var db = e.target.result;
          if (!db.objectStoreNames.contains('kv')) db.createObjectStore('kv');
          if (!db.objectStoreNames.contains('media')) db.createObjectStore('media');
        };
        req.onsuccess = function () { resolve(req.result); };
        req.onerror = function () { reject(req.error || new Error('IDB_OPEN_FAILED')); };
      } catch (err) {
        reject(err);
      }
    });
    return dbPromise;
  }

  function idbGet(storeName, key) {
    return openDB().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(storeName, 'readonly');
        var req = tx.objectStore(storeName).get(key);
        req.onsuccess = function () { resolve(req.result); };
        req.onerror = function () { reject(req.error); };
      });
    });
  }

  function idbSet(storeName, key, val) {
    return openDB().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(storeName, 'readwrite');
        var req = tx.objectStore(storeName).put(val, key);
        tx.oncomplete = function () { resolve(true); };
        tx.onerror = function () { reject(tx.error || req.error); };
      });
    });
  }

  function idbGetAllMap(storeName) {
    return openDB().then(function (db) {
      return new Promise(function (resolve, reject) {
        var out = {};
        var tx = db.transaction(storeName, 'readonly');
        var store = tx.objectStore(storeName);
        if (store.getAllKeys && store.getAll) {
          var kReq = store.getAllKeys();
          var vReq = store.getAll();
          tx.oncomplete = function () {
            var keys = kReq.result || [];
            var vals = vReq.result || [];
            for (var i = 0; i < keys.length; i++) out[keys[i]] = vals[i];
            resolve(out);
          };
          tx.onerror = function () { reject(tx.error); };
        } else {
          var cur = store.openCursor();
          cur.onsuccess = function (e) {
            var c = e.target.result;
            if (c) { out[c.key] = c.value; c.continue(); }
            else resolve(out);
          };
          cur.onerror = function () { reject(cur.error); };
        }
      });
    });
  }

  function syncMediaStore(blobs) {
    return openDB().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction('media', 'readwrite');
        var store = tx.objectStore('media');
        store.clear();
        Object.keys(blobs || {}).forEach(function (k) {
          if (blobs[k]) store.put(blobs[k], k);
        });
        tx.oncomplete = function () { resolve(true); };
        tx.onerror = function () { reject(tx.error); };
      });
    });
  }

  function readLegacyDraft() {
    var raw = lsGet(LEGACY_DRAFT_KEY);
    if (!raw) return null;
    try {
      var parsed = JSON.parse(raw);
      if (parsed && parsed.data && Array.isArray(parsed.data.works)) {
        return { data: parsed.data, blobs: parsed.blobs || {} };
      }
    } catch (e) {}
    return null;
  }

  function hasActiveFlag() {
    return lsGet(ACTIVE_KEY) === '1' || !!lsGet(LEGACY_DRAFT_KEY);
  }

  function loadWorkspace() {
    return Promise.all([
      idbGet('kv', 'workspace').catch(function () { return null; }),
      idbGetAllMap('media').catch(function () { return {}; })
    ]).then(function (res) {
      var ws = res[0];
      var media = res[1] || {};
      if (ws && ws.data && Array.isArray(ws.data.works)) {
        lsSet(ACTIVE_KEY, '1');
        return {
          active: true,
          data: ws.data,
          blobs: media,
          updatedAt: ws.updatedAt || '',
          updatedBy: ws.updatedBy || 'admin',
          committed: !!ws.committed
        };
      }
      var legacy = readLegacyDraft();
      if (legacy) {
        return saveWorkspace(legacy.data, legacy.blobs, {
          author: '迁移草稿',
          committed: false,
          snapshotNote: ''
        }).then(function () {
          lsDel(LEGACY_DRAFT_KEY);
          return {
            active: true,
            data: legacy.data,
            blobs: legacy.blobs,
            updatedAt: new Date().toISOString(),
            updatedBy: 'admin',
            committed: false
          };
        });
      }
      return { active: false, data: null, blobs: {} };
    }).catch(function () {
      var legacy = readLegacyDraft();
      if (legacy) return { active: true, data: legacy.data, blobs: legacy.blobs, committed: false };
      return { active: false, data: null, blobs: {} };
    });
  }

  function listSnapshots() {
    return idbGet('kv', 'snapshots')
      .then(function (arr) { return Array.isArray(arr) ? arr : []; })
      .catch(function () { return []; });
  }

  function saveWorkspace(data, blobs, opts) {
    opts = opts || {};
    var cleanData = JSON.parse(JSON.stringify(data));
    var dump = JSON.stringify(cleanData);
    var cleanBlobs = {};
    Object.keys(blobs || {}).forEach(function (k) {
      if (blobs[k] && dump.indexOf(k) !== -1) cleanBlobs[k] = blobs[k];
    });

    var nowIso = new Date().toISOString();
    var wsPayload = {
      data: cleanData,
      updatedAt: nowIso,
      updatedBy: opts.author || 'admin',
      committed: !!opts.committed
    };

    lsSet(ACTIVE_KEY, '1');
    // Keep small legacy mirror only when compact (<1.5MB) so sync ?draft=1 works too
    try {
      var approxLen = dump.length;
      if (approxLen < 450000 && Object.keys(cleanBlobs).length === 0) {
        lsSet(LEGACY_DRAFT_KEY, JSON.stringify({ data: cleanData, blobs: {} }));
      } else {
        lsDel(LEGACY_DRAFT_KEY);
      }
    } catch (e) {}

    return Promise.all([
      idbSet('kv', 'workspace', wsPayload),
      syncMediaStore(cleanBlobs)
    ]).then(function () {
      if (!opts.snapshotNote) return wsPayload;
      return listSnapshots().then(function (snaps) {
        var entry = {
          id: 'snap-' + Date.now() + '-' + Math.random().toString(36).slice(2, 5),
          createdAt: nowIso,
          author: opts.author || 'admin',
          note: opts.snapshotNote,
          worksCount: (cleanData.works || []).length,
          mediaCount: Object.keys(cleanBlobs).length,
          data: cleanData,
          blobs: cleanBlobs
        };
        var next = [entry].concat(snaps).slice(0, MAX_SNAPSHOTS);
        return idbSet('kv', 'snapshots', next).then(function () { return wsPayload; });
      });
    }).catch(function () {
      // Fallback to localStorage if IndexedDB blocked
      lsSet(LEGACY_DRAFT_KEY, JSON.stringify({ data: cleanData, blobs: cleanBlobs }));
      return wsPayload;
    });
  }

  function restoreSnapshot(snapId) {
    return listSnapshots().then(function (snaps) {
      var found = snaps.find(function (s) { return s.id === snapId; });
      if (!found) throw new Error('未找到对应版本快照');
      return saveWorkspace(found.data, found.blobs || {}, {
        author: found.author,
        committed: true,
        snapshotNote: ''
      }).then(function () { return found; });
    });
  }

  function clearWorkspace() {
    lsDel(ACTIVE_KEY);
    lsDel(LEGACY_DRAFT_KEY);
    return openDB().then(function (db) {
      return new Promise(function (resolve) {
        var tx = db.transaction(['kv', 'media'], 'readwrite');
        tx.objectStore('kv').delete('workspace');
        tx.objectStore('media').clear();
        tx.oncomplete = function () { resolve(true); };
        tx.onerror = function () { resolve(false); };
      });
    }).catch(function () { return false; });
  }

  /* ------------------------------------------------------------------------
     Local Team Users & Session Auth
     ------------------------------------------------------------------------ */
  function ensureUsers() {
    return idbGet('kv', 'users').then(function (users) {
      if (Array.isArray(users) && users.length) return users;
      var seeded = defaultUsers();
      return idbSet('kv', 'users', seeded).then(function () { return seeded; });
    }).catch(function () {
      return defaultUsers();
    });
  }

  function listUsers() {
    return ensureUsers().then(function (users) {
      return users.map(function (u) {
        return {
          username: u.username,
          displayName: u.displayName,
          role: u.role,
          roleLabel: u.roleLabel,
          createdAt: u.createdAt
        };
      });
    });
  }

  function authenticate(username, password) {
    var uname = String(username || '').trim().toLowerCase();
    return ensureUsers().then(function (users) {
      var target = users.find(function (u) { return u.username.toLowerCase() === uname; });
      if (!target) throw new Error('账号不存在');
      if (target.passwordHash !== hashSecret(target.username, password)) {
        throw new Error('密码不正确');
      }
      var sess = {
        username: target.username,
        displayName: target.displayName,
        role: target.role,
        roleLabel: target.roleLabel,
        loggedInAt: new Date().toISOString()
      };
      setSession(sess);
      return sess;
    });
  }

  function upsertUser(payload) {
    var uname = String(payload.username || '').trim();
    if (!/^[a-zA-Z0-9_-]{2,24}$/.test(uname)) {
      return Promise.reject(new Error('用户名需为 2–24 位字母、数字、下划线或连字符'));
    }
    return ensureUsers().then(function (users) {
      var idx = users.findIndex(function (u) { return u.username.toLowerCase() === uname.toLowerCase(); });
      var role = payload.role === 'owner' ? 'owner' : 'editor';
      var roleLabel = role === 'owner' ? '主理人（全权限）' : '设计师（内容编辑）';
      if (idx !== -1) {
        users[idx].displayName = (payload.displayName || '').trim() || users[idx].displayName;
        users[idx].role = role;
        users[idx].roleLabel = roleLabel;
        if (payload.password) users[idx].passwordHash = hashSecret(users[idx].username, payload.password);
      } else {
        if (!payload.password || String(payload.password).length < 4) {
          throw new Error('新用户请设置至少 4 位密码');
        }
        users.push({
          username: uname,
          displayName: (payload.displayName || '').trim() || uname,
          role: role,
          roleLabel: roleLabel,
          passwordHash: hashSecret(uname, payload.password),
          createdAt: new Date().toISOString()
        });
      }
      return idbSet('kv', 'users', users).then(function () { return listUsers(); });
    });
  }

  function deleteUser(username) {
    var uname = String(username || '').toLowerCase();
    return ensureUsers().then(function (users) {
      if (users.length <= 1) throw new Error('至少需保留 1 个管理员账号');
      var next = users.filter(function (u) { return u.username.toLowerCase() !== uname; });
      if (!next.some(function (u) { return u.role === 'owner'; })) {
        throw new Error('至少需保留 1 位主理人权限账号');
      }
      return idbSet('kv', 'users', next).then(function () { return listUsers(); });
    });
  }

  function getSession() {
    try {
      var ss = sessionStorage.getItem(SESSION_KEY);
      if (ss) return JSON.parse(ss);
      var ls = lsGet(SESSION_KEY);
      if (ls) return JSON.parse(ls);
    } catch (e) {}
    return null;
  }

  function setSession(user, remember) {
    try {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(user));
      if (remember !== false) lsSet(SESSION_KEY, JSON.stringify(user));
      else lsDel(SESSION_KEY);
    } catch (e) {}
  }

  function logout() {
    try { sessionStorage.removeItem(SESSION_KEY); } catch (e) {}
    lsDel(SESSION_KEY);
  }

  function getStats() {
    return Promise.all([
      idbGet('kv', 'workspace').catch(function () { return null; }),
      idbGetAllMap('media').catch(function () { return {}; }),
      listSnapshots()
    ]).then(function (res) {
      var ws = res[0];
      var media = res[1] || {};
      var snaps = res[2] || [];
      var mediaBytes = 0;
      Object.keys(media).forEach(function (k) {
        mediaBytes += String(media[k] || '').length;
      });
      var dataBytes = ws ? JSON.stringify(ws).length : 0;
      return {
        active: !!(ws && ws.data),
        committed: !!(ws && ws.committed),
        updatedAt: ws ? ws.updatedAt : '',
        updatedBy: ws ? ws.updatedBy : '',
        mediaCount: Object.keys(media).length,
        snapshotsCount: snaps.length,
        estimatedMB: ((mediaBytes + dataBytes) / (1024 * 1024)).toFixed(2)
      };
    });
  }

  global.ZWLocalDB = {
    hasActiveFlag: hasActiveFlag,
    loadWorkspace: loadWorkspace,
    saveWorkspace: saveWorkspace,
    clearWorkspace: clearWorkspace,
    listSnapshots: listSnapshots,
    restoreSnapshot: restoreSnapshot,
    listUsers: listUsers,
    authenticate: authenticate,
    upsertUser: upsertUser,
    deleteUser: deleteUser,
    getSession: getSession,
    setSession: setSession,
    logout: logout,
    getStats: getStats
  };
})(window);
