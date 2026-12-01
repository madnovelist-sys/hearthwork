// Things for scenes: the midsummer bonfire, bread baking on hot stones, a loom
// by the door, a funeral bier, lamps floating on the river... Each is drawn from
// its painting (art/items/<era>/prop_<name>_<era>.png, see art/BRIEFS-GEMINI.md)
// once there is one; until then, a simple stand-in drawn here, in the same warm
// colours. Sizes are against a grown-up `u` px tall, standing on (x, y).
import { drawArt } from './items';

export type PropKind =
  | 'bonfire' | 'small-fire' | 'bread-stones' | 'stew-pot' | 'paint-pot' | 'loom' | 'mead-jar' | 'garland'
  | 'bier' | 'smoking-rack' | 'snowman' | 'basket' | 'pole';
/** Things held: drawn at the hands, or (a mask) over the face. */
export type HeldKind = 'drum' | 'mask' | 'baby' | 'lamp';

/** Each prop's painting, and how tall it stands against a grown-up. */
const ART: Partial<Record<PropKind | HeldKind, [string, number]>> = {
  bonfire: ['bonfire', 2.0], 'bread-stones': ['bread-stones', 0.42], loom: ['loom', 1.15], bier: ['bier', 0.42],
  'smoking-rack': ['smoking-rack', 1.0], 'paint-pot': ['paint-pot', 0.16], 'mead-jar': ['mead-jar', 0.42], garland: ['garland', 0.3],
  pole: ['midsummer-pole', 3.0], drum: ['frame-drum', 0.3], mask: ['harvest-mask', 0.24], lamp: ['lamp', 0.09],
  basket: ['basket:empty', 0.31],
};

const ellipse = (g: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number) => { g.beginPath(); g.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, Math.PI * 2); };

/** A small fire: a glow, and tongues of flame. */
function flames(g: CanvasRenderingContext2D, x: number, y: number, size: number, now: number, seed: number) {
  const was = g.globalCompositeOperation;
  g.globalCompositeOperation = 'lighter';
  const f = Math.sin(now / 110 + seed) * 0.5 + 0.5;
  const r = size * 1.3;
  const grad = g.createRadialGradient(x, y - size * 0.3, 0, x, y - size * 0.3, r);
  grad.addColorStop(0, `rgba(255,180,80,${0.22 + f * 0.12})`);
  grad.addColorStop(1, 'rgba(255,180,80,0)');
  g.fillStyle = grad;
  g.fillRect(x - r, y - size * 0.3 - r, r * 2, r * 2);
  for (let i = 0; i < 5; i++) {
    const ph = now / (70 + i * 17) + i * 1.7 + seed;
    const h = size * (0.55 + 0.45 * (Math.sin(ph) * 0.5 + 0.5) + (i === 2 ? 0.35 : 0));
    const x0 = x + (i - 2) * size * 0.16;
    const wob = Math.sin(ph * 1.7) * size * 0.1;
    const w = size * 0.17;
    const tg = g.createLinearGradient(x0, y, x0, y - h);
    tg.addColorStop(0, 'rgba(255,140,40,0.75)');
    tg.addColorStop(0.5, 'rgba(255,200,80,0.6)');
    tg.addColorStop(1, 'rgba(255,240,170,0)');
    g.fillStyle = tg;
    g.beginPath();
    g.moveTo(x0 - w, y);
    g.quadraticCurveTo(x0 - w * 0.8 + wob * 0.5, y - h * 0.5, x0 + wob, y - h);
    g.quadraticCurveTo(x0 + w * 0.8 + wob * 0.5, y - h * 0.5, x0 + w, y);
    g.closePath();
    g.fill();
  }
  g.globalCompositeOperation = was;
}

