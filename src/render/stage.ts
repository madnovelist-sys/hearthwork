// Happenings, staged: where each one is held, who stands where and does what,
// and what's set out for it. The simulation says what's going on and who's in it
// (sim/scenes.ts); this works out the place (the hearth, the high ground, the
// water's edge, someone's door, a tree near home, the graveyard) and a part for
// each person (dancing in the ring, watching, crouched at the bread stones,
// climbing, bearing the bier), and the villagers on screen go and play them
// (render/walkers.ts). A funeral gathers at the house first, then walks behind
// the bier to the burial ground (or the pyre, the platform, the landing).
import { happeningsNow } from '../sim/scenes';
import { hashString } from '../sim/rng';
import { TERRAIN, TREE, type Building, type GameState, type Happening, type Person } from '../sim/types';
import { ageOf, seasonIndex } from '../sim/world';
import { snowOnGround } from '../sim/weather';
import type { Item } from './items';
import { placement, treeSpot } from './layout';
import type { Glyph, HeldKind, PropKind } from './props';

export type Act = 'stand' | 'crouch' | 'dance' | 'drum' | 'paint' | 'climb' | 'mourn' | 'talk' | 'bend' | 'bring' | 'slide' | 'throw';

/** Someone's part in a happening. */
export interface Part {
  hid: number;
  /** Bumped when the part moves on (a funeral leaving the house), so they set off again. */
  v: number;
  /** Where they stand, and what they face. */
  x: number; y: number; fx: number; fy: number;
  act: Act;
  /** Dancing (or walking, with a baby) round a middle. */
  ring?: { cx: number; cy: number; r: number; a: number; speed: number };
  bubble?: Glyph;
  held?: HeldKind;
  /** Brought from home and set down on arrival (firewood, a basket of bread). */
  item?: Item;
  /** Up the tree: the trunk. */
  climbTo?: { x: number; y: number };
  /** One of the two carrying the bier. */
  bears?: boolean;
  /** Sliding out onto the ice, to here and back. */
  slideTo?: { x: number; y: number };
}

export interface Staged {
  h: Happening;
  /** For the everyday doings the stage makes up itself (not in the simulation): when it's over. */
  ends?: number;
  /** The middle of it (what "Show me" looks at). */
  cx: number; cy: number;
  start: number;
  phase: number;
  parts: Map<number, Part>;
  props: { kind: PropKind; x: number; y: number; lit?: boolean; flip?: boolean }[];
  lamps?: { x: number; y: number; dx: number; dy: number; t0: number }[];
  ripples?: { x: number; y: number; dx: number; dy: number; every: number; seed: number; skip: boolean }[];
  bier?: { x: number; y: number; bearers?: [number, number]; burn?: boolean; placed?: number };
  /** Snowballs in the air: from, to, when thrown. */
  balls?: { fx: number; fy: number; tx: number; ty: number; t0: number }[];
}

/** What the stage needs from the villagers on screen: their ground, and where they are. */
export interface Ground {
  doorFor(s: GameState, b: Building): { x: number; y: number };
  near(s: GameState, c: { x: number; y: number }, r: number, h: number): { x: number; y: number } | null;
  shoreSpot(s: GameState, c: { x: number; y: number }, h: number): { x: number; y: number } | null;
  fire(s: GameState): { x: number; y: number };
  standable(s: GameState, x: number, y: number): boolean;
  has(id: number): boolean;
}

/** The ways a village keeps that can be seen any day, and what doing them looks like. */
const EVERYDAY: Record<string, Happening['kind']> = {
  'stone-bread': 'bake', 'painted-doorposts': 'paint', 'spiral-cloth': 'weave', 'coiled-baskets': 'basket',
  'smoked-fish': 'smoke-fish', 'frame-drums': 'drums', 'winter-riddles': 'riddles', 'ancestor-songs': 'song',
};
/** Seasons they're done in (any, if not given): the doorposts in spring, fish in summer and autumn, riddles in winter. */
const WHEN: Record<string, number[]> = { 'painted-doorposts': [0], 'smoked-fish': [1, 2], 'winter-riddles': [3] };

/** Who matters most, when someone's wanted in two places at once. */
const PRIORITY: Partial<Record<Happening['kind'], number>> = { funeral: 9, wedding: 8, naming: 7, midsummer: 6, 'first-snow': 6, masks: 6, lamps: 6, 'herd-fires': 5, 'dress-well': 5 };
const HOLY = ['graveyard', 'pyre', 'skyplatform', 'tomb', 'landing', 'barrow'];
/** Things too low to hide anyone behind them. */
const FLAT = new Set(['field', 'pen', 'graveyard', 'dock', 'bridge', 'landing', 'pyre', 'hearth', 'spring', 'stones', 'barrow', 'cairn', 'stone', 'well']);
/** How high some buildings stand (as a share of the ground they hide behind them, in tiles of depth). */
const TALL: Partial<Record<string, number>> = { tent: 1.8, leanto: 1.5, hut: 2.6, stall: 2, shrine: 2.4, granary: 3, kiln: 2.6, furnace: 2.6, bighouse: 4, hall: 4.5, temple: 5, townhouse: 4, guildhall: 4.5, alehouse: 3.5, bigtree: 5, grove: 3, skyplatform: 3, tomb: 2 };
/** A funeral waits at the house this long before setting off. */
export const FUNERAL_GATHER_MS = 14_000;

export class Stage {
  readonly staged = new Map<number, Staged>();
  private byPerson = new Map<number, Part>();
  private named = new Set<number>();

  constructor(private ground: Ground) {}

