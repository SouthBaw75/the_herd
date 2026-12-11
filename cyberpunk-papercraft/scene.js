// NEON QUARTER: a papercraft cyberpunk city at night, a pop-up diorama seen from inside (papercraft skill, 3D path).
// Paper spec in README.md. Towers are folded prisms printed with lit windows and neon signs; the street is a printed
// page; vehicles, signs and people are layered cards; rain, steam and sparks are paper.
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard, prismFold, platform, clusterLayout } from 'papercraft/lib/paperkit-3d.js';
import { createLife } from 'papercraft/lib/paper-life.js';
import { createHarness, MOODS } from './harness.js';

// ---- 1. palette: derived from the brief (night, wet concrete, neon). Lead family: dusk teal / plum / slate cards on a
// deep indigo page; two neon accents per piece (magenta, cyan), amber for warm windows, lime as a rare spark. ---------
const C = {
  page: '#3b3770', plate: '#46427a', road: '#2b2852', roadHi: '#4a4682', kerb: '#6a66a4', dash: '#c9c2ee', rain: '#8fb4f0',
  wallA: '#5f86a8', wallB: '#8a6fb0', wallC: '#4aa0ac', wallD: '#b46a86', wallE: '#7f87b8', wallF: '#6a8fc0',
  concrete: '#9ea0c4', rust: '#b4745c', steel: '#8890b4', dark: '#201a40', ink: '#150e30',
  mag: '#ff4fa8', cyan: '#34e6e0', amber: '#ffb84a', lime: '#a8f04c', violet: '#9a6cff', warm: '#ffd27a',
};
const WALLS = [C.wallA, C.wallB, C.wallC, C.wallD, C.wallE, C.wallF];
const NEON = [C.mag, C.cyan, C.amber, C.violet];

// ---- 2. the streets (the leading lines): a boulevard curving from the lower right to the upper left, and a cross street
// that bends through it; both bend more than twice in frame. ------------------------------------------------------------
const bx = (z) => 9 + z * 0.78 + Math.sin(z * 0.13 + 1) * 2.4 + Math.sin(z * 0.21 + 0.4) * 2.8;
const csz = (x) => -11 + x * 0.1 + Math.sin(x * 0.12 + 0.6) * 2.4 + Math.sin(x * 0.2) * 1.5;
const BHALF = 3.9, CHALF = 2.9, SIDEW = 2.2;
const bDist = (x, z) => { let d = 1e9; for (let s = -6; s <= 6; s += 0.3) d = Math.min(d, Math.hypot(x - bx(z + s), s)); return d; };
const cDist = (x, z) => { let d = 1e9; for (let s = -6; s <= 6; s += 0.3) d = Math.min(d, Math.hypot(s, z - csz(x + s))); return d; };
// the crossing (where the two streets meet): the plaza
let CX = 0, CZ = -11; for (let x = -40; x < 40; x += 0.1) { if (Math.hypot(x - bx(csz(x)), 0) < 0.12) { CX = x; CZ = csz(x); break; } }
const streetDist = (x, z) => Math.min(bDist(x, z) - BHALF - SIDEW, cDist(x, z) - CHALF - SIDEW);

const H = createHarness({
  ground: C.page, stock: '#e6ebf5', mood: 'neon',
  view: { pitch: 50, dist: 84, target: [CX * 0.45 - 3, 2.5, CZ - 8] }, bounds: { x0: -80, x1: 80, z0: -76, z1: 38 }, play: false,
  heroHeight: 3.6, lens: { maxBlur: 15 },
  moods: { ...MOODS, neon: {
    key: '#b8b0ff', ki: 1.7, dir: [-0.7, 0.62, 0.45], fill: '#a06cd8', fi: 0.9, sky: '#5a46b8', skyG: '#241a46', si: 0.95, leak: '#2a1670', wrap: 0.35, glow: 0.95, lamp: 5.5,
    post: { exposure: 1.0, tint: [1.0, 0.97, 1.05], saturation: 1.18, haze: '#1d1252', hazeStart: 20, hazeEnd: 70, hazeAmount: 0.8, vignette: 0.15, vignetteColor: '#0b0624', shadowTint: '#1a1058', shadowLift: 0.05 } } },
});
const { flags } = H;
let RES = 1;
const popup = (pts, paint, o = {}) => H.popup(pts, paint, { res: RES, ...o });
const D = P2.draw2;
let rnd = P2.rng(11);
const between = (a, b) => a + rnd() * (b - a);

