// Balance changes of 2027-01 (approved by Jerian 2027-01-01 after testing). Every number and text change is in this one
// list, so undoing one is a single line. They are written into the source cards before anything reads them, so the game,
// the master lists and the art prompts all agree. The card pictures were corrected on 2027-01-01, except the special
// versions (Alternate Art, Masterwork, Omega), which still show the old values (see changedNote).
import type { Card, DeckDef, Effect, Statics } from './cards';

interface Change {
  id: string;
  why: 'strong' | 'plain' | 'mythic' | 'swift' | 'origin' | 'weak';
  cost?: number; might?: number; guard?: number;
  rarity?: 'mythic' | 'epic' | 'elite' | 'uncommon' | 'common';
  swift?: boolean;
  keywords?: string[];
  statics?: Statics;
  effects?: Effect[];
  /** Replace the n of the first effect with this op, in the named list. */
  n?: { list: 'effects' | 'ascend' | 'attack' | 'arrive'; op: Effect['op']; n: number; field?: 'n' | 'maxCost' | 'guard' };
  /** Text edit: [find, replace], or a whole new text. */
  text?: [string, string] | string;
}
const aura = (Origin: string, might: number, guard?: number) => `Your other ${Origin} champions have +${might} Might${guard ? ` and +${guard} Guard` : ''}.`;

