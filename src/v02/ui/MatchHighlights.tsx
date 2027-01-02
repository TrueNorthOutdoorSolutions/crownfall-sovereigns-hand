import React, { useLayoutEffect, useRef } from 'react';
import type { Review } from './battleHistory';
import type { LogEntry } from '../rules/types';
import { highlights, roundOf } from './highlights';
import { humanize } from './text';
import './highlights.css';

type Outcome = { won: boolean; reason: string };
export function Highlights({ review, outcome, round, select, jump }: {
  review: Review; outcome: Outcome; round: number; select: (round: number) => void; jump: (entry: LogEntry) => void;
}) {
  const { rounds, moments, start } = highlights(review);
  const visible = moments.filter(m => m.round === round);
  const rail = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const last = moments.filter(m => m.delta === -1 && m.shards[m.side] === 0).at(-1);
  const first = review.log.find(e => roundOf(e) === round);
  const result = outcome.won ? 'Victory' : 'Defeat';
  const finish = last && (last.side === 1) === outcome.won ? last : undefined;
  useLayoutEffect(() => {
    // The parent opens the native dialog after its children mount.
    const strip = rail.current!;
    const observer = new ResizeObserver(() => {
      const button = strip.querySelector<HTMLElement>('[aria-pressed=true]');
      if (button) strip.scrollLeft = button.offsetLeft - (strip.clientWidth-button.offsetWidth)/2;
    });
    observer.observe(strip);
    if (panel.current) panel.current.scrollTop = 0;
    return () => observer.disconnect();
  }, [round]);
  return <div className="highlights">
    <div className="hl-ending">
      <div><strong>{result}{finish && ' · '+finish.title}</strong>
        <div>{finish ? (finish.side ? 'Your rival lost the last shard. ' : 'You lost your last shard. ') + finish.note :
          humanize(outcome.reason || 'See the final round for details.')}</div>
      </div>
      {finish && <button onClick={() => jump(finish.event)}>Final blow ›</button>}
    </div>
    <div className="hl-key">Shards after each round <span>You</span><span>Rival</span></div>
    <div className="hl-rail" ref={rail} role="group" aria-label="Crown totals by round">
      <div className="hl-start">Start<b>{start[0]} / {start[1]}</b></div>
      {rounds.map(r => <button key={r.round} aria-pressed={round === r.round}
        aria-label={'Round '+r.round+', you '+r.shards[0]+', rival '+r.shards[1]} onClick={() => select(r.round)}>
        <span>{r.shards.map((n,i) => <i key={i} style={{height:Math.max(2,Math.min(n,5)*7)}}>{n}</i>)}</span>
        R{r.round}
      </button>)}
    </div>
    <div className="hl-list" ref={panel} aria-live="polite">
      <div className="hl-title"><b>Round {round}</b>
        <button onClick={() => first && jump(first)}
          disabled={!first}>Full round ›</button>
      </div>
      {!visible.length && <p>No highlights this round. Open the full round to see every move.</p>}
      {visible.map(m => <button key={m.event.n} className="hl-event" onClick={() => jump(m.event)}>
        <span><small>{m.delta ? m.side ? 'Rival Crown' : 'Your Crown' : m.side ? 'Rival' : 'You'}</small>
          <b>{m.title}</b></span>
        <span>{m.note}</span>
        <strong>{!!m.delta && (m.shards[m.side]-m.delta)+' → '+m.shards[m.side]} ›</strong>
      </button>)}
    </div>
  </div>;
}
