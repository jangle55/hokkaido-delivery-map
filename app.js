import * as ml from './lib/maplibre-gl.mjs';
ml.setWorkerUrl(new URL('./lib/maplibre-gl-worker.mjs', import.meta.url).href);
const $ = i => document.getElementById(i);
const E = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt() + ';');
const wide = matchMedia('(min-width:900px)'), dm = matchMedia('(prefers-color-scheme:dark)'), calm = matchMedia('(prefers-reduced-motion:reduce)');
const HL = [['#fcc4c3','#f7b3b2','#fed6d5','#efa3a3'],['#f7caac','#f1ba96','#fadac6','#e8ab83'],['#e1d4a4','#d7c78b','#eae2c0','#ccba76'],['#bae0ba','#a7d6a8','#d0eacf','#96ca97'],['#a4e3da','#89d9ce','#c1ece5','#72cec2'],['#a6def5','#8dd3ef','#c2e8f8','#77c7e6'],['#bdd5ff','#abc8fc','#d1e2ff','#9bbbf5'],['#f3c4e2','#ecb3d8','#f7d6eb','#e2a4cd']];
const HD = [['#6a3f3f','#593434','#7b4c4c','#492828'],['#66442c','#563822','#775136','#462c19'],['#574d24','#493f1b','#665a2e','#3b3212'],['#385638','#2d472d','#436544','#223a23'],['#1f5851','#154943','#286760','#0c3b36'],['#235466','#1a4656','#2d6276','#103846'],['#3b4d6e','#30405d','#475b80','#25334c'],['#634057','#533449','#744c66','#44283b']];
const SEL = ['#f75125','#1d84f5','#f5b005','#00bc7b','#e253ae','#00c2d2','#80b934','#4163e4','#f3821d','#009690'];
const URLZ = 'https://www.post.japanpost.jp/cgi-shiten_search/shiten.php?zip=';
const HOKKAIDO = [[139.8, 41.5], [145.75, 45.4]];
const none = { type: 'FeatureCollection', features: [] };
let O = [], T = [], by = {}, P = {}, areas = null, sel = [], pin = null, lim = 80, base = 'std', pitch = 0, snap = 1, tags = [], meMark = null, town = new Map(), map;

const fmt = c => c.slice(0, 3) + '-' + c.slice(3), short = c => c.replace(/^.+?郡/, ''), dark = () => dm.matches, n0 = v => Number(v).toLocaleString();
const tone = o => (dark() ? HD : HL)[o.hue][o.tint];

/* 近くの局どうしは違う色にする */
let tk = '', tm = {};
function tint() {
  const k = sel.join(); if (k == tk) return tm; tk = k; tm = {};
  const cnt = SEL.map(() => 0);
  for (const s of sel) {
    const a = by[s].b, u = new Set(Object.keys(tm).filter(t => { const b = by[t].b; return a[0] < b[2] + .01 && b[0] < a[2] + .01 && a[1] < b[3] + .01 && b[1] < a[3] + .01; }).map(t => tm[t]));
    const all = cnt.map((_, i) => i), free = all.filter(i => !u.has(i));
    const c = (free.length ? free : all).reduce((x, y) => cnt[y] < cnt[x] ? y : x);
    tm[s] = c; cnt[c]++;
  }
  return tm;
}
const colr = o => sel.includes(o.name) ? SEL[tint()[o.name]] : tone(o);

function csv(t) { const o = []; let r = [], f = '', q = 0; for (let i = 0; i < t.length; i++) { const c = t[i]; if (q) { if (c == '"') { if (t[i + 1] == '"') { f += c; i++; } else q = 0; } else f += c; } else if (c == '"') q = 1; else if (c == ',') { r.push(f); f = ''; } else if (c == '\n') { r.push(f); o.push(r); r = []; f = ''; } else if (c != '\r') f += c; } return o.slice(1); }

