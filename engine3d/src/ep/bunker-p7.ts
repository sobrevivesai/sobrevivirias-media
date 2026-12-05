// EL BÚNKER · Parte 7 "LA MANO" — mundo 3D + tarjetas 2D, cada cuadro es función pura del número de cuadro.
import * as THREE from "three";
import { EffectComposer, RenderPass, EffectPass, ToneMappingEffect, ToneMappingMode, SMAAEffect, SMAAPreset } from "postprocessing";
import { InkPass, NOINK } from "../kit/ink";
import { LensBlur } from "../kit/lensblur";
import { GradeEffect, GRADES } from "../kit/grade";
import { TONE, CHAR, twoTone, untone } from "../kit/shade";
import { cardShade, CARD_K, blobMaterial } from "../kit/cardshade";
import { ctex, rng, jit } from "../kit/paint";
import { Pen, bodyFront, bodySide, FrontOpts, Outfit, INK } from "../toon33";
import { BU, ELLA } from "../castdefs";

const Q = new URLSearchParams(location.search);
const W = +(Q.get("w") || 720), H = Math.round(W * 16 / 9), FPS = 30;
const renderer = new THREE.WebGLRenderer({ antialias: false, stencil: false, preserveDrawingBuffer: true });
renderer.setSize(W, H); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(40, W / H, 0.1, 1500);

// ---------- helpers ----------
const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const sst = (x: number) => { x = clamp(x); return x * x * x * (x * (6 * x - 15) + 10); };
const eOut = (x: number) => 1 - Math.pow(1 - clamp(x), 3);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const nz = (t: number, s: number) => Math.sin(t * 1.7 + s) * 0.6 + Math.sin(t * 0.63 + s * 2.1) * 0.4;
const hash = (n: number) => { const x = Math.sin(n * 91.345) * 47453.5453; return x - Math.floor(x); };
const lam = (o: THREE.MeshLambertMaterialParameters) => twoTone(new THREE.MeshLambertMaterial(o));
const add = (g: THREE.Object3D, m: THREE.Mesh, x: number, y: number, z: number, cast = true) => {
  m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true; g.add(m); return m;
};
const box = (w: number, h: number, d: number, mat: THREE.Material | THREE.Material[]) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
const cyl = (r: number, h: number, mat: THREE.Material, n = 16) => new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, n), mat);
const plane = (w: number, h: number, mat: THREE.Material) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
const repT = (t: THREE.Texture, x: number, y: number) => { const c = t.clone(); c.repeat.set(x, y); c.wrapS = c.wrapT = THREE.RepeatWrapping; c.needsUpdate = true; return c; };