export const BALANCE_2027: Change[] = [
  // 1. Six cards that win too often.
  { id: 'windfall', why: 'strong', n: { list: 'effects', op: 'command', n: 3 }, text: ['4', '3'] },
  { id: 'hex_creation', why: 'strong', effects: [{ op: 'summon', token: 'token-crownling', count: 1 }, { op: 'draw', n: 1 }], text: 'Summon a Crownling. Draw a card.' },
  { id: 'dark_bargain', why: 'strong', n: { list: 'effects', op: 'deployFree', n: 4, field: 'maxCost' }, text: ['5 or less', '4 or less'] },
  { id: 'head_splits', why: 'strong', cost: 2 },
  { id: 'summoners_pact', why: 'strong', cost: 2 },
  { id: 'blood_price', why: 'strong', n: { list: 'effects', op: 'command', n: 2 }, text: ['Gain 3', 'Gain 2'] },
  // 2. Commons above the ladder ("a 1-cost Common is about 1/1; 2/1 with Charge is a Mythic").
  { id: 'kira', why: 'plain', might: 1 },
  { id: 'bolt', why: 'plain', guard: 1 },
  { id: 'bolt-2', why: 'plain', guard: 6 },
  { id: 'grimm@2-2', why: 'plain', guard: 6 },
  { id: 'rowan@2-2', why: 'plain', might: 3 },
  { id: 'grimm', why: 'plain', guard: 2 },
  { id: 'rowan', why: 'plain', might: 1 },
  { id: 'rowan@2', why: 'plain', might: 1 },
  { id: 'rowan-2', why: 'plain', might: 4 },
  { id: 'rowan@2-3', why: 'plain', might: 7 },
  { id: 'bramble@2-2', why: 'plain', guard: 4 },
  { id: 'wild_gift', why: 'plain', n: { list: 'effects', op: 'deployFree', n: 2, field: 'maxCost' }, text: ['3 or less', '2 or less'] },
  { id: 'solara-2', why: 'plain', guard: 4 },
  { id: 'bloodscent', why: 'plain', n: { list: 'effects', op: 'buff', n: 2, field: 'guard' }, text: ['+3 Guard', '+2 Guard'] },
  // 3. Mythics.
  { id: 'nyx@2', why: 'mythic', rarity: 'mythic', keywords: ['Charge', 'Ambush'] },
  { id: 'hexie@2-3', why: 'mythic', might: 8, guard: 10 },
  { id: 'crownless@2-3', why: 'mythic', cost: 1, might: 16, guard: 15 },
  { id: 'noctara@2-3', why: 'mythic', guard: 15, might: 14, cost: 1 },
  { id: 'aurex@2-3', why: 'mythic', might: 15, cost: 1, guard: 14 },
  { id: 'atlas@2-3', why: 'mythic', guard: 17, might: 13, cost: 1 },
  { id: 'unwritten@2-3', why: 'mythic', guard: 15, might: 14, cost: 1 },
  { id: 'mother@2-3', why: 'mythic', guard: 17, might: 12, cost: 1 },
  { id: 'sol@2-3', why: 'mythic', guard: 15, might: 14, cost: 1 },
  { id: 'zyrak@2-3', why: 'mythic', cost: 1, might: 10, guard: 11 },
  { id: 'morrow@2-3', why: 'mythic', might: 10, cost: 1, guard: 11 },
  { id: 'relic-first_realm_crown', why: 'mythic', cost: 2 },
  { id: 'relic-hourglass_of_ash', why: 'mythic', cost: 2 },
  { id: 'fourth_crown', why: 'mythic', cost: 2 },
  { id: 'apex_ascension', why: 'mythic', cost: 3 },
  { id: 'relic-starless_tome', why: 'mythic', cost: 2 },
  { id: 'astryon-3', why: 'mythic', guard: 12, might: 14, cost: 1 },
  { id: 'veilwalker-3', why: 'mythic', guard: 10, might: 14, cost: 1 },
  { id: 'veyra-3', why: 'mythic', guard: 13, might: 16, cost: 1 },
  { id: 'sol-3', why: 'mythic', cost: 2 },
  { id: 'atlas-3', why: 'mythic', cost: 2 },
  { id: 'unwritten-3', why: 'mythic', cost: 2 },
  { id: 'mother-3', why: 'mythic', cost: 2 },
  // 4. More to do on the rival's turn.
  { id: 'firebolt', why: 'swift', swift: true },
  { id: 'glass_crown', why: 'swift', swift: true },
  { id: 'hex_fortune', why: 'swift', swift: true },
  { id: 'hex_void', why: 'swift', swift: true },
  { id: 'guardian_falls', why: 'swift', swift: true },
  { id: 'crown_divided', why: 'swift', swift: true },
  // 5. A reward for playing each Origin that had none.
  { id: 'vespera@2-3', why: 'origin', statics: { originAura: { origin: 'umbral', might: 1 } }, text: aura('Umbral', 1) },
  { id: 'nyx@2-2', why: 'weak', guard: 4 },
  { id: 'mirella@2-3', why: 'origin', statics: { originAura: { origin: 'elemental', guard: 1, might: 1 } }, text: aura('Elemental', 1, 1) },
  { id: 'ignara@2-3', why: 'origin', statics: { originAura: { origin: 'elemental', might: 2, guard: 1 } }, text: aura('Elemental', 2, 1) },
  { id: 'morrow@2-2', why: 'origin', statics: { originAura: { origin: 'hollow', might: 1, guard: 1 } }, text: aura('Hollow', 1, 1) },
  { id: 'dreadmouth@2-3', why: 'origin', statics: { originAura: { origin: 'hollow', might: 1 } }, text: aura('Hollow', 1) },
  { id: 'ladyvolt@2-3', why: 'origin', statics: { originAura: { origin: 'voltborn', might: 2, guard: 1 } }, text: aura('Voltborn', 2, 1) },
  { id: 'ronin@2-3', why: 'origin', might: 11, guard: 10, statics: { originAura: { origin: 'voltborn', might: 1 } }, text: aura('Voltborn', 1) },
  { id: 'solara@2-3', why: 'origin', statics: { originAura: { origin: 'dawnforged', might: 1, guard: 1 } }, text: aura('Dawnforged', 1, 1) },
  { id: 'sol@2-2', why: 'origin', might: 9, guard: 11, statics: { originAura: { origin: 'dawnforged', might: 1, guard: 1 } }, text: aura('Dawnforged', 1, 1) },
  { id: 'hexie@2-2', why: 'origin', statics: { originAura: { origin: 'hexbound', might: 1, guard: 1 } }, text: aura('Hexbound', 1, 1) },
  { id: 'vessimer@2-3', why: 'origin', statics: { originAura: { origin: 'hexbound', might: 2, guard: 1 } }, text: aura('Hexbound', 2, 1) },
  { id: 'knuckle@2-3', why: 'origin', statics: { originAura: { origin: 'titanborn', might: 1, guard: 2 } }, text: aura('Titanborn', 1, 2) },
  { id: 'aurex@2-2', why: 'origin', statics: { originAura: { origin: 'wyrmblood', also: 'elemental', might: 1, guard: 1 } }, text: aura('Wyrmblood and Elemental', 1, 1) },
  // 6. Unprinted Elite and Epic cards that lost to plain Commons.
  { id: 'relic-tear', why: 'weak', cost: 1 },
  { id: 'relic-wellspring', why: 'weak', cost: 3 },
  { id: 'relic-tidecaller', why: 'weak', cost: 2 },
  { id: 'relic-verdant_chalice', why: 'weak', cost: 2 },
  { id: 'relic-rally_standard', why: 'weak', cost: 2 },
  { id: 'relic-aegis_codex', why: 'weak', cost: 2 },
  { id: 'relic-reapers_lens', why: 'weak', cost: 2 },
  { id: 'relic-frenzy_fang', why: 'weak', cost: 2 },
  { id: 'relic-storm_engine', why: 'weak', cost: 2 },
  { id: 'relic-fallen_kings_blade', why: 'weak', cost: 3 },
  { id: 'relic-titans_last_heart', why: 'weak', cost: 3 },
  { id: 'relic-giant_heartstone', why: 'weak', cost: 2 },
  { id: 'valkara@2-3', why: 'weak', guard: 10, might: 11, cost: 1 },
  { id: 'titanrho@2-3', why: 'weak', guard: 14, might: 10, cost: 1 },
  { id: 'elysian@2-3', why: 'weak', guard: 13, might: 10, cost: 1 },
  { id: 'veilwalker@2-3', why: 'weak', guard: 9, might: 13, cost: 1 },
  { id: 'blacktide@2-3', why: 'weak', guard: 10, might: 11, cost: 1 },
  { id: 'hex3@2-3', why: 'weak', guard: 10, might: 9, cost: 1 },
  { id: 'gearwick@2-3', why: 'weak', guard: 9, might: 9, cost: 1 },
  { id: 'dax@2-3', why: 'weak', guard: 8, might: 10, cost: 1 },
  { id: 'orion@2-3', why: 'weak', cost: 1 },
  { id: 'astryon@2-3', why: 'weak', cost: 1 },
  { id: 'pyrax@2-3', why: 'weak', cost: 1 },
  { id: 'edict-relic_tide', why: 'weak', cost: 1 },
  { id: 'edict-monster_tithe', why: 'weak', cost: 1 },
  { id: 'edict-first_armoury', why: 'weak', cost: 1 },
  { id: 'zyrak@2', why: 'weak', cost: 3, might: 3, guard: 4 },
  { id: 'zyrak@2-2', why: 'weak', might: 6, guard: 7 },
  { id: 'blacktide@2', why: 'weak', cost: 3, guard: 4 },
  { id: 'aurex@2', why: 'weak', might: 8, guard: 8 },
  // 7. Riftborn, Astral and Elemental: the three weakest Origins.
  { id: 'zyrak', why: 'weak', might: 3, guard: 4 },
  { id: 'veilwalker', why: 'weak', guard: 4 },
  { id: 'veilwalker@2', why: 'weak', cost: 3, guard: 4 },
  { id: 'veyra', why: 'weak', guard: 7 },
  { id: 'veyra@2', why: 'weak', guard: 7 },
  { id: 'ignara@2', why: 'weak', guard: 5 },
  { id: 'pyrax@2', why: 'weak', might: 6, guard: 4 },
  { id: 'astryon', why: 'weak', guard: 6 },
  { id: 'orion', why: 'weak', guard: 3 },
  { id: 'elysian@2', why: 'weak', might: 4, guard: 7 },
  { id: 'bramble@2-3', why: 'mythic', might: 8, guard: 10 },
  { id: 'kira@2-3', why: 'mythic', might: 8, guard: 7 },
  { id: 'nyx@2-3', why: 'weak', might: 10, guard: 6 },
  { id: 'emberling@2-3', why: 'weak', might: 8, guard: 8 },
  { id: 'gaia@2-3', why: 'weak', might: 10, guard: 14 },
  { id: 'veyra@2-3', why: 'weak', might: 16, guard: 11 },
  { id: 'crownless@2-2', why: 'weak', might: 11, guard: 11 },
  { id: 'gaia-3', why: 'mythic', might: 11, guard: 14 },
  { id: 'blacktide', why: 'weak', guard: 4 },
  { id: 'valkara', why: 'weak', guard: 4 },
  { id: 'valkara@2', why: 'weak', guard: 4 },
  { id: 'orion@2', why: 'weak', guard: 3 },
  { id: 'astryon@2', why: 'weak', guard: 5 },
];

