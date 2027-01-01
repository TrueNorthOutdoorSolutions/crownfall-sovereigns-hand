// Sovereign cards (approved by Jerian 2027-01-01). One per deck, outside the 30 cards: it starts in play and can't be removed.
// Names and epithets are Crownfall's own Sovereigns (Crownfall/src/data/sovereigns.json). In Arena they are cosmetic
// only; these powers exist only in Sovereign's Hand. The powers are card-game design, not canon.
export interface SovereignDef { id: string; name: string; epithet: string; text: string }

export const SOVEREIGNS: Record<string, SovereignDef> = Object.fromEntries(([
  { id: 'runefox', name: 'Rune Fox', epithet: 'The Paths Remember', text: 'The first time one of your shards breaks, draw a card.' },
  { id: 'minidragon', name: 'Mini Dragon', epithet: 'The Fire Within', text: 'While you have 3 or fewer shards, your first attacker each turn gets +1 Might this turn.' },
  { id: 'clockknight', name: 'Clockwork Knight', epithet: 'The Eternal Guardian', text: 'Your first Relic each turn costs 1 less.' },
  { id: 'astralowl', name: 'Astral Owl', epithet: 'The Omniscient Watcher', text: 'At the start of your turn, look at the top card of your deck. You may put it on the bottom.' },
  { id: 'shadowcat', name: 'Shadow Cat', epithet: 'The Veiled Predator', text: 'Your first Scheme each turn costs 1 less to spring.' },
  { id: 'tinygolem', name: 'Tiny Golem', epithet: 'The Quiet Ambition', text: 'Your first blocker each turn gets +2 Guard this turn.' },
  { id: 'crownslime', name: 'Crown Slime', epithet: 'The Royal Keeper', text: 'The first time you have 2 or fewer shards, Summon a Crownling.' },
  { id: 'babygriffin', name: 'Baby Griffin', epithet: 'The Bright Spirit', text: 'The first time one of your champions Ascends, Shield it.' },
] as SovereignDef[]).map((s) => [s.id, s]));

/** Champions from outside a Sovereign deck's two Origins. Monsters count as an Origin of their own; Guardians don't count. */
export const OUTSIDERS_MAX = 4;
