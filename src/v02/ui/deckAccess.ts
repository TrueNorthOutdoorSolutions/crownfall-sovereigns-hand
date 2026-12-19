import { DECKS } from '../content/cards';
import { checkDeck } from '../economy/decks';
import { copiesOfCard, getProfile } from '../economy/profile';
import { deckLock } from '../economy/unlocks';
import { STUDIO } from '../studio';

// A saved match keeps its original cards. Recheck the player's side for every new duel.
export function canStartDuel(id: string) {
  const profile = getProfile();
  const deck = DECKS[id];
  if (!deck || deckLock(profile, id)) return false;
  return !id.startsWith('custom-') ||
    checkDeck(deck.main, deck.ascension, STUDIO ? undefined : card => copiesOfCard(profile, card)).ok;
}
