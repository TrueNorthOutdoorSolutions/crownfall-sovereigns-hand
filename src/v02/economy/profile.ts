import { deckLock } from './unlocks';
import { saveKey } from '../studio';
// The player's profile: wallet (Valor / Starstones), card collection and saved decks.
// Stored in localStorage as a development stand-in for a server account (same approach as Crownfall's commerce).
import { useSyncExternalStore } from 'react';
import { DEV_TOOLS } from '../devtools';
import { DECKS, STARTER_DECK_IDS } from '../content/cards';
import { SET1_PRINTINGS } from '../content/printings';
import type { Printing, Rarity } from '../content/printings';
import { PACK_PRICE } from './odds';
import type { Finish } from './odds';
import { bundleFor, openBundle } from './packs';
import type { Pack } from './packs';
import { packDelta, record } from '../progress/stats';
import { ALL_BOUTS } from '../campaign/act1';

/** Valor rewards (PROPOSED). */
export const VALOR_EARN = { match: 30, win: 30, firstWinOfDay: 100 };
/** Forge: buy one standard copy of any base card directly, so nothing is ever only obtainable by chance. */
export const FORGE_PRICE: Record<Rarity, number> = { common: 40, uncommon: 100, elite: 250, epic: 600, mythic: 1500 };
/** Salvage: a copy turns back into Valor at about 1/25 of its forge price (approved by the owner 2026-12-16, replacing 1/4).
 *  At 1/4 every pack salvaged for 3-4 times its price, so packs paid for themselves forever. Now a pack salvages for
 *  about half its price on average (49% single packs, 66% in the 250-pack bundle). Check with scripts/v02-economy.ts. */
export const SALVAGE_VALUE: Record<Rarity, number> = { common: 2, uncommon: 4, elite: 10, epic: 25, mythic: 60 };
export const PLAYSET = 2;
/** Forge and salvage any finish (owner 2026-10-13, PROPOSED prices): each step up costs more, steeply, but every finish
 *  of every standard card can be bought directly. Salvage uses the same finish steps on top of SALVAGE_VALUE. */
export const FINISH_MULT: Record<Exclude<Finish, never>, number> = { normal: 1, holo: 3, gilded: 6, prismatic: 12, rainbow: 30 };
/** Valor per Starstone when paying with Starstones (a pack is 150 Valor or 15 Starstones). */
export const VALOR_PER_STONE = PACK_PRICE.valor / PACK_PRICE.starstones;
export const forgePrice = (rarity: Rarity, finish: Finish) => ({ valor: FORGE_PRICE[rarity] * FINISH_MULT[finish], starstones: Math.ceil((FORGE_PRICE[rarity] * FINISH_MULT[finish]) / VALOR_PER_STONE) });
export const salvageValue = (rarity: Rarity, finish: Finish) => SALVAGE_VALUE[rarity] * FINISH_MULT[finish];

/** Starstone bundles sold for real money (PROPOSED prices, CAD). Development builds simulate the purchase; no
 *  payment is taken until a payment provider is connected and the launch review is done. */
export const STARSTONE_OFFERS = [
  { id: 'ss-80', stones: 80, price: 4.99 },
  { id: 'ss-170', stones: 170, price: 9.99 },
  { id: 'ss-360', stones: 360, price: 19.99 },
  { id: 'ss-950', stones: 950, price: 49.99 },
  { id: 'ss-2000', stones: 2000, price: 99.99 },
];

export const ownKey = (printing: string, finish: Finish) => `${printing}|${finish}`;
const PRINT: Record<string, Printing> = Object.fromEntries(SET1_PRINTINGS.map((p) => [p.id, p]));

export interface SavedDeck { id: string; name: string; main: [string, number][]; ascension: string[]; updated: number }
interface RevealProgress {
  index: number;
  open: boolean;
  shown: boolean[];
  summary: boolean;
  paused?: boolean;
}