// ---- 3. the printed page: indigo concrete plates, sidewalks, asphalt with lane dashes, crossings, light pools on wet
// ground (printed, matte), manholes, puddles with pale glints ----------------------------------------------------------
const bandPts = () => { const out = []; for (let z = -66; z <= 38; z += 1) out.push([bx(z), z]); return out; };
const crossPts = () => { const out = []; for (let x = -70; x <= 70; x += 1) out.push([x, csz(x)]); return out; };
H.printGround(({ g, ppu, X, Z, rnd: rr, washes, torn, bandOf, line, drifts }) => {
  washes([C.page, '#443f7c', '#4c478a', '#36326a', '#2e2a5c']);
  const BP = bandPts(), CP = crossPts();
  torn(bandOf(BP, BHALF + SIDEW), C.kerb, 'rgba(210,200,255,0.45)');                // sidewalks: pale paper strips
  torn(bandOf(CP, CHALF + SIDEW), C.kerb, 'rgba(210,200,255,0.45)');
  torn(bandOf(BP, BHALF), C.road, 'rgba(160,150,220,0.35)');                         // asphalt
  torn(bandOf(CP, CHALF), C.road, 'rgba(160,150,220,0.35)');
  line(BP, BHALF * 1.1, 'rgba(70,64,120,0.5)'); line(CP, CHALF * 1.1, 'rgba(70,64,120,0.5)');
  // lane dashes and edge lines
  g.setLineDash([1.6 * ppu, 1.3 * ppu]); line(BP, 0.16, C.dash); line(CP, 0.14, C.dash); g.setLineDash([]);
  const edge = (pts, half, col) => { for (const s of [-1, 1]) line(pts.map(([x, z], i) => { const n = pts[Math.min(pts.length - 1, i + 1)], p = pts[Math.max(0, i - 1)], dx = n[0] - p[0], dz = n[1] - p[1], L = Math.hypot(dx, dz) || 1; return [x - s * half * dz / L, z + s * half * dx / L]; }), 0.1, col); };
  edge(BP, BHALF - 0.4, 'rgba(255,184,74,0.75)'); edge(CP, CHALF - 0.4, 'rgba(255,184,74,0.75)');
  // plaza at the crossing: a lighter, torn plate with a ring and arrows
  torn(Array.from({ length: 36 }, (_, i) => { const a = i / 36 * 6.283, k = 1 + 0.06 * Math.sin(a * 3) + 0.04 * Math.sin(a * 5 + 1); return [CX + Math.cos(a) * 9.5 * k, CZ + Math.sin(a) * 6.4 * k]; }), C.roadHi, 'rgba(210,200,255,0.5)');
  g.strokeStyle = C.mag; g.lineWidth = 0.14 * ppu; g.beginPath(); g.ellipse(X(CX), Z(CZ), 5.4 * ppu, 3.5 * ppu, 0, 0, 6.283); g.stroke();
  g.strokeStyle = C.cyan; g.lineWidth = 0.1 * ppu; g.beginPath(); g.ellipse(X(CX), Z(CZ), 4.4 * ppu, 2.8 * ppu, 0, 0, 6.283); g.stroke();
  // crosswalk stripes on both streets
  for (const [px, pz, ang] of [[bx(CZ + 8), CZ + 8, 0.0], [bx(CZ - 8), CZ - 8, 0.0]]) for (let k = -3; k <= 3; k++) { g.fillStyle = 'rgba(230,224,255,0.75)'; g.fillRect(X(px + k * 0.9 - 0.3), Z(pz) - 0.9 * ppu, 0.55 * ppu, 1.8 * ppu); }
  // neon light pools (printed pools of coloured light on wet concrete), and puddles with pale glints
  for (let k = 0; k < 90; k++) {
    const x = -66 + rr() * 132 / ppu * ppu * 0 + (rr() * 132), z = -62 + rr() * 98; if (bDist(x, z) > BHALF + SIDEW + 6 && cDist(x, z) > CHALF + SIDEW + 6) continue;
    const col = NEON[k % NEON.length], rad = (1.2 + rr() * 2.6) * ppu, gr = g.createRadialGradient(X(x), Z(z), 0, X(x), Z(z), rad);
    gr.addColorStop(0, P2.rgba(col, 0.38)); gr.addColorStop(1, P2.rgba(col, 0)); g.fillStyle = gr; g.beginPath(); g.ellipse(X(x), Z(z), rad * 1.5, rad * 0.8, 0, 0, 6.283); g.fill();
  }
  for (let k = 0; k < 70; k++) {
    const x = -64 + rr() * 128, z = -60 + rr() * 94; if (bDist(x, z) > BHALF + SIDEW + 9 && cDist(x, z) > CHALF + SIDEW + 9) continue;
    const rx = (0.6 + rr() * 1.4) * ppu, rz = rx * (0.4 + rr() * 0.3);
    g.fillStyle = 'rgba(30,28,70,0.55)'; g.beginPath(); g.ellipse(X(x), Z(z), rx, rz, 0, 0, 6.283); g.fill();
    g.strokeStyle = 'rgba(210,225,255,0.7)'; g.lineWidth = 0.07 * ppu; g.beginPath(); g.moveTo(X(x) - rx * 0.5, Z(z) - rz * 0.2); g.lineTo(X(x) + rx * 0.2, Z(z) - rz * 0.3); g.stroke();
  }
  // manholes and grate dots along the sidewalks, plate seams
  for (let z = -60; z < 34; z += 5.5) { const x = bx(z) + (Math.floor(z / 5.5) % 2 ? 1 : -1) * (BHALF + 0.9); g.fillStyle = 'rgba(20,16,50,0.7)'; g.beginPath(); g.arc(X(x), Z(z), 0.45 * ppu, 0, 6.283); g.fill(); g.strokeStyle = 'rgba(200,190,255,0.5)'; g.lineWidth = 0.05 * ppu; g.stroke(); }
  drifts((x, y) => { g.fillStyle = rr() < 0.5 ? 'rgba(150,140,210,0.6)' : 'rgba(20,16,50,0.5)'; g.beginPath(); g.arc(x, y, 1.2 + rr() * 1.6, 0, 7); g.fill(); }, { n: 6000 });
});
H.walk.block(() => false);

