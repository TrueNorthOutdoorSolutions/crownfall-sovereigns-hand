import { chapterOf, findBout } from '../campaign/side';
import { saveKey } from '../studio';
// Keep the moves, never a second editable copy of the board or campaign rewards.
import { commandChanges, type CommandChange } from './commandReview';
import { ACT_I } from '../campaign/act1';
import { applySetup, judge } from '../campaign/setup';
import { DECKS, RULES_VERSION, STARTER_DECK_IDS } from '../content/cards';
import type { SavedDeck } from '../economy/profile';
import { checkDeck, registerDeck } from '../economy/decks';
import { trackField } from '../progress/stats';
import type { FieldTracker } from '../progress/stats';
import { actor, apply, newGame } from '../rules/engine';
import type { Action, GameState } from '../rules/types';
import type { StartBout } from './campaign/Campaign';
import { lesson, TRAINING_SEED } from './trainingPlan';

const KEY = saveKey('match');
export interface Ticket {
  decks: [string, string];
  seed: number;
  expectedSave?: string | null;
  training?: boolean;
  bout?: StartBout;
}
interface Moves { actions: Action[]; step: number; guided: boolean; assisted?: boolean }
export interface Resume extends Moves { commands: CommandChange[]; game: GameState; tracker: FieldTracker }
interface Journal extends Moves {
  rules: string;
  decks: Ticket['decks'];
  seed: number;
  training?: boolean;
  campaign?: { id: string; difficulty: StartBout['difficulty'] };
  lists: Pick<SavedDeck, 'main' | 'ascension' | 'name'>[];
}
const lists = (ids: string[]) => ids.map(id => {
  const { name, main, ascension } = DECKS[id];
  return { name, main, ascension };
});
export const setupFor = (b?: StartBout) => b?.bout.crowning ? b.bout.crowning[b.difficulty].setup : b?.bout.setup;

export function readCheckpoint() {
  try { return localStorage.getItem(KEY); } catch { return undefined; }
}

export function watchCheckpoint(refresh: () => void) {
  const changed = (e: StorageEvent) => {
    if (e.key === KEY || e.key === null) refresh();
  };
  window.addEventListener('storage', changed);
  window.addEventListener('pageshow', refresh);
  return () => {
    window.removeEventListener('storage', changed);
    window.removeEventListener('pageshow', refresh);
  };
}

export type SaveStatus = 'saved' | 'changed' | 'unavailable';

// A seed alone cannot distinguish two copies of the same guided match.
// Only update the exact journal we last saved, resumed or agreed to replace.
export function checkpoint(ticket: Ticket, moves: Moves, finished: boolean,
  expected: { current: string | null | undefined }): SaveStatus {
  try {
    const { decks, seed, training, bout } = ticket;
    const current = localStorage.getItem(KEY);
    if (current !== (expected.current ?? null)) return 'changed';
    if (finished) {
      if (current !== null) localStorage.removeItem(KEY);
      expected.current = null;
    } else {
      const data: Journal = { rules: RULES_VERSION, decks, seed, training, lists: lists(decks),
        campaign: bout && { id: bout.bout.id, difficulty: bout.difficulty }, ...moves };
      const next = JSON.stringify(data);
      if (next !== current) localStorage.setItem(KEY, next);
      expected.current = next;
    }
    return 'saved';
  } catch { return 'unavailable'; }
}

export function loadMatch(): (Ticket & { resume: Resume }) | null {
  try {
    const expectedSave = readCheckpoint();
    const data: Journal | null = JSON.parse(expectedSave || 'null');
    if (!data || data.rules !== RULES_VERSION) return null;
    const { decks, seed, training, campaign, actions, step, guided } = data;
    if (!Array.isArray(decks) || decks.length !== 2 || !Number.isInteger(seed) ||
        !Array.isArray(actions) || actions.length > 5000 || !Number.isInteger(step) ||
        step < 0 || step > lesson.length || typeof guided !== 'boolean') return null;
    if (training && (campaign || seed !== TRAINING_SEED || decks.join() !== 'banner,ember')) return null;
    for (const [i, id] of decks.entries()) {
      if (campaign || STARTER_DECK_IDS.includes(id)) continue;
      // A later edit to a custom deck must not change an ongoing match.
      const { main, ascension, name } = data.lists[i];
      if (!id.startsWith('custom-') || typeof name !== 'string' || !checkDeck(main, ascension).ok) return null;
      registerDeck({ id: id.slice(7), name, main, ascension, updated: 0 });
    }
    let bout: StartBout | undefined;
    if (campaign) {
      const { id, difficulty } = campaign;
      const chapter = ACT_I.chapters[chapterOf(id)];
      if (!chapter || chapter.playerDeck !== decks[0] || !['contender','masterwork','omega'].includes(difficulty)) return null;
      const original = findBout(chapter, id);
      if (!original || (!original.crowning && difficulty !== 'contender')) return null;
      if (decks[1] !== (original.crowning ? original.crowning[difficulty].deck : original.deck)) return null;
      bout = { bout: original, difficulty, playerDeck: decks[0] };
    }
    if (JSON.stringify(data.lists) !== JSON.stringify(lists(decks))) return null;
    let game = applySetup(newGame({ seed, decks, first: training ? 0 : undefined }), setupFor(bout));
    const commands: CommandChange[] = [];
    let tracker = trackField({}, game);
    for (const action of actions) {
      const who = actor(game);
      if (who === null) return null;
      const result = apply(game, who, action);
      if (result.error) return null;
      commands.push(...commandChanges(game, result.state));
      game = result.state;
      tracker = trackField(tracker, game);
    }
    if (game.phase === 'over' || (bout && judge(game, bout.bout.objective).done)) return null;
    return { decks, seed, training, bout, expectedSave, resume: { game, tracker, commands, actions, step, guided, assisted: data.assisted === true } };
  } catch { return null; }
}

export function clearCheckpoint(campaignOnly = false) {
  try {
    if (!campaignOnly || JSON.parse(localStorage.getItem(KEY) || 'null')?.campaign) localStorage.removeItem(KEY);
  } catch { /* Storage can be unavailable in private browsing. */ }
}
