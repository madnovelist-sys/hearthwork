// Telling: how the Chronicle words the things that happen again and again
// (weddings, births, fevers, coming of age, courtships, partings, accidents,
// harvests), so that the hundredth wedding doesn't read like the first. Each is
// put together from what's actually so: the season and the weather, who stood
// with them, how long they'd been courting, the village's own ways (a red cord at
// a handfasting, the mead jar), the family (a third child, a first grandchild, a
// baby named for a grandmother), who sat by the sickbed. And no wording is used
// again until most of the others have been.
import { P } from './chronicle';
import { chance, pick } from './rng';
import type { GameState, Person } from './types';
import { DAYS_PER_YEAR } from './types';
import { ageOf, objectPronoun, possessive, pronoun, seasonIndex } from './world';
import { DREAM_LABEL } from './people';
import { bond } from './tales';

/** One of several ways of saying something, not one used lately for the same thing. */
export function vary(s: GameState, slot: string, lines: string[]): string {
  const recent = (s.flags.recentLines ??= []);
  const fresh = lines.filter((l) => !recent.includes(`${slot}:${l.slice(0, 24)}`));
  const line = pick(s.rng, fresh.length ? fresh : lines);
  recent.push(`${slot}:${line.slice(0, 24)}`);
  if (recent.length > 120) recent.splice(0, recent.length - 120);
  return line;
}

const cap = (t: string) => t[0].toUpperCase() + t.slice(1);
const keeps = (s: GameState, id: string) => !!s.culture?.kept.some((k) => k.id === id);
const alive = (s: GameState, id: number | undefined) => { const p = id !== undefined ? s.people[id] : undefined; return p?.alive && p.away === undefined ? p : undefined; };

// ---------------------------------------------------------------------------
// Weddings

const WED: string[][] = [
  ['were wed under the blossoming trees', 'were wed in the spring rain, and nobody minded', 'married when the swallows came back', 'were wed on a bright, windy spring morning', 'married with the new barley just green in the fields'],
  ['were wed in the long summer light', 'married at midsummer, barefoot in the grass', 'were wed on the hottest day of the year', 'married in the cool of a summer evening, down by the river', 'were wed with the barley standing high'],
  ['were wed at the harvest fire', 'married when the leaves turned', 'were wed in the autumn mist', 'married with the last of the harvest safely in', 'were wed under the big harvest moon'],
  ['were wed in the snow, by the hearth', 'married on the shortest day, and called it the longest', 'were wed in a hard frost, their breath in clouds', 'married by firelight in the deep of winter', 'were wed with snow on everyone\'s shoulders'],
];

/** A wedding, as the Chronicle tells it. `since`: the day their courting began. */
export function weddingText(s: GameState, a: Person, b: Person, since?: number): string {
  const season = seasonIndex(s.day);
  let text = `${P(a.id)} and ${P(b.id)} ${vary(s, `wed${season}`, WED[season])}.`;
  const more: string[] = [];
  if (keeps(s, 'handfasting')) more.push(`Their hands were bound with a red cord, as is the way in ${s.name}.`, 'They were handfasted, and spent the rest of the day trying to eat with one hand each.');
  if (keeps(s, 'wedding-mead')) more.push('The mead was opened, and then more mead.', 'There was mead, and dancing, and more mead.');
  const parent = [...a.parents, ...b.parents].map((id) => alive(s, id)).find((p) => p);
  if (parent) more.push(`${P(parent.id)} wept through all of it.`, `${P(parent.id)} gave the feast, and would hear no thanks for it.`);
  if (since !== undefined && s.day - since > DAYS_PER_YEAR) more.push(`They had been courting for ${s.day - since > DAYS_PER_YEAR * 2 ? 'years' : 'more than a year'}, and some had given up waiting.`);
  else if (since !== undefined && s.day - since < 60) more.push('Nobody could remember a quicker courtship.');
  const widowed = [a, b].find((p) => p.widowed !== undefined);
  if (widowed) more.push(`For ${P(widowed.id)}, it was a second marriage, and a happier day than anyone had expected.`);
  const how = bond(s, a, b)?.why;
  if (how && /^(evenings|visits|playing)/.test(how)) more.push(`It had all begun with ${how}.`);
  if (s.weather?.sky === 'rain' || s.weather?.sky === 'storm') more.push('It rained all day, and nobody went in.');
  if (more.length && chance(s.rng, 0.75)) text += ` ${vary(s, 'wed-more', more)}`;
  return text;
}