export interface Profile {
  v: 1;
  valor: number;
  starstones: number;
  owned: Record<string, number>;
  packsOpened: number;
  lastWinDay: string | null;
  decks: SavedDeck[];
  /** Most recent pack opening, so a refresh mid-reveal does not lose it. */
  lastOpening: Pack[] | null;
  /** One completed opening, grouped by printing. Paused openings stay private until finished. */
  recent?: Record<string, { count: number; first: boolean; finishes: Partial<Record<Finish, number>> }>;
  reveal?: RevealProgress;
  earlierOpenings?: { packs: Pack[]; progress: RevealProgress }[];
  /** Running record of real-money purchases (simulated in development). */
  purchases: { id: string; stones: number; price: number; at: number; simulated: boolean }[];
  /** Legacy starter grant. Old profiles only have this flag (Banner + Ember). */
  starterGranted?: boolean;
  /** Keep granted cards after campaign resets and upgrades. */
  startersGranted?: string[];
  /** Campaign: Bouts cleared (first clear gives the Bout's reward). */
  campaign?: Record<string, { cleared: true; at: number }>;
  /** Preserve first-clear history when the player restarts the story. */
  previousClears?: string[];
}

// Set 2 decks unlock for play only until their collection printings ship.
const STARTER_DECKS = STARTER_DECK_IDS.filter((d) => (DECKS[d].set ?? 1) === 1);
/** The starters granted before `startersGranted` existed (profiles that only carry `starterGranted: true`). */
const LEGACY_STARTERS = ['banner', 'ember'];
const BASE_PRINTING: Record<string, string> = Object.fromEntries(SET1_PRINTINGS.filter((p) => p.kind === 'base').map((p) => [p.cardId, p.id]));
// Full-set grant remains available for importing legacy collections.
export function grantStarters(p: Profile, eligible = STARTER_DECKS): Profile {
  const done = new Set(p.startersGranted ?? (p.starterGranted ? LEGACY_STARTERS : []));
  const todo = eligible.filter((d) => !done.has(d));
  if (!todo.length) return p;
  const owned = { ...p.owned };
  for (const d of todo) {
    const cards: [string, number][] = [...DECKS[d].main, ...DECKS[d].ascension.map((id) => [id, 1] as [string, number])];
    for (const [cardId, n] of cards) {
      const pr = BASE_PRINTING[cardId];
      if (pr) owned[ownKey(pr, 'normal')] = (owned[ownKey(pr, 'normal')] ?? 0) + n;
    }
  }
  return { ...p, owned, starterGranted: true, startersGranted: [...done, ...todo] };
}

const KEY = saveKey('profile');
/** New players start with enough Valor for a few packs. */
const fresh = (): Profile => ({ v: 1, valor: 1500, starstones: 0, owned: {}, packsOpened: 0, lastWinDay: null, decks: [], lastOpening: null, purchases: [] });

const grantEarned = (p: Profile) => grantStarters(p, STARTER_DECKS.filter(d => !deckLock(p, d)));
let stored: string | null = null;
let current: Profile = load();
const listeners = new Set<() => void>();
function load(): Profile {
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(KEY) : null;
    stored = raw;
    if (raw) return grantEarned({ ...fresh(), ...JSON.parse(raw) });
  } catch { /* private mode or blocked storage: play on with a fresh profile */ }
  return grantEarned(fresh());
}
// Share one browser lock with pack checkout, including older tabs.
export const COLLECTION_LOCK = 'sovereigns-hand-pack-checkout';

// Read the latest value, since queued storage events can describe older reveals.
// Keep object identity on unchanged reads so the active opening can still save.
export function syncProfile() {
  try {
    if (localStorage.getItem(KEY) === stored) return false;
  } catch { return false; }
  current = load();
  listeners.forEach(l => l());
  return true;
}
if (typeof window !== 'undefined') {
  window.addEventListener('storage', event => {
    if (event.key === KEY || event.key === null) syncProfile();
  });
  window.addEventListener('pageshow', syncProfile);
}

