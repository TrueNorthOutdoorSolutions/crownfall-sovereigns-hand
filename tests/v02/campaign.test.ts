import { describe, expect, it } from 'vitest';
import { ACT_I, ALL_BOUTS, CAMPAIGN_DECKS } from '../../src/v02/campaign/act1';
import { applySetup, judge } from '../../src/v02/campaign/setup';
import { CARDS, DECKS } from '../../src/v02/content/cards';
import { checkDeck } from '../../src/v02/economy/decks';
import { actor, apply, newGame } from '../../src/v02/rules/engine';
import { chooseAction } from '../../src/v02/ai/bot';

describe('Campaign Act I', () => {
  it('every chapter has 3 Trials of 5 Bouts and a Crowning against its legend', () => {
    for (const c of ACT_I.chapters) {
      expect(c.bouts, c.id).toHaveLength(16);
      for (const t of [1, 2, 3]) expect(c.bouts.filter((b) => b.trial === t)).toHaveLength(5);
      expect(c.bouts.at(-1)!.crowning).toBeDefined();
      expect(c.bouts.at(-1)!.portrait).toBe(c.legend);
    }
    expect(new Set(ALL_BOUTS.map((b) => b.id)).size).toBe(ALL_BOUTS.length);
  });
  it('Act I meets all 55 champions: each is a Bout reward or a Crowning legend', () => {
    const met = new Set<string>();
    for (const b of ALL_BOUTS) for (const id of b.reward.cards ?? []) met.add((CARDS[id] as { canonId: string }).canonId);
    for (const c of ACT_I.chapters) met.add(c.legend);
    const set1 = new Set(Object.values(CARDS).filter((c) => (c as { kind: string }).kind === 'champion' && (c as { set: number }).set === 1 && (c as { family: string }).family === 'champion').map((c) => (c as { canonId: string }).canonId));
    expect(set1.size).toBe(55);
    expect([...set1].filter((id) => !met.has(id))).toEqual([]);
  });
  it('every enemy deck is legal', () => {
    for (const id of Object.values(CAMPAIGN_DECKS)) expect(checkDeck(DECKS[id].main, DECKS[id].ascension).errors, id).toEqual([]);
  });
  it('every card a Bout uses or rewards exists', () => {
    for (const b of ALL_BOUTS) {
      expect(DECKS[b.deck], b.id).toBeDefined();
      for (const id of [b.portrait, ...(b.reward.cards ?? []), ...(b.setup?.myField ?? []), ...(b.setup?.rivalField ?? []), ...(b.setup?.edict ? [b.setup.edict] : [])])
        expect(CARDS[id], `${b.id}: ${id}`).toBeDefined();
    }
  });
  it('every Bout plays to a result in the real engine', () => {
    for (const b of ALL_BOUTS) {
      const pd = ACT_I.chapters.find((c) => c.bouts.includes(b))!.playerDeck;
      const { deck, setup } = b.crowning?.contender ?? b;
      let s = applySetup(newGame({ seed: 11, decks: [pd, deck] }), setup);
      if (setup?.rivalCrown) expect(s.players[1].crown).toHaveLength(setup.rivalCrown);
      if (setup?.myField) expect(s.players[0].field).toHaveLength(setup.myField.length);
      // Check the objective at the same point as the UI. Survival can end a Bout mid-match.
      for (let step = 0; step < 2000 && !judge(s, b.objective).done; step++) {
        const p = actor(s)!;
        const result = apply(s, p, chooseAction(s, p));
        if (result.error) throw new Error(b.id + ' ' + result.error);
        s = result.state;
      }
      const v = judge(s, b.objective);
      expect(v.done, b.id).toBe(true);
      if (b.objective.kind !== 'survive') expect(s.phase, b.id).toBe('over');
      if (v.done && v.won) {
        expect(s.players[0].crown.length, b.id).toBeGreaterThan(0);
        if (b.objective.kind === 'keepShards') expect(s.players[0].crown.length, b.id).toBeGreaterThanOrEqual(b.objective.n);
        if (b.objective.kind !== 'survive') expect(s.players[1].crown, b.id).toHaveLength(0);
      }
    }
  });
});

import { clearBout, getProfile } from '../../src/v02/economy/profile';
describe('Campaign rewards', () => {
  it('the first clear pays Valor and grants the card once; a replay pays nothing', () => {
    const before = getProfile().valor;
    const owned = (k: string) => getProfile().owned[k] ?? 0;
    const solaraKey = 'S1-013|normal';
    const had = owned(solaraKey);
    expect(clearBout('c1-t1-b1', { valor: 60, cards: ['solara'] }).first).toBe(true);
    expect(getProfile().valor).toBe(before + 60);
    expect(owned(solaraKey)).toBe(had + 1);
    expect(clearBout('c1-t1-b1', { valor: 60, cards: ['solara'] }).first).toBe(false);
    expect(getProfile().valor).toBe(before + 60);
  });
  it('checks the exact shard threshold only after a win', () => {
    const s = newGame({ seed: 3, decks: ['banner', 'ember'] });
    const goal = { kind: 'keepShards', n: 3 } as const;
    s.players[0].crown.length = 3;
    expect(judge(s, goal).done).toBe(false);
    s.phase = 'over';
    s.winner = 0;
    expect(judge(s, goal)).toMatchObject({ done: true, won: true });
    s.players[0].crown.pop();
    expect(judge(s, goal)).toMatchObject({ done: true, won: false });
    s.winner = 1;
    expect(judge(s, { kind: 'survive', rounds: 6 })).toMatchObject({ done: true, won: false });
  });
  it('a won survive Bout is judged a win when its round begins', async () => {
    const { judge } = await import('../../src/v02/campaign/setup');
    const s = newGame({ seed: 3, decks: ['banner', 'ember'] });
    s.turn = 10; // round 6
    expect(judge(s, { kind: 'survive', rounds: 6 })).toMatchObject({ done: true, won: true });
  });
});
