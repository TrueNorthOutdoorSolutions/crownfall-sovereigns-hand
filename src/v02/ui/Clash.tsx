import {inCourt} from './courtRoster';
import { signature } from './signatures';
import React from 'react';
import type { ClashReport, GameState } from '../rules/types';
import { champName, top } from '../rules/engine';
import { portraitImage } from './cardart';
import { artUrl } from './cardview';
import { Sigil } from './Regalia';
import './impact.css';
import { VarrFigure } from './VarrFigure';

// Capture the two faces before defeated champions leave the board.
export function clashView(report: ClashReport, before: GameState, mine: boolean) {
  const face = (label: string, owner: number) => {
    const unit = before.players[owner].field.find(c => champName(c) === label);
    if (!unit) return;
    const card = top(unit);
    return { uid:unit.uid, star:card.star, model:inCourt(card.canonId)?card.canonId:undefined, src: portraitImage(card.id) ?? artUrl(card.canonId, card.star), design: signature(card.canonId, card.set === 2) };
  };
  return { ...report, mine, left: face(report.attacker, mine ? 0 : 1), right: face(report.defender, mine ? 1 : 0) };
}

export function Clash({ result: r, animate }: { result: ReturnType<typeof clashView>; animate: boolean }) {
  const through = r.defenderDefeated && !r.attackerDefeated;
  const fighter = (attacks: boolean) => {
    const mine = attacks === r.mine;
    const face = attacks ? r.left : r.right;
    const fallen = attacks ? r.attackerDefeated : r.defenderDefeated;
    return <div className={'fighter' + (fallen ? ' fallen' : '')}>
      <small>{mine ? 'You' : 'Rival'} · {attacks ? 'Attacker' : r.blocked ? 'Blocker' : 'Defender'}</small>
      {animate && face?.model ? <div className="varr-stage">
        <VarrFigure id={face.model} star={face.star} action={attacks?'Attack':'Defend'} facing={attacks ? .72 : -.72}/>
      </div> : face?.src && <img alt="" src={face.src}/>}
      <b>{attacks ? r.attacker : r.defender}</b>
      <span>{attacks ? r.attackerMight : r.defenderMight} Might · {attacks ? r.attackerGuard : r.defenderGuard} Guard</span>
      <em>{fallen ? 'Defeated' : 'Survives'}</em>
    </div>;
  };
  const held = r.blocked && !through;
  const design = (held ? r.right : r.left)?.design;
  const notes = r.notes.filter(s => !s.startsWith('Breakthrough:'));
  return <div className="clash impact" role="status" data-motion={animate} data-guard={r.blocked ? through ? 'broken' : 'held' : undefined}>
    {r.blocked && <div className="block-outcome"><Sigil name="challenges"/> {through ? 'Breakthrough · 1 shard breaks' : 'Crown protected · 0 shards lost'}</div>}
    <div className="clash-row">{fighter(true)}<div className="vs">
      {animate && design && <svg aria-hidden="true" className="impact-marks" viewBox="-185 -185 370 370" style={{color:design.tint}}>
        {Array.from({length: Math.min(10,design.rays)},(_,i) =>
          <path key={i} d={design.mark} transform={`rotate(${i*360/Math.min(10,design.rays)}) translate(0 -40)`}/>)}
      </svg>}
      <Sigil name={r.blocked && !through ? 'challenges' : 'battle'}/></div>{fighter(false)}</div>
    {!!notes.length && <div className="clash-why">{notes.join(' ')}</div>}
  </div>;
}
