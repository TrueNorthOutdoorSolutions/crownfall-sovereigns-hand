import React, { useLayoutEffect, useRef, useState } from 'react';
import type { Combat } from '../rules/types';
import { Crest } from './Regalia';
import './living.css';

// Measure the actual pieces, including the scaled desktop board and both phone layouts.
export function AttackPath({ combat }: { combat: Combat }) {
  const svg = useRef<SVGSVGElement>(null);
  const [path, draw] = useState('');
  const defender = combat.defender ?? combat.target;
  const side = combat.attackerOwner === 0 ? 'rival' : 'mine';
  useLayoutEffect(() => {
    const el = svg.current!;
    const board = el.closest('.match')!;
    const unit = (id: number) => board.querySelector<HTMLElement>(`[data-unit="${id}"]`);
    const attacker = unit(combat.attacker);
    const fan = board.querySelector<HTMLElement>('.crownfan.' + side + ' .crest-orbit');
    const bar = board.querySelector<HTMLElement>('.pbar.' + side + ' .crown');
    const field = board.querySelector<HTMLElement>('.battlefield')!;
    let frame = 0;
    function measure() {
      const target = defender === 'crown' ? (fan?.offsetWidth ? fan : bar) : unit(defender);
      const bounds = el.getBoundingClientRect();
      if (!attacker || !target || !bounds.width || !bounds.height) return draw('');
      const a = attacker.getBoundingClientRect(), b = target.getBoundingClientRect();
      const dx = b.x + b.width/2 - a.x - a.width/2, dy = b.y + b.height/2 - a.y - a.height/2;
      const length = Math.hypot(dx,dy);
      if (length < 30) return draw('');
      const x = a.x + a.width/2 - bounds.left, y = a.y + a.height/2 - bounds.top;
      const inset = (r: DOMRect) => Math.min(.36, .45*r.width/Math.abs(dx), .45*r.height/Math.abs(dy));
      const start = inset(a), end = 1 - inset(b);
      el.setAttribute('viewBox', `0 0 ${bounds.width} ${bounds.height}`);
      draw(`M${x+dx*start} ${y+dy*start} Q${x+dx/2-dy*.12} ${y+dy/2+dx*.12} ${x+dx*end} ${y+dy*end}`);
    }
    const update = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(measure); };
    measure();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    observer.observe(field);
    board.addEventListener('scroll',update,true);
    window.addEventListener('resize',update);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      board.removeEventListener('scroll',update,true);
      window.removeEventListener('resize',update);
    };
  }, [combat.attacker, defender, side]);
  return <svg ref={svg} className="attack-path" aria-hidden="true" data-block={combat.target === 'crown' && defender !== 'crown'}>
    <defs><marker id="attack-tip" viewBox="0 0 14 12" refX="11" refY="6" markerWidth="6" markerHeight="5" orient="auto">
      <path d="M0 0 14 6 0 12 4 6Z" fill="currentColor"/>
    </marker></defs>
    {path && <g fill="none" strokeLinecap="round">
      <path d={path} stroke="#02111dcc" strokeWidth="6"/>
      <path d={path} stroke="currentColor" strokeWidth="2.6" markerEnd="url(#attack-tip)"/>
      <path className="strike-light" d={path} pathLength="100" stroke="#fff" strokeWidth="3"/>
    </g>}
  </svg>;
}

export function CrownSeal({ count }: { count: number }) {
  return <span className="crest-orbit" aria-hidden="true">
    <Crest/>
    <svg className="crown-glass" viewBox="0 0 100 100">
      {Array.from({length:5}, (_,i) => <circle key={i} cx="50" cy="50" r="46" pathLength="100"
        transform={`rotate(${i*72-88} 50 50)`} strokeDasharray="18.8 81.2" stroke={i<count?'currentColor':'#35404b'} />)}
      {count <= 3 && <path d="M16 19 32 42 29 48 45 56 39 69 43 75 29 92 M45 56 32 55 22 61"/>}
      {count <= 2 && <path d="M93 29 71 46 74 54 62 62 66 71 59 98 M74 54 87 57"/>}
      {count <= 1 && <path d="M55 2 48 27 54 40 45 56 62 62 51 77 56 96 M54 40 68 33"/>}
    </svg>
  </span>;
}

// Split the same crest along an irregular seam. The result remains immediately interactive.
export function FallenCrown({ mine }: { mine: boolean }) {
  return <div className="fallen-crown" data-owner={mine ? 'mine' : 'rival'} aria-hidden="true">
    <span><Crest/></span><span><Crest/></span>
    {Array.from({length:16},(_,i) => <i key={i} style={{'--ray': i*22.5+'deg','--reach': 56+(i%5)*15+'px'} as React.CSSProperties}/>)}
  </div>;
}
