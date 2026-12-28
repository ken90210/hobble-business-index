/* HBI in 3D: the current search shown as a street of shopfronts.
   Reads the same data (HBIStore) and the same address-bar search as the text page. */
import * as THREE from "./vendor/three.module.min.js";

const S = window.HBIStore;
const PER_STREET = 20, GAP = 6.6, EYE = 1.75, DIRECTORY_CATS = ["", "food", "shops", "leisure"];
const calmQuery = matchMedia("(prefers-reduced-motion: reduce)");
const TV = /AFT|SMART-?TV|SmartTV|GoogleTV|Android TV|Tizen|Web0S|webOS|BRAVIA/i.test(navigator.userAgent) || /[?&]tv=1/.test(location.search);
const hue = (s) => [...String(s)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7);
const initials = (n) => String(n).split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();

function params() {
  const p = new URLSearchParams(location.hash.split("?")[1] || "");
  return { q: p.get("q") || "", place: p.get("place") || "", cat: p.get("cat") || "", hiring: p.get("hiring") === "1" };
}

/* What stands in the shop window. */
function goods(b) {
  const t = `${b.kind} ${b.name}`.toLowerCase();
  if (/pub|bar\b|night/.test(t)) return ["🍺", "🍷", "🍸"];
  if (/hotel|guest|bed/.test(t)) return ["🛏️", "🔑", "🧳"];
  if (/caf|coffee|sandwich/.test(t)) return ["☕", "🥐", "🍰"];
  if (/restaurant|takeaway|food|kebab|pizza|canteen/.test(t)) return ["🍕", "🍜", "🥗"];
  if (/fit|health|beauty/.test(t)) return ["🏋️", "💪", "👟"];
  if (/trade|plaster|build/.test(t)) return ["🧰", "🪜", "🧱"];
  if (/hand|artist/.test(t)) return ["🎨", "🧵", "🏺"];
  if (/road|area/.test(t)) return ["🗺️", "📍", "🚌"];
  if (/partner|profession/.test(t)) return ["💼", "📱", "📇"];
  if (/shop|retail|market|store/.test(t)) return ["🛒", "🧺", "🍎"];
  return ["🏷️", "📦", "🪴"];
}

function member(b) {
  const cat = S.category(b.category);
  return { name: b.name, kind: b.type || (cat && cat.name) || "", where: b.area || "", line: b.tagline || "",
    href: `#/b/${b.slug}`, hiring: !!b.hiring, badge: b.sample ? "Draft profile" : "" };
}
function listing(l) {
  const addr = String(l.address || "").replace(/,\s*LONDON$/i, "");
  return { name: l.name, kind: l.subcategory || "", where: l.local_authority || "", line: [addr, l.postcode].filter(Boolean).join(", "),
    href: `#/l/${l.hobble_id}`, hiring: false, badge: l.claimed ? "Verified by owner" : "Unclaimed" };
}

function fit(x, text, max, size, min, font) {
  do { x.font = `800 ${size}px ${font}`; size -= 2; } while (x.measureText(text).width > max && size > min);
  while (text.length > 4 && x.measureText(text).width > max) text = text.replace(/…$/, "").slice(0, -1).trimEnd() + "…";
  return text;
}

