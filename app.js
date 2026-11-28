'use strict';
/* Groundtruth field app: live GPS tracking, coverage bands, finds with photos.
   Everything is stored on this device in IndexedDB. No server, no account. */
(() => {
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const P = {
  x: '<path d="M18 6 6 18M6 6l12 12"/>', plus: '<path d="M5 12h14M12 5v14"/>', minus: '<path d="M5 12h14"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5M12 15V3"/>',
  upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m17 8-5-5-5 5M12 3v12"/>',
  pencil: '<path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>', trash: '<path d="M3 6h18M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>',
  camera: '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/>',
  image: '<rect width="18" height="18" x="3" y="3" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/>',
  cross: '<circle cx="12" cy="12" r="10"/><path d="M22 12h-4M6 12H2M12 6V2M12 22v-4"/>', ext: '<path d="M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
  route: '<circle cx="6" cy="19" r="3"/><path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15"/><circle cx="18" cy="5" r="3"/>',
  left: '<path d="m15 18-6-6 6-6"/>', right: '<path d="m9 18 6-6-6-6"/>', list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
  layers: '<path d="m12 2 10 5-10 5L2 7Z"/><path d="m2 17 10 5 10-5M2 12l10 5 10-5"/>', locate: '<path d="M2 12h3M19 12h3M12 2v3M12 19v3"/><circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="3"/>',
  more: '<circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/>', play: '<path d="M6 3l14 9-14 9V3z"/>',
  pause: '<rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/>', sliders: '<path d="M21 4h-7M10 4H3M21 12h-9M8 12H3M21 20h-5M12 20H3M14 2v4M8 10v4M16 18v4"/>',
  fit: '<path d="M8 3H5a2 2 0 0 0-2 2v3M21 8V5a2 2 0 0 0-2-2h-3M3 16v3a2 2 0 0 0 2 2h3M16 21h3a2 2 0 0 0 2-2v-3"/>',
  history: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5M12 7v5l4 2"/>',
  brush: '<path d="m9.06 11.9 8.07-8.06a2.85 2.85 0 1 1 4.03 4.03l-8.06 8.08"/><path d="M7.07 14.94c-1.66 0-3 1.35-3 3.02 0 1.33-2.5 1.52-2 2.02 1.08 1.1 2.49 2.02 4 2.02 2.2 0 4-1.8 4-4.04a3.01 3.01 0 0 0-3-3.02z"/>',
  phone: '<rect width="14" height="20" x="5" y="2" rx="2"/><path d="M12 18h.01"/>'
};
const ic = n => `<svg class="ic" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n]}</svg>`;
const MARK = (s = 18) => `<svg class="mark anim" width="${s}" height="${s}" viewBox="0 0 24 24" aria-hidden="true"><path class="mp" d="M7 3v18M7 12l6-6M7 12l6 6"/><circle class="mo" cx="7" cy="12" r="2.4"/><circle class="ml a" cx="14.5" cy="4.5" r="2.2"/><circle class="ml b" cx="14.5" cy="19.5" r="2.2"/></svg>`;
const CATS = [['coin', 'Coin'], ['jewelry', 'Jewelry'], ['relic', 'Relic'], ['button', 'Button'], ['ammo', 'Ammo or shell'], ['junk', 'Junk'], ['other', 'Other']];
const catKey = c => CATS.some(x => x[0] === c) ? c : 'other';
const catLabel = c => t('cat_' + catKey(c));
const SRC = k => k ? t('src_' + k) : '';
const SWEEPS = [0.5, 0.75, 1, 1.25, 1.5, 2, 3], ACCS = [0.5, 1, 3, 5, 10, 15, 20, 30, 50];
const coarse = matchMedia('(pointer:coarse)').matches, darkQ = matchMedia('(prefers-color-scheme: dark)');
const rid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const pad = n => String(n).padStart(2, '0');
const hasLoc = f => !!f && Number.isFinite(f.lat) && Number.isFinite(f.lon);
const fmtLL = c => `\u2066${c.lat.toFixed(6)}, ${c.lon.toFixed(6)}\u2069`;
const LOCALES = {en: 'en-GB', ru: 'ru-RU', he: 'he-IL'}, LANGS = [['en', 'English'], ['ru', 'Русский'], ['he', 'עברית']];
let LANG = 'en', LOC = 'en-GB', PR = new Intl.PluralRules('en-GB');
function t(k, v) {
  const d = window.GT_I18N || {}; let s = d[LANG] && d[LANG][k]; if (s == null) s = d.en && d.en[k]; if (s == null) return k;
  if (typeof s === 'object') s = s[PR.select(v && v.n || 0)] || s.other;
  return v ? s.replace(/\{(\w+)\}/g, (m, x) => v[x] != null ? v[x] : m) : s;
}
const T = (k, v) => esc(t(k, v));
const iso = s => '\u2068' + s + '\u2069';
const pm = a => '\u2066±' + fmtAcc(a) + '\u2069';
const nf = (x, d) => x.toLocaleString(LOC, {minimumFractionDigits: d, maximumFractionDigits: d});
const fmtTime = ms => new Date(ms).toLocaleTimeString(LOC, {hour: '2-digit', minute: '2-digit'});
const fmtDate = ms => new Date(ms).toLocaleDateString(LOC, {day: 'numeric', month: 'short', year: 'numeric'});
const fmtDist = m => m < 1000 ? [nf(m, 0), t('u_m')] : [nf(m / 1000, m < 10000 ? 2 : 1), t('u_km')];
const fmtDur = s => { const m = Math.round(s / 60); return m < 60 ? [String(m), t('u_min')] : [`${Math.floor(m / 60)} ${t('u_h')} ${pad(m % 60)}`, t('u_min')]; };
const fmtAcc = a => a < 1 ? nf(a, 2) : a < 10 ? nf(a, 1) : nf(a, 0);
const accQual = a => a < 0.1 ? ' · RTK' : a < 1 ? ' · ' + t('subMeter') : '';
const fmtArea = a => { const big = LANG === 'he' ? 1000 : 10000; return a < big ? [nf(a, 0), t('u_m2')] : [nf(a / big, 2), t('u_big')]; };
const toLocalInput = ms => new Date(ms - new Date(ms).getTimezoneOffset() * 60000).toISOString().slice(0, 16);
const fromLocalInput = v => { const t = v ? new Date(v).getTime() : NaN; return Number.isFinite(t) ? t : NaN; };
const num = v => { v = String(v ?? '').trim(); return v === '' || !Number.isFinite(+v) ? null : +v; };
function hav(a, b) { const r = Math.PI / 180, dA = (b[0] - a[0]) * r, dO = (b[1] - a[1]) * r; const s = Math.sin(dA / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dO / 2) ** 2; return 12742017.6 * Math.asin(Math.sqrt(s)); }
function bearing(a, b) { const r = Math.PI / 180, y = Math.sin((b[1] - a[1]) * r) * Math.cos(b[0] * r), x = Math.cos(a[0] * r) * Math.sin(b[0] * r) - Math.sin(a[0] * r) * Math.cos(b[0] * r) * Math.cos((b[1] - a[1]) * r); return (Math.atan2(y, x) / r + 360) % 360; }
const compass = d => t('dirs').split(',')[Math.round(d / 45) % 8];
/* Track points: [lat, lon, unixSeconds, accuracyM, segmentBreak(0|1)] */
const segs = t => { const out = []; let cur = null; for (const p of t || []) { if (!cur || p[4]) { cur = []; out.push(cur); } cur.push([p[0], p[1]]); } return out; };
const dC = new WeakMap();
function trackDist(t) { if (!t || t.length < 2) return 0; const c = dC.get(t) || {n: 1, d: 0}; let d = c.d; for (let i = c.n; i < t.length; i++) if (!t[i][4]) d += hav(t[i - 1], t[i]); dC.set(t, {n: t.length, d}); return d; }
function trackDur(t) { let d = 0, s = null, prev = null; for (const p of t || []) { if (!p[2]) return 0; if (!prev || p[4]) { if (prev && s) d += prev[2] - s[2]; s = p; } prev = p; } if (prev && s) d += prev[2] - s[2]; return d; }
function onTrack(t, ms) {
  if (!t || t.length < 2 || !Number.isFinite(ms)) return null;
  const s = ms / 1000, a = t[0][2], b = t[t.length - 1][2];
  if (!a || !b || s < a - 600 || s > b + 600) return null;
  if (s <= a) return {lat: t[0][0], lon: t[0][1]};
  if (s >= b) return {lat: t[t.length - 1][0], lon: t[t.length - 1][1]};
  let lo = 0, hi = t.length - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (t[m][2] <= s) lo = m; else hi = m; }
  const p = t[lo], q = t[hi];
  if (q[4]) { const n = s - p[2] < q[2] - s ? p : q; return {lat: n[0], lon: n[1]}; }
  const k = q[2] > p[2] ? (s - p[2]) / (q[2] - p[2]) : 0;
  return {lat: p[0] + (q[0] - p[0]) * k, lon: p[1] + (q[1] - p[1]) * k};
}
const bbC = new WeakMap();
function bbox(t) { const c = bbC.get(t); if (c && c.n === t.length) return c.b; let a = 90, b = -90, cc = 180, d = -180; for (const p of t) { a = Math.min(a, p[0]); b = Math.max(b, p[0]); cc = Math.min(cc, p[1]); d = Math.max(d, p[1]); } const r = [a, b, cc, d]; bbC.set(t, {n: t.length, b: r}); return r; }
function parseCoords(v) {
  v = (v || '').trim(); if (!v) return null;
  const m = v.match(/@(-?\d+\.\d+),\s*(-?\d+\.\d+)/) || v.match(/[?&](?:q|query|ll)=(-?\d+\.?\d*),\s*(-?\d+\.?\d*)/) || v.match(/(-?\d{1,2}(?:\.\d+)?)\s*[,;\s]\s*(-?\d{1,3}(?:\.\d+)?)/);
  if (!m) return null; const lat = +m[1], lon = +m[2];
  return Math.abs(lat) <= 90 && Math.abs(lon) <= 180 ? {lat, lon} : null;
}

/* ---------- storage ---------- */
const idb = (() => {
  let dbp = null;
  const open = () => dbp || (dbp = new Promise((res, rej) => {
    const r = indexedDB.open('groundtruth', 1);
    r.onupgradeneeded = () => { const d = r.result; for (const s of ['hunts', 'finds', 'photos']) if (!d.objectStoreNames.contains(s)) d.createObjectStore(s, {keyPath: 'id'}); };
    r.onsuccess = () => { const d = r.result; d.onversionchange = () => { d.close(); dbp = null; }; res(d); }; r.onerror = () => rej(r.error);
  }));
  const tx = async (store, mode, fn) => { const d = await open(); return new Promise((res, rej) => { const t = d.transaction(store, mode), req = fn(t.objectStore(store)); let out; if (req) req.onsuccess = () => { out = req.result; }; t.oncomplete = () => res(out); t.onerror = t.onabort = () => rej(t.error); }); };
  return {all: s => tx(s, 'readonly', st => st.getAll()), get: (s, k) => tx(s, 'readonly', st => st.get(k)), put: (s, v) => tx(s, 'readwrite', st => st.put(v)), del: (s, k) => tx(s, 'readwrite', st => st.delete(k))};
})();
const LS = {get(k, d) { try { const v = localStorage.getItem('gt.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('gt.' + k, JSON.stringify(v)); } catch (e) {} }};
LANG = (() => { const s = LS.get('lang', null); if (s && LOCALES[s]) return s; const n = (navigator.language || 'en').slice(0, 2).toLowerCase(); return n === 'iw' ? 'he' : LOCALES[n] ? n : 'en'; })();
LOC = LOCALES[LANG]; PR = new Intl.PluralRules(LOC);
const S = {
  hunts: new Map(), finds: new Map(), hunt: LS.get('hunt', null), sel: null, view: 'list', sheet: false, pick: null,
  others: LS.get('others', true), band: LS.get('band', true), follow: true, layer: LS.get('layer', 'sat'),
  set: Object.assign({sweep: 1, maxAcc: 20, wake: true, smooth: true}, LS.get('settings', {})),
  fix: null, gps: 'off', rec: false, recId: null, brk: true, dirty: false, loaded: false
};
const toastEl = $('#toasts');
function toast(msg) { const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; toastEl.append(t); setTimeout(() => t.remove(), 5000); }
let bannerKey = '';
function banner(k) { bannerKey = k || ''; const b = $('#banner'); b.hidden = !k; b.innerHTML = k ? '<span class="pip"></span><span></span>' : ''; if (k) b.lastChild.textContent = t(k); }
const saveErr = () => toast(t('saveErr'));
async function putHunt(h) { S.hunts.set(h.id, h); await idb.put('hunts', h); }
async function putFind(f) { S.finds.set(f.id, f); await idb.put('finds', f); }
let persisted = false;
function persist() { if (persisted) return; persisted = true; if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); }
const hunts = () => [...S.hunts.values()].sort((a, b) => (b.date || 0) - (a.date || 0));
const findsOf = hid => [...S.finds.values()].filter(f => f.hunt === hid).sort((a, b) => (a.at || 0) - (b.at || 0) || (a.created || 0) - (b.created || 0));
function curHunt() { const hs = hunts(); if (!hs.length) return null; let h = S.hunts.get(S.hunt); if (!h) { h = hs[0]; S.hunt = h.id; } return h; }
const defaultName = () => t('huntDefault', {date: new Date().toLocaleDateString(LOC, {day: 'numeric', month: 'short'})});
async function createHunt(name, date) { const h = {id: rid('h_'), name, date, track: [], created: Date.now()}; await putHunt(h); S.hunt = h.id; LS.set('hunt', h.id); persist(); return h; }
const urls = new Map();
async function photoURL(id) { if (urls.has(id)) return urls.get(id); const r = await idb.get('photos', id); if (!r || !r.blob) return ''; const u = URL.createObjectURL(r.blob); urls.set(id, u); return u; }
function hydrate(root) { root.querySelectorAll('img[data-pid]').forEach(async img => { const u = await photoURL(img.dataset.pid); if (u) img.src = u; }); root.querySelectorAll('[data-lbpid]').forEach(async b => { b.dataset.src = await photoURL(b.dataset.lbpid); }); }
async function dropPhoto(p) { for (const id of [p.t, p.f]) { if (!id) continue; if (urls.has(id)) { URL.revokeObjectURL(urls.get(id)); urls.delete(id); } await idb.del('photos', id).catch(() => {}); } }

/* ---------- coverage ---------- */
function othersNear(h) {
  if (!h || !h.track || h.track.length < 2) return [];
  const bb = bbox(h.track), py = 60 / 110574, px = py / Math.max(.2, Math.cos(bb[0] * Math.PI / 180));
  return hunts().filter(o => o.id !== h.id && o.track && o.track.length > 1 && (() => { const q = bbox(o.track); return q[0] <= bb[1] + py && q[1] >= bb[0] - py && q[2] <= bb[3] + px && q[3] >= bb[2] - px; })());
}
const covCache = new Map(); let covLast = {key: '', at: 0, r: null};
function coverStats(h, others, sw) {
  const key = [h.id, h.track.length, sw, ...others.map(o => o.id + ':' + o.track.length)].join('|');
  if (covCache.has(key)) return covCache.get(key);
  if (S.rec && covLast.r && covLast.key.split('|')[0] === h.id && Date.now() - covLast.at < 15000) return covLast.r;
  const bb = bbox(h.track), kx = Math.cos((bb[0] + bb[1]) / 2 * Math.PI / 180) * 111320, ky = 110574;
  const wM = (bb[3] - bb[2]) * kx + 2 * sw, hM = (bb[1] - bb[0]) * ky + 2 * sw, res = Math.max(Math.max(wM, hM) / 1400, 0.05);
  const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.ceil(wM / res)); cv.height = Math.max(1, Math.ceil(hM / res));
  const g = cv.getContext('2d', {willReadFrequently: true}), X = lon => ((lon - bb[2]) * kx + sw) / res, Y = lat => ((bb[1] - lat) * ky + sw) / res;
  g.lineCap = 'round'; g.lineJoin = 'round'; g.lineWidth = sw / res; g.strokeStyle = '#000';
  const stroke = t => { g.beginPath(); for (const s of segs(t)) s.forEach((p, i) => i ? g.lineTo(X(p[1]), Y(p[0])) : (g.moveTo(X(p[1]), Y(p[0])), g.lineTo(X(p[1]) + .01, Y(p[0])))); g.stroke(); };
  const count = () => { const d = g.getImageData(0, 0, cv.width, cv.height).data; let c = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 127) c++; return c * res * res; };
  stroke(h.track); const mine = count(); let fresh = mine;
  if (others.length) { g.clearRect(0, 0, cv.width, cv.height); others.forEach(o => stroke(o.track)); const before = count(); stroke(h.track); fresh = Math.max(0, count() - before); }
  const r = {mine, fresh}; covCache.set(key, r); if (covCache.size > 40) covCache.delete(covCache.keys().next().value);
  covLast = {key, at: Date.now(), r};
  return r;
}

/* ---------- map ---------- */
const lastView = LS.get('view', null);
const map = L.map('map', {zoomControl: false, preferCanvas: true, maxZoom: 22, minZoom: 2, worldCopyJump: true, tapTolerance: 12});
map.setView(lastView ? lastView.c : [31.7, 35.0], lastView ? lastView.z : 8);
map.attributionControl.setPrefix(false);
const tiles = {
  sat: L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {maxNativeZoom: 19, maxZoom: 22, crossOrigin: true, attribution: 'Imagery © Esri, Maxar, Earthstar Geographics'}),
  map: L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {maxNativeZoom: 19, maxZoom: 22, crossOrigin: true, attribution: '© OpenStreetMap contributors'})
};
let base = null;
const othersG = L.layerGroup().addTo(map);
const swath = L.polyline([], {interactive: false, lineCap: 'round', lineJoin: 'round', opacity: .38}).addTo(map);
const line = L.polyline([], {interactive: false, weight: 1.5, opacity: .9}).addTo(map);
const findsG = L.layerGroup().addTo(map);
const accC = L.circle([0, 0], {radius: 1, interactive: false, weight: 1, opacity: .7, fillOpacity: .12, color: '#c6f24e', fillColor: '#c6f24e'});
const me = L.marker([0, 0], {interactive: false, keyboard: false, zIndexOffset: 1000, icon: L.divIcon({className: 'me', html: '<i></i>', iconSize: [22, 22]})});
function colors() { const dark = S.layer === 'sat' || darkQ.matches; return {band: dark ? '#c6f24e' : '#618200', line: dark ? '#efffc2' : '#2f4300', other: dark ? '#3295ee' : '#1577c8', otherOp: .32}; }
const mpp = () => 40075016.686 * Math.cos(map.getCenter().lat * Math.PI / 180) / Math.pow(2, map.getZoom() + 8);
function restyle() {
  const c = colors(), w = Math.max(2, S.set.sweep / mpp());
  swath.setStyle({color: c.band, weight: w, opacity: S.band ? .38 : 0});
  line.setStyle({color: c.line, weight: S.band ? 1.5 : 3});
  othersG.eachLayer(l => { if (l.options.kind === 'band') l.setStyle({color: c.other, opacity: S.band ? c.otherOp : .55, weight: S.band ? w : 2}); else if (l.setStyle) l.setStyle({color: c.other}); });
}
const tileTheme = () => document.body.classList.toggle('streetdark', S.layer === 'map' && darkQ.matches);
function setLayer(k) { if (base) map.removeLayer(base); S.layer = tiles[k] ? k : 'sat'; base = tiles[S.layer].addTo(map); LS.set('layer', S.layer); tileTheme(); restyle(); }
darkQ.addEventListener('change', () => { tileTheme(); restyle(); });
map.on('zoomend', restyle);
map.on('dragstart', () => { if (S.follow) { S.follow = false; renderCtrls(); } });
map.on('moveend', () => { const c = map.getCenter(); LS.set('view', {c: [+c.lat.toFixed(6), +c.lng.toFixed(6)], z: map.getZoom()}); });
function drawTrack() { const h = curHunt(), sg = h ? segs(h.track) : []; swath.setLatLngs(sg); line.setLatLngs(sg); }
function drawOthers() {
  othersG.clearLayers(); const h = curHunt(); if (!S.others) return;
  const c = colors();
  for (const o of hunts()) {
    if (h && o.id === h.id) continue;
    if (o.track && o.track.length > 1) L.polyline(segs(o.track), {kind: 'band', interactive: false, lineCap: 'round', lineJoin: 'round', color: c.other}).addTo(othersG);
    for (const f of findsOf(o.id)) if (hasLoc(f)) L.circleMarker([f.lat, f.lon], {radius: 3.5, weight: 1.5, color: c.other, fillColor: '#ffffff', fillOpacity: .9}).bindTooltip(esc(`${f.title} · ${o.name}`)).addTo(othersG);
  }
  restyle();
}
function drawFinds() {
  findsG.clearLayers(); const h = curHunt(); if (!h) return;
  findsOf(h.id).forEach((f, i) => {
    if (!hasLoc(f)) return;
    const on = f.id === S.sel;
    L.marker([f.lat, f.lon], {keyboard: false, zIndexOffset: on ? 900 : 0, title: f.title, icon: L.divIcon({className: '', html: `<div class="mk${on ? ' on' : ''}${f.cat === 'junk' ? ' junk' : ''}">${pad(i + 1)}</div>`, iconSize: [24, 24]})}).on('click', () => select(f.id)).addTo(findsG);
  });
}
function fitHunt(h = curHunt()) {
  if (!h) return false; const pts = (h.track || []).map(p => [p[0], p[1]]).concat(findsOf(h.id).filter(hasLoc).map(f => [f.lat, f.lon]));
  if (!pts.length) return false; S.follow = false; map.fitBounds(L.latLngBounds(pts), {padding: [60, 60], maxZoom: 20}); renderCtrls(); return true;
}

