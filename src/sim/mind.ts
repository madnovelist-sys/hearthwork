// The mind: what each villager needs, and what they choose to do with their
// free time. Every day each person's needs shift (hunger in lean times, cold
// in winter, weariness from work, loneliness, an unquiet spirit), and after
// work they choose what to do by weighing those needs against who they are
// (their traits), the people in their life (a sick mother, a sweetheart, an
// old friend, a grudge) and what the village has (a fire, a shrine, an
// alehouse, a house going up). What they choose changes things: friendships
// grow or sour from who meets whom, the sick mend faster when they're tended,
// courtships move along, houses go up quicker with neighbours lending a hand.
// The map acts the plan out (render/walkers.ts); this is the truth of it, and
// it carries on whether or not anyone is watching.
import { log, P } from './chronicle';
import { chance, pick, rand, shuffle } from './rng';
import { bond, bondsOf, forgetIndex, touch } from './tales';
import { temperature } from './weather';
import type { Building, GameState, Needs, Person, Plan, PlanKind, TraitId } from './types';
import { ageOf, present } from './world';

export const NEED_IDS = ['food', 'warmth', 'rest', 'company', 'spirit'] as const;
export const freshNeeds = (): Needs => ({ food: 80, warmth: 80, rest: 75, company: 65, spirit: 70 });

const has = (p: Person, t: TraitId) => p.traits.includes(t);
const clamp = (v: number) => Math.max(0, Math.min(100, v));
const HOLY = new Set(['shrine', 'temple', 'stones', 'grove', 'spring', 'bigtree']);

/** Someone's close family: spouse, parents, children, brothers and sisters. */
export function familyOf(s: GameState, p: Person): Person[] {
  const ids = new Set<number>([...p.parents, ...p.children]);
  if (p.spouse !== undefined) ids.add(p.spouse);
  for (const pid of p.parents) for (const sib of s.people[pid]?.children ?? []) ids.add(sib);
  ids.delete(p.id);
  return [...ids].map((id) => s.people[id]).filter((x): x is Person => !!x);
}


/** How well two people get on when they spend time together: -2 (they grate) to 2. */
function chemistry(a: Person, b: Person): number {
  let c = 0;
  for (const t of a.traits) if (b.traits.includes(t)) c += 0.6;
  const clash: [TraitId, TraitId][] = [['kind', 'cruel'], ['generous', 'greedy'], ['cheerful', 'gloomy'], ['pious', 'skeptical'], ['diligent', 'lazy'], ['ambitious', 'ambitious']];
  for (const [x, y] of clash) if ((has(a, x) && has(b, y)) || (has(a, y) && has(b, x))) c -= 1;
  if (has(a, 'kind') || has(b, 'kind')) c += 0.4;
  if (has(a, 'cruel') || has(b, 'cruel')) c -= 0.6;
  return Math.max(-2, Math.min(2, c));
}

/** What made two people friends, by where they spent their time. */
const FRIENDS_BY: Record<string, string> = { 'by the fire': 'evenings by the fire', 'at the alehouse': 'evenings at the alehouse', 'at play': 'playing together as children', 'at each other\'s door': 'visits back and forth' };

/** Time spent together: they get on a little better (or, if they grate, sometimes worse). */
function meet(s: GameState, a: Person, b: Person, where: string) {
  const c = chemistry(a, b);
  const had = bond(s, a, b);
  // Most chance meetings come to nothing; now and then two people take to each other (or don't).
  if (!had && !chance(s.rng, Math.abs(c) >= 1 ? 0.25 : 0.08)) return;
  const before = had?.v ?? 0;
  if (c <= -1.5 && chance(s.rng, 0.12)) {
    touch(s, a, b, -6, `words ${where}`);
    return;
  }
  const after = touch(s, a, b, 1.2 + c * 1.1).v;
  if (before < 40 && after >= 40) touch(s, a, b, 0, FRIENDS_BY[where] ?? `time ${where}`);
}

interface Option { kind: PlanKind; u: number; why: () => string; with?: number; at?: number }

function nearest(list: Building[], home: Building | undefined): Building | undefined {
  if (!home) return list[0];
  let best: Building | undefined, bd = Infinity;
  for (const b of list) { const d = Math.hypot(b.x - home.x, b.y - home.y); if (d < bd) { bd = d; best = b; } }
  return best;
}