// ---------- painted textures ----------
const concT = ctex("conc", 512, 512, (g, r) => {
  g.fillStyle = "#8d9094"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 90; i++) { g.fillStyle = r() < 0.5 ? "rgba(60,60,66,0.10)" : "rgba(210,210,215,0.10)"; g.beginPath(); g.ellipse(r() * 512, r() * 512, 8 + r() * 50, 4 + r() * 24, r() * 3, 0, 7); g.fill(); }
  g.strokeStyle = "rgba(40,40,46,0.55)"; g.lineWidth = 4; for (let x = 0; x <= 512; x += 256) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 512); g.stroke(); } for (let y = 0; y <= 512; y += 170) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); }
});
const floorT = ctex("bfloor", 512, 512, (g, r) => {
  g.fillStyle = "#5d646b"; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = "rgba(20,22,28,0.6)"; g.lineWidth = 5; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, 512); g.stroke(); g.beginPath(); g.moveTo(0, i * 128); g.lineTo(512, i * 128); g.stroke(); }
  for (let i = 0; i < 40; i++) { g.fillStyle = "rgba(255,255,255,0.05)"; g.fillRect(r() * 512, r() * 512, 30 + r() * 60, 3); }
});
const metalT = ctex("metalb", 256, 256, (g, r) => {
  g.fillStyle = "#7e8890"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 30; i++) { g.strokeStyle = "rgba(255,255,255,0.08)"; g.beginPath(); const y = r() * 256; g.moveTo(0, y); g.lineTo(256, y + 4); g.stroke(); }
  g.strokeStyle = "rgba(30,30,40,0.7)"; g.lineWidth = 6; g.strokeRect(8, 8, 240, 240);
  g.fillStyle = "#3a3f46"; for (const [x, y] of [[20, 20], [236, 20], [20, 236], [236, 236]]) { g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); }
});
const canT = ctex("cans", 256, 256, (g) => { for (let i = 0; i < 4; i++) { g.fillStyle = ["#c0392b", "#d6a82a", "#3f7a3a", "#2f6fa8"][i]; g.fillRect(i * 64, 0, 64, 256); g.fillStyle = "#f4efe0"; g.fillRect(i * 64 + 8, 90, 48, 70); } });
const barT = ctex("barrel", 256, 256, (g) => { g.fillStyle = "#2f6fb8"; g.fillRect(0, 0, 256, 256); g.fillStyle = "rgba(255,255,255,0.18)"; g.fillRect(20, 0, 24, 256); g.strokeStyle = "rgba(10,20,50,0.7)"; g.lineWidth = 6; for (const y of [60, 196]) { g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke(); } g.fillStyle = "#e8f1fb"; g.font = "bold 40px sans-serif"; g.fillText("AGUA", 90, 140); });
const hatchT = ctex("hatch", 256, 256, (g, r) => {
  g.fillStyle = "#59616a"; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = "rgba(15,18,24,0.8)"; g.lineWidth = 8; g.beginPath(); g.arc(128, 128, 118, 0, 7); g.stroke(); g.beginPath(); g.arc(128, 128, 60, 0, 7); g.stroke();
  g.fillStyle = "#c8a02a"; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; g.beginPath(); g.arc(128 + Math.cos(a) * 92, 128 + Math.sin(a) * 92, 8, 0, 7); g.fill(); }
  for (let i = 0; i < 30; i++) { g.fillStyle = "rgba(120,60,30,0.15)"; g.beginPath(); g.ellipse(r() * 256, r() * 256, 6 + r() * 20, 3 + r() * 8, 0, 0, 7); g.fill(); }
});
const FONT = "Patrick";
const monCv = document.createElement("canvas"); monCv.width = 512; monCv.height = 384;
const monTex = new THREE.CanvasTexture(monCv); monTex.colorSpace = THREE.SRGBColorSpace; monTex.anisotropy = 8;
const womanCv = document.createElement("canvas"); womanCv.width = 900; womanCv.height = 1500;
let womanKey = "", monKey = "";
const drawKey = (g: CanvasRenderingContext2D, x: number, y: number, s: number) => {
  g.save(); g.translate(x, y); g.scale(s, s); g.lineJoin = "round";
  for (const [col, w] of [["#102010", 22], ["#f2ffc0", 12]] as [string, number][]) {
    g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.arc(0, -42, 24, 0, 7); g.moveTo(0, -18); g.lineTo(0, 62); g.moveTo(0, 38); g.lineTo(28, 38); g.moveTo(0, 60); g.lineTo(28, 60); g.stroke();
  }
  g.restore();
};
type Mon = { creep: number; zoom: number; expr: string; bang?: number; key?: boolean; look?: number; point?: boolean; climb?: number; empty?: boolean };
const drawMon = (m: Mon, t: number) => {
  const mk = JSON.stringify(m) + Math.floor(t * 10); if (mk === monKey) return; monKey = mk;
  const g = monCv.getContext("2d")!;
  const gr = g.createRadialGradient(256, 150, 20, 256, 190, 300); gr.addColorStop(0, "#4f9e68"); gr.addColorStop(1, "#0b1f10"); g.fillStyle = gr; g.fillRect(0, 0, 512, 384);
  if (!m.empty) {
  // lo que la sigue: silueta baja con ojos amarillo-verdes (entra desde la derecha)
  const cx = lerp(600, 350, m.creep), cy = 250 - 20 * m.zoom - 460 * (m.climb ?? 0);
  g.fillStyle = "#06100a"; g.beginPath(); g.ellipse(cx + 40, cy + 70, 100, 62, -0.1, 0, 7); g.fill(); g.beginPath(); g.arc(cx, cy, 52, 0, 7); g.fill(); g.fillRect(cx - 40, cy + 100, 190, 22);
  g.fillStyle = "#e4ff8a"; g.shadowColor = "#e4ff8a"; g.shadowBlur = 14; g.beginPath(); g.arc(cx - 18, cy - 6, 8, 0, 7); g.arc(cx + 16, cy - 6, 8, 0, 7); g.fill(); g.shadowBlur = 0;
  const wk = m.expr + (m.key ? "k" : "") + (m.point ? "p" : "") + (m.look ?? 0);
  if (wk !== womanKey) { womanKey = wk; const w = womanCv.getContext("2d")!; w.setTransform(1, 0, 0, 1, 0, 0); w.clearRect(0, 0, 900, 1500); w.setTransform(1.5, 0, 0, 1.5, 0, 0);
    bodyFront(new Pen(w), ELLA, { mode: "stand", expr: m.expr as any, look: m.look ?? 0, seed: 11, arms: m.key ? ("hip" as any) : m.point ? "point" : undefined }); }
  // ubicación: la cabeza queda centrada; zoom 0 = cuerpo lejos, 1 = primer plano
  const s = lerp(0.27, 0.6, m.zoom), hx = lerp(m.key ? 215 : 190, m.key ? 215 : 256, m.zoom) + (m.bang ?? 0) * 10, hy = lerp(150, 208, m.zoom) - (m.bang ?? 0) * 8;
  // altura de la cabeza dentro de la tarjeta (en px del lienzo)
  const headY = HEAD_Y * 1.5;
  g.filter = "grayscale(1) brightness(0.95)"; g.drawImage(womanCv, hx - 450 * s, hy - headY * s, 900 * s, 1500 * s); g.filter = "none";
  g.globalCompositeOperation = "multiply"; g.fillStyle = "#8ff0a8"; g.fillRect(0, 0, 512, 384); g.globalCompositeOperation = "source-over";
  }
  if (m.key) { g.strokeStyle = "#06100a"; g.lineWidth = 20; g.lineCap = "round"; g.beginPath(); g.moveTo(262, 330); g.lineTo(345, 262); g.stroke(); drawKey(g, 352, 208, 1.35); }
  g.fillStyle = "rgba(0,0,0,0.22)"; for (let y = (Math.floor(t * 20) % 4); y < 384; y += 4) g.fillRect(0, y, 512, 2);
  for (let i = 0; i < 5; i++) { const y = hash(i + Math.floor(t * 10)) * 384; g.fillStyle = "rgba(200,255,210,0.10)"; g.fillRect(0, y, 512, 2 + hash(i) * 5); }
  g.fillStyle = "#bff5cc"; g.font = "bold 22px monospace"; g.fillText("CAM 1 · ESCOTILLA", 16, 30); if (t % 1 < 0.7) { g.fillStyle = "#ff4a3a"; g.beginPath(); g.arc(484, 24, 8, 0, 7); g.fill(); }
  monTex.needsUpdate = true;
};
const lblT = ctex("lbl", 256, 128, (g) => { g.fillStyle = "#f2e9c8"; g.fillRect(0, 0, 256, 128); g.fillStyle = "#222"; g.font = "bold 30px sans-serif"; g.fillText("AIRE · 14 DÍAS", 14, 56); g.fillStyle = "#c62020"; g.fillRect(14, 74, 228, 10); });
const blobT = ctex("blobb", 128, 128, (g) => { const gr = g.createRadialGradient(64, 64, 4, 64, 64, 62); gr.addColorStop(0, "#7a7480"); gr.addColorStop(0.6, "#bdb8c0"); gr.addColorStop(1, "#ffffff"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); });