  /** Each frame: stage what's begun, let go of what's over, move funerals on. */
  update(s: GameState, now: number) {
    const live = happeningsNow(s).filter((h) => h.day <= s.day);
    const ids = new Set(live.map((h) => h.id));
    let changed = false;
    for (const [id, st] of [...this.staged.entries()]) {
      if (st.ends !== undefined ? now < st.ends : ids.has(id)) continue;
      this.staged.delete(id);
      changed = true;
    }
    // Anyone named in something going on is kept for it (not swept up in a feast's crowd).
    this.named = new Set(live.flatMap((h) => h.people));
    // Most important first, so they get first call on people.
    live.sort((a, b) => (PRIORITY[b.kind] ?? 3) - (PRIORITY[a.kind] ?? 3) || a.id - b.id);
    for (const h of live) {
      if (this.staged.has(h.id)) continue;
      const st = this.stage(s, h, now);
      if (st) { this.staged.set(h.id, st); changed = true; }
    }
    for (const st of this.staged.values()) {
      if (st.h.kind === 'funeral' && st.phase === 0 && now - st.start > FUNERAL_GATHER_MS) { this.onward(s, st); changed = true; }
    }
    // Now and then, someone keeping one of the village's ways, just because it's how things are done.
    if (now - this.everydayAt > 5000) {
      this.everydayAt = now;
      if (this.everyday(s, now)) changed = true;
    }
    if (changed) this.index();
  }

  private everydayAt = 0;
  private nextEveryday = 0;

  /**
   * The village's ways, kept: bread baked on the hot stones by the door, the doorposts painted in
   * spring, a loom by the door, baskets coiled, fish smoked by the water, a drum or the old songs or
   * riddles at the fire. Seen, not told: these aren't in the Chronicle (it tells of them now and
   * then); one or two at a time, more in a bigger place.
   */
  private everyday(s: GameState, now: number): boolean {
    const kept = s.culture?.kept;
    if (!kept?.length) return false;
    const going = [...this.staged.values()].filter((st) => st.ends !== undefined).length;
    const people = s.people.filter((p) => p.alive && p.away === undefined && this.ground.has(p.id));
    if (going >= 1 + Math.floor(people.length / 70)) return false;
    const season = seasonIndex(s.day);
    const tick = Math.floor(now / 5000);
    // Winter: the children are out on the ice, or throwing snow at each other.
    if ((s.weather?.ice || snowOnGround(s)) && hashString(`wg${tick}`) % 2 === 0 && this.winterGame(s, people, now, tick)) return true;
    const ways = kept.map((k) => ({ id: k.id, kind: EVERYDAY[k.id] })).filter((w): w is { id: string; kind: Happening['kind'] } => !!w.kind && (WHEN[w.id]?.includes(season) ?? true));
    if (!ways.length) return false;
    const way = ways[hashString(`ev${tick}`) % ways.length];
    const busy = new Set(this.byPerson.keys());
    const keepers = people.filter((p) => p.customs?.includes(way.id) && ageOf(s, p) >= 14 && !p.sick && !p.injured && !busy.has(p.id) && !this.named.has(p.id)
      && (way.kind !== 'smoke-fish' || p.job === 'fisher' || p.job === 'gatherer'));
    if (!keepers.length) return false;
    // Someone doing it where it can be seen (not tucked behind the next row of houses, or a tree).
    for (let k = 0; k < 6; k++) {
      const a = keepers[hashString(`ek${tick}:${k}`) % keepers.length];
      // Someone to keep them company: whoever they live with, or another who keeps the way.
      const housemates = people.filter((p) => p !== a && p.home === a.home && ageOf(s, p) >= 4 && !busy.has(p.id));
      const b = housemates.length ? housemates[hashString(`eb${tick}`) % housemates.length] : keepers.find((p) => p !== a);
      const at = [a.id, ...(b && hashString(`ec${tick}`) % 3 ? [b.id] : [])];
      const h: Happening = { id: -(this.nextEveryday + 1), kind: way.kind, day: s.day, until: s.day, people: at };
      const st = this.stage(s, h, now);
      const main = st?.parts.get(a.id);
      if (!st || !main || this.hidden(s, main.x, main.y)) continue;
      this.nextEveryday++;
      st.ends = now + 22_000 + (hashString(`ee${tick}`) % 10_000);
      this.staged.set(h.id, st);
      return true;
    }
    return false;
  }

  /** Someone's part in what's going on, if they have one. */
  partOf(id: number): Part | undefined {
    return this.byPerson.get(id);
  }

  /** The staging of a happening (for "Show me"), if it's staged. */
  find(hid: number): Staged | undefined {
    return this.staged.get(hid);
  }

  private index() {
    this.byPerson.clear();
    const order = [...this.staged.values()].sort((a, b) => (PRIORITY[b.h.kind] ?? 3) - (PRIORITY[a.h.kind] ?? 3) || a.h.id - b.h.id);
    for (const st of order) for (const [id, part] of st.parts) if (!this.byPerson.has(id)) this.byPerson.set(id, part);
  }

  // -------------------------------------------------------------------------------------------
  // Where, and who does what