/* ---------- GPS + tracking ---------- */
let watchId = null, wakeLock = null;
function startGPS() {
  if (watchId != null) return;
  if (!window.isSecureContext) { S.gps = 'err'; banner('httpsNeeded'); renderStats(); return; }
  if (!('geolocation' in navigator)) { S.gps = 'err'; banner('noGeo'); renderStats(); return; }
  S.gps = S.fix ? 'ok' : 'wait'; renderStats();
  watchId = navigator.geolocation.watchPosition(onFix, onGeoErr, {enableHighAccuracy: true, maximumAge: 0, timeout: 30000});
}
function stopGPS() { if (watchId != null) navigator.geolocation.clearWatch(watchId); watchId = null; }
/* Position filter: a light Kalman filter tuned for walking with a detector, plus a jump gate.
   A precise external receiver reports small accuracy values, so the filter then follows it almost 1:1. */
const KF = {lat: null, lon: null, v: 0, t: 0, rej: 0}, KF_Q = 1.5;
const kfReset = () => { KF.lat = null; KF.rej = 0; };
function kfUpdate(lat, lon, acc, t) {
  acc = Math.max(acc, 0.01);
  if (KF.lat == null) { Object.assign(KF, {lat, lon, v: acc * acc, t, rej: 0}); return true; }
  const dt = Math.max(0, (t - KF.t) / 1000), vp = KF.v + dt * KF_Q * KF_Q;
  const d = hav([KF.lat, KF.lon], [lat, lon]), allow = 3 * Math.max(dt, 1) + 2.5 * Math.sqrt(vp + acc * acc);
  if (d > allow) { if (++KF.rej < 5) return false; Object.assign(KF, {lat, lon, v: acc * acc, t, rej: 0}); return true; }
  KF.rej = 0; const k = vp / (vp + acc * acc);
  KF.lat += k * (lat - KF.lat); KF.lon += k * (lon - KF.lon); KF.v = (1 - k) * vp; KF.t = t;
  return true;
}
let firstFix = true, preciseWarned = false;
function onFix(pos) {
  const c = pos.coords, raw = {lat: c.latitude, lon: c.longitude, acc: c.accuracy || 999, t: pos.timestamp || Date.now()};
  S.gps = 'ok'; S.raw = raw;
  if (F && F.avg && raw.t - F.avgStart < 120000) { F.avg.push(raw); updateAvg(); }
  if (raw.acc > 500 && !preciseWarned) { preciseWarned = true; banner('approx'); }
  else if (bannerKey === 'geoBlocked' || (bannerKey === 'approx' && raw.acc < 100)) banner('');
  if (S.set.smooth) { if (!kfUpdate(raw.lat, raw.lon, raw.acc, raw.t)) { renderStats(); return; } }
  else Object.assign(KF, {lat: raw.lat, lon: raw.lon, t: raw.t});
  S.fix = {lat: KF.lat, lon: KF.lon, acc: raw.acc, t: raw.t};
  const ll = [S.fix.lat, S.fix.lon];
  me.setLatLng(ll); accC.setLatLng(ll).setRadius(Math.max(0.05, S.fix.acc));
  if (!map.hasLayer(me)) { accC.addTo(map); me.addTo(map); }
  if (me._icon) me._icon.classList.remove('stale');
  if (firstFix) { firstFix = false; if (S.follow) map.setView(ll, Math.max(map.getZoom(), 19)); }
  else if (S.follow && !S.pick) map.panTo(ll, {animate: true, duration: .5});
  if (S.rec) addPoint(S.fix);
  renderStats(); updateDist();
}
function onGeoErr(e) {
  if (e.code === 1) { S.gps = 'denied'; stopGPS(); banner('geoBlocked'); if (S.rec) pauseRec(true); }
  else if (!S.fix) S.gps = 'err';
  renderStats();
}
function addPoint(fx) {
  const h = S.hunts.get(S.recId); if (!h) return;
  if (fx.acc > S.set.maxAcc) return;
  const t = h.track, last = t[t.length - 1];
  const p = [+fx.lat.toFixed(8), +fx.lon.toFixed(8), Math.round(fx.t / 1000), +fx.acc.toFixed(fx.acc < 10 ? 2 : 0), S.brk || !last ? 1 : 0];
  if (last && !p[4] && hav(last, p) < Math.min(2, Math.max(0.3, fx.acc * .2))) return;
  if (last && p[2] < last[2]) return;
  S.brk = false; t.push(p); S.dirty = true;
  if (h.id === S.hunt) drawTrack();
}
async function flush() { const h = S.hunts.get(S.recId); if (!h || !S.dirty) return; S.dirty = false; try { await idb.put('hunts', h); } catch (e) { S.dirty = true; saveErr(); } }
setInterval(flush, 10000);
async function wake(on) {
  try {
    if (on && S.set.wake && 'wakeLock' in navigator && !wakeLock && document.visibilityState === 'visible') { wakeLock = await navigator.wakeLock.request('screen'); wakeLock.addEventListener('release', () => { wakeLock = null; }); }
    else if (!on && wakeLock) { await wakeLock.release(); wakeLock = null; }
  } catch (e) { wakeLock = null; }
}
async function startRec() {
  let h = curHunt();
  if (!h) h = await createHunt(defaultName(), Date.now());
  if (!Array.isArray(h.track)) h.track = [];
  const resumed = h.track.length > 0;
  S.rec = true; S.recId = h.id; S.brk = true; S.follow = true; persist();
  startGPS(); wake(true);
  if (S.fix && Date.now() - S.fix.t < 5000) addPoint(S.fix);
  render();
  toast(t(resumed ? 'trackResumed' : 'trackStarted'));
}
async function pauseRec(quiet) { if (!S.rec) return; S.rec = false; S.dirty = true; await flush(); wake(false); render(); if (!quiet) toast(t('trackPaused')); }
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') { if (S.rec) { S.brk = true; S.dirty = true; flush(); } }
  else { if (S.rec) wake(true); if (S.gps === 'ok' && watchId == null) startGPS(); }
});
addEventListener('pagehide', () => { if (S.rec) { S.dirty = true; flush(); } });
setInterval(() => { if (S.fix && Date.now() - S.fix.t > 20000 && me._icon) me._icon.classList.add('stale'); }, 5000);

