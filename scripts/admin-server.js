'use strict';

/**
 * 一括管理画面用のローカルサーバー。
 * 起動: node scripts/admin-server.js
 * 開く: http://127.0.0.1:8787/admin/
 *
 * GitHub Pages 上の管理画面は一覧・URLコピー用。
 * 新規作成（フォルダ生成＋ロゴ保存）はこのサーバー経由で行う。
 */
var http = require('http');
var fs = require('fs');
var path = require('path');
var childProcess = require('child_process');
var { scaffoldProject, PUBLIC_BASE, ROOT } = require('./scaffold-project');

var PORT = Number(process.env.PORT || 8787);
var HOST = process.env.HOST || '127.0.0.1';

var MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.md': 'text/markdown; charset=utf-8'
};

function send(res, status, body, headers) {
  headers = headers || {};
  if (!headers['Content-Type']) headers['Content-Type'] = 'text/plain; charset=utf-8';
  headers['Cache-Control'] = 'no-store';
  res.writeHead(status, headers);
  res.end(body);
}

function sendJson(res, status, obj) {
  send(res, status, JSON.stringify(obj, null, 2), { 'Content-Type': 'application/json; charset=utf-8' });
}

function safeJoin(root, reqPath) {
  var decoded = decodeURIComponent(reqPath.split('?')[0]);
  if (decoded.indexOf('\0') >= 0) return null;
  var cleaned = decoded.replace(/^\/+/, '');
  var full = path.normalize(path.join(root, cleaned));
  if (full !== root && full.indexOf(root + path.sep) !== 0) return null;
  return full;
}

function serveStatic(req, res, filePath) {
  if (!filePath || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    send(res, 404, 'Not Found');
    return;
  }
  var ext = path.extname(filePath).toLowerCase();
  send(res, 200, fs.readFileSync(filePath), { 'Content-Type': MIME[ext] || 'application/octet-stream' });
}

function readBody(req) {
  return new Promise(function (resolve, reject) {
    var chunks = [];
    req.on('data', function (c) { chunks.push(c); });
    req.on('end', function () { resolve(Buffer.concat(chunks)); });
    req.on('error', reject);
  });
}

function parseMultipart(buffer, boundary) {
  var parts = {};
  var sep = Buffer.from('--' + boundary);
  var start = buffer.indexOf(sep) + sep.length;
  while (start >= sep.length) {
    if (buffer[start] === 45 && buffer[start + 1] === 45) break; // --
    if (buffer[start] === 13 && buffer[start + 1] === 10) start += 2;
    var next = buffer.indexOf(sep, start);
    if (next < 0) break;
    var slice = buffer.slice(start, next - 2); // trim CRLF
    var headerEnd = slice.indexOf('\r\n\r\n');
    if (headerEnd < 0) break;
    var header = slice.slice(0, headerEnd).toString('utf8');
    var body = slice.slice(headerEnd + 4);
    var nameMatch = header.match(/name="([^"]+)"/);
    var fileMatch = header.match(/filename="([^"]*)"/);
    if (nameMatch) {
      var name = nameMatch[1];
      if (fileMatch && fileMatch[1]) {
        parts[name] = { filename: fileMatch[1], buffer: body };
      } else {
        parts[name] = body.toString('utf8');
      }
    }
    start = next + sep.length;
  }
  return parts;
}

function git(args, extraEnv) {
  return childProcess.execFileSync('git', args, {
    cwd: ROOT,
    encoding: 'utf8',
    windowsHide: true,
    env: Object.assign({}, process.env, extraEnv || {})
  });
}

function authorEnv() {
  var env = {};
  try {
    var ident = git(['log', '-1', '--format=%an%x09%ae']).trim().split('\t');
    if (ident[0] && ident[1]) {
      env.GIT_AUTHOR_NAME = ident[0];
      env.GIT_AUTHOR_EMAIL = ident[1];
      env.GIT_COMMITTER_NAME = ident[0];
      env.GIT_COMMITTER_EMAIL = ident[1];
    }
  } catch (e) {}
  return env;
}

