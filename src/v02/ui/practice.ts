import { CARDS } from '../content/cards';
import { actor, apply, champName, findChampion, legalActions, round } from '../rules/engine';
import type { Action, GameState } from '../rules/types';
import { commandChanges } from './commandReview';
import type { Resume } from './session';

export type Decision = {
  index: number;
  round: number;
  label: string;
  card?: string;
  command: number;
  shards: number[];
};

function describe(game: GameState, move: Action) {
  const unit = (uid: number) => champName(findChampion(game,uid)!);
  const name = 'handIndex' in move ? CARDS[game.players[0].hand[move.handIndex]].name : '';
  switch (move.type) {
    case 'mulligan': return move.redraw ? 'Redrew the opening hand' : 'Kept the opening hand';
    case 'attack': return unit(move.uid)+' attacked '+(move.target === 'crown' ? 'the Crown' : unit(move.target));
    case 'block': return move.uid === null ? 'Let the attack through' : 'Blocked with '+unit(move.uid);
    case 'respond': return !move.key ? 'Passed on a response' : game.pending?.kind === 'respond'
      ? game.pending.options.find(o => o.key === move.key)?.label ?? 'Responded' : 'Responded';
    case 'ascend': return 'Ascended '+unit(move.uid);
    case 'deploy': return 'Deployed '+name;
    case 'cast': return 'Cast '+name;
    case 'setScheme': return 'Set '+name;
    case 'equip': return 'Equipped '+name+' on '+unit(move.uid);
    case 'playEdict': return 'Played '+name;
    case 'cycle': return 'Cycled '+name;
    case 'discard': return 'Discarded '+name;
    case 'choose': return move.key === null ? 'Skipped a choice' : game.pending?.kind === 'choose'
      ? 'Chose '+(game.pending.options.find(o => o.key === move.key)?.label ?? 'a target') : 'Chose a target';
    case 'shardfall': return move.use ? 'Used Shardfall' : 'Passed on Shardfall';
    case 'toBattle': return 'Entered battle';
    case 'endBattle': return 'Ended battle';
    case 'endTurn': return 'Ended the turn';
  }
}

// Reconstruct from the original deal and the actual moves, including AI decisions.
// Store only choice labels while browsing. No replay data goes to browser storage.
export function decisions(start: GameState, actions: Action[]): Decision[] {
  let game = start;
  const result: Decision[] = [];
  for (const [index, move] of actions.entries()) {
    const who = actor(game);
    if (who === null) return [];
    const next = apply(game,who,move);
    if (next.error) return [];
    if (who === 0 && legalActions(game).length > 1) {
      const card = 'handIndex' in move ? game.players[0].hand[move.handIndex] :
        'uid' in move && move.uid !== null ? findChampion(game, move.uid)?.stack.at(-1) : undefined;
      result.push({ index, round:round(game), label:describe(game,move), card, command:game.players[0].command,
        shards:game.players.map(p => p.crown.length) });
    }
    game = next.state;
  }
  return result;
}

export function practiceFrom(start: GameState, actions: Action[], index: number): Resume | undefined {
  let game = start;
  const commands: Resume['commands'] = [];
  const prefix = actions.slice(0,index);
  for (const move of prefix) {
    const who = actor(game);
    if (who === null) return;
    const next = apply(game,who,move);
    if (next.error) return;
    commands.push(...commandChanges(game,next.state));
    game = next.state;
  }
  if (actor(game) !== 0) return;
  return { game, actions:prefix, commands, assisted:true, guided:false, step:0, tracker:{} };
}
