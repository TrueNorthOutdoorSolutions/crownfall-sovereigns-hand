import { describe, expect, it } from 'vitest';
import { ALL_LINES, CARDS, DECKS, STARTER_DECK_IDS } from '../../src/v02/content/cards';
import { SOVEREIGNS } from '../../src/v02/content/sovereigns';
import { BALANCE_2027, STARTER_SOVEREIGNS, changedNote } from '../../src/v02/content/balance2027';
import { SET1_PRINTINGS } from '../../src/v02/content/printings';
import { RULES, apply, breaksThrough, legalActions, might, newGame, relicCost, responseOptions, schemeCost } from '../../src/v02/rules/engine';
import { chooseAction, playOut } from '../../src/v02/ai/bot';
import { checkDeck } from '../../src/v02/economy/decks';
import type { ChampionInPlay, GameState, PlayerIndex } from '../../src/v02/rules/types';

/** A quiet board: player 0's battle step, no cards in hand, no Sovereigns unless given. */
function board(sov0?: string, sov1?: string): GameState {
  let s = newGame({ seed: 9, decks: ['banner', 'ember'], first: 0 });
  s = apply(s, 0, { type: 'mulligan', redraw: false }).state;
  s = apply(s, 1, { type: 'mulligan', redraw: false }).state;
  s.turn = 4; s.phase = 'battle'; s.pending = null; s.queue = [];
  s.players.forEach((p, i) => { p.hand = []; p.field = []; p.schemes = []; p.command = 5; p.commandMax = 5; p.sovereign = [sov0, sov1][i]; p.sovereignUsed = undefined; });
  s.players.forEach((p) => { p.crown = Array(5).fill('kael'); });
  return s;
}
function put(s: GameState, p: PlayerIndex, stack: string[], m = 0, g = 0): ChampionInPlay {
  const c: ChampionInPlay = { uid: s.nextUid++, owner: p, stack, exhausted: false, arrivedTurn: 0, ascendedTurn: -1, shield: false, mods: { might: m, guard: g }, blocking: false, noAttack: false, readiedTurn: -1, relic: null };
  s.players[p].field.push(c);
  return c;
}
const run = (s: GameState, p: PlayerIndex, a: Parameters<typeof apply>[2]) => { const r = apply(s, p, a); expect(r.error).toBeNull(); return r.state; };

describe('Rules 2027-01', () => {
  it('a 3/2 attacking into a 2/3 blocker: both fall and no shard breaks', () => {
    const s = board(); const a = put(s, 0, ['kael']), b = put(s, 1, ['gearwick@2']);
    let t = run(s, 0, { type: 'attack', uid: a.uid, target: 'crown' });
    t = run(t, 1, { type: 'block', uid: b.uid });
    expect([t.players[0].field.length, t.players[1].field.length, t.players[1].crown.length]).toEqual([0, 0, 5]);
  });
  it.each([[['rowan'], 5], [['rowan', 'rowan-2'], 5], [['rowan', 'rowan-2', 'rowan-3'], 4]] as [string[], number][])('%j beating its blocker leaves %i shards', (stack, left) => {
    const s = board(); const a = put(s, 0, stack, 5, 5), b = put(s, 1, ['kael']);
    let t = run(s, 0, { type: 'attack', uid: a.uid, target: 'crown' });
    if (t.pending?.kind === 'choose') t = run(t, 0, { type: 'choose', key: t.pending.options[0].key });
    t = run(t, 1, { type: 'block', uid: b.uid });
    expect(t.players[1].field).toHaveLength(0);
    expect(t.players[1].crown).toHaveLength(left);
    expect(breaksThrough(a, 9, 1)).toBe(stack.length === 3);
  });
  it('losing shards to an attack gives +1 Command each at the next refill, once', () => {
    expect(RULES.shardCommand).toBe(true);
    const s = board(); const a = put(s, 0, ['rowan', 'rowan-2', 'rowan-3']);
    let t = run(s, 0, { type: 'attack', uid: a.uid, target: 'crown' });
    expect(t.players[1].crown).toHaveLength(3);
    t = run(t, 0, { type: 'endBattle' }); t = run(t, 0, { type: 'endTurn' });
    expect([t.players[1].commandMax, t.players[1].command]).toEqual([6, 8]);
    t = run(t, 1, { type: 'toBattle' }); t = run(t, 1, { type: 'endBattle' }); t = run(t, 1, { type: 'endTurn' });
    t = run(t, 0, { type: 'toBattle' }); t = run(t, 0, { type: 'endBattle' }); t = run(t, 0, { type: 'endTurn' });
    expect(t.players[1].command).toBe(7);
  });
  it('Swift: Mend in an unblocked attack, never a card that would do nothing, never your last shard', () => {
    const s = board(); s.players[1].hand = ['crown_divided', 'flare-up', 'hex_void', 'kael']; s.players[1].crown = ['kael']; const a = put(s, 0, ['rowan']);
    const t = run(s, 0, { type: 'attack', uid: a.uid, target: 'crown' });
    expect(responseOptions(t, 1).map((o) => o.key)).toEqual(['h:0']);
    const b = put(t, 1, ['kael']); t.combat!.defender = b.uid;
    expect(responseOptions(t, 1).map((o) => o.key)).toEqual(['h:0', 'h:1']);
  });
});

