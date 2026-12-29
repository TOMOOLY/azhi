#!/usr/bin/env python3
"""
造物设® ZAOWU STUDIO — Pure Local Prototype Backend Server (Zero Dependencies)
Runs a local HTTP + JSON API server on top of preview/:
  - Cookie-signed local team accounts (preview/.local/users.json)
  - Direct disk persistence to preview/data/studio.json + preview/assets/img/uploads/
  - Automatic static HTML rebuild via build.build_all() on every save/restore/reset
  - Version snapshots history (preview/.local/snapshots.json)
Usage:
  python3 preview/local_server.py --port 8788
"""
import argparse
import base64
import datetime
import hashlib
import hmac
import http.cookies
import http.server
import json
import mimetypes
import os
import posixpath
import re
import secrets
import shutil
import socketserver
import sys
import threading
import time
import urllib.parse

PREVIEW_DIR = os.path.dirname(os.path.abspath(__file__))
REPO_ROOT = os.path.dirname(PREVIEW_DIR)
DATA_FILE = os.path.join(PREVIEW_DIR, 'data', 'studio.json')
SEED_FILE = os.path.join(PREVIEW_DIR, 'data', 'studio.seed.json')
LOCAL_DIR = os.path.join(PREVIEW_DIR, '.local')
USERS_FILE = os.path.join(LOCAL_DIR, 'users.json')
SNAPSHOTS_FILE = os.path.join(LOCAL_DIR, 'snapshots.json')
SECRET_FILE = os.path.join(LOCAL_DIR, 'secret.key')
COOKIE_NAME = 'zw_local_sid'
MAX_SNAPSHOTS = 12
LOCK = threading.RLock()

sys.path.insert(0, PREVIEW_DIR)
import build as site_builder  # noqa: E402


def utc_iso():
    return datetime.datetime.now(datetime.timezone.utc).isoformat()


def hash_pw(username, password):
    salt = f'zw2026:{username.lower()}:{password}'.encode('utf-8')
    return hashlib.sha256(salt).hexdigest()


def ensure_local_files():
    with LOCK:
        os.makedirs(LOCAL_DIR, exist_ok=True)
        if not os.path.exists(SEED_FILE) and os.path.exists(DATA_FILE):
            shutil.copy2(DATA_FILE, SEED_FILE)
        if not os.path.exists(SECRET_FILE):
            with open(SECRET_FILE, 'w', encoding='utf-8') as f:
                f.write(secrets.token_hex(32))
        if not os.path.exists(USERS_FILE):
            default_users = [
                {
                    'username': 'admin',
                    'displayName': '石强强 · 主理人',
                    'role': 'owner',
                    'roleLabel': '主理人（全权限）',
                    'passwordHash': hash_pw('admin', 'zaowu2026'),
                    'createdAt': utc_iso(),
                },
                {
                    'username': 'designer',
                    'displayName': '造物设设计师',
                    'role': 'editor',
                    'roleLabel': '设计师（内容编辑）',
                    'passwordHash': hash_pw('designer', 'design2026'),
                    'createdAt': utc_iso(),
                },
            ]
            with open(USERS_FILE, 'w', encoding='utf-8') as f:
                json.dump(default_users, f, ensure_ascii=False, indent=2)
        if not os.path.exists(SNAPSHOTS_FILE):
            with open(SNAPSHOTS_FILE, 'w', encoding='utf-8') as f:
                json.dump([], f)


def get_secret():
    with open(SECRET_FILE, encoding='utf-8') as f:
        return f.read().strip().encode('utf-8')


def load_users():
    ensure_local_files()
    with open(USERS_FILE, encoding='utf-8') as f:
        return json.load(f)


def save_users(users):
    with open(USERS_FILE, 'w', encoding='utf-8') as f:
        json.dump(users, f, ensure_ascii=False, indent=2)


def load_snapshots():
    ensure_local_files()
    with open(SNAPSHOTS_FILE, encoding='utf-8') as f:
        return json.load(f)


def save_snapshots(snaps):
    with open(SNAPSHOTS_FILE, 'w', encoding='utf-8') as f:
        json.dump(snaps[:MAX_SNAPSHOTS], f, ensure_ascii=False, indent=2)


def make_token(user):
    payload = json.dumps({
        'u': user['username'],
        'exp': int(time.time()) + 86400 * 7
    }, separators=(',', ':')).encode('utf-8')
    b64 = base64.urlsafe_b64encode(payload).decode('ascii').rstrip('=')
    sig = hmac.new(get_secret(), b64.encode('ascii'), hashlib.sha256).hexdigest()
    return f'{b64}.{sig}'


