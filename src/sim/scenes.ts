// Happenings: what the Chronicle and the village's ways describe, held where it
// can be seen. The feasts of the year come round in their season (the midsummer
// fires, the first-snow feast, the harvest masks, the night of lamps, the spring
// fires for the herds, the dressing of the wells), for any the village keeps.
// Weddings, funerals and namings gather family and friends. And the small doings
// the Chronicle tells of (a tree climbed, a dam built across the stream, a riddle
// at the winter fire, words at someone's door) are staged too, by reading what
// the entry says. The simulation only says what, who, when and (sometimes) at
// which building; the villagers on screen work out where and act it out (see
// render/stage.ts). Kept small: a happening is forgotten a day after it ends.
import type { Entry, GameState, Happening, HappeningKind, Person } from './types';
import { DAYS_PER_SEASON } from './types';
import { bondsOf } from './tales';
import { feastScene } from './culture';
import { ageOf, seasonIndex } from './world';

/** Stage something. Returns it (or the one already going on, for a feast). */
export function happen(s: GameState, kind: HappeningKind, people: number[], opts: { days?: number; at?: number; entry?: number; crowd?: boolean; start?: number } = {}): Happening {
  const list = (s.happenings ??= []);
  const day = opts.start ?? s.day;
  // A feast is one feast, however many tell of it.
  if (opts.crowd) {
    const same = list.find((h) => h.kind === kind && h.crowd && h.until >= day);
    if (same) {
      if (opts.entry !== undefined && same.entry === undefined) same.entry = opts.entry;
      for (const id of people) if (!same.people.includes(id)) same.people.push(id);
      return same;
    }
  }
  s.flags.nextHappening = (s.flags.nextHappening ?? 0) + 1;
  const h: Happening = { id: s.flags.nextHappening, kind, day, until: day + (opts.days ?? 2), people: [...new Set(people)] };
  if (opts.at !== undefined) h.at = opts.at;
  if (opts.entry !== undefined) h.entry = opts.entry;
  if (opts.crowd) h.crowd = true;
  list.push(h);
  return h;
}

/** What's going on today (or about to be). */
export function happeningsNow(s: GameState): Happening[] {
  return (s.happenings ?? []).filter((h) => h.day <= s.day + 1 && h.until >= s.day);
}

/** The happening a Chronicle entry tells of, if it's still going on. */
export function happeningOf(s: GameState, entryId: number): Happening | undefined {
  return (s.happenings ?? []).find((h) => h.entry === entryId && h.until >= s.day);
}

// ---------------------------------------------------------------------------
// The feasts of the year

/** The village's feasts: when in the year each comes round (season, day of the season). */
const FEASTS: { custom: string; kind: HappeningKind; season: number; day?: number; days: number }[] = [
  { custom: 'driving-the-herds', kind: 'herd-fires', season: 0, day: 14, days: 2 },
  { custom: 'dressing-the-well', kind: 'dress-well', season: 0, day: 38, days: 3 },
  { custom: 'midsummer-fires', kind: 'midsummer', season: 1, day: 45, days: 3 },
  { custom: 'harvest-masks', kind: 'masks', season: 2, day: 24, days: 3 },
  { custom: 'night-of-lamps', kind: 'lamps', season: 2, day: 62, days: 3 },
  // The first snow of winter, whenever it falls.
  { custom: 'first-snow', kind: 'first-snow', season: 3, days: 3 },
];
export const FEAST_OF: Record<string, HappeningKind> = Object.fromEntries(FEASTS.map((f) => [f.custom, f.kind]));

/** Each day: any feast the village keeps that falls today; and the old happenings forgotten. */
export function scenesDay(s: GameState) {
  if (s.happenings?.length) s.happenings = s.happenings.filter((h) => h.until >= s.day - 1);
  const kept = s.culture?.kept;
  if (!kept?.length) return;
  const season = seasonIndex(s.day);
  const dayOf = s.day % DAYS_PER_SEASON;
  for (const f of FEASTS) {
    if (f.season !== season || !kept.some((k) => k.id === f.custom)) continue;
    if (f.day !== undefined ? dayOf !== f.day : !firstSnow(s)) continue;
    happen(s, f.kind, [], { days: f.days, crowd: true });
    feastScene(s, f.custom);
  }
}

/** The first snow lying this winter. */
function firstSnow(s: GameState): boolean {
  if ((s.weather?.snow ?? 0) <= 0) return false;
  const start = s.day - (s.day % DAYS_PER_SEASON);
  return !(s.happenings ?? []).some((h) => h.kind === 'first-snow' && h.day >= start);
}

// ---------------------------------------------------------------------------
// What the Chronicle tells of

