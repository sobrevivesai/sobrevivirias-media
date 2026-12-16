// LA ISLA · Parte 3 "EL POZO" — playa, selva y mar en 3D + tarjetas 2D; cada cuadro es función pura del número de cuadro.
import * as THREE from "three";
import { EffectComposer, RenderPass, EffectPass, ToneMappingEffect, ToneMappingMode, SMAAEffect, SMAAPreset } from "postprocessing";
import { InkPass, NOINK } from "../kit/ink";
import { LensBlur } from "../kit/lensblur";
import { GradeEffect, GRADES } from "../kit/grade";
import { TONE, CHAR, twoTone, untone } from "../kit/shade";
import { cardShade, CARD_K, blobMaterial } from "../kit/cardshade";
import { ctex, rng } from "../kit/paint";
import { Pen, bodyFront, FrontOpts, Outfit } from "../toon33";
import { NAUF, NADIA, CAPITAN } from "../castdefs";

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
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const nz = (t: number, s: number) => Math.sin(t * 1.7 + s) * 0.6 + Math.sin(t * 0.63 + s * 2.1) * 0.4;
const hash = (n: number) => { const x = Math.sin(n * 91.345) * 47453.5453; return x - Math.floor(x); };
const lam = (o: THREE.MeshLambertMaterialParameters) => twoTone(new THREE.MeshLambertMaterial(o));
const bas = (color: THREE.ColorRepresentation, o: THREE.MeshBasicMaterialParameters = {}) => new THREE.MeshBasicMaterial({ color, ...o });
const add = (g: THREE.Object3D, m: THREE.Mesh, x: number, y: number, z: number, cast = true) => { m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true; g.add(m); return m; };
const box = (w: number, h: number, d: number, mat: THREE.Material) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
const cyl = (r: number, h: number, mat: THREE.Material, n = 12, r2 = r) => new THREE.Mesh(new THREE.CylinderGeometry(r2, r, h, n), mat);
const plane = (w: number, h: number, mat: THREE.Material) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
const ball = (r: number, mat: THREE.Material, d = 1) => new THREE.Mesh(new THREE.IcosahedronGeometry(r, d), mat);
const repT = (t: THREE.Texture, x: number, y: number) => { const c = t.clone(); c.repeat.set(x, y); c.wrapS = c.wrapT = THREE.RepeatWrapping; c.needsUpdate = true; return c; };

// ---------- texturas ----------
const sandT = ctex("sand", 512, 512, (g, r) => {
  g.fillStyle = "#e6c98c"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 110; i++) { g.fillStyle = r() < 0.5 ? "rgba(150,110,60,0.10)" : "rgba(255,240,200,0.18)"; g.beginPath(); g.ellipse(r() * 512, r() * 512, 10 + r() * 46, 4 + r() * 16, r() * 0.5, 0, 7); g.fill(); }
  for (let i = 0; i < 500; i++) { g.fillStyle = "rgba(120,85,45,0.35)"; g.fillRect(r() * 512, r() * 512, 2 + r() * 3, 2); }
});
const seaT = ctex("sea", 512, 512, (g, r) => {
  g.fillStyle = "#2b93bd"; g.fillRect(0, 0, 512, 512); g.lineCap = "round";
  for (let i = 0; i < 110; i++) { const x = r() * 512, y = r() * 512, l = 25 + r() * 70; g.strokeStyle = r() < 0.6 ? "rgba(150,220,240,0.6)" : "rgba(235,250,255,0.7)"; g.lineWidth = 3 + r() * 3; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y - 7, x + l, y); g.stroke(); }
});
const blobT = ctex("blobi", 128, 128, (g) => { const gr = g.createRadialGradient(64, 64, 4, 64, 64, 62); gr.addColorStop(0, "#8a7458"); gr.addColorStop(0.6, "#c9bca8"); gr.addColorStop(1, "#ffffff"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); });

// ---------- escenario ----------
const SETS: Record<string, THREE.Group> = {};
const G = new THREE.Group(); scene.add(G); SETS.beach = G;
const SHORE = 7;
const sand = add(G, plane(120, 60, lam({ map: repT(sandT, 30, 15) })), 0, 0, SHORE - 30, false); sand.rotation.x = -Math.PI / 2;
const seaM = repT(seaT, 40, 40);
const sea = add(G, plane(240, 160, lam({ map: seaM })), 0, 0.004, SHORE + 80, false); sea.rotation.x = -Math.PI / 2;
const foam: THREE.Mesh[] = [];
for (let i = 0; i < 3; i++) { const f = add(G, plane(60, 0.16 - i * 0.03, bas(0xf4fbff, { transparent: true, opacity: 0.85 })), 0, 0.012 + i * 0.002, SHORE + i * 0.9, false); f.rotation.x = -Math.PI / 2; f.layers.set(NOINK); foam.push(f); }
// hojas de palmera: forma recortada (sin plano rectangular)
const leafShape = new THREE.Shape();
{ leafShape.moveTo(0, 0); const n = 9; for (let i = 1; i <= n; i++) { const x = (i / n) * 1.7, w = 0.3 * Math.sin(Math.PI * i / (n + 0.6)); leafShape.lineTo(x - 0.09, w); leafShape.lineTo(x, w * 0.45); } leafShape.lineTo(1.85, 0);
  for (let i = n; i >= 1; i--) { const x = (i / n) * 1.7, w = 0.3 * Math.sin(Math.PI * i / (n + 0.6)); leafShape.lineTo(x, -w * 0.45); leafShape.lineTo(x - 0.09, -w); } leafShape.lineTo(0, 0); }
