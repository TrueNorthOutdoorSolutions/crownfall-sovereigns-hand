import { applySetup } from '../../campaign/setup';
import { CARDS } from '../../content/cards';
import { champName, findChampion, legalActions, newGame, top } from '../../rules/engine';
import type { Action, GameState } from '../../rules/types';
import { play } from './puzzles';

// PROPOSED training positions. The rival has no responses. Players make every
// block, response and target choice themselves, using the normal action list.
interface Trial {
  id:string; title:string; attacker:string; field:string[]; sideways?:string;
  schemes:string[]; swift?:string; command:number; objective:string; hint:string; lesson:string;
  goal:'win'|'survive'|'trade'|'ready'|'construct';
}
export const trials: Trial[] = [
  { id:'gate', title:'The late blocker', attacker:'kael', field:['elara','aurelia'], sideways:'aurelia',
    schemes:['hold-the-gate','arrow-volley'], command:1, goal:'win',
    objective:'Defeat the attacker without losing a champion.',
    lesson:'Passing the first block kept the attack unblocked. That opened a second chance for Aurelia to defend.',
    hint:'An exhausted champion cannot block normally. Check which Scheme needs an unblocked attack.' },
  { id:'free', title:'Out of Command', attacker:'pyrax', field:['elara','emberling'],
    schemes:['bloodscent','arrow-volley'], command:0, goal:'survive',
    objective:'Keep both champions alive without spending Command.',
    lesson:'Elara reached 6 Guard against 5 Might with no Command left. The cost to spring a Scheme matters even after you set it.',
    hint:'Start with the higher Guard. Your blocker needs more Guard than the attacker has Might.' },
  { id:'swift', title:'One last strike', attacker:'grizz', field:['rowan','emberling'],
    schemes:['arrow-volley'], swift:'flare-up', command:1, goal:'trade',
    objective:'Defeat the attacker. Your blocker may fall.',
    lesson:'Rowan reached 4 Might against 4 Guard. Both champions fell, so there was no Breakthrough.',
    hint:'Swift Tactics can be cast from hand during a clash. Check which champion can reach four Might.' },
  { id:'veil', title:'A shadow overhead', attacker:'sol-3', field:['rowan','kael'],
    schemes:['cinder-veil','dawnward-oath'], command:1, goal:'ready',
    objective:'Keep both champions alive and ready.',
    lesson:'Rowan would have turned sideways to block. Passing kept both defenders ready until the attack ended.',
    hint:'A normal block turns Rowan sideways. Look for a way to end the attack before impact.' },
  { id:'stand', title:'A narrow margin', attacker:'grizz', field:['solenne','kael'],
    schemes:['one_still_stands','last_stand'], command:1, goal:'win',
    objective:'Defeat the attacker without losing a champion.',
    lesson:'Solenne Ash reached 5 Might and 5 Guard. Kael would have reached only 4 Guard and fallen.',
    hint:'Your blocker needs at least four Might and five Guard when the clash resolves.' },
  { id:'construct', title:'Call for aid', attacker:'kael', field:['rowan','elara'],
    schemes:['guardian_approaches','not_yet'], command:2, goal:'construct',
    objective:'Defeat the attacker and keep both original champions ready.',
    lesson:'The Guardian Construct took the clash. Its 3 Might defeated Kael while both original defenders stayed ready.',
    hint:'Both Schemes need an unblocked attack. Ending an attack alone will leave the attacker alive.' },
];

export function startTrial(t:Trial) {
  let g = applySetup(newGame({first:1,seed:81,decks:['banner','ember']}),
    {myCrown:2,myField:t.field,rivalField:[t.attacker]});
  for(let i=0;i<2;i++) g=play(g,{type:'mulligan',redraw:false});
  g=play(g,{type:'toBattle'});
  const [you,rival] = g.players;
  you.command=you.commandMax=t.command;
  // Move any dealt cards back before setting the exercise's hand.
  for(const pl of [you,rival]) { pl.deck.unshift(...pl.hand); pl.hand=[]; }
  if(t.swift) you.hand=[t.swift];
  you.schemes=t.schemes.map(card=>({card,setTurn:g.turn-1,sid:g.nextUid++}));
  for(const unit of you.field) unit.exhausted=top(unit).id===t.sideways;
  return play(g,{type:'attack',uid:rival.field[0].uid,target:'crown'});
}

export function options(g:GameState) {
  const pending=g.pending;
  if (!pending || pending.player!==0) return [];
  return legalActions(g).flatMap<{action:Action;label:string}>(action => {
    if(action.type==='block') return [{ action, label:action.uid===null ? 'Don’t block' :
      'Block with '+champName(findChampion(g,action.uid)!) }];
    if((action.type==='respond'||action.type==='choose') && (pending.kind==='respond'||pending.kind==='choose')){
      const label=pending.options.find(o=>o.key===action.key)?.label ?? 'Pass';
      return [{action,label}];
    }
    return [];
  });
}

export function verdict(t:Trial, initial:GameState, g:GameState) {
  const defeated=!findChampion(g,initial.players[1].field[0].uid);
  const allies=initial.players[0].field.map(c=>findChampion(g,c.uid));
  const safe=allies.every(Boolean);
  const ready=allies.every(c=>c && !c.exhausted);
  const shards=g.players[0].crown.length;
  const solved=shards===2 && (t.goal==='win' ? defeated && safe :
    t.goal==='survive' ? safe : t.goal==='ready' ? ready : t.goal==='construct' ? defeated && ready : defeated);
  const attacker=CARDS[t.attacker].name;
  const notes=[attacker+(defeated?' fell.':' survived.')];
  allies.forEach((c,i)=>{
    if(!c) notes.push(CARDS[t.field[i]].name+' fell.');
    else if(c.exhausted && (t.goal==='ready'||t.goal==='construct')) notes.push(top(c).name+' is sideways.');
  });
  if(!solved && !defeated && (t.goal==='trade'||t.goal==='win'||t.goal==='construct')) notes.push('You need to defeat the attacker.');
  if(g.lastClash?.notes.some(note=>note.startsWith('Breakthrough'))) notes.push('Breakthrough cost one shard.');
  else if(shards<2) notes.push('The unblocked attack hit your Crown.');
  return {solved,shards,notes:notes.join(' ')};
}