/** Logs leaning together in a cone (or a low pile, for a small fire): the back ones first. */
function logs(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, front: boolean | null = null) {
  g.lineCap = 'round';
  const n = 9;
  for (let i = 0; i < n; i++) {
    // Round the cone: the feet on an ellipse on the ground, the tops together.
    const a = (i / n) * Math.PI * 2 + 0.2;
    const fx = x + Math.cos(a) * w * 0.5, fy = y + Math.sin(a) * w * 0.2;
    const isFront = Math.sin(a) > 0;
    if (front !== null && isFront !== front) continue;
    const tx = x + Math.cos(a) * w * 0.06, ty = y - h;
    g.strokeStyle = '#4E3322'; g.lineWidth = Math.max(1.4, w * 0.1);
    g.beginPath(); g.moveTo(fx, fy); g.lineTo(tx, ty); g.stroke();
    g.strokeStyle = i % 3 === 0 ? '#9A6A45' : i % 3 === 1 ? '#86593A' : '#A87A50'; g.lineWidth = Math.max(1, w * 0.065);
    g.beginPath(); g.moveTo(fx, fy); g.lineTo(tx, ty); g.stroke();
  }
}

/** A big fire: a bed of embers, the logs, and flames up through them, sparks rising. */
function bonfire(g: CanvasRenderingContext2D, x: number, y: number, u: number, now: number, seed: number, dark: boolean) {
  const w = u * 0.95, h = u * 1.05;
  const glow = g.createRadialGradient(x, y, 0, x, y, w * 0.7);
  glow.addColorStop(0, 'rgba(255,120,40,0.75)');
  glow.addColorStop(1, 'rgba(160,60,20,0)');
  g.fillStyle = glow; ellipse(g, x, y, w * 0.7, w * 0.3); g.fill();
  logs(g, x, y, w, h, false);
  // Flames: layered tongues, dark orange at the back to pale yellow in the heart (glowing, after
  // dark; by day, painted over what's behind, or they'd bleach to white).
  const was = g.globalCompositeOperation;
  if (dark) g.globalCompositeOperation = 'lighter';
  const layers: [string, number, number][] = dark
    ? [['rgba(230,90,30,0.55)', 1, 1], ['rgba(255,150,50,0.6)', 0.78, 0.85], ['rgba(255,220,120,0.65)', 0.5, 0.62]]
    : [['rgba(214,84,32,0.85)', 1, 1], ['rgba(246,140,48,0.85)', 0.78, 0.85], ['rgba(255,206,96,0.9)', 0.5, 0.62]];
  for (const [col, sw, sh] of layers) {
    for (let i = 0; i < 6; i++) {
      const ph = now / (85 + i * 19) + i * 2.1 + seed;
      const fx = x + (i - 2.5) * w * 0.13 * sw;
      const fh = h * sh * (0.75 + 0.35 * (Math.sin(ph) * 0.5 + 0.5)) * (1 - Math.abs(i - 2.5) * 0.12);
      const fw = w * 0.16 * sw;
      const lean = Math.sin(ph * 1.6) * w * 0.07;
      g.fillStyle = col;
      g.beginPath();
      g.moveTo(fx - fw, y - h * 0.05);
      g.bezierCurveTo(fx - fw * 1.1, y - fh * 0.45, fx + lean - fw * 0.4, y - fh * 0.8, fx + lean, y - fh);
      g.bezierCurveTo(fx + lean + fw * 0.4, y - fh * 0.8, fx + fw * 1.1, y - fh * 0.45, fx + fw, y - h * 0.05);
      g.closePath();
      g.fill();
    }
  }
  sparks(g, x, y, u, w, h, now, seed);
  g.globalCompositeOperation = was;
  logs(g, x, y, w, h * 0.92, true);
}