describe('Sovereign cards', () => {
  it('Mini Dragon: first attacker each turn, only at 3 or fewer shards', () => {
    const s = board('minidragon'); const a = put(s, 0, ['rowan']), b = put(s, 0, ['rowan']);
    const at5 = run(s, 0, { type: 'attack', uid: a.uid, target: 'crown' });
    expect(at5.players[0].field[0].mods.might).toBe(0);
    s.players[0].crown.length = 3;
    let t = run(s, 0, { type: 'attack', uid: a.uid, target: 'crown' });
    t = run(t, 0, { type: 'attack', uid: b.uid, target: 'crown' });
    expect(t.players[0].field.map((c) => c.mods.might)).toEqual([1, 0]);
  });
  it('Tiny Golem: first blocker gets +2 Guard, the second none', () => {
    const s = board(undefined, 'tinygolem'); const a = put(s, 0, ['rowan']), a2 = put(s, 0, ['rowan']), b = put(s, 1, ['gearwick@2']), b2 = put(s, 1, ['gearwick@2']);
    let t = run(s, 0, { type: 'attack', uid: a.uid, target: 'crown' }); t = run(t, 1, { type: 'block', uid: b.uid });
    t = run(t, 0, { type: 'attack', uid: a2.uid, target: 'crown' }); t = run(t, 1, { type: 'block', uid: b2.uid });
    expect(t.players[1].field.map((c) => c.mods.guard)).toEqual([2, 0]);
  });
  it('Clockwork Knight and Shadow Cat: only the first each turn is cheaper', () => {
    const s = board('clockknight', 'shadowcat'); s.phase = 'main'; const r = CARDS['relic-colossus_edge'] as never, d = CARDS['head_splits'] as never;
    const a = put(s, 0, ['kael']); put(s, 0, ['rowan']); s.players[0].hand = ['relic-colossus_edge'];
    expect([relicCost(s, r, 0), relicCost(s, r, 1), schemeCost(s, 1, d), schemeCost(s, 0, d)]).toEqual([1, 2, 1, 2]);
    const t = run(s, 0, { type: 'equip', handIndex: 0, uid: a.uid });
    expect([t.players[0].command, relicCost(t, r, 0)]).toEqual([4, 2]);
  });
  it('Rune Fox draws and Crown Slime summons, once per game', () => {
    for (const [id, check] of [['runefox', (t: GameState) => t.players[1].deck.length], ['crownslime', (t: GameState) => t.players[1].field.length]] as const) {
      const s = board(undefined, id); s.players[1].crown.length = 4; const before = check(s);
      const a = put(s, 0, ['rowan', 'rowan-2', 'rowan-3']), b = put(s, 0, ['bramble']);
      let t = run(s, 0, { type: 'attack', uid: a.uid, target: 'crown' });
      expect(Math.abs(check(t) - before), id).toBe(1);
      const now = check(t);
      t = run(t, 0, { type: 'attack', uid: b.uid, target: 'crown' });
      if (t.pending?.kind === 'block') t = run(t, 1, { type: 'block', uid: null });
      expect(check(t), id).toBe(now);
    }
  });
  it('Astral Owl may bottom the top card and only its owner is asked', () => {
    const s = board(undefined, 'astralowl'); const top = s.players[1].deck.at(-1)!;
    let t = run(s, 0, { type: 'endBattle' }); t = run(t, 0, { type: 'endTurn' });
    expect(t.pending).toMatchObject({ kind: 'choose', player: 1, optional: true });
    const keep = run(t, 1, { type: 'choose', key: null }); expect(keep.players[1].hand.at(-1)).toBe(top);
    const move = run(t, 1, { type: 'choose', key: 'bottom' }); expect(move.players[1].deck[0]).toBe(top);
  });
  it('Baby Griffin Shields the first Ascended champion only', () => {
    const s = board('babygriffin'); s.phase = 'main'; s.players[0].ascension = ['kael-2', 'rowan-2']; const a = put(s, 0, ['kael']), b = put(s, 0, ['rowan']);
    let t = run(s, 0, { type: 'ascend', uid: a.uid }); expect(t.players[0].field[0].shield).toBe(true);
    t.players[0].ascendedOnTurn = -1; t = run(t, 0, { type: 'ascend', uid: b.uid }); expect(t.players[0].field[1].shield).toBe(false);
  });
  it('deck rule: two Origins and at most 4 outsiders', () => {
    for (const d of STARTER_DECK_IDS) { expect(SOVEREIGNS[DECKS[d].sovereign!], d).toBeTruthy(); expect(checkDeck(DECKS[d].main, DECKS[d].ascension, undefined, DECKS[d].sovereign).errors, d).toEqual([]); }
    const mix = [['rowan', 2], ['fen', 2], ['bramble', 2], ['grimm', 2], ['kira', 2], ['rally-banners', 2]] as [string, number][];
    expect(checkDeck(mix, [], undefined, 'runefox').errors.join()).toMatch(/two Origins/);
    expect(checkDeck(mix, []).errors.join()).not.toMatch(/two Origins/);
  });
});