// ---------------------------------------------------------------------------
// Births

/** A birth (or twins), as the Chronicle tells it. */
export function birthText(s: GameState, mother: Person, father: Person | undefined, babies: Person[]): string {
  const parents = father ? `${P(mother.id)} and ${P(father.id)}` : P(mother.id);
  const names = babies.map((b) => P(b.id));
  if (babies.length > 1) {
    return vary(s, 'twins', [
      `${parents} welcomed twins: ${names[0]} and ${names[1]}.`,
      `Twins for ${parents}! ${names[0]} came first, and ${names[1]} soon after, louder.`,
      `${P(mother.id)} gave birth to twins, ${names[0]} and ${names[1]}, and the whole ${s.stage} came to look.`,
    ]);
  }
  const b = babies[0];
  const kind = b.sex === 'f' ? 'daughter' : 'son';
  const season = seasonIndex(s.day);
  const when = ['in the spring', 'in the summer heat', 'in the middle of the harvest', 'in the deep of winter'][season];
  const nth = mother.children.length;
  const ord = ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh'][nth] ?? `${nth}th`;
  let text = vary(s, 'birth', [
    `${parents} welcomed a ${kind}, ${names[0]}.`,
    `A ${kind} for ${parents}: ${names[0]}.`,
    `${names[0]} was born to ${parents} ${when}.`,
    `${P(mother.id)} gave birth to a ${kind}, ${names[0]}${nth > 1 ? `, ${possessive(mother)} ${ord}` : ''}.`,
    `${parents} had a ${kind}, and called ${b.sex === 'f' ? 'her' : 'him'} ${names[0]}.`,
  ]);
  const more: string[] = [];
  // Named for a grandparent?
  const grand = [...mother.parents, ...(father?.parents ?? [])].map((id) => s.people[id]).find((g) => g && g.first === b.first);
  if (grand) more.push(`${b.sex === 'f' ? 'She' : 'He'} was named for ${grand.sex === 'f' ? 'a grandmother' : 'a grandfather'}${grand.alive ? `, who was very pleased about it` : ' who had not lived to see it'}.`);
  // A first grandchild: none of their other children have children yet.
  const gp = nth === 1 ? [...mother.parents, ...(father?.parents ?? [])].map((id) => alive(s, id)).find((g) => g && g.children.every((c) => c === mother.id || c === father?.id || !s.people[c]?.children.length)) : undefined;
  if (gp) more.push(`${P(gp.id)} was a grandparent at last, and told everyone.`);
  if (nth >= 4) more.push(`It was a full house now, and getting fuller.`);
  if (s.weather?.sky === 'storm') more.push(`${cap(pronoun(b))} came in the middle of a storm, and has been loud ever since.`);
  if (season === 3 && (s.weather?.snow ?? 0) > 1) more.push('Snow lay thick on the roofs, and the fire was kept high for days.');
  if (more.length && chance(s.rng, 0.6)) text += ` ${vary(s, 'birth-more', more)}`;
  return text;
}

// ---------------------------------------------------------------------------
// Fever and recovery

/** Someone falls gravely ill: who'll worry most. */
export function illnessText(s: GameState, p: Person): string {
  const name = P(p.id);
  let text = vary(s, 'ill', [
    `${name} fell gravely ill.`,
    `${name} took a fever that would not break.`,
    `A fever struck ${name} down, and it was a bad one.`,
    `${name} lay burning with fever, and the house went quiet.`,
    `${name} fell sick, so sick that ${possessive(p)} family sent for whoever knew herbs.`,
  ]);
  const near = (p.spouse !== undefined ? alive(s, p.spouse) : undefined) ?? p.parents.map((id) => alive(s, id)).find((x) => x);
  if (near && chance(s.rng, 0.5)) text += ` ${vary(s, 'ill-more', [`${P(near.id)} hardly left ${possessive(p)} side.`, `${P(near.id)} sat up with ${objectPronoun(p)} through the nights.`, `${P(near.id)} was frantic.`])}`;
  return text;
}

