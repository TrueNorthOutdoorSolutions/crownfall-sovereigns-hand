import { saveKey } from '../studio';
import type { Bout } from './act1';
import { scenes } from './arenaStory.json';
import { CARDS } from '../content/cards';

export type Oath = 'aurelia' | 'varr';
export type Mark = { page: number; oath?: Oath };
type Battle = Bout & Mark & { victory?: string; defeat?: string };

export const playKey = saveKey('oath-path');
export function saveStory(mark: Mark) {
  try { localStorage.setItem(playKey, JSON.stringify(mark)); } catch { /* Session only. */ }
}

// PROPOSED card adaptations. Arena supplies the dialogue, not the objectives.
// Branch IDs keep saves and match history independent of later oath choices.
function fight(page: number, scene: string, allies: string[], enemies: string[], shards: number,
  victory?: string, defeat?: string, oath?: Oath): Battle {
  const names = (ids: string[]) => ids.map(id => CARDS[id].name).join(' · ');
  return {
    id: ['oath', page, oath].filter(Boolean).join('-'), page, oath, victory, defeat,
    trial: 0, bout: page, title: scenes.find(s => s.key === scene)!.title,
    rival: CARDS[enemies[0]].name, portrait: enemies[0], deck: 'brood',
    setup: { myCrown: page === 6 ? 3 : 5, rivalCrown: shards, myField: allies, rivalField: enemies },
    objective: { kind: 'win' }, story: [], reward: { valor: 0 },
    rules: [names(allies), names(enemies)].join(' vs '),
  };
}
const mite = 'monster-mite', shard = 'monster-shardling';
export const battles = [
  fight(1, '01.01', ['kael','rowan'], [mite], 2, '01.04', '01.05'),
  fight(2, '02.01', ['kael','rowan'], [shard,mite], 3, '02.05', '02.06'),
  ...(['aurelia','varr'] as const).flatMap(oath => [
    fight(4, oath === 'aurelia' ? '10.03' : '10.04', [oath,'kael'], [shard,shard,mite], 4, '10.07','10.08',oath),
    fight(5, '12.03', [oath,'elara'], [mite,mite,mite], 3, undefined, undefined, oath),
    fight(6, '12.04', [oath, oath === 'varr' ? 'aurelia' : 'varr'], ['guardian-golem',shard,mite], 5, '12.06','12.08',oath),
  ]),
];
export const battleById = (id?: string) => battles.find(b => b.id === id);
export const battleAt = (mark: Mark) => battles.find(b => b.page === mark.page && (!b.oath || b.oath === mark.oath));
export function reached(mark: Mark, cleared: (id: string) => boolean) {
  return battles.every(b => b.page >= mark.page || (b.oath && b.oath !== mark.oath) || cleared(b.id));
}
