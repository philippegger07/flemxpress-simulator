/* 3D-Ansicht. 1 Einheit = 1 m, x = Ost, y = Höhe, z = Süd. */
(function () {
'use strict';
const T = THREE, G = window.GEL, F = window.FX, ox = 0;
const HANG = 4.2, V3 = (x, y, z) => new T.Vector3(x, y, z);
const bin = atob(G.h), buf = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
const H = new Int16Array(buf.buffer);
const hAt = (e, n) => { let x = Math.max(0, Math.min(G.nx - 1.001, (e - G.x0) / G.step)), y = Math.max(0, Math.min(G.ny - 1.001, (G.n1 - n) / G.step)); const i = x | 0, j = y | 0, u = x - i, v = y - j, a = j * G.nx + i; return 1000 + (H[a] * (1 - u) * (1 - v) + H[a + 1] * u * (1 - v) + H[a + G.nx] * (1 - u) * v + H[a + G.nx + 1] * u * v) / 10; };

function Szene(cv) {
  const S = this; const R = S.R = new T.WebGLRenderer({ canvas: cv, antialias: true, logarithmicDepthBuffer: true }); R.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  const sc = S.sc = new T.Scene(); sc.background = new T.Color(0xa9cbe6); sc.fog = new T.Fog(0xc3d9ea, 4500, 14000);
  const cam = S.cam = new T.PerspectiveCamera(48, 1, 1, 30000);
  sc.add(new T.HemisphereLight(0xdfeeff, 0x8a7f70, 1.5)); const sun = new T.DirectionalLight(0xfff1da, 2.4); sun.position.set(-3000, 4200, 3800); sc.add(sun);
  // Gelände
  const g = new T.BufferGeometry(), n = G.nx * G.ny, P = new Float32Array(n * 3), U = new Float32Array(n * 2), I = [];
  for (let j = 0; j < G.ny; j++) for (let i = 0; i < G.nx; i++) { const a = j * G.nx + i; P[a * 3] = G.x0 + i * G.step; P[a * 3 + 1] = 1000 + H[a] / 10; P[a * 3 + 2] = -(G.n1 - j * G.step); U[a * 2] = i / (G.nx - 1); U[a * 2 + 1] = 1 - j / (G.ny - 1); if (i < G.nx - 1 && j < G.ny - 1) I.push(a, a + G.nx, a + 1, a + 1, a + G.nx, a + G.nx + 1); }
  g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('uv', new T.BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
  const tex = {}; for (const k of ['winter', 'sommer']) { const t = new T.TextureLoader().load(G[k], () => { S.dirty = 1; }); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; tex[k] = t; }
  const nd = new Uint8Array(128 * 128 * 4); { let q = 7; for (let i = 0; i < 128 * 128; i++) { q = q * 16807 % 2147483647; const v = 90 + q % 165; nd[i * 4] = nd[i * 4 + 1] = nd[i * 4 + 2] = v; nd[i * 4 + 3] = 255; } } const nt = new T.DataTexture(nd, 128, 128); nt.wrapS = nt.wrapT = T.RepeatWrapping; nt.magFilter = T.LinearFilter; nt.minFilter = T.LinearMipmapLinearFilter; nt.generateMipmaps = true; nt.needsUpdate = true;
  const tm = new T.MeshLambertMaterial({ map: tex.winter }); tm.onBeforeCompile = sh => { sh.uniforms.nt = { value: nt }; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvN=position.xz;'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vN;uniform sampler2D nt;').replace('#include <map_fragment>', '#include <map_fragment>\nfloat nn=texture2D(nt,vN/90.).r*.45+texture2D(nt,vN/400.).r*.35+texture2D(nt,vN/2100.).r*.2;diffuseColor.rgb*=.62+nn*.56;'); };
   sc.add(new T.Mesh(g, tm)); S.saison = k => { if (S.tree) S.tree.material.color.set(k === 'winter' ? 0x54685c : 0x2f5233); tm.map = tex[k]; tm.needsUpdate = true; };
  // Sockel an den Kartenrändern
  { const q = [], ix = []; const ring = []; for (let i = 0; i < G.nx; i++) ring.push(i); for (let j = 1; j < G.ny; j++) ring.push(j * G.nx + G.nx - 1); for (let i = G.nx - 2; i >= 0; i--) ring.push((G.ny - 1) * G.nx + i); for (let j = G.ny - 2; j >= 0; j--) ring.push(j * G.nx);
    ring.forEach((a, i) => { q.push(P[a * 3], P[a * 3 + 1], P[a * 3 + 2], P[a * 3], 900, P[a * 3 + 2]); if (i) ix.push(i * 2 - 2, i * 2, i * 2 - 1, i * 2 - 1, i * 2, i * 2 + 1); }); const b = new T.BufferGeometry(); b.setAttribute('position', new T.Float32BufferAttribute(q, 3)); b.setIndex(ix); b.computeVertexNormals(); sc.add(new T.Mesh(b, new T.MeshLambertMaterial({ color: 0xa39788, side: T.DoubleSide }))); }

  { const b = atob(G.wald), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); const a = new Int16Array(u.buffer), n = a.length / 2, c = new T.ConeGeometry(2.7, 1, 6, 1, true); c.translate(0, .5, 0); const m = S.tree = new T.InstancedMesh(c, new T.MeshLambertMaterial({ color: 0x54685c }), n), o = new T.Object3D(), cl = new T.Color(); for (let i = 0; i < n; i++) { const e = a[i * 2] / 5, q = a[i * 2 + 1] / 5, y = hAt(e, q), h = (11 + (i * 37 % 100) / 10) * (y > 1800 ? .65 : 1); o.position.set(e, y - .8, -q); o.scale.set(h / 17, h, h / 17); o.updateMatrix(); m.setMatrixAt(i, o.matrix); const v = .75 + (i * 53 % 100) / 220; m.setColorAt(i, cl.setRGB(v, v, v)); } m.frustumCulled = false; sc.add(m); }
  // Stationen platzieren
  const sec = G.sec, hd = k => Math.atan2(sec[k].at(-1)[2] - sec[k][0][2], sec[k].at(-1)[1] - sec[k][0][1]);
  const D = new F.Sim({ kabinen: 0, gaeste: 0 }).S; const PX = F.PX; S.st = [];
  const place = (i, px, py, e, nn, a, y) => { const c = Math.cos(a), s = Math.sin(a), X = px * PX, Y = -py * PX; S.st[i] = { i, c, s, e: e - (c * X - s * Y), n: nn - (s * X + c * Y), y, W(p, h) { return V3(this.e + c * p[0] - s * p[1], this.y + (h || 0), -(this.n + s * p[0] + c * p[1])); } }; };
  const ends = (k, b) => sec[k][b ? sec[k].length - 1 : 0];
  { const p = ends(0, 0); place(0, 470, 204, p[1], p[2], hd(0), p[4]); }
  { const p = ends(0, 1), q = ends(1, 0); place(1, 447, 630, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2, hd(0), (p[4] + q[4]) / 2); }
  { const p = ends(1, 1), q = ends(2, 0); place(2, 447, 630, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2, hd(1), (p[4] + q[4]) / 2); }
  { // Segnes: drei Seilendpunkte gleichzeitig einpassen
    const A = [[727, 215], [155, 185], [248, 330]].map(q => [q[0] * PX, -q[1] * PX]), B = [ends(4, 0), ends(3, 0), ends(2, 1)].map(q => [q[1], q[2]]); const m = L => [L.reduce((a, q) => a + q[0], 0) / 3, L.reduce((a, q) => a + q[1], 0) / 3], ma = m(A), mb = m(B); let x = 0, y = 0; A.forEach((a, i) => { const p = a[0] - ma[0], q = a[1] - ma[1], r = B[i][0] - mb[0], t = B[i][1] - mb[1]; x += p * r + q * t; y += p * t - q * r; }); place(3, ma[0] / PX, -ma[1] / PX, mb[0], mb[1], Math.atan2(y, x), 2093.5); }
  { const p = ends(3, 1); place(4, 470, 204, p[1], p[2], hd(3) + Math.PI, p[4]); } { const p = ends(4, 1); place(5, 470, 204, p[1], p[2], hd(4) + Math.PI, p[4]); }
  const RAIL = 5.6;
  const steel = new T.MeshLambertMaterial({ color: 0x59626b }), wood = new T.MeshLambertMaterial({ color: 0x8a5f3e, transparent: true, opacity: 1 }), roof = new T.MeshLambertMaterial({ color: 0x3b4148, transparent: true, opacity: 1 }), floor = new T.MeshLambertMaterial({ color: 0xb9b6ae, side: T.DoubleSide }), red = new T.MeshBasicMaterial({ color: 0xd8232a, side: T.DoubleSide }), plat = new T.MeshLambertMaterial({ color: 0xf0c330, side: T.DoubleSide });
  const ribbon = (pts, w, y, mat) => { const v = [], ix = []; pts.forEach((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1; v.push(p.x - dz / l * w, p.y + y, p.z + dx / l * w, p.x + dz / l * w, p.y + y, p.z - dx / l * w); if (i) ix.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1); }); const b = new T.BufferGeometry(); b.setAttribute('position', new T.Float32BufferAttribute(v, 3)); b.setIndex(ix); b.computeVertexNormals(); return new T.Mesh(b, mat); };
  S.bld = [];
  D.forEach((s, i) => { const L = S.st[i], sh = new T.Shape(); s.g.box.forEach((q, j) => { const p = L.W([q[0] * PX, -q[1] * PX]); sh[j ? 'lineTo' : 'moveTo'](p.x, -p.z); });
    const mk = (h, y, m) => { const e = new T.Mesh(new T.ExtrudeGeometry(sh, { depth: h, bevelEnabled: false }), m); e.rotation.x = -Math.PI / 2; e.position.y = L.y + y; sc.add(e); return e; };
    mk(3.5, -3.6, floor); const w = wood.clone(), r = roof.clone(); const a = mk(7.2, 0, w), b = mk(.6, 7.2, r); S.bld.push({ a, b, w, r, c: L.W([s.g.box.reduce((x, q) => x + q[0], 0) / s.g.box.length * PX, -s.g.box.reduce((x, q) => x + q[1], 0) / s.g.box.length * PX]) });
    s.g.E.forEach(e => { sc.add(ribbon(e.p.map(p => L.W(p)), .14, RAIL, red)); }); const pe = s.g.by.plat; const mid = pe.berths; const A = [], n = mid.length; [mid[n - 1] - 1.5, mid[0] + 1.5].forEach(q => { const p = at(pe, Math.max(0, Math.min(pe.L, q))); const lat = 2.6; A.push(L.W([p[0] + p[3] * lat, p[1] - p[2] * lat])); }); sc.add(ribbon(A, 1.2, .06, plat));
    if (s.g.by.unl) { const u = s.g.by.unl, B = [u.berths.at(-1) - 1.5, u.berths[0] + 1.2].map(q => { const p = at(u, Math.max(0, q)); return L.W([p[0] + p[3] * 2.6, p[1] - p[2] * 2.6]); }); sc.add(ribbon(B, 1.2, .06, plat)); } });
  function at(e, s) { const c = e.c; let j = 1; while (j < c.length - 1 && c[j] < s) j++; const u = (s - c[j - 1]) / (c[j] - c[j - 1] || 1), a = e.p[j - 1], b = e.p[j], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, (b[0] - a[0]) / l, (b[1] - a[1]) / l]; }
  // Seile: Stationsarm, Stützen mit Durchhang, Stationsarm
  S.rope = F.SEC.map((q, k) => { const r = {}, sA = D[q.a], sB = D[q.b], LA = S.st[q.a], LB = S.st[q.b], aA = sA.secArm[k], aB = sB.secArm[k]; const tw = sec[k].slice(1, -1), ex = (s, id, e) => { const E = s.g.by[id]; return e ? E.p.at(-1) : E.p[0]; };
    const upS = LA.W(ex(sA, 'acc' + aA, 1), RAIL), upE = LB.W(ex(sB, 'dec' + aB, 0), RAIL), dnE = LA.W(ex(sA, 'dec' + aA, 0), RAIL), dnS = LB.W(ex(sB, 'acc' + aB, 1), RAIL); const h = hd(k), rx = Math.sin(h), rn = -Math.cos(h);
    const start = V3((upS.x + dnE.x) / 2, 0, (upS.z + dnE.z) / 2), end = V3((upE.x + dnS.x) / 2, 0, (upE.z + dnS.z) / 2), len = Math.hypot(end.x - start.x, end.z - start.z);
    const T2 = tw.filter(t => { const pr = ((t[1] - start.x) * (end.x - start.x) + (-t[2] - start.z) * (end.z - start.z)) / len; return pr > 6 && pr < len - 6; });
    const mk = (p0, p1, sd) => { const kn = [p0, ...T2.map(t => V3(t[1] + rx * 3.4 * sd, t[3] - .8, -(t[2] + rn * 3.4 * sd))), p1], pts = []; for (let i = 1; i < kn.length; i++) { const a = kn[i - 1], b = kn[i], L = Math.hypot(b.x - a.x, b.z - a.z), f = 18 * 9.81 * L * L / (8 * 280000), n = Math.max(1, Math.round(L / 12)); for (let j = i === 1 ? 0 : 1; j <= n; j++) { const u = j / n; pts.push(V3(a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u - 4 * f * u * (1 - u), a.z + (b.z - a.z) * u)); } } const c = [0]; for (let i = 1; i < pts.length; i++) c.push(c[i - 1] + pts[i].distanceTo(pts[i - 1])); return { pts, c, L: c.at(-1) }; };
    r.up = mk(upS, upE, 1); r.dn = mk(dnE, dnS, -1); r.dn.pts.reverse(); { const c = [0]; for (let i = 1; i < r.dn.pts.length; i++) c.push(c[i - 1] + r.dn.pts[i].distanceTo(r.dn.pts[i - 1])); r.dn.c = c; }
    for (const d of ['up', 'dn']) sc.add(new T.Line(new T.BufferGeometry().setFromPoints(r[d].pts), new T.LineBasicMaterial({ color: 0x15181b }))); r.h = h; r.tw = T2; const m = ribbon(r.up.pts.map((p, i) => p), 7, 2, new T.MeshBasicMaterial({ color: 0xd8232a, side: T.DoubleSide, transparent: true })); m.position.set(-rx * 3.4, 0, rn * 3.4); sc.add(m); (S.lin = S.lin || []).push(m); return r; });
  // Stützen
  { const all = S.rope.flatMap(r => r.tw.map(t => [t, r.h])), cy = new T.InstancedMesh(new T.CylinderGeometry(.55, .95, 1, 10), steel, all.length), ar = new T.InstancedMesh(new T.BoxGeometry(8.4, .6, .8), steel, all.length), ro = new T.InstancedMesh(new T.BoxGeometry(.5, .5, 5), steel, all.length * 2), o = new T.Object3D();
    all.forEach(([t, h], i) => { const b = Math.min(t[4], hAt(t[1], t[2])) - 1.5, H = t[3] - b; o.rotation.set(0, 0, 0); o.scale.set(1, H, 1); o.position.set(t[1], b + H / 2, -t[2]); o.updateMatrix(); cy.setMatrixAt(i, o.matrix); o.scale.set(1, 1, 1); o.rotation.y = h - Math.PI / 2; o.position.y = t[3]; o.updateMatrix(); ar.setMatrixAt(i, o.matrix); [1, -1].forEach((sd, j) => { o.position.set(t[1] + Math.sin(h) * 3.4 * sd, t[3] - .55, -(t[2] - Math.cos(h) * 3.4 * sd)); o.updateMatrix(); ro.setMatrixAt(i * 2 + j, o.matrix); }); }); for (const m of [cy, ar, ro]) { m.frustumCulled = false; sc.add(m); } }
  // Kabinen
  const NC = 140; const im = (geo, mat) => { const m = new T.InstancedMesh(geo, mat, NC); m.frustumCulled = false; sc.add(m); return m; };
  const box = (w, h, d, y) => { const b = new T.BoxGeometry(w, h, d); b.translate(0, y, 0); return b; };
  const prof = new T.Shape(); prof.moveTo(-.75, -1.05); prof.lineTo(.75, -1.05); prof.quadraticCurveTo(1.05, -.9, 1.08, -.1); prof.quadraticCurveTo(1, .95, .7, 1.05); prof.lineTo(-.7, 1.05); prof.quadraticCurveTo(-1, .95, -1.08, -.1); prof.quadraticCurveTo(-1.05, -.9, -.75, -1.05);
  const bg = new T.ExtrudeGeometry(prof, { depth: 1.9, bevelEnabled: true, bevelSize: .1, bevelThickness: .12, bevelSegments: 2 }); bg.translate(0, 0, -.95);
  const cb = im(bg, new T.MeshLambertMaterial({ color: 0xffffff })), cg = im(box(2.4, .95, 1.75, .25), new T.MeshLambertMaterial({ color: 0x1b2733 })), cg2 = im(box(1.5, .95, 2.24, .25), new T.MeshLambertMaterial({ color: 0x1b2733 })), ch = im(box(.12, 3.1, .3, 2.65), steel), cr = im(box(.5, .35, 1.3, 4.15), steel);
  const cr2 = new T.Color(0xd8232a), cw = new T.Color(0xf4f4f2), cy2 = new T.Color(0xffb000);
  const PN = 360, pm = new T.InstancedMesh(new T.CapsuleGeometry(.24, 1.1, 3, 8), new T.MeshLambertMaterial({ color: 0xffffff }), PN); pm.frustumCulled = false; sc.add(pm); const pc = [0x1f4e79, 0xe0912f, 0x7a2e4d, 0x2f7d6d, 0x30343a, 0xc9c3b4].map(c => new T.Color(c)); for (let i = 0; i < PN; i++) pm.setColorAt(i, pc[i * 7 % 6]);
  const O = new T.Object3D(), hang = V3(0, 0, 0);
  S.pos = (q, sim, dt, out) => { // Lage einer Kabine
    if (q.sec >= 0) { const r = S.rope[q.sec][q.up ? 'up' : 'dn'], R = sim.R[q.sec], x = Math.max(0, Math.min(1, (q.x + (R.stop ? 0 : R.v * dt)) / R.L)) * r.c.at(-1); let a = 0, b = r.c.length - 1; while (b - a > 1) { const m = a + b >> 1; r.c[m] <= x ? a = m : b = m; } const u = (x - r.c[a]) / (r.c[b] - r.c[a]), p = r.pts[a], n = r.pts[b]; out.set(p.x + (n.x - p.x) * u, p.y + (n.y - p.y) * u - HANG, p.z + (n.z - p.z) * u); return Math.atan2(n.x - p.x, n.z - p.z); }
    const L = S.st[q.st], p = at(q.e, Math.min(q.e.L, q.s + (q.dock ? 0 : q.v * dt * .9))); out.copy(L.W(p, RAIL - HANG)); const w = L.W([p[0] + p[2], p[1] + p[3]]); return Math.atan2(w.x - out.x, w.z - out.z); };
  S.steht = (q, sim) => q.hold > sim.t || q.st >= 0 && sim.S[q.st].halt > sim.t ? true : q.sec >= 0 ? !!sim.R[q.sec].stop : q.n > 0 && q.bl >= 10;
  S.update = (sim, dt) => { S.sim = sim; S.dt = dt; sim.R.forEach((x, k) => S.lin[k].material.color.set(x.zu > sim.t ? 0x50565c : x.stop || x.wind > sim.t ? 0xffb000 : 0xd8232a));
    const c = sim.cab; for (let i = 0; i < NC; i++) { const q = c[i]; if (!q) { O.scale.setScalar(0); O.updateMatrix(); for (const m of [cb, cg, cg2, ch, cr]) m.setMatrixAt(i, O.matrix); continue; } const a = S.pos(q, sim, dt, hang); let da = a - (q.ang ?? a); da = Math.atan2(Math.sin(da), Math.cos(da)); q.ang = (q.ang ?? a) + da * (q.sec >= 0 ? .5 : .2); O.position.copy(hang); O.rotation.set(0, q.ang, 0); const d = cam.position.distanceTo(hang); const k = S.follow === q ? 1 : q.sec >= 0 ? Math.max(1, Math.min(11, d / 300)) : Math.max(1, Math.min(2.5, d / 700)); O.position.y -= (k - 1) * .5; O.scale.setScalar(S.follow === q && S.innen ? 0 : k); O.updateMatrix(); for (const m of [cb, cg, cg2, ch, cr]) m.setMatrixAt(i, O.matrix); cb.setColorAt(i, S.steht(q, sim) ? cy2 : q.n ? cr2 : cw); }
    for (const m of [cb, cg, cg2, ch, cr]) m.instanceMatrix.needsUpdate = true; cb.instanceColor.needsUpdate = true;
    let k = 0; O.rotation.set(0, 0, 0); O.scale.setScalar(1); sim.S.forEach((s, i) => { const L = S.st[i], e = s.g.by.plat, N = Math.min(60, s.wait), b = e.berths, p = at(e, (b[0] + b.at(-1)) / 2); for (let j = 0; j < N; j++) { const row = j / 12 | 0, col = j % 12 - 5.5, l = 3.6 + row * .9 + (j * 13 % 5) * .08, x = col * .95 + (j * 7 % 5) * .1; O.position.copy(L.W([p[0] + p[2] * x + p[3] * l, p[1] + p[3] * x - p[2] * l], .85)); O.updateMatrix(); pm.setMatrixAt(k++, O.matrix); } }); pm.count = k; pm.instanceMatrix.needsUpdate = true; };
  /* ---------- Kamera ---------- */
  S.tg = V3(560, 1230, 560); S.r = 5400; S.az = .8; S.el = .56; S.follow = null; S.innen = false; let fly = null;
  S.look = (tg, r, az, el) => { S.follow = null; S.ty = null; fly = { t: 0, a: [S.tg.clone(), S.r, S.az, S.el], b: [tg, r, S.az + Math.atan2(Math.sin(az - S.az), Math.cos(az - S.az)), el] }; if (S.sofort) { fly.t = 1; } };
  S.gesamt = () => S.look(V3(560, 1230, 560), S.R.domElement.clientWidth < 700 ? 7900 : 5400, .8, .56);
  S.zuStation = i => { const c = S.bld[i].c, L = S.st[i]; S.look(V3(c.x, L.y + 1, c.z), 62, Math.atan2(L.s, L.c) + .2, .78); };
  /* Eingabe. Trackpad: zwei Finger wischen = bewegen, spreizen = zoomen, Klick und Ziehen = drehen (auch Alt und wischen). */
  const mitte = k => { const p = S.rope[k].up.pts; return p[p.length >> 1]; };
  S.zuSektion = k => { const p = mitte(k), L = S.rope[k].up.L; S.look(V3(p.x, hAt(p.x, -p.z) + 20, p.z), L * 1.25, S.az, .62); };
  S.sekt = k => { pv.copy(mitte(k)); return scr(); };
  const pt = new Map(), el = cv, tmp = V3(0, 0, 0); let pd = 0, down = null, seite = -1e9;
  const dreh = (dx, dy) => { fly = null; S.az -= dx * .005; S.el = Math.max(S.follow ? -.4 : .06, Math.min(1.5, S.el + dy * .004)); };
  const pan = (dx, dy) => { if (S.follow) return dreh(dx, dy); fly = null; const k = S.r / 900; S.tg.x -= (dx * Math.cos(S.az) + dy * Math.sin(S.az)) * k; S.tg.z -= (-dx * Math.sin(S.az) + dy * Math.cos(S.az)) * k; grenze(); };
  const grenze = () => { S.tg.x = Math.max(-2400, Math.min(2400, S.tg.x)); S.tg.z = Math.max(-2900, Math.min(2900, S.tg.z)); S.ty = hAt(S.tg.x, -S.tg.z) + 5; };
  // Punkt im Gelände unter dem Zeiger
  const boden = (x, y) => { const b = el.getBoundingClientRect(); tmp.set((x - b.left) / b.width * 2 - 1, 1 - (y - b.top) / b.height * 2, .5).unproject(cam).sub(cam.position).normalize(); const o = cam.position; let a = 0; for (let t = S.r * .15; t < S.r * 4; t *= 1.04) { if (o.y + tmp.y * t < hAt(o.x + tmp.x * t, -(o.z + tmp.z * t))) return [o.x + tmp.x * (a + t) / 2, o.z + tmp.z * (a + t) / 2]; a = t; } return null; };
  S.zoom = (f, x, y) => { fly = null; const v = S.r, n = Math.max(S.follow ? 6 : 18, Math.min(11000, v * f)); if (!S.follow && x !== undefined) { const p = boden(x, y), u = n / v; if (p) { S.tg.x = p[0] + (S.tg.x - p[0]) * u; S.tg.z = p[1] + (S.tg.z - p[1]) * u; grenze(); } } S.r = n; };
  S.treffer = (x, y) => { if (!S.sim) return null; const b = el.getBoundingClientRect(); let m = 26, z = null; for (const q of S.sim.cab) { S.pos(q, S.sim, S.dt, tmp); tmp.y -= .5; tmp.project(cam); if (tmp.z > 1) continue; const d = Math.hypot((tmp.x + 1) / 2 * b.width - (x - b.left), (1 - tmp.y) / 2 * b.height - (y - b.top)); if (d < m) { m = d; z = q; } } return z; };
  el.addEventListener('pointerdown', e => { try { el.setPointerCapture(e.pointerId); } catch (x) {} pt.set(e.pointerId, [e.clientX, e.clientY, e.button || (e.shiftKey ? 2 : 0)]); fly = null; pd = 0; down = pt.size === 1 && !e.button ? [e.clientX, e.clientY] : null; });
  el.addEventListener('pointermove', e => { const o = pt.get(e.pointerId); if (!o) { if (e.pointerType === 'mouse') el.style.cursor = S.treffer(e.clientX, e.clientY) ? 'pointer' : ''; return; } if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 5) return; down = null; const dx = e.clientX - o[0], dy = e.clientY - o[1]; o[0] = e.clientX; o[1] = e.clientY; if (pt.size === 2) { const [a, b] = [...pt.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pd) S.zoom(pd / d, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); pd = d; pan(dx / 2, dy / 2); } else if (o[2]) pan(dx, dy); else dreh(dx, dy); });
  el.addEventListener('pointerup', e => { if (down && S.onKabine) { const q = S.treffer(e.clientX, e.clientY); if (q) S.onKabine(q); } down = null; });
  for (const n of ['pointerup', 'pointercancel']) el.addEventListener(n, e => { pt.delete(e.pointerId); pd = 0; });
  el.addEventListener('contextmenu', e => e.preventDefault());
  addEventListener('scroll', () => { seite = performance.now(); }, { passive: true });
  el.addEventListener('wheel', e => {
    const pinch = e.ctrlKey || e.metaKey; if (!pinch && performance.now() - seite < 180) return; // Seite rollt gerade noch aus
    e.preventDefault(); const rad = e.deltaMode === 1 || Math.abs(e.wheelDeltaY) === 120 && Math.abs(e.deltaY) >= 100 && !e.deltaX, y = Math.max(-60, Math.min(60, e.deltaY * (e.deltaMode === 1 ? 20 : 1)));
    if (rad) S.zoom(Math.exp(y * .0022), e.clientX, e.clientY); else if (pinch) S.zoom(Math.exp(y * .011), e.clientX, e.clientY); else if (e.altKey) dreh(-e.deltaX, -e.deltaY); else pan(-e.deltaX, -e.deltaY); }, { passive: false });
  let gs = 1; el.addEventListener('gesturestart', e => { e.preventDefault(); gs = 1; }); el.addEventListener('gesturechange', e => { e.preventDefault(); if (pt.size) return; S.zoom(gs / e.scale, e.clientX, e.clientY); gs = e.scale; }); el.addEventListener('gestureend', e => e.preventDefault());
  el.addEventListener('keydown', e => { const k = { ArrowLeft: [40, 0], ArrowRight: [-40, 0], ArrowUp: [0, 40], ArrowDown: [0, -40] }[e.key]; if (k) { (e.shiftKey ? dreh : pan)(...k); e.preventDefault(); } else if (e.key === '+') S.zoom(.85); else if (e.key === '-') S.zoom(1.18); });
  S.camera = (sim, dt, el2) => {
    if (fly) { fly.t = Math.min(1, fly.t + el2 / 1.4); const u = fly.t * fly.t * (3 - 2 * fly.t), a = fly.a, b = fly.b; S.tg.lerpVectors(a[0], b[0], u); S.r = Math.exp(Math.log(a[1]) + (Math.log(b[1]) - Math.log(a[1])) * u); S.az = a[2] + (b[2] - a[2]) * u; S.el = a[3] + (b[3] - a[3]) * u; if (fly.t >= 1) fly = null; }
    if (S.ty != null && !fly && !S.follow) S.tg.y += (S.ty - S.tg.y) * Math.min(1, el2 * 9);
    if (S.follow) { const q = S.follow, a = S.pos(q, sim, dt, hang), h = q.ang ?? a; if (S.innen) { cam.position.copy(hang); cam.position.y += .35; const y = h + (S.az), p = -S.el * .8 + .1; cam.lookAt(cam.position.x + Math.sin(y) * Math.cos(p), cam.position.y + Math.sin(p), cam.position.z + Math.cos(y) * Math.cos(p)); return; } S.tg.copy(hang); }
    const c = Math.cos(S.el); cam.position.set(S.tg.x + S.r * c * Math.sin(S.az), S.tg.y + S.r * Math.sin(S.el), S.tg.z + S.r * c * Math.cos(S.az)); const gy = hAt(cam.position.x, -cam.position.z) + 3; if (cam.position.y < gy && !S.follow) cam.position.y = gy; cam.lookAt(S.tg); };
  S.draw = () => { const lo = S.follow ? 0 : Math.max(0, Math.min(.85, (S.r - 1200) / 1500)); for (const m of S.lin) { m.visible = lo > .01; m.material.opacity = lo; } S.tree.visible = S.r < 9000; for (const b of S.bld) { const d = cam.position.distanceTo(b.c), o = Math.max(0, Math.min(1, (d - 150) / 170)); b.a.visible = b.b.visible = o > .02; b.w.opacity = b.r.opacity = o; b.w.depthWrite = b.r.depthWrite = o > .9; } R.render(sc, cam); };
  S.size = () => { const w = cv.clientWidth, h = cv.clientHeight; if (w && h) { R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); } };
  const pv = V3(0, 0, 0), scr = () => { pv.project(cam); return [(pv.x + 1) / 2 * cv.clientWidth, (1 - pv.y) / 2 * cv.clientHeight, pv.z < 1]; }; S.project = i => { pv.copy(S.bld[i].c); pv.y += 16; return scr(); };
  S.nah = i => cam.position.distanceTo(S.bld[i].c); S.platz = (i, a, b) => { const e = D[i].g.by.plat, p = at(e, (e.berths[a] + e.berths[b]) / 2); pv.copy(S.st[i].W([p[0] + p[3] * 4.4, p[1] - p[2] * 4.4], .3)); return scr(); };
  S.knoten = (i, n) => { const e = D[i].g.E.find(e => String(e.t) === String(n)), p = e.p.at(-1); pv.copy(S.st[i].W(p, 7.5)); return scr(); };
  S.kab = q => { S.pos(q, S.sim, S.dt, pv); pv.y += 1.9; return scr(); };
}
window.Szene = Szene;
})();