/** 新しい案件フォルダと台帳のその1件だけを commit して push する */
function publishProject(id) {
  if (!/^\d{4}$/.test(id) || id === '0001' || id === '0002') {
    throw new Error('この番号は公開できません: ' + id);
  }
  var ledgerRel = 'shared/data/projects.json';
  var ledgerAbs = path.join(ROOT, ledgerRel);
  var backup = fs.readFileSync(ledgerAbs, 'utf8');
  var head = JSON.parse(git(['show', 'HEAD:' + ledgerRel]));
  var work = JSON.parse(backup);
  var entry = (work.projects || []).find(function (p) { return p.id === id; });
  if (!entry) throw new Error('台帳に ' + id + ' がありません');
  if (!(head.projects || []).some(function (p) { return p.id === id; })) {
    head.projects = head.projects || [];
    head.projects.push(entry);
  }
  head.nextId = work.nextId;
  var publishBody = JSON.stringify(head, null, 2) + '\n';
  fs.writeFileSync(ledgerAbs, publishBody, 'utf8');
  var staged = ['projects/' + id, ledgerRel];
  var before = git(['rev-parse', 'HEAD']).trim();
  var committed = false;
  try {
    git(['add', '--'].concat(staged));
    git(['commit', '-m', 'Add project ' + id + ' so the admin can issue its public signage URL.', '--only', '--'].concat(staged), authorEnv());
    committed = git(['rev-parse', 'HEAD']).trim() !== before;
    git(['push', 'origin', 'HEAD']);
  } catch (err) {
    if (!committed) {
      try { git(['restore', '--staged', '--'].concat(staged)); } catch (e) {}
    }
    var detail = err.stderr || err.stdout || err.message || String(err);
    throw new Error(String(detail).trim() || '公開に失敗しました');
  } finally {
    if (fs.readFileSync(ledgerAbs, 'utf8') !== backup) {
      fs.writeFileSync(ledgerAbs, backup, 'utf8');
    }
  }
}

function handleCreate(req, res) {
  readBody(req).then(function (buf) {
    var ctype = String(req.headers['content-type'] || '');
    var boundaryMatch = ctype.match(/boundary=(?:"([^"]+)"|([^;]+))/i);
    if (!boundaryMatch) {
      sendJson(res, 400, { ok: false, error: 'multipart/form-data が必要です' });
      return;
    }
    var boundary = boundaryMatch[1] || boundaryMatch[2];
    var parts = parseMultipart(buf, boundary);
    var location = String(parts.location || '').trim();
    var customer = String(parts.customer || '').trim();
    var name = String(parts.name || '').trim();
    var address = String(parts.address || '').trim();
    if (!location) {
      sendJson(res, 400, { ok: false, error: '地点（location）は必須です' });
      return;
    }
    var logo = parts.logo;
    var opts = {
      location: location,
      customer: customer,
      name: name || undefined,
      address: address || undefined
    };
    if (logo && logo.buffer && logo.buffer.length) {
      var ext = path.extname(logo.filename || '').replace(/^\./, '').toLowerCase() || 'png';
      if (!/^(png|jpe?g|gif|svg|webp)$/.test(ext)) {
        sendJson(res, 400, { ok: false, error: 'ロゴは png/jpg/gif/svg/webp のみ' });
        return;
      }
      opts.logoBuffer = logo.buffer;
      opts.logoExt = ext;
    }
    var result = scaffoldProject(opts);
    try {
      publishProject(result.id);
      result.published = true;
    } catch (err) {
      result.published = false;
      result.publishError = String(err.message || err);
    }
    sendJson(res, 200, { ok: true, project: result });
  }).catch(function (err) {
    sendJson(res, 500, { ok: false, error: String(err.message || err) });
  });
}

var server = http.createServer(function (req, res) {
  var url = req.url || '/';
  var method = req.method || 'GET';

  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (method === 'OPTIONS') {
    send(res, 204, '');
    return;
  }

  if (method === 'GET' && (url === '/api/projects' || url.startsWith('/api/projects?'))) {
    sendJson(res, 200, JSON.parse(fs.readFileSync(path.join(ROOT, 'shared/data/projects.json'), 'utf8')));
    return;
  }
  if (method === 'GET' && (url === '/api/locations' || url.startsWith('/api/locations?'))) {
    sendJson(res, 200, JSON.parse(fs.readFileSync(path.join(ROOT, 'shared/data/locations.json'), 'utf8')));
    return;
  }
  if (method === 'GET' && url === '/api/meta') {
    sendJson(res, 200, {
      ok: true,
      mode: 'local-admin',
      publicBase: PUBLIC_BASE,
      templateId: '0028',
      canCreate: true
    });
    return;
  }
  if (method === 'POST' && url === '/api/create') {
    handleCreate(req, res);
    return;
  }

  if (method !== 'GET' && method !== 'HEAD') {
    send(res, 405, 'Method Not Allowed');
    return;
  }

  var reqPath = url.split('?')[0];
  if (reqPath === '/' || reqPath === '') reqPath = '/index.html';
  if (reqPath === '/admin' || reqPath === '/admin/') reqPath = '/admin/index.html';
  var filePath = safeJoin(ROOT, reqPath);
  serveStatic(req, res, filePath);
});

server.listen(PORT, HOST, function () {
  console.log('Admin server http://' + HOST + ':' + PORT + '/admin/');
  console.log('Create API  POST http://' + HOST + ':' + PORT + '/api/create');
  console.log('Public base ' + PUBLIC_BASE);
});
