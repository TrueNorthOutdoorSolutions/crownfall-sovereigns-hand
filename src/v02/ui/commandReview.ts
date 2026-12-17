import { edictRule } from '../rules/engine';
import type { GameState } from '../rules/types';

// Indices point into the public log. No deck order, hands or hidden Scheme IDs.
export interface CommandChange {
  start: number;
  end: number;
  player: number;
  before: number;
  after: number;
  refill: boolean;
  bonusEdict?: string;
}

export function commandChanges(before: GameState, after: GameState): CommandChange[] {
  const start = before.log.length, end = after.log.length;
  const events = after.log.slice(start);
  const changes: CommandChange[] = [];
  for (const player of [0, 1]) {
    const from = before.players[player], to = after.players[player];
    const refill = to.commandMax !== from.commandMax ||
      (after.active === player && events.some(e => e.kind === 'turn') && !after.queue.some(q => q.kind === 'refill'));
    // Keep plays that refund their own cost, even though the balance is unchanged.
    const gain = events.some(e => e.kind === 'effect' && e.text.includes('P' + (player + 1) + ' gains ') && e.text.includes('Command'));
    if (refill || gain || from.command !== to.command) {
      const bonusEdict = refill && edictRule(after).commandBonus ? after.edict?.card : undefined;
      changes.push({ start, end, player, before: from.command, after: to.command, refill, bonusEdict });
    }
  }
  return changes;
}