/** Sovereign card of each starter deck. */
export const STARTER_SOVEREIGNS: Record<string, string> = { banner: 'babygriffin', ember: 'minidragon', iron: 'crownslime', veil: 'shadowcat', vault: 'clockknight', brood: 'shadowcat' };

/** What a changed card says now, for the strip over a picture that still shows the old numbers: only the special versions
 *  do, so an ordinary picture (`ordinary`) gets none. */
export function changedNote(c: Card, ordinary: boolean): string | null {
  if (ordinary) return null;
  const ch = BALANCE_2027.find((x) => x.id === c.id);
  if (!ch) return null;
  const now = c as unknown as { cost: number; might?: number; guard?: number; text: string; keywords?: string[] };
  return [ch.cost !== undefined ? `Cost ${now.cost}` : '', ch.might !== undefined || ch.guard !== undefined ? `${now.might ?? 0}/${now.guard ?? 0}` : '',
    ch.swift ? 'Swift' : '', ch.keywords ? now.keywords!.join(', ') : '', ch.text ? now.text : ''].filter(Boolean).join(' · ');
}

/** Balance scripts set SH_BASELINE to compare with the cards as they were before these changes. */
const off = () => !!(globalThis as { SH_BASELINE?: boolean }).SH_BASELINE;
const BY_ID = new Map(BALANCE_2027.map((ch) => [ch.id, ch]));