/* ---------- render ---------- */
function render() { renderTop(); renderStats(); renderCtrls(); renderBar(); renderSide(); drawTrack(); drawOthers(); drawFinds(); document.body.classList.toggle('picking', !!S.pick); renderPick(); }
function renderTop() {
  const sel = $('#huntSel'), hs = hunts(), h = curHunt();
  sel.innerHTML = hs.length ? hs.map(x => `<option value="${esc(x.id)}"${h && x.id === h.id ? ' selected' : ''}>${esc(x.name || t('untitled'))} · ${esc(fmtDate(x.date || x.created))}</option>`).join('') : `<option value="">${T(S.loaded ? 'noHunts' : 'loading')}</option>`;
  sel.disabled = !hs.length;
  $('#menuBtn').innerHTML = ic('more');
}
function renderStats() {
  const el = $('#stats'), h = curHunt(), tr = h && h.track || [];
  const live = S.rec && S.recId === (h && h.id), poor = S.gps === 'ok' && S.fix && S.fix.acc > S.set.maxAcc;
  const st = live ? (poor ? `<span class="rec poor">${T('trackingWeak')}</span>` : `<span class="rec on">${T('tracking')}</span>`) : `<span class="rec">${T(tr.length ? 'paused' : 'notTracking')}</span>`;
  const gps = S.gps === 'ok' && S.fix ? `<span class="gps${poor ? ' warn' : ''}">GPS <bdi dir="ltr">±${fmtAcc(S.fix.acc)}</bdi> ${T('u_m')}${esc(accQual(S.fix.acc))}</span>` : `<span class="gps${S.gps === 'denied' || S.gps === 'err' ? ' warn' : ''}">${T({off: 'gpsOff', wait: 'gpsWait', denied: 'gpsBlocked', err: 'gpsNoFix'}[S.gps] || 'gpsOff')}</span>`;
  const cc = (l, v) => `<div class="cc"><p class="cap">${l}</p><span class="v">${esc(v[0])}${v[1] ? `<small>${esc(v[1])}</small>` : ''}</span></div>`;
  let body = '';
  if (h) {
    const fs = findsOf(h.id), near = othersNear(h);
    body += cc(T('walked'), tr.length > 1 ? fmtDist(trackDist(tr)) : ['—', '']);
    if (tr.length > 1) { const cv = coverStats(h, near, S.set.sweep); body += cc(T('covered'), fmtArea(cv.mine)); if (near.length) body += cc(T('newGround'), fmtArea(cv.fresh)); }
    body += cc(T('finds'), [String(fs.length), '']);
    const dur = trackDur(tr); if (dur > 60) body += cc(T('time'), fmtDur(dur));
  }
  el.innerHTML = `<div class="srow">${st}${gps}</div>${body}`;
}
function renderCtrls() {
  $('#ctrls').innerHTML = `<button class="btn${S.follow && S.gps === 'ok' ? ' on' : ''}" data-act="locate" aria-label="${T('follow')}" title="${T('follow')} (L)">${ic('locate')}</button>
    <button class="btn" data-act="layer" aria-label="${T(S.layer === 'sat' ? 'toMap' : 'toSat')}" title="${T(S.layer === 'sat' ? 'toMap' : 'toSat')}">${ic('layers')}</button>
    <button class="btn${S.band ? ' on' : ''}" data-act="band" aria-pressed="${S.band}" aria-label="${T('bands')}" title="${T('bands')} (B)">${ic('brush')}</button>
    <button class="btn${S.others ? ' on' : ''}" data-act="others" aria-pressed="${S.others}" aria-label="${T('others')}" title="${T('others')} (H)">${ic('history')}</button>
    <button class="btn" data-act="fit" aria-label="${T('fit')}" title="${T('fit')} (F)">${ic('fit')}</button>`;
}
function renderBar() {
  const h = curHunt(), live = S.rec && S.recId === (h && h.id), n = h ? findsOf(h.id).length : 0;
  $('#bar').innerHTML = `<button class="btn ${live ? 'sec' : 'out'} grow" data-act="rec">${ic(live ? 'pause' : 'play')} ${T(live ? 'pause' : h && h.track && h.track.length ? 'resume' : 'start')}</button>
    <button class="btn pri grow" data-act="log">${ic('camera')} ${T('logFind')}${coarse ? '' : ' <kbd>N</kbd>'}</button>
    <button class="btn out sq lg listb" data-act="sheet" aria-label="${T('findsList')}, ${n}" title="${T('finds')}">${ic('list')}</button>`;
  const lb = $('.listb'); if (lb && n) lb.insertAdjacentHTML('beforeend', `<span class="mono">${n}</span>`), lb.classList.remove('sq'), lb.style.padding = '0 12px';
}
function renderPick() {
  if (!S.pick) { $('#pickbar').innerHTML = ''; return; }
  const f = S.finds.get(S.pick.id), i = f ? findsOf(f.hunt).findIndex(x => x.id === f.id) : -1;
  $('#pickbar').innerHTML = `<p>${T('pickMsg', {n: pad(i + 1)})}</p><button class="btn gh" data-act="cancelpick">${T('cancel')}</button><button class="btn pri" data-act="setpick">${T('setHere')}</button>`;
}
function renderSide() {
  const el = $('#side'), h = curHunt();
  el.classList.toggle('open', S.sheet);
  if (S.view === 'detail' && S.sel && S.finds.has(S.sel)) { renderDetail(el); return; }
  S.view = 'list';
  const fs = h ? findsOf(h.id) : [];
  const head = `<div class="grab"></div><div class="sh"><p class="cap">${T('finds')} · ${fs.length}</p><button class="btn gh sq sm closeb" data-act="sheet" aria-label="${T('closeList')}">${ic('x')}</button></div>`;
  if (!S.loaded) { el.innerHTML = head + `<div class="empty">${MARK(28)}<p>${T('loadingFinds')}</p></div>`; return; }
  if (!h) { el.innerHTML = head + `<div class="empty"><h3 class="disp">${T('noHunts')}</h3><p>${T('noHuntsBody')}</p></div>`; return; }
  if (!fs.length) { el.innerHTML = head + `<div class="empty"><h3 class="disp">${T('emptyTitle')}</h3><p>${T('emptyBody')}</p></div>`; return; }
  el.innerHTML = head + '<ol class="spine">' + fs.map((f, i) => {
    const on = f.id === S.sel, bits = [fmtTime(f.at)];
    if (Number.isFinite(f.depth)) bits.push(f.depth + ' ' + t('u_cm')); if (Number.isFinite(f.vdi)) bits.push(t('idShort', {v: f.vdi}));
    const ph = Array.isArray(f.photos) && f.photos[0];
    return `<li><button class="fi${on ? ' on' : ''}" data-act="sel" data-id="${esc(f.id)}"><span class="node${on ? ' lit' : ''}${hasLoc(f) ? '' : ' un'}">${pad(i + 1)}</span><span class="fb"><span class="ft"><b dir="auto">${esc(f.title)}</b><span class="tag">${esc(catLabel(f.cat))}</span></span><span class="fm">${esc(bits.join(' · '))}</span>${hasLoc(f) ? '' : `<span class="pip">${T('noLocation')}</span>`}</span>${ph ? `<img class="thumb" data-pid="${esc(ph.t)}" alt="">` : '<span></span>'}</button></li>`;
  }).join('') + '</ol>';
  hydrate(el);
}
function renderDetail(el) {
  const f0 = S.finds.get(S.sel), fs = findsOf(f0.hunt), i = fs.findIndex(x => x.id === S.sel), f = fs[i], h = S.hunts.get(f.hunt), photos = Array.isArray(f.photos) ? f.photos : [];
  const ll = hasLoc(f) ? `${f.lat.toFixed(6)},${f.lon.toFixed(6)}` : '';
  el.innerHTML = `<div class="grab"></div><div class="dti"><div class="dh"><div class="dn">${pad(i + 1)}</div><div><p class="cap">${T('find')} · ${esc(fmtDate(f.at))}, ${esc(fmtTime(f.at))}</p><h2 class="disp"><bdi>${esc(f.title)}</bdi></h2></div><button class="btn gh sq" data-act="back" aria-label="${T('back')}">${ic('x')}</button></div>
    ${photos.length ? `<div class="gal" id="gal" tabindex="0" aria-label="${T('photosAria')}">${photos.map((p, j) => `<button data-act="lb" data-lbpid="${esc(p.f || p.t)}" aria-label="${T('openPhoto', {n: j + 1})}"><img data-pid="${esc(p.f || p.t)}" alt="${T('photoN', {n: j + 1})}"></button>`).join('')}</div>${photos.length > 1 ? `<div class="gnav"><span class="hint">${T('photosN', {n: photos.length})}</span><button class="btn gh sq sm" data-act="gprev" aria-label="${T('prevPhoto')}">${ic('left')}</button><button class="btn gh sq sm" data-act="gnext" aria-label="${T('nextPhoto')}">${ic('right')}</button></div>` : ''}` : ''}
    <dl class="meta"><dt>${T('category')}</dt><dd>${esc(catLabel(f.cat))}</dd>
      <dt>${T('depth')}</dt><dd class="mono">${Number.isFinite(f.depth) ? esc(f.depth) + ' ' + T('u_cm') : '—'}</dd>
      <dt>${T('signalId')}</dt><dd class="mono">${Number.isFinite(f.vdi) ? esc(f.vdi) : '—'}</dd>
      <dt>${T('location')}</dt><dd>${hasLoc(f) ? `<span class="mono">${esc(fmtLL(f))}</span><span class="hint">${esc(SRC(f.src))}${Number.isFinite(f.acc) ? ' <bdi dir="ltr">±' + esc(fmtAcc(f.acc)) + '</bdi> ' + T('u_m') : ''}</span>` : `<span class="pip">${T('noLocation')}</span>`}</dd>
      ${hasLoc(f) ? `<dt>${T('fromYou')}</dt><dd class="mono" id="dist">—</dd>` : ''}
      <dt>${T('hunt')}</dt><dd><bdi>${esc(h ? h.name : '')}</bdi></dd></dl>
    ${f.notes ? `<p class="notes">${esc(f.notes)}</p>` : ''}
    <div class="links">${ll ? `<button class="btn out sm" data-act="showmap">${ic('cross')} ${T('showOnMap')}</button><a class="btn out sm" href="https://www.google.com/maps/search/?api=1&amp;query=${ll}" target="_blank" rel="noopener">${ic('ext')} Google Maps</a>` : ''}</div>
    <div class="acts"><button class="btn sec" data-act="edit">${ic('pencil')} ${T('edit')}</button><button class="btn out" data-act="pick">${ic('cross')} ${T(hasLoc(f) ? 'moveOnMap' : 'placeOnMap')}</button><span class="sp"></span><button class="btn gh" data-act="delfind" style="color:var(--danger)">${ic('trash')} ${T('del')}</button></div></div>`;
  hydrate(el); updateDist();
}
function updateDist() {
  const d = $('#dist'), f = S.sel && S.finds.get(S.sel); if (!d || !hasLoc(f)) return;
  if (!S.fix) { d.textContent = t('gpsNoFix'); return; }
  const a = [S.fix.lat, S.fix.lon], b = [f.lat, f.lon]; d.textContent = `${fmtDist(hav(a, b)).join(' ')} ${compass(bearing(a, b))}`;
}
function select(id) {
  S.sel = id; S.view = 'detail'; S.sheet = true; render();
  const f = S.finds.get(id); if (hasLoc(f) && !map.getBounds().pad(-0.1).contains([f.lat, f.lon])) { S.follow = false; map.panTo([f.lat, f.lon]); renderCtrls(); }
}

