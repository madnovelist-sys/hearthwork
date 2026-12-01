// The Chronicle: every notable thing that happens, written as it happens.
import type { EntryKind, GameState, Entry } from './types';
import { DAYS_PER_YEAR } from './types';
import { yearOf } from './world';
import { worthRecording } from './notable';
import { stageEntry } from './scenes';

export function log(
  s: GameState,
  kind: EntryKind,
  text: string,
  people: number[] = [],
  weight = 2,
  yearName?: string,
): Entry {
  const entry: Entry = { id: s.nextId.entry++, day: s.day, kind, text, people, weight, yearName };
  // In a big place, the small doings of people the story isn't following go unrecorded (but
  // still happen, where they can be seen).
  // (Small doings told the same way are left out for a year, everyday scenes for three.)
  if (!worthRecording(s, people, weight) || (weight <= 2 && repeats(s, text, kind === 'season' ? 3 : 1))) {
    stageEntry(s, entry, false);
    return entry;
  }
  s.chronicle.push(entry);
  stageEntry(s, entry, true);
  for (const pid of people) {
    const p = s.people[pid];
    if (p) p.memories.push(entry.id);
  }
  return entry;
}

/** The shape of a sentence without its names, to notice the same small thing told twice. */
function shape(text: string): string {
  return text.replace(/\{[pf]:\d+\}/g, '#').replace(/\b[A-Z][a-z]+(?:\s[A-Z][a-z]+)*/g, '#').slice(0, 80);
}

function repeats(s: GameState, text: string, years: number): boolean {
  const recent = (s.flags.recentShapes ??= []);
  // (An everyday scene is the same scene however it ends: what someone said, say.)
  const sh = years > 1 ? shape(text).slice(0, 50) : shape(text);
  while (recent.length && recent[0][1] < s.day - 3 * DAYS_PER_YEAR) recent.shift();
  const cutoff = s.day - years * DAYS_PER_YEAR;
  if (recent.some(([x, d]) => x === sh && d >= cutoff)) return true;
  recent.push([sh, s.day]);
  if (recent.length > 600) recent.shift();
  return false;
}

/** Tokens the UI turns into clickable names. */
export const P = (id: number) => `{p:${id}}`;
export const F = (id: number) => `{f:${id}}`;

const QUIET_YEARS = ['A Quiet Year', 'The Year of Small Things', 'A Gentle Year', 'The Year Nothing Burned'];

/** Name a year after its weightiest event, unless the player already named it. */
export function nameYear(s: GameState, year: number): void {
  if (s.yearNames[year]) return;
  const start = (year - 1) * DAYS_PER_YEAR;
  const end = start + DAYS_PER_YEAR;
  let best: Entry | undefined;
  let arrivals = 0;
  let births = 0;
  let deaths = 0;
  for (let i = s.chronicle.length - 1; i >= 0; i--) {
    const e = s.chronicle[i];
    if (e.day < start) break;
    if (e.day >= end) continue;
    if (e.kind === 'arrival') arrivals++;
    if (e.kind === 'birth') births++;
    if (e.kind === 'death') deaths++;
    if (e.yearName && (!best || e.weight > best.weight || (e.weight === best.weight && e.id < best.id))) best = e;
  }
  let name: string;
  if (best && best.weight >= 5) name = best.yearName!;
  else if (deaths >= 4) name = 'The Year of Many Graves';
  else if (arrivals >= 5) name = s.lore?.known.some((k) => k.id === 'wheel') ? 'The Year of Many Wagons' : 'The Year of Many Newcomers';
  else if (births >= 4) name = 'The Year of Cradles';
  else if (best && best.weight >= 4) name = best.yearName!;
  else name = QUIET_YEARS[year % QUIET_YEARS.length];
  s.yearNames[year] = name;
}

export function currentYearName(s: GameState): string | undefined {
  return s.yearNames[yearOf(s.day)];
}

export function entriesSince(s: GameState, firstEntryId: number): Entry[] {
  return s.chronicle.filter((e) => e.id >= firstEntryId);
}
