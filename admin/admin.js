(function () {
  'use strict';

  var PUBLIC_BASE = 'https://digital-signage-led.github.io/1920x176';
  var LOCAL_API = 'http://127.0.0.1:8787';
  var state = {
    projects: [],
    locations: [],
    canCreateLocal: false,
    logoFile: null
  };

  var $ = function (id) { return document.getElementById(id); };

  function publicUrl(p) {
    return PUBLIC_BASE + '/' + String(p.path || ('projects/' + p.id + '/')).replace(/^\.\//, '');
  }

  function setBadge(ok, text) {
    var el = $('modeBadge');
    el.className = 'badge' + (ok ? '' : ' warn');
    el.innerHTML = ok
      ? '作成モード: <strong>ローカルサーバー接続中</strong>'
      : '作成モード: <strong>一覧のみ</strong> — ' + text;
  }

  function showMsg(type, html) {
    var el = $('formMsg');
    el.className = 'msg show ' + type;
    el.innerHTML = html;
  }

  function clearMsg() {
    var el = $('formMsg');
    el.className = 'msg';
    el.textContent = '';
  }

  async function fetchJson(url) {
    var res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) throw new Error(url + ' → ' + res.status);
    return res.json();
  }

  async function detectLocalApi() {
    try {
      var meta = await fetchJson(LOCAL_API + '/api/meta');
      state.canCreateLocal = !!(meta && meta.canCreate);
      if (meta.publicBase) PUBLIC_BASE = meta.publicBase;
      setBadge(true);
      return true;
    } catch (e) {
      state.canCreateLocal = false;
      setBadge(false, '新規作成は <code>node scripts/admin-server.js</code> を起動');
      return false;
    }
  }

  async function loadData() {
    var local = state.canCreateLocal;
    var projectsUrl = local ? LOCAL_API + '/api/projects' : '../shared/data/projects.json';
    var locationsUrl = local ? LOCAL_API + '/api/locations' : '../shared/data/locations.json';
    var projects = await fetchJson(projectsUrl);
    var locations = await fetchJson(locationsUrl);
    state.projects = projects.projects || [];
    state.locations = locations.locations || [];
    $('nextId').textContent = projects.nextId || '----';
    renderLocations();
    renderProjects($('search').value || '');
  }

  function renderLocations() {
    var list = $('locationList');
    var q = String($('locationSearch').value || '').trim().toLowerCase();
    var selected = $('location').value;
    var rows = state.locations.slice().sort(function (a, b) {
      return String(a.label).localeCompare(String(b.label), 'ja');
    }).filter(function (loc) {
      if (!q) return true;
      var hay = [loc.label, loc.address, loc.jma && loc.jma.amedasPoint, loc.jma && loc.jma.warnCity].join(' ').toLowerCase();
      return hay.indexOf(q) >= 0;
    });
    list.innerHTML = '';
    if (!rows.length) {
      list.innerHTML = '<div class="loc-empty">該当する地点がありません</div>';
      return;
    }
    rows.forEach(function (loc) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'loc-item' + (loc.label === selected ? ' is-selected' : '');
      btn.setAttribute('role', 'option');
      btn.setAttribute('aria-selected', loc.label === selected ? 'true' : 'false');
      btn.dataset.label = loc.label;
      btn.textContent = loc.label + '（AMeDAS ' + loc.jma.amedasPoint + ' / 警報 ' + loc.jma.warnCity + '）';
      list.appendChild(btn);
    });
  }

  function renderProjects(q) {
    q = String(q || '').trim().toLowerCase();
    var tbody = $('projectRows');
    tbody.innerHTML = '';
    var rows = state.projects.slice().reverse().filter(function (p) {
      if (!q) return true;
      var hay = [p.id, p.name, p.note, p.status].join(' ').toLowerCase();
      return hay.indexOf(q) >= 0;
    });
    if (!rows.length) {
      tbody.innerHTML = '<tr><td colspan="4">該当なし</td></tr>';
      return;
    }
    rows.forEach(function (p) {
      var tr = document.createElement('tr');
      var url = publicUrl(p);
      tr.innerHTML =
        '<td class="id">' + escapeHtml(p.id) + '</td>' +
        '<td><div>' + escapeHtml(p.name || '') + '</div>' +
        '<div style="color:#93a0b0;font-size:11px;margin-top:4px">' + escapeHtml(p.note || '') + '</div></td>' +
        '<td><span class="status ' + escapeHtml(p.status || '') + '">' + escapeHtml(p.status || '') + '</span></td>' +
        '<td class="url-cell">' +
          '<a href="' + escapeHtml(url) + '" target="_blank" rel="noopener">開く</a>' +
          '<button type="button" class="btn btn-ghost copy-btn" data-url="' + escapeHtml(url) + '">URLコピー</button>' +
        '</td>';
      tbody.appendChild(tr);
    });
  }

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function onLogoSelected(file) {
    state.logoFile = file || null;
    var preview = $('logoPreview');
    var img = $('logoImg');
    var name = $('logoName');
    if (!file) {
      preview.classList.remove('show');
      img.removeAttribute('src');
      name.textContent = '';
      return;
    }
    name.textContent = file.name + '（' + Math.round(file.size / 1024) + ' KB）';
    var url = URL.createObjectURL(file);
    img.onload = function () { URL.revokeObjectURL(url); };
    img.src = url;
    preview.classList.add('show');
  }

  async function createProject(ev) {
    ev.preventDefault();
    clearMsg();
    if (!state.canCreateLocal) {
      showMsg('err', '新規作成にはローカル管理サーバーが必要です。<br><code>node scripts/admin-server.js</code> を起動してから、このページを <code>http://127.0.0.1:8787/admin/</code> で開いてください。');
      return;
    }
    var location = $('location').value;
    var customer = $('customer').value.trim();
    var name = $('name').value.trim();
    if (!location) {
      showMsg('err', '地点を選択してください。');
      return;
    }
    var fd = new FormData();
    fd.append('location', location);
    fd.append('customer', customer);
    fd.append('name', name);
    if (state.logoFile) fd.append('logo', state.logoFile, state.logoFile.name);

    var btn = $('createBtn');
    btn.disabled = true;
    btn.textContent = '公開URLを発行中…';
    try {
      var res = await fetch(LOCAL_API + '/api/create', { method: 'POST', body: fd });
      var data = await res.json();
      if (!res.ok || !data.ok) throw new Error((data && data.error) || '作成に失敗しました');
      var p = data.project;
      if (!p.published) throw new Error(p.publishError || '公開URLの発行に失敗しました');
      showMsg('ok',
        '公開URLを発行しました: <strong>' + escapeHtml(p.id) + ' ' + escapeHtml(p.name) + '</strong><br>' +
        '<a href="' + escapeHtml(p.publicUrl) + '" target="_blank" rel="noopener">' + escapeHtml(p.publicUrl) + '</a><br>' +
        'GitHub Pages に出るまで数十秒かかることがあります。'
      );
      $('customer').value = '';
      $('name').value = '';
      $('logoInput').value = '';
      onLogoSelected(null);
      await loadData();
    } catch (err) {
      showMsg('err', escapeHtml(err.message || String(err)));
    } finally {
      btn.disabled = false;
      btn.textContent = '案件を作成して公開URLを発行';
    }
  }

  function bind() {
    $('search').addEventListener('input', function (e) {
      renderProjects(e.target.value);
    });
    $('projectRows').addEventListener('click', function (e) {
      var btn = e.target.closest('.copy-btn');
      if (!btn) return;
      navigator.clipboard.writeText(btn.getAttribute('data-url') || '').then(function () {
        btn.textContent = 'コピー済';
        setTimeout(function () { btn.textContent = 'URLコピー'; }, 1200);
      });
    });
    $('createForm').addEventListener('submit', createProject);
    $('locationSearch').addEventListener('input', renderLocations);
    $('locationList').addEventListener('click', function (e) {
      var btn = e.target.closest('.loc-item');
      if (!btn) return;
      $('location').value = btn.dataset.label || '';
      renderLocations();
    });
    var drop = $('drop');
    var input = $('logoInput');
    drop.addEventListener('click', function () { input.click(); });
    drop.addEventListener('dragover', function (e) {
      e.preventDefault();
      drop.classList.add('dragover');
    });
    drop.addEventListener('dragleave', function () { drop.classList.remove('dragover'); });
    drop.addEventListener('drop', function (e) {
      e.preventDefault();
      drop.classList.remove('dragover');
      var file = e.dataTransfer.files && e.dataTransfer.files[0];
      if (file) onLogoSelected(file);
    });
    input.addEventListener('change', function () {
      onLogoSelected(input.files && input.files[0]);
    });
    $('reloadBtn').addEventListener('click', function () {
      boot();
    });
  }

  async function boot() {
    clearMsg();
    await detectLocalApi();
    try {
      await loadData();
      showMsg('info', state.canCreateLocal
        ? 'ローカルサーバーに接続しました。地点とロゴを入れて作成すると、公開URLを発行します。'
        : 'GitHub Pages 上では一覧とURLコピーが使えます。新規作成はローカル管理サーバーから行います。');
    } catch (err) {
      showMsg('err', 'データ読み込みに失敗: ' + escapeHtml(err.message || String(err)));
    }
  }

  bind();
  boot();
})();
