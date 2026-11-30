'use strict';

/**
 * 気象庁ベース案件をテンプレ（既定: 0028）から複製する。
 * node scripts/scaffold-project.js --customer 鴻池組 --location 名古屋市 --logo path/to.png
 */
var fs = require('fs');
var path = require('path');

var ROOT = path.join(__dirname, '..');
var TEMPLATE_ID = '0028';
var PUBLIC_BASE = 'https://digital-signage-led.github.io/1920x176';

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

function writeJson(file, data) {
  fs.writeFileSync(file, JSON.stringify(data, null, 2) + '\n', 'utf8');
}

function padId(n) {
  return String(n).padStart(4, '0');
}

function nextIdFromLedger(ledger) {
  return String(ledger.nextId || '0001');
}

function bumpNextId(id) {
  return padId(Number(id) + 1);
}

function slugAscii(s) {
  return String(s || '')
    .replace(/[^\w]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 40) || 'site';
}

function findLocation(locations, query) {
  var q = String(query || '').trim();
  if (!q) return null;
  var list = locations.locations || locations;
  var exact = list.find(function (l) {
    return l.label === q || l.key === q || l.jma.warnCity === q || (l.address && l.address.indexOf(q) >= 0);
  });
  if (exact) return exact;
  return list.find(function (l) {
    return String(l.label).indexOf(q) >= 0 || String(l.address || '').indexOf(q) >= 0;
  }) || null;
}

function buildSiteConfig(opts) {
  var loc = opts.location;
  var customer = opts.customer || '';
  var label = opts.cityLabel || loc.jma.warnCityLabel || loc.label;
  var address = opts.address || loc.address || '';
  var logoFile = opts.logoFileName;
  var ver = opts.version || 'v1';
  var logoSrc = logoFile ? './assets/' + logoFile + '?v=' + ver : '';
  var jma = loc.jma;
  var moe = loc.moe;
  var lines = [];
  lines.push('/**');
  lines.push(' * 現場設定（' + address + ' / ' + opts.id + (customer ? ' ' + customer : '') + '）');
  lines.push(' * 気象観測＋警報。管理画面から生成。');
  lines.push(' * AMeDAS ' + jma.amedasPoint + (jma.amedasSupplementPoint ? ' / 補完 ' + jma.amedasSupplementPoint : ''));
  lines.push(' * 予報 ' + (jma.forecastWeatherArea || jma.forecastArea) + ' / 警報 ' + jma.warnCity);
  lines.push(' */');
  lines.push("(function (global) {");
  lines.push("  'use strict';");
  lines.push('');
  lines.push('  var cfg = {');
  lines.push('    site: {');
  lines.push("      customer: " + JSON.stringify(customer) + ',');
  lines.push("      rental: '',");
  lines.push("      label: " + JSON.stringify(label) + ',');
  lines.push("      address: " + JSON.stringify(address) + ',');
  lines.push("      locationLabel: " + JSON.stringify(label));
  lines.push('    },');
  lines.push('    moe: {');
  lines.push("      gasUrl:");
  lines.push("        'https://script.google.com/macros/s/AKfycbzSTsappgfJTaJruOBJsbnCXSTPkeTBp39CXpvoSZsPQ0mWGs4KjSonC8_eZ2b1EeUXTQ/exec',");
  lines.push("      point: " + JSON.stringify(moe.point) + ',');
  lines.push("      fallbackPoint: " + JSON.stringify(moe.fallbackPoint || '') + ',');
  lines.push("      pointName: " + JSON.stringify(moe.pointName) + ',');
  lines.push("      alertArea: " + JSON.stringify(moe.alertArea) + ',');
  lines.push("      region: " + JSON.stringify(moe.region) + ',');
  lines.push("      prefecture: " + JSON.stringify(moe.prefecture));
  lines.push('    },');
  lines.push('    jma: {');
  lines.push("      amedasPoint: " + JSON.stringify(jma.amedasPoint) + ',');
  lines.push("      amedasSupplementPoint: " + JSON.stringify(jma.amedasSupplementPoint || '') + ',');
  lines.push("      forecastArea: " + JSON.stringify(jma.forecastArea) + ',');
  if (jma.forecastWeatherArea) {
    lines.push("      forecastWeatherArea: " + JSON.stringify(jma.forecastWeatherArea) + ',');
  }
  if (jma.forecastTempPoint) {
    lines.push("      forecastTempPoint: " + JSON.stringify(jma.forecastTempPoint) + ',');
  }
  lines.push("      forecastLabel: " + JSON.stringify(jma.forecastLabel || label) + ',');
  lines.push("      warnArea: " + JSON.stringify(jma.warnArea) + ',');
  lines.push("      warnCity: " + JSON.stringify(jma.warnCity) + ',');
  lines.push("      warnCityLabel: " + JSON.stringify(jma.warnCityLabel || label));
  lines.push('    },');
  lines.push('    geo: { lat: ' + Number(loc.geo && loc.geo.lat || 0) + ', lon: ' + Number(loc.geo && loc.geo.lon || 0) + ' },');
  lines.push("    timeZone: 'Asia/Tokyo',");
  lines.push('    refreshMs: 60000,');
  lines.push("    footSource: '出典：気象庁・環境省データ'");
  lines.push('  };');
  lines.push('');
  lines.push('  global.SignageConfig = cfg;');
  lines.push('');
  lines.push('  global.SIGNAGE_CONFIG = {');
  lines.push("    logoSrc: " + JSON.stringify(logoSrc) + ',');
  lines.push("    logoAlt: " + JSON.stringify(customer || label) + ',');
  lines.push("    logoPanelBg: '#ffffff',");
  lines.push("    logoCorpSrc: '',");
  lines.push("    logoCorpAlt: '',");
  lines.push("    footLogoSrc: " + JSON.stringify(logoSrc) + ',');
  lines.push("    footBannerSrc: ''");
  lines.push('  };');
  lines.push('})(typeof window !== \'undefined\' ? window : global);');
  lines.push('');
  return lines.join('\n');
}