const leafG = new THREE.ShapeGeometry(leafShape);
{ const p = leafG.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setXYZ(i, x, -0.22 * x * x, y); } leafG.computeVertexNormals(); }
const leafM = [lam({ color: "#3f9a4a", side: THREE.DoubleSide }), lam({ color: "#2f7d42", side: THREE.DoubleSide }), lam({ color: "#57ab45", side: THREE.DoubleSide })];
const trunkM = lam({ color: "#9a6f45" }), trunkD = lam({ color: "#7d5836" }), cocoM = lam({ color: "#6b4a2b" }), cocoG = lam({ color: "#8fa83c" });
const crowns: THREE.Group[] = [];
const palm = (x: number, z: number, h: number, lean: number, seed: number) => {
  const n = 9; let px = x;
  for (let i = 0; i < n; i++) { const k = i / n, nx = x + lean * ((i + 1) / n) ** 2; const s = add(G, cyl(0.13 - 0.05 * k, h / n + 0.04, i % 2 ? trunkM : trunkD, 10, 0.12 - 0.05 * k), (px + nx) / 2, (i + 0.5) * h / n, z); s.rotation.z = -Math.atan2(nx - px, h / n); px = nx; }
  const c = new THREE.Group(); c.position.set(px, h, z); G.add(c); crowns.push(c); c.userData.seed = seed;
  const r = rng(seed);
  for (let i = 0; i < 9; i++) { const l = add(c, new THREE.Mesh(leafG, leafM[i % 3]), 0, 0, 0); l.rotation.order = "YZX"; l.rotation.y = i * 0.7 + r() * 0.3; l.rotation.z = 0.25 + r() * 0.35; l.scale.setScalar(0.85 + r() * 0.35); }
  for (let i = 0; i < 3; i++) add(c, ball(0.14, cocoG, 2), Math.cos(i * 2.1) * 0.17, -0.14, Math.sin(i * 2.1) * 0.17);
};
// palmeras cercanas y selva al fondo (z < -5.6)
palm(2.45, -2.7, 3.3, -0.5, 11); palm(-3.3, -3.2, 3.8, 0.5, 12); palm(3.4, 1.2, 4.2, -0.4, 13); palm(-4.4, 3.5, 3.6, 0.6, 14);
const bushM = [lam({ color: "#2f7a3c" }), lam({ color: "#23622f" }), lam({ color: "#3f8f3f" }), lam({ color: "#1b4a28" })];
{ const r = rng(404);
  for (let i = 0; i < 170; i++) { const x = (r() - 0.5) * 26, z = -6.3 - r() * 9; const R = 0.45 + r() * 0.7; if (Math.abs(x + 0.6) < 1.0 && z > -8) continue; if (Math.hypot((x + 0.4) / 4.6, (z + 10.2) / 3.6) < 1) continue; const m = add(G, ball(R, bushM[i % 4]), x, R * 0.55 + Math.max(0, -z - 8) * 0.25, z); m.scale.y = 0.85; m.rotation.set(r() * 3, r() * 3, 0); }
  for (let i = 0; i < 16; i++) { const x = -12 + i * 1.6 + r() * 0.8; if (Math.abs(x + 0.6) < 1.4 || Math.hypot(x + 0.9, -9.4 - (-7.2)) < 0) continue; { const pz = -7.2 - r() * 4, ph = 3 + r() * 2, pl = (r() - 0.5) * 1.2; if (Math.hypot((x + 0.4) / 4.8, (pz + 10.2) / 3.8) < 1) continue; palm(x, pz, ph, pl, 100 + i); } }
  for (const x of [-1.9, 0.9]) add(G, ball(0.55, bushM[0]), x, 0.3, -5.9);
  add(G, plane(60, 9, lam({ color: "#14361f" })), 0, 4.5, -16, false);
}
// rocas
const rockM = lam({ color: "#8c8a86" }), rockD = lam({ color: "#6f6d6c" });
for (const [x, y, z, r, m] of [[-2.9, 0.3, -2.0, 0.55, 0], [-3.5, 0.2, -1.2, 0.4, 1], [-2.7, 0.15, -3.0, 0.35, 1], [3.8, 0.35, 5.6, 0.7, 0], [3.0, 0.15, 6.3, 0.35, 1], [-5.5, 0.4, 7.4, 0.9, 1]] as number[][]) { const k = add(G, ball(r, m ? rockD : rockM, 0), x, y, z); k.scale.y = 0.75; k.rotation.set(x, z, y); }
// restos de la fogata
const FX = -1.75, FZ = -1.25;
{ const ash = add(G, new THREE.Mesh(new THREE.CircleGeometry(0.34, 24), lam({ color: "#8b8580" })), FX, 0.012, FZ, false); ash.rotation.x = -Math.PI / 2;
  for (let i = 0; i < 11; i++) { const a = i * Math.PI * 2 / 11; add(G, ball(0.085, i % 2 ? rockM : rockD, 0), FX + Math.cos(a) * 0.38, 0.05, FZ + Math.sin(a) * 0.38); }
  for (let i = 0; i < 4; i++) { const l = add(G, cyl(0.04, 0.42, lam({ color: "#2a211d" }), 8), FX, 0.06 + i * 0.008, FZ); l.rotation.set(Math.PI / 2, 0, i * 0.8 + 0.2); } }
