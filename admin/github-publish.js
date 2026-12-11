/**
 * GitHub Pages 上の管理画面から、案件を main にコミットして公開URLを発行する。
 * 接続情報（GitHub App の秘密鍵）はこのブラウザの localStorage だけに保存する。
 */
(function (global) {
  'use strict';

  var OWNER = 'digital-signage-led';
  var REPO = '1920x176';
  var BRANCH = 'main';
  var STORE_KEY = 'signageAdminGithubApp';
  var STATE_KEY = 'signageAdminGithubState';
  var ADMIN_URL = 'https://digital-signage-led.github.io/1920x176/admin/';
  var TEMPLATE_FILES = [
    'index.html',
    'assets/signage-main.js',
    'assets/signage-extra.html',
    'assets/signage-bg.js',
    'assets/signage.css'
  ];

  function loadStore() {
    try { return JSON.parse(localStorage.getItem(STORE_KEY) || 'null'); } catch (e) { return null; }
  }

  function saveStore(data) {
    localStorage.setItem(STORE_KEY, JSON.stringify(data));
  }

  function isConnected() {
    var s = loadStore();
    return !!(s && s.id && s.pem && s.installationId);
  }

  function api(path, opts, token) {
    opts = opts || {};
    var headers = {
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28'
    };
    if (opts.body != null) headers['Content-Type'] = 'application/json';
    if (token) headers.Authorization = 'Bearer ' + token;
    return fetch('https://api.github.com' + path, {
      method: opts.method || 'GET',
      headers: headers,
      body: opts.body != null ? JSON.stringify(opts.body) : undefined
    }).then(function (res) {
      return res.text().then(function (text) {
        var data = text ? JSON.parse(text) : {};
        if (!res.ok) {
          var msg = (data && data.message) || ('GitHub ' + res.status);
          if (data && data.errors && data.errors[0] && data.errors[0].message) msg += ' / ' + data.errors[0].message;
          throw new Error(msg);
        }
        return data;
      });
    });
  }

  function pemBody(pem) {
    return String(pem).replace(/-----BEGIN [^-]+-----/g, '').replace(/-----END [^-]+-----/g, '').replace(/\s+/g, '');
  }

  function b64ToBytes(b64) {
    var bin = atob(b64);
    var out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  function bytesToB64Url(bytes) {
    var bin = '';
    var arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
    for (var i = 0; i < arr.length; i++) bin += String.fromCharCode(arr[i]);
    return btoa(bin).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
  }

  function derLen(len) {
    if (len < 128) return Uint8Array.of(len);
    if (len < 256) return Uint8Array.of(0x81, len);
    return Uint8Array.of(0x82, (len >> 8) & 255, len & 255);
  }

  function derTag(tag, content) {
    var len = derLen(content.length);
    var out = new Uint8Array(1 + len.length + content.length);
    out[0] = tag;
    out.set(len, 1);
    out.set(content, 1 + len.length);
    return out;
  }

  function concatBytes(parts) {
    var n = 0;
    parts.forEach(function (p) { n += p.length; });
    var out = new Uint8Array(n);
    var o = 0;
    parts.forEach(function (p) { out.set(p, o); o += p.length; });
    return out;
  }

  function pkcs1ToPkcs8(pkcs1) {
    var alg = Uint8Array.from([0x30, 0x0d, 0x06, 0x09, 0x2a, 0x86, 0x48, 0x86, 0xf7, 0x0d, 0x01, 0x01, 0x01, 0x05, 0x00]);
    var version = Uint8Array.from([0x02, 0x01, 0x00]);
    return derTag(0x30, concatBytes([version, alg, derTag(0x04, pkcs1)]));
  }

  function importPrivateKey(pem) {
    var der = b64ToBytes(pemBody(pem));
    var pkcs8 = /BEGIN PRIVATE KEY/.test(pem) ? der : pkcs1ToPkcs8(der);
    return crypto.subtle.importKey(
      'pkcs8',
      pkcs8,
      { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
      false,
      ['sign']
    );
  }

  async function appJwt(appId, pem) {
    var now = Math.floor(Date.now() / 1000);
    var header = bytesToB64Url(new TextEncoder().encode(JSON.stringify({ alg: 'RS256', typ: 'JWT' })));
    var payload = bytesToB64Url(new TextEncoder().encode(JSON.stringify({
      iat: now - 60,
      exp: now + 540,
      iss: String(appId)
    })));
    var key = await importPrivateKey(pem);
    var sig = await crypto.subtle.sign(
      'RSASSA-PKCS1-v1_5',
      key,
      new TextEncoder().encode(header + '.' + payload)
    );
    return header + '.' + payload + '.' + bytesToB64Url(sig);
  }

  async function installationToken() {
    var store = loadStore();
    if (!store || !store.pem || !store.installationId) throw new Error('GitHub に接続してください。');
    var jwt = await appJwt(store.id, store.pem);
    var data = await api('/app/installations/' + store.installationId + '/access_tokens', { method: 'POST' }, jwt);
    if (!data.token) throw new Error('インストールトークンを取得できません');
    return data.token;
  }

  function connect() {
    var state = String(Math.random()).slice(2) + String(Date.now());
    sessionStorage.setItem(STATE_KEY, state);
    var suffix = Date.now().toString(36).slice(-6);
    var manifest = {
      name: '1920x176 Admin ' + suffix,
      url: ADMIN_URL,
      redirect_url: ADMIN_URL,
      setup_url: ADMIN_URL,
      public: false,
      default_permissions: { contents: 'write' },
      request_oauth_on_install: false
    };
    var form = document.createElement('form');
    form.method = 'post';
    form.action = 'https://github.com/settings/apps/new?state=' + encodeURIComponent(state);
    var input = document.createElement('input');
    input.type = 'hidden';
    input.name = 'manifest';
    input.value = JSON.stringify(manifest);
    form.appendChild(input);
    document.body.appendChild(form);
    form.submit();
  }

  async function handleRedirect() {
    var q = new URLSearchParams(location.search);
    var code = q.get('code');
    var installationId = q.get('installation_id');
    var state = q.get('state');
    if (!code && !installationId) return '';
    var expected = sessionStorage.getItem(STATE_KEY);
    if (code) {
      if (expected && state && state !== expected) throw new Error('接続の確認に失敗しました。もう一度「GitHub に接続」を押してください。');
      var created = await api('/app-manifests/' + encodeURIComponent(code) + '/conversions', { method: 'POST' });
      var prev = loadStore() || {};
      saveStore({
        id: created.id,
        slug: created.slug,
        pem: created.pem,
        installationId: prev.installationId || ''
      });
      history.replaceState(null, '', location.pathname);
      if (!prev.installationId) {
        location.href = 'https://github.com/apps/' + created.slug + '/installations/new';
        return 'install';
      }
      return 'connected';
    }
    if (installationId) {
      var store = loadStore() || {};
      store.installationId = installationId;
      saveStore(store);
      history.replaceState(null, '', location.pathname);
      return 'connected';
    }
    return '';
  }

  function decodeContent(data) {
    if (data.content) {
      var bytes = b64ToBytes(String(data.content).replace(/\n/g, ''));
      return new TextDecoder('utf-8').decode(bytes);
    }
    throw new Error('ファイルを取得できません: ' + (data.path || ''));
  }

  async function readRepoJson(token, path) {
    var data = await api('/repos/' + OWNER + '/' + REPO + '/contents/' + path + '?ref=' + BRANCH, {}, token);
    return JSON.parse(decodeContent(data));
  }

  async function readRepoText(token, path) {
    var data = await api('/repos/' + OWNER + '/' + REPO + '/contents/' + path + '?ref=' + BRANCH, {}, token);
    return decodeContent(data);
  }

  function fileToBase64(file) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onload = function () {
        var s = String(reader.result || '');
        var i = s.indexOf(',');
        resolve(i >= 0 ? s.slice(i + 1) : s);
      };
      reader.onerror = function () { reject(new Error('ロゴを読めません')); };
      reader.readAsDataURL(file);
    });
  }

  async function putBlob(token, text, encoding) {
    var blob = await api('/repos/' + OWNER + '/' + REPO + '/git/blobs', {
      method: 'POST',
      body: { content: text, encoding: encoding || 'utf-8' }
    }, token);
    return blob.sha;
  }

  async function commitFiles(token, message, files, logo) {
    var ref = await api('/repos/' + OWNER + '/' + REPO + '/git/ref/heads/' + BRANCH, {}, token);
    var commit = await api('/repos/' + OWNER + '/' + REPO + '/git/commits/' + ref.object.sha, {}, token);
    var treeItems = [];
    for (var i = 0; i < files.length; i++) {
      var sha = await putBlob(token, files[i].text, 'utf-8');
      treeItems.push({ path: files[i].path, mode: '100644', type: 'blob', sha: sha });
    }
    if (logo && logo.path && logo.base64) {
      var logoSha = await putBlob(token, logo.base64, 'base64');
      treeItems.push({ path: logo.path, mode: '100644', type: 'blob', sha: logoSha });
    }
    var tree = await api('/repos/' + OWNER + '/' + REPO + '/git/trees', {
      method: 'POST',
      body: { base_tree: commit.tree.sha, tree: treeItems }
    }, token);
    var made = await api('/repos/' + OWNER + '/' + REPO + '/git/commits', {
      method: 'POST',
      body: { message: message, tree: tree.sha, parents: [ref.object.sha] }
    }, token);
    try {
      await api('/repos/' + OWNER + '/' + REPO + '/git/refs/heads/' + BRANCH, {
        method: 'PATCH',
        body: { sha: made.sha }
      }, token);
    } catch (err) {
      if (!/fast|Update is not a fast forward|Reference cannot be updated/i.test(err.message || '')) throw err;
      throw new Error('他の更新と重なりました。もう一度作成してください。');
    }
  }

  async function publish(fields) {
    var token = await installationToken();
    var locations = await readRepoJson(token, 'shared/data/locations.json');
    var ledger = await readRepoJson(token, 'shared/data/projects.json');
    var templateFiles = {};
    for (var i = 0; i < TEMPLATE_FILES.length; i++) {
      var rel = TEMPLATE_FILES[i];
      templateFiles[rel] = await readRepoText(token, 'projects/0028/' + rel);
    }
    var logoExt = '';
    var logoB64 = '';
    if (fields.logoFile) {
      logoExt = (fields.logoFile.name.split('.').pop() || 'png').toLowerCase();
      if (!/^(png|jpe?g|gif|svg|webp)$/.test(logoExt)) throw new Error('ロゴは png/jpg/gif/svg/webp のみ');
      logoB64 = await fileToBase64(fields.logoFile);
    }
    if (!global.SignageScaffold || !global.SignageScaffold.planProject) {
      throw new Error('組み立て処理を読み込めません');
    }
    var plan = global.SignageScaffold.planProject({
      location: fields.location,
      customer: fields.customer,
      name: fields.name || undefined,
      logoExt: logoExt
    }, locations, ledger, templateFiles);
    await commitFiles(
      token,
      'Add project ' + plan.id + ' so the admin can issue its public signage URL.',
      plan.files,
      plan.logoFileName ? { path: 'projects/' + plan.id + '/assets/' + plan.logoFileName, base64: logoB64 } : null
    );
    return plan;
  }

  global.SignageGithub = {
    isConnected: isConnected,
    connect: connect,
    handleRedirect: handleRedirect,
    publish: publish
  };
})(window);
