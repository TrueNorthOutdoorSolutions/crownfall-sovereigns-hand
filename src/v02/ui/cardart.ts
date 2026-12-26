import { SET1_PRINTINGS } from '../content/printings';
import type { Printing } from '../content/printings';

/** Every printing of every card that has approved art (Set 1 today). */
export const PRINTINGS: Printing[] = [...SET1_PRINTINGS];
export const PRINTING_BY_ID: Record<string, Printing> = Object.fromEntries(PRINTINGS.map((p) => [p.id, p]));

/** The standard printing (base card or token) for each card id. */
const BASE_BY_CARD: Record<string, Printing> = Object.fromEntries(
  PRINTINGS.filter((p) => p.kind === 'base' || p.kind === 'token').map((p) => [p.cardId, p]),
);

// Public card faces keep their filenames. Bump this when approved prints change.
const PRINT_REVISION = 'a340c4d';
export const imgUrl = (p: Printing) => `${import.meta.env.BASE_URL}${p.img}?v=${PRINT_REVISION}`;
export const cardBackUrl = `${import.meta.env.BASE_URL}v02/cards/back.webp`;
export const basePrinting = (cardId: string): Printing | undefined => BASE_BY_CARD[cardId];
export const cardImage = (cardId: string): string | undefined => {
  const p = BASE_BY_CARD[cardId];
  return p ? imgUrl(p) : undefined;
};
/** Just the artwork of a numbered card (no frame or text), for portraits in menus and the campaign.
 *  Made by prototype-v0.2/tools/export-portraits.py; falls back to the whole card for tokens and specials. */
export const portraitImage = (cardId: string): string | undefined => {
  const p = BASE_BY_CARD[cardId];
  if (!p) return undefined;
  return /^\d{3}$/.test(p.no) ? `${import.meta.env.BASE_URL}v02/portraits/${p.no}.webp` : imgUrl(p);
};

/** Only request the trait images bundled with this build. */
export const TRAIT_ICONS = new Set(['arcanist', 'ascendant', 'bruiser', 'commander', 'dawnforged', 'duelist', 'elemental', 'kingdom', 'mystic', 'ranger', 'vanguard', 'wildkin', 'wyrmblood']);