def verify_token(token):
    if not token or '.' not in token:
        return None
    b64, sig = token.split('.', 1)
    expected = hmac.new(get_secret(), b64.encode('ascii'), hashlib.sha256).hexdigest()
    if not hmac.compare_digest(sig, expected):
        return None
    pad = '=' * (-len(b64) % 4)
    try:
        obj = json.loads(base64.urlsafe_b64decode(b64 + pad).decode('utf-8'))
    except Exception:
        return None
    if int(obj.get('exp', 0)) < int(time.time()):
        return None
    uname = str(obj.get('u', '')).lower()
    for u in load_users():
        if u['username'].lower() == uname:
            return {
                'username': u['username'],
                'displayName': u['displayName'],
                'role': u['role'],
                'roleLabel': u['roleLabel'],
            }
    return None


def safe_preview_join(rel_path):
    clean = posixpath.normpath('/' + rel_path.lstrip('/')).lstrip('/')
    full = os.path.abspath(os.path.join(PREVIEW_DIR, clean))
    if not (full == PREVIEW_DIR or full.startswith(PREVIEW_DIR + os.sep)):
        return None
    return full


class LocalPrototypeHandler(http.server.BaseHTTPRequestHandler):
    server_version = 'ZAOWU-LocalPrototype/1.0'

    def log_message(self, fmt, *args):
        sys.stderr.write(f'[{self.log_date_time_string()}] {fmt % args}\n')

    def normalize_path(self):
        parsed = urllib.parse.urlparse(self.path)
        p = parsed.path
        if p == '/preview':
            return '/preview/', parsed.query
        if p.startswith('/preview/'):
            return p[len('/preview'):], parsed.query
        return p, parsed.query

    def read_json(self, limit=32 * 1024 * 1024):
        length = int(self.headers.get('Content-Length') or '0')
        if length <= 0 or length > limit:
            raise ValueError('Invalid payload size')
        raw = self.rfile.read(length)
        return json.loads(raw.decode('utf-8'))

    def send_json(self, status, payload, extra_headers=None):
        body = json.dumps(payload, ensure_ascii=False).encode('utf-8')
        self.send_response(status)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(body)))
        self.send_header('Cache-Control', 'no-store')
        if extra_headers:
            for k, v in extra_headers:
                self.send_header(k, v)
        self.end_headers()
        self.wfile.write(body)

    def current_user(self):
        raw_cookie = self.headers.get('Cookie', '')
        c = http.cookies.SimpleCookie()
        try:
            c.load(raw_cookie)
        except Exception:
            return None
        if COOKIE_NAME not in c:
            return None
        return verify_token(c[COOKIE_NAME].value)

    def require_auth(self, owner_only=False):
        user = self.current_user()
        if not user:
            self.send_json(401, {'error': '请先登录本地后台账号'})
            return None
        if owner_only and user.get('role') != 'owner':
            self.send_json(403, {'error': '仅主理人账号可执行此操作'})
            return None
        return user

    def do_GET(self):
        p, _ = self.normalize_path()
        if p == '/api/health':
            return self.send_json(200, {'ok': True, 'mode': 'local-server', 'previewDir': PREVIEW_DIR})
        if p == '/api/me':
            user = self.current_user()
            if not user:
                return self.send_json(401, {'authenticated': False})
            return self.send_json(200, {'authenticated': True, 'user': user})
        if p == '/api/studio':
            with LOCK:
                with open(DATA_FILE, encoding='utf-8') as f:
                    data = json.load(f)
            return self.send_json(200, {'data': data})
        if p == '/api/snapshots':
            if not self.require_auth():
                return
            snaps = [
                {
                    'id': s['id'],
                    'createdAt': s['createdAt'],
                    'author': s['author'],
                    'note': s['note'],
                    'worksCount': s.get('worksCount', 0),
                }
                for s in load_snapshots()
            ]
            return self.send_json(200, {'snapshots': snaps})
        if p == '/api/users':
            if not self.require_auth(owner_only=True):
                return
            users = [
                {
                    'username': u['username'],
                    'displayName': u['displayName'],
                    'role': u['role'],
                    'roleLabel': u['roleLabel'],
                    'createdAt': u.get('createdAt', ''),
                }
                for u in load_users()
            ]
            return self.send_json(200, {'users': users})

        # Redirect /job.html cleanly to repo root job.html if requested
        if p == '/job.html':
            job_path = os.path.join(REPO_ROOT, 'job.html')
            if os.path.isfile(job_path):
                return self.serve_file(job_path)

        rel_p = p.lstrip('/')
        if rel_p == '' or p.endswith('/'):
            rel_p = posixpath.join(rel_p, 'index.html')
        target = safe_preview_join(rel_p)
        if not target:
            self.send_error(403)
            return
        if os.path.isdir(target):
            if not p.endswith('/'):
                self.send_response(301)
                self.send_header('Location', p + '/')
                self.end_headers()
                return
            target = os.path.join(target, 'index.html')
        if not os.path.isfile(target) or os.path.basename(target).startswith('.'):
            self.send_error(404)
            return
        self.serve_file(target)

    def serve_file(self, target):
        ctype, _ = mimetypes.guess_type(target)
        ctype = ctype or 'application/octet-stream'
        with open(target, 'rb') as f:
            body = f.read()
        # Inject local-server marker cleanly into admin HTML (zero 404 probes on static hosts!)
        if target.endswith(os.path.join('admin', 'index.html')):
            text = body.decode('utf-8')
            marker = '<meta name="zw-local-server" content="1" />'
            if marker not in text:
                text = text.replace('</head>', f'  {marker}\n</head>', 1)
                body = text.encode('utf-8')
        self.send_response(200)
        self.send_header('Content-Type', ctype + ('; charset=utf-8' if ctype.startswith('text/') else ''))
        self.send_header('Content-Length', str(len(body)))
        if target.endswith(('.json', '.html')):
            self.send_header('Cache-Control', 'no-store')
        self.end_headers()
        self.wfile.write(body)

    def do_POST(self):
        p, _ = self.normalize_path()
        if p == '/api/login':
            try:
                body = self.read_json()
            except Exception as exc:
                return self.send_json(400, {'error': str(exc)})
            uname = str(body.get('username', '')).strip().lower()
            pw = str(body.get('password', ''))
            users = load_users()
            matched = next((u for u in users if u['username'].lower() == uname), None)
            if not matched or matched['passwordHash'] != hash_pw(matched['username'], pw):
                return self.send_json(401, {'error': '账号或密码错误'})
            tok = make_token(matched)
            cookie = f'{COOKIE_NAME}={tok}; HttpOnly; SameSite=Lax; Path=/; Max-Age=604800'
            user_pub = {
                'username': matched['username'],
                'displayName': matched['displayName'],
                'role': matched['role'],
                'roleLabel': matched['roleLabel'],
            }
            return self.send_json(200, {'user': user_pub}, [('Set-Cookie', cookie)])

        if p == '/api/logout':
            cookie = f'{COOKIE_NAME}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0'
            return self.send_json(200, {'ok': True}, [('Set-Cookie', cookie)])

        if p == '/api/upload':
            user = self.require_auth()
            if not user:
                return
            try:
                body = self.read_json(limit=64 * 1024 * 1024)
                rel_p = str(body.get('path', '')).strip().lstrip('/')
                data_url = str(body.get('dataUrl', ''))
                if not re.match(r'^assets/(?:img|media)/uploads/[a-z0-9_.-]+\.(png|jpg|jpeg|webp|mp4|webm|mov|m4v)$', rel_p, re.I):
                    return self.send_json(400, {'error': '非法上传路径'})
                if ',' not in data_url:
                    return self.send_json(400, {'error': '无效图片数据'})
                b64_part = data_url.split(',', 1)[1]
                raw_bytes = base64.b64decode(b64_part)
                out_path = safe_preview_join(rel_p)
                if not out_path:
                    return self.send_json(400, {'error': '路径越界'})
                os.makedirs(os.path.dirname(out_path), exist_ok=True)
                with open(out_path, 'wb') as f:
                    f.write(raw_bytes)
                return self.send_json(200, {'path': rel_p, 'bytes': len(raw_bytes)})
            except Exception as exc:
                return self.send_json(400, {'error': str(exc)})

        if p == '/api/restore':
            user = self.require_auth()
            if not user:
                return
            try:
                body = self.read_json()
                snap_id = str(body.get('id', ''))
                with LOCK:
                    snaps = load_snapshots()
                    target = next((s for s in snaps if s['id'] == snap_id), None)
                    if not target:
                        return self.send_json(404, {'error': '未找到该快照'})
                    with open(DATA_FILE, 'w', encoding='utf-8') as f:
                        json.dump(target['data'], f, ensure_ascii=False, indent=2)
                    site_builder.build_all()
                return self.send_json(200, {'ok': True, 'data': target['data']})
            except Exception as exc:
                return self.send_json(500, {'error': str(exc)})

        if p == '/api/reset':
            user = self.require_auth(owner_only=True)
            if not user:
                return
            with LOCK:
                if os.path.exists(SEED_FILE):
                    shutil.copy2(SEED_FILE, DATA_FILE)
                    site_builder.build_all()
                with open(DATA_FILE, encoding='utf-8') as f:
                    data = json.load(f)
            return self.send_json(200, {'ok': True, 'data': data})

        if p == '/api/users':
            user = self.require_auth(owner_only=True)
            if not user:
                return
            try:
                body = self.read_json()
                uname = str(body.get('username', '')).strip()
                if not re.match(r'^[a-zA-Z0-9_-]{2,24}$', uname):
                    return self.send_json(400, {'error': '用户名需为 2–24 位字母、数字、下划线或连字符'})
                display = str(body.get('displayName', '')).strip() or uname
                role = 'owner' if body.get('role') == 'owner' else 'editor'
                role_lbl = '主理人（全权限）' if role == 'owner' else '设计师（内容编辑）'
                pw = str(body.get('password', ''))
                with LOCK:
                    users = load_users()
                    existing = next((u for u in users if u['username'].lower() == uname.lower()), None)
                    if existing:
                        existing['displayName'] = display
                        existing['role'] = role
                        existing['roleLabel'] = role_lbl
                        if pw:
                            existing['passwordHash'] = hash_pw(existing['username'], pw)
                    else:
                        if len(pw) < 4:
                            return self.send_json(400, {'error': '新账号密码至少 4 位'})
                        users.append({
                            'username': uname,
                            'displayName': display,
                            'role': role,
                            'roleLabel': role_lbl,
                            'passwordHash': hash_pw(uname, pw),
                            'createdAt': utc_iso(),
                        })
                    save_users(users)
                return self.send_json(200, {'users': [
                    {k: u[k] for k in ('username', 'displayName', 'role', 'roleLabel', 'createdAt')}
                    for u in users
                ]})
            except Exception as exc:
                return self.send_json(400, {'error': str(exc)})

        self.send_error(404)

    def do_PUT(self):
        p, _ = self.normalize_path()
        if p == '/api/studio':
            user = self.require_auth()
            if not user:
                return
            try:
                body = self.read_json()
                data = body.get('data')
                note = str(body.get('note', '本地服务保存更新'))
                if not isinstance(data, dict) or not isinstance(data.get('works'), list) or not data['works']:
                    return self.send_json(400, {'error': 'studio 数据结构无效'})
                with LOCK:
                    now = datetime.datetime.now()
                    data['version'] = now.strftime('%Y%m%d-%H%M%S')
                    with open(DATA_FILE, 'w', encoding='utf-8') as f:
                        json.dump(data, f, ensure_ascii=False, indent=2)
                    site_builder.build_all()
                    snaps = load_snapshots()
                    snaps.insert(0, {
                        'id': f'srv-{int(time.time() * 1000)}',
                        'createdAt': utc_iso(),
                        'author': user['username'],
                        'note': note,
                        'worksCount': len(data['works']),
                        'data': data,
                    })
                    save_snapshots(snaps)
                return self.send_json(200, {'ok': True, 'version': data['version'], 'pagesCount': len(data['works']) + 6})
            except Exception as exc:
                return self.send_json(500, {'error': str(exc)})
        self.send_error(404)

    def do_DELETE(self):
        p, _ = self.normalize_path()
        if p.startswith('/api/users/'):
            user = self.require_auth(owner_only=True)
            if not user:
                return
            target = p[len('/api/users/'):].strip().lower()
            with LOCK:
                users = load_users()
                nxt = [u for u in users if u['username'].lower() != target]
                if not nxt or not any(u['role'] == 'owner' for u in nxt):
                    return self.send_json(400, {'error': '至少保留 1 位主理人账号'})
                save_users(nxt)
            return self.send_json(200, {'users': [
                {k: u[k] for k in ('username', 'displayName', 'role', 'roleLabel', 'createdAt')}
                for u in nxt
            ]})
        self.send_error(404)


class ThreadingLocalServer(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True
    allow_reuse_address = True


def main():
    parser = argparse.ArgumentParser(description='ZAOWU STUDIO Pure Local Prototype Server')
    parser.add_argument('--host', default='127.0.0.1')
    parser.add_argument('--port', type=int, default=8788)
    args = parser.parse_args()
    ensure_local_files()
    server = ThreadingLocalServer((args.host, args.port), LocalPrototypeHandler)
    print(f'ZAOWU Local Prototype running at http://{args.host}:{args.port}/admin/')
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print('\nShutting down.')


if __name__ == '__main__':
    main()