/** The bonfire's flames again, bright, over the dark of night (as the hearth's fire is). */
export function bonfireGlow(g: CanvasRenderingContext2D, x: number, y: number, u: number, now: number, seed: number, night: number) {
  if (night <= 0.05) return;
  const w = u * 0.95, h = u * 1.05;
  const was = g.globalCompositeOperation;
  const alpha = g.globalAlpha;
  g.globalCompositeOperation = 'lighter';
  g.globalAlpha = Math.min(1, night * 1.2);
  for (const [col, sw, sh] of [['rgba(255,120,40,0.5)', 0.85, 0.9], ['rgba(255,210,110,0.55)', 0.5, 0.65]] as [string, number, number][]) {
    for (let i = 0; i < 6; i++) {
      const ph = now / (85 + i * 19) + i * 2.1 + seed;
      const fx = x + (i - 2.5) * w * 0.13 * sw;
      const fh = h * sh * (0.75 + 0.35 * (Math.sin(ph) * 0.5 + 0.5)) * (1 - Math.abs(i - 2.5) * 0.12);
      const fw = w * 0.16 * sw;
      const lean = Math.sin(ph * 1.6) * w * 0.07;
      g.fillStyle = col;
      g.beginPath();
      g.moveTo(fx - fw, y - h * 0.05);
      g.bezierCurveTo(fx - fw * 1.1, y - fh * 0.45, fx + lean - fw * 0.4, y - fh * 0.8, fx + lean, y - fh);
      g.bezierCurveTo(fx + lean + fw * 0.4, y - fh * 0.8, fx + fw * 1.1, y - fh * 0.45, fx + fw, y - h * 0.05);
      g.closePath();
      g.fill();
    }
  }
  sparks(g, x, y, u, w, h, now, seed);
  g.globalAlpha = alpha;
  g.globalCompositeOperation = was;
}

function sparks(g: CanvasRenderingContext2D, x: number, y: number, u: number, w: number, h: number, now: number, seed: number) {
  for (let i = 0; i < 10; i++) {
    const t = ((now / 1400 + i * 0.137 + seed * 0.01) % 1);
    const sx = x + Math.sin(i * 7.3 + now / 700) * w * 0.3 * t + (i - 5) * w * 0.03;
    const sy = y - h * 0.6 - t * h * 1.4;
    g.fillStyle = `rgba(255,${200 + ((i * 13) % 50)},120,${(1 - t) * 0.9})`;
    g.fillRect(sx - u * 0.012, sy - u * 0.012, u * 0.024, u * 0.024);
  }
}