/* One shopfront, 6m wide and 7m tall, drawn once to a picture. */
function facade(b) {
  const W = 768, H = 896, u = 128, c = document.createElement("canvas");
  const k = TV ? 0.5 : 1; c.width = W * k; c.height = H * k;
  const x = c.getContext("2d"); x.scale(k, k);
  const h = hue(b.name), Y = (m) => H - m * u;
  const brick = ["#8a4b3c", "#a0674a", "#6f5a55", "#b59a7a", "#7a5160"][h % 5];
  x.fillStyle = brick; x.fillRect(0, 0, W, H);
  x.strokeStyle = "rgba(0,0,0,.16)"; x.lineWidth = 2;
  for (let r = 0, y = 0; y < Y(4.3); y += 16, r++) {
    x.beginPath(); x.moveTo(0, y); x.lineTo(W, y); x.stroke();
    for (let i = r % 2 ? 20 : 0; i < W; i += 40) { x.beginPath(); x.moveTo(i, y); x.lineTo(i, y + 16); x.stroke(); }
  }
  [0, 1, 2].forEach((i) => {
    const wx = 84 + i * 224, lit = (h >> i) % 3 !== 0;
    x.fillStyle = "#efe8d8"; x.fillRect(wx - 12, 60, 176, 232); x.fillRect(wx - 22, 292, 196, 16);
    x.fillStyle = lit ? "#ffd98a" : "#39406b"; x.fillRect(wx, 72, 152, 208);
    x.fillStyle = "#efe8d8"; x.fillRect(wx + 72, 72, 8, 208); x.fillRect(wx, 172, 152, 8);
  });
  x.fillStyle = "#efe8d8"; x.fillRect(0, Y(4.3), W, 16);
  const deep = `hsl(${h} 55% 24%)`, mid = `hsl(${h} 50% 38%)`;
  x.fillStyle = deep; x.fillRect(0, Y(4.18), W, Y(0) - Y(4.18));
  x.fillStyle = mid; x.fillRect(0, Y(4.18), W, 118);
  x.fillStyle = "#fff"; x.beginPath(); x.roundRect(20, Y(4.18) + 21, 76, 76, 18); x.fill();
  x.fillStyle = deep; x.textAlign = "center"; x.textBaseline = "middle"; x.font = '800 34px "Bricolage Grotesque", sans-serif';
  x.fillText(initials(b.name), 58, Y(4.18) + 61);
  x.fillStyle = "#fff"; x.textAlign = "left";
  x.fillText(fit(x, b.name, W - 136, 66, 34, '"Bricolage Grotesque", sans-serif'), 116, Y(4.18) + 62);
  const wy = Y(3.1), wh = Y(0.75) - wy;
  x.fillStyle = "#fff2cf"; x.fillRect(36, wy, 470, wh);
  x.fillStyle = "#e2c98f"; x.fillRect(36, wy + wh - 92, 470, 12);
  x.textAlign = "center"; x.font = "92px sans-serif"; x.fillStyle = "#000";
  goods(b).forEach((g, i) => x.fillText(g, 118 + i * 152, wy + wh - 148));
  x.fillStyle = "#14122b"; x.fillText(fit(x, b.kind, 430, 34, 20, "Inter, sans-serif"), 271, wy + wh - 40);
  x.strokeStyle = "#efe8d8"; x.lineWidth = 10; x.strokeRect(36, wy, 470, wh);
  if (b.hiring) { x.fillStyle = "#0f8a5f"; x.fillRect(360, wy + 24, 126, 50); x.fillStyle = "#fff"; x.font = "600 28px Inter, sans-serif"; x.fillText("Hiring", 423, wy + 50); }
  x.fillStyle = "#14122b"; x.fillRect(552, Y(2.95), 172, Y(0) - Y(2.95));
  x.fillStyle = "#ffd98a"; x.fillRect(576, Y(2.78), 124, 200);
  x.fillStyle = "#14122b"; x.fillRect(596, Y(2.2), 84, 38); x.fillStyle = "#fff"; x.font = "600 24px Inter, sans-serif"; x.fillText("HBI", 638, Y(2.2) + 20);
  x.fillStyle = "#ffb020"; x.fillRect(568, Y(1.15), 10, 50);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = TV ? 1 : 4;
  return t;
}

function stripes(h) {
  const c = document.createElement("canvas"); c.width = 256; c.height = 16; const x = c.getContext("2d");
  for (let i = 0; i < 16; i++) { x.fillStyle = i % 2 ? "#fff8ea" : `hsl(${h} 55% 45%)`; x.fillRect(i * 16, 0, 16, 16); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

function textPlane(lines, w, h, bg = "#ffb020", fg = "#2b1d00") {
  const c = document.createElement("canvas"); c.width = 1024; c.height = Math.round(1024 * h / w); const x = c.getContext("2d");
  x.fillStyle = bg; x.fillRect(0, 0, c.width, c.height); x.fillStyle = fg; x.textAlign = "center"; x.textBaseline = "middle";
  lines.forEach((l, i) => x.fillText(fit(x, l, 960, i ? 56 : 92, 26, '"Bricolage Grotesque", sans-serif'), 512, c.height * (i + 1) / (lines.length + 1)));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t }));
}