/* ---------- modal + menu ---------- */
const modal = $('#modal'); let M = null;
function openModal(html, opts) {
  M = Object.assign({}, opts, {prev: document.activeElement});
  modal.innerHTML = `<div class="scrim" data-act="mcancel"></div><div class="dlg" role="dialog" aria-modal="true" aria-labelledby="mt">${html}</div>`;
  modal.hidden = false;
  const first = modal.querySelector('[autofocus]') || modal.querySelector('input:not([type=hidden]),select,textarea,button');
  if (first && !coarse) first.focus();
}
function closeModal() { const p = M && M.prev; modal.hidden = true; modal.innerHTML = ''; M = null; if (p && p.focus && document.contains(p)) p.focus(); }
function confirmDlg(title, body, ok) {
  return new Promise(res => openModal(`<form><div class="dlh"><h2 id="mt" class="dt disp">${esc(title)}</h2></div><div class="dlb"><p class="muted" style="margin:0;font-size:14px;line-height:20px">${esc(body)}</p></div><div class="dlf"><button type="button" class="btn gh" data-act="mcancel">${T('cancel')}</button><button type="submit" class="btn dan">${esc(ok)}</button></div></form>`,
    {onOk: () => { closeModal(); res(true); }, onCancel: () => { closeModal(); res(false); }}));
}
let installEvt = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; });
function openMenu() {
  const m = $('#menu'), b = $('#menuBtn'), h = curHunt(), r = b.getBoundingClientRect();
  const it = (act, icn, label, cls = '') => `<button class="mi ${cls}" role="menuitem" data-act="${act}">${ic(icn)}${T(label)}</button>`;
  const langs = `<div class="langs" role="group" aria-label="${T('language')}">${LANGS.map(([k, l]) => `<button class="lgb${k === LANG ? ' on' : ''}" data-act="lang" data-l="${k}" lang="${k}" aria-pressed="${k === LANG}">${l}</button>`).join('')}</div><div class="msep"></div>`;
  m.innerHTML = langs + it('newhunt', 'plus', 'newHunt') + (h ? it('rename', 'pencil', 'renameHunt') : '') + '<div class="msep"></div>'
    + (h ? it('gpx', 'route', 'importGpx') + it('expgpx', 'download', 'exportGpx') + it('csv', 'download', 'exportCsv') + '<div class="msep"></div>' : '')
    + it('backup', 'download', 'backup') + it('restore', 'upload', 'restore') + it('settings', 'sliders', 'settings')
    + (installEvt ? it('install', 'phone', 'install') : '') + (h ? '<div class="msep"></div>' + it('delhunt', 'trash', 'deleteHunt', 'dng') : '');
  m.hidden = false; m.style.top = (r.bottom + 6) + 'px';
  if (document.documentElement.dir === 'rtl') { m.style.left = Math.max(8, r.left) + 'px'; m.style.right = 'auto'; } else { m.style.right = Math.max(8, innerWidth - r.right) + 'px'; m.style.left = 'auto'; }
  b.setAttribute('aria-expanded', 'true'); const f = m.querySelector('.mi'); if (f && !coarse) f.focus();
}
function closeMenu() { $('#menu').hidden = true; $('#menuBtn').setAttribute('aria-expanded', 'false'); }
function huntDlg(h) {
  openModal(`<form><div class="dlh"><p class="cap">${T(h ? 'rename' : 'new')}</p><h2 id="mt" class="dt disp">${T(h ? 'editHunt' : 'startAHunt')}</h2><button type="button" class="btn gh sq" data-act="mcancel" aria-label="${T('close')}">${ic('x')}</button></div>
    <div class="dlb"><label class="fld"><span>${T('name')}</span><input class="inp" id="hName" maxlength="80" autofocus value="${esc(h ? h.name : defaultName())}" placeholder="${T('namePh')}"></label><label class="fld"><span>${T('date')}</span><input class="inp" type="date" id="hDate" value="${toLocalInput(h ? h.date : Date.now()).slice(0, 10)}"></label></div>
    <div class="dlf"><button type="button" class="btn gh" data-act="mcancel">${T('cancel')}</button><button type="submit" class="btn pri">${T(h ? 'save' : 'startHunt')}</button></div></form>`,
    {onOk: async () => {
      const name = $('#hName').value.trim() || defaultName(), dv = $('#hDate').value, date = dv ? new Date(dv + 'T12:00').getTime() : Date.now();
      try {
        if (h) await putHunt(Object.assign(h, {name, date}));
        else { if (S.rec) await pauseRec(true); await createHunt(name, date); S.sel = null; S.view = 'list'; }
        closeModal(); render();
      } catch (e) { saveErr(); }
    }});
}
function settingsDlg() {
  const s = S.set;
  openModal(`<form><div class="dlh"><p class="cap">${T('settings')}</p><h2 id="mt" class="dt disp">${T('settingsTitle')}</h2><button type="button" class="btn gh sq" data-act="mcancel" aria-label="${T('close')}">${ic('x')}</button></div>
    <div class="dlb"><div class="g2">
      <label class="fld"><span>${T('sweep')}</span><select class="inp" id="sSweep">${SWEEPS.map(v => `<option value="${v}"${v === s.sweep ? ' selected' : ''}>${nf(v, v % 1 ? 2 : 0)} ${T('u_m')}</option>`).join('')}</select></label>
      <label class="fld"><span>${T('ignoreAcc')}</span><select class="inp" id="sAcc">${ACCS.map(v => `<option value="${v}"${v === s.maxAcc ? ' selected' : ''}>\u2066±${nf(v, v % 1 ? 1 : 0)}\u2069 ${T('u_m')}${v < 1 ? ' (RTK)' : ''}</option>`).join('')}</select></label></div>
      <p class="hint">${T('sweepHint')}</p>
      <label class="chk"><input type="checkbox" id="sSmooth"${s.smooth ? ' checked' : ''}> ${T('smooth')}</label>
      <p class="hint">${T('smoothHint')}</p>
      <label class="chk"><input type="checkbox" id="sWake"${s.wake ? ' checked' : ''}> ${T('wake')}</label>
      <details class="rcv"><summary>${T('rcvTitle')}</summary>
        <p>${T('rcvIntro')}</p>
        <p><b>iPhone:</b> ${T('rcvIphone')}</p>
        <p><b>Android:</b> ${T('rcvAndroid')}</p>
        <p>${T('rcvThen')}</p></details>
      <p class="hint" id="sStore"></p></div>
    <div class="dlf"><button type="button" class="btn gh" data-act="mcancel">${T('cancel')}</button><button type="submit" class="btn pri">${T('save')}</button></div></form>`,
    {onOk: () => {
      const sm = $('#sSmooth').checked; if (sm !== S.set.smooth) kfReset();
      S.set = {sweep: +$('#sSweep').value || 1, maxAcc: +$('#sAcc').value || 20, wake: $('#sWake').checked, smooth: sm}; LS.set('settings', S.set);
      if (S.rec) wake(S.set.wake); closeModal(); render();
    }});
  if (navigator.storage && navigator.storage.estimate) navigator.storage.estimate().then(e => { const el = $('#sStore'); if (el) el.textContent = t('storage', {mb: nf(e.usage / 1048576, 1)}); }).catch(() => {});
}

