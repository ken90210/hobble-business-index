/* HBI in 3D: the current search shown as a street of shopfronts.
   Reads the same data (HBIStore) and the same address-bar search as the text page. */
import * as THREE from "./vendor/three.module.min.js";

const S = window.HBIStore;
const PER_STREET = 20, GAP = 6.05, EYE = 1.72, FRONT = 6.1, DIRECTORY_CATS = ["", "food", "shops", "leisure"];
const calmQuery = matchMedia("(prefers-reduced-motion: reduce)");
const TV = /AFT|SMART-?TV|SmartTV|GoogleTV|Android TV|Tizen|Web0S|webOS|BRAVIA/i.test(navigator.userAgent) || /[?&]tv=1/.test(location.search);

function params() {
  const p = new URLSearchParams(location.hash.split("?")[1] || "");
  return { q: p.get("q") || "", place: p.get("place") || "", cat: p.get("cat") || "", hiring: p.get("hiring") === "1" };
}

const F = window.HBIFront;
const outward = (pc) => (String(pc || "").trim().split(/\s+/)[0] || "");
const streetId = () => { const m = location.hash.match(/^#\/street\/([^?]+)/); return m ? decodeURIComponent(m[1]) : ""; };

function member(b) {
  const cat = S.category(b.category);
  return { id: b.slug, name: b.name, kind: b.type || (cat && cat.name) || "", category: b.category, tags: b.tags, where: b.area || "", line: b.tagline || "",
    href: `#/b/${encodeURIComponent(b.slug)}`, hiring: !!b.hiring, badge: b.sample ? "Draft profile" : "" };
}
function listing(l) {
  const addr = String(l.address || "").replace(/,\s*LONDON$/i, "");
  return { id: l.hobble_id, name: l.name, kind: l.subcategory || "", where: l.local_authority || "", line: [addr, l.postcode].filter(Boolean).join(", "), address: addr, postcode: l.postcode, lat: l.lat, lng: l.lng,
    href: `#/l/${l.hobble_id}`, hiring: false, badge: l.claimed ? "Verified by owner" : "" };
}
/* The business on its own road, with its real neighbours: odd house numbers on the left, even on the right. */
async function realStreet(l) {
  const [out, inn] = String(l.postcode || "").split(/\s+/);
  let rows = [];
  if (inn) rows = (await S.searchDirectory({ place: `${out} ${inn[0]}`, limit: 50 })).rows;
  const road = String(l.street || "").trim(), me = listing(l);
  const num = (a) => { const m = String(a).replace(/\b(flat|unit|floor|shop)\s*\w+/gi, "").match(/(\d+)/); return m ? +m[1] : null; };
  const far = (r) => (r.lat && l.lat ? Math.hypot(r.lat - l.lat, (r.lng - l.lng) * 0.62) * 111000 : 9e5);
  const near = rows.filter((r) => r.hobble_id !== l.hobble_id && road && r.address.toLowerCase().includes(road.toLowerCase())).sort((x, y) => far(x) - far(y)).slice(0, PER_STREET - 1).map(listing);
  if (near.length < 3) return { list: [me, ...rows.filter((r) => r.hobble_id !== l.hobble_id).sort((x, y) => far(x) - far(y)).slice(0, PER_STREET - 1).map(listing)], plate: l.local_authority, code: out, real: false };
  const sides = [[], []];
  [me, ...near].forEach((b) => { b.n = num(b.address); sides[b.n === null ? (sides[0].length <= sides[1].length ? 0 : 1) : b.n % 2 ? 0 : 1].push(b); });
  sides.forEach((s) => s.sort((x, y) => (x.n ?? 1e6) - (y.n ?? 1e6)));
  const list = []; sides.forEach((s, side) => s.forEach((b, slot) => { b.side = side; b.slot = slot; list.push(b); }));
  return { list, plate: road, code: out, real: true };
}

/* Collects lots of small shapes into one mesh per material, so the whole street needs very few draw calls. */
class Kit {
  constructor() { this.b = {}; }
  add(mat, geo, m, color = "#ffffff", uv) {
    const k = this.b[mat] || (this.b[mat] = { p: [], n: [], u: [], c: [] }), g = geo.index ? geo.toNonIndexed() : geo.clone(), c = new THREE.Color(color);
    g.applyMatrix4(m); const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv;
    for (let i = 0; i < P.count; i++) {
      k.p.push(P.getX(i), P.getY(i), P.getZ(i)); k.n.push(N.getX(i), N.getY(i), N.getZ(i)); k.c.push(c.r, c.g, c.b);
      const a = U ? U.getX(i) : 0, v = U ? U.getY(i) : 0; uv ? k.u.push(uv[0] + a * uv[2], uv[1] + v * uv[3]) : k.u.push(a, v);
    }
    g.dispose();
  }
  build(group, mats) {
    for (const name in this.b) {
      const k = this.b[name], g = new THREE.BufferGeometry(), m = mats[name];
      g.setAttribute("position", new THREE.Float32BufferAttribute(k.p, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(k.n, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(k.u, 2)); g.setAttribute("color", new THREE.Float32BufferAttribute(k.c, 3));
      const o = new THREE.Mesh(g, m); o.castShadow = /^(paint|brick)$/.test(name); o.receiveShadow = /^(paint|brick|pave|road)$/.test(name);
      if (/glass|glow/.test(name)) o.renderOrder = name === "glow" ? 1 : 2;
      group.add(o);
    }
  }
}
const BOX = new THREE.BoxGeometry(1, 1, 1), QUAD = new THREE.PlaneGeometry(1, 1), CYL = new THREE.CylinderGeometry(1, 1, 1, 10), CONE = new THREE.CylinderGeometry(0.35, 1, 1, 10), BALL = new THREE.SphereGeometry(1, 12, 9), BLOB = new THREE.IcosahedronGeometry(1, 2);

function tex(c, repeat) {
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = TV ? 1 : 8;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
function paint(w, h, f) { const c = document.createElement("canvas"); c.width = w; c.height = h; f(c.getContext("2d"), w, h); return c; }

/* Materials are shared by every street and made once. */
let kitMats = null;
function materials(renderer) {
  if (kitMats) return kitMats;
  const r = F.rng(3);
  const flags = paint(512, 512, (x) => { x.fillStyle = "#8d8792"; x.fillRect(0, 0, 512, 512); for (let j = 0; j < 4; j++) for (let i = -1; i < 4; i++) { const v = 172 + r() * 42 | 0, X = i * 170.7 + (j % 2 ? 85 : 0); x.fillStyle = `rgb(${v},${v - 5},${v + 2})`; [X, X + 512].forEach((q) => x.fillRect(q + 2, j * 128 + 2, 166, 124)); } for (let i = 0; i < 2600; i++) { x.fillStyle = `rgba(${r() < .5 ? "0,0,0" : "255,255,255"},.07)`; x.fillRect(r() * 512, r() * 512, 3, 3); } });
  const tar = paint(256, 256, (x) => { x.fillStyle = "#55525f"; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 5200; i++) { const v = 60 + r() * 60 | 0; x.fillStyle = `rgba(${v},${v},${v + 8},.5)`; x.fillRect(r() * 256, r() * 256, 2, 2); } });
  const wet = paint(256, 256, (x) => { x.fillStyle = "#9a9a9a"; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 26; i++) { const a = r() * 256, b = r() * 256, q = 20 + r() * 50, g = x.createRadialGradient(a, b, 0, a, b, q); g.addColorStop(0, "rgba(70,70,70,.55)"); g.addColorStop(1, "rgba(70,70,70,0)"); x.fillStyle = g; x.fillRect(0, 0, 256, 256); } });
  const pool = paint(128, 128, (x) => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(.4, "rgba(255,255,255,.42)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(0, 0, 128, 128); });
  const shine = paint(256, 256, (x) => { x.clearRect(0, 0, 256, 256); const g = x.createLinearGradient(0, 0, 256, 256); [[0, .32], [.26, .08], [.27, .3], [.4, .1], [.41, 0], [.66, 0], [.67, .16], [.76, .04], [1, .1]].forEach(([a, b]) => g.addColorStop(a, `rgba(214,222,255,${b})`)); x.fillStyle = g; x.fillRect(0, 0, 256, 256); });
  const leaf = paint(128, 128, (x) => { x.fillStyle = "#8c8c8c"; x.fillRect(0, 0, 128, 128); for (let i = 0; i < 520; i++) { const v = 90 + r() * 165 | 0; x.fillStyle = `rgb(${v},${v},${v})`; x.beginPath(); x.ellipse(r() * 128, r() * 128, 6, 3, r() * 6, 0, 7); x.fill(); } });
  const std = (o) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, envMapIntensity: 0.55, ...o });
  const rough = new THREE.CanvasTexture(wet); rough.wrapS = rough.wrapT = THREE.RepeatWrapping;
  const bk = tex(F.brick(), true), fl = tex(flags, true);
  kitMats = {
    paint: std({ roughness: 0.6 }), brick: std({ map: bk, bumpMap: bk, bumpScale: 1.4 }), pave: std({ map: fl, bumpMap: fl, bumpScale: 1, roughnessMap: rough }),
    road: std({ map: tex(tar, true), roughnessMap: rough, roughness: 0.75, envMapIntensity: 1 }), leaf: std({ map: tex(leaf, true), roughness: 0.95, side: THREE.DoubleSide }),
    light: new THREE.MeshBasicMaterial({ vertexColors: true }), glass: new THREE.MeshBasicMaterial({ map: tex(shine), transparent: true, depthWrite: false }),
    glow: new THREE.MeshBasicMaterial({ map: tex(pool), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.6 })
  };
  F.KINDS.forEach((k) => { kitMats["in-" + k] = null; });
  return kitMats;
}
const roomMat = (k) => kitMats["in-" + k] || (kitMats["in-" + k] = new THREE.MeshBasicMaterial({ map: tex(F.interior(k)), vertexColors: true }));

/* Every sign on the street shares one picture. */
function signs(list) {
  const size = TV ? 1024 : 2048, k = size / 2048, rows = Math.max(1, Math.ceil(list.length / 2)), h = Math.min(200, Math.floor(2048 / rows)), at = [];
  const c = paint(size, size, (x) => { x.scale(k, k); list.forEach((b, i) => { const L = b.look, X = (i % 2) * 1024, Y = Math.floor(i / 2) * h, sw = 1024 - h; const q = sw / (h * .74 * 8.26); x.save(); x.beginPath(); x.rect(X, Y, sw, h * .74); x.clip(); x.translate(X, Y); x.scale(q, 1); F.sign(x, L, b.name, 0, 0, sw / q, h * .74); x.restore(); F.monogram(x, L, X + sw, Y, h * .98); at.push({ sign: [X / 2048, 1 - (Y + h * .74) / 2048, sw / 2048, h * .74 / 2048], mono: [(X + sw) / 2048, 1 - (Y + h * .98) / 2048, h * .98 / 2048, h * .98 / 2048] }); }); });
  return { map: tex(c), at };
}

function board(lines, w, h, bg, fg) {
  const c = paint(1024, Math.round(1024 * h / w), (x, W, H) => { x.fillStyle = bg; x.fillRect(0, 0, W, H); x.strokeStyle = fg; x.globalAlpha = .35; x.lineWidth = 6; x.strokeRect(16, 16, W - 32, H - 32); x.globalAlpha = 1; x.fillStyle = fg; x.textAlign = "center"; x.textBaseline = "middle";
    lines.forEach((l, i) => { let s = i ? H * .15 : H * .3; do { x.font = `${i ? 600 : 800} ${s}px "Bricolage Grotesque", sans-serif`; s -= 2; } while (x.measureText(l).width > W - 90 && s > 18); x.fillText(l, W / 2, lines.length === 1 ? H / 2 : H * (.36 + i * .34 * (3 / (lines.length + 1)))); }); });
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex(c), toneMapped: false }));
}