/* ---------- 地図のスタイル ---------- */
const z = (...a) => ['interpolate', ['exponential', 1.5], ['zoom'], ...a], lin = (...a) => ['interpolate', ['linear'], ['zoom'], ...a];
const JA = ['coalesce', ['get', 'name:ja'], ['get', 'name']];
function style() {
  const D = dark(), std = base == 'std', on = sel.length > 0, photo = base == 'photo';
  const c = D ? { land: '#1b2122', water: '#0f1415', green: '#1d2824', town: '#20282a', bld: '#2a3335', road: '#3a4547', major: '#4c595b', hw: '#66767a', rail: '#59676a', text: '#dbe4e0', halo: '#14191a', sub: '#93a19c' }
    : { land: '#fafbfa', water: '#d3e0de', green: '#e6efe6', town: '#f1f3f1', bld: '#e3e7e4', road: '#ffffff', major: '#ffffff', hw: '#ffe3ae', rail: '#aeb9b5', text: '#1b2321', halo: '#ffffff', sub: '#5b6864' };
  const L = [], v = std ? 'visible' : 'none';
  const add = (id, type, layer, filter, paint, layout = {}, x = {}) => L.push({ id: 'b-' + id, type, source: 'osm', 'source-layer': layer, ...(filter ? { filter } : {}), paint, layout: { visibility: v, ...layout }, ...x });
  const cls = (...k) => ['match', ['get', 'class'], k, true, false], round = { 'line-cap': 'round', 'line-join': 'round' };
  L.push({ id: 'bg', type: 'background', paint: { 'background-color': c.land } });
  add('town', 'fill', 'landuse', cls('residential', 'suburb', 'neighbourhood'), { 'fill-color': c.town });
  add('green', 'fill', 'landcover', cls('wood', 'grass'), { 'fill-color': c.green, 'fill-opacity': .8 });
  add('park', 'fill', 'landuse', cls('park', 'cemetery', 'pitch'), { 'fill-color': c.green }, {}, { minzoom: 11 });
  add('water', 'fill', 'water', null, { 'fill-color': c.water });
  add('river', 'line', 'waterway', null, { 'line-color': c.water, 'line-width': z(8, .6, 14, 2.5, 18, 8) });
  L.push({ id: 'r-gsi', type: 'raster', source: 'gsi', layout: { visibility: base == 'gsi' ? 'visible' : 'none' }, paint: D ? { 'raster-brightness-max': .8 } : {} });
  L.push({ id: 'r-photo', type: 'raster', source: 'photo', layout: { visibility: photo ? 'visible' : 'none' }, paint: {} });
  /* 配達エリアの面 */
  L.push({ id: 'a-fill', type: 'fill', source: 'areas', filter: ['!', ['has', 'v']], paint: { 'fill-color': ['get', D ? 'cd' : 'cl'], 'fill-opacity': on ? 0 : lin(7, std ? .92 : .6, 11, std ? .5 : .32, 14, .22) } });
  L.push({ id: 'v-fill', type: 'fill', source: 'areas', filter: ['has', 'v'], paint: { 'fill-color': ['get', D ? 'cd' : 'cl'], 'fill-opacity': lin(7, .8, 12, .55) } });
  L.push({ id: 's-fill', type: 'fill', source: 'sel', paint: { 'fill-color': ['get', 'c'], 'fill-opacity': lin(9, .62, 11, photo ? .34 : .42, 14, photo ? .24 : .26, 17, .16) } });
  add('bld', 'fill', 'building', null, { 'fill-color': c.bld, 'fill-opacity': lin(13, 0, 14, .75), 'fill-outline-color': D ? '#3a4547' : '#cdd4d0' }, {}, { minzoom: 13 });
  const road = (id, k, col, w, min, cas) => { if (cas) add(id + '-c', 'line', 'transportation', cls(...k), { 'line-color': D ? '#12181a' : '#c3ccc8', 'line-width': cas }, round, { minzoom: min }); add(id, 'line', 'transportation', cls(...k), { 'line-color': col, 'line-width': w }, round, { minzoom: min }); };
  road('path', ['path', 'track'], c.road, z(14, .6, 18, 3), 14);
  road('minor', ['minor', 'service'], c.road, z(12, .6, 15, 4, 18, 14), 12, z(12, 1, 15, 5.2, 18, 16));
  road('mid', ['tertiary', 'secondary'], c.major, z(9, .8, 14, 5, 18, 18), 9, z(9, 1.4, 14, 6.6, 18, 20));
  road('big', ['primary', 'trunk'], c.major, z(6, .7, 10, 2, 14, 7, 18, 22), 6, z(6, 1.2, 10, 3.2, 14, 8.8, 18, 24.5));
  road('hw', ['motorway'], c.hw, z(5, .8, 10, 2.6, 14, 7, 18, 22), 5, z(5, 1.2, 10, 4, 14, 9, 18, 25));
  add('rail', 'line', 'transportation', cls('rail', 'transit'), { 'line-color': c.rail, 'line-width': z(8, .7, 14, 2, 18, 4), 'line-dasharray': [4, 2] }, {}, { minzoom: 8 });
  /* エリアの線 */
  L.push({ id: 'a-line', type: 'line', source: 'areas', layout: round, paint: { 'line-color': photo ? '#ffffff' : D ? (on ? '#59676a' : '#0f1415') : (on ? '#aab6b1' : '#ffffff'), 'line-width': lin(6, .7, 11, 1.6, 15, 2.6) } });
  L.push({ id: 'z-fill', type: 'fill', source: 'zips', paint: { 'fill-color': '#000', 'fill-opacity': 0 } });
  L.push({ id: 'z-line', type: 'line', source: 'zips', minzoom: 10, filter: ['==', ['get', 'e'], 0], paint: { 'line-color': ['get', 'c'], 'line-opacity': lin(10, .25, 13, .75), 'line-width': lin(10, .6, 15, 1.6) } });
  L.push({ id: 'z-est', type: 'line', source: 'zips', minzoom: 10, filter: ['==', ['get', 'e'], 1], paint: { 'line-color': ['get', 'c'], 'line-opacity': .8, 'line-width': 1.4, 'line-dasharray': [2, 2] } });
  L.push({ id: 's-case', type: 'line', source: 'sel', layout: round, paint: { 'line-color': D ? '#0f1415' : '#ffffff', 'line-width': lin(6, 2, 12, 5.5, 16, 8) } });
  L.push({ id: 's-line', type: 'line', source: 'sel', layout: round, paint: { 'line-color': ['get', 'c'], 'line-width': lin(6, .8, 12, 3, 16, 4.5) } });
  L.push({ id: 'p-fill', type: 'fill', source: 'zips', filter: ['==', ['get', 'p'], pin && !pin.est ? pin.code : '-'], paint: { 'fill-color': D ? '#ffffff' : '#111716', 'fill-opacity': .24 } });
  L.push({ id: 'p-line', type: 'line', source: 'zips', filter: ['==', ['get', 'p'], pin && !pin.est ? pin.code : '-'], layout: round, paint: { 'line-color': D || photo ? '#ffffff' : '#111716', 'line-width': 3 } });
  /* 選んだ局は、引いて見たとき立体になる */
  L.push({ id: 's-ext', type: 'fill-extrusion', source: 'sel', maxzoom: 11, paint: { 'fill-extrusion-color': ['get', 'c'], 'fill-extrusion-opacity': lin(9.4, .9, 10.8, 0), 'fill-extrusion-height': pitch ? z(5, 17000, 6, 11000, 7, 6200, 8, 3300, 9, 1700, 10, 700, 11, 0) : 0, 'fill-extrusion-vertical-gradient': true } });
  /* 文字 */
  const txt = (id, layer, filter, size, min, extra = {}, p = {}) => add(id, 'symbol', layer, filter, { 'text-color': c.text, 'text-halo-color': c.halo, 'text-halo-width': 1.5, ...p }, { 'text-field': JA, 'text-font': ['Noto Sans Regular'], 'text-size': size, 'text-max-width': 8, ...extra }, { minzoom: min });
  txt('t-road', 'transportation_name', cls('primary', 'trunk', 'secondary', 'motorway', 'tertiary'), 12, 13, { 'symbol-placement': 'line' }, { 'text-color': c.sub });
  txt('t-water', 'waterway', null, 12, 12, { 'symbol-placement': 'line' }, { 'text-color': D ? '#7ea3a6' : '#4a7f86' });
  txt('t-poi', 'poi', ['all', ['!=', ['get', 'class'], 'railway'], ['<=', ['get', 'rank'], 25]], 11.5, 15, { 'text-padding': 8 }, { 'text-color': c.sub });
  txt('t-sta', 'poi', cls('railway'), 13, 12, { 'text-field': ['concat', '◼ ', JA] }, {});
  L.push({ id: 'z-text', type: 'symbol', source: 'zips', minzoom: 13, layout: { 'text-field': ['get', 't'], 'text-font': ['Noto Sans Bold'], 'text-size': lin(13, 12, 16, 16), 'text-max-width': 7 }, paint: { 'text-color': D ? '#fff' : '#111716', 'text-halo-color': c.halo, 'text-halo-width': 2 } });
  txt('t-near', 'place', cls('suburb', 'quarter', 'neighbourhood', 'village', 'hamlet'), 12, 11, {}, { 'text-color': c.sub });
  txt('t-city', 'place', cls('city', 'town'), lin(8, 12, 13, 17), 9.5, {}, {});
  L.push({ id: 'v-text', type: 'symbol', source: 'voids', minzoom: 9, layout: { 'text-field': '居住者なし', 'text-font': ['Noto Sans Bold'], 'text-size': 12 }, paint: { 'text-color': photo ? '#fff' : c.text, 'text-halo-color': photo ? '#111716' : c.halo, 'text-halo-width': 1.8 } });
/* 集配局のピン。選んだ局は選択色、ほかの局を選んでいる間は小さくする */
  L.push({ id: 'o-pin', type: 'symbol', source: 'labels', layout: { 'icon-image': ['concat', 'pin', ['coalesce', ['get', 'c'], D ? '#e6ecea' : '#111716']], 'icon-anchor': 'bottom', 'icon-allow-overlap': true, 'icon-ignore-placement': true, 'icon-size': lin(5, .3, 7, .42, 9, .66, 12, 1), 'symbol-sort-key': ['get', 'k'] } });
  L.push({ id: 'o-text', type: 'symbol', source: 'labels', layout: { 'text-field': ['get', 'name'], 'text-font': ['Noto Sans Bold'], 'text-size': lin(6, 12, 10, 14), 'text-anchor': 'top', 'text-offset': [0, .25], 'symbol-sort-key': ['get', 's'], 'text-padding': 4 }, paint: { 'text-color': photo ? '#fff' : c.text, 'text-halo-color': photo ? '#111716' : c.halo, 'text-halo-width': 1.8 }, filter: ['!', ['in', ['get', 'name'], ['literal', sel.length < 7 ? sel : []]]] });
  return {
    version: 8, glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
    sources: {
      osm: { type: 'vector', url: 'https://tiles.openfreemap.org/planet', attribution: '<a href="https://openfreemap.org">OpenFreeMap</a> <a href="https://www.openmaptiles.org/">© OpenMapTiles</a> <a href="https://www.openstreetmap.org/copyright">© OpenStreetMap</a>' },
      gsi: { type: 'raster', tiles: ['https://cyberjapandata.gsi.go.jp/xyz/std/{z}/{x}/{y}.png'], tileSize: 256, minzoom: 5, maxzoom: 18, attribution: '<a href="https://maps.gsi.go.jp/development/ichiran.html">地理院タイル</a> <a href="license.html#gsi">海岸線・等深線の出典</a>' },
      photo: { type: 'raster', tiles: ['https://cyberjapandata.gsi.go.jp/xyz/seamlessphoto/{z}/{x}/{y}.jpg'], tileSize: 256, minzoom: 2, maxzoom: 18, attribution: '<a href="https://maps.gsi.go.jp/development/ichiran.html">地理院タイル（全国最新写真）</a>' },
      areas: { type: 'geojson', data: areas || none, tolerance: .3 }, sel: { type: 'geojson', data: selData(), tolerance: .3 }, zips: { type: 'geojson', data: zipData(), tolerance: .3 },
      labels: { type: 'geojson', data: pinData() }
      , voids: { type: 'geojson', data: voidData() }
    }, layers: L
  };
}
const pinData = () => ({ type: 'FeatureCollection', features: O.map(o => ({ type: 'Feature', properties: { name: o.name, k: sel.includes(o.name) ? 1 : 0, ...(sel.includes(o.name) ? { c: colr(o) } : {}), s: -(o.b[2] - o.b[0]) * (o.b[3] - o.b[1]) - (o.parent == o.name ? 5 + P[o.name].length : 0) }, geometry: { type: 'Point', coordinates: o.at } })) });
/* 灰色の区域（居住者なし） */
const voids = () => (areas?.features || []).filter(f => f.properties.v), voidMsg = v => `${v}：居住者なし`;
const voidData = () => ({ type: 'FeatureCollection', features: voids().map(f => ({ type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: f.properties.c } })) });
/* ピンの絵。色ごとに1度だけ作る */
function pinImage(c) { const e = document.createElement('canvas'); e.width = 84; e.height = 108; const x = e.getContext('2d'); x.scale(3, 3); x.beginPath(); x.arc(14, 14, 11.5, Math.PI * .86, Math.PI * .14); x.quadraticCurveTo(22.5, 24.5, 14, 34); x.quadraticCurveTo(5.5, 24.5, 3.6, 18.9); x.closePath(); x.fillStyle = c; x.fill(); x.lineWidth = 2; x.lineJoin = 'round'; x.strokeStyle = c == '#e6ecea' ? '#111716' : '#fff'; x.stroke(); x.beginPath(); x.arc(14, 14, 4.2, 0, 7); x.fillStyle = x.strokeStyle; x.fill(); return x.getImageData(0, 0, 84, 108); }
const selData = () => ({ type: 'FeatureCollection', features: areas ? sel.map(n => ({ type: 'Feature', properties: { o: n, c: colr(by[n]) }, geometry: areas.features[by[n].id].geometry })) : [] });
const zipData = () => ({ type: 'FeatureCollection', features: sel.flatMap(n => (town.get(n)?.features || []).map(f => ({ ...f, properties: { ...f.properties, c: SEL[tint()[n]] } }))) });

