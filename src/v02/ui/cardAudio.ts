import { CARDS, isChampionCard } from '../content/cards';
import type { GameState, LogEntry } from '../rules/types';
import { top } from '../rules/engine';

// Arena's existing campaign takes take precedence over temporary performances.
export const recorded: Record<string, string> = {
  'kael-1': 'ACT01_ENC01_SCENE03_KAEL_001',
  'kael-2': 'ACT01_ENC01_SCENE04_KAEL_001',
  'rowan-1': 'ACT01_ENC01_SCENE03_ROWAN_002',
  'rowan-2': 'ACT01_ENC01_SCENE04_ROWAN_002',
  'aurelia-1': 'ACT01_ENC10_SCENE06_AURELIA_001',
  'varr-1': 'ACT01_ENC10_SCENE06_VARR_002',
  'varr-2': 'ACT01_ENC12_SCENE08_VARR_003',
};

export function cardCue(id: string) {
  const card = CARDS[id];
  const champion = isChampionCard(card) && card.family === 'champion';
  const key = champion ? card.canonId + '-' + card.star : 'card-' + card.id;
  return { file: recorded[key] ?? 'cards/' + key, champion };
}

// Only public plays carry a card ID. Never infer a hidden Scheme from a hand,
// a prompt, a private zone or the text of a log entry.
export function publicCues(before: GameState, game: GameState, fresh: LogEntry[]) {
  const ids = new Set<string>();
  if (!fresh.length || game.phase === 'over') return ids;
  for (const event of fresh) {
    if ((event.kind === 'play' || event.kind === 'scheme') && event.card) ids.add(event.card);
  }
  // Ascensions, summoned tokens and free attachments don't always carry log IDs.
  for (const player of game.players) for (const unit of player.field) {
    const old = before.players[unit.owner].field.find(other => other.uid === unit.uid);
    if (!old || top(old).id !== top(unit).id) ids.add(top(unit).id);
    if (unit.relic && unit.relic !== old?.relic) ids.add(unit.relic);
  }
  return ids;
}