/** What someone could do with their free time today, and how much each appeals. */
function options(s: GameState, p: Person, ctx: Context): Option[] {
  const n = p.needs!;
  const age = ageOf(s, p);
  const home = p.home !== undefined ? s.buildings[p.home] : undefined;
  const out: Option[] = [];
  const cold = ctx.temp < 10;
  if (p.sick || p.injured) return [{ kind: 'rest', u: 999, why: () => p.sick ? 'ill, and keeping to bed' : 'hurt, and resting it' }];
  if (age < 12) {
    out.push({ kind: 'play', u: 70, why: () => 'playing with the other children' });
    if (cold) out.push({ kind: 'fire', u: (100 - n.warmth) * 1.1, why: () => 'cold, and gone to the fire' });
  } else {
    // At home: worn out, or just an evening with the family.
    const family = (p.spouse !== undefined ? 10 : 0) + (p.children.some((c) => s.people[c]?.alive && s.people[c].home === p.home) ? 8 : 0);
    out.push({ kind: 'rest', u: Math.max((100 - n.rest) * 1.1, 12 + family * 0.8) + (age >= 60 ? 8 : 0) + (has(p, 'homebody') ? 12 : 0) + (has(p, 'lazy') ? 6 : 0) - (has(p, 'restless') ? 8 : 0),
      why: () => n.rest < 35 ? 'worn out, and staying in' : family ? 'an evening at home with the family' : 'a quiet evening at home' });
    // The fire is where the village spends its evenings, all year; in the cold, to get warm too.
    out.push({ kind: 'fire', u: (cold ? (100 - n.warmth) * 0.9 : 0) + 10 + (100 - n.company) * 0.55 + (has(p, 'gregarious') ? 10 : 0) - (has(p, 'shy') ? 6 : 0) - (has(p, 'homebody') ? 6 : 0),
      why: () => cold && n.warmth < 55 ? 'cold, and gone to warm up at the fire' : 'at the fire for the talk' });
    // Friends not under the same roof (the dearest few); not the same door two evenings running.
    // (Ties go to whoever has the lower number, so it's the same every run.)
    const friends: { other: number; v: number; day: number }[] = [];
    let worst: { other: number; v: number } | undefined;
    for (const [other, b] of bondsOf(s, p.id)) {
      if (b.v > 18) friends.push({ other, v: b.v, day: b.day });
      if (b.v < -35 && (!worst || b.v < worst.v || (b.v === worst.v && other < worst.other))) worst = { other, v: b.v };
    }
    friends.sort((a, b) => b.v - a.v || a.other - b.other);
    for (const f of friends.slice(0, 4)) {
      const o = s.people[f.other];
      if (!o?.alive || o.away !== undefined || o.home === undefined || o.home === p.home || ageOf(s, o) < 12) continue;
      const since = s.day - f.day;
      const out_ = p.plan?.kind === 'visit' && s.day - p.plan.day <= 1;
      const again = out_ && p.plan!.with === o.id;
      out.push({ kind: 'visit', with: o.id, u: (100 - n.company) * 0.6 + f.v * 0.15 + (since > 30 ? 8 : 0) - (since < 4 ? 10 : 0) - (out_ ? 14 : 0) - (again ? 20 : 0) + (has(p, 'gregarious') ? 8 : 0) - (has(p, 'shy') ? 6 : 0),
        why: () => since > 30 ? `visiting ${o.first}, not seen in a while` : `visiting ${o.first}` });
    }
    if (p.courting) {
      const o = s.people[p.courting.with];
      if (o?.alive && o.away === undefined) out.push({ kind: 'court', with: o.id, u: 48 + (100 - n.company) * 0.3, why: () => `walking out with ${o.first}` });
    }
    // Family who need them.
    for (const k of ctx.family.get(p.id) ?? []) {
      if ((k.sick || k.injured) && k.away === undefined && k.alive) {
        out.push({ kind: 'tend', with: k.id, u: 58 + (has(p, 'kind') ? 15 : 0) - (has(p, 'cruel') ? 25 : 0), why: () => `sitting with ${k.first}, who is ${k.sick ? 'ill' : 'hurt'}` });
      }
      if (!k.alive && k.died !== undefined && s.day - k.died < 90) {
        const grave = s.graves.find((g) => g.person === k.id);
        out.push({ kind: 'grieve', with: k.id, u: 42 - (s.day - k.died) * 0.3 + (has(p, 'gloomy') ? 10 : 0), why: () => `grieving for ${k.first}${grave ? ', at the grave' : ''}` });
      }
    }
    if (ctx.holy.length) {
      const at = nearest(ctx.holy, home);
      out.push({ kind: 'pray', at: at?.id, u: (100 - n.spirit) * 0.8 + (has(p, 'pious') ? 18 : 0) + (p.faith !== undefined ? 6 : 0) - (has(p, 'skeptical') ? 22 : 0),
        why: () => n.spirit < 40 ? 'troubled, and gone to pray' : 'praying' });
    }
    if (ctx.sites.length && age >= 16 && age < 60 && p.job !== 'builder') {
      const at = ctx.sites[0];
      out.push({ kind: 'help', at: at.id, u: 12 + (has(p, 'kind') ? 12 : 0) + (has(p, 'diligent') ? 10 : 0) + (has(p, 'ambitious') ? 8 : 0) + (has(p, 'generous') ? 6 : 0) - (has(p, 'lazy') ? 15 : 0) - (100 - n.rest) * 0.3,
        why: () => `lending a hand with the new ${ctx.siteName(at)}` });
    }
    if (ctx.alehouse && age >= 16) {
      out.push({ kind: 'drink', at: ctx.alehouse.id, u: (100 - n.company) * 0.5 + (has(p, 'gregarious') ? 10 : 0) + (has(p, 'lazy') ? 5 : 0) - (has(p, 'pious') ? 5 : 0),
        why: () => 'at the alehouse for a drink and some talk' });
    }
    // Making up with someone, if they're the kind to.
    if (worst && (has(p, 'kind') || has(p, 'generous') || has(p, 'content') || has(p, 'cheerful'))) {
      const o = s.people[worst.other];
      if (o?.alive && o.away === undefined && o.home !== undefined) {
        out.push({ kind: 'peace', with: o.id, u: 10 + (has(p, 'kind') ? 20 : 0) + (-worst.v - 35) * 0.3 - (has(p, 'cruel') ? 40 : 0) - (has(p, 'ambitious') ? 10 : 0),
          why: () => `going to make up with ${o.first}` });
      }
    }
  }
  // Everyone's day is a little different.
  for (const o of out) o.u += rand(s.rng) * 12;
  return out;
}