// ---------- sets ----------
const SETS: Record<string, THREE.Group> = {};
const mkSet = (k: string, x: number) => { const g = new THREE.Group(); g.position.set(x, 0, 0); scene.add(g); SETS[k] = g; return g; };
const lights = { panels: [] as THREE.Mesh[] };
const room = (G: THREE.Group, w: number, d: number, h: number, wall: THREE.Material, floor: THREE.Material, ceil: THREE.Material) => {
  const f = add(G, plane(w, d, floor), 0, 0, 0, false); f.rotation.x = -Math.PI / 2;
  const c = add(G, plane(w, d, ceil), 0, h, 0, false); c.rotation.x = Math.PI / 2;
  add(G, plane(w, h, wall), 0, h / 2, -d / 2, false);
  const fr = add(G, plane(w, h, wall), 0, h / 2, d / 2, false); fr.rotation.y = Math.PI;
  const l = add(G, plane(d, h, wall), -w / 2, h / 2, 0, false); l.rotation.y = Math.PI / 2;
  const r = add(G, plane(d, h, wall), w / 2, h / 2, 0, false); r.rotation.y = -Math.PI / 2;
};
const BK = mkSet("bunk", 0);
const parts = { wheel: new THREE.Group(), keyProp: new THREE.Group(), hatch: new THREE.Group(), fan: new THREE.Group(), eyes: new THREE.Group(), lamp: null as THREE.Mesh | null, mon: null as THREE.Mesh | null, dust: [] as THREE.Mesh[] };
{
  const G = BK, W_ = 5.5, D_ = 6, H_ = 2.6;
  room(G, W_, D_, H_, lam({ map: repT(concT, 3, 1.2) }), lam({ map: repT(floorT, 3, 3.2) }), lam({ map: repT(concT, 3, 3) }));
  const steel = lam({ map: repT(metalT, 1, 1) }), dark = lam({ color: "#2e3238" });
  // escotilla en el techo, sobre la escalera (pared del fondo)
  parts.hatch.position.set(1.2, H_ - 0.02, -2.3); G.add(parts.hatch);
  { const h = add(parts.hatch, cyl(0.52, 0.1, lam({ map: hatchT }), 24), 0, -0.05, 0); h.castShadow = false;
    add(parts.hatch, cyl(0.08, 0.2, dark, 8), 0, -0.2, 0); parts.wheel.position.set(0, -0.3, 0); parts.wheel.rotation.y = 0.4; parts.hatch.add(parts.wheel);
    add(parts.wheel, box(0.8, 0.07, 0.07, dark), 0, 0, 0); add(parts.wheel, box(0.07, 0.07, 0.8, dark), 0, 0, 0);
    const ym = lam({ color: "#d6a82a" }); add(parts.wheel, new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.035, 8, 36), ym), 0, 0, 0).rotation.x = Math.PI / 2; add(parts.wheel, box(0.14, 0.1, 0.14, ym), 0.4, 0, 0); }
  // escalera
  for (const s of [-0.22, 0.22]) add(G, box(0.05, 2.6, 0.05, steel), 1.2 + s, 1.3, -2.92);
  for (let i = 0; i < 8; i++) add(G, box(0.44, 0.04, 0.05, steel), 1.2, 0.3 + i * 0.3, -2.92);
  // barriles de agua (izquierda del fondo)
  const bm = lam({ map: repT(barT, 1, 1) });
  for (let i = 0; i < 4; i++) add(G, cyl(0.28, 0.9, bm, 16), -2.2 + (i % 2) * 0.6, 0.45 + Math.floor(i / 2) * 0.9, -2.55);
  // estante con latas (pared izquierda)
  const cm = lam({ map: repT(canT, 2, 1) }), wood = lam({ color: "#7a5a3a" });
  for (let r = 0; r < 3; r++) { add(G, box(0.5, 0.05, 2.2, wood), -2.5, 0.5 + r * 0.55, 0.2); for (let i = 0; i < 9; i++) add(G, cyl(0.07, 0.2, cm, 10), -2.5 + (i % 2) * 0.08, 0.63 + r * 0.55, -0.8 + i * 0.25); }
  // litera (pared derecha)
  const bed = lam({ color: "#4a6a4f" }); for (const y of [0.45, 1.3]) { add(G, box(1.0, 0.12, 2.2, bed), 2.15, y, 0.9); }
  for (const [x, z] of [[1.65, -0.15], [2.65, -0.15], [1.65, 1.95], [2.65, 1.95]]) add(G, box(0.06, 1.6, 0.06, steel), x, 0.8, z);
  // filtro de aire (frente-derecha del fondo): caja con ventilador
  add(G, box(0.9, 0.9, 0.5, steel), 2.2, 1.0, -2.65); add(G, plane(0.6, 0.3, lam({ map: lblT })), 2.2, 1.45, -2.39, false);
  parts.fan.position.set(2.2, 0.85, -2.39); G.add(parts.fan); add(parts.fan, cyl(0.22, 0.03, dark, 20), 0, 0, 0).rotation.x = Math.PI / 2;
  for (let i = 0; i < 4; i++) { const b = add(parts.fan, box(0.4, 0.05, 0.02, lam({ color: "#aab2ba" })), 0, 0, 0.042); b.rotation.z = i * Math.PI / 4; }
  // ojos amarillos dentro del ducto (detrás de las aspas)
  parts.eyes.position.set(2.2, 0.85, -2.39); G.add(parts.eyes);
  for (const x of [-0.13, 0.13]) { const em = new THREE.MeshBasicMaterial({ color: 0xe4ff8a, transparent: true });
    const e = add(parts.eyes, new THREE.Mesh(new THREE.CircleGeometry(0.022, 16), em), x, 0.055, 0.02, false); e.layers.set(NOINK);
    const gl = add(parts.eyes, new THREE.Mesh(new THREE.CircleGeometry(0.06, 20), new THREE.MeshBasicMaterial({ color: 0xc8ff40, transparent: true, opacity: 0.25, depthWrite: false })), x, 0.055, 0.019, false); gl.layers.set(NOINK);
    const pu = add(parts.eyes, plane(0.007, 0.03, new THREE.MeshBasicMaterial({ color: 0x101408, transparent: true })), x, 0.055, 0.021, false); pu.layers.set(NOINK); }
  parts.eyes.visible = false;
  // mesa con monitor (pared izquierda frente)
  add(G, box(1.1, 0.07, 0.7, wood), -2.2, 0.8, 2.0); for (const [x, z] of [[-2.7, 1.7], [-1.7, 1.7], [-2.7, 2.3], [-1.7, 2.3]]) add(G, box(0.06, 0.78, 0.06, steel), x, 0.4, z);
  add(G, box(0.62, 0.48, 0.1, dark), -2.2, 1.1, 1.8); parts.mon = add(G, plane(0.54, 0.4, new THREE.MeshBasicMaterial({ map: monTex })), -2.2, 1.1, 1.855, false);
  // lámpara colgante con foco
  add(G, cyl(0.01, 0.35, dark, 6), 0, H_ - 0.18, 0.2); parts.lamp = add(G, new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffe2a0 })), 0, H_ - 0.4, 0.2, false);
  // tu llave (se muestra delante del monitor)
  { const gm = lam({ color: "#e0b53c" }); const K_ = parts.keyProp; G.add(K_);
    add(K_, new THREE.Mesh(new THREE.TorusGeometry(0.034, 0.011, 8, 24), gm), 0, 0.058, 0); add(K_, box(0.018, 0.11, 0.014, gm), 0, -0.03, 0);
    add(K_, box(0.038, 0.014, 0.014, gm), 0.026, -0.044, 0); add(K_, box(0.038, 0.014, 0.014, gm), 0.026, -0.078, 0);
    add(K_, new THREE.Mesh(new THREE.SphereGeometry(0.022, 14, 10), lam({ color: "#23202a" })), -0.012, 0.0, -0.016); const ar = add(K_, cyl(0.009, 0.3, lam({ color: "#23202a" }), 8), -0.11, -0.105, -0.016); ar.rotation.z = -0.75; K_.visible = false; }
  for (let i = 0; i < 10; i++) { const d = add(G, plane(0.022, 0.022, new THREE.MeshBasicMaterial({ color: 0xcfc8bd, transparent: true, opacity: 0.8 })), 0, 0, 0, false); d.visible = false; parts.dust.push(d); }
}
// colchón (deformable) y barril que traba
const matGeo = new THREE.BoxGeometry(0.95, 1.9, 0.14, 8, 14, 1); const matP0 = (matGeo.attributes.position.array as Float32Array).slice();
const matTex = ctex("matt", 256, 256, (g, r) => { g.fillStyle = "#c9b98a"; g.fillRect(0, 0, 256, 256); g.strokeStyle = "rgba(90,70,40,0.5)"; g.lineWidth = 3;
  for (let x = 32; x < 256; x += 64) for (let y = 32; y < 256; y += 64) { g.beginPath(); g.arc(x, y, 4, 0, 7); g.stroke(); }
  g.strokeStyle = "#6a5a38"; g.lineWidth = 8; g.strokeRect(4, 4, 248, 248); for (let i = 0; i < 20; i++) { g.fillStyle = "rgba(110,80,40,0.12)"; g.beginPath(); g.ellipse(r() * 256, r() * 256, 10 + r() * 30, 6 + r() * 14, r() * 3, 0, 7); g.fill(); } });