const embers: THREE.Mesh[] = [];
for (let i = 0; i < 7; i++) { const e = add(G, ball(0.022, bas(0xff7a2a), 0), FX + (hash(i) - 0.5) * 0.35, 0.09, FZ + (hash(i + 9) - 0.5) * 0.35, false); e.layers.set(NOINK); embers.push(e); }
const smoke: THREE.Mesh[] = [];
for (let i = 0; i < 6; i++) { const s = add(G, ball(0.07, bas(0xf2f0ec, { transparent: true, opacity: 0.3, depthWrite: false }), 2), FX, 0.2, FZ, false); s.layers.set(NOINK); smoke.push(s); }
// cocos en el suelo
for (const [x, z, m] of [[1.95, -1.15, 0], [2.2, -1.45, 1], [1.8, -1.6, 0], [2.3, -0.9, 0]] as number[][]) add(G, ball(0.13, m ? cocoG : cocoM, 2), x, 0.12, z);
// huellas descalzas hacia la selva
const printM = bas("#a57c47");
for (let i = 0; i < 17; i++) { const z = 0.9 - i * 0.38, x = -0.14 - 0.45 * sst(i / 16) + (i % 2 ? 0.11 : -0.11);
  const g = new THREE.Group(); g.position.set(x, 0.008, z); g.rotation.y = 0.08 + (i % 2 ? -0.08 : 0.08); G.add(g);
  const sole = add(g, new THREE.Mesh(new THREE.CircleGeometry(0.07, 20), printM), 0, 0, 0.02, false); sole.rotation.x = -Math.PI / 2; sole.scale.set(0.9, 1.6, 1); sole.layers.set(NOINK);
  for (let k = 0; k < 4; k++) { const t = add(g, new THREE.Mesh(new THREE.CircleGeometry(k === (i % 2 ? 0 : 3) ? 0.028 : 0.019, 12), printM), -0.055 + k * 0.037, 0, -0.13 - (k === 1 || k === 2 ? 0.012 : 0), false); t.rotation.x = -Math.PI / 2; t.layers.set(NOINK); } }
// restos del naufragio
const wood = lam({ color: "#8a5f3a" }), woodD = lam({ color: "#6b4a2e" });
for (const [x, z, a] of [[-1.3, 4.4, 0.5], [1.6, 5.2, -0.8], [-2.3, 5.9, 1.4], [2.4, 3.6, 0.2]] as number[][]) { const p = add(G, box(0.9, 0.07, 0.17, wood), x, 0.05, z); p.rotation.y = a; }
add(G, cyl(0.26, 0.6, woodD, 14), -2.0, 0.24, 3.6).rotation.set(Math.PI / 2, 0, 0.7);
const wreck = new THREE.Group(); wreck.position.set(-1.9, 0.1, 13); wreck.rotation.set(0.12, 0.5, 0.38); G.add(wreck);
add(wreck, box(1.5, 1.0, 4.2, woodD), 0, 0.3, 0); add(wreck, box(1.65, 0.14, 4.35, wood), 0, 0.85, 0); add(wreck, cyl(0.09, 3.6, wood, 10), 0, 2.4, 0.3);
add(wreck, box(1.6, 0.08, 0.08, wood), 0, 3.4, 0.3);
{ const sh = new THREE.Shape(); sh.moveTo(-0.75, 0); sh.lineTo(0.75, 0); sh.lineTo(0.55, -1.0); sh.lineTo(0.2, -0.75); sh.lineTo(0.05, -1.45); sh.lineTo(-0.35, -0.9); sh.lineTo(-0.7, -1.2); sh.lineTo(-0.75, 0);
  add(wreck, new THREE.Mesh(new THREE.ShapeGeometry(sh), lam({ color: "#e9e2cf", side: THREE.DoubleSide })), 0, 3.36, 0.34); }