interface Context {
  temp: number;
  family: Map<number, Person[]>;
  holy: Building[];
  sites: Building[];
  alehouse?: Building;
  siteName: (b: Building) => string;
}

const SITE_NAMES: Partial<Record<string, string>> = { hut: 'round house', house: 'house', bighouse: 'family house', townhouse: 'town house', hall: 'longhouse', granary: 'granary', kiln: 'kiln', furnace: 'furnace', well: 'well', temple: 'temple', shrine: 'shrine', alehouse: 'alehouse', stall: 'stall' };

/** Each day: needs shift, everyone chooses what to do after work, and it happens. */
export function mindDay(s: GameState) {
  const people = present(s);
  const temp = temperature(s);
  const hungry = s.flags.hungerSince !== undefined;
  const ctx: Context = {
    temp,
    family: new Map(people.map((p) => [p.id, familyOf(s, p)])),
    holy: s.buildings.filter((b) => b.built && !b.removed && HOLY.has(b.kind)),
    sites: s.buildings.filter((b) => !b.built && !b.removed && b.kind !== 'field' && b.kind !== 'bridge'),
    alehouse: s.buildings.find((b) => b.kind === 'alehouse' && b.built && !b.removed),
    siteName: (b) => SITE_NAMES[b.kind] ?? b.kind,
  };

  // Needs shift.
  for (const p of people) {
    const n = (p.needs ??= freshNeeds());
    const age = ageOf(s, p);
    n.food = clamp(n.food + (hungry ? -7 : 10));
    if (temp < 10) {
      const home = p.home !== undefined;
      n.warmth = clamp(n.warmth - (10 - temp) * 0.9 * (home ? 0.6 : 1) * (s.stores.wood > 0 ? 0.5 : 1.3));
    } else n.warmth = clamp(n.warmth + 12);
    const working = age >= 12 && age < 60 && p.job !== 'child';
    const load = working ? (has(p, 'diligent') ? 7 : has(p, 'lazy') ? 4 : 5.5) + (has(p, 'frail') ? 1.5 : 0) - (has(p, 'strong') ? 1 : 0) : age >= 60 ? 3 : 2.5;
    n.rest = clamp(n.rest + 4 - load - (p.sick || p.injured ? 2 : 0));
    n.company = clamp(n.company - (has(p, 'gregarious') ? 10 : has(p, 'shy') ? 4 : 7) + (p.spouse !== undefined ? 3 : 0));
    // (A spirit is fed by more than prayer: the fire, the songs, a quiet walk; it only frets
    // in the pious, or when life is hard.)
    n.spirit = clamp(n.spirit + (has(p, 'pious') ? -3 : has(p, 'skeptical') ? 1 : 0.5) - (hungry || p.sick ? 2 : 0));
  }

  // Everyone old enough chooses.
  const choosing = people.filter((p) => ageOf(s, p) >= 5);
  for (const p of choosing) {
    const opts = options(s, p, ctx);
    let best = opts[0];
    for (const o of opts) if (o.u > best.u) best = o;
    p.plan = { kind: best.kind, with: best.with, at: best.at, why: best.why(), day: s.day };
  }
  // A friend comes to the door: whoever was only staying in or going out for the evening stays
  // home to have them in (two visitors at most); anyone with somewhere they must be isn't in.
  const visitors = new Map<number, number>();
  for (const p of choosing) {
    if (p.plan?.kind !== 'visit' || p.plan.with === undefined) continue;
    const o = s.people[p.plan.with];
    // (Someone off visiting too might have stayed in after all.)
    const busy = o.plan && (['tend', 'grieve', 'court', 'peace', 'help'].includes(o.plan.kind) || (o.plan.kind === 'visit' && (o.id + s.day) % 2 === 0));
    const count = visitors.get(o.id) ?? 0;
    if (!busy && !(o.sick || o.injured) && count < 2) {
      visitors.set(o.id, count + 1);
      o.plan = count ? { ...o.plan!, why: `having ${s.people[o.plan!.with!].first} and ${p.first} round` } : { kind: 'host', with: p.id, why: `having ${p.first} round`, day: s.day };
    } else {
      p.plan.missed = true;
      p.plan.why = o.sick || o.injured ? `went to see ${o.first}, who was too poorly for company` : `went to see ${o.first}, who wasn't in`;
    }
  }

  // Slight acquaintances not kept up are forgotten.
  if (s.day % 30 === 0) forgetSlight(s);

  // And it happens.
  const atFire: Person[] = [], atAle: Person[] = [], playing: Person[] = [];
  let helpers = 0;
  for (const p of choosing) {
    const plan = p.plan!, n = p.needs!;
    const o = plan.with !== undefined ? s.people[plan.with] : undefined;
    switch (plan.kind) {
      case 'rest': n.rest = clamp(n.rest + 35); break;
      case 'fire': n.warmth = clamp(n.warmth + 30); n.company = clamp(n.company + 15); atFire.push(p); break;
      case 'play': n.company = clamp(n.company + 20); playing.push(p); break;
      case 'visit':
        if (o && o.plan?.kind === 'host' && (o.plan.with === p.id || o.plan.why.includes(` ${p.first} round`))) {
          n.company = clamp(n.company + 30); o.needs!.company = clamp(o.needs!.company + 30);
          meet(s, p, o, 'at each other\'s door');
          touch(s, p, o, 2);
        } else n.company = clamp(n.company + 5);
        break;
      case 'court':
        if (o && p.courting?.with === o.id) {
          n.company = clamp(n.company + 25);
          touch(s, p, o, 2.5);
          // Time together settles it sooner (whichever way).
          if (p.id < o.id) { p.courting.until = Math.max(s.day + 1, p.courting.until - 2); if (o.courting) o.courting.until = p.courting.until; }
        }
        break;
      case 'tend':
        if (o) {
          if (o.sick) { o.sick.until = Math.max(s.day + 1, o.sick.until - 1); o.sick.by = p.id; }
          if (o.injured) o.injured.until = Math.max(s.day + 1, o.injured.until - 1);
          o.health = Math.min(100, o.health + 1.5);
          n.rest = clamp(n.rest - 8);
          touch(s, p, o, 1.5);
        }
        break;
      case 'grieve': p.mood += 3; n.spirit = clamp(n.spirit + 10); break;
      case 'pray': n.spirit = clamp(n.spirit + 40); break;
      case 'help': helpers++; n.rest = clamp(n.rest - 5); p.renown += 0.05; break;
      case 'drink': n.company = clamp(n.company + 25); n.rest = clamp(n.rest - 4); atAle.push(p); break;
      case 'peace': if (o) makePeace(s, p, o); break;
    }
  }
  // Those at the fire (or the alehouse, or at play) talk with someone: more often than not
  // whoever they already get on with best, if they're there too; otherwise whoever's beside them.
  for (const [group, where] of [[atFire, 'by the fire'], [atAle, 'at the alehouse'], [playing, 'at play']] as const) {
    const g = shuffle(s.rng, [...group]);
    const here = new Set(g.map((p) => p.id));
    const paired = new Set<number>();
    let next = 0;
    for (const p of g) {
      if (paired.has(p.id)) continue;
      paired.add(p.id);
      let o: Person | undefined;
      if (chance(s.rng, 0.6)) {
        let bv = 0;
        for (const [other, b] of bondsOf(s, p.id)) if (b.v > bv && here.has(other) && !paired.has(other) && other !== p.spouse) { bv = b.v; o = s.people[other]; }
      }
      while (!o && next < g.length) { const x = g[next++]; if (!paired.has(x.id)) o = x; }
      if (!o) break;
      paired.add(o.id);
      meet(s, p, o, where);
    }
  }
  // Neighbours lending a hand: today's help on the house going up.
  s.flags.helpWork = helpers * 0.3;

}