function save(next: Profile, requireStorage = false) {
  const updated = grantEarned(next);
  try {
    const raw = JSON.stringify(updated);
    localStorage.setItem(KEY, raw);
    stored = raw;
  } catch {
    if (requireStorage) return false;
    // Other features can still work in memory when storage is blocked.
  }
  current = updated;
  listeners.forEach((l) => l());
  return true;
}
export const getProfile = () => current;
export function useProfile(): Profile {
  return useSyncExternalStore((cb) => { listeners.add(cb); return () => listeners.delete(cb); }, () => current, () => current);
}

/** How many copies of a card the player owns, all printings and finishes together (what the deck builder uses). */
export function copiesOfCard(p: Profile, cardId: string): number {
  let n = 0;
  for (const [k, c] of Object.entries(p.owned)) if (PRINT[k.split('|')[0]]?.cardId === cardId) n += c;
  return n;
}

export type Currency = 'valor' | 'starstones';
export function buyPacks(count: number, currency: Currency, seed: number): { packs: Pack[] } | { error: string } {
  if (currency === 'starstones' && !DEV_TOOLS) return { error: 'Starstone packs are unavailable.' };
  if (syncProfile()) return { error: 'Your collection changed. Review the balance before buying again.' };
  if (current.lastOpening && !current.reveal?.paused) return { error: 'Finish opening your packs or pause them from Home first.' };
  const bundle = bundleFor(count);
  const cost = PACK_PRICE[currency] * bundle.packs;
  if (current[currency] < cost) return { error: `Not enough ${currency === 'valor' ? 'Valor' : 'Starstones'}.` };
  const packs = openBundle(seed, bundle);
  const owned = { ...current.owned };
  const seen = new Set(Object.keys(owned).filter(key => owned[key] > 0).map(key => key.split('|')[0]));
  for (const pk of packs) for (const c of pk) {
    const key = ownKey(c.printing, c.finish);
    if (!seen.has(c.printing)) c.newPrinting = true;
    seen.add(c.printing);
    owned[key] = (owned[key] ?? 0) + 1;
  }
  // A second purchase must not replace the reveal the player put aside.
  const earlierOpenings = [...(current.earlierOpenings ?? [])];
  if (current.lastOpening && current.reveal?.paused) {
    earlierOpenings.unshift({ packs: current.lastOpening, progress: current.reveal });
  }
  const saved = save({ ...current, earlierOpenings, [currency]: current[currency] - cost, owned, packsOpened: current.packsOpened + bundle.packs, lastOpening: packs, reveal: undefined }, true);
  if (!saved) return { error: 'Packs could not be saved. Check browser storage and try again. No Valor spent.' };
  record(packDelta(packs, currency, currency === 'valor' ? cost : 0));
  return { packs };
}

// Browser exchanges must be durable before we report success or record progress.
// Headless simulations have only an in-memory profile.
function saveExchange(next: Profile) {
  return save(next, typeof window !== 'undefined');
}
const exchangeError = 'Could not save. Check browser storage and retry. Cards and balance unchanged.';

export function forge(printing: string, finish: Finish = 'normal', currency: Currency = 'valor'): string | null {
  const p = PRINT[printing];
  if (!p || p.kind !== 'base') return 'Only standard numbered cards can be forged.';
  const price = forgePrice(p.rarity, finish);
  const cost = currency === 'valor' ? price.valor : price.starstones;
  if (current[currency] < cost) return currency === 'valor' ? 'Not enough Valor.' : 'Not enough Starstones.';
  const k = ownKey(printing, finish);
  if (!saveExchange({ ...current, [currency]: current[currency] - cost, owned: { ...current.owned, [k]: (current.owned[k] ?? 0) + 1 } })) return exchangeError;
  record({ sum: { forged: 1, ...(currency === 'valor' ? { valor_spent: cost } : {}) } });
  return null;
}