/* 状態が変わったら、差分だけ地図に反映する */
function sync() {
  if (!map) return;
  map.setStyle(map.flat ? null : style(), { diff: true });
  tags.forEach(t => t.remove()); tags = [];
  const tag = (s, at, off = [0, 0]) => { const e = document.createElement('div'); e.className = 'tag'; e.textContent = s; tags.push(map.flat ? map.marker(e, at, off, true) : new ml.Marker({ element: e, anchor: 'bottom', offset: off }).setLngLat(at).addTo(map)); };
  if (pin?.lat) tag((pin.town || short(pin.city)), [pin.lng, pin.lat], [0, -6]);
  else if (sel.length < 7) for (const n of sel) tag(n, by[n].at, [0, -40]);
  try { history.replaceState(null, '', sel.length ? '#' + sel.map(encodeURIComponent).join(',') : location.pathname + location.search); } catch {}
  for (const n of sel) if (!town.has(n)) { town.set(n, null); fetch(`z/${by[n].id}.json`).then(r => { if (!r.ok) throw r.status; return r.json(); }).then(j => { town.set(n, j); if (sel.includes(n)) map.getSource('zips')?.setData(zipData()); }).catch(() => town.delete(n)); }
}

/* ---------- 視点 ---------- */
const hs = () => [112, Math.round(innerHeight * .44), innerHeight - 76];
const small = () => document.body.classList.contains('min');
const pad = () => wide.matches ? (small() ? { top: 190, bottom: 50, left: 40, right: 90 } : { top: 90, bottom: 50, left: 430, right: 90 }) : { top: 140, bottom: Math.min(hs()[snap], innerHeight * .5) + 24, left: 22, right: 62 };
const go = (b, max = 13) => map?.fitBounds(b, { padding: pad(), maxZoom: max, pitch, bearing: 0, duration: calm.matches ? 0 : 900 });
/* 余白は offset で渡す。padding で渡すと地図に残り、次の移動ができなくなる */
const jump = (center, zoom) => { const p = pad(), duration = calm.matches ? 0 : 1200; map.flyTo({ center, zoom, pitch, duration, ...(map.flat ? { padding: p } : { offset: [(p.left - p.right) / 2, (p.top - p.bottom) / 2] }) }); };
const uni = a => a.reduce((b, o) => [Math.min(b[0], o.b[0]), Math.min(b[1], o.b[1]), Math.max(b[2], o.b[2]), Math.max(b[3], o.b[3])], [180, 90, -180, -90]);
const show = () => { if (!sel.length) return go(HOKKAIDO); const b = uni(sel.map(n => by[n])); go([[b[0], b[1]], [b[2], b[3]]]); };
$('in').onclick = () => map.zoomIn(); $('out').onclick = () => map.zoomOut(); $('home').onclick = () => go(HOKKAIDO);
$('tilt').onclick = e => { pitch = pitch ? 0 : 45; e.currentTarget.setAttribute('aria-pressed', !!pitch); sync(); map.easeTo({ pitch, bearing: 0, duration: calm.matches ? 0 : 500 }); };
$('base').onclick = e => { const b = e.target.dataset.b; if (!b) return; base = b; for (const x of $('base').children) x.setAttribute('aria-pressed', x.dataset.b == b); sync(); };
$('me').onclick = () => {
  if (!navigator.geolocation) return say('この端末では現在地を使えません。');
  say('現在地を調べています…');
  navigator.geolocation.getCurrentPosition(p => {
    const at = [p.coords.longitude, p.coords.latitude]; meMark?.remove();
    const e = document.createElement('div'); e.className = 'me'; meMark = map.flat ? map.marker(e, at) : new ml.Marker({ element: e }).setLngLat(at).addTo(map);
    const o = O.find(o => inside(at, areas.features[o.id].geometry));
    if (!o) { const v = voids().find(f => inside(at, f.geometry)); list(); say(v ? voidMsg(v.properties.v) : '現在地は、このマップの範囲の外です。'); return; }
    if (!sel.includes(o.name)) sel.push(o.name); pin = null; $('q').value = ''; sheetTo(1); upd(); say(`現在地は${o.name}郵便局のエリアです`);
    jump(at, 14);
  }, () => { list(); say('現在地を取得できませんでした。ブラウザの位置情報の許可を確認してください。'); }, { enableHighAccuracy: true, timeout: 12000 });
};
function inside([x, y], g) { return g.coordinates.some(p => { let n = false; for (const r of p) for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[i], b = r[j]; if ((a[1] > y) != (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) n = !n; } return n; }); }
const say = t => { $('info').textContent = t; };