// barco lejano
const ship = new THREE.Group(); G.add(ship);
add(ship, box(9, 1.6, 2.4, lam({ color: "#3a4256" })), 0, 0.8, 0); add(ship, box(9.05, 0.4, 2.45, lam({ color: "#c0392b" })), 0, 0.25, 0);
add(ship, box(3.6, 1.3, 2.0, lam({ color: "#eef0f2" })), 1.6, 2.25, 0); add(ship, cyl(0.45, 1.5, lam({ color: "#c0392b" }), 14), 2.2, 3.6, 0);
for (let i = 0; i < 4; i++) { const s = add(ship, ball(0.45 + i * 0.22, bas(0xdfe3e8, { transparent: true, opacity: 0.7 }), 2), 2.2 + i * 0.9, 4.7 + i * 0.35, 0, false); s.layers.set(NOINK); }
// nubes y sol
for (const [x, y, z, s] of [[-18, 14, 60, 3], [12, 18, 70, 4], [30, 12, 55, 2.5], [-6, 22, 80, 3.5]] as number[][]) { for (let i = 0; i < 4; i++) { const c = add(G, ball(s * (1 - i * 0.14), bas(0xffffff, { fog: false }), 2), x + (i - 1.5) * s * 1.1, y + (i % 2) * s * 0.35, z, false); c.scale.y = 0.55; c.layers.set(NOINK); } }


// ---------- claro de la selva (Parte 2) ----------
const CLX = -0.9, CLZ = -10.2;
{ const g = add(G, plane(9, 9, lam({ color: "#5d6b3a" })), CLX, 0.006, CLZ, false); g.rotation.x = -Math.PI / 2; }
// árbol con marcas (tajos contados)
const TRX = 0.15, TRZ = -7.75; const trN0 = G.children.length;
add(G, cyl(0.17, 3.4, trunkM, 10, 0.14), TRX, 1.7, TRZ);
for (let i = 0; i < 9; i++) { const m = add(G, box(0.2, 0.025, 0.02, bas("#f1e6c8")), TRX - 0.02 + (i % 3) * 0.015, 1.05 + i * 0.1, TRZ + 0.155, false); m.rotation.z = (i % 2 ? 0.5 : -0.4) + hash(i) * 0.2; m.layers.set(NOINK); }
const treeObjs = G.children.slice(trN0);
// refugio de ramas y hojas
const LTX = -2.7, LTZ = -11.3;
{ const g = new THREE.Group(); g.position.set(LTX, 0, LTZ); g.rotation.y = 0.5; G.add(g);
  for (const sx of [-1.1, 1.1]) add(g, cyl(0.06, 1.9, woodD, 8), sx, 0.95, 0.6);
  add(g, cyl(0.05, 2.4, woodD, 8), 0, 1.85, 0.6).rotation.z = Math.PI / 2;
  const roof = add(g, box(2.6, 0.08, 1.9, lam({ color: "#4a8a3c" })), 0, 1.35, -0.2); roof.rotation.x = 0.55;
  for (let i = 0; i < 5; i++) { const l = add(g, new THREE.Mesh(leafG, leafM[i % 3]), -1.1 + i * 0.55, 1.5, -0.45); l.rotation.set(0.1, Math.PI * 0.5, 0.3); l.scale.setScalar(0.9); }
  add(g, box(0.7, 0.04, 1.1, lam({ color: "#9a8a5a" })), 0, 0.04, -0.2, false);
  const crate = add(g, box(0.6, 0.38, 0.5, wood), 0.2, 0.19, -0.5);
  const nbT = ctex("nb", 256, 256, (c) => { c.fillStyle = "#efe6cc"; c.fillRect(0, 0, 256, 256); c.strokeStyle = "#3a3330"; c.lineWidth = 5; c.lineCap = "round";
    for (let r = 0; r < 5; r++) for (let k = 0; k < 8; k++) { const x = 20 + k * 28, y = 28 + r * 44; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 2, y + 32); c.stroke(); if (k % 5 === 4) { c.beginPath(); c.moveTo(x - 118, y + 18); c.lineTo(x + 10, y + 12); c.stroke(); } } });
  const nb = add(g, plane(0.42, 0.56, lam({ map: nbT, side: THREE.DoubleSide })), 0.2, 0.4, -0.5); nb.rotation.x = -Math.PI / 2 + 0.25; nb.layers.set(NOINK); nb.userData.qaIgnore = true; }