/** Salvage one copy of a standard card in any finish for Valor. Masterworks, Omegas and Alternate Art are never salvaged. */
export function salvageOne(printing: string, finish: Finish): number | string {
  const p = PRINT[printing];
  if (!p || p.kind !== 'base') return 'Only standard numbered cards can be salvaged.';
  const k = ownKey(printing, finish);
  if (!(current.owned[k] > 0)) return 'You do not own that copy.';
  const gained = salvageValue(p.rarity, finish);
  if (!saveExchange({ ...current, valor: current.valor + gained, owned: { ...current.owned, [k]: current.owned[k] - 1 } })) return exchangeError;
  record({ sum: { salvage_valor: gained, valor_earned: gained } });
  return gained;
}

/** Turn standard base copies beyond a playset into Valor. Foils and special printings are never salvaged. */
export function extraSalvagePlan() {
  let gained = 0, count = 0;
  const owned = { ...current.owned };
  for (const [k, n] of Object.entries(owned)) {
    const [id, finish] = k.split('|');
    const p = PRINT[id];
    if (!p || p.kind !== 'base' || finish !== 'normal' || n <= PLAYSET) continue;
    count += n - PLAYSET;
    gained += (n - PLAYSET) * SALVAGE_VALUE[p.rarity];
    owned[k] = PLAYSET;
  }
  return { gained, count, owned };
}
export function salvageExtras(): number | string {
  const { gained, owned } = extraSalvagePlan();
  if (gained) {
    if (!saveExchange({ ...current, valor: current.valor + gained, owned })) return exchangeError;
    record({ sum: { salvage_valor: gained, valor_earned: gained } });
  }
  return gained;
}

export const today = () => new Date().toISOString().slice(0, 10);
/** Valor for finishing a match. */
export function rewardMatch(won: boolean): { total: number; lines: [string, number][] } {
  const lines: [string, number][] = [['Match played', VALOR_EARN.match]];
  if (won) lines.push(['Victory', VALOR_EARN.win]);
  const firstWin = won && current.lastWinDay !== today();
  if (firstWin) lines.push(['First win of the day', VALOR_EARN.firstWinOfDay]);
  const total = lines.reduce((a, [, n]) => a + n, 0);
  save({ ...current, valor: current.valor + total, lastWinDay: firstWin ? today() : current.lastWinDay });
  record({ sum: { valor_earned: total, ...(firstWin ? { first_wins: 1 } : {}) } });
  return { total, lines };
}

export function buyStarstones(offerId: string): string | null {
  if (!DEV_TOOLS) return 'Starstone purchases are unavailable.';
  const o = STARSTONE_OFFERS.find((x) => x.id === offerId);
  if (!o) return 'Unknown offer.';
  save({ ...current, starstones: current.starstones + o.stones, purchases: [...current.purchases, { id: o.id, stones: o.stones, price: o.price, at: Date.now(), simulated: true }] });
  return null;
}

// Compare the reviewed deck, not the whole profile. Unrelated wallet updates
// should survive a save, while a newer edit in another tab must never be lost.
function writeDeck(id: string, expected: SavedDeck | undefined, next?: SavedDeck) {
  syncProfile();
  const latest = current.decks.find(deck => deck.id === id);
  if (JSON.stringify(latest) !== JSON.stringify(expected)) return 'changed';
  const decks = current.decks.filter(deck => deck.id !== id);
  if (next) decks.push({ ...next, updated: Date.now() });
  if (!save({ ...current, decks }, true)) return 'storage';
  if (next) record({ sum: { decks_saved: 1 } });
  return 'saved';
}

