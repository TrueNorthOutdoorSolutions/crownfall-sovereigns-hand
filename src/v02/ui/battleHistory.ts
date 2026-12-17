import { saveKey } from '../studio';
import type { CommandChange } from './commandReview';
import { DECKS } from '../content/cards';
import { round } from '../rules/engine';
import type { GameState, LogEntry } from '../rules/types';
import type { Ticket } from './session';

export interface Review {
  rounds: number;
  shards: number[];
  log: LogEntry[];
  commands?: CommandChange[];
}
export function reviewOf(game: GameState, commands?: CommandChange[]): Review {
  return { commands, rounds: round(game), shards: game.players.map(p => p.crown.length), log: game.log };
}

export interface Battle extends Review {
  id: string;
  finished: number;
  decks: Ticket['decks'];
  mine: string;
  rival: string;
  campaign: boolean;
  won: boolean;
  reason: string;
}

const key = saveKey('history');
export const limit = 10;

function valid(b: Battle) {
  return b && typeof b.id === 'string' && Number.isFinite(b.finished) &&
    Number.isInteger(b.rounds) && b.rounds > 0 && b.rounds <= 5000 &&
    [b.mine, b.rival, b.reason].every(v => typeof v === 'string') &&
    Array.isArray(b.decks) && b.decks.length === 2 && b.decks.every(d => typeof d === 'string') &&
    Array.isArray(b.shards) && b.shards.length === 2 && b.shards.every(Number.isInteger) &&
    Array.isArray(b.log) && (b.commands === undefined || (Array.isArray(b.commands) && b.commands.every(c =>
      c && [c.start, c.end, c.before, c.after].every(Number.isInteger) && c.start >= 0 && c.end >= c.start &&
      c.end <= b.log.length && (c.player === 0 || c.player === 1)))) && b.log.every(e => e && typeof e.text === 'string' && Number.isInteger(e.turn));
}

export function readBattles(): Battle[] {
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? '[]');
    return Array.isArray(saved) ? saved.slice(0, limit).filter(valid) : [];
  } catch { return []; }
}

// Only keep the public log and final scores. Review never runs the engine or awards Valor.
export function rememberBattle(game: GameState, ticket: Ticket, won: boolean, reason: string, commands: CommandChange[]) {
  const previous = readBattles();
  const { decks, bout } = ticket;
  const id = JSON.stringify([game.seed, decks, bout?.bout.id, bout?.difficulty]);
  if (previous.some(b => b.id === id)) return;
  const battle: Battle = {
    ...reviewOf(game, commands), id, finished: Date.now(), decks, won, reason,
    campaign: !!bout, mine: DECKS[decks[0]].name, rival: bout?.bout.rival ?? DECKS[decks[1]].name,
  };
  try { localStorage.setItem(key, JSON.stringify([battle, ...previous.slice(0, limit - 1)])); }
  catch { /* Match results are still available when browser storage is full. */ }
}