/** A prop standing at (x, y): from its painting if there is one, else drawn here. `lit` for fires. */
export function drawProp(g: CanvasRenderingContext2D, kind: PropKind, x: number, y: number, u: number, dpr: number, now: number, o: { lit?: boolean; seed?: number; flip?: boolean; dark?: boolean } = {}) {
  const seed = o.seed ?? 0;
  const lit = o.lit ?? true;
  const art = ART[kind];
  if (kind === 'bonfire') {
    if (lit ? drawArt(g, 'bonfire', x, y, u * 2.0, dpr) : drawArt(g, 'bonfire-unlit', x, y, u * 1.3, dpr)) return;
    if (lit) bonfire(g, x, y, u, now, seed, !!o.dark);
    else logs(g, x, y, u * 0.95, u * 1.05);
    return;
  }
  if (kind === 'small-fire') {
    g.fillStyle = '#8C857A';
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; ellipse(g, x + Math.cos(a) * u * 0.16, y + Math.sin(a) * u * 0.07, u * 0.06, u * 0.035); g.fill(); }
    logs(g, x, y, u * 0.3, u * 0.12);
    if (lit) flames(g, x, y - u * 0.04, u * 0.28, now, seed);
    return;
  }
  if (art && drawArt(g, art[0], x, y, u * art[1], dpr, o.flip)) return;
  switch (kind) {
    case 'bread-stones': {
      // Flat stones round a bed of embers, three flatbreads on them.
      u *= 1.35;
      const glow = g.createRadialGradient(x, y - u * 0.02, 0, x, y - u * 0.02, u * 0.2);
      glow.addColorStop(0, `rgba(255,120,40,${0.55 + 0.15 * Math.sin(now / 300 + seed)})`);
      glow.addColorStop(1, 'rgba(120,40,20,0)');
      g.fillStyle = glow; ellipse(g, x, y - u * 0.02, u * 0.2, u * 0.09); g.fill();
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2 + 0.3;
        g.fillStyle = i % 2 ? '#A39C90' : '#B9AFA0';
        ellipse(g, x + Math.cos(a) * u * 0.22, y + Math.sin(a) * u * 0.1, u * 0.08, u * 0.045); g.fill();
      }
      g.fillStyle = '#E3C48C';
      for (const [dx, dy] of [[-0.16, -0.03], [0.17, 0.02], [0.02, 0.09]]) { ellipse(g, x + dx * u, y + dy * u - u * 0.02, u * 0.07, u * 0.032); g.fill(); }
      g.fillStyle = 'rgba(150,95,45,0.6)';
      for (const [dx, dy] of [[-0.16, -0.03], [0.17, 0.02], [0.02, 0.09]]) { ellipse(g, x + dx * u + u * 0.01, y + dy * u - u * 0.025, u * 0.025, u * 0.01); g.fill(); }
      return;
    }
    case 'stew-pot': {
      g.fillStyle = '#6B4A33'; ellipse(g, x, y - u * 0.1, u * 0.16, u * 0.12); g.fill();
      g.fillStyle = '#8A5A3B'; ellipse(g, x, y - u * 0.19, u * 0.13, u * 0.04); g.fill();
      g.strokeStyle = 'rgba(240,235,225,0.45)'; g.lineWidth = Math.max(0.8, u * 0.025);
      for (let i = 0; i < 2; i++) {
        const t = ((now / 1600 + i * 0.5 + seed) % 1);
        g.globalAlpha = (1 - t) * 0.8;
        g.beginPath(); g.moveTo(x + (i - 0.5) * u * 0.08, y - u * 0.22 - t * u * 0.35);
        g.quadraticCurveTo(x + (i - 0.5) * u * 0.08 + u * 0.06 * Math.sin(now / 400 + i), y - u * 0.3 - t * u * 0.35, x + (i - 0.5) * u * 0.05, y - u * 0.4 - t * u * 0.35);
        g.stroke();
      }
      g.globalAlpha = 1;
      return;
    }
    case 'paint-pot': {
      g.fillStyle = '#9A5B3A'; ellipse(g, x, y - u * 0.05, u * 0.06, u * 0.055); g.fill();
      g.fillStyle = '#B8603E'; ellipse(g, x, y - u * 0.095, u * 0.05, u * 0.018); g.fill();
      g.strokeStyle = '#7A5A3B'; g.lineWidth = Math.max(0.8, u * 0.02);
      g.beginPath(); g.moveTo(x, y - u * 0.09); g.lineTo(x + u * 0.05, y - u * 0.2); g.stroke();
      return;
    }
    case 'loom': {
      // Two posts and a beam; the cloth on the warp, red spirals woven in; clay weights below.
      const w = u * 0.55, h = u * 1.1, l = x - w / 2, r = x + w / 2;
      g.strokeStyle = '#7A4E33'; g.lineWidth = Math.max(1, u * 0.05);
      g.beginPath(); g.moveTo(l, y); g.lineTo(l + u * 0.06, y - h); g.moveTo(r, y); g.lineTo(r - u * 0.06, y - h); g.moveTo(l, y - h * 0.95); g.lineTo(r, y - h * 0.95); g.stroke();
      g.fillStyle = '#E6D8B8'; g.fillRect(l + u * 0.06, y - h * 0.92, w - u * 0.12, h * 0.45);
      g.strokeStyle = '#B8603E'; g.lineWidth = Math.max(0.7, u * 0.025);
      for (let i = 0; i < 2; i++) { g.beginPath(); g.arc(x + (i - 0.5) * w * 0.4, y - h * 0.72, u * 0.06, 0, Math.PI * 1.6); g.stroke(); }
      g.strokeStyle = 'rgba(230,216,184,0.7)'; g.lineWidth = Math.max(0.5, u * 0.012);
      for (let i = 0; i < 6; i++) { const wx = l + u * 0.1 + (i * (w - u * 0.2)) / 5; g.beginPath(); g.moveTo(wx, y - h * 0.47); g.lineTo(wx, y - h * 0.2); g.stroke(); }
      g.fillStyle = '#B5704A';
      for (let i = 0; i < 6; i++) { ellipse(g, l + u * 0.1 + (i * (w - u * 0.2)) / 5, y - h * 0.17, u * 0.03, u * 0.035); g.fill(); }
      return;
    }
    case 'mead-jar': {
      g.fillStyle = '#A8673F'; ellipse(g, x, y - u * 0.17, u * 0.13, u * 0.17); g.fill();
      g.fillStyle = '#E8D9B5'; g.fillRect(x - u * 0.12, y - u * 0.2, u * 0.24, u * 0.03);
      g.fillStyle = '#8A5A3B'; g.fillRect(x - u * 0.05, y - u * 0.37, u * 0.1, u * 0.05);
      return;
    }
    case 'garland': {
      // An arc of green over the well, bright with flowers.
      g.strokeStyle = '#6E9A4A'; g.lineWidth = Math.max(1.2, u * 0.06); g.lineCap = 'round';
      g.beginPath(); g.moveTo(x - u * 0.4, y - u * 0.55); g.quadraticCurveTo(x, y - u * 0.25, x + u * 0.4, y - u * 0.55); g.stroke();
      const cols = ['#F2E6A0', '#E7A1B0', '#FFFFFF', '#F0B65A'];
      for (let i = 0; i < 9; i++) {
        const t = i / 8, bx = x - u * 0.4 + t * u * 0.8, by = y - u * 0.55 + Math.sin(t * Math.PI) * u * 0.15;
        g.fillStyle = cols[i % cols.length]; ellipse(g, bx, by, u * 0.035, u * 0.03); g.fill();
      }
      return;
    }
    case 'bier': {
      // Two poles, and the body on them wrapped in pale linen, flowers laid on it.
      g.strokeStyle = '#7A4E33'; g.lineWidth = Math.max(1, u * 0.04);
      g.beginPath(); g.moveTo(x - u * 0.5, y - u * 0.02); g.lineTo(x + u * 0.5, y - u * 0.08); g.moveTo(x - u * 0.45, y + u * 0.05); g.lineTo(x + u * 0.55, y - u * 0.01); g.stroke();
      g.fillStyle = '#EDE6D6'; ellipse(g, x + u * 0.02, y - u * 0.08, u * 0.36, u * 0.09); g.fill();
      g.fillStyle = 'rgba(120,100,80,0.25)'; ellipse(g, x + u * 0.04, y - u * 0.04, u * 0.33, u * 0.04); g.fill();
      for (const [dx, c] of [[-0.1, '#E7A1B0'], [0.05, '#F2E6A0'], [0.18, '#FFFFFF']] as const) { g.fillStyle = c; ellipse(g, x + dx * u, y - u * 0.15, u * 0.03, u * 0.025); g.fill(); }
      return;
    }
    case 'smoking-rack': {
      const w = u * 0.75, h = u * 0.95;
      g.strokeStyle = '#6E4630'; g.lineWidth = Math.max(1.4, u * 0.07); g.lineCap = 'round';
      g.beginPath(); g.moveTo(x - w / 2, y); g.lineTo(x - w / 4, y - h); g.moveTo(x + w / 2, y); g.lineTo(x + w / 4, y - h); g.moveTo(x - w / 3.2, y - h * 0.92); g.lineTo(x + w / 3.2, y - h * 0.92); g.stroke();
      for (let i = 0; i < 4; i++) {
        const fx = x - w / 4.5 + (i * w) / 6.7;
        g.fillStyle = '#9C7B4E'; ellipse(g, fx, y - h * 0.7, u * 0.05, u * 0.16); g.fill();
        g.fillStyle = 'rgba(235,215,170,0.6)'; ellipse(g, fx - u * 0.012, y - h * 0.74, u * 0.018, u * 0.1); g.fill();
      }
      drawProp(g, 'small-fire', x, y + u * 0.02, u * 0.8, dpr, now, { seed });
      g.fillStyle = 'rgba(225,222,215,0.35)';
      for (let i = 0; i < 3; i++) { const t = (now / 2200 + i / 3 + seed) % 1; ellipse(g, x + Math.sin(now / 900 + i) * u * 0.1, y - h * (0.6 + t * 0.9), u * (0.08 + t * 0.12), u * (0.05 + t * 0.07)); g.fill(); }
      return;
    }
    case 'snowman': {
      g.fillStyle = '#F2F5F7';
      ellipse(g, x, y - u * 0.16, u * 0.2, u * 0.16); g.fill();
      ellipse(g, x, y - u * 0.42, u * 0.14, u * 0.12); g.fill();
      ellipse(g, x, y - u * 0.6, u * 0.09, u * 0.08); g.fill();
      g.fillStyle = 'rgba(150,170,190,0.45)'; ellipse(g, x + u * 0.06, y - u * 0.12, u * 0.12, u * 0.09); g.fill();
      g.fillStyle = '#3A2E26'; for (const dx of [-0.03, 0.03]) { ellipse(g, x + dx * u, y - u * 0.62, u * 0.012, u * 0.012); g.fill(); }
      g.strokeStyle = '#7A4E33'; g.lineWidth = Math.max(0.8, u * 0.02);
      g.beginPath(); g.moveTo(x - u * 0.12, y - u * 0.44); g.lineTo(x - u * 0.28, y - u * 0.56); g.moveTo(x + u * 0.12, y - u * 0.44); g.lineTo(x + u * 0.27, y - u * 0.52); g.stroke();
      return;
    }
    case 'basket': {
      g.fillStyle = '#B08A55'; ellipse(g, x, y - u * 0.08, u * 0.13, u * 0.09); g.fill();
      g.strokeStyle = '#8A6A3E'; g.lineWidth = Math.max(0.6, u * 0.015);
      for (let i = 0; i < 3; i++) { ellipse(g, x, y - u * (0.05 + i * 0.03), u * 0.12, u * 0.04); g.stroke(); }
      return;
    }
    case 'pole': {
      g.strokeStyle = '#8A5A3B'; g.lineWidth = Math.max(1.2, u * 0.06);
      g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - u * 2.6); g.stroke();
      const cols = ['#B8603E', '#E2B85A', '#E8EEF2', '#6E9A4A'];
      for (let i = 0; i < 4; i++) {
        g.strokeStyle = cols[i]; g.lineWidth = Math.max(0.8, u * 0.03);
        const sw = Math.sin(now / 700 + i) * u * 0.08;
        g.beginPath(); g.moveTo(x, y - u * 2.5); g.quadraticCurveTo(x + (i - 1.5) * u * 0.25 + sw, y - u * 2.0, x + (i - 1.5) * u * 0.35 + sw * 2, y - u * 1.6); g.stroke();
      }
      g.fillStyle = '#6E9A4A'; ellipse(g, x, y - u * 2.6, u * 0.18, u * 0.12); g.fill();
      return;
    }
  }
}

