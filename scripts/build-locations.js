'use strict';
var fs = require('fs');
var path = require('path');
var root = path.join(__dirname, '..');
var dirs = fs.readdirSync(path.join(root, 'projects')).filter(function (d) {
  return /^\d{4}$/.test(d);
}).sort();

function g(t, k) {
  var m = t.match(new RegExp(k + '\\s*:\\s*([\'"])(.*?)\\1'));
  return m ? m[2] : '';
}
function gn(t, k) {
  var m = t.match(new RegExp(k + '\\s*:\\s*([0-9.]+)'));
  return m ? Number(m[1]) : null;
}

var map = new Map();
dirs.forEach(function (id) {
  var file = path.join(root, 'projects', id, 'assets', 'site-config.js');
  if (!fs.existsSync(file)) return;
  var t = fs.readFileSync(file, 'utf8');
  var label = g(t, 'warnCityLabel') || g(t, 'label');
  var warnCity = g(t, 'warnCity');
  /* 大阪市と淀川区のように警報コードが同じでも、表示名が違えば別地点にする */
  var key = label || warnCity;
  if (!key) return;
  var amedas = g(t, 'amedasPoint');
  var supp = g(t, 'amedasSupplementPoint') || '';
  if (supp === amedas) supp = '';
  var entry = {
    key: key,
    label: label,
    address: g(t, 'address'),
    alertArea: g(t, 'alertArea'),
    moe: {
      point: g(t, 'point'),
      fallbackPoint: '',
      pointName: g(t, 'pointName'),
      alertArea: g(t, 'alertArea'),
      region: g(t, 'region'),
      prefecture: g(t, 'prefecture')
    },
    jma: {
      amedasPoint: amedas,
      amedasSupplementPoint: supp,
      forecastArea: g(t, 'forecastArea'),
      forecastWeatherArea: g(t, 'forecastWeatherArea') || '',
      forecastTempPoint: g(t, 'forecastTempPoint') || '',
      forecastLabel: label,
      warnArea: g(t, 'warnArea'),
      warnCity: warnCity,
      warnCityLabel: label
    },
    geo: { lat: gn(t, 'lat'), lon: gn(t, 'lon') },
    sourceIds: [id]
  };
  if (supp && supp !== entry.moe.point) entry.moe.fallbackPoint = supp;
  if (!map.has(key)) {
    map.set(key, entry);
  } else {
    var prev = map.get(key);
    prev.sourceIds.push(id);
    // 新しい案件の方が詳細（予報細分など）を持っていれば上書き
    if (!prev.jma.forecastWeatherArea && entry.jma.forecastWeatherArea) prev.jma.forecastWeatherArea = entry.jma.forecastWeatherArea;
    if (!prev.jma.forecastTempPoint && entry.jma.forecastTempPoint) prev.jma.forecastTempPoint = entry.jma.forecastTempPoint;
    if (!prev.jma.amedasSupplementPoint && entry.jma.amedasSupplementPoint) prev.jma.amedasSupplementPoint = entry.jma.amedasSupplementPoint;
    if ((!prev.geo.lat || !prev.geo.lon) && entry.geo.lat && entry.geo.lon) prev.geo = entry.geo;
  }
});

var payload = {
  updatedAt: '2026-11-30',
  note: '既存案件の site-config から抽出。管理画面の地点プリセットに使う。',
  locations: Array.from(map.values()).sort(function (a, b) {
    return String(a.label).localeCompare(String(b.label), 'ja');
  })
};

var out = path.join(root, 'shared', 'data', 'locations.json');
fs.writeFileSync(out, JSON.stringify(payload, null, 2) + '\n', 'utf8');
console.log('wrote', out, 'count=', payload.locations.length);
payload.locations.forEach(function (l) {
  console.log(l.label, l.jma.warnCity, l.jma.amedasPoint);
});
