/* The inside of one shop. Built only for the shop you are standing at, and thrown away when you move on.
   Furniture is an illustration based on the type of business. Photos and video only ever come from the owner.
   Measurements are in metres, in the shop's own space: x across the front, y up, z out towards the road. */
import * as THREE from "./vendor/three.module.min.js";

const F = window.HBIFront;
const BOX = new THREE.BoxGeometry(1, 1, 1), QUAD = new THREE.PlaneGeometry(1, 1), CYL = new THREE.CylinderGeometry(1, 1, 1, 12), CONE = new THREE.CylinderGeometry(0.35, 1, 1, 12), BALL = new THREE.SphereGeometry(1, 10, 8), BLOB = new THREE.IcosahedronGeometry(1, 1);
const M = (x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, "YXZ")), new THREE.Vector3(sx, sy, sz));
const paint = (w, h, f) => { const c = document.createElement("canvas"); c.width = w; c.height = h; f(c.getContext("2d"), w, h); return c; };
const tex = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };

export const ROOM = { w: 2.62, back: -5.35, door: 2, front: -0.62 };
const LAMPS = [[-1.3, -1.6], [1.3, -1.6], [-1.3, -4], [1.3, -4]];

/* Lamp light is worked out once and stored in the colours, so a full room costs almost nothing to draw. */
class RoomKit {
  constructor() { this.b = {}; }
  add(mat, geo, m, color, flat) {
    const k = this.b[mat] || (this.b[mat] = { p: [], u: [], c: [] }), g = geo.index ? geo.toNonIndexed() : geo.clone(), c = new THREE.Color(color);
    g.applyMatrix4(m); const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv;
    for (let i = 0; i < P.count; i++) {
      const x = P.getX(i), y = P.getY(i), z = P.getZ(i), ny = N.getY(i), nz = Math.abs(N.getZ(i));
      let s = 1;
      if (!flat) { let d = 9; for (const l of LAMPS) d = Math.min(d, Math.hypot(x - l[0], (y - 2.5) * .7, z - l[1])); s = (.8 + .22 * Math.max(ny, 0) - .34 * Math.max(-ny, 0) + .1 * nz) * (.74 + .5 * Math.max(0, 1 - d / 2.7)); }
      k.p.push(x, y, z); k.u.push(U.getX(i), U.getY(i)); k.c.push(c.r * s * (flat ? 1 : 1.04), c.g * s, c.b * s * (flat ? 1 : .93));
    }
    g.dispose();
  }
  build(group, mats) {
    for (const n in this.b) { const k = this.b[n], g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(k.p, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(k.u, 2)); g.setAttribute("color", new THREE.Float32BufferAttribute(k.c, 3)); group.add(new THREE.Mesh(g, mats[n])); }
  }
}

const WALL = { pub: "#7c4a38", restaurant: "#8d5148", cafe: "#d9b78c", takeaway: "#e6cfa4", grocer: "#e7dabb", market: "#eee9dc", hotel: "#a98a6b", fitness: "#77839a", trade: "#c2b094", maker: "#e4cdb2", local: "#a5b5aa", office: "#d6cab4", salon: "#e7cfc7", boutique: "#e9e2d8", clinic: "#dcebec", home: "#dccdb5", gallery: "#f3f1ec", florist: "#dbe4cf", laundry: "#d5e2ec", garage: "#a9aeb6", store: "#e6d7b8" };
const TILED = ["takeaway", "grocer", "market", "fitness", "salon", "clinic", "florist", "laundry", "garage"];

function floor(tiled) {
  const r = F.rng(5);
  return paint(1024, 1024, (x) => {
    if (tiled) for (let j = 0; j < 10; j++) for (let i = 0; i < 10; i++) { const v = ((i + j) % 2 ? 196 : 226) + r() * 10 | 0; x.fillStyle = `rgb(${v},${v - 4},${v - 12})`; x.fillRect(i * 102.4, j * 102.4, 101, 101); }
    else { x.fillStyle = "#5d3d26"; x.fillRect(0, 0, 1024, 1024); for (let i = 0; i < 14; i++) for (let y = -r() * 300; y < 1024;) { const h = 260 + r() * 300, v = r() * 34 | 0; x.fillStyle = `rgb(${138 + v},${92 + v * .8 | 0},${58 + v * .6 | 0})`; x.fillRect(i * 73.2, y, 71.4, h - 2); x.fillStyle = "rgba(60,30,10,.12)"; for (let k = 0; k < 4; k++) x.fillRect(i * 73.2 + 6 + r() * 58, y, 1.5, h); y += h; } }
  });
}

/* A framed picture with its name and price underneath. */
function framed(item, onReady) {
  const c = paint(512, 620, (x) => { x.fillStyle = "#ffffff"; x.fillRect(0, 0, 512, 620); x.fillStyle = "#e7e2da"; x.fillRect(16, 16, 480, 480); }), t = tex(c), img = new Image();
  img.crossOrigin = "anonymous";
  img.onload = () => {
    const x = c.getContext("2d"), s = Math.min(img.naturalWidth, img.naturalHeight); x.drawImage(img, (img.naturalWidth - s) / 2, (img.naturalHeight - s) / 2, s, s, 16, 16, 480, 480);
    x.fillStyle = "#171717"; x.textBaseline = "middle"; const price = String(item.price || ""), name = String(item.title || "");
    x.font = '700 38px "Bricolage Grotesque", sans-serif'; const pw = price ? x.measureText(price).width : 0; if (price) { x.fillStyle = "#c62828"; x.textAlign = "right"; x.fillText(price, 494, 560); }
    x.fillStyle = "#171717"; x.textAlign = "left"; let s2 = 38; while (s2 > 20 && (x.font = `600 ${s2}px "Bricolage Grotesque", sans-serif`, x.measureText(name).width > 470 - pw)) s2 -= 2; x.fillText(name, 18, 560, 470 - pw);
    t.needsUpdate = true; onReady && onReady();
  };
  img.src = item.src;
  return new THREE.MeshBasicMaterial({ map: t, toneMapped: false });
}