/** Something held: a drum and its beater, a straw mask over the face, a swaddled baby, a lamp. */
export function drawHeld(g: CanvasRenderingContext2D, kind: HeldKind, x: number, y: number, u: number, dpr: number, now: number, seed = 0) {
  if (kind === 'drum') {
    const beat = Math.abs(Math.sin(now / 160 + seed));
    if (drawArt(g, 'frame-drum', x, y + u * 0.12, u * 0.3, dpr)) return;
    g.fillStyle = '#E6D2A8'; ellipse(g, x, y, u * 0.13, u * 0.12); g.fill();
    g.strokeStyle = '#8A5A3B'; g.lineWidth = Math.max(0.8, u * 0.025); ellipse(g, x, y, u * 0.13, u * 0.12); g.stroke();
    g.strokeStyle = '#B8603E'; g.lineWidth = Math.max(0.6, u * 0.015); g.beginPath(); g.arc(x, y, u * 0.05, 0, Math.PI * 1.7); g.stroke();
    g.strokeStyle = '#7A4E33'; g.lineWidth = Math.max(0.7, u * 0.02);
    g.beginPath(); g.moveTo(x + u * 0.16, y - u * 0.02 - beat * u * 0.08); g.lineTo(x + u * 0.05, y + u * 0.02 - beat * u * 0.03); g.stroke();
    return;
  }
  if (kind === 'mask') {
    if (drawArt(g, 'harvest-mask', x, y + u * 0.12, u * 0.24, dpr)) return;
    g.fillStyle = '#E2B85A'; ellipse(g, x, y, u * 0.1, u * 0.12); g.fill();
    g.strokeStyle = '#C9A55C'; g.lineWidth = Math.max(0.6, u * 0.015);
    for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2; g.beginPath(); g.moveTo(x + Math.cos(a) * u * 0.1, y + Math.sin(a) * u * 0.12); g.lineTo(x + Math.cos(a) * u * 0.17, y + Math.sin(a) * u * 0.19); g.stroke(); }
    g.fillStyle = '#3A2E26';
    for (const dx of [-0.035, 0.035]) { ellipse(g, x + dx * u, y - u * 0.02, u * 0.017, u * 0.022); g.fill(); }
    ellipse(g, x, y + u * 0.05, u * 0.025, u * 0.012); g.fill();
    g.strokeStyle = '#B8603E'; g.lineWidth = Math.max(0.7, u * 0.02);
    g.beginPath(); g.moveTo(x - u * 0.08, y + u * 0.1); g.lineTo(x - u * 0.12, y + u * 0.3 + Math.sin(now / 200) * u * 0.03); g.stroke();
    return;
  }
  if (kind === 'baby') {
    g.fillStyle = '#EDE6D6'; ellipse(g, x, y, u * 0.12, u * 0.06); g.fill();
    g.fillStyle = 'rgba(120,100,80,0.25)'; ellipse(g, x + u * 0.02, y + u * 0.025, u * 0.1, u * 0.025); g.fill();
    g.fillStyle = '#D9A47E'; ellipse(g, x - u * 0.08, y - u * 0.01, u * 0.035, u * 0.035); g.fill();
    return;
  }
  // A lamp in the hand.
  lampGlow(g, x, y, u, now, seed, 1);
}