/* ---------- find form ---------- */
let F = null;
function locOptions() {
  const h = F.huntId && S.hunts.get(F.huntId), at = fromLocalInput($('#fAt') ? $('#fAt').value : '') || Date.now(), o = F.orig, opts = [];
  if (o && hasLoc(o)) opts.push(['keep', t('locKeep', {ll: fmtLL(o)})]);
  const fresh = S.fix && Date.now() - S.fix.t < 60000, av = avgResult(F.avg);
  if (fresh || av) opts.push(['gps', gpsLabel(av)]);
  if (F.photoLoc) opts.push(['photo', t('locPhoto', {ll: fmtLL(F.photoLoc)})]);
  if (h && onTrack(h.track, at)) opts.push(['track', t('locTrack', {time: fmtTime(at)})]);
  opts.push(['manual', t('locManual')], ['map', t('locMap')], ['none', t('locNone')]);
  let def = F.mode && opts.some(x => x[0] === F.mode) ? F.mode : null;
  if (!def) {
    const late = Math.abs(at - Date.now()) > 15 * 60000;
    const order = o && hasLoc(o) ? ['keep'] : late ? ['photo', 'track', 'map'] : ['gps', 'photo', 'track', 'map'];
    def = order.find(k => opts.some(x => x[0] === k)) || 'map';
  }
  return {opts, def};
}
function avgResult(samples) {
  if (!samples || !samples.length) return null;
  const accs = samples.map(s => s.acc).sort((a, b) => a - b), med = accs[accs.length >> 1];
  const use = samples.filter(s => s.acc <= med * 2);
  let sw = 0, la = 0, lo = 0;
  for (const s of use) { const w = 1 / (s.acc * s.acc); sw += w; la += w * s.lat; lo += w * s.lon; }
  const dur = (use[use.length - 1].t - use[0].t) / 1000, nEff = Math.max(1, Math.min(use.length, dur / 5 + 1));
  const acc = Math.max(Math.sqrt(1 / sw) * Math.sqrt(use.length / nEff), accs[0] * 0.35);
  return {lat: la / sw, lon: lo / sw, acc, n: use.length, dur};
}
const gpsLabel = av => av && av.n > 1 ? t('locAvg', {n: av.n, acc: pm(av.acc), u: t('u_m')}) : t('locNow', {acc: pm(S.fix ? S.fix.acc : 0), u: t('u_m')});
function updateAvg() {
  const sel = $('#fLocMode'); if (!F || !sel) return;
  const o = sel.querySelector('option[value=gps]');
  if (!o) { renderLoc(); return; }
  o.textContent = gpsLabel(avgResult(F.avg));
  if (sel.value === 'gps') $('#locHint').textContent = avgHint();
}
const avgHint = () => F && F.avg && F.avg.length > 1 ? t('avgHint', {s: Math.round((F.avg[F.avg.length - 1].t - F.avg[0].t) / 1000)}) : t('avgHint0');
function renderLoc() {
  if (!F || !$('#fLocMode')) return;
  const {opts, def} = locOptions(); const sel = $('#fLocMode');
  sel.innerHTML = opts.map(([k, l]) => `<option value="${k}"${k === def ? ' selected' : ''}>${esc(l)}</option>`).join('');
  $('#fLocWrap').hidden = def !== 'manual';
  const c = parseCoords($('#fLoc').value), v = $('#fLoc').value.trim();
  $('#locHint').className = 'hint' + (def === 'manual' && v && !c ? ' warn' : '');
  $('#locHint').textContent = def === 'manual' ? (v && !c ? t('notCoords') : '') : def === 'map' ? t('placeHint') : def === 'gps' && F.avg ? avgHint() : '';
  $('#atHint').textContent = F.photoTime ? t('timeFromPhoto') : '';
}
function openFind(id) {
  closeMenu();
  const o = id ? S.finds.get(id) : null, h = o ? S.hunts.get(o.hunt) : curHunt(), n = o ? findsOf(o.hunt).findIndex(x => x.id === id) + 1 : 0;
  F = {id, orig: o, huntId: o ? o.hunt : h && h.id, photos: o && Array.isArray(o.photos) ? o.photos.slice() : [], added: [], removed: [], tmp: [], photoLoc: null, photoTime: false, timeTouched: !!o, mode: null, avg: watchId != null ? (S.raw && Date.now() - S.raw.t < 3000 ? [S.raw] : []) : null, avgStart: Date.now()};
  const loc = o && hasLoc(o) ? `${o.lat.toFixed(6)}, ${o.lon.toFixed(6)}` : '';
  openModal(`<form><div class="dlh"><p class="cap">${o ? T('findN', {n: pad(n)}) : T('newFind')}${h ? ' · <bdi>' + esc(h.name) + '</bdi>' : ''}</p><h2 id="mt" class="dt disp">${T(o ? 'editFind' : 'logAFind')}</h2><button type="button" class="btn gh sq" data-act="mcancel" aria-label="${T('close')}">${ic('x')}</button></div>
    <div class="dlb"><div class="tiles" id="tiles"></div>
    <div class="g2">
      <label class="fld s2"><span>${T('whatIsIt')}</span><input class="inp" id="fTitle" maxlength="120" placeholder="${T('titlePh')}" value="${esc(o ? o.title : '')}"></label>
      <label class="fld"><span>${T('category')}</span><select class="inp" id="fCat">${CATS.map(c => `<option value="${c[0]}"${(o ? catKey(o.cat) : 'coin') === c[0] ? ' selected' : ''}>${T('cat_' + c[0])}</option>`).join('')}</select></label>
      <div class="fld"><label class="fld"><span>${T('foundAt')}</span><input class="inp" type="datetime-local" id="fAt" value="${toLocalInput(o ? o.at : Date.now())}"></label><p class="hint" id="atHint"></p></div>
      <label class="fld"><span>${T('depthCm')}</span><input class="inp" type="number" inputmode="decimal" min="0" max="500" step="any" id="fDepth" value="${o && Number.isFinite(o.depth) ? esc(o.depth) : ''}"></label>
      <label class="fld"><span>${T('signalId')}</span><input class="inp" type="number" inputmode="numeric" min="-99" max="999" step="any" id="fVdi" placeholder="${T('vdiPh')}" value="${o && Number.isFinite(o.vdi) ? esc(o.vdi) : ''}"></label>
      <div class="fld s2"><label class="fld"><span>${T('location')}</span><select class="inp" id="fLocMode"></select></label><div id="fLocWrap" hidden><input class="inp mono" id="fLoc" placeholder="${T('coordsPh')}" value="${esc(loc)}" autocomplete="off" dir="ltr" aria-label="${T('coords')}"></div><p class="hint" id="locHint"></p></div>
      <label class="fld s2"><span>${T('notes')}</span><textarea class="inp" id="fNotes" rows="3" maxlength="2000" placeholder="${T('notesPh')}">${esc(o ? o.notes : '')}</textarea></label>
    </div></div>
    <div class="dlf"><span class="hint" id="upHint"></span><button type="button" class="btn gh" data-act="mcancel">${T('cancel')}</button><button type="submit" class="btn pri" id="fSave">${T('saveFind')}${coarse ? '' : ' <kbd>⌘⏎</kbd>'}</button></div></form>`,
    {onOk: saveFind, onCancel: () => { const f = F; F = null; closeModal(); for (const p of f.added) dropPhoto(p); }});
  renderTiles(); renderLoc();
}
function renderTiles() {
  const el = $('#tiles'); if (!el || !F) return;
  el.innerHTML = F.photos.map((p, i) => `<div class="tile"><img data-pid="${esc(p.t)}" alt="${T('photoN', {n: i + 1})}"><button type="button" class="tx" data-act="rmphoto" data-i="${i}" aria-label="${T('removePhoto', {n: i + 1})}">${ic('x')}</button></div>`).join('')
    + F.tmp.map(() => `<div class="tile" aria-label="${T('processingPhoto')}">${MARK(24)}</div>`).join('')
    + (coarse ? `<button type="button" class="tile add" data-act="cam">${ic('camera')}<span>${T('takePhoto')}</span></button>` : '') + `<button type="button" class="tile add" data-act="pics">${ic('image')}<span>${T(coarse ? 'fromGallery' : 'addPhotos')}</span></button>`;
  hydrate(el);
  $('#fSave').disabled = F.tmp.length > 0; $('#upHint').textContent = F.tmp.length ? t('processingPhotos') : '';
}
async function shrink(file, max, q) {
  try {
    const bmp = await createImageBitmap(file, {imageOrientation: 'from-image'});
    const k = Math.min(1, max / Math.max(bmp.width, bmp.height)), cv = document.createElement('canvas');
    cv.width = Math.round(bmp.width * k); cv.height = Math.round(bmp.height * k);
    cv.getContext('2d').drawImage(bmp, 0, 0, cv.width, cv.height); if (bmp.close) bmp.close();
    return await new Promise(r => cv.toBlob(r, 'image/jpeg', q));
  } catch (e) { return null; }
}
async function addPhoto(file) {
  const me2 = F, key = rid('t'); me2.tmp.push(key); renderTiles();
  try {
    const ex = window.exifr;
    const [gps, meta] = await Promise.all([ex ? ex.gps(file).catch(() => null) : null, ex ? ex.parse(file, ['DateTimeOriginal']).catch(() => null) : null]);
    const [full, th] = await Promise.all([shrink(file, 1600, .82), shrink(file, 360, .72)]);
    const p = {t: rid('p_'), f: rid('p_')};
    await idb.put('photos', {id: p.t, blob: th || file}); await idb.put('photos', {id: p.f, blob: full || file});
    if (F !== me2) { dropPhoto(p); return; }
    me2.photos.push(p); me2.added.push(p);
    if (gps && Number.isFinite(gps.latitude) && Number.isFinite(gps.longitude) && !me2.photoLoc) me2.photoLoc = {lat: gps.latitude, lon: gps.longitude};
    const dt = meta && meta.DateTimeOriginal;
    if (dt instanceof Date && !isNaN(dt) && !me2.timeTouched && !me2.photoTime && Math.abs(dt.getTime() - Date.now()) > 5 * 60000) { me2.photoTime = true; $('#fAt').value = toLocalInput(dt.getTime()); }
  } catch (e) { toast(t('photoErr', {name: iso(file.name)})); }
  finally { me2.tmp = me2.tmp.filter(k => k !== key); if (F === me2) { renderTiles(); renderLoc(); } }
}
async function saveFind() {
  if (!F || F.tmp.length) return;
  const btn = $('#fSave'); btn.disabled = true;
  try {
    let h = F.huntId && S.hunts.get(F.huntId);
    if (!h) h = await createHunt(defaultName(), Date.now());
    const cat = catKey($('#fCat').value), at = fromLocalInput($('#fAt').value), when = Number.isFinite(at) ? at : Date.now(), mode = $('#fLocMode').value, o = F.orig;
    let loc = null, src = null, acc = null;
    if (mode === 'keep' && hasLoc(o)) { loc = o; src = o.src; acc = o.acc; }
    else if (mode === 'gps') { const av = avgResult(F.avg); if (av && av.n > 1) loc = av; else if (S.fix) loc = S.fix; if (loc) { src = 'gps'; acc = +loc.acc.toFixed(loc.acc < 10 ? 2 : 0); } }
    else if (mode === 'photo' && F.photoLoc) { loc = F.photoLoc; src = 'photo'; }
    else if (mode === 'track') { loc = onTrack(h.track, when); src = loc ? 'track' : null; }
    else if (mode === 'manual') { loc = parseCoords($('#fLoc').value); if (!loc) { btn.disabled = false; toast(t('coordsErr')); return; } src = 'manual'; }
    const f = {id: F.id || rid('f_'), hunt: h.id, title: $('#fTitle').value.trim() || catLabel(cat), cat, at: when, depth: num($('#fDepth').value), vdi: num($('#fVdi').value), notes: $('#fNotes').value.trim(),
      lat: loc ? +loc.lat.toFixed(7) : null, lon: loc ? +loc.lon.toFixed(7) : null, src, acc, photos: F.photos, created: o && o.created || Date.now()};
    await putFind(f); persist();
    for (const p of F.removed) dropPhoto(p);
    const isNew = !F.id; F = null; closeModal();
    S.hunt = h.id; S.sel = f.id; S.view = 'detail';
    if (mode === 'map') { startPick(f.id); return; }
    S.sheet = !coarse || !isNew; render();
    toast(isNew ? (loc ? t('findLogged', {src: SRC(src), acc: acc ? ' ' + pm(acc) + ' ' + t('u_m') : ''}) : t('findLoggedNoLoc')) : t('findUpdated'));
  } catch (e) { btn.disabled = false; saveErr(); }
}
function startPick(id) {
  const f = S.finds.get(id); if (!f) return;
  S.pick = {id}; S.sheet = false; S.follow = false;
  const c = hasLoc(f) ? [f.lat, f.lon] : S.fix ? [S.fix.lat, S.fix.lon] : null;
  if (c) map.setView(c, Math.max(map.getZoom(), 19));
  render();
}
async function setPick() {
  const f = S.finds.get(S.pick && S.pick.id); if (!f) return;
  const c = map.getCenter();
  try { await putFind(Object.assign({}, f, {lat: +c.lat.toFixed(7), lon: +c.lng.toFixed(7), src: 'map', acc: null})); S.pick = null; S.sel = f.id; S.view = 'detail'; S.sheet = true; render(); toast(t('findPlaced')); }
  catch (e) { saveErr(); }
}

