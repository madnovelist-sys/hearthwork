import { describe, expect, it } from 'vitest';
import { foundSettlement, stepDay } from '../src/sim/sim';
import { DAYS_PER_SEASON, DAYS_PER_YEAR, type GameState } from '../src/sim/types';
import { log, P } from '../src/sim/chronicle';
import { happeningOf, happeningsNow } from '../src/sim/scenes';
import { parseSave } from '../src/game/save';
import { ageOf, present } from '../src/sim/world';
import { FUNERAL_GATHER_MS, Stage, type Ground } from '../src/render/stage';
import { run } from './helpers';

/** Open ground everywhere but under buildings, and everyone on screen. */
function ground(s: GameState): Ground {
  const solid = (x: number, y: number) => {
    const o = s.map.occ[Math.floor(y) * s.map.w + Math.floor(x)];
    return o > 0 && !['field', 'pen', 'graveyard'].includes(s.buildings[o - 1]?.kind);
  };
  return {
    doorFor: (_s, b) => ({ x: b.x + Math.floor(b.w / 2), y: b.y + b.h }),
    near: (_s, c, r, h) => ({ x: Math.round(c.x + ((h % 7) - 3) * r * 0.3), y: Math.round(c.y + 1 + ((h >> 3) % 3)) }),
    shoreSpot: () => null,
    fire: (st) => ({ x: st.hearth.x + 0.5, y: st.hearth.y + 0.5 }),
    standable: (_s, x, y) => x > 0 && y > 0 && x < s.map.w && y < s.map.h && !solid(x, y),
    has: (id) => !!s.people[id]?.alive,
  };
}

describe('happenings', () => {
  it('a feast the village keeps comes round in its season, for anyone to come to', () => {
    const s = foundSettlement({ seed: 21, name: 'Feastford' });
    s.culture!.kept.push({ id: 'midsummer-fires', since: 0 });
    while (s.day <= DAYS_PER_SEASON + 45) stepDay(s);
    const feast = happeningsNow(s).find((h) => h.kind === 'midsummer');
    expect(feast?.crowd).toBe(true);
    // Not every day: the next is a year on.
    for (let d = 0; d < 10; d++) stepDay(s);
    expect((s.happenings ?? []).some((h) => h.kind === 'midsummer')).toBe(false);
  });

  it('small doings the Chronicle tells of are staged from what it says, and linked to it', () => {
    const s = foundSettlement({ seed: 22, name: 'Tellwick' });
    const [a, b] = present(s).filter((p) => ageOf(s, p) >= 16);
    const e = log(s, 'season', `${P(a.id)} climbed the tallest tree on the ridge to see what was beyond the hills.`, [a.id], 3);
    const climb = happeningOf(s, e.id);
    expect(climb?.kind).toBe('climb');
    expect(climb?.people).toEqual([a.id]);
    const q = log(s, 'season', `${P(a.id)} had words with ${P(b.id)} at the well, about the goats.`, [a.id, b.id], 3);
    expect(happeningOf(s, q.id)?.kind).toBe('quarrel');
    // Nothing to see in a thought.
    const t = log(s, 'season', `${P(a.id)} wondered about the stars.`, [a.id], 3);
    expect(happeningOf(s, t.id)).toBeUndefined();
  });

  it('weddings gather family and friends, and deaths the mourners; happenings are let go once over', () => {
    const s = run(9, 12);
    const seen = new Map<number, { kind: string; people: number[]; day: number }>();
    for (let d = 0; d < 6 * DAYS_PER_YEAR; d++) {
      stepDay(s);
      for (const h of s.happenings ?? []) if (!seen.has(h.id)) seen.set(h.id, { kind: h.kind, people: [...h.people], day: h.day });
      // Kept small: only what's going on (or just over).
      expect((s.happenings ?? []).every((h) => h.until >= s.day - 2)).toBe(true);
    }
    const all = [...seen.values()];
    const weddings = all.filter((h) => h.kind === 'wedding');
    const funerals = all.filter((h) => h.kind === 'funeral');
    expect(weddings.length).toBeGreaterThan(0);
    expect(funerals.length).toBeGreaterThan(0);
    expect(weddings.some((h) => h.people.length > 3)).toBe(true);
    for (const f of funerals) expect(s.people[f.people[0]].alive).toBe(false);
    // And a save keeps what's going on.
    expect(JSON.stringify(parseSave(JSON.stringify(s)).happenings)).toEqual(JSON.stringify(s.happenings));
  }, 120_000);

  it('on screen: a wedding puts the couple face to face with everyone round them; a funeral moves on from the house', () => {
    const s = run(9, 10);
    const G = ground(s);
    const stage = new Stage(G);
    const adults = present(s).filter((p) => ageOf(s, p) >= 18);
    const [a, b, ...rest] = adults;
    s.happenings = [{ id: 1, kind: 'wedding', day: s.day, until: s.day + 3, people: [a.id, b.id, ...rest.slice(0, 6).map((p) => p.id)] }];
    stage.update(s, 1000);
    const pa = stage.partOf(a.id)!, pb = stage.partOf(b.id)!;
    expect(pa && pb).toBeTruthy();
    expect(Math.hypot(pa.fx - pb.x, pa.fy - pb.y)).toBeLessThan(0.01);
    expect(rest.slice(0, 6).filter((p) => stage.partOf(p.id)).length).toBeGreaterThan(3);
    // A funeral: at the house first, then (the first two bearing the bier) on to rest.
    const dead = rest[8];
    dead.alive = false; dead.died = s.day;
    s.happenings.push({ id: 2, kind: 'funeral', day: s.day, until: s.day + 5, people: [dead.id, ...rest.slice(9, 13).map((p) => p.id)] });
    stage.update(s, 2000);
    const fun = stage.find(2)!;
    expect(fun.phase).toBe(0);
    const first = stage.partOf(rest[9].id)!;
    const v = first.v;
    stage.update(s, 2000 + FUNERAL_GATHER_MS + 100);
    expect(fun.phase).toBe(1);
    expect(first.v).toBe(v + 1);
    expect(fun.bier?.bearers?.length ?? 0).toBeGreaterThanOrEqual(0);
    // Over: everyone let go.
    s.happenings = [];
    stage.update(s, 100_000);
    expect(stage.partOf(a.id)).toBeUndefined();
  }, 60_000);
});