/* ---------- 一覧 ---------- */
const sheet = $('sheet');
function sheetTo(i) { snap = i; document.documentElement.style.setProperty('--h', hs()[i] + 'px'); }
let dr = null, skip = 0;
const down = e => { if (wide.matches) return; dr = { y: e.clientY, h: sheet.offsetHeight, m: 0 }; e.currentTarget.setPointerCapture(e.pointerId); };
const move = e => { if (!dr) return; const y = dr.y - e.clientY; if (Math.abs(y) > 5) dr.m = 1; if (dr.m) { sheet.classList.add('drag'); document.documentElement.style.setProperty('--h', Math.max(90, Math.min(innerHeight - 76, dr.h + y)) + 'px'); } };
const up = () => { if (!dr) return; sheet.classList.remove('drag'); const h = sheet.offsetHeight, a = hs(); if (dr.m) { let i = a.reduce((b, v, j) => Math.abs(v - h) < Math.abs(a[b] - h) ? j : b, 0); if (i == snap && Math.abs(h - dr.h) > 40) i = Math.max(0, Math.min(2, snap + Math.sign(h - dr.h))); sheetTo(i); skip = 1; } dr = null; };
for (const i of ['grip', 'head']) { $(i).onpointerdown = down; $(i).onpointermove = move; $(i).onpointerup = $(i).onpointercancel = up; }
$('grip').onclick = () => { if (skip) { skip = 0; return; } sheetTo(snap == 2 ? 0 : snap + 1); };