const matt = add(BK, new THREE.Mesh(matGeo, lam({ map: repT(matTex, 2, 3) })), 2.15, 0.58, 0.9);
const bulge = (b: number, wob: number) => { const a = matGeo.attributes.position.array as Float32Array;
  for (let i = 0; i < a.length; i += 3) { const x = matP0[i], y = matP0[i + 1], z = matP0[i + 2]; const d = Math.exp(-((x * x) / 0.09 + ((y + 0.25) ** 2) / 0.12));
    a[i] = x; a[i + 1] = y; a[i + 2] = z + (z > 0 ? 1 : 0.6) * b * d * (1 + 0.15 * wob); }
  matGeo.attributes.position.needsUpdate = true; matGeo.computeVertexNormals(); };
const barrel2 = add(BK, cyl(0.28, 0.9, lam({ map: repT(barT, 1, 1) }), 16), 0.9, 0.45, -1.2);
// barra de hierro cruzada en el volante: dos tramos entre extremos fijos y un centro que cede
const barM = lam({ color: "#c4622c" });
const barSeg = [0, 1].map(() => add(BK, cyl(0.042, 1, barM, 10), 0, 0, 0));
const barKnee = add(BK, new THREE.Mesh(new THREE.SphereGeometry(0.047, 10, 8), barM), 0, 0, 0);
const barEnds: THREE.Mesh[] = [];
for (const x of [0.38, 2.02]) { barEnds.push(add(BK, box(0.07, 0.46, 0.07, lam({ color: "#3a3f46" })), x, 2.38, -2.14), add(BK, box(0.12, 0.12, 0.12, lam({ color: "#3a3f46" })), x, 2.17, -2.14)); }
const setBar = (on: boolean, bend: number, slide: number) => {
  const ox = -1.3 * (1 - slide), mid = V(1.2 + ox, 2.17 - 0.34 * bend, -2.14 + 0.24 * bend);
  const ends = [V(0.38 + ox, 2.17, -2.14), V(2.02 + ox, 2.17, -2.14)];
  barSeg.forEach((m, i) => { const d = mid.clone().sub(ends[i]); m.visible = on; m.scale.y = d.length(); m.position.copy(ends[i]).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); });
  barEnds.forEach((m) => (m.visible = on));
  barKnee.visible = on; barKnee.position.copy(mid);
};
// ---- Parte 7: agujero de la escotilla en el techo, tubo, cielo, haz de luz, ella asomada, garras, sombra de la criatura ----
const HX = 1.2, HZ = -2.3, HR = 0.52;
{
  const ceil = BK.children[1] as THREE.Mesh; const w = 5.5, d = 6;
  const sh = new THREE.Shape(); sh.moveTo(-w / 2, -d / 2); sh.lineTo(w / 2, -d / 2); sh.lineTo(w / 2, d / 2); sh.lineTo(-w / 2, d / 2); sh.lineTo(-w / 2, -d / 2);
  const ho = new THREE.Path(); ho.absarc(HX, HZ, HR, 0, Math.PI * 2, true); sh.holes.push(ho);
  const g = new THREE.ShapeGeometry(sh, 32); const pa = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < pa.count; i++) uv.setXY(i, (pa.getX(i) + w / 2) / w, (pa.getY(i) + d / 2) / d);
  ceil.geometry.dispose(); ceil.geometry = g;
}
const shaft = add(BK, new THREE.Mesh(new THREE.CylinderGeometry(HR, HR, 0.7, 28, 1, true), lam({ map: repT(concT, 2, 1), side: THREE.BackSide })), HX, 2.95, HZ, false);
const sky = add(BK, new THREE.Mesh(new THREE.CircleGeometry(HR, 28), new THREE.MeshBasicMaterial({ color: 0x8796a8 })), HX, 3.28, HZ, false); sky.rotation.x = Math.PI / 2; sky.layers.set(NOINK);
const beam = add(BK, new THREE.Mesh(new THREE.CylinderGeometry(HR * 0.95, 1.1, 2.55, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0xb8c8e0, transparent: true, opacity: 0.0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })), HX, 1.3, HZ, false);
beam.layers.set(NOINK); beam.castShadow = false;
// ella asomada: tarjeta acostada sobre el agujero, mirando hacia abajo
const peekCv = document.createElement("canvas"); peekCv.width = 900; peekCv.height = 1500; const peekTex = new THREE.CanvasTexture(peekCv); peekTex.colorSpace = THREE.SRGBColorSpace;
const peek = add(BK, plane(1.3, 2.16, new THREE.MeshBasicMaterial({ map: peekTex, alphaTest: 0.5, side: THREE.DoubleSide, color: 0xb9c3d4 })), HX, 2.9, HZ, false);
peek.layers.set(NOINK); let peekKey = "";
const drawPeek = (expr: string, arms?: string) => { const k = expr + (arms ?? ""); if (k === peekKey) return; peekKey = k; const w = peekCv.getContext("2d")!; w.setTransform(1, 0, 0, 1, 0, 0); w.clearRect(0, 0, 900, 1500); w.setTransform(1.5, 0, 0, 1.5, 0, 0);
  bodyFront(new Pen(w), ELLA, { mode: "stand", expr: expr as any, look: 0, seed: 11, arms: arms as any }); w.setTransform(1, 0, 0, 1, 0, 0); w.clearRect(0, 930, 900, 570); peekTex.needsUpdate = true; };