/* ---------- import / export ---------- */
function download(name, data, type) { const u = URL.createObjectURL(data instanceof Blob ? data : new Blob([data], {type})); const a = document.createElement('a'); a.href = u; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 5000); }
const fileName = s => (String(s || 'hunt').toLowerCase().replace(/[^a-z0-9֐-׿]+/g, '-').replace(/^-|-$/g, '') || 'hunt');
function parseGpx(text) {
  const x = new DOMParser().parseFromString(text, 'application/xml'); if (x.getElementsByTagName('parsererror').length) return [];
  const out = []; const tm = e => { const te = e.getElementsByTagNameNS('*', 'time')[0]; const t = te ? Date.parse(te.textContent.trim()) / 1000 : 0; return Number.isFinite(t) ? t : 0; };
  let groups = [...x.getElementsByTagNameNS('*', 'trkseg')].map(s => [...s.getElementsByTagNameNS('*', 'trkpt')]);
  if (!groups.some(g => g.length)) groups = [...x.getElementsByTagNameNS('*', 'rte')].map(r => [...r.getElementsByTagNameNS('*', 'rtept')]);
  for (const g of groups) g.forEach((e, i) => { const la = +e.getAttribute('lat'), lo = +e.getAttribute('lon'); if (Number.isFinite(la) && Number.isFinite(lo) && Math.abs(la) <= 90 && Math.abs(lo) <= 180) out.push([la, lo, tm(e), 0, i === 0 ? 1 : 0]); });
  return out;
}
function thin(pts) { const out = []; let last = null, carry = 0; for (const p of pts) { if (!last || p[4] || carry || hav(last, p) >= 1.5) { out.push([+p[0].toFixed(7), +p[1].toFixed(7), Math.round(p[2] || 0), Math.round(p[3] || 0), p[4] || carry || !last ? 1 : 0]); last = p; carry = 0; } } return out; }
async function importGpx(file) {
  let h = curHunt(); if (!h) h = await createHunt(file.name.replace(/\.[^.]+$/, '').slice(0, 80) || defaultName(), Date.now());
  let pts = []; try { pts = parseGpx(await file.text()); } catch (e) {}
  if (pts.length < 2) { toast(t('noTrackPts', {name: iso(file.name)})); return; }
  if (S.rec && S.recId === h.id) await pauseRec(true);
  const add = thin(pts), had = h.track && h.track.length;
  if (had && !(await confirmDlg(t('hasTrackTitle'), t('hasTrackBody'), t('addToTrack')))) return;
  const track = (had ? h.track.concat(add) : add).sort((a, b) => (a[2] || 0) - (b[2] || 0));
  try {
    await putHunt(Object.assign(h, {track, trackName: file.name.slice(0, 120)}));
    let placed = 0;
    for (const f of findsOf(h.id)) { if (hasLoc(f) && f.src !== 'track') continue; const t = onTrack(track, f.at); if (!t) continue; await putFind(Object.assign({}, f, {lat: +t.lat.toFixed(7), lon: +t.lon.toFixed(7), src: 'track'})); placed++; }
    render(); fitHunt(h);
    const parts = [t('imported', {d: fmtDist(trackDist(add)).join(' ')})]; if (placed) parts.push(t('placedByTime', {n: placed})); if (!add[0][2]) parts.push(t('noTimestamps'));
    toast(parts.length > 1 ? parts.join('. ') + '.' : parts[0]);
  } catch (e) { saveErr(); }
}
const xesc = s => String(s ?? '').replace(/[<>&"']/g, c => ({'<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;'}[c]));
function gpxText(h) {
  const iso = ms => new Date(ms).toISOString(), fs = findsOf(h.id);
  const w = fs.map((f, i) => ({f, n: i + 1})).filter(o => hasLoc(o.f)).map(({f, n}) => `  <wpt lat="${f.lat}" lon="${f.lon}"><time>${iso(f.at)}</time><name>${pad(n)} ${xesc(f.title)}</name><desc>${xesc([catLabel(f.cat), Number.isFinite(f.depth) ? f.depth + ' cm' : '', Number.isFinite(f.vdi) ? 'ID ' + f.vdi : '', f.notes].filter(Boolean).join(' · '))}</desc><type>${catKey(f.cat)}</type></wpt>`).join('\n');
  const sg = []; let cur = null; for (const p of h.track || []) { if (!cur || p[4]) { cur = []; sg.push(cur); } cur.push(p); }
  const trk = sg.length ? `  <trk><name>${xesc(h.name)}</name>\n${sg.map(s => `    <trkseg>\n${s.map(p => `      <trkpt lat="${p[0]}" lon="${p[1]}">${p[2] ? `<time>${iso(p[2] * 1000)}</time>` : ''}</trkpt>`).join('\n')}\n    </trkseg>`).join('\n')}\n  </trk>` : '';
  return `<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="Groundtruth" xmlns="http://www.topografix.com/GPX/1/1">\n  <metadata><name>${xesc(h.name)}</name></metadata>\n${w}\n${trk}\n</gpx>\n`;
}
function csvText(h) {
  const q = s => { s = String(s ?? ''); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
  const rows = [['number', 'title', 'category', 'found_at', 'latitude', 'longitude', 'location_source', 'accuracy_m', 'depth_cm', 'signal_id', 'notes', 'photos'].join(',')];
  findsOf(h.id).forEach((f, i) => rows.push([i + 1, q(f.title), catKey(f.cat), toLocalInput(f.at).replace('T', ' '), hasLoc(f) ? f.lat : '', hasLoc(f) ? f.lon : '', f.src || '', Number.isFinite(f.acc) ? f.acc : '', Number.isFinite(f.depth) ? f.depth : '', Number.isFinite(f.vdi) ? f.vdi : '', q(f.notes), (f.photos || []).length].join(',')));
  return '﻿' + rows.join('\r\n') + '\r\n';
}
const toDataURL = b => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(r.error); r.readAsDataURL(b); });
async function backup() {
  toast(t('preparingBackup'));
  try {
    await flush();
    const photos = [];
    for (const p of await idb.all('photos')) if (p.blob) photos.push({id: p.id, data: await toDataURL(p.blob)});
    const data = JSON.stringify({app: 'groundtruth', v: 1, exported: new Date().toISOString(), hunts: [...S.hunts.values()], finds: [...S.finds.values()], photos});
    download(`groundtruth-backup-${toLocalInput(Date.now()).slice(0, 10)}.json`, data, 'application/json');
  } catch (e) { toast(t('backupErr')); }
}
async function restore(file) {
  let d; try { d = JSON.parse(await file.text()); } catch (e) { toast(t('notBackup')); return; }
  if (!d || d.app !== 'groundtruth' || !Array.isArray(d.hunts) || !Array.isArray(d.finds)) { toast(t('notBackup')); return; }
  try {
    let n = 0;
    for (const p of d.photos || []) { if (typeof p.id !== 'string' || typeof p.data !== 'string' || !p.data.startsWith('data:image/')) continue; const blob = await (await fetch(p.data)).blob(); await idb.put('photos', {id: p.id, blob}); }
    for (const h of d.hunts) { if (typeof h.id !== 'string') continue; await putHunt({id: h.id, name: String(h.name || 'Hunt').slice(0, 80), date: +h.date || Date.now(), track: Array.isArray(h.track) ? h.track.filter(p => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1])) : [], trackName: h.trackName ? String(h.trackName).slice(0, 120) : undefined, created: +h.created || Date.now()}); }
    for (const f of d.finds) { if (typeof f.id !== 'string' || typeof f.hunt !== 'string') continue; await putFind(Object.assign({}, f, {title: String(f.title || 'Find').slice(0, 120), notes: String(f.notes || '').slice(0, 2000), photos: Array.isArray(f.photos) ? f.photos.filter(p => p && typeof p.t === 'string') : []})); n++; }
    persist(); render(); toast(t('restored', {hunts: t('huntsN', {n: d.hunts.length}), finds: t('findsN', {n})}));
  } catch (e) { saveErr(); }
}
async function delFind(id) {
  const f = S.finds.get(id); if (!f) return;
  if (!(await confirmDlg(t('delFindTitle'), t('delFindBody', {title: iso(f.title)}), t('delFindBtn')))) return;
  try { S.finds.delete(id); await idb.del('finds', id); (f.photos || []).forEach(dropPhoto); S.sel = null; S.view = 'list'; render(); toast(t('findDeleted')); } catch (e) { saveErr(); }
}
async function delHunt() {
  const h = curHunt(); if (!h) return; const fs = findsOf(h.id);
  if (!(await confirmDlg(t('delHuntTitle', {name: iso(h.name)}), t('delHuntBody', {finds: t('findsN', {n: fs.length})}), t('delHuntBtn')))) return;
  try {
    if (S.rec && S.recId === h.id) await pauseRec(true);
    for (const f of fs) { S.finds.delete(f.id); await idb.del('finds', f.id); (f.photos || []).forEach(dropPhoto); }
    S.hunts.delete(h.id); await idb.del('hunts', h.id); S.hunt = null; S.sel = null; S.view = 'list'; render(); toast(t('huntDeleted'));
  } catch (e) { saveErr(); }
}