function lettering(lines, w, h, bg, fg) {
  return new THREE.MeshBasicMaterial({ map: tex(paint(768, Math.round(768 * h / w), (x, W, H) => {
    x.fillStyle = bg; x.fillRect(0, 0, W, H); x.strokeStyle = fg; x.globalAlpha = .4; x.lineWidth = 5; x.strokeRect(20, 20, W - 40, H - 40); x.globalAlpha = 1; x.textAlign = "center"; x.textBaseline = "middle"; x.fillStyle = fg;
    lines.forEach(([text, at, size, font]) => { let s = size, rows; const split = (t) => { const out = []; let l = ""; for (const q of t.split(/\s+/)) { const n = l ? l + " " + q : q; if (l && x.measureText(n).width > W - 110) { out.push(l); l = q; } else l = n; } out.push(l); return out; };
      for (;;) { x.font = `${font || "600"} ${s}px "Bricolage Grotesque", sans-serif`; rows = split(text); if (s < 22 || (rows.length <= 3 && rows.every((q) => x.measureText(q).width <= W - 100))) break; s -= 3; }
      rows.forEach((q, i) => x.fillText(q, W / 2, H * at + (i - (rows.length - 1) / 2) * s * 1.12)); });
  })), toneMapped: false });
}

/* b: the business (with its shopfront look). info: { stock, video } from the owner, possibly empty. */
export function buildRoom(b, info) {
  const L = b.look, kind = L.kind, s = L.flip ? -1 : 1, group = new THREE.Group(), kit = new RoomKit(), r = F.rng(L.h ^ 77), any = (a) => a[Math.floor(r() * a.length)];
  const solid = [], targets = [], own = [];
  const put = (mat, geo, m, c, flat) => kit.add(mat, geo, m, c, flat);
  /* X is mirrored when the door is on the left, so the furniture never blocks the way in. */
  const box = (c, x, y, z, w, h, d, ry = 0) => put("m", BOX, M(x * s, y, z, w, h, d, 0, ry * s), c);
  const cyl = (c, x, y, z, rad, h) => put("m", CYL, M(x * s, y, z, rad, h, rad), c);
  const ball = (c, x, y, z, a, e = a, f = a) => put("m", BALL, M(x * s, y, z, a, e, f), c);
  const block = (x, z, w, d) => solid.push([x * s - w / 2 - .25, x * s + w / 2 + .25, z - d / 2 - .25, z + d / 2 + .25]);
  const wall = WALL[kind], dark = new THREE.Color(wall).multiplyScalar(.62).getStyle(), H = 3.26, B = -5.7;

  /* ---- the room ---- */
  const strip = (n, f) => { for (let i = 0; i < n; i++) f((i + .5) / n, 1 / n); }; /* cut into strips so lamp light can fall off */
  strip(6, (t, d) => strip(6, (q, e) => { put("floor", QUAD, M(-2.86 + 5.72 * q, .045, B + 5.6 * t, 5.72 * e, 5.6 * d, 1, -Math.PI / 2), "#ffffff"); put("m", QUAD, M(-2.86 + 5.72 * q, H, B + 5.6 * t, 5.72 * e, 5.6 * d, 1, Math.PI / 2), "#efe4d0"); }));
  strip(6, (q, e) => strip(4, (t, d) => { put("m", QUAD, M(-2.86 + 5.72 * q, H * t, B, 5.72 * e, H * d), t < .3 ? dark : wall); [-1, 1].forEach((a) => put("m", QUAD, M(a * 2.86, H * t, B + 5.6 * q, 5.6 * e, H * d, 1, 0, -a * Math.PI / 2), t < .3 ? dark : wall)); }));
  box("#f3ead8", 0, H * .5 - .03, B + .02, 5.7, .06, .04); [-1, 1].forEach((a) => box("#f3ead8", a * 2.84, H * .5 - .03, -2.95, .04, .06, 5.5)); box("#f3ead8", 0, .1, B + .02, 5.7, .12, .05); [-1, 1].forEach((a) => box("#f3ead8", a * 2.84, .1, -2.95, .05, .12, 5.5)); box("#f3ead8", 0, H - .06, B + .05, 5.7, .12, .1);
  LAMPS.forEach(([x, z]) => { box("#2a2320", x, 2.98, z, .02, .56, .02); put("m", CONE, M(x * s, 2.62, z, .22, .2, .22), L.fascia === "#efe5cd" ? "#b8402a" : L.fascia, true); put("m", BALL, M(x * s, 2.52, z, .09, .09, .09), "#fff6d8", true); put("glow", QUAD, M(x * s, .06, z, 3.2, 3.2, 1, -Math.PI / 2), "#6b4a22", true); });
  box("#3a3230", 2, .055, -1.15, 1.1, .02, .8); /* doormat */

  /* ---- furniture ---- */
  const bottles = (x, y, z, w, n) => { for (let i = 0; i < n; i++) { const c = any(["#35603f", "#7a3b1c", "#c99a3a", "#274b46", "#d8cfb8", "#8b2a2a"]), h = .2 + r() * .08, X = x - w / 2 + w * (i + .5) / n; cyl(c, X, y + h / 2, z, .036, h); cyl(c, X, y + h + .04, z, .014, .08); box("#f2ead6", X, y + h * .45, z + .03, .05, .07, .016); } };
  const packs = (x, y, z, w, hi = .26, d = .2) => { for (let a = x - w / 2; a < x + w / 2 - .08;) { const q = .09 + r() * .12, h = hi * (.6 + r() * .4), c = any(["#c4452f", "#e8b13f", "#3f7a58", "#2e5d87", "#e9e0cc", "#8a3a66", "#d77a35", "#6ea3a8"]); box(c, a + q / 2, y + h / 2, z, q * .94, h, d); box("#f7f1e3", a + q / 2, y + h * .58, z + d / 2, q * .66, h * .28, .008); a += q; } };
  const shelves = (x, z, w, ys, fill, c = "#7a5433") => { ys.forEach((y) => { box(c, x, y, z, w, .035, .3); fill(x, y + .02, z, w - .1); }); [-1, 1].forEach((a) => box(c, x + a * w / 2, (ys[0] + ys[ys.length - 1]) / 2 + .15, z, .04, ys[ys.length - 1] - ys[0] + .55, .3)); };
  const counter = (x, z, w, c, top = "#e7d6b8", d = .62) => { box(c, x, .52, z, w, .95, d); box(top, x, 1.02, z, w + .1, .06, d + .12); for (let i = 0; i < Math.round(w / .5); i++) box(new THREE.Color(c).multiplyScalar(.75).getStyle(), x - w / 2 + (i + .5) * w / Math.round(w / .5), .52, z + d / 2 + .008, .38, .7, .02); block(x, z, w, d); };
  const chair = (x, z, ry, c) => { const co = Math.cos(ry * s), si = Math.sin(ry * s) * s; box(c, x, .47, z, .4, .05, .4, ry); box(c, x - si * .19, .8, z - co * .19, .4, .5, .045, ry); [-.16, .16].forEach((a) => [-.16, .16].forEach((e) => box("#3a261a", x + a, .24, z + e, .035, .44, .035))); };
  const table = (x, z, cloth, seat) => { cyl(cloth, x, .76, z, .42, .05); if (cloth === "#f3ecdf") cyl("#e2d8c5", x, .66, z, .4, .18); cyl("#3a261a", x, .38, z, .045, .7); cyl("#3a261a", x, .065, z, .24, .04); chair(x, z + .68, Math.PI, seat); chair(x, z - .68, 0, seat); cyl("#f7e3b0", x, .84, z, .035, .11); ball("#ffdf8e", x, .92, z, .022, .04); block(x, z, .8, 1.6); };
  const plant = (x, z) => { cyl("#b5643f", x, .22, z, .17, .36); for (let i = 0; i < 6; i++) put("m", BLOB, M((x + (r() - .5) * .3) * s, .62 + r() * .55, z + (r() - .5) * .3, .17, .22, .17), any(["#5f8a4c", "#79a35a", "#4b7440"])); block(x, z, .35, .35); };
  const till = (x, z) => { box("#23262c", x, 1.1, z, .3, .09, .3); box("#23262c", x, 1.27, z, .3, .22, .03); put("m", QUAD, M(x * s, 1.27, z - .017, .26, .18, 1, 0, Math.PI), "#9cc7e6", true); };
  const fruit = (x, z, w) => { box("#8a6038", x, .5, z, w, .16, .5); box("#6d4a2f", x, .22, z, w - .1, .4, .42); const n = Math.max(1, Math.round(w / .42)); for (let i = 0; i < n; i++) { const c = any(["#d23f2f", "#e9a62f", "#5f9a3f", "#e87f2c", "#7d3b6c", "#d9d04a"]); for (let k = 0; k < 12; k++) ball(c, x - w / 2 + (i + .5) * w / n + (k % 4 - 1.5) * .085, .62 + (k > 7 ? .06 : 0), z + (Math.floor(k / 4) % 3 - 1) * .12, .05); } block(x, z, w, .5); };
  const back = B + .2, photos = (info.stock || []).length;

  if (kind === "pub") { shelves(-.75, back, 3.3, [1.35, 1.75, 2.15], (x, y, z, w) => bottles(x, y, z, w, 20), "#4a2a18"); counter(-.75, -4.35, 3.4, "#43210f", "#a36a35"); [-1.2, -.9, -.6].forEach((x, i) => { box("#d9b25a", x, 1.24, -4.35, .04, .4, .04); box(["#c4452f", "#1d4a38", "#26252b"][i], x, 1.5, -4.33, .09, .16, .05); }); [-2, -1.2, -.4].forEach((x) => { cyl("#7b2f2a", x, .76, -3.72, .17, .06); cyl("#2b2320", x, .4, -3.72, .025, .7); cyl("#2b2320", x, .07, -3.72, .16, .03); }); table(-1.75, -1.9, "#7a4a2a", "#5a2f22"); }
  else if (kind === "restaurant") { shelves(-1, back, 2.6, [1.5, 1.95], (x, y, z, w) => bottles(x, y, z, w, 16), "#3f241c"); counter(-1, -4.6, 2.8, "#4d2723", "#c99a66"); table(-1.75, -1.7, "#f3ecdf", "#7a3b26"); table(-.1, -2.6, "#f3ecdf", "#7a3b26"); plant(-2.45, -3.4); }
  else if (kind === "cafe") { shelves(-1.2, back, 2.2, [1.5, 1.85], (x, y, z, w) => { for (let i = 0; i < 9; i++) cyl(any(["#fbf4e4", "#c9e0dc", "#e8b9a4"]), x - w / 2 + w * (i + .5) / 9, y + .05, z, .05, .1); }); counter(-.9, -4.35, 3, "#2f5a50"); box("#c9cdd0", -2, 1.25, -4.35, .6, .4, .42); box("#54585c", -2, 1.2, -4.12, .5, .1, .06); [-2.12, -1.88].forEach((x) => cyl("#23262c", x, 1.12, -4.1, .035, .06)); box("#b98a55", -.9, 1.12, -4.3, 1, .1, .4); for (let i = 0; i < 8; i++) ball(any(["#c98a45", "#e0aa62", "#8a5230"]), -1.3 + i * .115, 1.2, -4.25 + (i % 2) * .1, .055, .04); put("glass", BOX, M(-.9 * s, 1.27, -4.28, 1.06, .32, .46), "#cfe2ea", true); till(.2, -4.35); table(-1.8, -1.6, "#c99a66", "#2f5a50"); table(-.2, -2.3, "#c99a66", "#b8402a"); plant(-2.45, -3.2); }
  else if (kind === "takeaway") { [-1.9, -.8, .3].forEach((x) => { box("#23201e", x, 2.45, back, 1.02, .66, .06); put("m", QUAD, M(x * s, 2.45, back + .04, .94, .58), "#fff2cf", true); box(any(["#c4452f", "#d98b32", "#3f7a58"]), x - .26, 2.45, back + .045, .32, .42, .01); for (let k = 0; k < 4; k++) box("#8a765a", x + .17, 2.62 - k * .11, back + .045, .34 - r() * .1, .03, .01); }); counter(-.8, -4.1, 3.4, "#b8402a", "#f3ead6"); box("#c9cdd0", -1.7, 1.28, -4.1, .9, .46, .5); put("m", QUAD, M(-1.7 * s, 1.28, -3.845, .8, .3), "#ffcf7a", true); till(.4, -4.1); box("#8a5a34", -2.5, .48, -2, .42, .06, 1.8); [-2.7, -1.3].forEach((z) => box("#2b2320", -2.5, .24, z, .38, .44, .05)); block(-2.5, -2, .42, 1.8); }
  else if (kind === "grocer" || kind === "market") { const c = kind === "market" ? "#dfe3e4" : "#7a5433"; shelves(-1, back, 3.2, [.5, .95, 1.4, 1.85], (x, y, z, w) => packs(x, y, z, w), c); [-1, 1].forEach((q) => shelves(-1.05, -3.1 + q * .16, 1.9, [.35, .75, 1.15], (x, y, z, w) => packs(x, y, z, w), c)); block(-1.05, -3.1, 1.9, .62); fruit(-1.4, -1.15, 2); counter(.55, -4.45, 0.9, "#1d4a38", "#efe6d6"); till(.5, -4.45); }
  else if (kind === "hotel") { box("#54321f", -1, 1.95, back, 2.3, 1.1, .08); for (let j = 0; j < 3; j++) for (let i = 0; i < 8; i++) { box("#8a6242", -1.95 + i * .27, 1.6 + j * .34, back + .05, .22, .27, .02); box("#e3b75c", -1.95 + i * .27, 1.6 + j * .34, back + .07, .03, .12, .02); } counter(-1, -4.4, 2.7, "#54321f", "#efe9dd"); ball("#d9b25a", -.2, 1.09, -4.3, .06, .05); [[-2.35, .3, .7, .45, 1.7], [-2.6, .62, .2, .6, 1.7]].forEach(([x, y, w, h, d]) => box("#2f5a50", x, y, -2, w, h, d)); [-2.8, -1.2].forEach((z) => box("#28493f", -2.4, .45, z, .7, .5, .16)); block(-2.4, -2, .8, 1.8); plant(-2.45, -.95); box("#7a5433", -1.2, .38, -2, .6, .05, .9); [-.35, .35].forEach((z) => box("#3a261a", -1.2, .2, -2 + z, .5, .32, .04)); block(-1.2, -2, .6, .9); }
  else if (kind === "fitness") { put("m", QUAD, M(-1 * s, 1.7, B + .03, 3.2, 2), "#b7c9d8"); box("#23262c", -1, .5, -5.2, 2.9, .06, .4); box("#23262c", -1, .95, -5.3, 2.9, .06, .4); for (let i = 0; i < 9; i++) [.6, 1.05].forEach((y) => { [-.09, .09].forEach((a) => cyl("#15171b", -2.25 + i * .31, y, -5.2 + a, .07, .1)); box("#aeb4ba", -2.25 + i * .31, y, -5.2, .03, .03, .2); }); block(-1, -5.2, 2.9, .5); box("#c4452f", -1.7, .46, -3, .32, .1, 1.3); [-.5, .5].forEach((z) => box("#23262c", -1.7, .24, -3 + z, .4, .4, .06)); [-.85, .85].forEach((a) => cyl("#23262c", -1.7 + a, 1.1, -3.45, .2, .07)); box("#c9cdd0", -1.7, 1.1, -3.45, 1.9, .035, .035); [-.5, .5].forEach((a) => box("#23262c", -1.7 + a, .55, -3.45, .05, 1.1, .05)); block(-1.7, -3.1, 1.2, 1.4); ["#2e5d87", "#e8b13f", "#3f7a58"].forEach((c, i) => { ball(c, -2.4 + i * .5, .2, -1.3, .14); }); box("#2e5d87", -.1, .06, -2.6, .7, .03, 1.8); }
  else if (kind === "trade") { box("#d3b586", -1, 1.85, back - .1, 3.1, 1.2, .05); ["#c4452f", "#2b2b2e", "#2e5d87", "#e8b13f", "#3f7a58", "#c4452f", "#2b2b2e"].forEach((c, i) => { const x = -2.25 + i * .42; box("#8f979c", x, 2.05, back - .05, .05, .4, .03); box(c, x, 1.72, back - .05, .08, .3, .05); if (i % 2) box("#8f979c", x, 2.26, back - .05, .24, .08, .05); }); counter(-1, -4.4, 3, "#6d4a2f", "#c49a66"); shelves(-1.7, -2.6, 1.5, [.4, .85, 1.3], (x, y, z, w) => { for (let i = 0; i < 6; i++) { cyl("#d7dadc", x - w / 2 + w * (i + .5) / 6, y + .11, z, .095, .22); cyl(any(["#c4452f", "#2e5d87", "#e8b13f", "#3f7a58"]), x - w / 2 + w * (i + .5) / 6, y + .11, z, .098, .11); } }); block(-1.7, -2.6, 1.5, .35); till(.1, -4.4); }
  else if (kind === "maker") { shelves(-1, back, 3, [1.1, 1.55, 2], (x, y, z, w) => { for (let i = 0; i < 9; i++) { const c = any(["#e9dcc3", "#a9543a", "#3e6b73", "#e2a24b", "#7d5a6f"]), h = .1 + r() * .06, X = x - w / 2 + w * (i + .5) / 9; ball(c, X, y + h, z, .08, h); cyl(c, X, y + h * 1.95, z, .035, .07); } }, "#a77b4d"); counter(-1, -4.4, 2.8, "#9a6d40", "#e0c39a"); box("#b98a55", -1.6, .78, -2.4, 1.1, .06, 1.7); [[-.45, -.75], [.45, -.75], [-.45, .75], [.45, .75]].forEach(([a, e]) => box("#8a6038", -1.6 + a, .4, -2.4 + e, .07, .74, .07)); for (let i = 0; i < 6; i++) box(any(["#c4652f", "#2e5d87", "#e8b13f", "#8a3a66", "#efe6d6"]), -1.6 + (r() - .5) * .7, .84, -2.9 + i * .2, .26, .05, .16, r()); block(-1.6, -2.4, 1.1, 1.7); }
  else if (kind === "salon") { [-2.1, -1, .1].forEach((x) => { box("#8a6a4c", x, 1.75, B + .04, .84, 1.4, .05); put("m", QUAD, M(x * s, 1.75, B + .075, .74, 1.3), "#cfdee4"); box("#f3ead8", x, .92, B + .2, .9, .05, .36); cyl(any(["#c62828", "#2f5a50", "#d9a24b"]), x + .3, 1.03, B + .2, .035, .17); cyl("#ffffff", x + .2, 1.01, B + .2, .03, .13); cyl("#8f979c", x, .28, -4.5, .04, .46); cyl("#8f979c", x, .07, -4.5, .25, .04); box("#26252b", x, .56, -4.5, .54, .12, .52); box("#26252b", x, .95, -4.24, .5, .62, .1); [-.29, .29].forEach((a) => box("#26252b", x + a, .72, -4.5, .06, .06, .42)); block(x, -4.5, .5, .5); }); box("#b98a8a", -2.45, .42, -1.9, .55, .14, 1.5); box("#b98a8a", -2.72, .72, -1.9, .12, .6, 1.5); block(-2.45, -1.9, .55, 1.5); shelves(-1.05, -2.95, 1.1, [.5, .9, 1.3], (x, y, z, w) => bottles(x, y, z, w, 9), "#f3ead8"); block(-1.05, -2.95, 1.1, .35); plant(-2.5, -3.2); }
  else if (kind === "boutique") { const rail = (x, z, w, y = 1.5) => { box("#8f979c", x, y, z, w, .035, .035); [-1, 1].forEach((a) => box("#8f979c", x + a * w / 2, y / 2, z, .035, y, .035)); for (let i = 0; i < w / .1 - 1; i++) { const c = any(["#c62828", "#1b3d61", "#f3ead8", "#26252b", "#8a3a66", "#3f7a58", "#d9a24b", "#b9a7c9", "#6d7f95"]), h = .62 + r() * .3; box(c, x - w / 2 + .1 + i * .1, y - .06 - h / 2, z, .055, h, .38); } block(x, z, w, .4); }; rail(-1.6, back, 1.9, 1.75); rail(-1.9, -3.4, 1.5); const figure = (x, z, c) => { cyl("#8f979c", x, .07, z, .2, .03); cyl("#8f979c", x, .4, z, .02, .65); put("m", new THREE.CylinderGeometry(.13, .3, .75, 14), M(x * s, .98, z), c); put("m", new THREE.CylinderGeometry(.19, .13, .42, 14), M(x * s, 1.5, z), c); cyl("#ead8c3", x, 1.76, z, .045, .14); ball("#ead8c3", x, 1.93, z, .1, .13, .11); block(x, z, .4, .4); }; figure(-.35, -4.9, "#c62828"); figure(.35, -4.6, "#1b3d61"); box("#c9a877", -1.5, .72, -1.9, 1.3, .06, .75); [[-.58, -.3], [.58, -.3], [-.58, .3], [.58, .3]].forEach(([a, e]) => box("#8a6038", -1.5 + a, .38, -1.9 + e, .06, .66, .06)); for (let i = 0; i < 4; i++) for (let j = 0; j < 1 + r() * 3; j++) box(any(["#c62828", "#f3ead8", "#1b3d61", "#d9a24b", "#6d7f95"]), -1.95 + i * .3, .78 + j * .05, -1.9, .25, .045, .36); block(-1.5, -1.9, 1.3, .75); }
  else if (kind === "clinic") { shelves(-1.7, back, 2, [1.2, 1.6, 2], (x, y, z, w) => packs(x, y, z, w, .24), "#ffffff"); box("#1f7a6d", .1, 1.9, back - .1, .8, .8, .05); box("#ffffff", .1, 1.9, back - .06, .18, .56, .03); box("#ffffff", .1, 1.9, back - .06, .56, .18, .03); counter(-.9, -4.4, 2.7, "#ffffff", "#9fc7c9"); till(-.1, -4.4); [-2.9, -2.2, -1.5].forEach((z) => { box("#2f7f86", -2.45, .46, z, .5, .08, .52); box("#2f7f86", -2.7, .8, z, .06, .56, .52); [-.2, .2].forEach((a) => box("#8f979c", -2.45, .24, z + a, .44, .42, .03)); }); block(-2.45, -2.2, .55, 2); plant(-2.45, -.95); }
  else if (kind === "home") { box("#7b4a2c", -2, .95, B + .3, 1.2, 1.8, .5); [[-.29, 1.35], [.29, 1.35], [-.29, .5], [.29, .5]].forEach(([a, y]) => box("#9a6238", -2 + a, y, B + .56, .52, .72, .03)); block(-2, B + .3, 1.2, .5); box("#b8863a", -.4, 1.95, B + .04, 1.1, 1, .05); put("m", QUAD, M(-.4 * s, 1.95, B + .075, .92, .82), "#cfdee4"); box("#9a6d40", -.4, .8, B + .25, 1.3, .08, .42); [-.55, .55].forEach((a) => box("#7a5433", -.4 + a, .42, B + .25, .07, .72, .36)); ball("#3e6b73", -.75, .98, B + .25, .1, .14); ball("#e2a24b", -.1, .96, B + .25, .08, .12); [["#2f5a50", .32, .8], ["#2f5a50", .66, .2]].forEach(([c, y, d], i) => box(c, i ? -2.5 : -2.2, y, -2.7, d, i ? .75 : .32, 1.8)); [-3.55, -1.85].forEach((z) => box("#28493f", -2.2, .48, z, .8, .5, .14)); block(-2.2, -2.7, .85, 1.9); box("#9a6d40", -1.15, .42, -2.7, .55, .06, 1); [-.4, .4].forEach((z) => box("#7a5433", -1.15, .22, -2.7 + z, .45, .36, .05)); block(-1.15, -2.7, .55, 1); cyl("#d9b25a", -2.5, .9, -1.2, .02, 1.7); cyl("#d9b25a", -2.5, .07, -1.2, .16, .03); put("m", CONE, M(-2.5 * s, 1.85, -1.2, .27, .3, .27), "#ffe7ae", true); box("#8d3b34", -1.6, .055, -2.6, 2.3, .012, 2.6); }
  else if (kind === "gallery") { const art = (x, y, w, h) => { box("#1d1a18", x, y, B + .03, w + .08, h + .08, .04); box(any(["#f7f1e3", "#dfe8ea", "#efe0d0"]), x, y, B + .055, w, h, .012); for (let i = 0; i < 6; i++) put("m", BALL, M((x + (r() - .5) * w * .6) * s, y + (r() - .5) * h * .6, B + .062, .05 + r() * w * .16, .05 + r() * h * .16, .008), any(["#c62828", "#1b3d61", "#e8b13f", "#3f7a58", "#d98aa0", "#26252b"])); }; art(-2, 1.75, 1, 1.3); art(-.5, 1.8, 1.3, .95); [[-1.7, -3.2], [-.3, -4]].forEach(([x, z], i) => { box("#ffffff", x, .5, z, .42, .95, .42); ball(["#b98a55", "#26252b"][i], x, 1.18, z, .13, .2, .13); block(x, z, .42, .42); }); box("#26252b", -1.7, .44, -1.7, 1.4, .08, .45); [-.55, .55].forEach((a) => box("#26252b", -1.7 + a, .22, -1.7, .06, .4, .4)); block(-1.7, -1.7, 1.4, .45); }
  else if (kind === "florist") { const bunch = (x, y, z, k = 1) => { const c = any(["#e04b6a", "#f4b8c8", "#ffffff", "#ffd257", "#9a5bb0", "#ff8c42"]); cyl("#a9b2b8", x, y + .13, z, .1 * k, .26); for (let i = 0; i < 9; i++) ball(i % 3 ? c : "#4b7440", x + (r() - .5) * .3 * k, y + .34 + r() * .16, z + (r() - .5) * .28 * k, .055); }; [0, 1, 2].forEach((j) => { box("#7a5433", -1.1, .3 + j * .42, back + (2 - j) * .3 - .02, 3, .05, .34); box("#6d4a2f", -1.1, .15 + j * .21, back + (2 - j) * .3 - .02, 2.9, .3 + j * .42, .06); for (let i = 0; i < 8; i++) bunch(-2.4 + i * .37, .33 + j * .42, back + (2 - j) * .3); }); block(-1.1, back + .3, 3, 1); [[-2.4, -3.4], [-2.4, -2.9], [-2, -3.15], [-2.4, -1.4], [-1.95, -1.2], [-1.5, -1.35]].forEach(([x, z]) => { bunch(x, .05, z, 1.3); block(x, z, .2, .2); }); counter(-.9, -2.9, 1.3, "#2f5a50", "#c99a66"); bunch(-1.2, 1.05, -2.9); plant(.6, -4.9); }
  else if (kind === "laundry") { box("#8f979c", -1, 2.3, back + .1, 3.2, .04, .04); for (let i = 0; i < 22; i++) { const c = any(["#ffffff", "#e6eef2", "#1b3d61", "#26252b", "#efe6d6", "#c9d6e2"]), h = .8 + r() * .3; box(c, -2.5 + i * .142, 2.24 - h / 2, back + .1, .07, h, .42); } [-2.15, -1.35, -.55].forEach((x) => { box("#f3f5f6", x, .52, back + .12, .72, .95, .6); put("m", CYL, M(x * s, .5, back + .43, .24, .03, .24, Math.PI / 2), "#54687a"); put("m", CYL, M(x * s, .5, back + .445, .17, .03, .17, Math.PI / 2), "#a9c3d6"); }); block(-1.35, back + .12, 2.5, .6); counter(-1.05, -3.5, 2.9, "#2e5d87", "#ffffff"); till(-.2, -3.5); box("#ffffff", -1.7, 1.12, -3.5, .5, .14, .36); box("#e6eef2", -1.7, 1.24, -3.5, .46, .1, .34); box("#8a5a34", -2.5, .46, -1.8, .42, .06, 1.4); [-2.3, -1.3].forEach((z) => box("#2b2320", -2.5, .24, z, .38, .42, .05)); block(-2.5, -1.8, .42, 1.4); }
  else if (kind === "garage") { const T = new THREE.TorusGeometry(.26, .09, 8, 18); [-2.3, -1.65, -1].forEach((x) => put("m", T, M(x * s, 2.1, back - .02), "#1d1a18")); box("#c4452f", .1, .62, back + .1, .9, 1.1, .5); for (let i = 0; i < 5; i++) box("#efe6d6", .1, .28 + i * .2, back + .36, .7, .025, .03); block(.1, back + .1, .9, .5); box("#6d4a2f", -1.7, .9, back + .1, 2, .07, .55); [-.9, .9].forEach((a) => box("#5a3d26", -1.7 + a, .46, back + .1, .08, .84, .5)); [[-2.3, "#e8b13f"], [-1.8, "#2e5d87"], [-1.3, "#c4452f"]].forEach(([x, c]) => cyl(c, x, 1.05, back + .1, .09, .22)); block(-1.7, back + .1, 2, .55); const Z = -2.5, X = -1.6, c = L.fascia === "#efe5cd" ? "#2e5d87" : L.fascia; box(c, X, .56, Z, 1.35, .42, 2.9); box(c, X, .95, Z - .1, 1.15, .42, 1.5); [-.585, .585].forEach((a) => box("#bcd3e2", X + a, .98, Z - .1, .02, .28, 1.3)); box("#bcd3e2", X, .98, Z + .66, 1, .28, .02); box("#bcd3e2", X, .98, Z - .86, 1, .28, .02); [-.45, .45].forEach((a) => box("#fff1c4", X + a, .6, Z + 1.46, .24, .12, .02)); [[-.62, -.9], [.62, -.9], [-.62, .9], [.62, .9]].forEach(([a, e]) => { put("m", CYL, M((X + a) * s, .32, Z + e, .28, .2, .28, 0, 0, Math.PI / 2), "#1d1a18"); put("m", CYL, M((X + a) * s, .32, Z + e, .14, .22, .14, 0, 0, Math.PI / 2), "#c9cdd0"); }); block(X, Z, 1.35, 2.9); }
  else if (kind === "store") { shelves(-1, back, 3.1, [.5, .92, 1.34, 1.76, 2.18], (x, y, z, w) => packs(x, y, z, w, .32, .18)); shelves(-1.7, -3.1, 1.6, [.35, .75, 1.15], (x, y, z, w) => packs(x, y, z, w, .3)); block(-1.7, -3.1, 1.6, .35); box("#9a6d40", -1.6, .72, -1.7, 1.3, .06, .8); [[-.55, -.3], [.55, -.3], [-.55, .3], [.55, .3]].forEach(([a, e]) => box("#7a5433", -1.6 + a, .38, -1.7 + e, .06, .66, .06)); [-.25, .1, .4].forEach((e) => packs(-1.6, .75, -1.75 + e, 1.1, .1 + e * .1, .2)); block(-1.6, -1.7, 1.3, .8); counter(.4, -4.5, .95, "#1b3d61", "#efe6d6"); till(.35, -4.5); }
  else { const desk = (x, z) => { box("#c49a66", x, .76, z, 1.3, .05, .65); [-.58, .58].forEach((a) => box("#3a3230", x + a, .4, z, .05, .7, .6)); box("#1c2230", x, 1.08, z, .56, .34, .03); put("m", QUAD, M(x * s, 1.08, z + .02, .52, .3), "#9cc7e6", true); box("#1c2230", x, .86, z, .05, .16, .05); box("#dcd6ca", x, .8, z + .2, .4, .02, .14); chair(x, z + .72, Math.PI, "#33415c"); block(x, z + .25, 1.3, 1.1); }; desk(-1.7, -4.3); desk(-1.7, -2.4); shelves(-.6, back, 1.8, [1.4, 1.8], (x, y, z, w) => packs(x, y, z, w, .28)); counter(.35, -4.75, 1.1, L.fascia === "#efe5cd" ? "#26252b" : L.fascia, "#efe6d6"); plant(-2.5, -.95); }

  /* ---- the owner's part: photos on the wall and in the window, and the welcome screen ---- */
  const mesh = (w, h, mat, x, y, z, ry, data) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); o.position.set(x, y, z); o.rotation.y = ry; own.push(o); group.add(o); if (data) { Object.assign(o.userData, data); targets.push(o); } return o; };
  const wallX = -s * 2.8, face = s * Math.PI / 2;
  (info.stock || []).slice(0, 16).forEach((it, i) => {
    const near = i >= 8, k = i % 8, col = k % 4, row = Math.floor(k / 4), z = -1.15 - col * 1.02, y = 2.32 - row * 1.12, X = near ? -wallX : wallX, a = near ? -1 : 1;
    const mat = framed(it); mesh(.84, 1.017, mat, X, y, z, a * face, { item: i }); put("m", BOX, M(X - a * s * .03, y, z, .05, 1.08, .9), "#1d1a18");
    if (i < 3) { const x = -s * .72 + (i - 1) * 1.22; const o = mesh(.72, .87, mat, x, 1.32, -.36, 0); o.userData.window = true; put("m", BOX, M(x, 1.32, -.39, .78, .93, .035), "#1d1a18"); put("m", BOX, M(x, .78, -.5, .05, .3, .05), "#7a5433"); }
  });
  if (photos) put("m", BOX, M(-s * .72, .62, -.42, 3.9, .05, .5), "#e9dcc3");
  else if (!info.inside) mesh(1.7, .85, lettering([[["clinic", "office", "salon", "fitness", "hotel", "local"].includes(kind) ? "Photos" : "Products", .32, 84, "800"], ["The owner hasn't added photos yet", .7, 44]], 1.7, .85, "#ffffff", "#171717"), wallX, 1.95, -2.7, face, { empty: true });

  /* A photo of the real inside, large: on the main wall if there's no stock yet, otherwise on the wall by the door (smaller, in the corner, when both walls are full). */
  if (info.inside) {
    const full = photos > 8, A = photos ? 1 : -1, w = full ? .86 : 2.3, h = full ? .6 : 1.45, z = full ? -5.12 : -2.7, y = full ? 2.32 : 1.95;
    const c = paint(full ? 512 : 1024, full ? 357 : 646, (x) => { x.fillStyle = "#e7e2da"; x.fillRect(0, 0, 1024, 646); }), t = tex(c), img = new Image(); img.crossOrigin = "anonymous";
    img.onload = () => { const x = c.getContext("2d"), k = Math.max(c.width / img.naturalWidth, c.height / img.naturalHeight), a = c.width / k, e = c.height / k; x.drawImage(img, (img.naturalWidth - a) / 2, (img.naturalHeight - e) / 2, a, e, 0, 0, c.width, c.height); t.needsUpdate = true; };
    img.src = info.inside; mesh(w, h, new THREE.MeshBasicMaterial({ map: t, toneMapped: false }), -A * wallX, y, z, -A * face); put("m", BOX, M(-A * wallX + A * s * .03, y, z, .05, h + .1, w + .1), L.fascia === "#efe5cd" ? "#1d1a18" : L.fascia);
  }

  const sx = s * 1.95, sz = -5.52; let screen;
  if (info.video) {
    const v = document.createElement("video"); v.playsInline = true; v.setAttribute("playsinline", ""); v.crossOrigin = "anonymous"; v.preload = "auto"; v.src = info.video;
    const still = lettering([["Welcome to", .36, 58], [b.name, .52, 96, "800"], ["Tap to play", .74, 48]], 1.15, 2.05, "#171717", "#ffffff");
    screen = mesh(1.15, 2.05, still, sx, 1.45, sz, 0, { play: true }); screen.userData.video = v;
    const fit = () => { const q = v.videoWidth / v.videoHeight || .56, h = Math.min(2.05, 1.5 / q); screen.scale.set(h * q / 1.15, h / 2.05, 1); edge.scale.set((h * q + .12) / 1.27, (h + .12) / 2.17, 1); };
    v.addEventListener("playing", () => { if (screen.material === still) { const t = new THREE.VideoTexture(v); t.colorSpace = THREE.SRGBColorSpace; screen.material = new THREE.MeshBasicMaterial({ map: t, toneMapped: false }); fit(); still.map.dispose(); still.dispose(); } });
  } else screen = mesh(1.15, 2.05, lettering([["Welcome to", .36, 72], [b.name, .56, 132, "800"]], 1.15, 2.05, L.fascia, L.ink), sx, 1.45, sz, 0);
  const edge = mesh(1.27, 2.17, new THREE.MeshBasicMaterial({ color: "#1d1a18" }), sx, 1.45, sz - .02, 0);

  /* The door: hinged on the outside edge and opens inwards. */
  const leaf = new THREE.Group(), dk = new RoomKit(), part = (c, x, y, w, h, d = .07) => dk.add("m", BOX, M(-s * x, y, 0, w, h, d), c, true);
  part(L.fascia, .1, 1.3, .2, 2.6); part(L.fascia, 1.16, 1.3, .2, 2.6); part(L.fascia, .63, .36, .9, .72); part(L.fascia, .63, 2.5, .9, .2); part(L.ink, 1.12, 1.2, .045, .5, .16);
  dk.add("glass", QUAD, M(-s * .63, 1.6, .04, .9, 1.8), "#ffffff", true);
  leaf.position.set(s * 2.64, 0, -.42);

  const fl = tex(floor(TILED.includes(kind))), pool = tex(paint(64, 64, (x) => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(0, 0, 64, 64); }));
  const mats = { m: new THREE.MeshBasicMaterial({ vertexColors: true }), floor: new THREE.MeshBasicMaterial({ vertexColors: true, map: fl }), glow: new THREE.MeshBasicMaterial({ vertexColors: true, map: pool, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .5 }), glass: new THREE.MeshBasicMaterial({ color: "#dfe8ff", transparent: true, opacity: .16, depthWrite: false }) };
  /* each floor strip shows its own part of the planks */
  { const k = kit.b.floor; for (let i = 0; i < k.p.length / 3; i++) { k.u[i * 2] = k.p[i * 3] / 5.72 + .5; k.u[i * 2 + 1] = (k.p[i * 3 + 2] - B) / 5.6; } }
  kit.build(group, mats); dk.build(leaf, mats); group.add(leaf);

  let open = 0;
  return {
    group, targets, solid, side: s, video: info.video ? screen.userData.video : null, screen,
    swing(want, dt) { open += (want - open) * (dt ? 1 - Math.exp(-dt * 5) : 1); leaf.rotation.y = -s * open * 1.75; },
    dispose() {
      if (info.video) { const v = screen.userData.video; v.pause(); v.removeAttribute("src"); v.load(); }
      group.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); own.forEach((o) => { if (o.material.map) o.material.map.dispose(); o.material.dispose(); }); Object.values(mats).forEach((m) => m.dispose()); fl.dispose(); pool.dispose();
    }
  };
}
