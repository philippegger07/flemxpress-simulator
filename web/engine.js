/* FlemXpress-Betriebsmodell. Läuft im Browser, im Worker und in Node.
   Zeitschritt-Simulation: jede Kabine, jedes Gleis, jede Gästegruppe einzeln. */
(function (root) {
'use strict';
const STN = ['Flims', 'Foppa', 'Startgels', 'Segnes', 'Nagens Sura', 'Ils Cugns'];
// Sektionen: L = schräge Länge (m), v = Seil (m/s), kW = Betriebsleistung laut Datenbank (null = nicht bekannt)
const SEC = [
  { a: 0, b: 1, L: 1685, dh: 328.8, v: 6, pph: 1500, kW: 454.8 },
  { a: 1, b: 2, L: 1672.8, dh: 190.5, v: 6, pph: 1500, kW: 330.3 },
  { a: 2, b: 3, L: 1449, dh: 478.5, v: 6, pph: 1500, kW: null },
  { a: 3, b: 4, L: 357.8, dh: 92.5, v: 4.2, pph: 1500, kW: 196.6 },
  { a: 3, b: 5, L: 1652, dh: 409.5, v: 6, pph: 700, kW: 281 }
];
const NEXT = []; // NEXT[i][j] = Sektion von i Richtung j
for (let i = 0; i < 6; i++) { NEXT[i] = []; for (let j = 0; j < 6; j++) NEXT[i][j] = i === j ? -1 : first(i, j, -1); }
function first(i, j, from) {
  for (let k = 0; k < 5; k++) { if (k === from) continue; const s = SEC[k], o = s.a === i ? s.b : s.b === i ? s.a : -1; if (o < 0) continue; if (o === j || first(o, j, k) >= 0) return k; }
  return -1;
}
const other = (k, i) => SEC[k].a === i ? SEC[k].b : SEC[k].a;
const grp = d => d <= 2 ? 0 : 1; // Flims: Plätze 1 und 2 für Ziele 1/2, Plätze 3 bis 5 für Ziele 3/4/5
function stationsOn(i, j) { const r = []; while (i !== j) { i = other(NEXT[i][j], i); r.push(i); } return r; }

/* ---------- Gleispläne ----------
   Topologie und Proportionen aus dem Schema der Ropetaxi-Broschüre (Seite 6), Massstab 0,111 m je Bildpunkt,
   abgeleitet aus den drei vermessenen Seilendpunkten in Segnes. */
const PX = 0.111, PITCH = 2.8;
function arc(cx, cy, r, a0, a1, n) { const p = []; for (let i = 0; i <= n; i++) { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; p.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } return p; }
function build(def) {
  const E = def.edges.map((e, i) => {
    const p = e.p.map(q => [q[0] * PX, -q[1] * PX]); const c = [0];
    for (let j = 1; j < p.length; j++) c.push(c[j - 1] + Math.hypot(p[j][0] - p[j - 1][0], p[j][1] - p[j - 1][1]));
    return { i, id: e.id, f: e.f, t: e.t, p, c, L: c[c.length - 1], vmax: e.v || 1, kind: e.k || '', sec: e.sec, only: !!e.only, berths: null };
  });
  const by = {}; E.forEach(e => by[e.id] = e);
  const out = {}, inn = {}; E.forEach(e => { (out[e.f] = out[e.f] || []).push(e); (inn[e.t] = inn[e.t] || []).push(e); });
  // Nächste Kante je Ziel
  const goals = def.goals, nxt = {};
  for (const g in goals) {
    const G = by[goals[g]], d = E.map(() => Infinity), n = E.map(() => null); d[G.i] = 0;
    for (let r = 0; r < E.length; r++) for (const e of E) { if (e === G) continue; for (const f of out[e.t] || []) { if (f.only && f !== G && !f.pass) continue; const w = d[f.i] + f.L / f.vmax; if (w < d[e.i] - 1e-9) { d[e.i] = w; n[e.i] = f; } } }
    nxt[g] = n;
  }
  return { E, by, out, inn, nxt, goals, lanes: def.lanes || [], plat: def.plat, type: def.type, box: def.box };
}
function mid(kink) { // Zwischenstation, A = Talseite links, B = Bergseite rechts, kink in Grad (Bild, positiv = nach unten)
  const c = Math.cos(kink * Math.PI / 180), s = Math.sin(kink * Math.PI / 180), P = [600, 630];
  const R = (x, y) => [P[0] + (x - P[0]) * c - (y - P[1]) * s, P[1] + (x - P[0]) * s + (y - P[1]) * c];
  const up = 600, dn = 659;
  const pt = [[368, 654], [404, 687], [491, 687], [535, 654]];
  return build({ type: 'mid', goals: { exA: 'accA', exB: 'accB', plat: 'plat', park0: 'g0', park1: 'g1' }, plat: 'plat', lanes: ['g0', 'g1'],
    box: [[130, 567], [265, 567], [298, 523], [602, 523], [646, 576], R(770, 578), R(770, 690), R(622, 690), [580, 709], [393, 709], [366, 687], [130, 687]],
    edges: [
      { id: 'decA', f: 'oA', t: 'iA', p: [[130, dn], [268, dn]], k: 'dec', sec: 'A' },
      { id: 'inA', f: 'iA', t: 'a1', p: [[268, dn], [348, dn]] },
      { id: 'b1', f: 'a1', t: 'p0', p: [[348, dn], [368, 654]], v: .6 },
      { id: 'bot', f: 'p0', t: 'p1', p: [[368, 654], [535, 654]] },
      { id: 'plat', f: 'p0', t: 'p1', p: pt, k: 'plat', only: 1 },
      { id: 'b2', f: 'p1', t: 'b0', p: [[535, 654], [550, dn]], v: .6 },
      { id: 'outB', f: 'b0', t: 'lB', p: [[550, dn], R(627, dn)] },
      { id: 'accB', f: 'lB', t: 'oB', p: [R(627, dn), R(765, dn)], k: 'acc', sec: 'B' },
      { id: 'loopR', f: 'b0', t: 't0', p: arc(550, 629.5, 29.5, 90, -90, 10), v: .6 },
      { id: 'decB', f: 'oB2', t: 'iB', p: [R(765, up), R(627, up)], k: 'dec', sec: 'B' },
      { id: 'inB', f: 'iB', t: 'gm', p: [R(627, up), [585, up]] },
      { id: 't1', f: 'gm', t: 't0', p: [[585, up], [550, up]] },
      { id: 'top', f: 't0', t: 'l0', p: [[550, up], [535, 605], [368, 605], [348, up]] },
      { id: 'loopL', f: 'l0', t: 'a1', p: arc(348, 629.5, 29.5, 270, 90, 10), v: .6 },
      { id: 't2', f: 'l0', t: 'g0n', p: [[348, up], [318, up]] },
      { id: 'outA', f: 'g0n', t: 'lA', p: [[318, up], [268, up]] },
      { id: 'accA', f: 'lA', t: 'oA2', p: [[268, up], [130, up]], k: 'acc', sec: 'A' },
      { id: 'gin', f: 'g0n', t: 'gs', p: [[318, up], [300, 590], [293, 572], [300, 553], [320, 543], [350, 543]], v: .6 },
      { id: 'g0', f: 'gs', t: 'ge', p: [[350, 543], [555, 543]], k: 'park', only: 1 },
      { id: 'g1', f: 'gs', t: 'ge', p: [[350, 543], [378, 576], [527, 576], [555, 543]], k: 'park', only: 1 },
      { id: 'gout', f: 'ge', t: 'gm', p: [[555, 543], [585, 543], [603, 553], [610, 572], [603, 592], [585, up]], v: .6 }
    ] });
}
function segnes() { // A = Sektion 3 (unten), B = Sektion 4 (links), C = Sektion 5 (rechts)
  return build({ type: 'branch', goals: { exA: 'accA', exB: 'accB', exC: 'accC', plat: 'plat', park0: 'g0' }, plat: 'plat', lanes: ['g0'],
    box: [[63, 99], [250, 137], [305, 144], [643, 144], [661, 156], [860, 156], [860, 278], [700, 278], [700, 292], [318, 292], [281, 460], [159, 433], [198, 254], [38, 222]],
    edges: [
      { id: 'decA', f: 'oA', t: 'iA', p: [[248, 454], [275, 330]], k: 'dec', sec: 'A' },
      { id: 'inA', f: 'iA', t: 'm1', p: [[275, 330], [288, 270]] },
      { id: 'm12', f: 'm1', t: 'd1', p: [[288, 270], [291, 256]], v: .6 },
      { id: 'low0', f: 'd1', t: 'p0', p: [[291, 256], [300, 244], [318, 239]], v: .6 },
      { id: 'low', f: 'p0', t: 'p1', p: [[318, 239], [627, 239], [662, 245]] },
      { id: 'plat', f: 'p0', t: 'p1', p: [[318, 239], [340, 250], [360, 272], [637, 272], [662, 245]], k: 'plat', only: 1 },
      { id: 'low1', f: 'p1', t: 'k0', p: [[662, 245], [674, 245]] },
      { id: 'outC', f: 'k0', t: 'lC', p: [[674, 245], [727, 245]] },
      { id: 'accC', f: 'lC', t: 'oC', p: [[727, 245], [852, 245]], k: 'acc', sec: 'C' },
      { id: 'loopR', f: 'k0', t: 'u0', p: arc(674, 215.5, 29.5, 90, -90, 10), v: .6 },
      { id: 'decC', f: 'oC2', t: 'iC', p: [[852, 186], [727, 186]], k: 'dec', sec: 'C' },
      { id: 'inC', f: 'iC', t: 'u0', p: [[727, 186], [674, 186]] },
      { id: 'u1', f: 'u0', t: 'gs', p: [[674, 186], [662, 186]] },
      { id: 'top', f: 'gs', t: 'ge', p: [[662, 186], [627, 193], [320, 193], [288, 187], [266, 181]] },
      { id: 'g0', f: 'gs', t: 'ge', p: [[662, 186], [637, 163], [297, 163], [266, 181]], k: 'park', only: 1 },
      { id: 'corner', f: 'd1', t: 'ge', p: [[291, 256], [299, 215], [296, 198], [286, 187], [266, 181]], v: .6 },
      { id: 'w1', f: 'ge', t: 'w0', p: [[266, 181], [212, 171]], v: 1 },
      { id: 'outB', f: 'w0', t: 'lB', p: [[212, 171], [165, 160]] },
      { id: 'accB', f: 'lB', t: 'oB', p: [[165, 160], [43, 134]], k: 'acc', sec: 'B' },
      { id: 'loopL', f: 'w0', t: 'e4', p: [[212, 171], [198, 173], [189, 183], [187, 197], [192, 211], [203, 224], [212, 228]], v: .6 },
      { id: 'decB', f: 'oB2', t: 'iB', p: [[31, 189], [152, 215]], k: 'dec', sec: 'B' },
      { id: 'inB', f: 'iB', t: 'e4', p: [[152, 215], [212, 228]] },
      { id: 'w2', f: 'e4', t: 'x0', p: [[212, 228], [226, 238], [232, 252], [231, 266]], v: .6 },
      { id: 'outA', f: 'x0', t: 'lA', p: [[231, 266], [218, 318]] },
      { id: 'accA', f: 'lA', t: 'oA2', p: [[218, 318], [191, 442]], k: 'acc', sec: 'A' },
      { id: 'loopB', f: 'x0', t: 'm1', p: [[231, 266], [234, 280], [244, 291], [260, 295], [275, 290], [285, 281], [288, 270]], v: .6 }
    ] });
}
function term(n) { // Endstation mit n Ausstiegs- und n Einstiegsplätzen
  const x0 = 447, len = (n + 1.2) * PITCH / PX, x1 = x0 - len, y0 = 173, y1 = 235, cy = 204, r = 31;
  return build({ type: 'term', goals: { exA: 'accA', plat: 'plat', unl: 'unl' }, plat: 'plat', lanes: [],
    box: [[x0 + 130, 142], [x0 + 130, 269], [x1 - 74, 269], [x1 - 74, 142]],
    edges: [
      { id: 'decA', f: 'oA', t: 'iA', p: [[573, y0], [x0, y0]], k: 'dec', sec: 'A' },
      { id: 'unl', f: 'iA', t: 'u1', p: [[x0, y0], [x1, y0]], k: 'unl' },
      { id: 'loop', f: 'u1', t: 'p0', p: arc(x1, cy, r, 270, 90, 12), v: .6 },
      { id: 'plat', f: 'p0', t: 'lA', p: [[x1, y1], [x0, y1]], k: 'plat' },
      { id: 'accA', f: 'lA', t: 'oA2', p: [[x0, y1], [573, y1]], k: 'acc', sec: 'A' }
    ] });
}
// Zuordnung Arm -> Sektion je Station
const ARM = [{ A: 0 }, { A: 0, B: 1 }, { A: 1, B: 2 }, { A: 2, B: 3, C: 4 }, { A: 3 }, { A: 4 }];

const DEFAULTS = {
  seed: 1, tag: 'spitze', gaeste: 1, von: 8, bis: 17,
  kabinen: 108, plaetze: 10, takt: 24, takt5: 51.4, seil: 6, tuer: 30, sofort: false,
  voraus: 0, oeko: false, platz: 4, platzFlims: 5, trennung: true, schutz: true, zoegern: 0, alltag: 0, hilfe: false, platzBerg: 2, symmetrie: 3,
  // Annahmen
  leer: 900, person: 80, a: 0.6, einstieg: 1.2, tuerzeit: 3, mu: 0.03, seilkg: 11.4, eta: 0.85, stopp: 0
};
/* ---------- Nachfrage (Annahme, keine echten Fahrgastzahlen) ----------
   Zeilen: Personen pro Stunde ab Station über den Tag (8 bis 17 Uhr), danach Zielanteile bergwärts/talwärts. */
const TAGE = {
  spitze: { n: 'Spitzentag Winter', f: 1, W: 1 },
  winter: { n: 'Normaler Wintertag', f: .55, W: 1 },
  sommer: { n: 'Sommertag', f: .4, W: 0 }
};
const H = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17];
const PROF = { // Winter, Personen/h
  0: [700, 1150, 1050, 700, 420, 420, 300, 150, 60, 20],
  1: [40, 140, 260, 280, 200, 240, 230, 150, 70, 20],
  2: [30, 160, 330, 350, 240, 300, 280, 180, 90, 30],
  3: [20, 200, 420, 480, 330, 420, 420, 380, 260, 80],
  4: [5, 20, 40, 60, 70, 80, 120, 200, 240, 80],
  5: [2, 10, 20, 40, 60, 60, 80, 100, 60, 10]
};
const PROFS = { // Sommer: Wandern und Bike, talwärts am Nachmittag
  0: [350, 800, 1000, 850, 600, 550, 450, 250, 120, 40],
  1: [20, 60, 100, 120, 120, 130, 130, 100, 60, 20],
  2: [20, 80, 120, 140, 150, 160, 160, 130, 80, 30],
  3: [10, 60, 140, 200, 260, 330, 400, 420, 300, 80],
  4: [2, 20, 60, 100, 140, 180, 240, 260, 180, 40],
  5: [2, 40, 90, 160, 240, 320, 420, 440, 240, 30]
};
const ZIEL = { // Zielgewichte je Start [Flims,Foppa,Startgels,Segnes,Nagens,Cugns] vormittags, nachmittags
  0: [[0, .10, .14, .26, .32, .18], [0, .2, .2, .25, .2, .15]],
  1: [[.05, 0, .27, .28, .28, .12], [.35, 0, .25, .18, .15, .07]],
  2: [[.04, .02, 0, .36, .38, .20], [.3, .06, 0, .28, .25, .11]],
  3: [[.03, .02, .03, 0, .5, .42], [.36, .04, .05, 0, .32, .23]],
  4: [[.3, .05, .1, .4, 0, .15], [.62, .05, .08, .2, 0, .05]],
  5: [[.3, .05, .1, .45, .1, 0], [.62, .05, .08, .2, .05, 0]]
};
const GR = [.2, .35, .2, .15, .06, .04];
function rng(s) { s = (s * 2654435761) >>> 0 || 1; return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function rate(cfg, i, t) { // Personen/s
  const d = TAGE[cfg.tag], P = (d.W ? PROF : PROFS)[i], h = t / 3600 - 8; if (h < 0 || t / 3600 >= cfg.bis) return 0;
  const j = Math.min(9, Math.floor(h)), u = Math.min(1, h - j), a = P[j], b = P[Math.min(9, j + 1)];
  // Mittelwert der Stunde liegt in der Stundenmitte, dazwischen linear
  return (u < .5 ? ((j ? P[j - 1] : a) * (.5 - u) + a * (.5 + u)) : (a * (1.5 - u) + b * (u - .5))) * d.f * cfg.gaeste / 3600;
}
const zielW = (i, t) => { const m = Math.max(0, Math.min(1, (t / 3600 - 11.5) / 2)), Z = ZIEL[i]; return Z[0].map((v, j) => v * (1 - m) + Z[1][j] * m); };
function guests(cfg) {
  const R = rng(cfg.seed * 7919 + 13), L = []; const mean = GR.reduce((s, p, i) => s + p * (i + 1), 0); let id = 0;
  for (let i = 0; i < 6; i++) for (let t = cfg.von * 3600; t < cfg.bis * 3600; t += 10) {
    let lam = rate(cfg, i, t) * 10 / mean; const e = Math.exp(-lam); let p = 1, n = -1; do { n++; p *= R(); } while (p > e);
    while (n-- > 0) { let r = R(), z = 0; while (r > GR[z] && z < 5) r -= GR[z++]; const W = zielW(i, t); let q = R() * W.reduce((a, b) => a + b, 0), j = 0; while (j < 5 && q > W[j]) q -= W[j++]; if (j === i) continue; L.push({ id: id++, o: i, d: j, n: z + 1, t: t + R() * 10, tb: -1, ta: -1 }); }
  }
  return L.sort((a, b) => a.t - b.t);
}

/* ---------- Störfälle ----------
   dauer in Sekunden [von, bis], rate = Fälle pro Stunde bei alltag 1. Häufigkeit und Dauer sind Annahmen. */
const FAELLE = { // schwer = legt Teile der Bahn still; tag = Fälle pro Betriebstag
  einstieg: { n: 'Einsteigen dauert lange', dauer: [90, 150], tag: 54, st: 0 },
  falsch: { n: 'Falsche Tür, Kabine fährt leer', dauer: [35, 60], tag: 36, st: 0 },
  tuer: { n: 'Tür schliesst nicht', dauer: [180, 420], tag: 6, st: 3 },
  gruppe: { n: 'Reisecar kommt an', dauer: [0, 0], tag: 3, st: 0 },
  kabine: { n: 'Kabine bleibt im Gleis stehen', dauer: [120, 420], tag: 4, st: 3 },
  notstopp: { n: 'Seil stoppt wegen Sensor', dauer: [90, 480], tag: 4, k: 2 },
  wind: { n: 'Wind, Seil fährt halb so schnell', dauer: [1800, 5400], tag: .15, k: 4, f: .5 },
  weiche: { n: 'Weiche klemmt', dauer: [600, 1500], tag: .1, st: 3, schwer: 1 },
  leit: { n: 'Leitsystem fällt aus', dauer: [300, 900], tag: .05, st: 3, schwer: 1 },
  sperre: { n: 'Sturm, Sektion 5 geht zu', dauer: [2700, 7200], tag: .1, ks: [4], schwer: 1 },
  lawine: { n: 'Lawinengefahr, Sektionen 3 bis 5 zu', dauer: [3600, 7200], tag: .04, ks: [2, 3, 4], schwer: 1 },
  antrieb: { n: 'Antrieb defekt, Sektion 1 kriecht', dauer: [3600, 7200], tag: .02, k: 0, f: .35, schwer: 1 },
  strom: { n: 'Stromausfall, alles steht', dauer: [600, 1800], tag: .01, st: 3, schwer: 1 },
  bergung: { n: 'Seil steht 90 Minuten', dauer: [5400, 5400], tag: .02, k: 2, schwer: 1 },
  kontakt: { n: 'Kabinen berühren sich', dauer: [5400, 5400], tag: .01, st: 3, schwer: 1 },
  ansturm: { n: 'Schlechtwetter, alle wollen ins Tal', dauer: [0, 0], tag: .03, st: 3, schwer: 1 },
  ausfall: { n: '25 Kabinen fallen aus', dauer: [0, 0], tag: .03, st: 0, schwer: 1 }
};
const GRUND = ['Kabine vorne: Gäste steigen ein oder aus', 'Takt: Abstand am Seil abwarten', 'Ausgleich: gleich viele Kabinen berg- und talwärts', 'Weiche ist von anderer Kabine belegt', 'Seil steht', 'Störfall vorne', 'Kabine vorne fährt gerade an'];

class Sim {
  constructor(cfg) {
    const c = this.c = Object.assign({}, DEFAULTS, cfg); this.t = c.von * 3600; this.t0 = this.t; this.dt = 0.5; this.n = 0;
    const kink = [0, -10.7, 13.4];
    this.S = STN.map((nm, i) => {
      const g = i === 1 || i === 2 ? mid(kink[i]) : i === 3 ? segnes() : term(i === 0 ? c.platzFlims : c.platzBerg);
      const s = { i, nm, g, V: g.E.map(() => []), lock: {}, last: {}, q: [], arm: ARM[i], secArm: {}, wait: 0 };
      for (const a in ARM[i]) { s.secArm[ARM[i][a]] = a; s.last[a] = -1e9; }
      const pe = g.by.plat, nb = i === 0 ? c.platzFlims : i > 3 ? c.platzBerg : c.platz; s.nb = nb;
      if (i > 0 && i < 4) { // Bahnsteigplätze auf dem geraden Stück, vorderster zuerst
        const a = pe.c[pe.c.length - 3], b = pe.c[pe.c.length - 2];
        if (i === 3) { const X = [576, 551, 425, 400, 526, 501, 476, 451].map(x => a + (x - 360) * PX); pe.berths = X.slice(0, nb).sort((x, y) => y - x); }
        else { const m = (a + b) / 2, B = []; for (let j = 0; j < nb; j++) B.push(m + ((nb - 1) / 2 - j) * PITCH); pe.berths = B; }
      } else { const B = []; for (let j = 0; j < nb; j++) B.push(pe.L - 1.6 - j * PITCH); pe.berths = B; const u = g.by.unl, U = []; for (let j = 0; j < nb; j++) U.push(u.L - 1.2 - j * PITCH); u.berths = U; }
      s.cap = g.type === 'term' ? nb + 1 : 0; g.lanes.forEach(l => { const e = g.by[l]; e.cap = Math.floor((e.L - 3.5) / PITCH) + 1; s.cap += e.cap; });
      return s;
    });
    this.R = SEC.map((s, k) => { // Seil je Sektion, zwei Richtungen
      const vmax = Math.min(c.seil, 7) * s.v / 6; const r = { k, L: s.L - 25, v: vmax, vn: vmax, up: [], dn: [], stop: 0, stopSum: 0, h: k === 4 ? c.takt5 : c.takt, kWh: 0, nUp: 0, nDn: 0, pUp: 0, pDn: 0, kW: 0 }; return r; });
    this.calib();
    this.cab = []; this.G = guests(c); this.gi = 0; this.done = []; this.ev = []; this.pend = SEC.map(() => ({ up: 0, dn: 0 }));
    this.km = 0; this.kmLeer = 0; this.pkm = 0; this.aboard = 0; this.waitN = 0; this.jam = 0; this.hist = []; this.rz = rng(c.seed * 31 + 5); this.ereig = []; this.blk = { n: 0, s: 0, wo: [0, 0, 0, 0, 0, 0], grund: [0, 0, 0, 0, 0, 0, 0], gs: [0, 0, 0, 0, 0, 0, 0] }; this.faelle = []; this.offenF = []; this.rf = rng(c.seed * 97 + 3); this.place();
  }
  calib() { // Grundwiderstand je Sektion so, dass Nennbetrieb die Datenbank-Leistung ergibt
    const c = this.c, F = SEC.map((s, k) => {
      if (s.kW == null) return null; const n = s.pph / 3600 / 10, T = s.L / s.v, m = 2 * s.L * c.seilkg + 2 * n * T * c.leer + n * T * 10 * c.person;
      const lift = s.pph / 3600 * c.person * 9.81 * s.dh; return Math.max(0, (s.kW * 1000 * c.eta - lift) / s.v - c.mu * 9.81 * m); });
    const m = (F[0] + F[1]) / 2; this.F0 = F.map(f => f == null ? m : f);
  }
  place() {
    const c = this.c; let id = 0; const mk = () => { const q = { id: id++, pax: [], n: 0, stops: [], st: -1, sec: -1, e: null, s: 0, v: 0, goal: '', mode: 'park', open: 0, dock: false, dest: -1, x: 0 }; this.cab.push(q); return q; };
    let left = c.kabinen; const put = (S, eid, n) => { const e = S.g.by[eid]; for (let j = 0; j < n && left > 0; j++) { const q = mk(); q.st = S.i; q.e = e; q.goal = eid === 'plat' ? 'plat' : 'park' + S.g.lanes.indexOf(eid); q.dest = S.i; q.s = eid === 'plat' ? e.berths[j] : e.L - .5 - j * PITCH; q.dock = eid === 'plat'; q.phase = 1; q.tf = -1; q.ready = this.t; if (S.i === 0) q.grp = j < 2 ? 0 : 1; S.V[e.i].push(q); left--; } };
    this.S.forEach(S => put(S, 'plat', S.g.type === 'term' ? S.nb : 1));
    const res = Math.max(0, left - 14); // einige Garagenplätze bleiben frei
    let lanes = []; this.S.forEach(S => S.g.lanes.forEach(l => lanes.push([S, l, S.g.by[l].cap - 1]))); const tot = lanes.reduce((a, l) => a + l[2], 0), sh = Math.min(1, res / tot);
    lanes.forEach(l => put(l[0], l[1], Math.floor(l[2] * sh)));
    // Rest fährt zu Betriebsbeginn leer im Umlauf, gleichmässig in beide Richtungen
    const TL = SEC.reduce((a, s) => a + s.L / s.v, 0); const N = left; let cnt = 0;
    for (let k = 0; k < 5 && left > 0; k++) { const m = Math.min(left, k === 4 ? left : 2 * Math.round(N * SEC[k].L / SEC[k].v / TL / 2)); for (let j = 0; j < m; j++) { const q = mk(), up = j % 2 === 0; left--; q.sec = k; q.up = up; q.mode = 'rope'; q.x = this.R[k].L * (Math.floor(j / 2) + .5) / Math.ceil(m / 2); q.dest = up ? (k < 3 ? 3 + j / 2 % 3 : SEC[k].b) : (k < 3 ? (j >> 1) % (k + 1) : (j >> 1) % 4); this.R[k][up ? 'up' : 'dn'].push(q); this.addPend(q, up ? SEC[k].b : SEC[k].a, 1); cnt++; } }
    this.R.forEach(r => { r.up.sort((a, b) => b.x - a.x); r.dn.sort((a, b) => b.x - a.x); });
  }
  addPend(q, from, s) { let i = from; const d = q.dest; while (i !== d) { const k = NEXT[i][d]; this.pend[k][SEC[k].a === i ? 'up' : 'dn'] += s; i = other(k, i); } }
  setDest(q, d) { const at = q.st >= 0 ? q.st : (q.up ? SEC[q.sec].b : SEC[q.sec].a); if (q.dest >= 0) this.addPend(q, at, -1); q.dest = d; this.addPend(q, at, 1); }
  eta(i, k) { let T = 0, a = i; const S = SEC[k]; const d = this.dist(i, S.a) < this.dist(i, S.b) ? S.a : S.b; while (a !== d) { const n = NEXT[a][d]; T += SEC[n].L / this.R[n].v + 50; a = other(n, a); } return T; }
  dist(i, j) { let T = 0; while (i !== j) { const k = NEXT[i][j]; T += SEC[k].L / SEC[k].v + 50; i = other(k, i); } return T; }
  // Darf eine Kabine jetzt von i nach d losfahren, ohne unterwegs Stau vor der Einkupplung zu erzeugen?
  admit(i, d) {
    if (this.zu(i, d)) return null; if (!this.c.schutz) return [];
    let a = i, T = 20; const ins = []; if (this.S[other(NEXT[i][d], i)].mov > 11 && this.S[i].mov < 9) return null;
    while (a !== d) { const k = NEXT[a][d], u = SEC[k].a === a ? 0 : 1, R = this.R[k], L = this.plan[k][u]; let f = 0; for (const x of L) { if (x > T) break; f = Math.max(f, x) + R.h; } if (f - T > (a === i ? 1.7 : 2.5) * R.h) return null; ins.push([k, u, T]); T += SEC[k].L / R.v + 50; a = other(k, a); }
    return ins; }
  /* Leerkabinen: nicht losschicken, wenn unterwegs viele Gäste in die gleiche Richtung warten und den Platz am Seil brauchen */
  admitL(i, d) { let a = i; while (a !== d) { const k = NEXT[a][d]; if (a > 0 && this.S[a].wait > 40) { let n = 0; for (const g of this.S[a].q) if (NEXT[a][g.d] === k) n += g.n; if (n > 40) return null; } a = other(k, a); } return this.admit(i, d); }
  book(i, d) { const x = this.admit(i, d); if (x) for (const [k, u, T] of x) { const L = this.plan[k][u]; let j = L.length; while (j > 0 && L[j - 1] > T) j--; L.splice(j, 0, T); } }
  mkplan() { // erwartete Ankunft jeder Kabine an jeder Einkupplung, die noch vor ihr liegt
    const P = this.plan = SEC.map(() => [[], []]);
    for (const q of this.cab) { if (q.dest < 0) continue; let a, T; if (q.st >= 0) { a = q.st; T = 20; } else { a = q.up ? SEC[q.sec].b : SEC[q.sec].a; T = (this.R[q.sec].L - q.x) / this.R[q.sec].v + 50; }
      while (a !== q.dest) { const k = NEXT[a][q.dest]; P[k][SEC[k].a === a ? 0 : 1].push(T); T += SEC[k].L / this.R[k].v + 50; a = other(k, a); } }
    for (const p of P) for (const L of p) L.sort((x, y) => x - y); }
  go(q, d) { const S = this.S[q.st]; this.book(q.st, d); this.setDest(q, d); q.mode = 'drive'; q.dock = false; q.open = 0; q.goal = 'ex' + S.secArm[NEXT[q.st][d]]; q.tl = this.t; }
  park(q) { const S = this.S[q.st]; let best = -1, f = 0; S.g.lanes.forEach((l, j) => { const e = S.g.by[l]; let n = 0; for (const o of this.cab) if (o.st === q.st && o.goal === 'park' + j) n++; if (e.cap - n > f) { f = e.cap - n; best = j; } }); if (best < 0) return false; q.goal = 'park' + best; q.mode = 'park'; q.dock = false; q.open = 0; return true; }
  arrive(q, k, up) { // Kabine wird ausgekuppelt
    const i = up ? SEC[k].b : SEC[k].a, S = this.S[i], a = S.secArm[k], e = S.g.by['dec' + a]; q.sec = -1; q.st = i; q.cmd = undefined; q.creep = 0; q.grp = undefined; q.e = e; q.s = 0; q.v = this.R[k].v; S.V[e.i].push(q); q.mode = 'drive'; q.dock = false; q.open = 0; q.why = '';
    if (q.dest !== i && q.dest >= 0 && S.g.type !== 'term' && this.zu(i, q.dest)) { for (const g of q.pax) if (g.d !== i) { g.ziel = g.d; g.d = i; } q.stops = q.n ? [i] : []; this.setDest(q, i); } // Weiterfahrt gesperrt: alle aussteigen
    if (S.g.type === 'term') { q.goal = q.n ? 'unl' : 'plat'; if (!q.n) q.mode = 'idle'; return; }
    const stop = q.pax.some(g => g.d === i);
    if (stop) q.goal = 'plat';
    else if (q.dest === i) { q.mode = 'idle'; if (S.wait > 0 && this.toPlat(S) < S.nb + 1) q.goal = 'plat'; else if (!this.park(q)) { this.away(q); } }
    else q.goal = 'ex' + S.secArm[NEXT[i][q.dest]];
  }
  toPlat(S) { let n = 0; for (const q of this.cab) if (q.st === S.i && q.goal === 'plat') n++; return n; }
  pick(i) { // Ziel für überzählige leere Kabinen: Bedarf, freie Plätze, kein Umweg durch volle Stationen
    let b = -1, s = -1e9; for (let j = 0; j < 6; j++) if (j !== i) { let r = this.need[j] * 3 + Math.min(4, this.free[j]) - this.dist(i, j) / 200; if (!this.admitL(i, j)) r -= 100; for (const a of stationsOn(i, j)) r -= 12 * Math.max(0, this.S[a].mov - 12); if (r > s) { s = r; b = j; } } return b; }
  away(q) { this.go(q, this.pick(q.st)); }
  /* Störfall auslösen. Findet sich noch keine passende Kabine, wird bis 15 Minuten lang weiter gesucht. */
  fall(typ, o = {}) { const F = FAELLE[typ], D = o.dauer ?? F.dauer[0] + (F.dauer[1] - F.dauer[0]) * this.rf(); const f = { typ, n: F.n, t0: this.t, t: -1, bis: -1, D, st: o.st ?? F.st ?? -1, k: o.k ?? F.k ?? -1, q: null, auto: !!o.auto }; this.faelle.push(f); if (!this.fallAn(f)) this.offenF.push(f); return f; }
  fallAn(f) {
    const t = this.t, S = this.S[f.st]; let q = null; const an = () => { f.t = t; f.bis = t + f.D; return true; };
    if (f.typ === 'gruppe') { for (let n = 60, i = 0; n > 0; i++) { const m = Math.min(n, 5 + i % 4); n -= m; S.q.push({ id: 1e6 + this.faelle.length * 100 + i, o: f.st, d: f.st === 3 ? 0 : 3, n: m, t, tb: -1, ta: -1 }); S.wait += m; this.waitN += m; this.extra = (this.extra || 0) + m; } return an(); }
    if (f.typ === 'ansturm') { for (const [i, N] of [[3, 250], [4, 80], [5, 120]]) for (let n = N, j = 0; n > 0; j++) { const m = Math.min(n, 1 + j % 5); n -= m; S.x = 0; const Z = this.S[i]; Z.q.push({ id: 2e6 + this.faelle.length * 1000 + i * 100 + j, o: i, d: 0, n: m, t, tb: -1, ta: -1 }); Z.wait += m; this.waitN += m; this.extra = (this.extra || 0) + m; } return an(); }
    if (f.typ === 'ausfall') { const L = this.cab.filter(q => q.st >= 0 && !q.n && q.v < .05 && (q.mode === 'park' || q.dock && q.phase === 1 && q.mode !== 'board')); let n = f.rest ?? 25; for (const x of L) { if (n <= 0) break; this.raus(x); n--; } f.rest = n; return n <= 0 && an(); }
    const F = FAELLE[f.typ];
    if (F.ks) { const frei = new Set(this.cab.filter(q => q.st >= 0)); for (const k of F.ks) { this.R[k].zu = t + f.D; this.R[k].frei = frei; } f.k = F.ks[0]; return an(); }
    if (F.f) { const R = this.R[f.k]; R.wind = t + f.D; R.wf = F.f; return an(); }
    if (f.typ === 'strom' || f.typ === 'kontakt') { this.R.forEach((R, k) => { if (f.typ === 'strom' || SEC[k].a === f.st || SEC[k].b === f.st) { R.not = t + f.D; } }); this.S.forEach(Z => { if (f.typ === 'strom' || Z === S) Z.halt = t + f.D; }); return an(); }
    if (f.typ === 'leit') { this.leit = t + f.D; return an(); }
    if (f.typ === 'weiche') { const n = S.g.type === 'term' ? Object.keys(S.g.inn)[0] : (S.nutz || []).length ? S.nutz[S.nutz.length - 1] : null; if (n === null || S.lock[n] && !S.lock[n].ghost) return false; S.lock[n] = { ghost: t + f.D, st: S.i, id: -1, hold: t + f.D, fall: f }; f.knoten = n; return an(); }
    if (f.k >= 0) { const R = this.R[f.k]; R.not = t + f.D; return an(); }
    if (f.typ === 'kabine') { for (const e of S.g.E) if (!e.kind && !e.berths) for (const x of S.V[e.i]) if (x.n && !x.dock && !(x.hold > t) && x.s > .3 && (!q || x.v > q.v)) q = x; }
    else for (const Z of f.typ === 'falsch' && !f.auto ? this.S : [S]) if (!q) for (const x of Z.V[Z.g.by.plat.i]) if (x.dock && x.phase === 1 && !(x.hold > t) && (f.typ === 'falsch' ? !x.n && x.cmd === undefined && (S.wait > 0 || !f.auto) : x.mode === 'board' && x.n)) { q = x; f.st = Z.i; }
    if (!q) return false; f.q = q; q.hold = t + f.D; q.fall = f; if (f.typ === 'falsch') q.leerweg = 1; return an(); }
  raus(q) { const S = this.S[q.st], V = S.V[q.e.i]; V.splice(V.indexOf(q), 1); for (const n in S.lock) if (S.lock[n] === q) S.lock[n] = null; if (q.dest >= 0) this.addPend(q, S.i, -1); if (q.n) { for (const g of q.pax) { const d = g.ziel ?? g.d; if (d === S.i) { g.ta = this.t; this.done.push(g); this.aboard -= g.n; continue; } S.q.unshift({ id: g.id, o: S.i, d, n: g.n, t: this.t, tb: -1, ta: -1 }); g.ta = this.t; this.done.push(g); S.wait += g.n; this.waitN += g.n; this.aboard -= g.n; this.extra = (this.extra || 0) + g.n; } q.pax = []; q.n = 0; } q.weg = true; this.cab.splice(this.cab.indexOf(q), 1); this.weg = (this.weg || 0) + 1; }
  /* Verklemmung von Hand lösen: Steht ein Seil 20 Minuten im Rückstau, nimmt das Personal alle 2 Minuten eine Kabine aus den verstopften Wendeschlaufen, leere zuerst. */
  hand() { for (const r of this.R) if (r.stop && r.ev.st >= 0 && r.ev.d > 1200 && this.t - (r.ha || 0) > 120) { r.ha = this.t; const S = this.S[r.ev.st]; let L = []; const innen = e => !e.kind && !/^(in|out|plat)/.test(e.id); for (const e of S.g.E) if (e.kind !== 'park' && e.kind !== 'acc') for (const q of S.V[e.i]) if (!(q.hold > this.t)) L.push(q); { const I = L.filter(q => innen(q.e)), W = I.filter(q => /^loop|^w2|^b2/.test(q.e.id)); if (W.length) L = W; else if (I.length) L = I; } const q = L.find(q => !q.n && !q.dock) || L.find(q => !q.n) || L.find(q => !q.dock) || L[0]; if (q) { this.raus(q); this.handN = (this.handN || 0) + 1; } } }
  zu(i, d) { let a = i; while (a !== d) { const k = NEXT[a][d]; if (this.R[k].zu > this.t) return true; a = other(k, a); } return false; }
  /* Worauf wartet diese Kabine? Geht die Reihe nach vorne durch bis zur Ursache. */
  ursache(q) { let x = q, n = 0; const seen = new Set(); while (x && !seen.has(x)) { seen.add(x); if (x.hold > this.t) return { g: 5, n, x }; if (x.dock) return { g: 0, n, x }; if (x.why === 'vor' && x.vor) { x = x.vor; n++; continue; } if (x.why === 'takt') return { g: 1, n, x }; if (x.why === 'sym') return { g: 2, n, x }; if (x.why === 'weiche') return { g: x.vor && x.vor.ghost ? 5 : 3, n, x: x.vor || x }; if (x.why === 'leit') return { g: 5, n, x }; if (x.why === 'seil' || x.why === 'zu') return { g: 4, n, x }; return { g: 6, n, x }; } return { g: 3, n, x: q }; }
  step() {
    const c = this.c, t = this.t += this.dt; this.n++;
    while (this.gi < this.G.length && this.G[this.gi].t <= t) { const g = this.G[this.gi++]; const S = this.S[g.o]; S.q.push(g); S.wait += g.n; this.waitN += g.n; }
    if (this.offenF.length && this.n % 4 === 0) this.offenF = this.offenF.filter(f => !this.fallAn(f) && t - f.t0 < 900);
    if (c.hilfe && this.n % 20 === 0) this.hand();
    if (c.alltag && this.n % 20 === 0 && t < c.bis * 3600) for (const typ in FAELLE) { const F = FAELLE[typ]; if (this.rf() < F.tag * c.alltag * 10 / 32400) { if (F.k !== undefined || F.ks || F.schwer) this.fall(typ, { k: typ === 'notstopp' || typ === 'bergung' ? Math.floor(this.rf() * 5) : F.k, st: typ === 'weiche' || typ === 'kontakt' ? 1 + Math.floor(this.rf() * 3) : F.st, auto: 1 }); else { let z = this.rf() * this.S.reduce((a, S) => a + S.wait + 1, 0), i = 0; while (i < 5 && z > this.S[i].wait + 1) z -= this.S[i++].wait + 1; if (typ === 'kabine') i = 1 + Math.floor(this.rf() * 3); if (typ === 'gruppe') i = 0; this.fall(typ, { st: i, auto: 1 }); } } }
    if (this.n % 10 === 1) this.dispatch();
    for (const r of this.R) this.rope(r);
    for (const S of this.S) this.station(S);
    if (this.n % 600 === 0) this.log();
  }
  rope(r) {
    const dt = this.dt, c = this.c, k = r.k; let blocked = false, bst = -1;
    for (const d of ['up', 'dn']) { const q = r[d][0]; if (q && q.x + r.v * dt >= r.L) { const S = this.S[d === 'up' ? SEC[k].b : SEC[k].a], e = S.g.by['dec' + S.secArm[k]], V = S.V[e.i], l = V[V.length - 1]; if (l && l.s < 5.5) { blocked = true; bst = S.i; } } }
    if (r.not > this.t) { blocked = true; bst = -1; }
    if (blocked) { if (!r.stop || r.ev.st !== bst) { r.ev = { t: this.t, k, d: 0, st: bst }; } r.ev.d += dt; if (r.ev.d === 10) this.ereig.push(r.ev); r.stop = 1; r.stopSum += dt; r.kW = 0; return; } r.stop = 0;
    if (r.wind) { if (r.wind > this.t) r.v = r.vn * r.wf; else { r.wind = 0; r.v = r.vn; } }
    if (c.oeko && !r.wind && this.n % 20 === 0) { // Seiltempo folgt der Last: voll bei Andrang, sonst gedrosselt, leer fast stehend
      const z = SEC[k], load = r.up.length + r.dn.length + this.pend[k].up + this.pend[k].dn, D = this.S.reduce((a, x) => a + (x.D || 0), 0);
      const f = load === 0 ? .3 : D > 14 ? 1 : D < 7 ? .8 : r.f || .8; r.f = f; r.v += Math.max(-.5, Math.min(.5, r.vn * f - r.v)); }
    const dx = r.v * dt; let mu = 0, m = 0, nu = r.up.length, nd = r.dn.length;
    for (const q of r.up) { q.x += dx; mu += q.n; m += q.n; } for (const q of r.dn) { q.x += dx; mu -= q.n; m += q.n; }
    this.km += (nu + nd) * dx / 1000; for (const q of r.up) if (!q.n) this.kmLeer += dx / 1000; for (const q of r.dn) if (!q.n) this.kmLeer += dx / 1000; this.pkm += m * dx / 1000;
    const s = SEC[k], M = 2 * s.L * c.seilkg + (nu + nd) * c.leer + m * c.person, F = this.F0[k] + c.mu * 9.81 * M + 9.81 * s.dh / s.L * ((nu - nd) * c.leer + mu * c.person), P = F * r.v; r.kW = (P > 0 ? P / c.eta : P * c.eta) / 1000; r.kWh += r.kW * dt / 3600;
    while (r.up[0] && r.up[0].x >= r.L) this.arrive(r.up.shift(), k, true); while (r.dn[0] && r.dn[0].x >= r.L) this.arrive(r.dn.shift(), k, false);
  }
  station(S) {
    if (S.halt > this.t) { for (const V of S.V) for (const q of V) q.v = 0; return; }
    const g = S.g, dt = this.dt, c = this.c;
    // Weichen freigeben
    for (const n in S.lock) { const q = S.lock[n]; if (q && q.ghost) { if (q.ghost < this.t) S.lock[n] = null; continue; } if (q && (q.st !== S.i || q.clr !== n && !this.ahead(S, q, n))) { S.lock[n] = null; } }
    for (const e of g.E) {
      const V = S.V[e.i];
      for (let j = 0; j < V.length; j++) {
        const q = V[j]; if (q.hold > this.t && !q.dock) { q.v = 0; q.bl = 0; continue; } if (q.dock) { q.v = 0; q.bl = 0; this.dwell(S, q, e, j); continue; }
        if (q.n && q.v < .03) { q.bl = (q.bl || 0) + dt; if (q.bl >= 10) { const B = this.blk, l = V[j - 1], g3 = this.ursache(q).g; if (q.bl === 10) { B.n++; B.s += 10; B.wo[S.i]++; B.grund[g3]++; B.gs[g3] += 10; } else { B.s += dt; B.gs[g3] += dt; } } } else q.bl = 0;
        // freie Strecke bis Hindernis oder Haltepunkt
        let d = 1e9, vm = e.vmax; const goalE = g.by[g.goals[q.goal]];
        q.why = ''; if (j > 0) { d = V[j - 1].s - q.s - PITCH; q.why = 'vor'; q.vor = V[j - 1]; }
        if (e === goalE && e.kind !== 'acc') {
          const l = j > 0 ? V[j - 1].s - PITCH + .02 : 1e9; let tgt = -1;
          if (e.berths) { const Bk = this.allowed(S, q, e); for (const b of Bk) if (b <= l && b >= q.s - .05) { tgt = b; break; } if (tgt < 0) tgt = Math.min(l, S.i === 0 && c.trennung && e.kind === 'plat' ? Math.max(q.s, Bk[0]) : Bk[Bk.length - 1] - PITCH); if (tgt >= 0 && Math.abs(q.s - tgt) < .06 && Bk.some(b => Math.abs(b - tgt) < .03)) { q.dock = true; q.s = tgt; q.v = 0; q.open = this.t; if (q.creep) { q.creep = 0; q.phase = 1; } else q.phase = 0; continue; } }
          else tgt = Math.min(l, e.L - .5);
          d = Math.min(d, tgt - q.s);
        } else {
          // vorausschauen
          let D = e.L - q.s, cur = e, h = 0;
          while (D < 7 && h++ < 6) {
            const nx = cur === goalE ? null : this.nextE(S, q, cur); const node = cur.t;
            if (!nx) { if (cur.kind !== 'acc') d = Math.min(d, D - .3); break; }
            if (nx.kind === 'acc' && !this.launchOk(S, nx.sec, q)) { if (D - .2 < d) { d = D - .2; q.why = this.lw; } break; }
            if (g.inn[node].length > 1) { const L = S.lock[node]; if (L && L !== q) { if (D - 1.6 < d) { d = D - 1.6; q.why = 'weiche'; q.vor = L; } break; } if (!L) { if (D < 2.6) { S.lock[node] = q; if (S.nutz) { S.nutz.push(node); if (S.nutz.length > 9) S.nutz.shift(); } else S.nutz = [node]; } } }
            for (const f of g.out[node]) { const W = S.V[f.i], l = W[W.length - 1]; if (l && l !== q && (f === nx || l.s < 2.5) && D + l.s - PITCH < d) { d = D + l.s - PITCH; q.why = 'vor'; q.vor = l; } }
            D += nx.L; cur = nx;
          }
        }
        d = Math.max(0, d);
        if (e.kind === 'dec' && d > 6) { const vr = this.R[S.arm[e.sec]].vn, aa = (vr * vr - 1) / (2 * (e.L - .5)); q.v = Math.max(1, Math.sqrt(Math.max(1, vr * vr - 2 * aa * q.s))); }
        else if (e.kind === 'acc') { const vr = this.R[S.arm[e.sec]].v, aa = (vr * vr - 1) / (2 * (e.L - .5)); q.v = Math.max(1, Math.sqrt(1 + 2 * aa * q.s)); }
        else q.v = Math.min(vm, q.v + c.a * dt, Math.sqrt(2 * c.a * d) + .02);
        let ds = Math.min(q.v * dt, e.kind === 'acc' ? 1e9 : d); q.s += ds; if (ds < 1e-4) q.v = 0;
        // Kantenwechsel
        let ce = e; let moved = false;
        while (q.s >= ce.L - 1e-9) {
          if (ce.kind === 'acc') { const k = S.arm[ce.sec], up = SEC[k].a === S.i, r = this.R[k]; V.splice(V.indexOf(q), 1); this.addPend(q, S.i, -1); q.st = -1; q.e = null; q.sec = k; q.up = up; q.x = q.s - ce.L; q.mode = 'rope'; const nx = other(k, S.i); this.addPend(q, nx, 1); r[up ? 'up' : 'dn'].push(q); if (up) { r.nUp++; r.pUp += q.n; } else { r.nDn++; r.pDn += q.n; } moved = true; break; }
          const nx = ce === goalE ? null : this.nextE(S, q, ce); if (!nx) { q.s = ce.L; break; }
          if (nx.kind === 'acc') S.last[nx.sec] = this.t;
          q.s -= ce.L; S.V[ce.i].splice(S.V[ce.i].indexOf(q), 1); S.V[nx.i].push(q); q.clr = ce.t; ce = nx; q.e = nx; moved = true;
        }
        if (moved) { j--; } if (q.clr && q.s > PITCH) q.clr = null;
      }
    }
    if (g.lanes.length) for (const l of g.lanes) { }
  }
  nextE(S, q, cur) { // Bahnsteig voll: Extrarunde über die Wendeschlaufen statt die Einfahrt zu blockieren
    const f = S.g.nxt[q.goal][cur.i]; if (f && f.kind === 'plat' && S.g.type !== 'term' && this.c.schutz) { const V = S.V[f.i], l = V[V.length - 1]; if (l && l.s < 3.4 || V.length > S.nb + 1) return S.g.out[cur.t].find(e => e !== f); } return f; }
  ahead(S, q, n) { // liegt Weiche n noch vor q?
    if (q.st !== S.i || !q.e) return false; let e = q.e, D = e.L - q.s, h = 0; const G = S.g.by[S.g.goals[q.goal]]; while (e && h++ < 6 && D < 4) { if (e.t === n) return true; if (e === G) return false; e = this.nextE(S, q, e); if (e) D += e.L; } return false; }
  launchOk(S, a, q) { const k = S.arm[a], r = this.R[k]; if (this.leit > this.t) { this.lw = 'leit'; return false; } if (r.zu > this.t && !r.frei.has(q)) { this.lw = 'zu'; return false; } if (r.stop) { this.lw = 'seil'; return false; } if (this.t - S.last[a] < r.h * (r.vn / r.v) - .25) { this.lw = 'takt'; return false; } this.lw = 'sym'; const up = SEC[k].a === S.i, bal = (r.up.length - r.dn.length) * (up ? 1 : -1); if (bal >= this.c.symmetrie) { r.sym = this.t; r.symUp = up; if (!this.c.schutz || S.mov < 14 || bal >= this.c.symmetrie + 3) return false; if (S.V[S.g.by['acc' + a].i].length === 0) this.symEx = (this.symEx || 0) + 1; } return true; }
  board(S, q) { // Gäste zusteigen lassen
    const c = this.c; let n = 0; if (!S.q.length) return 0;
    for (let j = 0; j < S.q.length; j++) {
      const g = S.q[j]; if (q.n + g.n > c.plaetze) continue;
      if (this.R.some(r => r.zu > this.t) && this.zu(S.i, g.d)) continue; // Ziel gesperrt
      if (S.i === 0 && c.trennung && grp(g.d) !== q.grp) continue; // falscher Einstiegsplatz
      if (q.stops.length) { if (q.stops[0] !== g.d) continue; } // eine Gondel, ein Ziel
      else if ((S.mov < 10 || S.g.type !== 'term') && !this.admit(S.i, g.d)) continue;
      if (!q.stops.includes(g.d)) { q.stops.push(g.d); q.stops.sort((a, b) => this.dist(S.i, a) - this.dist(S.i, b)); }
      S.q.splice(j--, 1); g.tb = this.t; q.pax.push(g); q.n += g.n; n += g.n; S.wait -= g.n; this.waitN -= g.n; this.aboard += g.n; if (q.n >= c.plaetze) break;
    }
    return n;
  }
  dwell(S, q, e, j) {
    const c = this.c, t = this.t; if (q.hold > t || this.leit > t) return; if (q.leerweg) { q.leerweg = 0; if (!q.n) { this.go(q, S.i === 0 ? 1 + 2 * (q.grp || 0) : 0); return; } }
    if (q.phase === 0) { // Aussteigen
      const out = q.pax.filter(g => g.d === S.i || S.g.type === 'term'); if (!q.k0) q.k0 = t; const T = c.tuerzeit + out.reduce((a, g) => a + g.n, 0) * c.einstieg;
      if (out.length && t - q.open < T) return;
      for (const g of out) { g.ta = t; this.done.push(g); q.n -= g.n; this.aboard -= g.n; if (g.ziel !== undefined) { S.q.push({ id: g.id, o: S.i, d: g.ziel, n: g.n, t, tb: -1, ta: -1 }); S.wait += g.n; this.waitN += g.n; this.extra = (this.extra || 0) + g.n; } } q.pax = q.pax.filter(g => !out.includes(g)); q.stops = q.stops.filter(s => s !== S.i);
      if (e.kind === 'unl') { q.dock = false; q.goal = 'plat'; q.mode = 'idle'; q.phase = 9; this.setDest(q, S.i); return; }
      q.phase = 1; q.tf = q.n ? t : -1; q.ready = t;
      if (!q.n && q.dest !== S.i) this.setDest(q, S.i); q.mode = 'idle';
    }
    if (q.phase === 1) {
      const b = this.board(S, q); if (b) { q.cmd = undefined; if (q.tf < 0) q.tf = t; q.ready = Math.max(q.ready, t) + b * c.einstieg; if (c.zoegern && this.rz() < c.zoegern) q.ready = Math.max(q.ready, t + 20 + 60 * this.rz()); q.mode = 'board'; }
      if (q.tf >= 0) {
        const full = q.n >= c.plaetze - (c.sofort ? 1 : 0); const T = c.sofort && full ? 0 : c.tuer;
        if (t >= q.tf + T && t >= q.ready + c.tuerzeit) { const d = q.stops[q.stops.length - 1]; if (d === undefined) { q.tf = -1; q.mode = 'idle'; return; } this.setDest(q, d); this.book(S.i, d); q.next = q.stops[0]; q.dock = false; q.mode = 'drive'; q.goal = 'ex' + S.secArm[NEXT[S.i][d]]; q.open = 0; q.tl = t; }
        return;
      }
      const Bk = this.allowed(S, q, e); if (Bk.some(b => b > q.s + 1 && (j === 0 || b <= S.V[e.i][j - 1].s - PITCH + .02))) { q.dock = false; q.goal = 'plat'; q.creep = 1; return; }
      { const h = S.V[e.i][j + 1]; if (S.i === 0 && c.trennung && c.schutz && h && h.bl > 20 && q.cmd === undefined) q.cmd = this.pick(0); }
      if (q.cmd !== undefined) { const d = q.cmd; q.cmd = undefined; if (d >= 0 && d !== S.i) this.go(q, d); else if (!this.park(q)) this.away(q); }
    }
  }
  allowed(S, q, e) { // welche Plätze darf diese Kabine anfahren?
    if (S.i !== 0 || !this.c.trennung || e.kind !== 'plat') return e.berths;
    if (q.grp === undefined) { const w = [0, 0], a = [0, 0]; for (const g of S.q) w[grp(g.d)] += g.n; for (const o of S.V[e.i]) if (o !== q && o.grp !== undefined && !o.n) a[o.grp]++;
      const n = w.map((x, i) => Math.ceil(x / (this.c.plaetze * .9)) - a[i]); q.grp = n[0] > 0 && a[0] < 2 && n[0] >= n[1] - 2 ? 0 : n[1] > 0 ? 1 : a[1] ? (a[0] ? 1 : 0) : 1; }
    return q.grp ? e.berths.slice(2) : e.berths.slice(0, 2); }
  idleAt(S) { // sofort verfügbare leere Kabinen, vorderste zuerst
    const r = []; const pe = S.g.by.plat; for (const q of S.V[pe.i]) if (q.dock && q.phase === 1 && !q.n && q.cmd === undefined) r.push(q); return r; }
  dispatch() {
    this.mkplan(); for (const S of this.S) S.mov = 0; for (const q of this.cab) if (q.st >= 0 && !q.dock && !(q.mode === 'park' && q.v === 0)) this.S[q.st].mov++;
    const c = this.c, need = this.need = [], free = this.free = [], N = this.cab;
    const sup = [0, 0, 0, 0, 0, 0], inb = [0, 0, 0, 0, 0, 0], here = [0, 0, 0, 0, 0, 0]; for (const q of N) { if (q.mode === 'board' && q.dock) { continue; } if (q.dest >= 0) { inb[q.dest]++; if (q.st === q.dest) here[q.dest]++; } }
    for (let i = 0; i < 6; i++) {
      const S = this.S[i], w = {}; for (const g of S.q) w[g.d] = (w[g.d] || 0) + g.n; let D = 0; for (const d in w) D += Math.ceil(w[d] / (c.plaetze * .9)); S.D = D;
      const lead = 420, f = c.voraus ? c.voraus * rate(c, i, Math.min(this.t + lead / 2, c.bis * 3600 - 1)) * lead / (c.plaetze * .6) : 0; S.base = Math.max(1, Math.min(f, S.g.type === 'term' ? 25 : 14)); need[i] = (i ? Math.min(D, 2 * S.nb) : D) + S.base - inb[i]; /* mehr Leerkabinen, als die Station abfertigen kann, verstopfen sie nur */ free[i] = S.cap - inb[i]; }
    for (let i = 0; i < 6; i++) { // Station: Kabinen aus der Garage holen, Bahnsteig räumen
      const S = this.S[i], pe = S.g.by.plat; if (S.g.type !== 'term') {
        const tp = this.toPlat(S); let id = this.idleAt(S);
        const co = N.filter(q => q.st === i && q.goal === 'plat' && !q.dock), ce = co.filter(q => !q.n).length;
        if (S.D > id.length + ce && tp < S.nb) this.pull(S, 'plat'); else if (S.D === 0 && tp === 0) this.pull(S, 'plat');
        let ex = tp >= S.nb ? id.length : id.length - Math.max(1, S.D); if (co.length > ce || tp > 1) for (const q of id) { if (ex-- <= 0) break; if (S.D >= id.length && tp <= S.nb) break; q.cmd = -1; }
      } else if (here[i] > S.cap || (here[i] >= S.cap && inb[i] > here[i])) { const id = this.idleAt(S), q = id[0]; const jam = here[i] > S.cap + 2; if (q && (S.D < id.length || jam)) { const b = this.pick(i); if (this.admitL(i, b) || jam) { q.cmd = b; need[b]--; } } }
    }
    // Leerfahrten: Bedarf aus der nächsten Station mit Überschuss decken
    for (let i = 0; i < 6; i++) if (this.S[i].mov > 16) need[i] = Math.min(0, need[i]);
    const ord = [0, 1, 2, 3, 4, 5].sort((a, b) => need[b] - need[a]);
    for (const i of ord) { let g = 0; while (need[i] > .5 && g++ < 6) { let b = -1, dd = 1e9; for (let j = 0; j < 6; j++) if (j !== i && need[j] < -.5 && this.has(j) && this.dist(i, j) < dd && this.admitL(j, i)) { dd = this.dist(i, j); b = j; } if (b < 0) break; if (!this.send(b, i)) break; need[b]++; need[i]--; } }
    // Symmetrie: wartet eine Einkupplung, schickt die Gegenseite eine leere Kabine
    for (const r of this.R) if (r.sym && this.t - r.sym < 6) { const from = r.symUp ? SEC[r.k].b : SEC[r.k].a, to = r.symUp ? SEC[r.k].a : SEC[r.k].b; const C = r.symUp ? [from, 4, 5, 3, 2].filter(x => x >= SEC[r.k].b && this.side(r.k, x)) : [from, to === 3 ? 2 : from, 1, 0].filter(x => !this.side(r.k, x)); if (this.pend[r.k][r.symUp ? 'dn' : 'up'] < 2) for (const j of C) if (this.has(j) && this.S[j].D < 2 && this.admitL(j, to) && this.send(j, this.best(r.k, !r.symUp))) break; }
  }
  side(k, i) { return i !== SEC[k].a && (i === SEC[k].b || NEXT[SEC[k].a][i] === k); }
  best(k, up) { let b = -1, s = -1e9; for (let j = 0; j < 6; j++) if (this.side(k, j) === up) { const r = this.need[j] * 3 + Math.min(4, this.free[j]) - this.dist(up ? SEC[k].b : SEC[k].a, j) / 200; if (r > s) { s = r; b = j; } } return b; }
  head(S) { let b = null, m = 0; for (const l of S.g.lanes) { const V = S.V[S.g.by[l].i]; const q = V[0]; if (q && q.mode === 'park' && q.v < .05 && S.g.by[l].L - q.s < 1 && V.length > m) { m = V.length; b = q; } } return b; }
  has(j) { const S = this.S[j]; return !!this.head(S) || this.idleAt(S).length > 0; }
  pull(S, goal) { const q = this.head(S); if (!q) return false; q.goal = goal; q.mode = 'idle'; return true; }
  send(j, i) { if (i < 0 || i === j) return false; const S = this.S[j]; let q = this.head(S); if (q) { this.go(q, i); return true; } const id = this.idleAt(S); if (!id.length) return false; q = id[0]; q.cmd = i; return true; }
  log() { this.hist.push({ t: this.t, w: this.S.map(S => S.wait), kW: this.R.reduce((a, r) => a + Math.max(0, r.kW), 0), ab: this.aboard }); }
  run(until) { while (this.t < until) this.step(); return this; }
  result() {
    const D = this.done, W = [], T = []; let p = 0, tw = 0, tt = 0, l5 = 0; const add = (g, w) => { for (let i = 0; i < g.n; i++) W.push(w); p += g.n; tw += g.n * w; if (w > 300) l5 += g.n; };
    for (const g of D) { add(g, g.tb - g.t); tt += g.n * (g.ta - g.t); } const served = p; for (const q of this.cab) for (const g of q.pax) add(g, g.tb - g.t); for (const S of this.S) for (const g of S.q) add(g, this.t - g.t);
    W.sort((a, b) => a - b); const kWh = this.R.reduce((a, r) => a + r.kWh, 0);
    return { gaeste: p, bedient: served, offen: this.waitN, warten: tw / p, p95: W[Math.floor(W.length * .95)] || 0, ueber5: l5 / p, reise: tt / served, kWh, kWhGast: kWh / served, leer: this.kmLeer / this.km, km: this.km, last: this.pkm / (this.km - this.kmLeer), halt: this.R.map(r => r.stopSum), haltN: this.ereig.length, blkN: this.blk.n, blkS: this.blk.s, blkWo: this.blk.wo, blkG: this.blk.grund, blkGs: this.blk.gs, faelle: this.faelle.filter(f => f.t > 0).length, hand: this.handN || 0, pphUp: this.R.map(r => r.pUp), nUp: this.R.map(r => r.nUp) };
  }
}
root.FX = { Sim, FAELLE, GRUND, SEC, STN, NEXT, DEFAULTS, TAGE, PITCH, PX, ARM, mid, segnes, term, rate, other };
if (typeof module !== 'undefined') module.exports = root.FX;
})(typeof self !== 'undefined' ? self : globalThis);