/* ---------- events ---------- */
document.addEventListener('click', async e => {
  const el = e.target.closest('[data-act]');
  if (!$('#menu').hidden && !e.target.closest('#menu') && !(el && el.dataset.act === 'menu')) closeMenu();
  if (!el) return;
  const a = el.dataset.act, h = curHunt();
  if (el.classList.contains('mi')) closeMenu();
  switch (a) {
    case 'menu': $('#menu').hidden ? openMenu() : closeMenu(); break;
    case 'rec': S.rec && S.recId === (h && h.id) ? pauseRec() : (S.rec ? (await pauseRec(true), startRec()) : startRec()); break;
    case 'log': openFind(null); break;
    case 'sheet': S.sheet = !S.sheet; if (!S.sheet && S.view === 'detail') S.view = 'list'; renderSide(); break;
    case 'sel': select(el.dataset.id); break;
    case 'back': S.view = 'list'; S.sel = null; if (coarse || innerWidth <= 860) S.sheet = true; render(); break;
    case 'edit': if (S.sel) openFind(S.sel); break;
    case 'delfind': if (S.sel) delFind(S.sel); break;
    case 'pick': if (S.sel) startPick(S.sel); break;
    case 'cancelpick': S.pick = null; S.sheet = true; render(); break;
    case 'setpick': setPick(); break;
    case 'showmap': { const f = S.finds.get(S.sel); if (hasLoc(f)) { S.follow = false; map.setView([f.lat, f.lon], Math.max(map.getZoom(), 19)); if (innerWidth <= 860) S.sheet = false; render(); } break; }
    case 'locate': if (S.gps === 'ok' && S.fix) { S.follow = !S.follow || !map.getBounds().contains([S.fix.lat, S.fix.lon]); if (S.follow) map.setView([S.fix.lat, S.fix.lon], Math.max(map.getZoom(), 18)); renderCtrls(); } else { S.follow = true; firstFix = true; startGPS(); renderCtrls(); } break;
    case 'layer': setLayer(S.layer === 'sat' ? 'map' : 'sat'); renderCtrls(); break;
    case 'band': S.band = !S.band; LS.set('band', S.band); restyle(); renderCtrls(); break;
    case 'others': S.others = !S.others; LS.set('others', S.others); drawOthers(); renderCtrls(); break;
    case 'fit': if (!fitHunt()) toast(t('nothingToFit')); break;
    case 'newhunt': huntDlg(null); break;
    case 'rename': if (h) huntDlg(h); break;
    case 'gpx': $('#gpxIn').click(); break;
    case 'expgpx': if (h) download(fileName(h.name) + '.gpx', gpxText(h), 'application/gpx+xml'); break;
    case 'csv': if (h) download(fileName(h.name) + '.csv', csvText(h), 'text/csv'); break;
    case 'backup': backup(); break;
    case 'restore': $('#bakIn').click(); break;
    case 'settings': settingsDlg(); break;
    case 'install': if (installEvt) { installEvt.prompt(); installEvt = null; } break;
    case 'delhunt': delHunt(); break;
    case 'gprev': case 'gnext': { const g = $('#gal'); if (g) g.scrollBy({left: (a === 'gnext' ? 1 : -1) * g.clientWidth, behavior: 'smooth'}); break; }
    case 'lb': if (el.dataset.src) { const lb = $('#lb'); lb.firstElementChild.src = el.dataset.src; lb.hidden = false; } break;
    case 'pics': $('#inPics').click(); break;
    case 'cam': $('#inCam').click(); break;
    case 'rmphoto': if (F) { const [p] = F.photos.splice(+el.dataset.i, 1); if (p) { const j = F.added.indexOf(p); if (j >= 0) { F.added.splice(j, 1); dropPhoto(p); } else F.removed.push(p); } renderTiles(); } break;
    case 'lang': setLang(el.dataset.l); break;
    case 'mcancel': if (M) M.onCancel ? M.onCancel() : closeModal(); break;
  }
});
$('#lb').addEventListener('click', () => { $('#lb').hidden = true; });
modal.addEventListener('submit', e => { e.preventDefault(); if (M && M.onOk) M.onOk(); });
modal.addEventListener('input', e => { if (!F) return; if (e.target.id === 'fAt') { F.timeTouched = true; F.photoTime = false; renderLoc(); } if (e.target.id === 'fLoc') renderLoc(); });
modal.addEventListener('change', e => { if (F && e.target.id === 'fLocMode') { F.mode = e.target.value; renderLoc(); if (F.mode === 'manual') $('#fLoc').focus(); } });
for (const id of ['inPics', 'inCam']) $('#' + id).addEventListener('change', e => { const files = [...e.target.files]; e.target.value = ''; if (F) files.slice(0, 12).forEach(addPhoto); });
$('#gpxIn').addEventListener('change', e => { const f = e.target.files[0]; e.target.value = ''; if (f) importGpx(f); });
$('#bakIn').addEventListener('change', e => { const f = e.target.files[0]; e.target.value = ''; if (f) restore(f); });
$('#huntSel').addEventListener('change', async e => {
  if (S.rec && S.recId !== e.target.value) { await pauseRec(true); toast(t('trackPausedSwitch')); }
  S.hunt = e.target.value; LS.set('hunt', S.hunt); S.sel = null; S.view = 'list'; S.pick = null; render(); fitHunt();
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { if (!$('#lb').hidden) $('#lb').hidden = true; else if (!$('#menu').hidden) closeMenu(); else if (M) M.onCancel ? M.onCancel() : closeModal(); else if (S.pick) { S.pick = null; render(); } else if (S.view === 'detail') { S.view = 'list'; S.sel = null; render(); } else if (S.sheet) { S.sheet = false; renderSide(); } return; }
  if (M) { if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') { e.preventDefault(); if (M.onOk) M.onOk(); } return; }
  if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.metaKey || e.ctrlKey || e.altKey) return;
  const k = e.key.toLowerCase(), acts = {n: 'log', t: 'rec', l: 'locate', b: 'band', h: 'others', f: 'fit'};
  if (acts[k]) { e.preventDefault(); const b = document.querySelector(`[data-act="${acts[k]}"]`); if (b) b.click(); }
});
addEventListener('beforeunload', e => { if (S.rec) { flush(); e.preventDefault(); e.returnValue = ''; } });