// garras que atraviesan el colchón
const claws = new THREE.Group(); BK.add(claws);
for (let i = 0; i < 3; i++) { const c = add(claws, new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.34, 8), lam({ color: "#e8e2cf" })), -0.09 + i * 0.09, -0.2 + Math.abs(i - 1) * 0.04, 0); c.rotation.x = Math.PI / 2 - 0.5; }
// sombra de la criatura (cuerpo oscuro detrás de los ojos)
const beast = add(BK, new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 12), new THREE.MeshBasicMaterial({ color: 0x050806 })), 0, 0, 0, false); beast.scale.set(1.2, 1, 0.8); beast.layers.set(NOINK);

const SU = 0.00216;
class Card {
  cv = document.createElement("canvas"); tex: THREE.CanvasTexture; mesh: THREE.Mesh; blob: THREE.Mesh; key = "";
  constructor() {
    this.cv.width = 900; this.cv.height = 1500; this.tex = new THREE.CanvasTexture(this.cv); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 8;
    const geo = new THREE.PlaneGeometry(600 * SU, 1000 * SU); geo.translate(0, 475 * SU, 0);
    this.mesh = new THREE.Mesh(geo, cardShade(new THREE.MeshLambertMaterial({ map: this.tex, alphaTest: 0.5, side: THREE.DoubleSide })));
    this.mesh.layers.set(NOINK); this.mesh.renderOrder = 2; this.mesh.onBeforeRender = () => { CARD_K.uPx.value = H / 1920; };
    this.blob = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.42), blobMaterial(blobT)); this.blob.rotation.x = -Math.PI / 2; this.blob.renderOrder = 1;
    scene.add(this.mesh, this.blob);
  }
  hide() { this.mesh.visible = this.blob.visible = false; }
  put(set: string, x: number, y: number, z: number, s = 1) {
    const o = SETS[set].position; this.mesh.visible = this.blob.visible = true;
    this.mesh.position.set(o.x + x, y, o.z + z); this.mesh.scale.setScalar(s);
    this.blob.position.set(o.x + x, 0.012 + y, o.z + z + 0.02); this.blob.scale.setScalar(s); this.blob.visible = y < 0.05;
    this.mesh.rotation.y = Math.atan2(cam.position.x - this.mesh.position.x, cam.position.z - this.mesh.position.z);
  }
  draw(key: string, fn: (p: Pen) => void, flip = false) {
    if (key === this.key) return; this.key = key;
    const g = this.cv.getContext("2d")!; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 900, 1500);
    g.setTransform(flip ? -1.5 : 1.5, 0, 0, 1.5, flip ? 900 : 0, 0); fn(new Pen(g)); this.tex.needsUpdate = true;
  }
}
const q = (x: number, k = 40) => Math.round(x * k) / k;
const front = (c: Card, o: Outfit, op: FrontOpts, tag: string) => c.draw(tag + JSON.stringify(op, (_k, v) => typeof v === "number" ? q(v) : v), (p) => bodyFront(p, o, op));
const cards = Array.from({ length: 4 }, () => new Card());