// ---- 4. the pieces -----------------------------------------------------------------------------------------------------
const glow = (P, fn) => P.glow((gc) => fn(gc));
// one facade (a wall of a tower): plinth with a lit shopfront, floors of windows (some lit), a neon sign, a parapet
const facade = (o) => (P) => {
  const { box } = P, r = P2.rng(o.seed), W = box.x1 - box.x0, Hh = box.y1 - box.y0;
  P.gradient(P2.shade(o.base, 0.1), P2.shade(o.base, -0.2), 0.5); P.felt(0.7);
  const foot = Math.min(2.4, Hh * 0.22), cap = 0.9;
  P.layer((g) => { g.fillStyle = P2.shade(o.base, -0.3); g.fillRect(box.x0 - 1, box.y0 - 1, W + 2, foot + 1); }, P2.shade(o.base, -0.3), { lip: 0.7 });
  P.layer((g) => { g.fillStyle = P2.shade(o.base, 0.18); g.fillRect(box.x0 - 1, box.y1 - cap, W + 2, cap + 1); }, P2.shade(o.base, 0.18), { lip: 0.7 });
  // pilasters: a lighter strip at each corner
  P.layer((g) => { g.fillStyle = P2.shade(o.base, 0.1); g.fillRect(box.x0, box.y0 + foot, 0.45, Hh - foot - cap); g.fillRect(box.x1 - 0.45, box.y0 + foot, 0.45, Hh - foot - cap); }, P2.shade(o.base, 0.1), { lip: 0.6 });
  const cols = Math.max(2, Math.floor((W - 1.2) / 1.05)), rows = Math.max(1, Math.floor((Hh - foot - cap - 0.5) / 1.55)), cw = (W - 1.2) / cols;
  const wins = [];
  for (let k = 0; k < rows; k++) for (let c = 0; c < cols; c++) {
    const lit = r() < o.lit, tone = r();
    wins.push({ x: box.x0 + 0.6 + c * cw + cw * 0.16, y: box.y0 + foot + 0.4 + k * 1.55, w: cw * 0.64, h: 0.95, lit, col: tone < 0.4 ? C.warm : tone < 0.7 ? C.cyan : tone < 0.9 ? C.mag : C.amber });
  }
  P.draw((g) => { for (const w of wins) { g.fillStyle = C.dark; g.fillRect(w.x - 0.1, w.y - 0.1, w.w + 0.2, w.h + 0.2); g.fillStyle = w.lit ? w.col : P2.shade(o.base, -0.5); g.fillRect(w.x, w.y, w.w, w.h); if (w.lit) { g.fillStyle = 'rgba(255,255,255,0.45)'; g.fillRect(w.x + w.w * 0.1, w.y + w.h * 0.55, w.w * 0.8, w.h * 0.18); } } });
  glow(P, (gc) => { for (const w of wins) if (w.lit) gc.fillRect(w.x, w.y, w.w, w.h); });
  // shopfront: awning stripes and a lit wide window
  const awn = o.awn;
  P.draw((g) => {
    for (let x = box.x0 + 0.3, i = 0; x < box.x1 - 0.5; x += 0.8, i++) { g.fillStyle = i % 2 ? awn : '#e8e2f6'; g.fillRect(x, box.y0 + foot - 0.55, 0.8, 0.55); }
    g.fillStyle = C.dark; g.fillRect(box.x0 + 0.6, box.y0 + 0.35, W - 1.2, foot - 1.1); g.fillStyle = C.warm; g.fillRect(box.x0 + 0.75, box.y0 + 0.5, W - 1.5, foot - 1.4);
    g.fillStyle = 'rgba(40,20,70,0.55)'; for (let x = box.x0 + 0.75 + (W - 1.5) / 4; x < box.x1 - 0.8; x += (W - 1.5) / 4) g.fillRect(x - 0.05, box.y0 + 0.5, 0.1, foot - 1.4);
  });
  glow(P, (gc) => { gc.fillRect(box.x0 + 0.75, box.y0 + 0.5, W - 1.5, foot - 1.4); });
  // neon: a vertical sign (backing, border, strokes) and a short horizontal bar
  if (o.sign) {
    const sw = 0.95, sx = box.x0 + 0.9 + r() * (W - 2.8), sy = box.y0 + foot + 0.9 + r() * Math.max(0.1, Hh * 0.25), sh = Math.min(Hh - foot - cap - 1.5, 3.6 + r() * 3.2);
    const nc = o.sign, strokes = [], n = 4 + Math.floor(r() * 3);
    for (let i = 0; i < n; i++) strokes.push([sy + 0.5 + i * (sh - 1) / n, 0.15 + r() * 0.35, r() < 0.5]);
    P.layer((g) => { g.fillStyle = C.dark; g.fillRect(sx - 0.2, sy - 0.2, sw + 0.4, sh + 0.4); }, C.dark, { lip: 0.5 });
    P.draw((g) => { g.strokeStyle = nc; g.lineWidth = 0.14; g.strokeRect(sx, sy, sw, sh); g.fillStyle = nc; for (const [y, k, v] of strokes) { g.fillRect(sx + 0.15, y, sw * (0.4 + k), 0.14); if (v) g.fillRect(sx + sw * 0.5, y, 0.14, 0.55); } });
    glow(P, (gc) => { gc.lineWidth = 0.14; gc.strokeRect(sx, sy, sw, sh); for (const [y, k, v] of strokes) { gc.fillRect(sx + 0.15, y, sw * (0.4 + k), 0.14); if (v) gc.fillRect(sx + sw * 0.5, y, 0.14, 0.55); } });
  }
  P.draw((g) => { g.fillStyle = o.trim; g.fillRect(box.x0, box.y1 - cap - 0.12, W, 0.12); });
  glow(P, (gc) => { gc.fillRect(box.x0, box.y1 - cap - 0.12, W, 0.12); });
};
const roofPaint = (o) => (P) => {
  const { box } = P, r = P2.rng(o.seed);
  P.gradient(P2.shade(C.steel, -0.05), P2.shade(C.steel, -0.3), 0.5); P.felt(0.7);
  P.layer((g) => { g.fillStyle = P2.shade(C.steel, -0.35); const n = 3 + Math.floor(r() * 3); for (let i = 0; i < n; i++) { const w = 0.8 + r() * 1.2, h = 0.8 + r() * 1.0; g.fillRect(box.x0 + 0.5 + r() * (box.w - w - 1), box.y0 + 0.5 + r() * (box.h - h - 1), w, h); } }, P2.shade(C.steel, -0.35), { lip: 0.8 });
  P.draw((g) => { g.fillStyle = o.neon; g.fillRect(box.x0 + 0.15, box.y0 + 0.15, box.w - 0.3, 0.12); });
  glow(P, (gc) => gc.fillRect(box.x0 + 0.15, box.y0 + 0.15, box.w - 0.3, 0.12));
  P.innerShade(C.ink, { alpha: 0.35, blurPx: 6 });
};
// a tower: a prism (and optional setback tiers) with its rooftop kit; yaw turns it so two faces show
function tower(x, z, { w = 5.5, d = 4.6, h = 10, tiers = 1, yaw = 0.3, seed = 1, base = C.wallA, neon = C.mag, lit = 0.5, sign = true, rim = true } = {}) {
  const r = P2.rng(seed), accent = NEON[(seed >> 1) % NEON.length];
  const paints = { wall: [
    facade({ seed: seed + 1, base, awn: neon, trim: neon, lit, sign: sign ? accent : null }),
    facade({ seed: seed + 2, base: P2.shade(base, -0.08), awn: accent, trim: accent, lit, sign: r() < 0.5 ? neon : null }),
    facade({ seed: seed + 3, base: P2.shade(base, -0.12), awn: neon, trim: neon, lit: lit * 0.8, sign: null }),
    facade({ seed: seed + 4, base: P2.shade(base, -0.06), awn: accent, trim: accent, lit, sign: null })],
    roof: roofPaint({ seed: seed + 9, neon }) };
  const node = prismFold([[-w / 2, 0], [w / 2, 0], [w / 2, -d], [-w / 2, -d]], { paper: H.paper, seed, h, roof: 'flat', paints, print: H.cardOpts(x, z) });
  const hd = popup(null, null, { node, x, z, yaw, height: h, solid: 0 });
  H.glowing(hd.group);
  let top = node.userData.top, topH = hd, ht = h, ww = w, dd = d;
  for (let t = 1; t < tiers; t++) {
    const w2 = ww * (0.62 + r() * 0.1), d2 = dd * (0.62 + r() * 0.1), h2 = ht * (0.3 + r() * 0.15);
    const n2 = prismFold([[-w2 / 2, 0], [w2 / 2, 0], [w2 / 2, -d2], [-w2 / 2, -d2]], { paper: H.paper, seed: seed + 20 * t, h: h2, roof: 'flat', center: true, print: H.cardOpts(x, z),
      paints: { wall: [facade({ seed: seed + 31 * t, base: P2.shade(base, 0.08), awn: accent, trim: accent, lit, sign: null }), facade({ seed: seed + 33 * t, base, awn: neon, trim: neon, lit, sign: accent }), facade({ seed: seed + 35 * t, base, awn: neon, trim: neon, lit, sign: null }), facade({ seed: seed + 37 * t, base, awn: neon, trim: neon, lit, sign: null })], roof: roofPaint({ seed: seed + 39 * t, neon: accent }) } });
    const h3 = popup(null, null, { node: n2, parent: top, x: 0, z: 0, height: h2, order: topH.order + 0.5 });
    H.glowing(h3.group);
    top = n2.userData.top; topH = h3; ww = w2; dd = d2; ht = h2;
  }
  // rooftop: an antenna with a red-ish beacon, and sometimes a neon billboard or a tank
  const ant = P2.fromDrawing((g) => { D.rect(g, -0.13, 0, 0.26, 4.0); D.rect(g, -0.9, 2.6, 1.8, 0.24); D.rect(g, -0.55, 3.5, 1.1, 0.2); D.ell(g, 0, 4.1, 0.22, 0.22); }, { w: 2, h: 4.4 });
  popup(ant, (P) => { P.fill(P2.shade(C.steel, -0.2)); P.felt(0.5); P.draw((g) => { g.fillStyle = C.mag; g.beginPath(); g.arc(0, 4.1, 0.2, 0, 7); g.fill(); }); P.glow((gc) => { gc.beginPath(); gc.arc(0, 4.1, 0.22, 0, 7); gc.fill(); }); },
    { parent: top, x: (r() - 0.5) * ww * 0.5, z: -dd * 0.15, cross: true, yaw: 0.4, order: topH.order + 0.6 });
  const roll = r();
  if (roll < 0.45) {
    const bw = Math.min(ww * 0.8, 5.2), bh = 2.0 + r() * 1.0, col = NEON[Math.floor(r() * NEON.length)], bseed = seed + 5;
    popup(P2.fromDrawing((g) => { D.rect(g, -bw / 2, 0.6, bw, bh, 0.25); D.rect(g, -bw * 0.3, 0, 0.3, 0.8); D.rect(g, bw * 0.3 - 0.3, 0, 0.3, 0.8); }, { w: bw + 0.2, h: bh + 0.8 }), neonBoard(bw, bh, col, bseed),
      { parent: top, x: 0, z: dd * 0.2, order: topH.order + 0.8 });
  } else if (roll < 0.7) {
    popup(P2.fromDrawing((g) => { D.ell(g, 0, 1.9, 0.9, 0.85); D.rect(g, -0.85, 0, 0.14, 1.2); D.rect(g, 0.71, 0, 0.14, 1.2); D.rect(g, -0.07, 0, 0.14, 1.2); }, { w: 1.9, h: 2.8 }),
      (P) => { P.gradient(C.rust, P2.shade(C.rust, -0.25), 0.5); P.felt(0.5); P.marks('stripe', { color: P2.shade(C.rust, -0.4), alpha: 0.5, size: 0.1 }); P.innerShade(C.ink, { alpha: 0.35, blurPx: 5 }); },
      { parent: top, x: -ww * 0.25, z: -dd * 0.1, cross: true, yaw: 0.35, order: topH.order + 0.7 });
  }
  return hd;
}
// a neon board: dark card, a bright border, glyph strokes (abstract characters), all glowing
function neonBoard(w, h, col, seed) {
  return (P) => {
    const r = P2.rng(seed), { box } = P, bx0 = -w / 2, by0 = 0.6;
    P.fill(C.dark); P.felt(0.5);
    const gl = [], n = Math.max(3, Math.round(w / 0.9));
    for (let i = 0; i < n; i++) { const gx = bx0 + 0.35 + i * (w - 0.7) / n, k = 2 + Math.floor(r() * 3); const parts = []; for (let q = 0; q < k; q++) parts.push(r() < 0.5 ? [gx + r() * 0.15, by0 + 0.35 + r() * (h - 0.9), (w - 0.7) / n * (0.5 + r() * 0.4), 0.13] : [gx + r() * 0.5, by0 + 0.35 + r() * (h * 0.3), 0.13, h * (0.3 + r() * 0.35)]); gl.push(...parts); }
    P.draw((g) => { g.strokeStyle = col; g.lineWidth = 0.14; g.strokeRect(bx0 + 0.15, by0 + 0.15, w - 0.3, h - 0.3); g.fillStyle = r() < 0.5 ? C.cyan : col; for (const [x, y, ww, hh] of gl) g.fillRect(x, y, ww, hh); });
    P.glow((gc) => { gc.lineWidth = 0.14; gc.strokeRect(bx0 + 0.15, by0 + 0.15, w - 0.3, h - 0.3); for (const [x, y, ww, hh] of gl) gc.fillRect(x, y, ww, hh); });
    P.draw((g) => { g.fillStyle = P2.shade(C.steel, -0.3); g.fillRect(-w * 0.3, 0, 0.3, 0.7); g.fillRect(w * 0.3 - 0.3, 0, 0.3, 0.7); });
    P.innerShade(C.ink, { alpha: 0.3, blurPx: 5 });
  };
}
// a street piece = outline + print, with glowing parts declared inside the print
const withGlow = (pts, paint, glowFn) => [pts, (P) => { paint(P); P.glow((gc) => glowFn(gc)); }];
const K = {
  lamp: (col) => withGlow(P2.fromDrawing((g) => { D.rect(g, -0.12, 0, 0.24, 3.4); D.rect(g, -0.2, 0, 0.4, 0.3, 0.05); D.rect(g, -0.1, 3.2, 1.2, 0.2); D.ell(g, 1.0, 3.05, 0.45, 0.2); }, { w: 3.2, h: 3.9 }),
    (P) => { P.fill(P2.shade(C.steel, -0.25)); P.felt(0.4); P.draw((g) => { g.fillStyle = col; g.beginPath(); g.ellipse(1.0, 3.05, 0.45, 0.18, 0, 0, 7); g.fill(); }); }, (gc) => { gc.beginPath(); gc.ellipse(1.0, 3.05, 0.45, 0.18, 0, 0, 7); gc.fill(); }),
  vending: (col) => withGlow(P2.fromDrawing((g) => { D.rect(g, -0.7, 0, 1.4, 2.5, 0.15); }, { w: 1.5, h: 2.6 }),
    (P) => { P.gradient(P2.shade(col, -0.1), P2.shade(col, -0.35), 0.5); P.felt(0.5); P.draw((g) => { g.fillStyle = C.dark; g.fillRect(-0.55, 0.8, 1.1, 1.4); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { g.fillStyle = [C.cyan, C.mag, C.amber][(i + j) % 3]; g.fillRect(-0.45 + j * 0.35, 1.0 + i * 0.4, 0.28, 0.28); } g.fillStyle = C.dark; g.fillRect(-0.4, 0.2, 0.8, 0.35); }); P.innerShade(C.ink, { alpha: 0.35, blurPx: 5 }); },
    (gc) => { for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) gc.fillRect(-0.45 + j * 0.35, 1.0 + i * 0.4, 0.28, 0.28); }),
  car: (body, glowCol) => withGlow(P2.fromDrawing((g) => { D.rect(g, -1.5, 0.4, 3.0, 0.8, 0.3); D.rect(g, -0.85, 1.0, 1.7, 0.7, 0.3); D.ell(g, -0.95, 0.4, 0.34, 0.34); D.ell(g, 0.95, 0.4, 0.34, 0.34); }, { w: 3.1, h: 1.8 }),
    (P) => { P.gradient(P2.shade(body, 0.1), P2.shade(body, -0.2), 0.5); P.felt(0.5); P.draw((g) => { g.fillStyle = C.dark; g.fillRect(-0.7, 1.05, 1.4, 0.45); g.fillStyle = C.cyan; g.fillRect(-0.62, 1.1, 1.24, 0.35); g.fillStyle = C.ink; g.beginPath(); g.arc(-0.95, 0.4, 0.3, 0, 7); g.arc(0.95, 0.4, 0.3, 0, 7); g.fill(); g.fillStyle = glowCol; g.fillRect(1.3, 0.75, 0.15, 0.25); g.fillStyle = C.mag; g.fillRect(-1.45, 0.75, 0.15, 0.25); }); P.innerShade(C.ink, { alpha: 0.35, blurPx: 5 }); },
    (gc) => { gc.fillRect(-0.62, 1.1, 1.24, 0.35); gc.fillRect(1.3, 0.75, 0.15, 0.25); gc.fillRect(-1.45, 0.75, 0.15, 0.25); }),
  dumpster: () => [P2.fromDrawing((g) => { D.rect(g, -1.1, 0, 2.2, 1.4, 0.15); D.rect(g, -1.2, 1.3, 2.4, 0.25, 0.08); }, { w: 2.5, h: 1.6 }),
    (P) => { P.gradient('#5d8a70', '#3a5e4c', 0.5); P.felt(0.5); P.marks('stripe', { color: '#2a4538', alpha: 0.5, size: 0.14 }); P.innerShade(C.ink, { alpha: 0.35, blurPx: 5 }); }],
  crates: () => [P2.fromDrawing((g) => { D.rect(g, -1.1, 0, 1.2, 1.1, 0.1); D.rect(g, 0.2, 0, 1.0, 1.1, 0.1); D.rect(g, -0.6, 0.9, 1.0, 0.9, 0.1); }, { w: 2.5, h: 1.9 }),
    (P) => { P.gradient(C.rust, P2.shade(C.rust, -0.3), 0.5); P.felt(0.6); P.marks('stripe', { color: P2.shade(C.rust, -0.45), alpha: 0.55, size: 0.12 }); P.innerShade(C.ink, { alpha: 0.4, blurPx: 5 }); }],
  vent: () => withGlow(P2.fromDrawing((g) => { D.rect(g, -0.5, 0, 1.0, 1.0, 0.1); D.rect(g, -0.2, 0.9, 0.4, 0.8, 0.05); }, { w: 1.1, h: 1.8 }),
    (P) => { P.gradient(C.steel, P2.shade(C.steel, -0.3), 0.5); P.felt(0.5); P.draw((g) => { g.fillStyle = C.dark; for (let i = 0; i < 4; i++) g.fillRect(-0.4, 0.15 + i * 0.2, 0.8, 0.08); g.fillStyle = C.amber; g.fillRect(-0.12, 1.2, 0.24, 0.12); }); }, (gc) => gc.fillRect(-0.12, 1.2, 0.24, 0.12)),
  person: (coat, brolly) => withGlow(P2.fromDrawing((g) => { D.rect(g, -0.28, 0, 0.22, 0.9, 0.05); D.rect(g, 0.06, 0, 0.22, 0.9, 0.05); D.rect(g, -0.4, 0.8, 0.8, 1.2, 0.2); D.ell(g, 0, 2.25, 0.3, 0.3); D.ell(g, 0, 3.0, 1.0, 0.45); D.rect(g, -0.05, 2.5, 0.1, 0.5); }, { w: 2.2, h: 3.5 }),
    (P) => { P.fill(coat); P.felt(0.5); P.draw((g) => { g.fillStyle = P2.shade(coat, -0.4); g.fillRect(-0.28, 0, 0.56, 0.35); g.fillStyle = '#e9c8a8'; g.beginPath(); g.arc(0, 2.25, 0.27, 0, 7); g.fill(); g.fillStyle = brolly; g.beginPath(); g.ellipse(0, 3.0, 1.0, 0.45, 0, Math.PI, 0); g.fill(); g.fillStyle = P2.shade(brolly, 0.25); for (const x of [-0.6, 0, 0.6]) g.fillRect(x - 0.05, 3.0, 0.1, 0.4); g.fillStyle = C.mag; g.fillRect(-0.3, 1.5, 0.6, 0.1); }); P.innerShade(C.ink, { alpha: 0.3, blurPx: 4 }); },
    (gc) => { gc.fillRect(-0.3, 1.5, 0.6, 0.1); }),
  cat: () => [P2.fromDrawing((g) => { D.ell(g, 0, 0.55, 0.65, 0.5); D.ell(g, 0.65, 0.95, 0.38, 0.34); D.poly(g, [[0.4, 1.2], [0.5, 1.6], [0.7, 1.25]]); D.poly(g, [[0.7, 1.25], [0.9, 1.6], [0.95, 1.2]]); D.rect(g, -0.9, 0.5, 0.5, 0.18, 0.08); }, { w: 2.1, h: 1.8 }),
    (P) => { P.gradient('#7a6a8a', '#4e4264', 0.5); P.felt(0.5); P.draw((g) => { g.fillStyle = C.cyan; g.beginPath(); g.arc(0.78, 1.0, 0.07, 0, 7); g.fill(); }); P.glow((gc) => { gc.beginPath(); gc.arc(0.78, 1.0, 0.08, 0, 7); gc.fill(); }); P.innerShade(C.ink, { alpha: 0.3, blurPx: 4 }); }],
  stallPts: () => 0,
};
// the holo pylon: an 8-sided prism of glowing ad panels with a cone cap, built at the plaza centre
function pylon(x, z) {
  const ad = (seed, a, b) => (P) => {
    const r = P2.rng(seed), { box } = P; P.fill(C.dark); P.felt(0.4);
    const bars = []; for (let i = 0; i < 6; i++) bars.push([box.x0 + 0.2 + r() * (box.w - 1.2), box.y0 + 1 + i * (box.h - 2) / 6, 0.8 + r() * (box.w - 1.2) * 0.6, 0.18]);
    P.draw((g) => { g.fillStyle = a; g.fillRect(box.x0 + 0.15, box.y0 + 0.2, box.w - 0.3, 0.14); g.fillRect(box.x0 + 0.15, box.y1 - 0.34, box.w - 0.3, 0.14); g.fillStyle = b; for (const [bx0, by0, bw, bh] of bars) g.fillRect(bx0, by0, Math.min(bw, box.x1 - bx0 - 0.15), bh); g.strokeStyle = a; g.lineWidth = 0.22; g.beginPath(); g.arc((box.x0 + box.x1) / 2, (box.y0 + box.y1) / 2, 0.8, 0, 7); g.stroke(); });
    P.glow((gc) => { gc.fillRect(box.x0 + 0.15, box.y0 + 0.2, box.w - 0.3, 0.14); gc.fillRect(box.x0 + 0.15, box.y1 - 0.34, box.w - 0.3, 0.14); for (const [bx0, by0, bw, bh] of bars) gc.fillRect(bx0, by0, Math.min(bw, box.x1 - bx0 - 0.15), bh); gc.lineWidth = 0.22; gc.beginPath(); gc.arc((box.x0 + box.x1) / 2, (box.y0 + box.y1) / 2, 0.8, 0, 7); gc.stroke(); });
  };
  const pr = prismFold(P2.shape.ngon(8, 1.9), { paper: H.paper, seed: 301, h: 11, roof: 'pyramid', roofH: 2.2, center: true, print: H.cardOpts(x, z),
    paints: { wall: [ad(1, C.mag, C.cyan), ad(2, C.cyan, C.mag), ad(3, C.amber, C.violet), ad(4, C.violet, C.cyan)], roof: (P) => { P.fill(C.mag); P.felt(0.4); P.innerShade(C.ink, { alpha: 0.3, blurPx: 5 }); P.glow((gc) => gc.fillRect(P.box.x0, P.box.y0, P.box.w, P.box.h)); } } });
  const hd = popup(null, null, { node: pr, x, z, yaw: 0.2, height: 13, solid: 1.5 }); H.glowing(hd.group); H.lamp(x, 7, z + 2, 1.6, 22);
  return hd;
}
// the mega tower: a 10-sided drum with neon rings, a landmark at the back of the quarter
function megaTower(x, z) {
  const ring = (seed, col) => (P) => {
    const r = P2.rng(seed), { box } = P; P.gradient('#5a4c9a', '#34286a', 0.5); P.felt(0.6);
    const rows = Math.floor((box.h - 2) / 2.2), wins = [];
    for (let k = 0; k < rows; k++) for (let c = 0; c < Math.floor(box.w / 1.2); c++) wins.push([box.x0 + 0.3 + c * 1.2, box.y0 + 1.5 + k * 2.2, r() < 0.55]);
    P.draw((g) => { for (const [wx, wy, lit] of wins) { g.fillStyle = C.dark; g.fillRect(wx, wy, 0.8, 1.3); g.fillStyle = lit ? (r() < 0.6 ? C.warm : C.cyan) : '#2a2058'; g.fillRect(wx + 0.07, wy + 0.07, 0.66, 1.16); } for (const f of [0.2, 0.5, 0.8]) { g.fillStyle = col; g.fillRect(box.x0, box.y0 + box.h * f, box.w, 0.3); } });
    P.glow((gc) => { for (const [wx, wy, lit] of wins) if (lit) gc.fillRect(wx + 0.07, wy + 0.07, 0.66, 1.16); for (const f of [0.2, 0.5, 0.8]) gc.fillRect(box.x0, box.y0 + box.h * f, box.w, 0.3); });
    P.innerShade(C.ink, { alpha: 0.3, blurPx: 6 });
  };
  const pr = prismFold(P2.shape.ngon(10, 4.6), { paper: H.paper, seed: 777, h: 34, roof: 'pyramid', roofH: 6, center: true, print: H.cardOpts(x, z),
    paints: { wall: [ring(1, C.mag), ring(2, C.cyan), ring(3, C.mag), ring(4, C.violet), ring(5, C.cyan)], roof: (P) => { P.gradient(C.mag, P2.shade(C.mag, -0.3), 0.5); P.felt(0.5); P.glow((gc) => gc.fillRect(P.box.x0, P.box.y0, P.box.w, P.box.h * 0.3)); P.innerShade(C.ink, { alpha: 0.3, blurPx: 6 }); } } });
  const hd = popup(null, null, { node: pr, x, z, yaw: 0.1, height: 40, solid: 0 }); H.glowing(hd.group);
  return hd;
}

