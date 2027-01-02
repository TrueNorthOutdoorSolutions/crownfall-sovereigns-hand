import { actor, legalActions } from '../rules/engine';
import type { Action, GameState } from '../rules/types';

// A normal Banner vs Ember shuffle. The match always runs through apply.
// PROPOSED announcer copy. Card names and faces come from the catalogue.
export const TRAINING_SEED = 565;
type Beat = { side: 0 | 1; move: Action['type']; card?: string; title: string; line: string; cue: string };
const teach = (move: Beat['move'], title: string, line: string, cue: string, card?: string): Beat =>
  ({ side: 0, move, card, title, line, cue });
const rival = (move: Beat['move'], card?: string): Beat =>
  ({ side: 1, move, card, title: 'Watch your rival', line: 'The rival is making a move. Watch the field and your Crown.', cue: 'Rival deciding' });

export const lesson: Beat[] = [
  teach('mulligan', 'Five shards', 'Break all five rival shards to win.', 'Keep hand'),
  rival('mulligan'),
  teach('deploy', 'Your first order', 'Spend your one Command on a champion. You can also set the free Scheme first.', 'Deploy', 'rowan'),
  teach('setScheme', 'A hidden defence', 'Schemes cost nothing to set. Put this one face-down now so you can spring it on a later turn.', 'Set', 'hold-the-gate'),
  teach('endTurn', 'Stand guard', 'A new champion can block now, but usually has to wait a turn to attack.', 'End turn'),
  rival('deploy', 'fen'), rival('endTurn'),
  teach('deploy', 'Reinforcements', 'Your Command refills and grows each turn. This champion can Ascend later.', 'Deploy', 'kael'),
  teach('endTurn', 'Hold the line', 'Attacking turns a champion sideways. Keep both standing so you can choose a blocker.', 'End turn'),
  rival('deploy', 'mirella'), rival('toBattle'), rival('attack', 'fen'),
  teach('block', 'Breakthrough', 'Fen has a Shield. If Rowan blocks, Rowan falls, Fen survives and Breakthrough still breaks a shard. Don’t block: keep Rowan and lose just the one shard.', 'Don’t block'),
  teach('respond', 'Save the trap', 'Your Scheme could stop this attack, but it is only one shard. Pass and save Hold the Gate for a bigger moment.', 'Pass', 'pass'),
  teach('shardfall', 'Shardfall', 'A broken shard comes back to your hand. This one is another Hold the Gate with Shardfall, so you can set it right now for free.', 'Set it free'),
  rival('endTurn'),
  teach('toBattle', 'Strike back', 'You lost one shard but kept both champions. Now it’s your turn to attack.', 'To battle'),
  teach('attack', 'Choose a target', 'You can challenge a champion or go for shards. Select your champion, then attack the rival Crown.', 'Attack with', 'kael'),
  rival('block'),
  teach('endBattle', 'One shard down', 'Your champion has already attacked. End battle for a second chance to Ascend.', 'End battle'),
  teach('ascend', 'The second star', 'Select your champion and choose Ascend. It turns sideways, so attacking first made the most of this turn.', 'Ascend', 'kael'),
  teach('endTurn', 'Set the trap', 'Your champion is sideways. Let your rival attack and watch for the chance to spring your Scheme.', 'End turn'),
  rival('toBattle'), rival('attack', 'fen'),
  teach('block', 'Hold your blocker', 'Fen still has its Shield, so a block with Rowan would cost Rowan and a shard. Don’t block: your trap is ready.', 'Don’t block'),
  teach('respond', 'Spring the Scheme', 'The attack is unblocked. Tap the glowing Scheme on the board to bring your champion back into the fight.', 'Spring the Scheme'),
  teach('choose', 'Your best blocker', 'Hold the Gate readies a champion to block. Pick Kael: at two stars it can stop Fen without falling.', 'Choose', 'kael'),
  rival('attack', 'mirella'),
  teach('block', 'A safe block', 'Rowan’s Guard is too high for Mirella, and Mirella’s Guard is too high for Rowan. Block: nobody falls and your Crown is safe.', 'Block with', 'rowan'),
  rival('endTurn'),
  teach('ascend', 'The third star', 'Your champion survived. Ascend again now to threaten two shards on your next turn.', 'Ascend', 'kael'),
  teach('deploy', 'Protect the Crown', 'Your three-star champion can’t block this turn. Spend your remaining Command on a defender.', 'Deploy', 'solenne'),
  teach('endTurn', 'Ready for dawn', 'Your defender stands guard. At the start of your next turn all your champions will be ready.', 'End turn'),
  rival('deploy', 'grizz'), rival('endTurn'),
  teach('toBattle', 'Seize the moment', 'Your champions are ready. Move to battle for your final guided attack.', 'To battle'),
  teach('attack', 'Two shards at stake', 'Select your three-star champion, then target the Crown. An unblocked hit breaks two shards.', 'Attack with', 'kael'),
  rival('block'), rival('shardfall'),
];

export function guidedAction(game: GameState, beat?: Beat) {
  if (!beat || actor(game) !== beat.side) return;
  const player = game.players[beat.side];
  return legalActions(game).find(a => {
    if (a.type !== beat.move) return false;
    switch (a.type) {
      case 'deploy': case 'setScheme': return player.hand[a.handIndex] === beat.card;
      case 'attack': return a.target === 'crown' && player.field.find(c => c.uid === a.uid)?.stack[0] === beat.card;
      case 'ascend': return player.field.find(c => c.uid === a.uid)?.stack[0] === beat.card;
      case 'block': return beat.side === 1 ? a.uid === null : player.field.find(c => c.uid === a.uid)?.stack[0] === beat.card;
      case 'choose': return a.key === `u:${player.field.find(c => c.stack[0] === beat.card)?.uid}`;
      case 'respond': return beat.card === 'pass' ? a.key === null : a.key !== null;
      case 'shardfall': return a.use;
      case 'mulligan': return !a.redraw;
      default: return true;
    }
  });
}

export function matchesMove(expected: Action, actual: Action) {
  return Object.entries(expected).every(([key, value]) => Reflect.get(actual, key) === value);
}
