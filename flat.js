/* 3D描画（WebGL2）が使えない端末向けの平面地図。app.js が使う地図の機能だけを同じ名前で用意する */
import * as L from './lib/leaflet.mjs';
export function flat(id, api) {
  const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = 'lib/leaflet.css'; document.head.append(css);
  const m = L.map(id, { zoomControl: false, attributionControl: false, preferCanvas: true, minZoom: 5, maxZoom: 18, zoomSnap: .25 });
  L.control.attribution({ prefix: false, position: 'bottomright' }).addTo(m); L.control.scale({ imperial: false, position: 'bottomleft' }).addTo(m);
  const src = '<a href="https://maps.gsi.go.jp/development/ichiran.html">地理院タイル</a>', G = 'https://cyberjapandata.gsi.go.jp/xyz/';
  const tiles = { std: L.tileLayer(G + 'pale/{z}/{x}/{y}.png', { maxZoom: 18, attribution: src }), gsi: L.tileLayer(G + 'std/{z}/{x}/{y}.png', { maxZoom: 18, attribution: src }), photo: L.tileLayer(G + 'seamlessphoto/{z}/{x}/{y}.jpg', { maxZoom: 18, attribution: src + '（全国最新写真）' }) };
  const on = {}; let layers = [], marks = [];
  const pad = p => ({ paddingTopLeft: [p.left, p.top], paddingBottomRight: [p.right, p.bottom] });
  const deep = () => m.getZoom() >= 11.8;
  function draw() {
    const s = api.state(); for (const k in tiles) k == s.base ? tiles[k].addTo(m) : tiles[k].remove();
    layers.forEach(l => l.remove()); layers = [];
    const add = (data, style, click) => { if (data?.features.length) layers.push(L.geoJSON(data, { style, onEachFeature: (f, l) => l.on('click', e => { L.DomEvent.stop(e); click(f.properties); }) }).addTo(m)); };
    const many = s.sel.length > 0;
    add(s.areas, f => ({ color: many ? '#7d8a85' : '#fff', weight: many ? .8 : 1, fillColor: s.dark ? f.properties.cd : f.properties.cl, fillOpacity: many ? 0.02 : deep() ? .35 : .7 }), p => { if (!(deep() && s.sel.includes(p.o))) on.office?.(p.o); });
    add(s.selected, f => ({ color: f.properties.c, weight: 3, fillColor: f.properties.c, fillOpacity: deep() ? .22 : .5 }), p => { if (!deep()) on.office?.(p.o); });
    if (deep()) add(s.zips, f => ({ color: f.properties.p && f.properties.p == s.pin ? '#111716' : f.properties.c, weight: f.properties.p && f.properties.p == s.pin ? 3 : 1, dashArray: f.properties.e ? '4 4' : null, fillOpacity: f.properties.p && f.properties.p == s.pin ? .25 : 0, fillColor: '#111716' }), p => p.p && on.town?.(p.p));
  }
  let was = false; m.on('zoomend', () => { if (deep() != was) { was = deep(); draw(); } });
  const ll = ([x, y]) => [y, x], move = o => o.duration === 0 ? { animate: false } : { duration: .8 };
  return {
    flat: true, on: (k, f) => { on[k] = f; }, once: (k, f) => setTimeout(f, 0), setStyle: draw, getSource: () => ({ setData: draw }),
    fitBounds: (b, o) => { m.invalidateSize(); m.fitBounds(b.map(ll), { ...pad(o.padding), maxZoom: o.maxZoom + 1, ...move(o) }); },
    flyTo: o => { const z = o.zoom + 1, p = m.project(ll(o.center), z).add([(o.padding.right - o.padding.left) / 2, (o.padding.bottom - o.padding.top) / 2]); m.setView(m.unproject(p, z), z, move(o)); },
    zoomIn: () => m.zoomIn(1), zoomOut: () => m.zoomOut(1), easeTo: () => {}, getZoom: () => m.getZoom() - 1,
    marker: (el, at, off = [0, 0], bottom = false) => { const k = L.marker(ll(at), { interactive: false, keyboard: false, icon: L.divIcon({ className: '', iconSize: [0, 0], html: `<div style="position:absolute;transform:translate(calc(-50% + ${off[0]}px),${bottom ? `calc(-100% + ${off[1]}px)` : '-50%'})"></div>` }) }).addTo(m); k.getElement().firstChild.append(el); return k; }
  };
}