/* 受持郵便番号の表示。3桁の区は 001-＊＊＊＊、5桁の区は 061-32＊＊、個別の番号はそのまま */
const mask = k => k.length == 3 ? k + '-＊＊＊＊' : k.length == 5 ? k.slice(0, 3) + '-' + k.slice(3) + '＊＊' : fmt(k);
/* PCで左の一覧を縮小する */
function mini(on) { document.body.classList.toggle('min', on); $('mini').setAttribute('aria-expanded', !on); $('mini').querySelector('span').textContent = on ? '一覧を開く' : '縮小'; try { localStorage.setItem('mini', on ? '1' : ''); } catch {} }
$('mini').onclick = () => mini(!small());
try { mini(localStorage.getItem('mini') == '1'); } catch { mini(false); }
const shape = o => `<svg class="shp" viewBox="0 0 44 44" aria-hidden="true"><path fill="${colr(o)}" stroke="${colr(o)}" stroke-width="1" stroke-linejoin="round" d="${o.d}"/></svg>`;
const offRow = (o, rm) => `<li class="row">${shape(o)}<button class="t" data-o="${E(o.name)}"><b>${E(o.name)}郵便局</b><br><em>${o.parent != o.name ? '管轄 ' + E(o.parent) + '・' : ''}${E(o.cities.slice(0, 3).map(short).join('、'))}${o.cities.length > 3 ? 'ほか' : ''}・${n0(o.hh)}世帯</em>${rm ? `<br><em class="cs">${o.codes.slice(0, 4).map(mask).join('　')}${o.codes.length > 4 ? '　ほか' : ''}</em>` : ''}</button>${rm ? `<button class="x" data-x="${E(o.name)}" aria-label="${E(o.name)}を外す">×</button>` : `<span class="cd"><b>${mask(o.codes[0])}</b>${o.codes.length > 1 ? `<em>ほか${o.codes.length - 1}区</em>` : ''}</span>`}</li>`;
const gmap = t => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(t.lat ? `${t.lat},${t.lng}` : `北海道${t.city}${t.town}`);
const townRow = t => { const q = $('q').value.trim(); return `<li><div class="row${t == pin ? ' now' : ''}">${sel.length > 1 || q ? `<span class="d" style="background:${colr(t.o)}"></span>` : ''}<button class="t" data-t="${t.i}"><span class="n">${fmt(t.code)}</span>　${E(t.town || '町名の掲載がない地域')}<br><em>${E(short(t.city))}${t.note ? '・' + E(t.note) : ''}${q ? '・<b style="font-size:14px;color:var(--ink)">' + E(t.o.name) + '郵便局</b>' : ''}${t.lat ? '' : '・地図の位置なし'}</em></button>${t.hh !== '' ? `<em>${n0(t.hh)}<small>世帯</small></em>` : ''}</div>${t == pin ? `<div class="more"><a href="${E(gmap(t))}" target="_blank" rel="noopener">Googleマップで開く</a><a href="${URLZ + E(t.code)}" target="_blank" rel="noopener">日本郵便で確認</a></div>` : ''}</li>`; };
const many = r => `<ul>${r.slice(0, lim).map(townRow).join('')}</ul>${r.length > lim ? `<div class="tools"><button class="pill" data-a="more">さらに表示（残り${n0(r.length - lim)}件）</button></div>` : ''}`;
function find() {
  const q = $('q').value.normalize('NFKC').trim(), d = q.replace(/[-ー−\s〒]/g, ''), k = q.replace(/[ぁ-ん]/g, c => String.fromCharCode(c.charCodeAt() + 96)), w = q.split(/\s+/), n = q.replace(/(郵便)?局$/, '');
  if (/^\d{2,7}$/.test(d)) { const b = T.filter(t => t.code.startsWith(d)); return [[...new Set(b.map(t => t.o))], b]; }
  const a = O.filter(o => o.name.includes(n) || o.parent == n || o.cities.some(c => c.includes(n))).sort((x, y) => (y.name == n) - (x.name == n) || y.name.includes(n) - x.name.includes(n));
  const b = T.filter(t => w.every(v => t.txt.includes(v)) || t.kana.includes(k)); return [a.length ? a : [...new Set(b.map(t => t.o))].slice(0, 6), b];
}
const now = () => $('q').value.trim() ? find()[1] : sel.flatMap(n => by[n].t);
function list() {
  const q = $('q').value.trim(); $('clr').hidden = !q; let h = '';
  if (q) {
    const [a, b] = find(); $('ttl').textContent = `「${q}」の検索結果`; say(a.length + b.length ? `郵便局${a.length}局、町域${n0(b.length)}件` : '見つかりません。郵便番号や市区町村名でも探せます。');
    h = (a.length ? `<div class="g"><h2>郵便局</h2></div><ul>${a.slice(0, 12).map(o => offRow(o)).join('')}</ul>` : '') + (b.length ? `<div class="g"><h2>町域</h2></div>${many(b)}` : '');
  } else if (sel.length) {
    const r = now(), zc = new Set(r.map(t => t.code)).size, hh = sel.reduce((s, n) => s + by[n].hh, 0), o = by[sel[0]];
    $('ttl').textContent = sel.length < 3 ? sel.map(n => n + '郵便局').join('、') : `${sel[0]}ほか${sel.length - 1}局`; say(sel.length == 1 ? '配達エリア（世帯数は2020年国勢調査をもとに計算）' : `郵便番号${n0(zc)}件・約${n0(hh)}世帯（2020年国勢調査）`);
    h = (pin ? `<ul>${townRow(pin)}</ul>` : '') + (sel.length == 1 ? `<div class="hero">${shape(o)}<div><p>受持郵便番号</p><ul class="codes">${o.codes.map(k => `<li>${mask(k)}</li>`).join('')}</ul>${o.ex ? `<p class="ex">他局が受け持つ番号を除く：${E(o.ex)}</p>` : ''}<p class="hh"><b>${n0(o.hh)}</b> 世帯</p><p>${o.parent != o.name ? `管轄 ${E(o.parent)}郵便局・` : ''}${E(o.cities.slice(0, 3).map(short).join('、'))}${o.cities.length > 3 ? 'ほか' : ''}・町域${n0(r.length)}件</p></div></div>` : `<ul>${sel.map(n => offRow(by[n], 1)).join('')}</ul>`)
      + `<div class="tools">${sel.length == 1 ? '<button class="pill" data-a="pin">局の場所を見る</button>' : ''}<button class="pill" data-a="clear">選択をすべて外す</button><button class="pill" data-a="csv">一覧をコピー（CSV）</button></div><div class="g"><h2>町域</h2></div>${many(r.filter(t => t != pin))}`;
  } else {
    $('ttl').textContent = '北海道 集配エリアマップ'; say(`集配局${O.length}局、郵便番号${n0(new Set(T.map(t => t.code)).size)}件`);
    const ps = Object.keys(P); h = `<div class="g"><h2>単独で受け持つ郵便局</h2></div><ul>${ps.filter(p => P[p].length == 1).map(p => offRow(P[p][0])).join('')}</ul>` + ps.filter(p => P[p].length > 1).map(p => `<div class="g"><h2>${E(p)}郵便局の管轄</h2><button class="link" data-p="${E(p)}">${P[p].length}局をまとめて選ぶ</button></div><ul>${P[p].map(o => offRow(o)).join('')}</ul>`).join('');
  }
  $('list').innerHTML = h;
}
function upd() { lim = 80; list(); $('body').scrollTop = 0; sync(); }
function toggle(n) { pin = null; $('q').value = ''; sel = sel.includes(n) ? sel.filter(x => x != n) : [...sel, n]; if (snap != 1) sheetTo(1); upd(); show(); }
/* ピンを押すと、その局を選ぶ。選択済みなら局の場所へ寄る */
function tapPin(n) { if (sel.includes(n)) jump(by[n].at, 15); else toggle(n); }
function pick(t, fly = 1) { pin = t; $('q').value = ''; if (!sel.includes(t.o.name)) sel.push(t.o.name); sheetTo(1); upd(); if (!fly) return; if (t.lat) jump([t.lng, t.lat], 14.2); else show(); }
$('list').onclick = e => {
  const b = e.target.closest('button'); if (!b) return; const s = b.dataset;
  if (s.o) { if (sel.includes(s.o) && !$('q').value) { const v = by[s.o].b; go([[v[0], v[1]], [v[2], v[3]]]); } else { $('q').value = ''; if (!sel.includes(s.o)) sel.push(s.o); pin = null; sheetTo(1); upd(); show(); } }
  else if (s.x) toggle(s.x); else if (s.p) { sel = P[s.p].map(o => o.name); pin = null; sheetTo(1); upd(); show(); } else if (s.t) pick(T[s.t]);
  else if (s.a == 'pin') { pin = null; upd(); jump(by[sel[0]].at, 15); } else if (s.a == 'more') { lim += 200; list(); } else if (s.a == 'clear') { sel = []; pin = null; upd(); show(); }
  else if (s.a == 'csv') { const q = v => '"' + String(v).replace(/"/g, '""') + '"'; navigator.clipboard.writeText('集配局,管轄局,受持番号,郵便番号,市区町村,町域,範囲,世帯数2020年国勢調査\n' + now().map(t => [t.o.name, t.o.parent, t.o.codes.map(mask).join(' '), fmt(t.code), t.city, t.town, t.note, t.hh].map(q).join(',')).join('\n')).then(() => b.textContent = 'コピーしました', () => b.textContent = 'コピーできませんでした'); }
};
$('q').oninput = () => { lim = 80; list(); $('body').scrollTop = 0; }; $('q').onfocus = () => { if (!wide.matches) sheetTo(2); }; $('q').onkeydown = e => { if (e.key == 'Enter') e.target.blur(); };
$('clr').onclick = () => { $('q').value = ''; list(); sheetTo(1); };

/* ---------- 起動 ---------- */
const text = u => fetch(u).then(r => { if (!r.ok) throw new Error(u + ' ' + r.status); return r.text(); });
const paintAreas = j => { for (const f of j.features) { const o = O[f.id]; if (!o) { f.properties.cl = '#b3b8b5'; f.properties.cd = '#4a5053'; continue; } f.properties.cl = HL[o.hue][o.tint]; f.properties.cd = HD[o.hue][o.tint]; } areas = j; };
sheetTo(1);
try {
  const [a, b, c] = await Promise.all(['offices.json?v=11', 'areas-lite.json?v=11', 'towns.csv?v=11'].map(text));
  O = JSON.parse(a); for (const o of O) { by[o.name] = o; (P[o.parent] ||= []).push(o); o.t = []; }
  for (const p in P) P[p].sort((x, y) => (y.name == p) - (x.name == p));
  paintAreas(JSON.parse(b));
  T = csv(c).map((r, i) => ({ i, code: r[0], city: r[1], town: r[2], note: r[3], kana: r[4].normalize('NFKC'), lat: +r[5], lng: +r[6], o: O[+r[7]], hh: r[8], txt: (r[1] + r[2]).normalize('NFKC') }));
  for (const t of T) t.o.t.push(t);
  $('nopos').textContent = `位置を特定できない町域が${T.filter(t => !t.lat).length}件あり、一覧だけに載せています。`;
  try { sel = [...new Set(location.hash.slice(1).split(',').map(decodeURIComponent))].filter(n => Object.hasOwn(by, n)); } catch { sel = []; }
  list();
  const v = sel.length ? uni(sel.map(n => by[n])) : null;
  const gl = (() => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } })();
  if (gl) {
  map = new ml.Map({ container: 'map', style: style(), bounds: v ? [[v[0], v[1]], [v[2], v[3]]] : HOKKAIDO, fitBoundsOptions: { padding: pad(), maxZoom: 13 }, pitch, maxPitch: 60, minZoom: 4.5, maxZoom: 18.9, attributionControl: false, localIdeographFontFamily: '"LINE Seed JP","Hiragino Sans",sans-serif', dragRotate: false });
  window.__map = map;
  map.touchZoomRotate.disableRotation();
  map.addControl(new ml.ScaleControl({ maxWidth: 90 }), 'bottom-left'); map.addControl(new ml.AttributionControl({ compact: true }), 'bottom-right');
  map.setMissingStyleImageResolver(id => { if (id.startsWith('pin#') && !map.hasImage(id)) map.addImage(id, pinImage(id.slice(3)), { pixelRatio: 3 }); });
  map.once('load', () => { if (sel.length) { sync(); show(); } });
  map.on('click', e => {
    const at = l => map.getLayer(l) ? map.queryRenderedFeatures(e.point, { layers: [l] })[0]?.properties : null, deep = map.getZoom() >= 10.8;
    if (map.getZoom() >= 8.5) { const { x, y } = e.point, f = map.queryRenderedFeatures([[x - 6, y - 4], [x + 6, y + 4]], { layers: ['o-pin'] })[0]; if (f) return tapPin(f.properties.name); }
    if (deep) { const t = at('z-fill'); if (t?.p) { const r = T.find(x => x.code == t.p); if (r) return pick(r, 0); } }
    const n = (!deep && at('s-ext')?.o) || at('a-fill')?.o, v = !n && at('v-fill')?.v; if (v) return say(voidMsg(v)); if (n) { if (deep && sel.includes(n)) return; toggle(n); }
  });
  } else {
    const { flat } = await import('./flat.js?v=11');
    map = flat('map', { state: () => ({ base, sel, areas, dark: dark(), selected: selData(), zips: zipData(), pins: pinData(), voids: voids(), pin: pin?.code }) });
    $('tilt').hidden = true;
    map.on('office', toggle); map.on('void', v => say(voidMsg(v))); map.on('pin', tapPin); map.on('town', c => { const r = T.find(x => x.code == c); if (r) pick(r, 0); });
    show(); sync();
  }
  text('areas.json').then(j => { paintAreas(JSON.parse(j)); map.getSource('areas')?.setData(areas); map.getSource('sel')?.setData(selData()); }).catch(() => {});
  dm.addEventListener('change', () => { list(); sync(); }); addEventListener('resize', () => sheetTo(snap));
  addEventListener('hashchange', () => { sel = [...new Set(location.hash.slice(1).split(',').map(decodeURIComponent))].filter(n => Object.hasOwn(by, n)); pin = null; upd(); show(); });
} catch (e) { console.error(e); say('地図を表示できませんでした。ページを開き直してください。'); }