/** Write the change for one card, if it has one, into its source definition. */
export function applyBalance(id: string, source: object) {
  const ch = BY_ID.get(id);
  if (!ch || off()) return;
  const c = source as Record<string, unknown> & { text: string; statics?: Statics };
  for (const k of ['cost', 'might', 'guard', 'rarity', 'swift', 'keywords', 'effects'] as const) if (ch[k] !== undefined) c[k] = ch[k];
  if (ch.statics) c.statics = { ...c.statics, ...ch.statics };
  if (ch.n) {
    const { list, op, n, field = 'n' } = ch.n;
    const effects = (c[list] as Effect[]).map((e) => ({ ...e }));
    const hit = effects.find((e) => e.op === op) as unknown as Record<string, number> | undefined;
    if (!hit || hit[field] === undefined) throw new Error(`Balance change for ${ch.id}: no ${op} in ${list}`);
    hit[field] = n;
    c[list] = effects;
  }
  if (ch.why === 'origin') c.text = `${ch.text} ${c.text}`;
  else if (Array.isArray(ch.text)) {
    if (!c.text.includes(ch.text[0])) throw new Error(`Balance text for ${ch.id} does not match`);
    c.text = c.text.replace(ch.text[0], ch.text[1]);
  } else if (ch.text) c.text = ch.text;
}

export function applyStarterSovereigns(decks: Record<string, DeckDef>) {
  if (!off()) for (const [deck, sovereign] of Object.entries(STARTER_SOVEREIGNS)) decks[deck].sovereign = sovereign;
}