// ---- 5. the world ------------------------------------------------------------------------------------------------------
const free = (x, z, m = 0) => streetDist(x, z) > m && Math.hypot(x - CX, (z - CZ) * 1.5) > 10 + m * 0.3 && !(z > CZ + 3 && z < CZ + 24 && Math.abs(x - CX) < 15 && m > 1);   // keep the view onto the plaza open
const placed = [];
function buildWorld() {
  // landmarks
  pylon(CX, CZ - 0.5); placed.push([CX, CZ, 5]);
  megaTower(CX - 20, CZ - 34);
  // the skyway: an open deck on posts over the boulevard, with a lit monorail train
  {
    const JW = 34, JD = 2.6, JH = 6.2, jx = bx(CZ - 15) - 3, jz = CZ - 15;
    const posts = (w, h) => P2.fromDrawing((gg) => { D.rect(gg, -w / 2, h - 0.5, w, 0.5); const n = Math.round(w / 3.2); for (let i = 0; i <= n; i++) D.rect(gg, -w / 2 + (n ? i * (w - 0.6) / n : 0), 0, 0.6, h); }, { w: w + 0.1, h: h + 0.05, name: 'posts' });
    const conc = (P) => { P.gradient(C.concrete, P2.shade(C.concrete, -0.3), 0.5); P.felt(0.6); P.marks('panel', { color: P2.shade(C.concrete, -0.4), alpha: 0.5, size: 0.08 }); P.innerShade(C.ink, { alpha: 0.35, blurPx: 6 }); };
    const deckP = (P) => { P.gradient('#4e4a82', '#38346a', 0.5); P.felt(0.5); P.draw((g) => { g.fillStyle = C.amber; g.fillRect(P.box.x0, P.box.y0 + 0.1, P.box.w, 0.1); }); P.glow((gc) => gc.fillRect(P.box.x0, P.box.y0 + 0.1, P.box.w, 0.1)); };
    const sky = platform({ w: JW, d: JD, h: JH, paper: H.paper, seed: 141, facePts: posts(JW, JH), supportPts: posts(JW * 0.95, JH).map(([px, py]) => [px, py - JH]), paints: { face: conc, deck: deckP, support: conc }, print: H.cardOpts(jx, jz) });
    sky.name = 'skyway';
    const j = popup(null, null, { node: sky, x: jx, z: jz, yaw: 0.0, height: JH, level: true });
    const o = j.order + 0.5, deck = sky.userData.deck;
    for (const [dx, col] of [[-9, C.mag], [4, C.cyan]]) popup(...withGlow(P2.fromDrawing((g) => { D.rect(g, -4, 0, 8, 1.7, 0.7); D.rect(g, -3.6, 1.5, 7.2, 0.5, 0.2); }, { w: 8.2, h: 2.1 }),
      (P) => { P.gradient('#dcd6f2', '#8a82b8', 0.5); P.felt(0.5); P.draw((g) => { g.fillStyle = col; g.fillRect(-4, 0.55, 8, 0.2); g.fillStyle = C.dark; for (let i = 0; i < 6; i++) g.fillRect(-3.5 + i * 1.2, 0.95, 0.9, 0.6); g.fillStyle = C.warm; for (let i = 0; i < 6; i++) g.fillRect(-3.45 + i * 1.2, 1.0, 0.8, 0.5); }); P.innerShade(C.ink, { alpha: 0.3, blurPx: 5 }); },
      (gc) => { gc.fillRect(-4, 0.55, 8, 0.2); for (let i = 0; i < 6; i++) gc.fillRect(-3.45 + i * 1.2, 1.0, 0.8, 0.5); }), { parent: deck, x: dx, z: -1.2, order: o + (dx > 0 ? 0.2 : 0) });
    H.glowing(sky); H.lamp(jx, 7, jz + 3, 1.0, 20);
    placed.push([jx, jz, 5]);
  }
  // street furniture along the boulevard: lamps in alternating neon, vending, parked cars, people with umbrellas
  rnd = P2.rng(512);
  const along = (fx, z0, z1, step, fn) => { for (let z = z0, i = 0; z < z1; z += step, i++) fn(z, i); };
  let lampCount = 0;
  along(bx, -50, 22, 6.2, (z, i) => {
    const side = i % 2 ? 1 : -1, x = bx(z) + side * (BHALF + 0.9), col = i % 3 === 0 ? C.mag : i % 3 === 1 ? C.cyan : C.amber;
    if (!H.inFrame(x, z, 0.12, 3)) return;
    popup(...K.lamp(col), { x, z, yaw: side > 0 ? 0 : 0, scale: 1.05 });
    if (lampCount++ < 6) H.lamp(x + side * 0.8, 3.2, z + 0.5, 0.6, 12);
    if (i % 4 === 0 && free(x, z, -2)) popup(...K.vending([C.mag, C.cyan, C.violet][i % 3 === 0 ? 0 : 1]), { x: x + side * 1.2, z: z + 1.4, scale: 1.0 });
  });
  // parked and moving cars on the asphalt
  const carCols = ['#c85a8a', '#4a9ac0', '#d8a44a', '#7a6ac8', '#e0e0f0', '#4ac0a0'];
  along(bx, -46, 24, 7.3, (z, i) => {
    const x = bx(z) + (i % 2 ? 1.5 : -1.7) + (rnd() - 0.5), zz = z + (rnd() - 0.5) * 2;
    if (!H.inFrame(x, zz, 0.1, 2) || cDist(x, zz) < CHALF + 1.5) return;
    popup(...K.car(carCols[i % carCols.length], [C.warm, C.cyan][i % 2]), { x, z: zz, yaw: 0.0, scale: 1.2 });
  });
  along((x) => x, -60, 60, 8.6, (x, i) => {
    const z = csz(x) + (i % 2 ? 1.0 : -1.0), zz = z;
    if (!H.inFrame(x, zz, 0.1, 2) || bDist(x, zz) < BHALF + 1.5 || Math.hypot(x - CX, zz - CZ) < 8) return;
    popup(...K.car(carCols[(i + 3) % carCols.length], [C.warm, C.cyan][(i + 1) % 2]), { x, z: zz, yaw: 0.0, scale: 1.2 });
  });
  // the plaza crowd: people under umbrellas, a cat on a crate
  [[-5.2, 1.5, '#4a3a7a', C.mag], [-3.6, -2.6, '#30506a', C.cyan], [4.2, 1.0, '#6a3a5a', C.cyan], [5.6, -1.8, '#3a4a78', C.amber], [-1.6, 3.2, '#5a3a68', C.violet], [2.1, 3.3, '#2a5a6a', C.mag], [-7.6, -0.6, '#4a4a7a', C.amber], [8.0, 0.4, '#5a2a58', C.cyan]]
    .forEach(([dx, dz, coat, br], i) => popup(...K.person(coat, br), { x: CX + dx, z: CZ + dz + 1.2, yaw: 0, scale: 1.05 + (i % 3) * 0.06, sway: 0.15 }));
  { const x = CX - 9.5, z = CZ + 3; popup(...K.crates(), { x, z, scale: 0.9 }); popup(...K.cat(), { x: x + 0.2, z: z - 0.1, scale: 0.7 }); }
  // steam vents on the road and sidewalks (the life section makes them breathe)
  for (const [vx, vz] of [[CX + 6.4, CZ + 4.3], [CX - 6.4, CZ - 3.6], [bx(CZ + 14) + 1.2, CZ + 14], [bx(CZ - 22) - 1.4, CZ - 22], [CX + 16, csz(CX + 16) + 1.0]]) { popup(...K.vent(), { x: vx, z: vz, scale: 1.0 }); LIFE.steam.push([vx, 1.7, vz]); }

  // the city blocks: towers grow taller toward the back; their faces turn a little so two sides show
  const cellSeed = (gx, gz, salt) => (Math.imul(Math.round(gx * 10), 73856093) ^ Math.imul(Math.round(gz * 10), 19349663) ^ Math.imul(salt, 83492791)) >>> 0;
  let n = 0;
  for (let gz = -68; gz <= 26; gz += 6.4) for (let gx = -76; gx <= 76; gx += 6.4) {
    rnd = P2.rng(cellSeed(gx, gz, 5));
    const x = gx + (rnd() - 0.5) * 2 + (Math.round(gz / 6.4) % 2) * 3, z = gz + (rnd() - 0.5) * 2;
    if (!free(x, z, 1.4) || placed.some(([px, pz, pr]) => Math.hypot(x - px, z - pz) < pr + 3.6)) continue;
    if (Math.hypot(x - (CX - 20), z - (CZ - 34)) < 12) continue;
    const depth = Math.max(0, (14 - z)) / 70, hmax = 6 + depth * 26, h = Math.min(z > CZ + 2 ? 8 : 99, Math.max(5.5, hmax * (0.5 + rnd() * 0.6)));
    if (!H.inFrame(x, z, 0.1, Math.min(h, 12))) continue;
    placed.push([x, z, 3.4]);
    if (z > CZ + 10 && rnd() < 0.5) continue;
    const front = z > CZ + 2, tall = h > 13 && !front;
    tower(x, z, { w: between(4.6, 7.2), d: between(4.2, 6.2), h, tiers: tall && rnd() < 0.7 ? 2 : (h > 22 && rnd() < 0.5 ? 3 : 1), yaw: between(-0.32, 0.32), seed: 40 + (n++) * 11, base: WALLS[Math.floor(rnd() * WALLS.length)], neon: NEON[Math.floor(rnd() * NEON.length)], lit: between(0.3, 0.55) });
  }
  // second pass: low-rise shops and workshops fill the gaps between the towers
  for (let gz = -64; gz <= 24; gz += 4.2) for (let gx = -74; gx <= 74; gx += 4.2) {
    rnd = P2.rng(cellSeed(gx, gz, 6));
    const x = gx + (rnd() - 0.5) * 1.6, z = gz + (rnd() - 0.5) * 1.6;
    if (!free(x, z, 1.2) || placed.some(([px, pz, pr]) => Math.hypot(x - px, z - pz) < pr + 2.4)) continue;
    if (Math.hypot(x - (CX - 20), z - (CZ - 34)) < 10 || !H.inFrame(x, z, 0.1, 5)) continue;
    placed.push([x, z, 2.4]);
    tower(x, z, { w: between(3.2, 4.4), d: between(3, 4), h: between(3.6, 6.2), yaw: between(-0.35, 0.35), seed: 300 + (n++) * 7, base: WALLS[Math.floor(rnd() * WALLS.length)], neon: NEON[Math.floor(rnd() * 4)], lit: between(0.35, 0.6), tiers: 1 });
  }
  // blocks in front (low shops) and signs at the kerb
  rnd = P2.rng(808);
  for (let gx = -48; gx <= 52; gx += 7.4) {
    const x = gx + (rnd() - 0.5) * 3, z = 21 + rnd() * 5;
    if (!H.inFrame(x, z, 0.1, 3) || !free(x, z, 2.5)) continue;
    tower(x, z, { w: between(4.4, 6), d: 4, h: between(5.5, 8), yaw: between(-0.3, 0.3), seed: 600 + gx, base: WALLS[Math.floor(rnd() * WALLS.length)], neon: NEON[Math.floor(rnd() * 4)], lit: 0.55, tiers: 1 });
  }
  // street-level dressing around the building bases: dumpsters, crates, vending, neon pole signs
  rnd = P2.rng(909);
  for (let gz = -52; gz <= 26; gz += 3.6) for (let gx = -60; gx <= 60; gx += 3.6) {
    rnd = P2.rng(cellSeed(gx, gz, 77));
    const x = gx + (rnd() - 0.5) * 2.4, z = gz + (rnd() - 0.5) * 2.4;
    if (rnd() > 0.5 || !H.inFrame(x, z, 0.08, 1.5)) continue;
    const near = streetDist(x, z);
    if (near < 0.6 || near > 4.2 || !free(x, z, 0.5) || placed.some(([px, pz, pr]) => Math.hypot(x - px, z - pz) < Math.max(2.6, pr * 0.55))) continue;
    const k = rnd();
    if (k < 0.3) popup(...K.dumpster(), { x, z, scale: 0.9 + rnd() * 0.2 });
    else if (k < 0.55) popup(...K.crates(), { x, z, scale: 0.8 + rnd() * 0.3 });
    else if (k < 0.75) popup(...K.vending([C.mag, C.cyan, C.violet, C.amber][Math.floor(rnd() * 4)]), { x, z, scale: 0.95 });
    else popup(P2.fromDrawing((g) => { D.rect(g, -0.1, 0, 0.2, 2.6); D.rect(g, -1.3, 2.4, 2.6, 1.8, 0.25); }, { w: 2.8, h: 4.3 }), neonBoard(2.6, 1.8, NEON[Math.floor(rnd() * 4)], 5000 + gx * 3 + gz), { x, z, scale: 0.95 });
    placed.push([x, z, 1.4]);
  }
  // big blurred pieces across the bottom edge (miniature scale): near vending machines and a car
  rnd = P2.rng(303);
  for (const [sx, dz, kind] of [[-0.92, 5.8, 'car'], [-0.3, 5.0, 'vend'], [0.75, 6.2, 'car'], [0.2, 7.8, 'vend']]) {
    const p = H.groundAt(sx, -1); if (!p) continue;
    const x = p.x, z = p.z + dz;
    if (kind === 'car') popup(...K.car(carCols[Math.floor(rnd() * 6)], C.warm), { x, z, scale: 2.0 });
    else popup(...K.vending(NEON[Math.floor(rnd() * 3)]), { x, z, scale: 2.1 });
  }
}
const LIFE = { steam: [], flyers: [] };
buildWorld();