/** Small doings, from how the Chronicle tells them. The first that fits. */
const TOLD: [RegExp, HappeningKind][] = [
  [/midsummer fire/i, 'midsummer'],
  [/first-snow feast|at the hearth with bowls/i, 'first-snow'],
  [/straw mask|harvest masks/i, 'masks'],
  [/night of lamps|lamps on the water/i, 'lamps'],
  [/spring fires/i, 'herd-fires'],
  [/dressed the well/i, 'dress-well'],
  [/handfasted|were wed\b|were married/i, 'wedding'],
  [/ninth day|naming/i, 'naming'],
  [/stone-bread|bread on (the )?(hot )?stones/i, 'bake'],
  [/doorposts/i, 'paint'],
  [/\bwove\b|family border/i, 'weave'],
  [/coiled a basket/i, 'basket'],
  [/smoked .*fish|over alder/i, 'smoke-fish'],
  [/played the drum|frame drum/i, 'drums'],
  [/riddle/i, 'riddles'],
  [/\bsang\b|long song/i, 'song'],
  [/told the old story|told .* story by the fire|talking until the embers/i, 'story'],
  [/long speech/i, 'speech'],
  [/climbed the tallest tree|climbed .* tree|up a tree/i, 'climb'],
  [/dam across the stream/i, 'dam'],
  [/skip stones/i, 'skip-stones'],
  [/by the river|in the river|raft of reeds|first violets/i, 'riverside'],
  [/had words with|quarrel(led)? with|argued/i, 'quarrel'],
  [/danced in the rain|\bdanced\b/i, 'dance'],
  [/snow giant/i, 'snowman'],
  [/carried firewood to|basket of bread on the doorstep|last bread with/i, 'bring'],
  [/rethatch|rebuild a fallen wall|up the ladder/i, 'mend'],
];

/**
 * Something told in the Chronicle: stage it, if it's something that can be seen. Weddings gather
 * family and friends at the fire; a death brings the family to the funeral; a birth, if the village
 * names its children on the ninth day, brings them to the hearth on that day.
 */
export function stageEntry(s: GameState, told: Entry, recorded: boolean) {
  // (Linked to its entry only if the Chronicle kept it.)
  const e = recorded ? told : { ...told, id: undefined as unknown as number };
  if (e.kind === 'death') return funeral(s, e);
  if (e.kind === 'birth') return naming(s, e);
  const here = e.people.filter((id) => { const p = s.people[id]; return p?.alive && p.away === undefined; });
  if (e.kind === 'wedding') {
    if (here.length < 2) return;
    happen(s, 'wedding', [...here, ...guests(s, here.map((id) => s.people[id]), 14)], { days: 4, entry: e.id });
    return;
  }
  if (!here.length) {
    // A feast told without anyone in particular ("half the village was at the hearth").
    const kind = TOLD.find(([re]) => re.test(e.text))?.[1];
    if (kind && CROWDS.has(kind)) happen(s, kind, [], { days: 2, entry: e.id, crowd: true });
    return;
  }
  const kind = TOLD.find(([re]) => re.test(e.text))?.[1];
  if (!kind) return;
  if (kind === 'wedding') happen(s, kind, [...here, ...guests(s, here.map((id) => s.people[id]), 10)], { days: 4, entry: e.id });
  else happen(s, kind, here, { days: CROWDS.has(kind) ? 3 : 2, entry: e.id, crowd: CROWDS.has(kind) || undefined });
}

/** Happenings everyone free comes to. */
const CROWDS = new Set<HappeningKind>(['midsummer', 'first-snow', 'masks', 'lamps', 'herd-fires', 'dress-well']);

/** Family and friends of these people, the closest first, up to `max`. */
function guests(s: GameState, of: Person[], max: number): number[] {
  const out = new Map<number, number>();
  const add = (id: number, w: number) => {
    const p = s.people[id];
    if (!p?.alive || p.away !== undefined || of.some((x) => x.id === id)) return;
    out.set(id, Math.max(out.get(id) ?? 0, w));
  };
  for (const p of of) {
    for (const id of [...p.parents, ...p.children]) add(id, 100);
    for (const pid of p.parents) for (const sib of s.people[pid]?.children ?? []) add(sib, 90);
    if (p.spouse !== undefined) add(p.spouse, 100);
    for (const [other, b] of bondsOf(s, p.id)) if (b.v > 25) add(other, b.v);
  }
  return [...out.entries()].sort((a, b) => b[1] - a[1] || a[0] - b[0]).slice(0, max).map(([id]) => id);
}

/** The dead, carried to their rest, with family and friends behind. */
function funeral(s: GameState, e: Entry) {
  const dead = e.people.map((id) => s.people[id]).find((p) => p && !p.alive && p.died === s.day && p.away === undefined && p.home !== undefined);
  if (!dead) return;
  const mourners = guests(s, [dead], 12);
  if (!mourners.length) return;
  const place = s.buildings.find((b) => b.built && !b.removed && ['graveyard', 'pyre', 'skyplatform', 'tomb', 'landing', 'barrow'].includes(b.kind));
  // (Long enough to gather at the house, walk behind the bier, and stand at the grave a while.)
  happen(s, 'funeral', [dead.id, ...mourners], { days: 5, entry: e.id, at: place?.id });
}

/** A new baby carried round the hearth on its ninth day, where that's the way. */
function naming(s: GameState, e: Entry) {
  if (!s.culture?.kept.some((k) => k.id === 'ninth-day-naming')) return;
  const babies = e.people.map((id) => s.people[id]).filter((p) => p?.alive && p.born === s.day);
  if (!babies.length) return;
  const parents = e.people.map((id) => s.people[id]).filter((p) => p?.alive && !babies.includes(p) && ageOf(s, p) >= 14);
  if (!parents.length) return;
  happen(s, 'naming', [...parents.map((p) => p.id), ...babies.map((b) => b.id), ...guests(s, parents, 8)], { days: 2, start: s.day + 9 });
}
