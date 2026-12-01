// What's on someone's mind, in words, for their card: how they feel (from
// their needs, mood and health), what they keep thinking about (grief, worry,
// love, grudges, friends, hard times, hopes), and what they've chosen to do
// with today's free time, and why.
import { bondsOf } from './tales';
import { familyOf } from './mind';
import { LAW, opinion } from './society';
import { DREAM_LABEL } from './people';
import { temperature } from './weather';
import type { GameState, Person } from './types';
import { ageOf, seasonIndex } from './world';

/** A few words for how someone is feeling. */
export function feelingsOf(_s: GameState, p: Person): string {
  const n = p.needs;
  const words: string[] = [];
  if (p.sick) words.push(p.sick.severity > 0.75 ? 'gravely ill' : 'unwell');
  if (p.injured) words.push('hurting');
  if (n) {
    if (n.food < 30) words.push('hungry');
    if (n.warmth < 35) words.push(n.warmth < 15 ? 'frozen' : 'cold');
    if (n.rest < 30) words.push(n.rest < 12 ? 'exhausted' : 'tired');
    if (n.company < 30) words.push('lonely');
    if (n.spirit < 25) words.push('troubled');
  }
  const m = p.mood;
  const mood = m > 45 ? 'happy' : m > 20 ? 'content' : m > 0 ? 'getting by' : m > -25 ? 'low' : 'miserable';
  if (!words.length) return mood === 'getting by' ? 'Well enough.' : `${cap(mood)}.`;
  return `${cap(words.join(', '))}; ${mood}.`;
}

/** The two or three things most on someone's mind, most pressing first. */
export function thoughtsOf(s: GameState, p: Person): string[] {
  const out: [number, string][] = [];
  const age = ageOf(s, p);
  const fam = familyOf(s, p);
  const name = (x: Person) => x.first;
  for (const k of fam) {
    const rel = relation(s, p, k);
    if (!k.alive && k.died !== undefined && s.day - k.died < 360) out.push([95 - (s.day - k.died) / 8, `Still grieving for ${rel} ${name(k)}.`]);
    else if (k.alive && k.sick && k.away === undefined) out.push([85, `Worried about ${rel} ${name(k)}, who is ${k.sick.severity > 0.75 ? 'gravely ill' : 'ill'}.`]);
    else if (k.alive && k.away !== undefined) {
      const q = s.quests.find((x) => x.id === k.away);
      out.push([55, `Wondering how ${rel} ${name(k)} is faring${q ? `, away at ${q.place}` : ' on the road'}.`]);
    }
  }
  if (p.courting) {
    const o = s.people[p.courting.with];
    if (o) out.push([70, `Can't stop thinking about ${name(o)}.`]);
  }
  if (p.pregnant) out.push([65, 'Waiting for the baby, and getting the house ready.']);
  // Feelings about other people.
  let worst: { o: Person; v: number; why?: string } | undefined, best: typeof worst;
  for (const [other, b] of bondsOf(s, p.id)) {
    const o = s.people[other];
    if (!o?.alive) continue;
    if (b.v < -30 && (!worst || b.v < worst.v)) worst = { o, v: b.v, why: b.why };
    if (b.v > 35 && (!best || b.v > best.v) && o.id !== p.spouse) best = { o, v: b.v, why: b.why };
  }
  if (worst) out.push([40 - worst.v * 0.3, `Still angry with ${name(worst.o)}${worst.why ? `, over ${worst.why}` : ''}.`]);
  // (The reason given only if it's how they became friends; an old quarrel's reason isn't.)
  const how = best?.why && /^(evenings|visits|playing|made peace)/.test(best.why) ? best.why : undefined;
  if (best) out.push([30 + best.v * 0.15, `Glad of ${name(best.o)}'s friendship${how ? ` (${how})` : ''}.`]);
  // Hard times.
  if (s.flags.hungerSince !== undefined) out.push([78, 'Afraid the food won\'t last.']);
  if (temperature(s) < 3 && s.stores.wood <= 0) out.push([75, 'Cold through, and there\'s no wood left to burn.']);
  if (p.home === undefined && age >= 16) out.push([60, 'Wishes for a roof of their own.']);
  if (p.needs && p.needs.company < 25 && p.spouse === undefined && age >= 16) out.push([45, 'Lonely, and wishing for someone to talk to.']);
  if (p.needs && p.needs.spirit < 25) out.push([42, p.faith !== undefined ? 'Needs to pray, and hasn\'t had the time.' : 'Searching for something to believe in.']);
  // Laws they feel strongly about.
  for (const law of s.laws ?? []) {
    const o = opinion(p, law.id);
    if (o <= -2) out.push([38, `Resents the law: ${LAW[law.id].name}.`]);
    else if (o >= 2) out.push([22, `Glad of the law: ${LAW[law.id].name}.`]);
  }
  // Hopes.
  if (!p.dreamMet && age >= 12) out.push([25 + (p.traits.includes('ambitious') ? 10 : 0), `Dreams ${DREAM_LABEL[p.dream]}.`]);
  if (age < 12) out.push([30, seasonIndex(s.day) === 3 ? 'Hoping the river freezes hard enough to slide on.' : 'Thinking mostly about games.']);
  out.sort((a, b) => b[0] - a[0]);
  return [...new Set(out.map(([, t]) => t))].slice(0, 3);
}

/** What they mean to do with today's free time. */
export function planOf(s: GameState, p: Person): string | undefined {
  const plan = p.plan;
  if (!plan || s.day - plan.day > 1) return undefined;
  return `${cap(plan.why)}.`;
}

function relation(_s: GameState, p: Person, k: Person): string {
  const f = k.sex === 'f';
  if (p.spouse === k.id) return f ? 'his wife' : (p.sex === 'f' ? 'her husband' : 'his husband');
  const own = p.sex === 'f' ? 'her' : 'his';
  if (p.parents.includes(k.id)) return `${own} ${f ? 'mother' : 'father'}`;
  if (p.children.includes(k.id)) return `${own} ${f ? 'daughter' : 'son'}`;
  return `${own} ${f ? 'sister' : 'brother'}`;
}

const cap = (t: string) => t[0].toUpperCase() + t.slice(1);