/** How someone's needs weigh on their mood (added to where their mood settles; see life.ts). */
export function needsMood(p: Person): number {
  const n = p.needs;
  if (!n) return 0;
  let d = 0;
  for (const k of NEED_IDS) d += Math.max(-1, Math.min(0.15, (n[k] - 45) / 45));
  return d * 5;
}

/** Bonds that never came to much (barely there, and not touched in three months), forgotten. */
function forgetSlight(s: GameState) {
  if (!s.bonds) return;
  let gone = false;
  for (const k of Object.keys(s.bonds)) {
    const b = s.bonds[k];
    if (Math.abs(b.v) < 6 && s.day - b.day > 90) { delete s.bonds[k]; gone = true; }
  }
  if (gone) forgetIndex(s);
}

/** Going to someone's door to make up a quarrel: taken well, or not. */
function makePeace(s: GameState, p: Person, o: Person) {
  const b = bond(s, p, o);
  if (!b) return;
  let odds = 0.5 - (-b.v - 35) / 150;
  if (has(o, 'kind') || has(o, 'generous')) odds += 0.2;
  if (has(o, 'cruel') || has(o, 'ambitious') || has(o, 'greedy')) odds -= 0.25;
  const over = b.why ? ` over ${b.why.replace(/^The /, 'the ')}` : '';
  if (chance(s.rng, Math.max(0.1, Math.min(0.85, odds)))) {
    touch(s, p, o, -b.v * 0.7 + 10, 'made peace');
    log(s, 'season', pick(s.rng, [
      `${P(p.id)} went to ${P(o.id)}'s door to put things right${over}. They talked until dark, and parted friends again.`,
      `${P(p.id)} and ${P(o.id)} made their peace${over}, with a jug between them and a lot left unsaid.`,
    ]), [p.id, o.id], 1);
    p.mood += 4; o.mood += 4;
  } else {
    touch(s, p, o, -5);
    log(s, 'season', pick(s.rng, [
      `${P(p.id)} went to ${P(o.id)}'s door to make peace${over}. ${P(o.id)} heard ${p.sex === 'f' ? 'her' : 'him'} out, and shut the door.`,
      `${P(p.id)} tried to make up with ${P(o.id)}${over}, and was sent away.`,
    ]), [p.id, o.id], 1);
    p.mood -= 3;
  }
}

/** Save files from before the mind: everyone starts out with their needs met well enough. */
export function migrateMind(s: GameState) {
  for (const p of s.people) if (p.alive && !p.needs) p.needs = freshNeeds();
}

export type { Needs, Plan, PlanKind };