describe('Balance changes 2027-01', () => {
  it('every ★★ and ★★★ form still has more Might and more Guard than the form below it', () => {
    for (const l of ALL_LINES) for (const f of l.forms) if (f.star > 1) {
      const below = l.forms[f.star - 2];
      expect(f.might > below.might && f.guard > below.guard, `${l.name} ${f.star}`).toBe(true);
    }
  });
  it('each change names a real card once, and Origin rewards say what they do', () => {
    expect(new Set(BALANCE_2027.map((c) => c.id)).size).toBe(BALANCE_2027.length);
    for (const c of BALANCE_2027) {
      expect(CARDS[c.id], c.id).toBeTruthy();
      const a = c.statics?.originAura;
      if (a) { expect(CARDS[c.id].text, c.id).toContain(`+${a.might} Might`); if (a.guard) expect(CARDS[c.id].text, c.id).toContain(`+${a.guard} Guard`); }
    }
    expect(Object.keys(STARTER_SOVEREIGNS).sort()).toEqual([...STARTER_DECK_IDS].sort());
  });
  it('an Origin reward helps that Origin only', () => {
    const s = board(); put(s, 0, ['vespera@2', 'vespera@2-2', 'vespera@2-3']); const n = put(s, 0, ['nyx']), k = put(s, 0, ['kael']);
    expect([might(s, n), might(s, k)]).toEqual([4, 3]);
  });
  it('every Sovereign with every starter deck: legal moves only, nothing lost, every game ends', () => {
    const count = (s: GameState, p: PlayerIndex) => { const x = s.players[p]; return x.deck.length + x.hand.length + x.crown.length + x.fallen.length + x.ascension.length + x.schemes.length + (x.edictCard ? 1 : 0)
      + x.field.reduce((n, c) => n + (c.token ? 0 : c.stack.length), 0) + s.players.flatMap((y) => y.field).filter((c) => c.relic && (c.relicOwner ?? c.owner) === p).length; };
    let g = 0;
    for (const sov of Object.keys(SOVEREIGNS)) for (const d of STARTER_DECK_IDS) {
      DECKS['t-sov'] = { ...DECKS[d], sovereign: sov };
      let s = newGame({ seed: 400 + g, decks: ['t-sov', STARTER_DECK_IDS[g++ % 6]] });
      const start = [count(s, 0), count(s, 1)];
      for (let i = 0; i < 4000 && s.phase !== 'over'; i++) { const p = (s.pending?.player ?? s.active) as PlayerIndex; const a = chooseAction(s, p); expect(legalActions(s)).toContainEqual(a); s = run(s, p, a); }
      expect(s.phase).toBe('over'); expect([count(s, 0), count(s, 1)]).toEqual(start);
    }
    delete DECKS['t-sov']; expect(playOut).toBeTypeOf('function');
  });
});

describe('the "Now" strip over card pictures', () => {
  it('never shows over an ordinary picture, and always over a special version that still shows old numbers', () => {
    const ids = new Set(BALANCE_2027.map((c) => c.id));
    const changed = SET1_PRINTINGS.filter((p) => ids.has(p.cardId));
    expect(changed.length).toBeGreaterThan(40);
    for (const p of changed) expect(Boolean(changedNote(CARDS[p.cardId], p.kind === 'base')), p.id).toBe(p.kind !== 'base');
    for (const id of ids) expect(changedNote(CARDS[id], true)).toBeNull();
  });
});