export const saveDeck = (deck: SavedDeck, expected: SavedDeck | undefined) => writeDeck(deck.id, expected, deck);
export const deleteDeck = (deck: SavedDeck) => writeDeck(deck.id, deck);
export function saveReveal(packs: Pack[], reveal: Profile['reveal']) {
  if (!syncProfile() && current.lastOpening === packs) save({ ...current, reveal });
}
export function clearLastOpening(packs: Pack[]) {
  if (syncProfile() || current.lastOpening !== packs) return;
  const [next, ...earlierOpenings] = current.earlierOpenings ?? [];

  const recent: NonNullable<Profile['recent']> = {};
  for (const pack of current.lastOpening) for (const pull of pack) {
    const entry = recent[pull.printing] ??= { count: 0, first: !!pull.newPrinting, finishes: {} };
    entry.count++;
    entry.finishes[pull.finish] = (entry.finishes[pull.finish] ?? 0) + 1;
  }
  save({ ...current, recent, lastOpening: next?.packs ?? null, reveal: next?.progress, earlierOpenings });
}
/** Achievement and challenge rewards (progress/claim.ts). Valor only: progression never grants Starstones. */
export function grantValor(n: number) {
  if (!(n > 0)) return;
  save({ ...current, valor: current.valor + Math.floor(n) });
}
/** Settings: start the campaign again. Earned rewards, cards and achievements are kept. */
export function resetCampaign() {
  const previousClears = [...new Set([...(current.previousClears ?? []), ...Object.keys(current.campaign ?? {})])];
  save({ ...current, previousClears, campaign: {} });
}
/** Development helper: a playset of every Set 1 card (standard finish). */
export function devGrantAllCards() {
  const owned = { ...current.owned };
  for (const pr of Object.values(BASE_PRINTING)) owned[ownKey(pr, 'normal')] = Math.max(owned[ownKey(pr, 'normal')] ?? 0, PLAYSET);
  save({ ...current, owned });
}
/** Development helper: mark every Act I Bout cleared (no rewards paid), unlocking every chapter. */
export function devClearAct1() {
  const at = Date.now();
  save({ ...current, campaign: { ...(current.campaign ?? {}), ...Object.fromEntries(ALL_BOUTS.map((b) => [b.id, { cleared: true as const, at }])) } });
}
/** Every localStorage key the game uses on this device. */
export const SAVE_KEYS = [KEY, saveKey('history'), saveKey('progress'), saveKey('settings')];
/** Development helper: erase this device's account (wallet, cards, decks, campaign, achievements, settings) and reload. */
export function devEraseAccount() {
  try { for (const k of SAVE_KEYS) localStorage.removeItem(k); } catch { /* ignore */ }
  location.reload();
}
/** Development helper: top up the wallet for testing. */
export function devGrant(valor: number, starstones: number) { save({ ...current, valor: current.valor + valor, starstones: current.starstones + starstones }); }

/** Campaign: record a cleared Bout. The first clear pays its Valor and grants its cards (standard finish). */
export function clearBout(boutId: string, reward: { valor: number; cards?: string[] }): { first: boolean } {
  const done = current.campaign?.[boutId] || current.previousClears?.includes(boutId);
  const crowning = !!ALL_BOUTS.find((b) => b.id === boutId)?.crowning;
  record({ sum: { bouts_won: 1, ...(crowning ? { crownings_won: 1 } : {}), ...(done ? {} : { bouts_first: 1, valor_earned: reward.valor }) } });
  if (done) {
    if (!current.campaign?.[boutId]) save({ ...current, campaign: { ...current.campaign, [boutId]: { cleared: true, at: Date.now() } } });
    return { first: false };
  }
  const owned = { ...current.owned };
  for (const cardId of reward.cards ?? []) {
    const pr = BASE_PRINTING[cardId];
    if (pr) owned[ownKey(pr, 'normal')] = (owned[ownKey(pr, 'normal')] ?? 0) + 1;
  }
  save({ ...current, valor: current.valor + reward.valor, owned, campaign: { ...(current.campaign ?? {}), [boutId]: { cleared: true, at: Date.now() } } });
  return { first: true };
}