/** Someone recovers from a bad fever; whoever sat by the bed gets the credit. */
export function recoveryText(s: GameState, p: Person, by?: number): string {
  const name = P(p.id);
  let text = vary(s, 'well', [
    `${name} recovered from the fever, thinner but alive.`,
    `${name} got up from the sickbed at last.`,
    `${name} came through the fever.`,
    `The fever broke, and ${name} asked for something to eat.`,
    `${name} was well again, to everyone's relief.`,
  ]);
  const nurse = alive(s, by);
  if (nurse && nurse.id !== p.id) text += ` ${vary(s, 'well-more', [`${P(nurse.id)} had sat by the bed every night.`, `${cap(pronoun(p))} owed it to ${P(nurse.id)}, who had never left the bedside.`, `${P(nurse.id)} slept for two days afterwards.`])}`;
  return text;
}

// ---------------------------------------------------------------------------
// Growing up, courting and parting

export function comingOfAgeText(s: GameState, p: Person): string {
  const name = P(p.id);
  const lines = [
    `${name} came of age at sixteen.`,
    `${name} turned sixteen and was counted among the grown.`,
    `${name} turned sixteen, and took ${possessive(p)} place at the fire with the grown.`,
    `${name} was sixteen, and suddenly too old for the children's games.`,
  ];
  if (!p.dreamMet) lines.push(`${name} turned sixteen, and told anyone who would listen that ${pronoun(p)} meant ${DREAM_LABEL[p.dream]}.`);
  const parent = p.parents.map((id) => alive(s, id)).find((x) => x);
  if (parent) lines.push(`${name} came of age, and ${P(parent.id)} pretended not to be proud.`);
  return vary(s, 'age', lines);
}

export function courtshipText(s: GameState, p: Person, o: Person): string {
  const a = P(p.id), b = P(o.id);
  const season = seasonIndex(s.day);
  const gift = ['the first violets', 'a string of river shells', 'a basket of blackberries', 'a carved bone comb'][season];
  return vary(s, 'court', [
    `${a} and ${b} were seen walking together by the river.`,
    `${a} began courting ${b}.`,
    `${b} caught the eye of ${a}, and the whole ${s.stage} noticed.`,
    `${a} brought ${b} ${gift}, and went red to the ears.`,
    `${a} and ${b} sat a long time together at the fire, and everyone noticed.`,
    `${a} kept finding reasons to pass ${b}'s door.`,
    `${a} asked ${b} to walk out with ${objectPronoun(p)}, and ${b} said yes before ${pronoun(p)} had finished asking.`,
  ]);
}

export function partingText(s: GameState, p: Person, o: Person): string {
  const a = P(p.id), b = P(o.id);
  return vary(s, 'part', [
    `${a} and ${b} went their separate ways.`,
    `It didn't work out between ${a} and ${b}.`,
    `${a} and ${b} parted, not unkindly.`,
    `${a} ended it with ${b}, and spent a week out at the far fields.`,
    `${a} and ${b} quarrelled, and this time they did not make it up.`,
  ]);
}

/** A bad accident at work (`event`: "was gored by an ox"), and who it falls on. */
export function injuryText(s: GameState, p: Person, event: string): string {
  const name = P(p.id);
  const age = ageOf(s, p);
  return vary(s, 'hurt', [
    `${name} ${event}.`,
    `${name} ${event}, and was laid up for a long while.`,
    `Bad luck: ${name} ${event}.`,
    `${name} ${event}. ${age >= 40 ? 'Not as quick as once' : 'Too quick, and not careful enough'}, people said.`,
    `${name} ${event}, and the work had to be shared out among the rest.`,
  ]);
}

