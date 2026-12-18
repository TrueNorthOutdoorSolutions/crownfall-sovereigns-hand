import { battleById } from './oath';
import { ACT_I, type Bout, type BoutSetup, type Chapter } from './act1';
import { CARDS, DECKS } from '../content/cards';

// PROPOSED optional encounters. Keep them outside the 128 Act I objectives,
// achievement totals and Crowning gates. No first-clear currency or cards.
function encounter(n: number, title: string, portrait: string, deck: string, text: string,
  setup: Required<Pick<BoutSetup, 'myCrown' | 'rivalCrown' | 'myField' | 'rivalField'>>, objective: Bout['objective']): Bout {
  return {
    id: 'watch-' + n, trial: 0, bout: n, title, portrait, deck, rival: DECKS[deck].name,
    story: [{ speaker: 'Narration', text }], setup, objective, reward: { valor: 0 },
    rules: [`You start with ${setup.myCrown} shards and ${CARDS[setup.myField[0]].name}.`,
      `Your rival starts with ${setup.rivalCrown} shards and ${CARDS[setup.rivalField[0]].name}.`].join(' '),
  };
}

export const watch = [
  encounter(1, 'The Last Lantern', 'rowan-3', 'c1-night',
    'A lantern swings above the gate. Each time the light sweeps the road, the shadows are a little closer. Hold until the watch returns.',
    { myCrown: 3, rivalCrown: 5, myField: ['rowan'], rivalField: ['fen'] }, { kind: 'survive', rounds: 5 }),
  encounter(2, 'Across the Roofs', 'seren-3', 'c1-flyers',
    'The road falls quiet. Then a shadow crosses the lantern from above. Take the fight to the rooftops and keep two shards safe.',
    { myCrown: 4, rivalCrown: 3, myField: ['kael'], rivalField: ['seren'] }, { kind: 'keepShards', n: 2 }),
  encounter(3, 'Before the Bell', 'solenne-3', 'c1-charge',
    'From the rooftops you see the last charge forming below. The bell rope hangs in two pieces. You will have to meet them at the gate.',
    { myCrown: 2, rivalCrown: 2, myField: ['aurelia'], rivalField: ['solenne'] }, { kind: 'win' }),
];

export const isWatch = (b: Bout) => watch.some(w => w.id === b.id);
export const chapterOf = (id: string) => battleById(id) || watch.some(b => b.id === id) ? 0 :
  ACT_I.chapters.findIndex(c => c.bouts.some(b => b.id === id));
export const findBout = (chapter: Chapter, id?: string) =>
  chapter.bouts.find(b => b.id === id) ?? (chapter === ACT_I.chapters[0] ? watch.find(b => b.id === id) ?? battleById(id) : undefined);