const hut = G.children[G.children.length - 1];
// pozo de piedra, balde y fogata del Capitán
const WX = -0.55, WZ = -11.0, KX = 0.95, KZ = -10.9;
const well = new THREE.Group(); G.add(well);
for (let r = 0; r < 3; r++) for (let i = 0; i < 12; i++) { const a = (i + r * 0.5) * Math.PI / 6; const b = add(well, box(0.27, 0.19, 0.17, (i + r) % 2 ? rockM : rockD), WX + Math.cos(a) * 0.5, 0.1 + r * 0.2, WZ + Math.sin(a) * 0.5); b.rotation.y = Math.PI / 2 - a; }
{ const w = add(well, new THREE.Mesh(new THREE.CircleGeometry(0.46, 24), bas("#16384a")), WX, 0.45, WZ, false); w.rotation.x = -Math.PI / 2; }
for (const sx of [-0.58, 0.58]) add(well, cyl(0.055, 1.75, woodD, 8), WX + sx, 0.87, WZ);
add(well, cyl(0.06, 1.35, wood, 8), WX, 1.72, WZ).rotation.z = Math.PI / 2;
const rope = add(well, cyl(0.012, 1, lam({ color: "#d8c49a" }), 6), WX, 1.2, WZ, false);
const bucket = new THREE.Group(); well.add(bucket);
add(bucket, cyl(0.14, 0.26, wood, 12, 0.17), 0, 0, 0); add(bucket, cyl(0.175, 0.03, woodD, 12), 0, 0.09, 0);
{ const w = add(bucket, new THREE.Mesh(new THREE.CircleGeometry(0.15, 20), bas("#8fd4f0")), 0, 0.136, 0, false); w.rotation.x = -Math.PI / 2; }
well.traverse((o) => (o.userData.qaIgnore = true));
const fire = new THREE.Group(); G.add(fire);
for (let i = 0; i < 9; i++) { const a = i * Math.PI * 2 / 9; add(fire, ball(0.085, i % 2 ? rockM : rockD, 0), KX + Math.cos(a) * 0.3, 0.05, KZ + Math.sin(a) * 0.3); }
for (let i = 0; i < 3; i++) add(fire, cyl(0.04, 0.4, lam({ color: "#2a211d" }), 8), KX, 0.07, KZ).rotation.set(Math.PI / 2, 0, i * 1.1);
const flames: THREE.Mesh[] = [], kSmoke: THREE.Mesh[] = [];
for (let i = 0; i < 4; i++) { const e = add(fire, new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.24, 8), bas(i % 2 ? 0xffb52a : 0xff6a1a)), KX + (i - 1.5) * 0.07, 0.18, KZ + (hash(i) - 0.5) * 0.14, false); e.layers.set(NOINK); flames.push(e); }
for (let i = 0; i < 6; i++) { const m = add(fire, ball(0.09, bas(0xf2f0ec, { transparent: true, opacity: 0.3, depthWrite: false }), 2), KX, 0.3, KZ, false); m.layers.set(NOINK); kSmoke.push(m); }
fire.traverse((o) => (o.userData.qaIgnore = true));

// lanza (se mueve en cada plano)
const spear = new THREE.Group(); G.add(spear);
{ const sh = add(spear, cyl(0.025, 2.0, woodD, 8), 0, 0, 0, false); sh.rotation.z = Math.PI / 2; add(spear, new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.24, 8), lam({ color: "#9ea4a8" })), 1.1, 0, 0, false).rotation.z = -Math.PI / 2; }
spear.traverse((o) => ((o as THREE.Mesh).isMesh ? ((o.userData.qaIgnore = true), 0) : 0)); spear.userData.qaIgnore = true;

// ---------- personajes ----------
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
  put(x: number, z: number, s = 1) {
    this.mesh.visible = this.blob.visible = true; this.mesh.position.set(x, 0, z); this.mesh.scale.setScalar(s);
    this.blob.position.set(x, 0.015, z + 0.02); this.blob.scale.setScalar(s);
  }
  draw(key: string, fn: (p: Pen) => void) {
    if (key === this.key) return; this.key = key;
    const g = this.cv.getContext("2d")!; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 900, 1500); g.setTransform(1.5, 0, 0, 1.5, 0, 0); fn(new Pen(g)); this.tex.needsUpdate = true;
  }
}
const q = (x: number, k = 40) => Math.round(x * k) / k;
const cards = [new Card(), new Card(), new Card()];
const [cTU, cSO, cCA] = cards;
(window as any).__qa = { scene, cam, cards, SETS };  // para engine3d/qa.mjs
const put = (c: Card, o: Outfit, tag: string, x: number, z: number, op: FrontOpts, s = 1) => {
  const full = { mode: "stand", ...op } as FrontOpts; c.draw(tag + JSON.stringify(full, (_k, v) => typeof v === "number" ? q(v) : v), (p) => bodyFront(p, o, full)); c.put(x, z, s);
};