// ---------------------------------------------------------------------------
// Harvests

export function harvestText(s: GameState, rich: boolean): string {
  if (rich) return vary(s, 'harvest-rich', [
    'The harvest was rich. The stores were full going into winter, and there was dancing around the fire.',
    'A fat year: the granary could hold no more, and baskets of barley stood in the doorways.',
    `The best harvest anyone in ${s.name} could remember. They ate well, and sang worse.`,
    'The barley came in heavy and dry. Nobody would go hungry this winter.',
    'Full stores, full bellies. The winter held no fear that year.',
  ]);
  return vary(s, 'harvest-thin', [
    `The harvest was thin. ${s.name} went into winter with too little in its stores.`,
    'A poor harvest: the barley came in light and late, and people looked at the stores and said nothing.',
    `The fields gave little that year. ${s.name} would have to be careful.`,
  ]);
}

/** Small kindnesses between friends (for tales): what one does for another, given what's going on. */
export function kindnessDeeds(s: GameState, a: Person, b: Person): string[] {
  const A = P(a.id), B = P(b.id), his = possessive(a);
  const out: string[] = [];
  if (b.injured) out.push(`${A} did ${B}'s work as well as ${his} own until ${B}'s leg had mended`);
  if (b.pregnant) out.push(`${A} made a cradle for ${B}'s baby, and wouldn't say how long it had taken`);
  if (b.children.some((c) => s.people[c]?.alive && s.day - s.people[c].born < 60)) out.push(`${A} brought broth to ${B}'s door every day after the baby came`);
  if (b.plan?.kind === 'grieve' && s.day - b.plan.day <= 1) out.push(`${A} went with ${B} to the grave, and stood with ${objectPronoun(b)} a long time without a word`);
  if (seasonIndex(s.day) === 2) out.push(`${A} helped bring in ${B}'s barley before the rain`);
  out.push(
    `${A} patched the hole in ${B}'s roof before the rain came`,
    `${A} walked ${B} home in the dark, the long way round, so ${pronoun(b)} wouldn't be alone`,
    `${A} left a pot of stew at ${B}'s door, and said it was too much for one house`,
    `${A} took ${B}'s children for the day so ${B} could sleep`,
    `${A} stood up for ${B} at the fire when nobody else would`,
    `${A} carried ${B}'s water up from the well for a week`,
  );
  return out;
}

/**
 * Now and then, a line after a death about the life that ended: what they leave behind, or what
 * they'll be remembered for. (With a space in front, or nothing.)
 */
export function epitaph(s: GameState, p: Person): string {
  if (!chance(s.rng, 0.5)) return '';
  const kids = p.children.filter((c) => s.people[c]?.alive).length;
  const sp = p.spouse !== undefined ? alive(s, p.spouse) : undefined;
  const lines: string[] = [];
  if (sp) lines.push(`${P(sp.id)} was left alone in the house they had shared.`);
  if (kids >= 3) lines.push(`${cap(pronoun(p))} left ${kids} children, and they stood together at the end.`);
  else if (kids === 1) lines.push(`${cap(possessive(p))} only child, ${P(p.children.find((c) => s.people[c]?.alive)!)}, took it hard.`);
  if (p.job && !['child', 'elder'].includes(p.job)) lines.push(`There was nobody quite like ${objectPronoun(p)} at the ${p.job === 'farmer' ? 'harvest' : 'work'}.`);
  if (p.traits.includes('cheerful')) lines.push('The fire was quieter without that laugh.');
  if (p.traits.includes('kind')) lines.push('Half the village had some kindness of theirs to remember.');
  if (p.traits.includes('stubborn')) lines.push(`${cap(pronoun(p))} had argued with nearly everyone, and nearly everyone came.`);
  if (p.dream && !p.dreamMet) lines.push(`${cap(pronoun(p))} had always meant ${DREAM_LABEL[p.dream]}, and never had.`);
  return lines.length ? ` ${vary(s, 'epitaph', lines)}` : '';
}