export function createStreet(root, { leave }) {
  const $ = (s) => root.querySelector(s);
  const stage = $("[data-stage]"), info = $("[data-street-info]"), panel = $("[data-panel]"), form = $("[data-street-search]");
  const canvas = document.createElement("canvas");
  canvas.tabIndex = 0; canvas.setAttribute("role", "application");
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !TV, powerPreference: "high-performance" });
  stage.append(canvas);
  renderer.setPixelRatio(TV ? 1 : Math.min(devicePixelRatio || 1, 2));
  renderer.xr.enabled = true;

  const scene = new THREE.Scene(), rig = new THREE.Group(), cam = new THREE.PerspectiveCamera(60, 1, 0.1, 160);
  scene.background = new THREE.Color("#2b2856"); scene.fog = new THREE.Fog("#2b2856", 26, 78);
  cam.rotation.order = "YXZ"; rig.add(cam); scene.add(rig);
  scene.add(new THREE.HemisphereLight("#cfd0ff", "#5a4a3a", 2.1));
  const sun = new THREE.DirectionalLight("#ffdca8", 1.5); sun.position.set(5, 14, 8); scene.add(sun);

  let world = null, shops = [], targets = [], current = -1, active = false, token = 0, offset = 0, more = false, end = 0;
  let walking = 0, turning = 0, last = 0, vrCard = null;
  const pos = { x: 0, y: EYE, z: 8, a: 0, p: 0 }, to = { ...pos };
  const calm = () => calmQuery.matches;

  /* ---------- building the street ---------- */
  function clear() {
    if (!world) return;
    scene.remove(world);
    world.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.isInstancedMesh) o.dispose();
      if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); }
    });
    world = null; vrCard = null;
  }
  function box(w, h, d, color, x, y, z, parent) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color }));
    m.position.set(x, y, z); (parent || world).add(m); return m;
  }
  function many(geo, color, places, basic) {
    const M = basic ? THREE.MeshBasicMaterial : THREE.MeshLambertMaterial;
    const m = new THREE.InstancedMesh(geo, new M({ color }), places.length), t = new THREE.Matrix4();
    places.forEach((p, i) => m.setMatrixAt(i, t.makeTranslation(p[0], p[1], p[2])));
    world.add(m);
  }
  function build(list) {
    clear(); world = new THREE.Group(); scene.add(world); targets = [];
    const rows = Math.max(1, Math.ceil(list.length / 2));
    end = -(rows - 1) * GAP; const len = -end + 44, mid = end / 2;
    box(160, 0.1, len + 90, "#35325f", 0, -0.15, mid);
    box(6.4, 0.1, len, "#45444f", 0, -0.06, mid);
    box(2, 0.18, len, "#a9a4a0", -4.1, 0, mid); box(2, 0.18, len, "#a9a4a0", 4.1, 0, mid);
    const dash = [], lamps = [], trees = [];
    for (let z = 14; z > end - 14; z -= 4) dash.push([0, 0, z]);
    for (let r = 0; r <= rows; r++) [-3.4, 3.4].forEach((x) => ((r % 2 ? x : -x) > 0 ? lamps : trees).push([x, 0, GAP / 2 - r * GAP]));
    const at = (l, y) => l.map((p) => [p[0], y, p[2]]);
    many(new THREE.BoxGeometry(0.16, 0.02, 1.8), "#f5e6bf", dash);
    many(new THREE.CylinderGeometry(0.05, 0.08, 3.8, 6), "#14122b", at(lamps, 1.9));
    many(new THREE.SphereGeometry(0.22, 10, 8), "#ffe0a0", at(lamps, 3.9), true);
    many(new THREE.CylinderGeometry(0.07, 0.1, 1.6, 6), "#5b4030", at(trees, 0.8));
    many(new THREE.IcosahedronGeometry(0.75, 1), "#4f8a5b", at(trees, 2.1));

    list.forEach((b, i) => {
      const left = i % 2 === 0, g = new THREE.Group(), h = hue(b.name);
      box(6.2, 7, 4, `hsl(${h}, 18%, 34%)`, 0, 3.5, -2.02, g);
      const f = new THREE.Mesh(new THREE.PlaneGeometry(6, 7), new THREE.MeshBasicMaterial({ map: facade(b) }));
      f.position.y = 3.5; f.userData.i = i; g.add(f); targets.push(f);
      const a = new THREE.Mesh(new THREE.BoxGeometry(4, 0.06, 1.1), new THREE.MeshLambertMaterial({ map: stripes(h) }));
      a.position.set(-0.88, 3.12, 0.5); a.rotation.x = 0.32; g.add(a);
      box(6.5, 0.3, 4.4, "#2a2750", 0, 7.1, -1.9, g);
      g.position.set(left ? -5.1 : 5.1, 0, -Math.floor(i / 2) * GAP); g.rotation.y = left ? Math.PI / 2 : -Math.PI / 2;
      world.add(g);
    });

    const gz = end - 13;
    box(0.6, 6, 0.6, "#ffb020", -4, 3, gz); box(0.6, 6, 0.6, "#ffb020", 4, 3, gz);
    const gate = textPlane(more ? ["Next street →", "Tap for more businesses"] : ["Hobble Business Index", list.length ? "End of the street" : "No shops on this street"], 8.6, 1.9);
    gate.position.set(0, 4.6, gz + 0.35); gate.userData.gate = true; world.add(gate); targets.push(gate);
    for (let i = 0; i < 9; i++) box(5, 6 + (i * 37 % 9), 4, "#3a366b", -22 + i * 5.5, 4, gz - 14 - (i % 3) * 3);
  }

  /* ---------- data ---------- */
  async function load(next = false) {
    const my = ++token, p = params();
    form.q.value = p.q; form.place.value = p.place;
    closePanel(); info.textContent = "Setting out the street…";
    if (!next) offset = 0;
    let list = next || p.place ? [] : S.search(p).map(member);
    const live = !p.hiring && DIRECTORY_CATS.includes(p.cat) && (p.q || p.place || p.cat);
    let total = 0, failed = false;
    list = list.slice(0, PER_STREET);
    if (live) {
      try {
        const r = await S.searchDirectory({ q: p.q, place: p.place, cat: p.cat, limit: PER_STREET, offset });
        if (my !== token) return;
        const take = r.rows.slice(0, PER_STREET - list.length);
        total = Math.min(r.total, 2000); offset += take.length; list = list.concat(take.map(listing));
      } catch (e) { failed = true; }
    }
    if (my !== token) return;
    try { await document.fonts.load('800 40px "Bricolage Grotesque"'); } catch (e) { /* fallback font */ }
    if (my !== token) return;
    more = live && !failed && offset < total;
    shops = list; build(shops);
    canvas.setAttribute("aria-label", `3D street with ${shops.length} shops. Up and down arrows walk, left and right look around, Enter opens the nearest shop. Use the switch at the top for the text version.`);
    Object.assign(pos, { x: 0, y: calm() ? EYE : 8, z: calm() ? 8 : 20, a: 0, p: calm() ? 0 : -0.25 });
    glide({ x: 0, y: EYE, z: 8, a: 0, p: 0 });
    info.textContent = failed ? "The live directory couldn't load just now. Please try again."
      : !shops.length ? "Nothing found. Try another word or a wider area."
      : `${shops.length} ${shops.length === 1 ? "shop" : "shops"} on this street${total > shops.length ? ` · ${total >= 2000 ? "2,000+" : total.toLocaleString("en-GB")} found` : ""}`;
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
    shops.forEach((_, i) => {
      const side = i % 2 === 0 ? 1 : -1, z = -Math.floor(i / 2) * GAP, dz = pos.z - z;
      const s = Math.abs(dz - 3) + (Math.sin(pos.a) * side < -0.2 ? 4 : 0);
      if (s < d) { d = s; best = i; }
    });
    return best;
  }
  function visit(i) {
    if (!shops[i]) return;
    current = i; walking = 0;
    const left = i % 2 === 0;
    glide({ x: left ? 2.4 : -2.4, y: EYE, z: -Math.floor(i / 2) * GAP, a: left ? Math.PI / 2 : -Math.PI / 2, p: 0.1 });
    openPanel(shops[i]);
  }
  function openPanel(b) {
    $("[data-p-name]").textContent = b.name;
    $("[data-p-kind]").textContent = [b.kind, b.where].filter(Boolean).join(" · ");
    $("[data-p-line]").textContent = b.line;
    $("[data-p-badge]").textContent = [b.hiring ? "Hiring" : "", b.badge].filter(Boolean).join(" · ");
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
    const left = current % 2 === 0, z = -Math.floor(current / 2) * GAP;
    glide({ x: left ? -3.4 : 3.4, y: EYE, z: z + (left ? -1.98 : 1.98), a: left ? Math.PI / 2 : -Math.PI / 2, p: 0 });
    canvas.classList.add("fade");
    setTimeout(() => { location.hash = b.href; canvas.classList.remove("fade"); }, calm() ? 280 : 650);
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
    const p = new URLSearchParams(), old = params(), q = form.q.value.trim(), place = form.place.value.trim();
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
  const buttons = () => [...panel.querySelectorAll("button")];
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
    c.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 0, -9)]), new THREE.LineBasicMaterial({ color: "#ffb020" })));
    c.addEventListener("select", () => {
      const ray = new THREE.Raycaster(), m = new THREE.Matrix4().extractRotation(c.matrixWorld);
      ray.ray.origin.setFromMatrixPosition(c.matrixWorld); ray.ray.direction.set(0, 0, -1).applyMatrix4(m); pick(ray);
    });
    rig.add(c);
  });
  function showVrCard(b) {
    if (vrCard) world.remove(vrCard);
    vrCard = textPlane([b.name, [b.kind, b.where].filter(Boolean).join(" · "), b.line], 2.4, 1.2, "#14122b", "#ffffff");
    const left = current % 2 === 0; vrCard.position.set(left ? -0.6 : 0.6, 1.7, to.z); vrCard.rotation.y = to.a; world.add(vrCard);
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
    renderer.render(scene, cam);
  }

  return {
    load: () => load(),
    start() { active = true; size(); load(); renderer.setAnimationLoop(frame); canvas.focus({ preventScroll: true }); },
    stop() {
      active = false; walking = turning = 0; token++;
      const s = renderer.xr.getSession(); if (s) s.end();
      renderer.setAnimationLoop(null); panel.hidden = true; root.classList.remove("has-panel"); clear(); renderer.renderLists.dispose();
    }
  };
}