// ---------- light presets ----------
type Lt = { lit: number[]; shade: number[]; lift: number[]; tint: number[]; bg: string; fog: string; near: number; far: number; sun: number[] };
const LT: Record<string, Lt> = {
  bunk: { lit: [1.4, 1.25, 1.0], shade: [0.34, 0.33, 0.42], lift: [0.05, 0.05, 0.08], tint: [1, 0.95, 0.9], bg: "#0a0b0e", fog: "#0f1115", near: 8, far: 40, sun: [1.5, 8, 3] },
  red: { lit: [1.45, 0.72, 0.62], shade: [0.34, 0.12, 0.18], lift: [0.08, 0.01, 0.03], tint: [1.05, 0.72, 0.7], bg: "#12060a", fog: "#16080c", near: 8, far: 40, sun: [1.5, 8, 3] },
  cold: { lit: [1.2, 1.3, 1.5], shade: [0.26, 0.3, 0.42], lift: [0.05, 0.06, 0.1], tint: [0.92, 0.97, 1.08], bg: "#0a0d12", fog: "#0e1218", near: 8, far: 40, sun: [1.2, 9, -2] },
  low: { lit: [1.1, 0.95, 0.85], shade: [0.26, 0.25, 0.34], lift: [0.04, 0.04, 0.07], tint: [0.95, 0.9, 0.9], bg: "#08090c", fog: "#0c0d11", near: 8, far: 40, sun: [1.5, 8, 3] },
};
const sun = new THREE.DirectionalLight(0xffffff, 2.6); sun.castShadow = true; sun.shadow.mapSize.set(+(Q.get("sm") || 2048), +(Q.get("sm") || 2048));
Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 0.5, far: 60 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
scene.add(sun, sun.target, new THREE.HemisphereLight(0xdcecff, 0x9a8a78, 0.45));
scene.fog = new THREE.Fog(0xffffff, 10, 100);
const mixA = (a: number[], b: number[], t: number) => a.map((v, i) => lerp(v, b[i], t));
const applyLight = (set: string, a: Lt, b: Lt | null, t: number, dim = 1) => {
  const L = (k: keyof Lt) => (b ? mixA(a[k] as number[], b[k] as number[], t) : (a[k] as number[]));
  const lit = L("lit").map((v) => v * dim);
  TONE.uLitCol.value.set(lit[0], lit[1], lit[2]); TONE.uShadeCol.value.set(...(L("shade") as [number, number, number]).map((v) => v * (0.6 + 0.4 * dim)) as [number, number, number]);
  TONE.uShadeLift.value.set(...(L("lift") as [number, number, number])); TONE.uLambert.value = 0.35; TONE.uSideK.value = 0.84; TONE.uTerm.value = 0.2;
  const tn = L("tint"); CHAR.uCharTint.value.set(tn[0] * (0.55 + 0.45 * dim), tn[1] * (0.55 + 0.45 * dim), tn[2] * (0.55 + 0.45 * dim));
  const bg = new THREE.Color(a.bg); if (b) bg.lerp(new THREE.Color(b.bg), t);
  scene.background = untone(bg); (scene.fog as THREE.Fog).color.copy(untone(b ? new THREE.Color(a.fog).lerp(new THREE.Color(b.fog), t) : new THREE.Color(a.fog)));
  (scene.fog as THREE.Fog).near = a.near; (scene.fog as THREE.Fog).far = a.far;
  const o = SETS[set].position, s = a.sun; sun.position.set(o.x + s[0], s[1], o.z + s[2]); sun.target.position.set(o.x, 0, o.z - 1);
};

// ---------- post ----------
const composer = new EffectComposer(renderer, { frameBufferType: THREE.HalfFloatType, multisampling: +(Q.get("ms") ?? 4) });
composer.addPass(new RenderPass(scene, cam));
composer.addPass(new InkPass(scene, cam, { widthNear: 4.2, widthFar: 3.0, distNear: 3, distFar: 60 }));
const lens = new LensBlur({ maxCoC: 24, nearScale: 1.2 });
const lp1 = new EffectPass(cam, lens.pre), lp2 = new EffectPass(cam, lens.main); composer.addPass(lp1); composer.addPass(lp2);
const grade = new GradeEffect(GRADES.day, 1);
composer.addPass(new EffectPass(cam, new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }), grade));
if (Q.get("aa") === "smaa") composer.addPass(new EffectPass(cam, new SMAAEffect({ preset: SMAAPreset.ULTRA })));

// ---------- story ----------
const HEAD_Y = 430, HOOK_Y = 0.06, HOOK_S = 0.61;
const TIM = (window as any).TIM; const S: number[] = TIM.S;
const shotAt = (t: number) => { let i = 0; while (t >= S[i + 1]) i++; return i; };
type CamK = { p0: number[]; p1: number[]; l0: number[]; l1: number[]; fov?: number; e?: (x: number) => number; dof?: number };
const idle = (t: number, seed: number) => ({ tilt: 1.6 * nz(t * 1.3, seed), headTilt: 2.5 * nz(t * 0.9, seed + 3) });
const blinkAt = (t: number, seed: number) => { const p = (t + hash(seed) * 3) % 3.1; return p < 0.12 ? 1 : 0; };
const KN = [TIM.rasga, TIM.arranca, TIM.cede, TIM.cara, TIM.cae];
const MAT_ON = V(2.2, 1.05, -2.3);
const LAD = (y: number, x = HX): [number, number, number] => [x, y, -2.62];