function replaceAll(text, from, to) {
  return String(text).split(from).join(to);
}

function adaptSignageMain(src, opts) {
  var city = opts.cityLabel;
  var warnCity = opts.warnCity;
  var id = opts.id;
  var cache = 'board_' + slugAscii(city) + '_' + id + '_signage_state_v1';
  var out = src;
  out = out.replace(/const SIGNAGE_STATE_CACHE_KEY = '[^']+';/, "const SIGNAGE_STATE_CACHE_KEY = '" + cache + "';");
  out = out.replace(/const JMA_WARN_CITY = query\.get\('warnCity'\) \|\| \(SITE_CFG\.jma && SITE_CFG\.jma\.warnCity\) \|\| '[^']+';[^\n]*/,
    "const JMA_WARN_CITY = query.get('warnCity') || (SITE_CFG.jma && SITE_CFG.jma.warnCity) || '" + warnCity + "';  /* " + city + " */");
  out = out.replace(/'2310000': '名古屋市'/, "'" + warnCity + "': '" + city + "'");
  out = out.replace(/if \(c === '2310000' \|\| n\.indexOf\('名古屋'\) >= 0\) return '名古屋市';/,
    "if (c === '" + warnCity + "' || n.indexOf('" + city.replace(/[市町区村]$/, '') + "') >= 0) return '" + city + "';");
  out = replaceAll(out, "|| '名古屋市'", "|| '" + city + "'");
  out = replaceAll(out, "alt || '株式会社鴻池組'", "alt || '" + (opts.customer || city) + "'");
  out = replaceAll(out, 'alt="名古屋市"', 'alt="' + city + '"');
  out = replaceAll(out, '名古屋市だけを使う', city + 'だけを使う');
  return out;
}

