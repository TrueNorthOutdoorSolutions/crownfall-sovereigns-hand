import { applySetup } from '../../campaign/setup';
import { actor, apply, canBlock, champName, findChampion, newGame } from '../../rules/engine';
import type { Action, GameState } from '../../rules/types';

// PROPOSED practice positions. Cards are already on the field. The engine
// handles attacks, blocking restrictions, triggered effects and shard losses.
type Goal = 'hold' | 'trade' | 'protect' | 'save' | 'limit';
export const goals: Record<Goal,string> = {
  hold: 'Keep both shards and lose no defender.',
  trade: 'Defeat the attacker and keep both shards.',
  protect: 'Keep both shards. Your blocker must survive.',
  save: 'Keep both defenders alive. Lose at most one shard.',
  limit: 'Keep at least one shard against a three-star attack.',
};
type Puzzle = { id:string; title:string; enemy:string; allies:string[]; goal:Goal; lesson:string };
export const puzzles: Puzzle[] = [
  { id:'guard', title:'Hold the line', enemy:'kael', allies:['rowan','aurelia'], goal:'hold',
    lesson:'Compare the attacker’s Might with your defender’s Guard. Equal Might is enough to defeat an unshielded champion.' },
  { id:'trade', title:'A fair trade', enemy:'solenne', allies:['kael','elara'], goal:'trade',
    lesson:'If both champions fall, the attacker cannot break a shard through Breakthrough.' },
  { id:'shield', title:'Behind the shield', enemy:'grizz', allies:['bramble','grimm'], goal:'protect',
    lesson:'A Shield can prevent a defeat even when the attacker has enough Might to beat the blocker’s Guard.' },
  { id:'flight', title:'Above the walls', enemy:'sol-3', allies:['varr','rowan'], goal:'limit',
    lesson:'Only Flight or Reach can block Flight. A successful Breakthrough breaks one shard, even against a three-star attacker.' },
  { id:'pass', title:'The price of a block', enemy:'pyrax', allies:['solenne','kael'], goal:'save',
    lesson:'If the attacker will defeat either blocker and survive, blocking can cost both a champion and a shard.' },
  { id:'might', title:'Strike back', enemy:'kael-2', allies:['grizz','solenne'], goal:'trade',
    lesson:'Check the blocker’s abilities. The Might shown before blocking can change during the clash.' },
  { id:'guardian', title:'The last wall', enemy:'unwritten-3', allies:['varr','guardian-golem'], goal:'protect',
    lesson:'Compare the live stats after a block. Effects on the field can change both Might and Guard.' },
];

export function play(game: GameState, action: Action) {
  const who = actor(game);
  if (who === null) throw new Error('No active player');
  const result = apply(game,who,action);
  if (result.error) throw new Error(result.error);
  return result.state;
}

export function position(puzzle: Puzzle) {
  let game = applySetup(newGame({first:1,seed:71,decks:['banner','ember']}),
    {myCrown:2, myField:puzzle.allies, rivalField:[puzzle.enemy]});
  for (let i=0;i<2;i++) game = play(game,{type:'mulligan',redraw:false});
  game = play(game,{type:'toBattle'});
  game = play(game,{type:'attack',uid:game.players[1].field[0].uid,target:'crown'});
  if (game.pending?.kind !== 'block') throw new Error('Missing block decision');
  return game;
}

export function resolve(puzzle: Puzzle, game:GameState, uid:number|null) {
  const attacker = game.players[1].field[0];
  if (uid !== null && !canBlock(findChampion(game,uid)!,attacker))
    return { solved:false, text:'This defender cannot block Flight. Choose a champion with Reach or Flight.' };
  let after = play(game,{type:'block',uid});
  while (after.pending?.kind === 'respond') after = play(after,{type:'respond',key:null});
  const lost = game.players[0].crown.length-after.players[0].crown.length;
  const fell = !findChampion(after,attacker.uid);
  const saved = game.players[0].field.every(c => findChampion(after,c.uid));
  const solved = puzzle.goal === 'save' ? saved && lost <= 1 :
    puzzle.goal === 'limit' ? lost < 2 : !lost && (puzzle.goal === 'trade' ? fell : saved);
  const clash = after.lastClash;
  const outcome = clash ? [
    clash.attacker+' '+(fell ? 'fell' : 'survived')+'.',
    clash.defender+' '+(saved ? 'survived' : 'fell')+'.',
    lost ? 'Breakthrough broke one shard.' : 'Both shards are safe.',
  ].join(' ') : champName(attacker)+' struck the Crown unblocked.';
  return {solved,text:outcome,clash,remaining:after.players[0].crown.length};
}