// ---- 6. life: rain streaks, steam from vents, rising neon sparks, and flying cars gliding over the rooftops -------------
{
  // flying cars: layered paper cards gliding along lanes above the street, with neon underglow; moved on the fixed clock
  const lanes = [
    { y: 16, z: CZ - 8, x0: -50, x1: 50, speed: 5.5, col: C.mag, body: '#d8d2f4', ph: 0 },
    { y: 12, z: CZ + 2, x0: -50, x1: 50, speed: -4.0, col: C.cyan, body: '#f0c8e0', ph: 0.4 },
    { y: 21, z: CZ - 16, x0: -50, x1: 50, speed: 7.0, col: C.amber, body: '#b8d8f8', ph: 0.7 },
    { y: 9, z: CZ + 8, x0: -50, x1: 50, speed: 3.4, col: C.violet, body: '#f4e0b0', ph: 0.15 },
  ];
  const cars = lanes.map((L, i) => {
    const [pts, paint] = withGlow(P2.fromDrawing((g) => { D.rect(g, -1.7, 0.5, 3.4, 0.8, 0.35); D.rect(g, -0.9, 1.1, 1.8, 0.75, 0.35); D.rect(g, -1.4, 0.0, 2.8, 0.32, 0.15); }, { w: 3.6, h: 2.0 }),
      (P) => { P.gradient(L.body, P2.shade(L.body, -0.3), 0.5); P.felt(0.5); P.draw((g) => { g.fillStyle = C.dark; g.fillRect(-0.75, 1.15, 1.5, 0.5); g.fillStyle = C.cyan; g.fillRect(-0.67, 1.2, 1.34, 0.4); g.fillStyle = L.col; g.fillRect(-1.4, 0.0, 2.8, 0.3); g.fillStyle = C.warm; g.fillRect(1.45, 0.8, 0.2, 0.25); g.fillStyle = C.mag; g.fillRect(-1.65, 0.8, 0.2, 0.25); }); P.innerShade(C.ink, { alpha: 0.3, blurPx: 5 }); },
      (gc) => { gc.fillRect(-0.67, 1.2, 1.34, 0.4); gc.fillRect(-1.4, 0.0, 2.8, 0.3); gc.fillRect(1.45, 0.8, 0.2, 0.25); gc.fillRect(-1.65, 0.8, 0.2, 0.25); });
    const m = makeCard(pts, { paint, paper: H.paper, seed: 900 + i, thickness: 0.1, edgeWidth: 0.08, pxPerUnit: 40, folds: [], back: 'mirror' });
    const grp = new H.THREE.Group(); grp.add(m); grp.scale.setScalar(1.4); H.scene.add(grp); H.glowing(grp);
    return { grp, L };
  });
  H.onStep((t) => { for (const { grp, L } of cars) { const span = L.x1 - L.x0, u = ((((t * Math.abs(L.speed)) / span + L.ph) % 1) + 1) % 1; grp.position.set(L.speed > 0 ? L.x0 + u * span : L.x1 - u * span, L.y + Math.sin(t * 0.9 + L.ph * 8) * 0.25, L.z); grp.rotation.y = L.speed > 0 ? 0 : Math.PI; grp.rotation.z = Math.sin(t * 0.7 + L.ph * 5) * 0.02; } });
  const life = createLife({ scene: H.scene, camera: H.camera, heroHeight: H.heroHeight, seed: 61, wind: [-0.2, 0.15] });
  life.fallers({ count: 220, cut: 'streak', streak: true, colors: [C.rain, '#c8d6ff'], size: [0.16, 0.26], fall: [3.2, 4.6], land: 0.5, ws: 0.2 });
  life.puffs({ at: LIFE.steam, perEmitter: 3, life: 4.0, rise: 0.5, size: [0.3, 0.7], colors: ['#d8d4f4', '#c4bee8'] });
  life.motes({ count: 40, cut: 'disc', colors: [C.mag, C.cyan, C.amber], size: [0.07, 0.12], rise: 0.3, glow: 1, height: [0.5, 3.5], speed: [0.1, 0.3] });
  life.setNight(1);
  life.reset(H.target);
  H.onStep((t, dt) => life.update(dt, H.target));
  H.onRestart(() => life.reset(H.target));
}
H.start();