(window as any).renderFrame = (f: number) => {
  const tr = f / FPS, hook = TIM.hookSrc != null && tr < S[1];
  const t = hook ? TIM.hookSrc + tr * (TIM.hookRate ?? 0.8) : tr, sh0 = shotAt(t), st = t - S[sh0], sl = S[sh0 + 1] - S[sh0], u = st / sl;
  const sh = sh0 === 0 ? 1 : sh0;
  for (const k in SETS) SETS[k].visible = false; cards.forEach((c) => c.hide());
  let K: CamK = { p0: [0, 1.6, 2.5], p1: [0, 1.6, 2.5], l0: [0, 1.4, 0], l1: [0, 1.4, 0] };
  const [cTU] = cards;
  const tuO = (o: FrontOpts = {}): FrontOpts => ({ mode: "stand", expr: "nervous", blink: blinkAt(t, 3), ...idle(t, 3), seed: 3, ...o });
  const tu = (x: number, z: number, o: FrontOpts = {}, y = 0, sc = 1) => { front(cTU, BU, tuO(o), "bu"); cTU.put("bunk", x, y, z, sc); };
  let kn = 0; for (const k of KN) if (t > k) kn += Math.exp(-(t - k) * 11) * (1 - Math.exp(-(t - k) * 120));
  const shake = Math.min(1, kn);
  // barra: se arranca; volante: gira; escotilla: sube y desaparece por el tubo
  const barOut = sst((t - TIM.arranca) / 0.6);
  setBar(barOut < 0.99, 0.95, 1 - barOut);
  const spin = sst((t - TIM.giras) / Math.max(0.8, TIM.cede - TIM.giras));
  parts.wheel.rotation.y = 0.65 + 0.75 * 0.95 + spin * 5.5;
  const open = sst((t - TIM.cede) / 0.7);
  parts.hatch.position.y = 2.58 + open * 0.9; parts.hatch.rotation.z = open * 0.25; parts.hatch.visible = open < 0.95;
  (beam.material as THREE.MeshBasicMaterial).opacity = 0.13 * open;
  parts.lamp!.position.x = 0.04 * Math.sin(t * 2.2); parts.fan.rotation.z = 0; parts.fan.position.x = 2.2;
  // colchón contra el filtro: se infla y se rasga; luego cae con el barril
  const fall = sst((t - TIM.cae) / 0.5);
  const tear = t > TIM.rasga ? 0.22 * sst((t - TIM.rasga) / 0.4) * (0.85 + 0.15 * Math.sin(t * 13)) : 0.08 * (0.6 + 0.4 * Math.sin(t * 5));
  bulge(tear * (1 - fall), Math.sin(t * 17));
  matt.position.set(MAT_ON.x, MAT_ON.y - 0.5 * fall, MAT_ON.z + 0.55 * fall); matt.rotation.set(-1.35 * fall, 0, 0);
  barrel2.position.set(2.2 - 0.25 * fall, 0.45 - 0.17 * fall, -1.93 + 0.7 * fall); barrel2.rotation.set(fall * Math.PI / 2, 2, fall * 0.4);
  const cl = sst((t - TIM.rasga - 0.3) / 0.35) * (1 - fall);
  claws.visible = cl > 0.01; claws.position.set(MAT_ON.x, MAT_ON.y + 0.4, MAT_ON.z + 0.02 + 0.13 * cl + 0.015 * Math.sin(t * 9));
  // ojos: escondidos detrás del colchón; salen del ducto y luego suben por la escalera
  let eyeOn = 0; beast.visible = false;
  if (t > TIM.sale - 0.2 && sh < 11) { eyeOn = 1; parts.eyes.position.set(2.2, 0.85 - 0.25 * sst((t - TIM.sale) / 0.8), -2.39 + 0.35 * sst((t - TIM.sale) / 0.8)); }
  if (sh >= 11) { eyeOn = 1; const c = sst((t - TIM.suben) / 2.2); parts.eyes.position.set(HX, lerp(0.7, 1.25, c), -2.5);
    beast.visible = true; beast.position.set(HX, lerp(0.7, 1.25, c) - 0.05, -2.75); }
  if (sh === 10 && eyeOn) { beast.visible = true; beast.position.copy(parts.eyes.position).add(V(0, -0.05, -0.3)); }
  parts.eyes.visible = eyeOn > 0; parts.eyes.children.forEach((c, i) => { const m = (c as THREE.Mesh).material as THREE.MeshBasicMaterial; m.opacity = (i % 3 === 1 ? 0.3 : 1) * eyeOn * (0.85 + 0.15 * Math.sin(t * 9)); });
  parts.dust.forEach((d, i) => { d.visible = open > 0.3 && sh >= 6 && sh <= 9; const ph = (t * 0.35 + hash(i)) % 1; d.position.set(HX + (hash(i + 3) - 0.5) * 0.8, 2.6 - ph * 2.2, HZ + (hash(i + 7) - 0.5) * 0.8); });
  parts.keyProp.visible = false;
  // ella asomada
  const seen = t > TIM.cara - 0.15 ? sst((t - (TIM.cara - 0.15)) / 0.35) : 0;
  peek.visible = seen > 0;
  drawPeek(t > TIM.sonrie ? "smile" : "stern", t > TIM.mano ? "reach" : undefined);
  peek.position.set(HX, 2.86 + 0.03 * Math.sin(t * 0.8), HZ - 0.48 - 0.6 * (1 - seen)); peek.rotation.set(Math.PI / 2 - 0.5, 0, 0); peek.scale.set(1, 1, 1);
  const mon: Mon = { creep: 1, zoom: 0.2, expr: "stern", empty: true };
  const flick = 1;
  if (sh === 1) { // contexto: el colchón contra el filtro, tú respirando con dificultad
    K = { p0: [0.2, 1.5, 2.6], p1: [0.4, 1.45, 2.0], l0: [1.4, 1.2, -1.5], l1: [1.5, 1.2, -1.7], e: sst, dof: 4 };
    tu(0.9, -0.6, { expr: "pained", look: 1, headTilt: 5 });
  } else if (sh === 2) { // votos: la escotilla con la barra doblada
    K = { p0: [-0.2, 1.3, 1.4], p1: [0.0, 1.3, 1.0], l0: [1.1, 2.1, -2.2], l1: [1.2, 2.2, -2.3], e: sst, dof: 3 };
    tu(0.55, -1.3, { expr: "worried", look: 1, headTilt: -6 });
  } else if (sh === 3) { // el colchón se rasga; garras
    K = { p0: [1.2, 1.5, -0.9], p1: [1.45, 1.45, -1.35], l0: [2.2, 1.3, -2.25], l1: [2.2, 1.25, -2.25], e: sst, dof: 2, fov: 42 };
  } else if (sh === 4) { // corres a la escalera y arrancas la barra
    K = { p0: [-0.4, 1.5, 1.2], p1: [-0.1, 1.6, 0.6], l0: [0.9, 1.7, -2.0], l1: [1.1, 2.0, -2.3], e: sst, dof: 3 };
    const c = sst((t - TIM.corres) / 0.9);
    tu(lerp(0.3, HX - 0.05, c), lerp(-0.6, -2.6, c), { back: true, arms: t > TIM.arranca - 0.3 ? "up" : undefined, mode: c < 0.95 && c > 0.05 ? "march" : "stand", phase: t * 6 }, lerp(0, 0.55, sst((t - TIM.corres - 0.6) / 0.5)));
  } else if (sh === 5) { // giras el volante
    K = { p0: [0.1, 1.55, -0.5], p1: [0.25, 1.5, -0.8], l0: [1.2, 2.25, -2.3], l1: [1.2, 2.3, -2.3], e: sst, dof: 2, fov: 46 };
    tu(HX + 0.3, -2.62, { back: true, arms: "up", tilt: 4 * Math.sin(t * 9) }, 0.35);
  } else if (sh === 6) { // la escotilla cede; aire frío; respiras
    K = { p0: [0.2, 1.3, 0.2], p1: [0.35, 1.25, -0.2], l0: [1.15, 2.2, -2.3], l1: [1.2, 2.35, -2.3], e: sst, dof: 2, fov: 46 };
    tu(HX - 0.05, -2.62, { expr: t > TIM.frio ? "relief" : "shock", arms: t > TIM.cede + 0.4 ? undefined : "up", headTilt: -6 }, 0.55);
  } else if (sh === 7) { // GANCHO: una cara te mira desde el borde
    K = { p0: [0.35, 1.35, -0.55], p1: [0.45, 1.4, -0.85], l0: [1.1, 2.3, -2.4], l1: [1.15, 2.4, -2.4], e: sst, dof: 2, fov: 46 };
    tu(HX - 0.25, -2.55, { expr: "shock", look: 1, headTilt: -8 }, 0.55);
  } else if (sh === 8) { // sonríe y te tiende la mano
    K = { p0: [0.6, 1.5, -1.0], p1: [0.7, 1.55, -1.25], l0: [1.2, 2.7, -2.4], l1: [1.2, 2.75, -2.4], e: sst, dof: 2, fov: 42 };
    tu(HX - 0.25, -2.55, { expr: "worried", look: 1, headTilt: -8 }, 0.55);
  } else if (sh === 9) { // "Tu hermano te espera. Sube conmigo."
    K = { p0: [0.85, 1.75, -1.4], p1: [0.9, 1.8, -1.55], l0: [1.2, 2.85, -2.35], l1: [1.2, 2.85, -2.35], e: sst, dof: 2, fov: 40 };
  } else if (sh === 10) { // abajo, el barril cae; algo sale del ducto
    K = { p0: [0.2, 1.7, -0.1], p1: [0.35, 1.65, -0.4], l0: [2.0, 0.8, -2.0], l1: [2.05, 0.7, -2.0], e: sst, dof: 2, fov: 44 };
  } else if (sh === 11) { // los ojos suben por la escalera detrás de ti
    K = { p0: [-0.1, 1.6, -0.2], p1: [0.05, 1.55, -0.5], l0: [1.15, 1.45, -2.5], l1: [1.15, 1.6, -2.5], e: sst, dof: 2, fov: 46 };
    tu(HX - 0.25, -2.55, { expr: "shock", look: 1 }, 0.75);
  } else { // pregunta: la mano arriba, los ojos abajo
    K = { p0: [0.0, 1.45, 0.4], p1: [0.15, 1.5, 0.0], l0: [1.1, 1.8, -2.4], l1: [1.1, 1.9, -2.4], e: sst, dof: 3, fov: 44 };
    tu(HX - 0.25, -2.55, { expr: "shock", look: Math.sin(t * 2) > 0 ? 1 : -1 }, 0.75);
  }
  drawMon(mon, t);
  const set = "bunk"; SETS[set].visible = true;
  if (sh === 3 || sh >= 10) applyLight(set, LT.red, null, 0, 1 - 0.1 * shake);
  else if (sh >= 6) applyLight(set, LT.cold, null, 0, 1 - 0.1 * shake);
  else applyLight(set, LT.low, null, 0, 1 - 0.15 * shake);
  (parts.lamp!.material as THREE.MeshBasicMaterial).color.setScalar(flick).multiply(new THREE.Color(0xffe2a0));
  const e = K.e ?? sst, k = e(u), o = SETS[set].position;
  const P = V(lerp(K.p0[0], K.p1[0], k), lerp(K.p0[1], K.p1[1], k), lerp(K.p0[2], K.p1[2], k));
  const L = V(lerp(K.l0[0], K.l1[0], k), lerp(K.l0[1], K.l1[1], k), lerp(K.l0[2], K.l1[2], k));
  P.x += 0.02 * nz(t * 0.8, 1); P.y += 0.015 * nz(t * 0.7, 2);
  P.x += 0.05 * shake * Math.sin(t * 83); P.y += 0.04 * shake * Math.cos(t * 71);
  cam.position.set(o.x + P.x, P.y, o.z + P.z); cam.up.set(0, 1, 0); cam.lookAt(o.x + L.x, L.y, o.z + L.z);
  cam.fov = K.fov ?? 40; if (hook) cam.fov *= 0.94 - 0.08 * sst(tr / S[1]); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  cards.forEach((c) => { if (c.mesh.visible) c.mesh.rotation.y = Math.atan2(cam.position.x - c.mesh.position.x, cam.position.z - c.mesh.position.z); });
  lens.focus = cam.position.distanceTo(V(o.x + L.x, L.y, o.z + L.z)); lens.cInf = (K.dof ?? 0) * (H / 1920); lp1.enabled = lp2.enabled = !!K.dof;
  composer.render();
  return true;
};
(async () => {
  try { const ff = new FontFace("Patrick", "url(Patrick.ttf)"); await ff.load(); (document as any).fonts.add(ff); } catch (e) { console.log("font fail " + e); }
  await (document as any).fonts.ready;
  (window as any).ready = true;
})();
void bodySide; void INK; void rng; void eOut; void jit; void FONT; void lights;
