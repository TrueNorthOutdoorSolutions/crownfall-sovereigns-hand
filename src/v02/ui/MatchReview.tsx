import { Highlights } from './MatchHighlights';
import { roundOf } from './highlights';
import React, { useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { GameState, LogEntry } from '../rules/types';
import { reviewOf, type Review } from './battleHistory';
import { CARDS } from '../content/cards';
import { CardReader } from './CardReader';
import { humanize } from './text';

// Clash comparisons are logged before Shields and Ambush resolve. Keep the
// numbers here and let the subsequent effect entries report actual defeats.
export function eventText(e: LogEntry) {
  if (e.kind === 'clash' && e.text.startsWith('Clash: ')) {
    return humanize(e.text.replace(/ → [^;]+(?=;|$)/g, '').replace('; ', ' · '));
  }
  return humanize(e.text);
}

const labels: Record<LogEntry['kind'], string> = {
  turn:'Turn', play:'Play', ascend:'Ascension', attack:'Attack', clash:'Clash', shard:'Shard',
  scheme:'Response', effect:'Effect', info:'Match', win:'Result',
};

export function Recap({ review, outcome, live, close, backLabel = 'Back to results' }: {
  review: Review; outcome?: { won: boolean; reason: string }; live?: 'round' | 'command'; close: () => void; backLabel?: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const list = useRef<HTMLOListElement>(null);
  const [selected, select] = useState(review.rounds);
  const [reading, read] = useState<string>();
  const [mode, filter] = useState<'round' | 'command' | 'shards' | 'highlights'>(live ?? (outcome ? 'highlights' : 'round'));
  const [highlight, highlightShard] = useState<number>();
  const shards = mode === 'shards';
  useLayoutEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  useLayoutEffect(() => {
    const el = list.current;
    dialog.current?.querySelector('nav [aria-pressed=true]')?.scrollIntoView({ block:'nearest', inline:'nearest' });
    if (!el) return;
    const target = el.querySelector<HTMLElement>('.review-target');
    if (target) {
      target.focus({ preventScroll: true });
      target.scrollIntoView({ block: 'center' });
      return;
    }
    el.scrollTop = mode === 'command' || (!shards && selected === review.rounds) ? el.scrollHeight : 0;
  }, [selected, mode, review.rounds, highlight]);
  const entries = review.log.filter(e => shards ? e.kind === 'shard' : Math.floor(e.turn / 2) + 1 === selected);
  function detail(e: LogEntry) {
    return <div key={e.n}>{eventText(e)}
      {e.card && Object.hasOwn(CARDS, e.card) && <button className="event-card" onClick={() => read(e.card)}
        aria-label={`Inspect ${CARDS[e.card].name}`}>View card ›</button>}
    </div>;
  }
  return createPortal(<dialog className="reader recap" ref={dialog} aria-label="Match review"
    onCancel={e => { if (e.target === e.currentTarget) { e.preventDefault(); close(); } }} onClick={e => { if (e.target === e.currentTarget) close(); }}>
    <section className="reader-panel">
      <header>{live ? 'Match paused' : 'Match review'}<button className="reader-dismiss" aria-label="Close review" onClick={close}>×</button></header>
      <nav aria-label="Review by round" onClick={() => highlightShard(undefined)}>
        {outcome && <button className="hl-tab" aria-pressed={mode === 'highlights'} onClick={() => filter('highlights')}>Highlights</button>}
        <button aria-pressed={shards} onClick={() => filter('shards')}>Shards lost</button>
        <select className="review-picker" aria-label="Review a round" value={mode === 'round' ? selected : ''}
          onChange={e => { highlightShard(undefined); select(Number(e.target.value)); filter('round'); }}>
          <option disabled value="">Rounds</option>
          {Array.from({length:review.rounds}, (_, i) => <option key={i} value={i+1}>Round {i+1}</option>)}
        </select>
        {Array.from({length:review.rounds}, (_, i) =>
          <button key={i} className="review-round" aria-pressed={mode === 'round' && selected === i + 1} onClick={() => { select(i + 1); filter('round'); }}>Round {i+1}</button>)}
        {review.commands && <button aria-pressed={mode === 'command'} onClick={() => filter('command')}>Command</button>}
      </nav>
      {mode === 'highlights' && outcome ? <Highlights review={review} outcome={outcome} round={selected} select={select}
        jump={event => { select(roundOf(event)); highlightShard(event.n); filter('round'); }}/> :
      <ol ref={list} tabIndex={0} aria-label={mode === 'command' ? 'Command history' : shards ? 'All broken shards' : 'Round ' + selected}>
        {mode === 'command' ? <>
          {!review.commands?.length && <li>Command history begins on the first turn.</li>}
          {review.commands?.map(c => {
            const events = review.log.slice(c.start, c.end);
            const delta = c.after - c.before;
            return <li className="command-change" key={c.start + '-' + c.player}>
              <small>Round {Math.floor((events[0]?.turn ?? 0) / 2) + 1} · {c.player ? 'Rival' : 'You'}</small>
              <div>
                <b>{c.before} → {c.after} Command</b>
                <strong className={delta > 0 ? 'gain' : ''}>{c.refill ? 'Refill' : delta > 0 ? '+' + delta : delta}</strong>
                {c.refill && events.some(e => e.kind === 'turn' && e.turn === 1) &&
                  <div>Going second grants 1 extra Command on the first turn.</div>}
                {c.bonusEdict && Object.hasOwn(CARDS, c.bonusEdict) &&
                  <div>{CARDS[c.bonusEdict].name} · {CARDS[c.bonusEdict].text}</div>}
                {events.filter(e => ['play', 'scheme', 'ascend', 'turn'].includes(e.kind) ||
                  /command|draw|cycle/i.test(e.text)).map(detail)}
              </div>
            </li>;
          })}
        </> : <>
          {!entries.length && <li>No shards broke during this match.</li>}
          {entries.map(e => <li key={e.n} tabIndex={highlight === e.n ? -1 : undefined}
            className={'event-' + e.kind + (highlight === e.n ? ' review-target' : '')}>
            <small>{shards ? 'Round ' + (Math.floor(e.turn / 2) + 1) : labels[e.kind]}</small>
            <div>
              {detail(e)}
              {shards && <button className="shard-context" onClick={() => {
                select(Math.floor(e.turn / 2) + 1);
                highlightShard(e.n);
                filter('round');
              }}>Show in round ›</button>}
            </div>
          </li>)}
        </>}
      </ol>}
      <footer>
        <span>{live ? 'Shards' : 'Final shards'} · You {review.shards[0]}</span>
        <span>Rival {review.shards[1]}</span>
        <button onClick={close}>{backLabel}</button>
      </footer>
    </section>
    {reading && <CardReader id={reading} onClose={() => read(undefined)} closeLabel="Back to review"/>}
  </dialog>, document.body);
}

export function ReviewButton({ game, commands, outcome }: { outcome?: { won: boolean; reason: string }; game: GameState; commands: Review['commands'] }) {
  const [open, setOpen] = useState(false);
  return <>
    <button className="review-launch" onClick={() => setOpen(true)}>Review match ›</button>
    {open && <Recap outcome={outcome} review={reviewOf(game, commands)} close={() => setOpen(false)}/>}
  </>;
}