function applyLang() {
  const r = document.documentElement; r.lang = LANG; r.dir = LANG === 'he' ? 'rtl' : 'ltr';
  LOC = LOCALES[LANG]; PR = new Intl.PluralRules(LOC);
  $('#huntCap').textContent = t('hunt'); $('#huntSel').setAttribute('aria-label', t('hunt')); $('#menuBtn').setAttribute('aria-label', t('huntMenu'));
  $('#map').setAttribute('aria-label', t('map')); $('#side').setAttribute('aria-label', t('finds')); $('#lb img').alt = t('findPhoto');
  if (bannerKey) banner(bannerKey);
}
function setLang(l) { if (!LOCALES[l]) return; LANG = l; LS.set('lang', l); closeMenu(); applyLang(); render(); }

/* ---------- boot ---------- */
(async () => {
  applyLang(); setLayer(S.layer); render();
  try {
    const [hs, fs] = await Promise.all([idb.all('hunts'), idb.all('finds')]);
    for (const h of hs) { if (!Array.isArray(h.track)) h.track = []; S.hunts.set(h.id, h); }
    for (const f of fs) S.finds.set(f.id, f);
  } catch (e) { banner('storageBlocked'); }
  S.loaded = true;
  if (!S.hunts.size) S.sheet = false;
  render();
  if (!lastView) fitHunt();
  try { const p = navigator.permissions && await navigator.permissions.query({name: 'geolocation'}); if (p && p.state === 'granted') startGPS(); } catch (e) {}
  if (!window.isSecureContext) banner('httpsNeeded');
  if ('serviceWorker' in navigator && window.isSecureContext) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
})();