export function createStreet(root, { leave }) {
  const $ = (s) => root.querySelector(s);
  const stage = $("[data-stage]"), info = $("[data-street-info]"), panel = $("[data-panel]"), form = $("[data-street-search]");
  const canvas = document.createElement("canvas");
  canvas.tabIndex = 0; canvas.setAttribute("role", "application");
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !TV, powerPreference: "high-performance" });
  stage.append(canvas);
  renderer.setPixelRatio(TV ? 1 : Math.min(devicePixelRatio || 1, 1.75));
  renderer.xr.enabled = true;

  const scene = new THREE.Scene(), rig = new THREE.Group(), cam = new THREE.PerspectiveCamera(60, 1, 0.1, 160);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = !TV; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
  const mats = materials(renderer);
  const HAZE = "#8d6f93"; scene.fog = new THREE.Fog(HAZE, 24, 92);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(130, 32, 18), new THREE.MeshBasicMaterial({ side: THREE.BackSide, fog: false, depthWrite: false, map: tex(paint(1024, 512, (x, W, H) => {
    const g = x.createLinearGradient(0, 0, 0, H), r = F.rng(11); [[0, "#1d1b46"], [.24, "#39336f"], [.38, "#74558f"], [.455, "#d98a86"], [.5, "#ffc98d"], [.54, "#8d6f93"], [1, "#5c4b70"]].forEach(([a, c]) => g.addColorStop(a, c)); x.fillStyle = g; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 46; i++) { const y = 120 + r() * 118, w = 60 + r() * 190, X = r() * W, q = x.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, `rgba(255,${190 + r() * 40 | 0},190,${.1 + r() * .14})`); q.addColorStop(1, "rgba(255,190,180,0)"); [X, X - W].forEach((o) => { x.save(); x.translate(o, y); x.scale(w, 5 + r() * 9); x.fillStyle = q; x.fillRect(-1, -1, 2, 2); x.restore(); }); }
    for (let i = 0; i < 90; i++) { x.fillStyle = `rgba(255,255,255,${r() * .6})`; x.fillRect(r() * W, r() * 100, 1.4, 1.4); }
  })) }));
  scene.add(dome);
  { const pm = new THREE.PMREMGenerator(renderer), es = new THREE.Scene(); es.add(dome.clone()); scene.environment = pm.fromScene(es, 0.02).texture; pm.dispose(); }
  cam.rotation.order = "YXZ"; rig.add(cam); scene.add(rig);
  scene.add(new THREE.HemisphereLight("#cdd0ff", "#8a6a5a", 1.25));
  const sun = new THREE.DirectionalLight("#ffc58a", 2.6); scene.add(sun, sun.target);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.05;

  let world = null, shops = [], targets = [], current = -1, active = false, token = 0, offset = 0, more = false, end = 0;
  let walking = 0, turning = 0, last = 0, vrCard = null, walkers = [], signMap = null, slow = 0, beats = 0, focusId = "";
  const pos = { x: 0, y: EYE, z: 8, a: 0, p: 0 }, to = { ...pos };
  const calm = () => calmQuery.matches;

  /* ---------- building the street ---------- */
  const shared = (m) => Object.values(kitMats).includes(m);
  function clear() {
    if (!world) return;
    scene.remove(world);
    world.traverse((o) => { if (o.geometry && ![BOX, BALL, CYL].includes(o.geometry)) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); if (o.material && !shared(o.material)) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } });
    world = null; vrCard = null; walkers = [];
  }
  const M = (x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, "YXZ")), new THREE.Vector3(sx, sy, sz));

  function shop(kit, b, at, base) {
    const L = b.look, H = 4.15 + L.floors * 2.95, put = (mat, geo, m, c, uv) => kit.add(mat, geo, m.premultiply(base), c, uv);
    const box = (c, x, y, z, w, h, d, mat = "paint", rx = 0) => put(mat, BOX, M(x, y, z, w, h, d, rx), c);
    const pale = "#efe6d4", stone = "#cfc4b0";
    /* upper floors */
    const wm = L.wall.brick ? "brick" : "paint";
    put(wm, QUAD, M(0, (4.1 + H) / 2, 0, 6.05, H - 4.1), L.wall.c, [0, 0, 3, (H - 4.1) / 2]);
    [-1, 1].forEach((s) => put(wm, QUAD, M(s * 3.024, (3 + H) / 2, -3, 6, H - 3, 1, 0, s * Math.PI / 2), L.wall.c, [0, 0, 3, (H - 3) / 2]));
    box("#3a3744", 0, H - .05, -3, 6.05, .1, 6); box(stone, 0, H - .32, .06, 6.05, .22, .3); box(stone, 0, H + .06, .02, 6.05, .14, .22);
    if (L.chimney) { put("brick", BOX, M(2.4, H + .8, -3.2, .75, 1.6, 1.8), "#8d4a3b", [0, 0, .5, .8]); [-.5, 0, .5].forEach((z) => put("paint", CYL, M(2.4, H + 1.8, -3.2 + z, .13, .42, .13), "#b5643f")); }
    for (let f = 0; f < L.floors; f++) for (let i = 0; i < 3; i++) {
      const x = -1.85 + i * 1.85, y = 5.55 + f * 2.95, lit = L.lit >> (f * 3 + i) & 1, h = f ? 1.45 : 1.75;
      box(pale, x, y, .03, 1.2, h + .14, .07); put(lit ? "light" : "paint", QUAD, M(x, y, .072, 1.04, h), lit ? "#e9ad58" : "#2b3050");
      if (lit) [-1, 1].forEach((s) => put("light", QUAD, M(x + s * .4, y, .076, .24, h), "#d79a66"));
      box(pale, x, y, .09, 1.06, .055, .05); box(pale, x, y, .09, .045, h, .05); box(stone, x, y - h / 2 - .1, .12, 1.4, .11, .26); if (L.wall.brick) box(stone, x, y + h / 2 + .17, .04, 1.42, .2, .1);
    }
    /* shop */
    const s = L.flip ? -1 : 1, dx = s * 2, wx = -s * .72, ww = 3.95;
    put("in-" + L.kind, QUAD, M(0, 1.7, -2.5, 5.7, 3.3), "#ffffff"); put("in-" + L.kind, QUAD, M(-2.85, 1.7, -1.35, 2.5, 3.3, 1, 0, Math.PI / 2), "#b59f8a", [0, 0, .12, 1]); put("in-" + L.kind, QUAD, M(2.85, 1.7, -1.35, 2.5, 3.3, 1, 0, -Math.PI / 2), "#b59f8a", [.88, 0, .12, 1]);
    put("light", QUAD, M(0, 3.3, -1.3, 5.7, 2.6, 1, Math.PI / 2), "#a9835a"); put("light", QUAD, M(0, .04, -1.3, 5.7, 2.6, 1, -Math.PI / 2), "#6b4a31");
    [-1.4, 0, 1.4].forEach((x) => { put("light", CONE, M(x, 2.72, -1.2, .19, .2, .19), "#241d1c"); put("light", BALL, M(x, 2.62, -1.2, .09, .09, .09), "#fff1c4"); });
    [-2.86, 2.86].forEach((x) => { box(L.fascia, x, 1.62, .06, .32, 3.24, .3); box(L.fascia, x, .16, .08, .4, .32, .38); box(L.fascia, x, 3.42, .14, .38, .5, .42); });
    box(L.fascia, wx, .31, .02, ww, .62, .16); box(L.fascia, wx, .31, .11, ww - .5, .36, .04); box(L.ink, wx, .65, .06, ww + .06, .06, .26);
    for (let i = 0; i <= 3; i++) box(L.fascia, wx - ww / 2 + ww * i / 3, 1.9, .02, .075, 2.5, .1); box(L.fascia, wx, 2.62, .02, ww, .07, .1); box(L.fascia, 0, 3.2, 0, 5.8, .14, .16);
    put("glass", QUAD, M(wx, 1.92, .03, ww, 2.48), "#ffffff");
    box(L.fascia, dx - .66 * s - s * .02, 1.6, -.2, .09, 3.2, .5); box(L.fascia, dx, 2.66, -.4, 1.25, .1, .1);
    [[-.55, 1.3, .18, 2.6], [.55, 1.3, .18, 2.6], [0, .36, .95, .72], [0, 2.5, .95, .2]].forEach(([a, y, w, h]) => box(L.fascia, dx + a, y, -.42, w, h, .07)); box(L.ink, dx - s * .5, 1.2, -.35, .045, .5, .05); put("glass", QUAD, M(dx, 1.6, -.37, .95, 1.8), "#ffffff");
    box(stone, dx, .05, -.1, 1.3, .1, .6);
    box(L.fascia, 0, 3.68, .1, 6, .74, .22); put("sign", QUAD, M(0, 3.68, .215, 5.62, .68), "#ffffff", at.sign); box(L.fascia, 0, 4.1, .22, 6.06, .1, .5); box(pale, 0, 4.17, .2, 6.1, .06, .56);
    [-1.9, 0, 1.9].forEach((x) => { box("#1d1a18", x, 4.28, .35, .03, .22, .03); box("#1d1a18", x, 4.38, .5, .03, .03, .34); put("paint", CONE, M(x, 4.3, .68, .13, .13, .13, .5), "#1d1a18"); put("light", BALL, M(x, 4.25, .66, .055, .055, .055), "#fff0bf"); put("glow", QUAD, M(x, 3.72, .235, 2.1, 1.15), "#7a5a2c"); });
    if (L.awning) { const n = L.awning === 1 ? 14 : 1, c = L.fascia === "#efe5cd" ? "#b8402a" : L.fascia, aw = ww + .24; for (let i = 0; i < n; i++) { const col = i % 2 ? "#f7eedb" : c, x = wx - aw / 2 + aw * (i + .5) / n; box(col, x, 3.0, .68, aw / n, .035, 1.24, "paint", .42); box(col, x, 2.63, 1.24, aw / n, .24, .03); } }
    if (L.hang) { const hx = -s * 2.75; box("#1d1a18", hx, 5.02, .5, .04, .04, .95); box("#1d1a18", hx, 4.62, .55, .06, .74, .74); [-1, 1].forEach((q) => put("sign", QUAD, M(hx + q * .034, 4.62, .55, .68, .68, 1, 0, q * Math.PI / 2), "#ffffff", at.mono)); }
    put("glow", QUAD, M(wx, .185, 1.25, 5.6, 3.6, 1, -Math.PI / 2), "#c88a3c");
  }

  function people(len, end) {
    if (TV || calm()) return;
    const r = F.rng(shops.length * 7 + 5), n = 14, coats = ["#2d3a5c", "#7a2f34", "#3b4a3a", "#c98f4a", "#1f1f27", "#8b8fa0", "#5a3e5e", "#d8cdb8"], skin = ["#8a5a3c", "#c99570", "#e6bd9a", "#5d3a28"];
    const mk = (g, tint) => { const m = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ roughness: .9 }), tint.length); tint.forEach((c, i) => m.setColorAt(i, new THREE.Color(c))); m.frustumCulled = false; world.add(m); return m; };
    const who = [...Array(n)].map((_, i) => ({ side: i % 2 ? 1 : -1, off: r() * .5, z: r() * (8 - end) + end, v: (r() < .5 ? -1 : 1) * (.75 + r() * .5), s: .94 + r() * .14, t: r() * 9, coat: coats[Math.floor(r() * coats.length)], skin: skin[Math.floor(r() * skin.length)], hair: ["#1d1512", "#3b2417", "#8a6a45", "#2b2b33"][Math.floor(r() * 4)] }));
    const torso = new THREE.CapsuleGeometry(.165, .46, 3, 10), leg = new THREE.CapsuleGeometry(.075, .62, 2, 6), arm = new THREE.CapsuleGeometry(.055, .46, 2, 6), head = new THREE.SphereGeometry(.125, 12, 10), hair = new THREE.SphereGeometry(.137, 12, 8, 0, 7, 0, 1.7); leg.translate(0, -.36, 0); arm.translate(0, -.24, 0);
    const two = (k) => who.flatMap((p) => [p[k], p[k]]);
    walkers = [{ who, end, torso: mk(torso, who.map((p) => p.coat)), head: mk(head, who.map((p) => p.skin)), hair: mk(hair, who.map((p) => p.hair)), leg: mk(leg, who.flatMap(() => ["#23222c", "#23222c"])), arm: mk(arm, two("coat")) }];
    stroll(0);
  }
  const mt = new THREE.Matrix4(), root4 = new THREE.Matrix4();
  function stroll(dt) {
    for (const w of walkers) {
      w.who.forEach((p, i) => {
        p.z += p.v * dt; p.t += dt * 6.2 * Math.abs(p.v); if (p.z > 11) p.z = w.end - 7; if (p.z < w.end - 8) p.z = 10;
        root4.copy(M(p.side * (4.35 + p.off), .17 + Math.abs(Math.sin(p.t)) * .02, p.z, p.s, p.s, p.s, 0, p.v > 0 ? 0 : Math.PI)); const q = Math.sin(p.t) * .5;
        const set = (m, j, a) => m.setMatrixAt(j, mt.multiplyMatrices(root4, a));
        set(w.torso, i, M(0, 1.13, 0, 1, 1, .72)); set(w.head, i, M(0, 1.62, 0)); set(w.hair, i, M(0, 1.635, -.015));
        set(w.leg, i * 2, M(-.09, .84, 0, 1, 1, 1, q)); set(w.leg, i * 2 + 1, M(.09, .84, 0, 1, 1, 1, -q)); set(w.arm, i * 2, M(-.2, 1.42, 0, 1, 1, 1, -q * .8, 0, -.08)); set(w.arm, i * 2 + 1, M(.2, 1.42, 0, 1, 1, 1, q * .8, 0, .08));
      });
      ["torso", "head", "hair", "leg", "arm"].forEach((k) => { w[k].instanceMatrix.needsUpdate = true; });
    }
  }

  function build(list, plate, code) {
    clear(); world = new THREE.Group(); scene.add(world); targets = [];
    list.forEach((b, i) => { b.look = b.look || F.look(b); if (b.side === undefined) { b.side = i % 2; b.slot = Math.floor(i / 2); } });
    const rows = Math.max(1, ...list.map((b) => b.slot + 1)), kit = new Kit(), at = signs(list), I = new THREE.Matrix4();
    signMap = new THREE.MeshBasicMaterial({ map: at.map, vertexColors: true });
    end = -(rows - 1) * GAP; const z0 = 24, z1 = end - 60, len = z0 - z1, mid = (z0 + z1) / 2, put = (mat, g, m, c, uv) => kit.add(mat, g, m, c, uv);
    const box = (c, x, y, z, w, h, d, mat = "paint", ry = 0) => put(mat, BOX, M(x, y, z, w, h, d, 0, ry), c);
    /* ground */
    put("road", QUAD, M(0, 0, mid, 7.2, len, 1, -Math.PI / 2), "#ffffff", [0, 0, 3, len / 2.4]);
    [-1, 1].forEach((s) => {
      put("pave", QUAD, M(s * 4.95, .17, mid, 2.7, len, 1, -Math.PI / 2), "#d6cfd8", [0, 0, 1.4, len / 1.9]); put("paint", BOX, M(s * 3.6, .08, mid, .2, .19, len), "#b9b3bd");
      [3.32, 3.16].forEach((x) => box("#e3b23c", s * x, .006, mid, .06, .012, len)); box("#3b3746", s * 40, -.03, mid, 68, .02, len);
    });
    for (let z = 12; z > z1 + 8; z -= 5) box("#ece6da", 0, .008, z, .11, .012, 2);
    /* zebra crossing in front of the camera's first stop */
    for (let i = 0; i < 6; i++) box("#f1ece2", -2.75 + i * 1.1, .011, 2.1 - GAP * .02, .58, .012, 2.6);
    [-1, 1].forEach((s) => { for (let k = 0; k < 6; k++) put("paint", CYL, M(s * 3.95, .42 + k * .46, 3.9, .055, .46, .055), k % 2 ? "#17152f" : "#f4efe5"); put("light", BALL, M(s * 3.95, 3.12, 3.9, .2, .2, .2), "#ffae2b"); });

    list.forEach((b, i) => {
      const left = b.side === 0, z = -b.slot * GAP, base = M(left ? -FRONT : FRONT, .17, z, 1, 1, 1, 0, left ? Math.PI / 2 : -Math.PI / 2);
      shop(kit, b, at.at[i], base);
      const hit = new THREE.Mesh(BOX, new THREE.MeshBasicMaterial()); hit.visible = false; hit.position.set((left ? -1 : 1) * (FRONT + 1), 4.5, z); hit.scale.set(2.4, 9, 6); hit.userData.i = i; world.add(hit); targets.push(hit);
    });
    /* terraces carry on beyond the shops, so the street never just stops */
    const r = F.rng(rows * 13 + list.length), walls = ["#a4523e", "#b48e62", "#e6dac0", "#8d4a3b", "#8fb3c8", "#96805f"];
    [0, 1].forEach((side) => { const n = list.filter((b) => b.side === side).length, spots = [1, 2, 3].map((k) => k * GAP); for (let k = n; k < rows + 5; k++) spots.push(-k * GAP);
      spots.forEach((z) => { const h = 7.5 + r() * 4, s = side ? 1 : -1, c = walls[Math.floor(r() * walls.length)], base = M(s * FRONT, .17, z, 1, 1, 1, 0, -s * Math.PI / 2), P = (mat, g, m, col, uv) => put(mat, g, m.premultiply(base), col, uv);
        P("brick", BOX, M(0, h / 2, -3, 6.04, h, 6), c, [0, 0, 3, h / 2]); P("paint", BOX, M(0, h - .2, .05, 6.05, .2, .3), "#cfc4b0"); P("paint", BOX, M(-1.8, 1.25, .04, 1.1, 2.5, .1), ["#1d4a38", "#17152f", "#751f2b"][Math.floor(r() * 3)]); P("paint", BOX, M(-1.8, 2.75, .06, 1.3, .16, .2), "#efe6d4");
        for (let f = 0; f * 2.9 + 3 < h; f++) [-1.8, 0, 1.8].forEach((x) => { if (!f && x < 0) return; const y = 1.75 + f * 2.75, lit = r() < .42; P("paint", BOX, M(x, y, .02, 1.2, 1.7, .08), "#efe6d4"); P(lit ? "light" : "paint", QUAD, M(x, y, .07, 1.02, 1.52), lit ? "#d99c50" : "#2b3050"); P("paint", BOX, M(x, y, .08, 1.04, .05, .04), "#efe6d4"); P("paint", BOX, M(x, y - .9, .1, 1.35, .1, .24), "#cfc4b0"); }); }); });

    /* street furniture */
    for (let k = -1; k <= rows; k++) [-1, 1].forEach((s) => {
      const z = GAP / 2 - k * GAP, x = s * 3.98;
      if ((k + (s > 0 ? 1 : 0)) % 2 === 0) {
        put("paint", CYL, M(x, .45, z, .12, .6, .12), "#16141f"); put("paint", CYL, M(x, 2.1, z, .05, 3.4, .05), "#16141f"); box("#16141f", x, 3.72, z, .5, .035, .035); put("light", BOX, M(x, 4.04, z, .22, .34, .22), "#ffdf9c"); [-1, 1].forEach((a) => [-1, 1].forEach((c) => box("#16141f", x + a * .125, 4.04, z + c * .125, .025, .36, .025))); put("paint", CONE, M(x, 4.31, z, .24, .2, .24), "#16141f"); put("glow", QUAD, M(x, .19, z, 5, 5, 1, -Math.PI / 2), "#a8773a"); put("glow", QUAD, M(x, 4.05, z, 1.9, 1.9), "#8a6430");
      } else if (k > 0) {
        put("paint", CYL, M(x, 2.5, z, .085, 4.9, .085), "#6d5b4c"); const q = F.rng(k * 9 + s); for (let j = 0; j < 9; j++) { const w = .55 + q() * .38; put("leaf", BLOB, M(x - s * .25 + (q() - .5) * 1.2, 5.3 + q() * 1.5, z + (q() - .5) * 1.5, w, w * .85, w, q() * 3, q() * 3), ["#6f8f52", "#86a35c", "#57793f"][j % 3], [0, 0, 9, 7]); }
        box("#4b4456", x, .19, z, 1, .04, 1);
      }
    });
    /* A red phone box, a post box, benches, bikes and planters. */
    const px = -4.02, pz = GAP * .5 - GAP; [[-.4, -.4], [.4, -.4], [-.4, .4], [.4, .4]].forEach(([a, c]) => box("#b3202a", px + a, 1.35, pz + c, .1, 2.35, .1)); box("#b3202a", px, 2.6, pz, .98, .28, .98); box("#b3202a", px, 2.78, pz, .8, .1, .8); box("#b3202a", px, .3, pz, .94, .26, .94); put("light", BOX, M(px, 1.45, pz, .74, 2, .74), "#c9a06a"); for (let j = 0; j < 7; j++) box("#b3202a", px, .58 + j * .29, pz, .84, .035, .84); [-.2, .2].forEach((a) => { box("#b3202a", px + a, 1.45, pz, .035, 2, .84); box("#b3202a", px, 1.45, pz + a, .84, 2, .035); });
    if (rows > 2) { const x = 4.0, z = -GAP * 1.5 - 1.6; put("paint", CYL, M(x, .9, z, .26, 1.45, .26), "#b3202a"); put("paint", CYL, M(x, 1.66, z, .31, .1, .31), "#8f1620"); put("paint", BALL, M(x, 1.7, z, .28, .12, .28), "#b3202a"); box("#120f1a", x - .25, 1.38, z, .04, .05, .3); }
    for (let k = 1; k < rows; k += 2) { const x = 4.0, z = -k * GAP - .6; [0, .16, .32].forEach((a) => box("#8a5a34", x + a - .1, .62, z, .13, .045, 1.7)); [.85, 1.02].forEach((y) => box("#8a5a34", x - .2, y, z, .045, .13, 1.7)); [-.7, .7].forEach((a) => box("#16141f", x, .4, z + a, .5, .46, .06)); }
    const TOR = new THREE.TorusGeometry(.33, .022, 6, 22);
    for (let k = 2; k < rows; k += 3) { const x = -4.0; [0, .45].forEach((o, j) => { const z = -k * GAP + 1 + o, c = ["#2f8fa0", "#d3622f"][j]; [-.5, .5].forEach((a) => put("paint", TOR, M(x + a, .52, z), "#17151d")); [[0, .78, .74, .03, -.02], [-.22, .66, .55, .03, .75], [.26, .68, .58, .03, -.8]].forEach(([a, y, w, h, rz]) => put("paint", BOX, M(x + a, y, z, w, h, .03, 0, 0, rz), c)); box("#17151d", x - .28, .98, z, .24, .05, .1); box("#17151d", x + .42, 1.02, z, .04, .04, .4); }); }
    list.forEach((b, i) => { if (i % 3) return; const s = b.side ? 1 : -1, z = -b.slot * GAP + 2.75; box("#4a3f52", s * 5.72, .4, z, .5, .46, .5); for (let j = 0; j < 4; j++) put("leaf", BLOB, M(s * 5.72 + (j % 2 - .5) * .22, .78 + (j > 1 ? .16 : 0), z + (j > 1 ? .12 : -.12), .22, .2, .22), ["#5f8a4c", "#c94f63", "#79a35a", "#e6b04a"][j], [0, 0, 1, 1]); });
    /* festoon lights across the road */
    for (let k = 0; k < rows; k += 2) { const z = -k * GAP - GAP / 2, n = 15; let old; for (let j = 0; j <= n; j++) { const t = j / n, x = -5.9 + 11.8 * t, y = 5.6 - Math.sin(Math.PI * t) * .85; if (j) { const dx = x - old[0], dy = y - old[1]; put("paint", BOX, M((x + old[0]) / 2, (y + old[1]) / 2, z, Math.hypot(dx, dy), .018, .018, 0, 0, Math.atan2(dy, dx)), "#1a1826"); if (j < n) put("light", BALL, M(x, y - .1, z, .065, .085, .065), "#ffe2a0"); } old = [x, y]; } }

    /* the end of the street */
    const gz = end - 13; [-1, 1].forEach((s) => { box("#17152f", s * 4.35, 2.6, gz, .5, 5.2, .5); box("#c62828", s * 4.35, 5.25, gz, .66, .14, .66); }); box("#17152f", 0, 4.55, gz, 9, 1.75, .3);
    const gate = board(more ? ["Next street", "Tap for more businesses"] : ["Hobble Business Index", list.length ? "You've reached the end of the street" : "No shops here yet"], 8.4, 1.5, "#c62828", "#ffffff"); gate.position.set(0, 4.55, gz + .16); gate.userData.gate = true; world.add(gate); targets.push(gate);
    for (let i = 0; i < 12; i++) { const h = 9 + (i * 41 % 17), x = -33 + i * 6; put("paint", BOX, M(x, h / 2, z1 - (i % 3) * 3, 5.2, h, 4), "#4b3f68"); for (let j = 0; j < 5; j++) put("light", QUAD, M(x - 1.7 + j * .85, 3 + (i * 7 + j * 5) % (h - 4), z1 - (i % 3) * 3 + 2.02, .3, .42), "#c98f52"); }
    /* street name plate, London style */
    if (plate) { const p = paint(1024, 300, (x, W, H) => { x.fillStyle = "#fbf9f3"; x.fillRect(0, 0, W, H); x.strokeStyle = "#17152f"; x.lineWidth = 8; x.strokeRect(12, 12, W - 24, H - 24); x.textAlign = "center"; x.textBaseline = "middle"; let s = 120; const t = plate.toUpperCase(); do { x.font = `600 ${s}px "Oswald", sans-serif`; s -= 3; } while (x.measureText(t).width > W - 90); x.fillStyle = "#17152f"; x.fillText(t, W / 2, code ? 118 : 150); if (code) { x.fillStyle = "#c8102e"; x.font = '600 78px "Oswald", sans-serif'; x.fillText(code, W / 2, 226); } });
      const o = new THREE.Mesh(new THREE.PlaneGeometry(2.3, .67), new THREE.MeshBasicMaterial({ map: tex(p) })); o.position.set(-FRONT + .1, 3.3, GAP); o.rotation.y = Math.PI / 2; world.add(o); const o2 = o.clone(); o2.position.x = FRONT - .1; o2.rotation.y = -Math.PI / 2; world.add(o2); }

    kit.build(world, new Proxy(mats, { get: (t, k) => (k === "sign" ? signMap : k.startsWith("in-") ? roomMat(k.slice(3)) : t[k]) }));
    people(len, end);
    const c = (8 + end) / 2, half = Math.max(16, (8 - end) / 2 + 10); sun.position.set(9, 17, c + 26); sun.target.position.set(-3, 0, c - 4); sun.target.updateMatrixWorld();
    Object.assign(sun.shadow.camera, { left: -half, right: half, top: half, bottom: -half, near: 1, far: 34 + half * 2 }); sun.shadow.camera.updateProjectionMatrix(); renderer.shadowMap.needsUpdate = true;
  }

  /* ---------- data ---------- */
  let page = "", plateText = "", plateCode = "";
  async function load(next = false) {
    const my = ++token, p = params(), id = streetId();
    if (!id) { form.q.value = p.q; form.place.value = p.place; }
    closePanel(); info.textContent = "Setting out the street…"; root.classList.add("is-loading");
    if (!next) offset = 0;
    let list = [], total = 0, failed = false, real = false; more = false;
    if (id) {
      try {
        if (/^HBI-/i.test(id)) { const l = await S.getListing(id); if (l) { const st = await realStreet(l); ({ list, real } = st); plateText = st.plate; plateCode = st.code; } }
        else { list = [...S.all().map(member), ...S.featured().map(listing)].slice(0, PER_STREET); plateText = "Hobble High Street"; plateCode = "HBI"; }
      } catch (e) { failed = true; }
    } else {
      const home = !p.q && !p.place && !p.cat && !p.hiring;
      list = home ? S.featured().map(listing) : next || p.place ? [] : S.search(p).map(member);
      const cat = S.category(p.cat); plateText = p.place || p.q || (cat && cat.name) || (p.hiring ? "Hiring now" : S.area().name); plateCode = p.place ? p.q || (cat && cat.name) || "" : home ? "London" : "";
      const live = !p.hiring && DIRECTORY_CATS.includes(p.cat) && (p.q || p.place || p.cat);
      list = list.slice(0, PER_STREET);
      if (live) {
        try {
          const r = await S.searchDirectory({ q: p.q, place: p.place, cat: p.cat, limit: PER_STREET, offset, guess: true });
          if (my !== token) return;
          if (r.better) { const n = new URLSearchParams(r.better); if (p.cat) n.set("cat", p.cat); location.replace(`#/search?${n}`); return; }
          const take = r.rows.slice(0, PER_STREET - list.length);
          total = Math.min(r.total, 2000); offset += take.length; list = list.concat(take.map(listing)); more = offset < total;
        } catch (e) { failed = true; }
      }
    }
    await F.fonts();
    if (my !== token) return;
    shops = list; build(shops, plateText, plateCode); root.classList.remove("is-loading");
    $("[data-plate-name]").textContent = plateText; $("[data-plate-code]").textContent = plateCode; $("[data-plate]").hidden = !plateText;
    canvas.setAttribute("aria-label", `3D street with ${shops.length} shops. Up and down arrows walk, left and right look around, Enter opens the nearest shop. Use the switch at the top for the text version.`);
    info.textContent = failed ? "The live directory couldn't load just now. Please try again."
      : !shops.length ? "Nothing found. Try another word or a wider area."
      : real ? `${shops.length} businesses on ${plateText}, in house number order`
      : !id && !p.q && !p.place && !p.cat && !p.hiring ? `${shops.length} businesses from around the borough`
      : `${shops.length} ${shops.length === 1 ? "business" : "businesses"} on this street${total > shops.length ? ` · ${total >= 2000 ? "2,000+" : total.toLocaleString("en-GB")} found` : ""}`;
    const want = focusId || id, i = want ? shops.findIndex((b) => b.id === want) : -1; focusId = "";
    if (i >= 0) { const z = -shops[i].slot * GAP; Object.assign(pos, { x: 0, y: EYE, z: z + 7, a: 0, p: 0 }); Object.assign(to, pos); visit(i); return; }
    Object.assign(pos, { x: 0, y: calm() ? EYE : 7.5, z: calm() ? 8 : 19, a: 0, p: calm() ? 0 : -0.2 });
    glide({ x: 0, y: EYE, z: 8, a: 0, p: 0 });
  }

  /* ---------- moving ---------- */
  function glide(t) {
    Object.assign(to, t);
    if (!calm() || renderer.xr.isPresenting) { if (renderer.xr.isPresenting) Object.assign(pos, to); return; }
    canvas.classList.add("fade");
    setTimeout(() => { Object.assign(pos, to); canvas.classList.remove("fade"); }, 260);
  }
  const clampZ = (z) => Math.max(end + 1, Math.min(8, z));
  function step(dir) { closePanel(); glide({ x: 0, y: EYE, z: clampZ(to.z - dir * 3.3), a: 0, p: 0 }); }
  function nearest() {
    let best = -1, d = 1e9;
    shops.forEach((b, i) => {
      const side = b.side ? -1 : 1, dz = pos.z + b.slot * GAP;
      const s = Math.abs(dz - 3) + (Math.sin(pos.a) * side < -0.2 ? 4 : 0);
      if (s < d) { d = s; best = i; }
    });
    return best;
  }
  function visit(i) {
    if (!shops[i]) return;
    current = i; walking = 0;
    const left = !shops[i].side;
    glide({ x: left ? 1.3 : -1.3, y: EYE, z: -shops[i].slot * GAP, a: left ? Math.PI / 2 : -Math.PI / 2, p: cam.aspect < 0.8 ? -0.12 : 0.08 });
    openPanel(shops[i]);
  }
  function openPanel(b) {
    $("[data-p-name]").textContent = b.name;
    $("[data-p-kind]").textContent = [b.kind, b.where].filter(Boolean).join(" · ");
    $("[data-p-line]").textContent = b.line;
    $("[data-p-badge]").textContent = [b.hiring ? "Hiring" : "", b.badge].filter(Boolean).join(" · ");
    const go = $("[data-p-map]"); go.hidden = !b.postcode; if (b.postcode) go.href = S.mapsUrl(b);
    const rate = $("[data-p-rating]"); rate.textContent = "";
    if (/^HBI-/.test(b.id)) S.getListing(b.id).then((l) => { if (shops[current] === b && l) { const q = S.rating(l); rate.textContent = q ? q.short : ""; } }).catch(() => {});
    panel.hidden = false; root.classList.add("has-panel");
    if (renderer.xr.isPresenting) showVrCard(b); else $("[data-inside]").focus({ preventScroll: true });
  }
  function closePanel() {
    if (vrCard && world) { world.remove(vrCard); vrCard = null; }
    if (panel.hidden) return;
    panel.hidden = true; root.classList.remove("has-panel"); current = -1;
    if (active) canvas.focus({ preventScroll: true });
  }
  function goInside() {
    const b = shops[current]; if (!b) return;
    const left = !b.side, s = b.look.flip ? -1 : 1;
    window.HBIReturn = { hash: location.hash || "#/", id: b.id };
    glide({ x: left ? -4.9 : 4.9, y: EYE, z: -b.slot * GAP - (left ? 1 : -1) * 2 * s, a: left ? Math.PI / 2 : -Math.PI / 2, p: 0 });
    root.classList.add("entering");
    setTimeout(() => { location.hash = b.href; setTimeout(() => root.classList.remove("entering"), 60); }, calm() ? 320 : 900);
  }
  function pick(ray) {
    const hit = ray.intersectObjects(targets)[0]; if (!hit) return;
    if (hit.object.userData.gate) { if (more) load(true); } else visit(hit.object.userData.i);
  }

  /* ---------- controls ---------- */
  root.querySelectorAll("[data-walk]").forEach((b) => {
    const d = Number(b.dataset.walk); let held = 0;
    b.addEventListener("pointerdown", (e) => { if (e.button) return; held = performance.now(); if (!calm()) { closePanel(); walking = d; } });
    const stop = () => { if (!held) return; if (!calm() && performance.now() - held < 220) step(d); held = 0; walking = 0; };
    ["pointerup", "pointerleave", "pointercancel"].forEach((n) => b.addEventListener(n, stop));
    b.addEventListener("click", (e) => { if (calm() || e.detail === 0) step(d); });
    b.addEventListener("contextmenu", (e) => e.preventDefault());
  });
  $("[data-next]").addEventListener("click", () => {
    if (!shops.length) return;
    if (current === shops.length - 1 && more) return load(true);
    visit(current < 0 ? nearest() : (current + 1) % shops.length);
  });
  $("[data-close]").addEventListener("click", closePanel);
  $("[data-inside]").addEventListener("click", goInside);
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const p = new URLSearchParams(), old = params(), { q, place } = S.understand(form.q.value, form.place.value);
    if (q) p.set("q", q); if (place) p.set("place", place); if (old.cat) p.set("cat", old.cat); if (old.hiring) p.set("hiring", "1");
    const h = p.toString() ? `#/search?${p}` : "#/";
    document.activeElement.blur();
    if (location.hash === h) load(); else location.hash = h;
  });

  let drag = null;
  canvas.addEventListener("pointerdown", (e) => { drag = { x: e.clientX, y: e.clientY, a: to.a, z: to.z, m: 0 }; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener("pointermove", (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.m = Math.max(drag.m, Math.hypot(dx, dy));
    if (drag.m < 9) return;
    closePanel(); to.a = drag.a + dx * 0.005; if (calm()) pos.a = to.a;
  });
  canvas.addEventListener("pointerup", (e) => {
    if (drag && drag.m < 9) {
      const r = canvas.getBoundingClientRect(), ray = new THREE.Raycaster();
      ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), cam);
      pick(ray);
    }
    drag = null;
  });
  canvas.addEventListener("pointercancel", () => { drag = null; });
  canvas.addEventListener("wheel", (e) => { e.preventDefault(); if (!calm()) { closePanel(); Object.assign(to, { x: 0, p: 0, z: clampZ(to.z + e.deltaY * 0.01) }); } }, { passive: false });

  /* Keyboard and TV remote. */
  const buttons = () => [...panel.querySelectorAll(".btn:not([hidden]), .panel-x")];
  function onKey(e) {
    if (!active || e.ctrlKey || e.metaKey || e.altKey) return;
    const el = document.activeElement, k = e.key;
    if (k === "Escape" && !panel.hidden) { closePanel(); e.preventDefault(); return; }
    if (form.contains(el)) { if (k === "ArrowDown") { canvas.focus(); e.preventDefault(); } return; }
    if (panel.contains(el)) {
      const bs = buttons(), i = bs.indexOf(el);
      if (k === "ArrowRight" || k === "ArrowLeft") { bs[(i + (k === "ArrowRight" ? 1 : bs.length - 1)) % bs.length].focus(); e.preventDefault(); }
      else if (k === "ArrowUp" || k === "ArrowDown") { closePanel(); e.preventDefault(); }
      return;
    }
    if (el !== canvas && el !== document.body) return;
    if (k === "ArrowDown" && !e.repeat && to.z >= 7.9) { form.q.focus(); e.preventDefault(); return; }
    if (k === "ArrowUp" || k === "ArrowDown") { const d = k === "ArrowUp" ? 1 : -1; if (calm()) { if (!e.repeat) step(d); } else walking = d; }
    else if (k === "ArrowLeft" || k === "ArrowRight") { const d = k === "ArrowLeft" ? 1 : -1; if (calm()) { if (!e.repeat) glide({ a: to.a + d * Math.PI / 4 }); } else turning = d; }
    else if (k === "Enter" || k === " ") { if (more && to.z <= end + 1.5) load(true); else visit(nearest()); }
    else return;
    e.preventDefault();
  }
  function onKeyUp(e) { if (/^Arrow(Up|Down)$/.test(e.key)) walking = 0; if (/^Arrow(Left|Right)$/.test(e.key)) turning = 0; }
  window.addEventListener("keydown", onKey); window.addEventListener("keyup", onKeyUp);
  window.addEventListener("blur", () => { walking = turning = 0; });

  /* ---------- VR headset ---------- */
  const vrBtn = $("[data-vr]");
  if (navigator.xr) navigator.xr.isSessionSupported("immersive-vr").then((ok) => { vrBtn.hidden = !ok; }).catch(() => {});
  vrBtn.addEventListener("click", async () => {
    try {
      const s = await navigator.xr.requestSession("immersive-vr", { optionalFeatures: ["local-floor"] });
      await renderer.xr.setSession(s); cam.rotation.set(0, 0, 0);
      s.addEventListener("end", () => { cam.position.set(0, 0, 0); size(); });
    } catch (e) { info.textContent = "The headset view couldn't start."; }
  });
  [0, 1].forEach((n) => {
    const c = renderer.xr.getController(n);
    c.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 0, -9)]), new THREE.LineBasicMaterial({ color: "#c62828" })));
    c.addEventListener("select", () => {
      const ray = new THREE.Raycaster(), m = new THREE.Matrix4().extractRotation(c.matrixWorld);
      ray.ray.origin.setFromMatrixPosition(c.matrixWorld); ray.ray.direction.set(0, 0, -1).applyMatrix4(m); pick(ray);
    });
    rig.add(c);
  });
  function showVrCard(b) {
    if (vrCard) world.remove(vrCard);
    vrCard = board([b.name, [b.kind, b.where].filter(Boolean).join(" · "), b.line], 2.4, 1.2, "#171717", "#ffffff");
    const left = !b.side; vrCard.position.set(left ? -1.7 : 1.7, 1.7, to.z); vrCard.rotation.y = to.a; world.add(vrCard);
  }
  function vrMove(dt) {
    const s = renderer.xr.getSession(); if (!s) return;
    for (const src of s.inputSources) {
      const ax = src.gamepad && src.gamepad.axes; if (!ax) continue;
      const v = ax[3] || 0;
      if (Math.abs(v) > 0.2) { closePanel(); to.x = pos.x = 0; to.a = pos.a = 0; to.z = pos.z = clampZ(pos.z + v * dt * 2.6); }
    }
  }

  /* ---------- drawing ---------- */
  function size() {
    if (renderer.xr.isPresenting) return;
    const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); cam.aspect = w / h;
    cam.fov = Math.max(52, Math.min(86, THREE.MathUtils.radToDeg(2 * Math.atan(0.52 / cam.aspect))));
    cam.updateProjectionMatrix();
  }
  new ResizeObserver(size).observe(stage);
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now;
    if (renderer.xr.isPresenting) {
      vrMove(dt); rig.position.set(pos.x, 0, pos.z); rig.rotation.y = pos.a;
    } else {
      if (walking) { to.x = 0; to.p = 0; to.a = Math.abs(to.a) > 1.2 ? 0 : to.a; to.z = clampZ(to.z - walking * dt * 5.5); }
      if (turning) to.a += turning * dt * 1.6;
      if (!calm()) { const e = 1 - Math.exp(-dt * 4.2); for (const k in to) pos[k] += (to[k] - pos[k]) * e; }
      rig.position.set(pos.x, pos.y, pos.z); rig.rotation.y = 0; cam.position.set(0, 0, 0); cam.rotation.set(pos.p, pos.a, 0);
    }
    if (walkers.length) stroll(dt);
    dome.position.copy(rig.position);
    renderer.render(scene, cam);
    /* If the device is struggling, soften the picture rather than let it stutter. */
    if (!renderer.xr.isPresenting && beats++ > 30) { slow = slow * 0.95 + dt * 0.05; if (slow > 0.034 && beats > 90 && renderer.getPixelRatio() > 0.8) { renderer.setPixelRatio(Math.max(0.75, renderer.getPixelRatio() * 0.8)); size(); beats = 0; slow = 0; } }
  }

  return {
    load: () => load(), stats: () => ({ calls: renderer.info.render.calls, tris: renderer.info.render.triangles }), focus(id) { focusId = id; },
    start() { active = true; root.classList.remove("entering"); size(); load(); renderer.setAnimationLoop(frame); canvas.focus({ preventScroll: true }); },
    stop() {
      active = false; walking = turning = 0; token++;
      const s = renderer.xr.getSession(); if (s) s.end();
      renderer.setAnimationLoop(null); panel.hidden = true; root.classList.remove("has-panel"); clear(); renderer.render(new THREE.Scene(), cam); renderer.renderLists.dispose();
    }
  };
}
