import React from 'react';
import type { ClashReport, GameState } from '../rules/types';
import { champName, top } from '../rules/engine';
import { portraitImage } from './cardart';
import { artUrl } from './cardview';
import { Sigil } from './Regalia';
import './impact.css';

// Capture the two faces before defeated champions leave the board.
export function clashView(report: ClashReport, before: GameState, mine: boolean) {
  const face = (label: string, owner: number) => {
    const unit = before.players[owner].field.find(c => champName(c) === label);
    if (!unit) return;
    const card = top(unit);
    return portraitImage(card.id) ?? artUrl(card.canonId, card.star);
  };
  return { ...report, mine, left: face(report.attacker, mine ? 0 : 1), right: face(report.defender, mine ? 1 : 0) };
}

export function Clash({ result: r, animate }: { result: ReturnType<typeof clashView>; animate: boolean }) {
  const through = r.defenderDefeated && !r.attackerDefeated;
  const fighter = (attacks: boolean) => {
    const mine = attacks === r.mine;
    const src = attacks ? r.left : r.right;
    const fallen = attacks ? r.attackerDefeated : r.defenderDefeated;
    return <div className={'fighter' + (fallen ? ' fallen' : '')}>
      <small>{mine ? 'You' : 'Rival'} · {attacks ? 'Attacker' : r.blocked ? 'Blocker' : 'Defender'}</small>
      {src && <img alt="" src={src}/>}
      <b>{attacks ? r.attacker : r.defender}</b>
      <span>{attacks ? r.attackerMight : r.defenderMight} Might · {attacks ? r.attackerGuard : r.defenderGuard} Guard</span>
      <em>{fallen ? 'Defeated' : 'Survives'}</em>
    </div>;
  };
  const notes = r.notes.filter(s => !s.startsWith('Breakthrough:'));
  return <div className="clash impact" role="status" data-motion={animate} data-guard={r.blocked ? through ? 'broken' : 'held' : undefined}>
    {r.blocked && <div className="block-outcome"><Sigil name="challenges"/> {through ? 'Breakthrough · 1 shard breaks' : 'Crown protected · 0 shards lost'}</div>}
    <div className="clash-row">{fighter(true)}<div className="vs"><Sigil name={r.blocked && !through ? 'challenges' : 'battle'}/></div>{fighter(false)}</div>
    {!!notes.length && <div className="clash-why">{notes.join(' ')}</div>}
  </div>;
}
