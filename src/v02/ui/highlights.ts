import type { Review } from './battleHistory';
import type { LogEntry } from '../rules/types';
import { humanize } from './text';

export const roundOf = (event: LogEntry) => Math.floor(event.turn / 2) + 1;

const causes = new Map([
  ['Breakthrough', ['Breakthrough', 'The attacker defeated its blocker and survived. That breaks one shard.']],
  ['an unblocked attack', ['Unblocked strike', 'No blocker remained when the attack reached the Crown.']],
  ['the round-10 rule', ['Round 10 pressure', 'From round 10 onward, each player loses a shard at the start of their turn.']],
  ['an empty deck', ['Empty deck', 'Drawing from an empty deck costs one shard.']],
  ['a Void sacrifice', ['Void sacrifice', 'A sacrifice spent one shard from this Crown.']],
]);

function describe(log: LogEntry[], index: number) {
  const event = log[index];
  if (event.kind === 'shard') {
    const cause = event.text.match(/Shard breaks \(([^)]+)\)/)?.[1];
    const [title, note] = causes.get(cause ?? '') ?? ['Shard lost', humanize(event.text)];
    if (cause === 'Breakthrough' || cause === 'an unblocked attack') {
      // Several shards can come from one strike. Use the resolved clash, never
      // the attack declaration, which might have been blocked or redirected.
      for (let j=index-1; j>=0 && log[j].turn===event.turn; j--) {
        const e = log[j];
        if (e.kind === 'attack') break;
        if (e.kind !== 'clash') continue;
        const name = cause === 'Breakthrough'
          ? e.text.match(/^Breakthrough: (.+) beat its blocker and survived/)?.[1]
          : e.text.match(/^(.+) is unblocked and strikes /)?.[1];
        if (name && e.player !== event.player) return { title, delta:-1, note: cause === 'Breakthrough'
          ? name+' defeated its blocker and survived, breaking one shard.'
          : name+' reached the Crown without a blocker.' };
        break;
      }
    }
    return { title, note, delta:-1 };
  }
  if (event.kind === 'effect' && event.text.includes('adds a face-down Crown Shard'))
    return { title:'Mend', note:humanize(event.text), delta:1 };
  if (event.kind === 'clash' && event.text.endsWith('The Crown is safe.'))
    return { title:'Block held', note:humanize(event.text), delta:0 };
  if (event.kind === 'ascend')
    return { title:event.text.includes('★★★') ? 'Awakening' : 'Ascension', note:humanize(event.text), delta:0 };
  if (event.kind === 'scheme' && /^(P1|P2) springs /.test(event.text))
    return { title:'Scheme sprung', note:humanize(event.text), delta:0 };
}

// Rewind from the actual final Crowns. Campaign fights can start below five,
// and a Mend can restore a shard between attacks. Never infer damage from Might.
export function highlights(review: Review) {
  const score = [...review.shards];
  const moments = [];
  const rounds = [];
  let i = review.log.length-1;
  for (let round=review.rounds; round>=1; round--) {
    rounds.push({ round, shards:[...score] });
    for (; i>=0 && roundOf(review.log[i])===round; i--) {
      const event = review.log[i];
      const side = event.player;
      if (side !== 0 && side !== 1) continue;
      const info = describe(review.log,i);
      if (!info) continue;
      moments.push({ ...info, round, event, side, shards:[...score] });
      score[side] -= info.delta;
    }
  }
  return { start:score, rounds:rounds.reverse(), moments:moments.reverse() };
}