/** A little clay lamp, lit (in the hand, or floating on the water). */
export function lampGlow(g: CanvasRenderingContext2D, x: number, y: number, u: number, now: number, seed: number, alpha: number) {
  if (alpha <= 0) return;
  const was = g.globalAlpha;
  g.globalAlpha = was * alpha;
  if (!drawArt(g, 'lamp', x, y, u * 0.09, 1)) { g.fillStyle = '#A8673F'; ellipse(g, x, y - u * 0.015, u * 0.045, u * 0.02); g.fill(); }
  const f = 0.75 + 0.25 * Math.sin(now / 130 + seed * 3);
  const c = g.globalCompositeOperation;
  g.globalCompositeOperation = 'lighter';
  const grad = g.createRadialGradient(x, y - u * 0.06, 0, x, y - u * 0.06, u * 0.22);
  grad.addColorStop(0, `rgba(255,200,110,${0.5 * f})`);
  grad.addColorStop(1, 'rgba(255,200,110,0)');
  g.fillStyle = grad; g.fillRect(x - u * 0.22, y - u * 0.28, u * 0.44, u * 0.44);
  g.fillStyle = `rgba(255,236,170,${0.9 * f})`; ellipse(g, x, y - u * 0.06, u * 0.015, u * 0.03); g.fill();
  g.globalCompositeOperation = c;
  g.globalAlpha = was;
}

/** Rings spreading on the water (a stone skipped, a splash), `t` 0–1 through it. */
export function ripple(g: CanvasRenderingContext2D, x: number, y: number, u: number, t: number) {
  if (t < 0 || t > 1) return;
  g.strokeStyle = `rgba(235,245,250,${(1 - t) * 0.7})`;
  g.lineWidth = Math.max(0.6, u * 0.02);
  for (let i = 0; i < 2; i++) {
    const r = u * (0.05 + (t + i * 0.25) * 0.25);
    ellipse(g, x, y, r, r * 0.45); g.stroke();
  }
}

/** A speech bubble's mark: talking (dots), a riddle (?), angry words (!), a song (a note). */
export type Glyph = 'dots' | '?' | '!' | 'note';