  private stage(s: GameState, h: Happening, now: number): Staged | null {
    const G = this.ground;
    const who = h.people.map((id) => s.people[id]).filter((p): p is Person => !!p && p.alive && p.away === undefined && G.has(p.id));
    const taken = new Set(this.byPerson.keys());
    const free = who.filter((p) => !taken.has(p.id) || (PRIORITY[h.kind] ?? 3) >= 7);
    const fire = G.fire(s);
    const st: Staged = { h, cx: fire.x, cy: fire.y, start: now, phase: 0, parts: new Map(), props: [] };
    const hash = (k: string) => hashString(`${h.id}:${k}`);
    const homeOf = (p: Person) => (p.home !== undefined ? s.buildings[p.home] : undefined);
    const doorOf = (p: Person) => { const b = homeOf(p); if (!b || b.removed) return null; const d = G.doorFor(s, b); return { x: d.x + 0.5, y: d.y + 0.5, b }; };
    /**
     * Somewhere by someone's house on the side facing us (a door round the back would hide it all
     * behind the roof), as near the door as can be; and the way out from the wall.
     */
    const byHouse = (p: Person) => {
      const d = doorOf(p);
      if (!d) return null;
      const pl = placement(d.b);
      let best: { x: number; y: number; ox: number; oy: number } | null = null, bd = Infinity;
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2;
        const ox = Math.cos(a), oy = Math.sin(a);
        const x = pl.cx + ox * (pl.hx + 0.55), y = pl.cy + oy * (pl.hy + 0.55);
        const ahead = x + y - (pl.cx + pl.cy);
        if (ahead < 0.2 || !G.standable(s, x, y) || !G.standable(s, x + ox * 0.6, y + oy * 0.6)) continue;
        // (Behind the next house along, it may as well be round the back.)
        const score = Math.hypot(x - d.x, y - d.y) - ahead * 0.8 + (this.hidden(s, x, y) ? 6 : 0);
        if (score < bd) { bd = score; best = { x, y, ox, oy }; }
      }
      return best ? { ...best, b: d.b, pl } : { x: d.x, y: d.y, ox: Math.sign(d.x - pl.cx) || 1, oy: Math.sign(d.y - pl.cy) || 1, b: d.b, pl };
    };
    const set = (p: Person, at: { x: number; y: number } | null, act: Act, face: { x: number; y: number }, extra: Partial<Part> = {}) => {
      if (!at) return;
      st.parts.set(p.id, { hid: h.id, v: 0, x: at.x, y: at.y, fx: face.x, fy: face.y, act, ...extra });
    };
    /**
     * A ring of n places round c (each one somewhere to stand), starting at angle a0; where the ring
     * runs into a wall (a crowded street), the nearest open ground instead.
     */
    const ring = (c: { x: number; y: number }, r: number, n: number, a0: number) => {
      const out: { x: number; y: number }[] = [];
      const near = (x: number, y: number) => out.some((o) => Math.hypot(o.x - x, o.y - y) < 0.32);
      for (let i = 0; i < n; i++) {
        const a = a0 + (i * Math.PI * 2) / Math.max(1, n);
        let spot: { x: number; y: number } | null = null;
        for (const dr of [0, 0.35, -0.3, 0.7, 1.1, 1.6, 2.2]) {
          const x = c.x + Math.cos(a) * (r + dr), y = c.y + Math.sin(a) * (r + dr);
          if (G.standable(s, x, y) && !near(x, y)) { spot = { x, y }; break; }
        }
        for (let k = 0; !spot && k < 6; k++) {
          const t = G.near(s, { x: Math.floor(c.x), y: Math.floor(c.y) }, r + 1.5, hash(`r${i}:${k}`));
          if (t) { const x = t.x + 0.25 + ((hash(`j${i}:${k}`) % 50) / 100), y = t.y + 0.25 + ((hash(`k${i}:${k}`) % 50) / 100); if (G.standable(s, x, y) && !near(x, y)) spot = { x, y }; }
        }
        if (spot) out.push(spot);
      }
      return out;
    };
    /** Somewhere to stand near a point (the point itself if it will do). */
    const by = (c: { x: number; y: number }, r: number, k: string) => {
      if (G.standable(s, c.x, c.y)) return { x: c.x, y: c.y };
      const t = G.near(s, { x: Math.floor(c.x), y: Math.floor(c.y) }, r, hash(k));
      return t ? { x: t.x + 0.5, y: t.y + 0.5 } : null;
    };
    /** Open ground by the water near somewhere, and which way the water lies. */
    const shore = (c: { x: number; y: number }, k: string) => this.shoreNear(s, c, hash(k));
    const crowd = () => this.crowd(s, h, st, taken);
    const youngFirst = (ps: Person[]) => ps.slice().sort((a, b) => (hash(`d${a.id}`) % 100) - (hash(`d${b.id}`) % 100));
    const dancers = (ps: Person[], max: number) => youngFirst(ps.filter((p) => { const a = ageOf(s, p); return a >= 8 && a < 46; })).slice(0, max);
    /** Dancers in a ring round c, everyone else watching from further out. */
    const feast = (c: { x: number; y: number }, ps: Person[], r1: number, r2: number, o: { held?: HeldKind; speed?: number; maxDance?: number; crouchOld?: boolean } = {}) => {
      const dance = dancers(ps, o.maxDance ?? 14);
      const spots = ring(c, r1, dance.length, hash('a') % 7);
      dance.forEach((p, i) => spots[i] && set(p, spots[i], 'dance', c, { ring: { cx: c.x, cy: c.y, r: Math.hypot(spots[i].x - c.x, spots[i].y - c.y), a: Math.atan2(spots[i].y - c.y, spots[i].x - c.x), speed: o.speed ?? 0.35 }, held: o.held }));
      const watch = ps.filter((p) => !dance.includes(p));
      const outer = ring(c, r2, watch.length, (hash('b') % 7) + 0.3);
      watch.forEach((p, i) => set(p, outer[i] ?? null, o.crouchOld && ageOf(s, p) >= 60 ? 'crouch' : 'stand', c));
    };
    const [a, b] = free;
    const season = seasonIndex(s.day);
    switch (h.kind) {
      case 'midsummer': {
        const c = this.highGround(s, fire) ?? by(fire, 5, 'hg') ?? fire;
        // (Lit for the shortest night, burning all through it.)
        st.cx = c.x; st.cy = c.y;
        st.props.push({ kind: 'bonfire', x: c.x, y: c.y });
        feast(c, [...free, ...crowd()], 1.9, 3.1, { speed: 0.45 });
        break;
      }
      case 'first-snow': {
        st.props.push({ kind: 'stew-pot', x: fire.x + 1.1, y: fire.y + 0.9 });
        const ps = [...free, ...crowd()];
        const spots = [...ring(fire, 2.0, Math.min(12, ps.length), 0.4), ...ring(fire, 3.0, Math.max(0, ps.length - 12), 0.1)];
        ps.forEach((p, i) => set(p, spots[i] ?? null, ageOf(s, p) >= 55 || i % 3 === 0 ? 'crouch' : 'stand', fire, i % 4 === 1 ? { bubble: 'dots' } : {}));
        break;
      }
      case 'masks':
        feast(fire, [...free, ...crowd()], 2.0, 3.2, { held: 'mask', speed: 0.3, crouchOld: true });
        break;
      case 'lamps': {
        const ps = [...free, ...crowd()].slice(0, 18);
        const first = shore(fire, 'l0');
        if (!first) break;
        st.cx = first.x; st.cy = first.y;
        st.lamps = [];
        // Along the bank, side by side.
        const bank = this.shores(s, first).slice(0, ps.length);
        ps.forEach((p, i) => {
          const sp = bank[i];
          if (!sp) return;
          set(p, sp, i % 2 ? 'stand' : 'crouch', { x: sp.x + sp.wx, y: sp.y + sp.wy }, i % 2 ? {} : { held: 'lamp' });
          if (i % 2 === 0) st.lamps!.push({ x: sp.x + sp.wx * 0.7, y: sp.y + sp.wy * 0.7, dx: sp.wx * 0.05 + 0.02, dy: sp.wy * 0.05 + 0.015, t0: now + 7000 + i * 700 });
        });
        break;
      }
      case 'herd-fires': {
        const pen = this.nearest(s, fire, (x) => x.kind === 'pen');
        if (!pen) break;
        const d = G.doorFor(s, pen);
        const c = { x: d.x + 0.5, y: d.y + 0.5 };
        st.cx = c.x; st.cy = c.y;
        const away = { x: c.x - (placement(pen).cx - c.x), y: c.y - (placement(pen).cy - c.y) };
        const side = { x: -(away.y - c.y), y: away.x - c.x };
        const n = Math.hypot(side.x, side.y) || 1;
        for (const k of [-1, 1]) { const f = by({ x: c.x + (side.x / n) * 1.1 * k + (away.x - c.x) * 0.6, y: c.y + (side.y / n) * 1.1 * k + (away.y - c.y) * 0.6 }, 1, `f${k}`); if (f) st.props.push({ kind: 'small-fire', x: f.x, y: f.y }); }
        const ps = [...free, ...crowd().slice(0, 10)];
        const spots = ring(c, 2.2, ps.length, 0.2);
        ps.forEach((p, i) => set(p, spots[i] ?? null, p.job === 'herder' ? 'bend' : 'stand', c));
        break;
      }
      case 'dress-well': {
        const wells = s.buildings.filter((x) => x.kind === 'well' && x.built && !x.removed).slice(0, 4);
        if (!wells.length) break;
        for (const w of wells) { const p = placement(w); st.props.push({ kind: 'garland', x: p.cx, y: p.cy + 0.05 }); }
        const c0 = placement(wells[0]);
        st.cx = c0.cx; st.cy = c0.cy;
        const ps = [...free, ...crowd().slice(0, 4 * wells.length)];
        ps.forEach((p, i) => {
          const w = wells[i % wells.length], c = placement(w);
          const spots = ring({ x: c.cx, y: c.cy }, 1.3, 4, (i >> 2) * 1.57 + 0.4);
          set(p, spots[(i / wells.length) | 0] ?? null, i % 3 === 0 ? 'bend' : 'stand', { x: c.cx, y: c.cy }, i % 4 === 2 ? { bubble: 'dots' } : {});
        });
        break;
      }
      case 'wedding': {
        if (!a || !b) break;
        const at = h.at !== undefined ? s.buildings[h.at] : undefined;
        const c = at && !at.removed ? (() => { const d = G.doorFor(s, at); return { x: d.x + 0.5, y: d.y + 0.5 }; })() : fire;
        st.cx = c.x; st.cy = c.y;
        // The two of them side by side, facing each other, in the middle of everyone.
        const pair = ring(c, 1.5, 12, hash('w') % 6).slice(0, 2);
        if (pair.length === 2) {
          pair[1] = { x: pair[0].x + (pair[1].x - pair[0].x) * 0.55, y: pair[0].y + (pair[1].y - pair[0].y) * 0.55 };
          set(a, pair[0], 'stand', pair[1]);
          set(b, pair[1], 'stand', pair[0]);
          if (s.culture?.kept.some((k) => k.id === 'wedding-mead')) {
            const j = by({ x: (pair[0].x + pair[1].x) / 2 + 0.5, y: (pair[0].y + pair[1].y) / 2 + 0.5 }, 1, 'mead');
            if (j) st.props.push({ kind: 'mead-jar', x: j.x, y: j.y });
          }
        }
        const guests = free.slice(2);
        const drums = s.culture?.kept.some((k) => k.id === 'frame-drums');
        if (drums && guests.length > 3) {
          const d = guests.shift()!;
          set(d, ring(c, 2.4, 1, (hash('dr') % 6) + 2)[0] ?? null, 'drum', c, { held: 'drum' });
        }
        feast(c, guests, 2.7, 3.4, { speed: 0.4, maxDance: Math.ceil(guests.length / 2) });
        break;
      }
      case 'funeral': {
        const dead = s.people[h.people[0]];
        const home = dead && dead.home !== undefined ? s.buildings[dead.home] : undefined;
        if (!dead || !home || home.removed) break;
        const d = G.doorFor(s, home);
        const c = { x: d.x + 0.5, y: d.y + 0.5 };
        st.cx = c.x; st.cy = c.y;
        st.bier = { x: c.x, y: c.y };
        const ps = free.filter((p) => p.id !== dead.id);
        const spots = ring(c, 1.3, ps.length, 0.3);
        ps.forEach((p, i) => set(p, spots[i] ?? null, 'mourn', c));
        break;
      }
      case 'naming': {
        const parent = free.find((p) => ageOf(s, p) >= 14);
        if (!parent) break;
        // Carried round the hearth, slowly, the family watching.
        set(parent, ring(fire, 1.7, 1, hash('n') % 6)[0] ?? null, 'dance', fire, { held: 'baby', ring: { cx: fire.x, cy: fire.y, r: 1.7, a: hash('n') % 6, speed: 0.12 } });
        const rest = free.filter((p) => p !== parent && ageOf(s, p) >= 2);
        const spots = ring(fire, 2.7, rest.length, 0.5);
        rest.forEach((p, i) => set(p, spots[i] ?? null, 'stand', fire));
        break;
      }
      // At their own door.
      case 'bake': case 'paint': case 'weave': case 'basket': {
        if (!a) break;
        const d = byHouse(a);
        if (!d) break;
        const front = { x: d.x + d.ox * 0.6, y: d.y + d.oy * 0.6 };
        st.cx = front.x; st.cy = front.y;
        if (h.kind === 'paint') {
          // At the wall, brush to it, the pot at their feet.
          set(a, { x: d.x, y: d.y }, 'paint', { x: d.pl.cx, y: d.pl.cy });
          st.props.push({ kind: 'paint-pot', x: d.x + d.oy * 0.3 + d.ox * 0.15, y: d.y - d.ox * 0.3 + d.oy * 0.15 });
        } else {
          const prop: PropKind = h.kind === 'bake' ? 'bread-stones' : h.kind === 'weave' ? 'loom' : 'basket';
          st.props.push({ kind: prop, x: front.x, y: front.y });
          set(a, { x: d.x, y: d.y }, 'crouch', front);
        }
        if (b) set(b, by({ x: front.x + d.oy * 0.8, y: front.y - d.ox * 0.8 }, 1, 'b'), 'stand', front, { bubble: 'dots' });
        break;
      }
      case 'smoke-fish': {
        if (!a) break;
        const home = doorOf(a);
        const sp = shore(home ?? fire, 'sf');
        if (!sp) break;
        st.cx = sp.x; st.cy = sp.y;
        const rack = by({ x: sp.x - sp.wy * 0.8, y: sp.y + sp.wx * 0.8 }, 1, 'rack') ?? sp;
        st.props.push({ kind: 'smoking-rack', x: rack.x, y: rack.y });
        set(a, sp, 'bend', rack);
        if (b) set(b, by({ x: sp.x + sp.wy * 0.9 - sp.wx * 0.6, y: sp.y - sp.wx * 0.9 - sp.wy * 0.6 }, 1, 'b'), 'stand', rack, { bubble: 'dots' });
        break;
      }
      // At the fire.
      case 'drums': case 'riddles': case 'song': case 'story': case 'speech': {
        if (!a) break;
        const spot = ring(fire, 2.0, 1, hash('t') % 6)[0];
        if (!spot) break;
        const glyph: Glyph = h.kind === 'riddles' ? '?' : h.kind === 'song' ? 'note' : 'dots';
        if (h.kind === 'drums') set(a, spot, 'drum', fire, { held: 'drum' });
        else set(a, spot, h.kind === 'speech' ? 'talk' : 'stand', fire, { bubble: glyph });
        const others = free.slice(1);
        const spots = ring(fire, 2.6, Math.max(4, others.length + 2), Math.atan2(spot.y - fire.y, spot.x - fire.x) + Math.PI);
        others.forEach((p, i) => {
          if (h.kind === 'drums') set(p, spot, 'dance', spot, { ring: { cx: spot.x, cy: spot.y, r: 0.8, a: i * 2, speed: 0.6 } });
          else set(p, spots[i] ?? null, 'crouch', spot, h.kind === 'riddles' ? { bubble: '?' } : {});
        });
        break;
      }
      case 'climb': {
        if (!a) break;
        const d = doorOf(a);
        const tree = this.treeNear(s, d ?? fire);
        if (!tree) break;
        const foot = by({ x: tree.x + 0.45, y: tree.y + 0.45 }, 1, 'tf');
        if (!foot) break;
        st.cx = tree.x; st.cy = tree.y;
        set(a, foot, 'climb', tree, { climbTo: { x: tree.x + 0.12, y: tree.y + 0.12 } });
        if (b) set(b, by({ x: foot.x + 0.6, y: foot.y + 0.3 }, 1, 'b'), 'stand', tree);
        break;
      }
      case 'dam': case 'skip-stones': case 'riverside': {
        if (!a) break;
        const sp = shore(doorOf(a) ?? fire, 'sh');
        if (!sp) break;
        st.cx = sp.x; st.cy = sp.y;
        const water = { x: sp.x + sp.wx, y: sp.y + sp.wy };
        set(a, sp, h.kind === 'skip-stones' ? 'stand' : h.kind === 'dam' ? 'bend' : 'crouch', water, h.kind === 'riverside' ? { bubble: 'dots' } : {});
        const beside = by({ x: sp.x - sp.wy * 0.7, y: sp.y + sp.wx * 0.7 }, 1, 'b');
        if (b) set(b, beside, h.kind === 'dam' ? 'bend' : h.kind === 'riverside' ? 'crouch' : 'stand', water, h.kind === 'riverside' ? { bubble: 'dots' } : {});
        st.ripples = [{ x: water.x + sp.wx * 0.2, y: water.y + sp.wy * 0.2, dx: sp.wx, dy: sp.wy, every: h.kind === 'skip-stones' ? 2600 : 1700, seed: h.id, skip: h.kind === 'skip-stones' }];
        break;
      }
      case 'quarrel': {
        if (!a || !b) break;
        const d = doorOf(b) ?? doorOf(a);
        if (!d) break;
        st.cx = d.x; st.cy = d.y;
        const other = by({ x: d.x + 0.7, y: d.y + 0.35 }, 1, 'q') ?? d;
        set(b, { x: d.x, y: d.y }, 'talk', other, { bubble: '!' });
        set(a, other, 'talk', { x: d.x, y: d.y }, { bubble: '!' });
        break;
      }
      case 'dance': {
        if (!a) break;
        const d = doorOf(a) ?? fire;
        const c = by({ x: d.x + 1.2, y: d.y + 0.6 }, 2, 'dn');
        if (!c) break;
        st.cx = c.x; st.cy = c.y;
        set(a, c, 'dance', c, { ring: { cx: c.x, cy: c.y, r: 0.45, a: 0, speed: 0.9 } });
        break;
      }
      case 'snowman': {
        if (!a) break;
        const c = by({ x: fire.x + 2.6, y: fire.y + 1.2 }, 2, 'sn');
        if (!c) break;
        st.cx = c.x; st.cy = c.y;
        st.props.push({ kind: 'snowman', x: c.x, y: c.y });
        const spots = ring(c, 0.8, 3, 0.9);
        free.slice(0, 3).forEach((p, i) => set(p, spots[i] ?? null, i === 0 ? 'bend' : 'stand', c));
        break;
      }
      case 'bring': {
        if (!a || !b) break;
        const d = doorOf(b);
        if (!d) break;
        st.cx = d.x; st.cy = d.y;
        const item: Item = season === 3 ? { kind: 'wood-bundle', full: true } : { kind: 'basket-grain', full: true };
        set(a, { x: d.x, y: d.y }, 'bring', { x: placement(d.b).cx, y: placement(d.b).cy }, { item });
        break;
      }
      case 'slide': {
        // Along the bank, side by side, each with a run out onto the ice.
        const start = shore(doorOf(a)?.b ? { x: doorOf(a)!.x, y: doorOf(a)!.y } : fire, 'sl');
        if (!start) break;
        st.cx = start.x; st.cy = start.y;
        const bank = this.shores(s, start).slice(0, free.length * 2).filter((_, i) => i % 2 === 0);
        free.forEach((p, i) => {
          const sp = bank[i];
          if (!sp) return;
          // Out as far as the ice goes (two steps or so), not past the far bank.
          let n = 0;
          for (let k = 1; k <= 3; k++) {
            const tt = s.map.terrain[Math.floor(sp.y + sp.wy * k) * s.map.w + Math.floor(sp.x + sp.wx * k)];
            if (tt !== TERRAIN.WATER && tt !== TERRAIN.DEEP) break;
            n = k;
          }
          if (!n) return;
          set(p, sp, 'slide', { x: sp.x + sp.wx, y: sp.y + sp.wy }, { slideTo: { x: sp.x + sp.wx * (n - 0.3), y: sp.y + sp.wy * (n - 0.3) } });
        });
        break;
      }
      case 'snowball': {
        const d = doorOf(a);
        const c = this.highGround(s, d ?? fire) ?? by({ x: (d ?? fire).x + 1.5, y: (d ?? fire).y + 1 }, 2, 'sb');
        if (!c) break;
        st.cx = c.x; st.cy = c.y;
        const spots = ring(c, 1.5, free.length, hash('sb') % 6);
        free.forEach((p, i) => set(p, spots[i] ?? null, 'throw', c));
        break;
      }
      case 'mend': {
        if (!a) break;
        const d = byHouse(b ?? a);
        if (!d) break;
        st.cx = d.x; st.cy = d.y;
        set(a, { x: d.x, y: d.y }, 'bend', { x: d.pl.cx, y: d.pl.cy });
        if (b && b !== a) set(b, by({ x: d.x + d.ox * 0.8 + d.oy * 0.4, y: d.y + d.oy * 0.8 - d.ox * 0.4 }, 1, 'b'), 'stand', { x: d.x, y: d.y });
        break;
      }
    }
    return st.parts.size ? st : null;
  }

  /** A funeral leaves the house: the bier carried by the first two, the rest behind, to its rest. */
  private onward(s: GameState, st: Staged) {
    st.phase = 1;
    const G = this.ground;
    const h = st.h;
    const dead = s.people[h.people[0]];
    const grave = s.graves.find((g) => g.person === dead?.id);
    let place = h.at !== undefined ? s.buildings[h.at] : undefined;
    if (!place || place.removed) place = s.buildings.find((b) => b.built && !b.removed && HOLY.includes(b.kind));
    const c = grave ? { x: grave.x + 0.5, y: grave.y + 0.5 } : place ? (() => { const d = G.doorFor(s, place); return { x: d.x + 0.5, y: d.y + 0.5 }; })() : null;
    if (!c) { st.parts.clear(); return; }
    const bier = { x: c.x, y: c.y };
    const parts = [...st.parts.entries()];
    const bearers = parts.slice(0, 2).map(([id]) => id) as [number, number];
    st.bier = { x: bier.x, y: bier.y, bearers: bearers.length === 2 ? bearers : undefined, burn: place?.kind === 'pyre' };
    st.cx = c.x; st.cy = c.y;
    const n = parts.length;
    parts.forEach(([, part], i) => {
      const a = (i / Math.max(1, n)) * Math.PI * 2 + 0.4;
      let x = c.x + Math.cos(a) * 1.4, y = c.y + Math.sin(a) * 1.4;
      for (const dr of [0.4, 0.8, -0.4]) { if (G.standable(s, x, y)) break; x = c.x + Math.cos(a) * (1.4 + dr); y = c.y + Math.sin(a) * (1.4 + dr); }
      Object.assign(part, { v: part.v + 1, x, y, fx: c.x, fy: c.y, act: 'mourn' as Act, bears: i < 2 && bearers.length === 2 });
    });
  }

  /** Everyone free to come, from those living nearest; most come, not all. */
  private crowd(s: GameState, h: Happening, st: Staged, taken: Set<number>): Person[] {
    const out: { p: Person; d: number }[] = [];
    const small = s.people.length < 40;
    for (const p of s.people) {
      if (!p.alive || p.away !== undefined || p.sick || p.injured || taken.has(p.id) || this.named.has(p.id) || !this.ground.has(p.id)) continue;
      if (ageOf(s, p) < 4) continue;
      if (!small && hashString(`${h.id}:c${p.id}`) % 100 >= 60) continue;
      const home = p.home !== undefined ? s.buildings[p.home] : undefined;
      out.push({ p, d: home ? Math.hypot(home.x - st.cx, home.y - st.cy) : 99 });
    }
    return out.sort((a, b) => a.d - b.d || a.p.id - b.p.id).slice(0, 36).map((x) => x.p);
  }

  /**
   * Open ground with room all round for a ring of people (nothing built within three steps), not
   * far from somewhere: rocky high ground if there's some (for the midsummer fires), else the
   * nearest open ground.
   */
  private highGround(s: GameState, fire: { x: number; y: number }): { x: number; y: number } | null {
    const { map } = s;
    let best: { x: number; y: number } | null = null, bd = Infinity;
    for (let y = Math.floor(fire.y) - 14; y <= fire.y + 14; y++) for (let x = Math.floor(fire.x) - 14; x <= fire.x + 14; x++) {
      if (x < 4 || y < 4 || x >= map.w - 4 || y >= map.h - 4) continue;
      const d = Math.hypot(x - fire.x, y - fire.y);
      if (d < 3 || d - 4 > bd) continue;
      let room = true;
      for (let dy = -3; dy <= 3 && room; dy++) for (let dx = -3; dx <= 3; dx++) {
        if (dx * dx + dy * dy > 10) continue;
        const i = (y + dy) * map.w + x + dx;
        if (map.occ[i] || !this.ground.standable(s, x + dx + 0.5, y + dy + 0.5)) { room = false; break; }
      }
      if (!room) continue;
      const score = d - (map.terrain[y * map.w + x] === TERRAIN.ROCK ? 4 : 0);
      if (score < bd) { bd = score; best = { x: x + 0.5, y: y + 0.5 }; }
    }
    return best;
  }

  /** Children out in the winter: sliding on the frozen river, or a snowball fight. */
  private winterGame(s: GameState, people: Person[], now: number, tick: number): boolean {
    const busy = new Set(this.byPerson.keys());
    const kids = people.filter((p) => { const a = ageOf(s, p); return a >= 5 && a < 15 && !p.sick && !p.injured && !busy.has(p.id) && !this.named.has(p.id); });
    if (kids.length < 2) return false;
    const kind: Happening['kind'] = s.weather?.ice && hashString(`gk${tick}`) % 3 !== 0 ? 'slide' : snowOnGround(s) ? 'snowball' : 'slide';
    const first = kids[hashString(`g1${tick}`) % kids.length];
    // Their friends nearest home.
    const home = first.home !== undefined ? s.buildings[first.home] : undefined;
    const near = kids.filter((p) => p !== first).map((p) => { const b = p.home !== undefined ? s.buildings[p.home] : undefined; return { p, d: b && home ? Math.hypot(b.x - home.x, b.y - home.y) : 99 }; })
      .sort((a, b) => a.d - b.d || a.p.id - b.p.id).slice(0, 2 + (hashString(`gn${tick}`) % 3)).map((x) => x.p);
    const h: Happening = { id: -(this.nextEveryday + 1), kind, day: s.day, until: s.day, people: [first.id, ...near.map((p) => p.id)] };
    const st = this.stage(s, h, now);
    if (!st || st.parts.size < 2 || this.hidden(s, st.cx, st.cy)) return false;
    this.nextEveryday++;
    st.ends = now + 26_000 + (hashString(`ge${tick}`) % 8000);
    this.staged.set(h.id, st);
    return true;
  }

  /** A snowball thrown, from one child to another. */
  throwBall(hid: number, from: { x: number; y: number }, now: number, thrower: number) {
    const st = this.staged.get(hid);
    if (!st) return;
    const others = [...st.parts.entries()].filter(([id]) => id !== thrower);
    if (!others.length) return;
    const [, to] = others[hashString(`b${thrower}:${Math.floor(now / 100)}`) % others.length];
    (st.balls ??= []).push({ fx: from.x, fy: from.y, tx: to.x + (((now >> 4) % 5) - 2) * 0.08, ty: to.y, t0: now });
    if (st.balls.length > 8) st.balls.shift();
  }

  /**
   * Whether someone standing at (x, y) would be hidden on screen by a building in front of them
   * (its walls and roof covering where they stand, head and all). Flat things (fields, pens, the
   * burial ground) hide nobody.
   */
  hidden(s: GameState, x: number, y: number): boolean {
    const sum = x + y, diff = x - y;
    for (const b of s.buildings) {
      if (b.removed || FLAT.has(b.kind) || Math.abs(b.x - x) > 7 || Math.abs(b.y - y) > 7) continue;
      const front = b.x + b.w + b.y + b.h;
      if (front <= sum) continue;
      // Across the screen, within its width; up the screen, below its roof's top.
      if (diff < b.x - b.y - b.h + 0.15 || diff > b.x + b.w - b.y - 0.15) continue;
      const tall = TALL[b.kind] ?? 3.2;
      if (sum - 1.3 > b.x + b.y - tall) return true;
    }
    // And trees: a crown in front, just below them on screen.
    const { map } = s;
    for (let ty = Math.floor(y) - 2; ty <= y + 5; ty++) for (let tx = Math.floor(x) - 2; tx <= x + 5; tx++) {
      if (tx < 0 || ty < 0 || tx >= map.w || ty >= map.h) continue;
      const k = map.trees[ty * map.w + tx];
      if (k !== TREE.BROADLEAF && k !== TREE.PINE) continue;
      const sp = treeSpot(tx, ty);
      const ahead = sp.x + sp.y - sum;
      // A broad crown hides a wide stretch behind it; a pine, a narrower one.
      const [wide, deep] = k === TREE.BROADLEAF ? [1.9, 4.6] : [1.1, 4];
      if (ahead > 0.1 && ahead < deep && Math.abs(sp.x - sp.y - diff) < wide) return true;
    }
    return false;
  }

  /** The nearest building of a kind to somewhere. */
  private nearest(s: GameState, c: { x: number; y: number }, f: (b: Building) => boolean): Building | undefined {
    let best: Building | undefined, bd = Infinity;
    for (const b of s.buildings) {
      if (!b.built || b.removed || !f(b)) continue;
      const d = Math.hypot(b.x - c.x, b.y - c.y);
      if (d < bd) { bd = d; best = b; }
    }
    return best;
  }

  /** A grown tree near somewhere (its trunk): one standing on its own, or at the edge of the wood, where a climber can be seen. */
  private treeNear(s: GameState, c: { x: number; y: number }): { x: number; y: number } | null {
    const { map } = s;
    const grown = (x: number, y: number) => { const i = y * map.w + x; const t = map.trees[i]; return (t === TREE.BROADLEAF || t === TREE.PINE) && (map.growth?.[i] ?? 1) >= 1; };
    let best: { x: number; y: number } | null = null, bd = Infinity;
    for (let y = Math.max(1, Math.floor(c.y) - 10); y < Math.min(map.h - 1, c.y + 10); y++) for (let x = Math.max(1, Math.floor(c.x) - 10); x < Math.min(map.w - 1, c.x + 10); x++) {
      if (!grown(x, y)) continue;
      // Trees in front of it on screen (below and beside) would hide whoever's up it.
      let hide = 0;
      for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [2, 1], [1, 2], [2, 2]]) if (grown(x + dx, y + dy)) hide++;
      if (hide > 1) continue;
      const sp = treeSpot(x, y);
      const d = Math.hypot(sp.x - c.x, sp.y - c.y) + hide * 4;
      if (d < bd) { bd = d; best = { x: sp.x, y: sp.y }; }
    }
    return best;
  }

  /** The nearest open ground by the water to somewhere (within a good walk), and which way the water lies. */
  shoreNear(s: GameState, c: { x: number; y: number }, h: number): { x: number; y: number; wx: number; wy: number } | null {
    const found = this.shores(s, c);
    return found.length ? found[(h >>> 5) % Math.min(4, found.length)] : null;
  }

  /** Open ground by the water round somewhere, nearest first. */
  private shores(s: GameState, c: { x: number; y: number }): { x: number; y: number; wx: number; wy: number }[] {
    const { map } = s;
    const wet = (x: number, y: number) => { const t = map.terrain[y * map.w + x]; return t === TERRAIN.WATER || t === TERRAIN.DEEP; };
    const found: { x: number; y: number; wx: number; wy: number; d: number }[] = [];
    for (let y = Math.max(1, Math.floor(c.y) - 16); y < Math.min(map.h - 1, c.y + 16); y++) for (let x = Math.max(1, Math.floor(c.x) - 16); x < Math.min(map.w - 1, c.x + 16); x++) {
      if (wet(x, y) || !this.ground.standable(s, x + 0.5, y + 0.5)) continue;
      let wx = 0, wy = 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (wet(x + dx, y + dy)) { wx += dx; wy += dy; }
      if (!wx && !wy) continue;
      const n = Math.hypot(wx, wy);
      // Open bank rather than the edge of a field (where the barley would hide it all).
      const on = s.buildings[map.occ[y * map.w + x] - 1];
      found.push({ x: x + 0.5, y: y + 0.5, wx: wx / n, wy: wy / n, d: Math.hypot(x - c.x, y - c.y) + (on ? 6 : 0) });
    }
    found.sort((a, b) => a.d - b.d || a.x - b.x || a.y - b.y);
    return found.map(({ x, y, wx, wy }) => ({ x, y, wx, wy }));
  }
}