function adaptIndexHtml(src, opts) {
  var city = opts.cityLabel;
  var customer = opts.customer || '';
  var id = opts.id;
  var ver = opts.version;
  var titleBit = city + (customer ? ' ' + customer : '');
  var out = src;
  out = out.replace(/<!-- wbgt-cube-15face-1920x176[\s\S]*?-->/,
    '<!-- wbgt-cube-15face-1920x176 / 位置情報＝' + (opts.address || city) + (customer ? '（' + customer + '）' : '') + ' -->');
  out = out.replace(/<!-- 15面\(1920×176\):[\s\S]*?-->/,
    '<!-- 15面(1920×176): 気象観測＋警報。末尾にロゴ。地点は assets/site-config.js -->');
  out = out.replace(/<!-- 会場・警報の地点は[\s\S]*?-->/,
    '<!-- 会場・警報の地点は assets/site-config.js（' + city + ' / 警報 ' + opts.warnCity + '） -->');
  out = out.replace(/<!-- build [\s\S]*?-->/,
    '<!-- build ' + ver + '-' + slugAscii(city) + '-' + id + '-1920x176 -->');
  out = out.replace(/<title>[\s\S]*?<\/title>/,
    '<title>Signage 15面 1920×176 - ' + titleBit + '（気象・警報）</title>');
  out = out.replace(/site-config\.js\?v=[^'"]+/, 'site-config.js?v=' + ver);
  out = out.replace(/signage-main\.js\?v=[^'"]+/, 'signage-main.js?v=' + ver);
  return out;
}

function copyDirFiltered(srcDir, destDir, skipNames) {
  fs.mkdirSync(destDir, { recursive: true });
  fs.readdirSync(srcDir).forEach(function (name) {
    if (skipNames && skipNames[name]) return;
    var from = path.join(srcDir, name);
    var to = path.join(destDir, name);
    var st = fs.statSync(from);
    if (st.isDirectory()) copyDirFiltered(from, to, skipNames);
    else fs.copyFileSync(from, to);
  });
}

function scaffoldProject(options) {
  var ledgerPath = path.join(ROOT, 'shared', 'data', 'projects.json');
  var locationsPath = path.join(ROOT, 'shared', 'data', 'locations.json');
  var ledger = readJson(ledgerPath);
  var locations = readJson(locationsPath);
  var loc = options.locationObj || findLocation(locations, options.location);
  if (!loc) {
    throw new Error('地点プリセットが見つかりません: ' + options.location + '（shared/data/locations.json を確認）');
  }

  var id = options.id || nextIdFromLedger(ledger);
  if (fs.existsSync(path.join(ROOT, 'projects', id))) {
    throw new Error('案件フォルダが既に存在します: ' + id);
  }
  if ((ledger.projects || []).some(function (p) { return p.id === id; })) {
    throw new Error('projects.json に既にあります: ' + id);
  }

  var templateId = options.templateId || TEMPLATE_ID;
  var templateDir = path.join(ROOT, 'projects', templateId);
  if (!fs.existsSync(templateDir)) {
    throw new Error('テンプレ案件がありません: ' + templateId);
  }

  var cityLabel = options.cityLabel || loc.jma.warnCityLabel || loc.label;
  var customer = String(options.customer || '').trim();
  var address = options.address || loc.address || '';
  var name = options.name || [(loc.alertArea || '').replace(/県$|府$|都$/, ''), customer || cityLabel, '（' + cityLabel + '）']
    .filter(Boolean)
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (loc.alertArea && name.indexOf(loc.alertArea.replace(/[県府県]$/, '')) < 0) {
    name = (loc.alertArea.replace(/県$|府$/, '') + ' ' + (customer || cityLabel) + '（' + cityLabel + '）').replace(/\s+/g, ' ');
  }
  // Prefer readable name: "愛知 鴻池組（名古屋市）" style
  if (options.name) name = options.name;
  else {
    var prefShort = String(loc.alertArea || '').replace(/県$|府$|都$|道$/, '');
    name = (prefShort ? prefShort + ' ' : '') + (customer || cityLabel) + '（' + cityLabel + '）';
  }

  var version = options.version || new Date().toISOString().slice(0, 10).replace(/-/g, '');
  var destDir = path.join(ROOT, 'projects', id);
  var assetsDir = path.join(destDir, 'assets');

  var logoExt = options.logoExt || '';
  var logoFileName = '';
  if (options.logoBuffer && options.logoExt) {
    logoExt = options.logoExt.replace(/^\./, '').toLowerCase();
    logoFileName = 'logo.' + logoExt;
  } else if (options.logoPath) {
    logoExt = path.extname(options.logoPath).replace(/^\./, '').toLowerCase() || 'png';
    logoFileName = 'logo.' + logoExt;
  }

  copyDirFiltered(templateDir, destDir, {
    'konoike_logo.png': true,
    'project.json': true,
    'site-config.js': true
  });

  // Template copy includes assets/konoike - already skipped file name only at top; ensure removed
  var leftoverLogo = path.join(assetsDir, 'konoike_logo.png');
  if (fs.existsSync(leftoverLogo)) fs.unlinkSync(leftoverLogo);

  if (options.logoBuffer && logoFileName) {
    fs.writeFileSync(path.join(assetsDir, logoFileName), options.logoBuffer);
  } else if (options.logoPath && logoFileName) {
    fs.copyFileSync(options.logoPath, path.join(assetsDir, logoFileName));
  }

  var cfgOpts = {
    id: id,
    customer: customer,
    cityLabel: cityLabel,
    address: address,
    location: loc,
    logoFileName: logoFileName,
    version: version
  };
  fs.writeFileSync(path.join(assetsDir, 'site-config.js'), buildSiteConfig(cfgOpts), 'utf8');

  var projectJson = {
    id: id,
    name: name,
    status: 'active',
    resolution: '1920x176',
    customer: customer || undefined,
    location: address || cityLabel
  };
  if (!projectJson.customer) delete projectJson.customer;
  writeJson(path.join(destDir, 'project.json'), projectJson);

  var indexPath = path.join(destDir, 'index.html');
  var indexHtml = fs.readFileSync(indexPath, 'utf8');
  fs.writeFileSync(indexPath, adaptIndexHtml(indexHtml, {
    id: id,
    cityLabel: cityLabel,
    customer: customer,
    address: address,
    warnCity: loc.jma.warnCity,
    version: version
  }), 'utf8');

  var mainPath = path.join(assetsDir, 'signage-main.js');
  var mainJs = fs.readFileSync(mainPath, 'utf8');
  fs.writeFileSync(mainPath, adaptSignageMain(mainJs, {
    id: id,
    cityLabel: cityLabel,
    customer: customer,
    warnCity: loc.jma.warnCity
  }), 'utf8');

  var extraPath = path.join(assetsDir, 'signage-extra.html');
  var extra = fs.readFileSync(extraPath, 'utf8');
  fs.writeFileSync(extraPath, replaceAll(extra, '名古屋市', cityLabel), 'utf8');

  var noteParts = [
    address || cityLabel,
    customer || '',
    'AMeDAS ' + loc.jma.amedasPoint,
    '警報 ' + loc.jma.warnCity,
    logoFileName ? 'ロゴあり' : 'ロゴなし',
    '管理画面生成'
  ].filter(Boolean);

  ledger.projects = ledger.projects || [];
  ledger.projects.push({
    id: id,
    name: name,
    status: 'active',
    locked: false,
    path: 'projects/' + id + '/',
    note: noteParts.join(' / ')
  });
  ledger.nextId = bumpNextId(id);
  writeJson(ledgerPath, ledger);

  var publicUrl = PUBLIC_BASE + '/projects/' + id + '/';
  return {
    id: id,
    name: name,
    path: 'projects/' + id + '/',
    publicUrl: publicUrl,
    nextId: ledger.nextId
  };
}

function parseArgs(argv) {
  var out = {};
  for (var i = 2; i < argv.length; i++) {
    var a = argv[i];
    if (a === '--customer') out.customer = argv[++i];
    else if (a === '--location') out.location = argv[++i];
    else if (a === '--name') out.name = argv[++i];
    else if (a === '--logo') out.logoPath = argv[++i];
    else if (a === '--address') out.address = argv[++i];
    else if (a === '--id') out.id = argv[++i];
    else if (a === '--template') out.templateId = argv[++i];
  }
  return out;
}

if (require.main === module) {
  try {
    var args = parseArgs(process.argv);
    if (!args.location) {
      console.error('Usage: node scripts/scaffold-project.js --location 名古屋市 --customer 鴻池組 [--logo logo.png]');
      process.exit(1);
    }
    var result = scaffoldProject(args);
    console.log(JSON.stringify(result, null, 2));
  } catch (err) {
    console.error(err.message || err);
    process.exit(1);
  }
}

module.exports = {
  scaffoldProject: scaffoldProject,
  findLocation: findLocation,
  PUBLIC_BASE: PUBLIC_BASE,
  ROOT: ROOT
};
