import { CARDS, isChampionCard } from '../../content/cards';
import { SET1_PRINTINGS } from '../../content/printings';
import { ASCENSION_MAX, DECK_SIZE, MAX_COPIES, checkDeck } from '../../economy/decks';
import type { SavedDeck } from '../../economy/profile';

const pool = SET1_PRINTINGS.filter(p => p.kind === 'base' && CARDS[p.cardId].kind !== 'ascension').map(p => p.cardId);
export const styles = {
  Balanced: [4, 6, 5, 3, 2],
  Swift: [7, 7, 3, 2, 1],
  Heavy: [3, 4, 4, 5, 4],
};
export type Style = keyof typeof styles;
const slot = (id: string) => Math.max(0, Math.min(CARDS[id].cost, 5) - 1);
const isLegend = (id: string) => {
  const c = CARDS[id];
  return isChampionCard(c) && c.keywords.includes('Ascendant');
};

export function breakdown(deck: SavedDeck) {
  const curve = [0,0,0,0,0];
  let champions = 0, tactics = 0, schemes = 0;
  for (const [id,n] of deck.main) {
    curve[slot(id)] += n;
    const kind = CARDS[id].kind;
    if (kind === 'champion') champions += n;
    if (kind === 'tactic') tactics += n;
    if (kind === 'scheme') schemes += n;
  }
  return { curve, champions, tactics, schemes };
}

// Keep all chosen cards. Score only owned additions, then validate the whole proposal.
export function plan(deck: SavedDeck, owned: (id: string) => number, style: Style) {
  const counts = new Map(deck.main);
  const pile = [...deck.ascension];
  const origins = new Set(deck.main.flatMap(([id]) => {
    const c = CARDS[id];
    return isChampionCard(c) ? c.line.origins : [];
  }));
  const available = pool.filter(id => owned(id) > 0);
  const parts = breakdown(deck);
  let legend = deck.main.some(([id]) => isLegend(id));
  let size = deck.main.reduce((sum,[,n]) => sum+n,0);
  while (size < DECK_SIZE) {
    let best = -Infinity, pick = '';
    for (const id of available) {
      const used = counts.get(id) ?? 0;
      if (used >= Math.min(MAX_COPIES,owned(id)) || (legend && isLegend(id))) continue;
      const c = CARDS[id];
      let score = 0;
      if (isChampionCard(c)) {
        score = (style === 'Heavy' ? 18 : 16) - parts.champions;
        const costs = styles[style];
        score += (costs[slot(id)] - parts.curve[slot(id)]) * .45;
        if (c.line.origins.some(o => origins.has(o))) score += 1.5;
        if (owned(id+'-2') && owned(id+'-3')) score += 1;
        if (!used && pile.includes(id+'-2')) score += 30;
      } else if (c.kind === 'tactic') score = 9 - parts.tactics;
      else if (c.kind === 'scheme') score = 5 - parts.schemes;
      else continue; // Never choose an Edict for the player.
      if (used) score += .2;
      if (score > best) { best = score; pick = id; }
    }
    if (!pick) break;
    counts.set(pick,(counts.get(pick) ?? 0)+1);
    legend ||= isLegend(pick);
    const kind = CARDS[pick].kind;
    if (kind === 'champion') parts.champions++;
    if (kind === 'scheme') parts.schemes++;
    if (kind === 'tactic') parts.tactics++;
    parts.curve[slot(pick)]++;
    size++;
  }
  const bases = [...counts.keys()].filter(id => CARDS[id].kind === 'champion');
  // Repair partial lines first, then prefer complete pairs over lone second stars.
  for (const id of bases) {
    const two = id+'-2', three = id+'-3';
    const missing = pile.includes(three) ? two : three;
    if (pile.length < ASCENSION_MAX && (pile.includes(two) || pile.includes(three)) &&
        !pile.includes(missing) && owned(missing)) pile.push(missing);
  }
  for (const id of bases) {
    const pair = [id+'-2',id+'-3'];
    if (pile.length+2 <= ASCENSION_MAX && pair.every(x => owned(x) && !pile.includes(x))) pile.push(...pair);
  }
  for (const id of bases) {
    const two = id+'-2';
    if (pile.length < ASCENSION_MAX && !pile.includes(two) && owned(two)) pile.push(two);
  }
  const draft = { ...deck, main: [...counts.entries()], ascension: pile };
  const check = checkDeck(draft.main,pile,owned);
  const additions = draft.main.flatMap(([id,n]) => Array<string>(n-(deck.main.find(([k]) => k===id)?.[1] ?? 0)).fill(id));
  return { draft, check, additions, forms: pile.slice(deck.ascension.length) };
}

export function opening(deck: SavedDeck, second: boolean) {
  const cards = deck.main.flatMap(([id,n]) => Array<string>(n).fill(id));
  const draws = second ? 6 : 5;
  const early = cards.filter(id => CARDS[id].kind === 'champion' && CARDS[id].cost <= (second ? 2 : 1)).length;
  let miss = 1;
  for (let i=0; i<draws; i++) miss *= (cards.length-early-i)/(cards.length-i);
  return { cards, draws, chance: Math.round(100*(1-miss)) };
}