// ---------- luz ----------
type Lt = { lit: number[]; shade: number[]; lift: number[]; tint: number[]; bg: string; fog: string; near: number; far: number; sun: number[] };
const LT: Record<string, Lt> = {
  day: { lit: [1.28, 1.22, 1.08], shade: [0.46, 0.46, 0.62], lift: [0.06, 0.06, 0.09], tint: [1.02, 1.0, 0.97], bg: "#7fc4ee", fog: "#c4e4f4", near: 22, far: 130, sun: [3, 10, -1] },
  jungle: { lit: [1.0, 1.05, 0.95], shade: [0.26, 0.34, 0.42], lift: [0.03, 0.05, 0.07], tint: [0.9, 0.97, 0.98], bg: "#4f7f8c", fog: "#2c4a44", near: 7, far: 28, sun: [2, 9, 3] },
  dusk: { lit: [1.42, 1.05, 0.8], shade: [0.4, 0.3, 0.46], lift: [0.08, 0.04, 0.06], tint: [1.07, 0.93, 0.86], bg: "#f2a86c", fog: "#f4c092", near: 22, far: 130, sun: [-4, 7, 1] },
};
const sun = new THREE.DirectionalLight(0xffffff, 2.6); sun.castShadow = true; sun.shadow.mapSize.set(+(Q.get("sm") || 2048), +(Q.get("sm") || 2048));
Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 0.5, far: 60 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
scene.add(sun, sun.target, new THREE.HemisphereLight(0xdcecff, 0xc0a878, 0.45));
scene.fog = new THREE.Fog(0xffffff, 10, 100);
const applyLight = (a: Lt) => {
  TONE.uLitCol.value.set(a.lit[0], a.lit[1], a.lit[2]); TONE.uShadeCol.value.set(a.shade[0], a.shade[1], a.shade[2]); TONE.uShadeLift.value.set(a.lift[0], a.lift[1], a.lift[2]);
  TONE.uLambert.value = 0.35; TONE.uSideK.value = 0.84; TONE.uTerm.value = 0.2; CHAR.uCharTint.value.set(a.tint[0], a.tint[1], a.tint[2]);
  scene.background = untone(new THREE.Color(a.bg)); (scene.fog as THREE.Fog).color.copy(untone(new THREE.Color(a.fog))); (scene.fog as THREE.Fog).near = a.near; (scene.fog as THREE.Fog).far = a.far;
  sun.position.set(a.sun[0], a.sun[1], a.sun[2]); sun.target.position.set(0, 0, -1);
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

// ---------- historia ----------
const TIM = (window as any).TIM; const S: number[] = TIM.S;
const shotAt = (t: number) => { let i = 0; while (t >= S[i + 1]) i++; return i; };
type CamK = { p0: number[]; p1: number[]; l0: number[]; l1: number[]; fov?: number; dof?: number };
const idle = (t: number, seed: number) => ({ tilt: 1.6 * nz(t * 1.3, seed), headTilt: 2.5 * nz(t * 0.9, seed + 3) });
const blinkAt = (t: number, seed: number) => { const p = (t + hash(seed) * 3) % 3.1; return p < 0.12 ? 1 : 0; };

(window as any).renderFrame = (f: number) => {
  const tr = f / FPS, hook = TIM.hookSrc != null && tr < S[1];
  const t = hook ? TIM.hookSrc + tr * (TIM.hookRate ?? 0.8) : tr, sh0 = shotAt(t), st = t - S[sh0], sl = S[sh0 + 1] - S[sh0], u = st / Math.min(sl, 5);
  const sh = sh0 === 0 ? 1 : sh0;
  cards.forEach((c) => c.hide());
  // mar, espuma, palmeras, brasas y humo
  seaM.offset.set(t * 0.012, -t * 0.02); foam.forEach((m, i) => { m.position.z = SHORE + i * 0.9 + 0.22 * Math.sin(t * 1.5 + i * 2); });
  crowns.forEach((c) => (c.rotation.z = 0.035 * Math.sin(t * 1.3 + c.userData.seed)));
  embers.forEach((e, i) => e.scale.setScalar(0.7 + 0.5 * Math.abs(Math.sin(t * 3 + i * 1.7))));
  smoke.forEach((s, i) => { const k = (t * 0.35 + i / 6) % 1; s.position.set(FX + 0.14 * Math.sin(t + i * 2) * k, 0.12 + k * 1.0, FZ); s.scale.setScalar(0.5 + k * 1.4); (s.material as THREE.MeshBasicMaterial).opacity = 0.34 * (1 - k); });
  ship.visible = false;
  const tu = (x: number, z: number, o: FrontOpts = {}) => put(cTU, NAUF, "tu", x, z, { expr: "nervous", blink: blinkAt(t, 3), ...idle(t, 3), seed: 3, ...o } as FrontOpts);
  const nad = (x: number, z: number, o: FrontOpts = {}) => put(cSO, NADIA, "na", x, z, { expr: "stern", blink: blinkAt(t, 8), ...idle(t, 8), seed: 8, ...o } as FrontOpts, 1.0);
  const aim = (hx: number, hy: number, hz: number, tx: number, ty: number, tz: number) => { // lanza desde la mano (hx..) hacia la punta (tx..)
    spear.visible = true; const b = V(tx, ty, tz), d = b.clone().sub(V(hx, hy, hz)).normalize(); spear.position.copy(b.clone().addScaledVector(d, -1.12));
    spear.quaternion.setFromUnitVectors(V(1, 0, 0), d);
  };
  const cap = (x: number, z: number, o: FrontOpts = {}) => put(cCA, CAPITAN, "ca", x, z, { expr: "stern", blink: blinkAt(t, 12), ...idle(t, 12), seed: 12, ...o } as FrontOpts, 1.06);
  const atWell = sh >= 6;
  treeObjs.forEach((o) => (o.visible = sh >= 4 && sh <= 5));
  hut.visible = !atWell; well.visible = fire.visible = atWell; spear.visible = false;
  (cCA.mesh.material as THREE.MeshLambertMaterial).color.set(sh === 6 ? 0x14241c : 0xffffff);
  flames.forEach((e, i) => e.scale.set(1, 0.7 + 0.5 * Math.abs(Math.sin(t * 5 + i * 2)), 1));
  kSmoke.forEach((m, i) => { const k = (t * 0.3 + i / 6) % 1; m.position.set(KX + 0.14 * Math.sin(t + i * 2) * k, 0.3 + k * 1.2, KZ); m.scale.setScalar(0.5 + k * 1.3); (m.material as THREE.MeshBasicMaterial).opacity = 0.32 * (1 - k); });
  // balde: abajo en el pozo, sube con la frase 9, luego queda arriba
  const by = sh === 9 ? lerp(0.3, 1.05, sst((t - TIM.balde) / Math.max(0.6, S[10] - TIM.balde - 0.3))) : sh > 9 ? 1.0 : 0.8;
  bucket.position.set(WX, by, WZ); rope.position.set(WX, (1.72 + by + 0.12) / 2, WZ); rope.scale.y = Math.max(0.05, 1.72 - by - 0.12);
  const TUX = -0.45, TUZ = -9.0, NAX = 0.62, NAZ = -10.3;
  const upright = (x: number, z: number) => aim(x + 0.38, 0.05, z + 0.05, x + 0.38, 2.05, z + 0.05);
  let K: CamK = { p0: [0, 1.6, 3], p1: [0, 1.6, 3], l0: [0, 1, 0], l1: [0, 1, 0] };
  let light = LT.jungle;
  if (sh === 1) { // contexto: tú y Nadia
    K = { p0: [0.1, 1.5, -4.6], p1: [0.15, 1.45, -5.3], l0: [0.1, 1.2, -9.6], l1: [0.1, 1.2, -9.6], fov: 46 };
    tu(TUX, TUZ, { expr: "worried", look: 1 }); nad(NAX, NAZ, { expr: "neutral", look: -1 }); upright(NAX, NAZ);
  } else if (sh === 2) { // confiaste en ella
    K = { p0: [-0.2, 1.6, -5.2], p1: [-0.05, 1.55, -5.8], l0: [0.1, 1.3, -9.8], l1: [0.1, 1.3, -9.8], fov: 44 };
    tu(TUX, TUZ, { expr: "relief", look: 1, headTilt: 7 * Math.sin(st * 6) * Math.exp(-st) }); nad(NAX, NAZ, { expr: "neutral", look: -1 }); upright(NAX, NAZ);
  } else if (sh === 3) { // baja la lanza y caminan
    K = { p0: [-0.1, 1.75, -3.8], p1: [-0.2, 1.7, -4.5], l0: [-0.2, 1.1, -9.0], l1: [-0.2, 1.1, -9.0], fov: 48 };
    const w = sst(st / sl); const nx = 0.45, nz0 = lerp(-8.2, -9.0, w);
    tu(-0.65, lerp(-6.7, -7.5, w), { back: true, mode: "stroll", phase: t * 1.3 }); nad(nx, nz0, { back: true, mode: "stroll", phase: t * 1.3 + 0.5 });
    const dn = sst(st / 1.2); aim(nx + 0.34, lerp(0.2, 0.75, dn), nz0, nx + 0.34 + 0.25 * dn, lerp(2.1, 0.1, dn), nz0 - 0.5 * dn);
  } else if (sh === 4) { // botella vacía
    K = { p0: [-0.35, 1.5, -5.9], p1: [-0.45, 1.45, -6.4], l0: [-0.4, 1.25, -9.0], l1: [-0.42, 1.25, -9.0], fov: 40, dof: 2 };
    tu(TUX, TUZ, { expr: "dazed", arms: "bottle", headTilt: 9 });
  } else if (sh === 5) { // un solo pozo
    K = { p0: [0.45, 1.55, -6.8], p1: [0.55, 1.5, -7.4], l0: [0.62, 1.35, -10.3], l1: [0.62, 1.35, -10.3], fov: 40, dof: 2 };
    nad(NAX, NAZ, { expr: "worried" }); upright(NAX, NAZ);
  } else if (sh === 6) { // lo vigila el Capitán (silueta)
    K = { p0: [0.1, 1.55, -5.6], p1: [0.25, 1.5, -6.4], l0: [0.25, 1.2, -10.8], l1: [0.3, 1.2, -10.8], fov: 46 };
    cap(0.65, -9.9, { arms: "machete" });
  } else if (sh === 7) { // el pozo en el claro
    light = LT.day;
    K = { p0: [0.5, 2.3, -5.0], p1: [0.1, 2.0, -6.0], l0: [-0.3, 0.8, -10.8], l1: [-0.4, 0.8, -10.9], fov: 46 };
    tu(-0.55, lerp(-8.1, -8.5, sst(u)), { back: true }); nad(0.45, lerp(-8.7, -9.1, sst(u)), { back: true }); upright(0.45, lerp(-8.7, -9.1, sst(u)));
  } else if (sh === 8) { // la fogata humea, no hay nadie
    light = LT.day;
    K = { p0: [0.9, 1.7, -7.6], p1: [0.8, 1.45, -8.3], l0: [0.55, 0.55, -10.9], l1: [0.55, 0.55, -10.9], fov: 44 };
  } else if (sh === 9) { // bajas el balde
    light = LT.day;
    K = { p0: [-0.3, 1.7, -6.3], p1: [-0.4, 1.55, -7.0], l0: [-0.3, 1.0, -10.6], l1: [-0.35, 1.0, -10.7], fov: 44 };
    tu(0.3, -10.4, { expr: "relief", look: -1, arms: "reach" });
  } else if (sh === 10) { // bebes; Nadia grita
    light = LT.day;
    K = { p0: [0.1, 1.55, -4.4], p1: [0.1, 1.5, -5.0], l0: [0.05, 1.2, -9.6], l1: [0.05, 1.2, -9.6], fov: 46 };
    const gr = t >= TIM.grita;
    tu(-0.55, -9.2, { expr: gr ? "shock" : "relief", arms: "bottle", headTilt: gr ? 0 : -12 }); nad(0.65, -9.9, gr ? { expr: "shock", arms: "point", look: -1 } : { expr: "worried", look: -1 });
  } else if (sh === 11) { // GANCHO: el machete
    light = LT.dusk;
    K = { p0: [0.05, 1.6, -5.2], p1: [0.05, 1.6, -5.9], l0: [0.02, 1.35, -9.6], l1: [0.02, 1.35, -9.6], fov: 47 };
    tu(-0.4, -9.0, { expr: "shock", look: 1, arms: "cover" }); cap(0.3, -9.9, { arms: "machete", look: -1, expr: "stern" });
  } else if (sh === 12) { // «Esa agua es mía»
    light = LT.dusk;
    K = { p0: [0.55, 1.55, -5.9], p1: [0.55, 1.5, -6.6], l0: [0.55, 1.35, -9.8], l1: [0.55, 1.35, -9.8], fov: 40, dof: 2 };
    cap(0.5, -9.8, { arms: "machete", expr: "stern" });
  } else { // ¿negocias o le robas?
    light = LT.dusk;
    K = { p0: [0.1, 1.65, -4.4], p1: [0.05, 1.6, -5.1], l0: [0.0, 1.2, -9.8], l1: [0.0, 1.2, -9.8], fov: 46 };
    tu(-0.55, -9.0, { expr: "worried", look: Math.sin(t * 2.2) > 0 ? 1 : 0, arms: "bottle" }); cap(0.62, -10.0, { arms: "machete", look: -1 });
  }
  applyLight(light);
  const k = sst(u);
  const P = V(lerp(K.p0[0], K.p1[0], k), lerp(K.p0[1], K.p1[1], k), lerp(K.p0[2], K.p1[2], k));
  const L = V(lerp(K.l0[0], K.l1[0], k), lerp(K.l0[1], K.l1[1], k), lerp(K.l0[2], K.l1[2], k));
  P.x += 0.02 * nz(t * 0.8, 1); P.y += 0.015 * nz(t * 0.7, 2);
  cam.position.copy(P); cam.up.set(0, 1, 0); cam.lookAt(L);
  cam.fov = K.fov ?? 40; if (hook) cam.fov *= 0.94 - 0.08 * sst(tr / S[1]); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  cards.forEach((c) => { if (c.mesh.visible) c.mesh.rotation.y = Math.atan2(cam.position.x - c.mesh.position.x, cam.position.z - c.mesh.position.z); });
  lens.focus = cam.position.distanceTo(L); lens.cInf = (K.dof ?? 0) * (H / 1920); lp1.enabled = lp2.enabled = !!K.dof;
  if (!(window as any).__noRender) composer.render();
  return true;
};

(async () => { await (document as any).fonts.ready; (window as any).ready = true; })();
