/* 3D描画（WebGL2）が使えない端末向けの平面地図。app.js が使う地図の機能だけを同じ名前で用意する */
import * as L from './lib/leaflet.mjs';
export function flat(id, api) {
  const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = 'lib/leaflet.css'; document.head.append(css);
  const m = L.map(id, { zoomControl: false, attributionControl: false, preferCanvas: true, minZoom: 5, maxZoom: 18, zoomSnap: .25 });
  L.control.attribution({ prefix: false, position: 'bottomright' }).addTo(m); L.control.scale({ imperial: false, position: 'bottomleft' }).addTo(m);
  const src = '<a href="https://maps.gsi.go.jp/development/ichiran.html">地理院タイル</a> <a href="license.html#gsi">海岸線・等深線の出典</a>', G = 'https://cyberjapandata.gsi.go.jp/xyz/';
  const tiles = { std: L.tileLayer(G + 'pale/{z}/{x}/{y}.png', { maxZoom: 18, attribution: src }), gsi: L.tileLayer(G + 'std/{z}/{x}/{y}.png', { maxZoom: 18, attribution: src }), photo: L.tileLayer(G + 'seamlessphoto/{z}/{x}/{y}.jpg', { maxZoom: 18, attribution: '<a href="https://maps.gsi.go.jp/development/ichiran.html">地理院タイル</a>（全国最新写真）' }) };
  const on = {}; const ll = ([x, y]) => [y, x], pins = L.layerGroup().addTo(m), size = () => { const z = m.getZoom(); m.getContainer().style.setProperty('--pin', z < 6.5 ? .3 : z < 8 ? .42 : z < 9.5 ? .55 : z < 12 ? .75 : 1); m.getContainer().classList.toggle('far', z < 9.5); }; let layers = [];
  const pad = p => ({ paddingTopLeft: [p.left, p.top], paddingBottomRight: [p.right, p.bottom] });
  const deep = () => m.getZoom() >= 11.8;
  function draw() {
    const s = api.state(); for (const k in tiles) k == s.base ? tiles[k].addTo(m) : tiles[k].remove();
    layers.forEach(l => l.remove()); layers = [];
    const add = (data, style, click) => { if (data?.features.length) layers.push(L.geoJSON(data, { style, onEachFeature: (f, l) => l.on('click', e => { L.DomEvent.stop(e); click(f.properties); }) }).addTo(m)); };
    const many = s.sel.length > 0;
    add(s.areas, f => ({ color: many ? '#7d8a85' : '#fff', weight: many ? .8 : 1, fillColor: s.dark ? f.properties.cd : f.properties.cl, fillOpacity: f.properties.v ? .6 : many ? 0.02 : deep() ? .35 : .7 }), p => { if (p.v) return on.void?.(p.v); if (!(deep() && s.sel.includes(p.o))) on.office?.(p.o); });
    add(s.selected, f => ({ color: f.properties.c, weight: 3, fillColor: f.properties.c, fillOpacity: deep() ? .22 : .5 }), p => { if (!deep()) on.office?.(p.o); });
    if (deep()) add(s.zips, f => ({ color: f.properties.p && f.properties.p == s.pin ? '#111716' : f.properties.c, weight: f.properties.p && f.properties.p == s.pin ? 3 : 1, dashArray: f.properties.e ? '4 4' : null, fillOpacity: f.properties.p && f.properties.p == s.pin ? .25 : 0, fillColor: '#111716' }), p => p.p && on.town?.(p.p));
    pins.clearLayers();
    for (const f of s.voids) L.marker(ll(f.properties.c), { interactive: false, keyboard: false, icon: L.divIcon({ className: 'void', iconSize: [90, 18], html: '居住者なし' }) }).addTo(pins);
    for (const f of s.pins.features) { const p = f.properties, c = p.c || (s.dark ? '#e6ecea' : '#111716'), d = !p.c && s.dark ? '#111716' : '#fff'; L.marker(ll(f.geometry.coordinates), { zIndexOffset: p.k ? 1000 : 0, title: p.name + '郵便局', alt: p.name + '郵便局', icon: L.divIcon({ className: 'pin', iconSize: [28, 36], iconAnchor: [14, 34], html: `<svg viewBox="0 0 28 36" aria-hidden="true"><path d="M14 34Q5.5 24.5 3.6 18.9A11.5 11.5 0 1 1 24.4 18.9Q22.5 24.5 14 34Z" fill="${c}" stroke="${d}" stroke-width="2" stroke-linejoin="round"/><circle cx="14" cy="14" r="4.2" fill="${d}"/></svg>` }) }).on('click', e => { L.DomEvent.stop(e); on.pin?.(p.name); }).addTo(pins); }
  }
  let was = false; m.on('zoomend', () => { size(); if (deep() != was) { was = deep(); draw(); } });
  const move = o => o.duration === 0 ? { animate: false } : { duration: .8 };
  return {
    flat: true, on: (k, f) => { on[k] = f; }, once: (k, f) => setTimeout(f, 0), setStyle: draw, getSource: () => ({ setData: draw }),
    fitBounds: (b, o) => { m.invalidateSize(); m.fitBounds(b.map(ll), { ...pad(o.padding), maxZoom: o.maxZoom + 1, ...move(o) }); },
    flyTo: o => { const z = o.zoom + 1, p = m.project(ll(o.center), z).add([(o.padding.right - o.padding.left) / 2, (o.padding.bottom - o.padding.top) / 2]); m.setView(m.unproject(p, z), z, move(o)); },
    zoomIn: () => m.zoomIn(1), zoomOut: () => m.zoomOut(1), easeTo: () => {}, getZoom: () => m.getZoom() - 1,
    marker: (el, at, off = [0, 0], bottom = false) => { const k = L.marker(ll(at), { interactive: false, keyboard: false, icon: L.divIcon({ className: '', iconSize: [0, 0], html: `<div style="position:absolute;transform:translate(calc(-50% + ${off[0]}px),${bottom ? `calc(-100% + ${off[1]}px)` : '-50%'})"></div>` }) }).addTo(m); k.getElement().firstChild.append(el); return k; }
  };
}
