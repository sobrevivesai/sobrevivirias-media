// Control automático de coherencia física (sin renderizar): personajes encimados, objetos que atraviesan
// a un personaje, personajes metidos en paredes/muebles, cámara dentro de objetos o pegada a un personaje,
// personajes flotando. Uso: node qa.mjs <carpeta de la parte> [cada=3]
// Requiere que la escena exponga window.__qa = { scene, cam, cards, SETS } y respete window.__noRender.
import { chromium } from "playwright";
import http from "http"; import fs from "fs"; import path from "path";
const root = path.resolve("web"), P = process.argv[2], STEP = +(process.argv[3] || 3);
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split("?")[0])); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200); r.end(d); }); }).listen(8125);
const A = JSON.parse(fs.readFileSync(`${P}/work/anchors.json`)); const N = A.frames, S = A.S;
const br = await chromium.launch({ executablePath: fs.existsSync("/usr/bin/google-chrome") ? "/usr/bin/google-chrome" : undefined, args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const pg = await br.newPage({ viewport: { width: 270, height: 480 } });
pg.on("pageerror", e => console.log("ERR:", e.message));
await pg.goto(`http://localhost:8125/ep.html?w=270&ms=0`); await pg.waitForFunction("window.ready", null, { timeout: 120000 });
const ok = await pg.evaluate(() => !!window.__qa); if (!ok) { console.log("QA: la escena no expone window.__qa (copiar el bloque de bunker-p14.ts)"); process.exit(2); }
await pg.evaluate(() => { window.__noRender = true; });
const check = () => {
  const { scene, cam, cards } = window.__qa; scene.updateMatrixWorld(true);
  const vis = (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
  const own = new Set(); cards.forEach((c) => { own.add(c.mesh); own.add(c.blob); });
  const C = cards.map((c, i) => ({ i, c })).filter((o) => vis(o.c.mesh) && !o.c.mesh.userData.qaIgnore);
  const out = []; const cp = cam.position; const fwd = cam.getWorldDirection(cam.position.clone());
  const H = (o) => { const m = o.c.mesh; return { x: m.position.x, y: m.position.y, z: m.position.z, s: m.scale.x, sy: m.scale.y }; };
  // 1) personajes encimados
  for (let a = 0; a < C.length; a++) for (let b = a + 1; b < C.length; b++) {
    const A1 = H(C[a]), B1 = H(C[b]); const d = Math.hypot(A1.x - B1.x, A1.z - B1.z);
    if (d < 0.36 * (A1.s + B1.s) / 2 && Math.abs(A1.y - B1.y) < 1.2) out.push(["ERROR", `personajes ${C[a].i} y ${C[b].i} encimados (a ${d.toFixed(2)} m)`]);
  }
  // mallas del mundo visibles y de tamaño razonable
  const W = []; scene.traverse((m) => { if (!m.isMesh || own.has(m) || !vis(m) || m.userData.qaIgnore || !m.geometry) return;
    if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); const bb = m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld);
    const sz = bb.getSize(cp.clone()); if (Math.max(sz.x, sz.y, sz.z) > 30 || m.material?.transparent && m.renderOrder === 1) return; W.push({ m, bb, sz }); });
  const nm = (w) => w.m.name || `${w.m.geometry.type.replace("Geometry", "")} ${w.sz.x.toFixed(1)}x${w.sz.y.toFixed(1)}x${w.sz.z.toFixed(1)} en (${((w.bb.min.x + w.bb.max.x) / 2).toFixed(1)}, ${((w.bb.min.y + w.bb.max.y) / 2).toFixed(1)}, ${((w.bb.min.z + w.bb.max.z) / 2).toFixed(1)})`;
  for (const o of C) {
    const h = H(o); const nx = cp.x - h.x, nz = cp.z - h.z, nl = Math.hypot(nx, nz) || 1; const n = [nx / nl, nz / nl], lat = [-n[1], n[0]];
    const y0 = h.y + 0.08, y1 = h.y + 1.85 * h.sy, hw = 0.25 * h.s;
    let sup = h.y < 0.05;
    for (const w of W) {
      const b = w.bb; if (b.max.y < y0 || b.min.y > y1) { if (Math.abs(b.max.y - h.y) < 0.08 && b.min.x - 0.3 < h.x && b.max.x + 0.3 > h.x && b.min.z - 0.3 < h.z && b.max.z + 0.3 > h.z) sup = true; continue; }
      let dmin = 1e9, dmax = -1e9, lmin = 1e9, lmax = -1e9;
      for (const X of [b.min.x, b.max.x]) for (const Z of [b.min.z, b.max.z]) { const dx = X - h.x, dz = Z - h.z; const dd = dx * n[0] + dz * n[1], ll = dx * lat[0] + dz * lat[1]; dmin = Math.min(dmin, dd); dmax = Math.max(dmax, dd); lmin = Math.min(lmin, ll); lmax = Math.max(lmax, ll); }
      const thin = Math.min(w.sz.x, w.sz.y, w.sz.z) < 0.02;
      if (dmin < -0.03 && dmax > 0.03 && lmin < hw - 0.03 && lmax > -hw + 0.03) {
        const big = Math.max(w.sz.x, w.sz.z) > 1.2; out.push([big ? "ERROR" : "AVISO", `${nm(w)} atraviesa al personaje ${o.i}${thin ? " (pared/plano)" : ""}`]);
      }
    }
    if (!sup) out.push(["AVISO", `personaje ${o.i} flota a ${h.y.toFixed(2)} m sin apoyo (ok solo si salta/cae)`]);
    const dc = Math.hypot(cp.x - h.x, cp.y - (h.y + 1.0 * h.sy), cp.z - h.z); const inFront = (h.x - cp.x) * fwd.x + (h.z - cp.z) * fwd.z > 0;
    if (inFront && dc < 0.85) out.push(["ERROR", `cámara pegada al personaje ${o.i} (${dc.toFixed(2)} m): se ve gigante/borroso`]);
  }
  // 2) en pantalla: personajes que se tapan entre sí o cortados por el borde del cuadro
  const R = C.map((o) => { const h = H(o); const nx = cp.x - h.x, nz = cp.z - h.z, nl = Math.hypot(nx, nz) || 1; const lx = -nz / nl, lz = nx / nl, hw = 0.25 * h.s;
    const pts = [[-hw, 0.05], [hw, 0.05], [-hw, 1.85 * h.sy], [hw, 1.85 * h.sy]].map(([l, y]) => { const v = cp.clone(); v.set(h.x + lx * l, h.y + y, h.z + lz * l); v.project(cam); return v; });
    const head = cp.clone(); head.set(h.x, h.y + 1.45 * h.sy, h.z); head.project(cam);
    return { i: o.i, x0: Math.min(...pts.map((v) => v.x)), x1: Math.max(...pts.map((v) => v.x)), y0: Math.min(...pts.map((v) => v.y)), y1: Math.max(...pts.map((v) => v.y)), z: pts[0].z, head, d: Math.hypot(nx, nz) }; });
  for (const r of R) { const onScr = r.x1 > -1 && r.x0 < 1 && r.y1 > -1 && r.y0 < 1 && r.z < 1;
    if (onScr && (Math.abs(r.head.x) > 0.97 || r.head.y > 0.97) && r.x1 - r.x0 > 0.25) out.push(["AVISO", `personaje ${r.i} con la cabeza cortada por el borde del cuadro`]); }
  for (let a = 0; a < R.length; a++) for (let b = a + 1; b < R.length; b++) { const A1 = R[a], B1 = R[b];
    const ix = Math.max(0, Math.min(A1.x1, B1.x1) - Math.max(A1.x0, B1.x0)), iy = Math.max(0, Math.min(A1.y1, B1.y1) - Math.max(A1.y0, B1.y0));
    const ar = Math.min((A1.x1 - A1.x0) * (A1.y1 - A1.y0), (B1.x1 - B1.x0) * (B1.y1 - B1.y0)); const fr = ar > 0 ? ix * iy / ar : 0;
    if (fr > 0.35 && Math.max(A1.x1 - A1.x0, B1.x1 - B1.x0) > 0.15) { const back = A1.d > B1.d ? A1.i : B1.i; out.push([fr > 0.5 ? "ERROR" : "AVISO", `personajes ${A1.i} y ${B1.i} se tapan en pantalla (${Math.round(fr * 100)}%): separarlos o mover la cámara (queda tapado el ${back})`]); } }
  for (const w of W) { const b = w.bb; const t = Math.min(w.sz.x, w.sz.y, w.sz.z) < 0.02 ? 0 : 0.02;
    if (cp.x > b.min.x + t && cp.x < b.max.x - t && cp.y > b.min.y + t && cp.y < b.max.y - t && cp.z > b.min.z + t && cp.z < b.max.z - t) out.push(["ERROR", `cámara dentro de ${nm(w)}`]); }
  return out;
};
const rep = {}; let nE = 0, nA = 0;
for (let f = 0; f < N; f += STEP) {
  await pg.evaluate((f) => window.renderFrame(f), f);
  const iss = await pg.evaluate(`(${check.toString()})()`);
  const t = f / 30; let sh = 0; while (t >= S[sh + 1]) sh++;
  for (const [lvl, msg] of iss) { const k = `${lvl}|plano ${sh}|${msg.replace(/\(a [\d.]+ m\)|\([\d.]+ m\)|a -?[\d.]+ m|\(\d+%\)/g, "")}`; (rep[k] ||= []).push(f); }
}
const lines = Object.entries(rep).map(([k, fs]) => { const [lvl, sh, msg] = k.split("|"); if (lvl === "ERROR") nE++; else nA++; return `${lvl.padEnd(5)} ${sh.padEnd(9)} cuadros ${fs[0]}–${fs[fs.length - 1]} (${fs.length}x): ${msg}`; }).sort();
fs.writeFileSync(`${P}/work/qa.txt`, lines.join("\n") + "\n");
console.log(lines.join("\n") || "QA: sin problemas"); console.log(`QA: ${nE} errores, ${nA} avisos (detalle en work/qa.txt)`);
await br.close(); srv.close(); process.exit(nE ? 1 : 0);
