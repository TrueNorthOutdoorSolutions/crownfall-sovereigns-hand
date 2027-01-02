import { watch } from '../../campaign/side';
import { ACT_I, ALL_BOUTS } from '../../campaign/act1';
import { DECKS } from '../../content/cards';
import { SET1_PRINTINGS } from '../../content/printings';

// Reserve each speaker's three forms before choosing supporting art from rival decks.
const printed = new Set(SET1_PRINTINGS.filter(p => p.kind === 'base').map(p => p.cardId));
const used = new Set<string>();
const speakers = new Set(ALL_BOUTS.map(b => b.portrait));
export const scene = new Map<string, string>(watch.map(b => [b.id, b.portrait]));
for (const chapter of ACT_I.chapters) {
  const boss = chapter.legend + '-3';
  for (const b of chapter.bouts) {
    const deck = DECKS[b.deck];
    const options = [b.portrait, b.portrait + '-2', b.portrait + '-3',
      ...deck.main.map(([id]) => id).filter(id => !speakers.has(id))];
    const id = b.crowning ? boss : options.find(id => id !== boss && !used.has(id) && printed.has(id));
    used.add(id ?? b.portrait);
    scene.set(b.id, id ?? b.portrait);
  }
}
