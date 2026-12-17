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

export function Recap({ review, close, backLabel = 'Back to results' }: {
  review: Review; close: () => void; backLabel?: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const list = useRef<HTMLOListElement>(null);
  const [selected, select] = useState(review.rounds);
  const [reading, read] = useState<string>();
  const [shards, filter] = useState(false);
  useLayoutEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  useLayoutEffect(() => {
    const el = list.current!;
    dialog.current?.querySelector('nav [aria-pressed=true]')?.scrollIntoView({ block:'nearest', inline:'nearest' });
    el.scrollTop = !shards && selected === review.rounds ? el.scrollHeight : 0;
  }, [selected, shards, review.rounds]);
  const entries = review.log.filter(e => shards ? e.kind === 'shard' : Math.floor(e.turn / 2) + 1 === selected);
  return createPortal(<dialog className="reader recap" ref={dialog} aria-label="Match review"
    onCancel={e => { if (e.target === e.currentTarget) { e.preventDefault(); close(); } }} onClick={e => { if (e.target === e.currentTarget) close(); }}>
    <section className="reader-panel">
      <header>Match review<button className="reader-dismiss" aria-label="Close review" onClick={close}>×</button></header>
      <nav aria-label="Review by round">
        <button aria-pressed={shards} onClick={() => filter(true)}>Shards lost</button>
        {Array.from({length:review.rounds}, (_, i) =>
          <button key={i} aria-pressed={!shards && selected === i + 1} onClick={() => { select(i + 1); filter(false); }}>Round {i+1}</button>)}
      </nav>
      <ol ref={list} tabIndex={0} aria-label={shards ? 'All broken shards' : 'Round ' + selected}>
        {!entries.length && <li>No shards broke during this match.</li>}
        {entries.map(e => <li key={e.n} className={'event-' + e.kind}>
          <small>{shards ? 'Round ' + (Math.floor(e.turn / 2) + 1) : labels[e.kind]}</small>
          <div>{eventText(e)}
            {e.card && Object.hasOwn(CARDS, e.card) && <button className="event-card" onClick={() => read(e.card)}
              aria-label={`Inspect ${CARDS[e.card].name}`}>View card ›</button>}
          </div>
        </li>)}
      </ol>
      <footer>
        <span>Final shards · You {review.shards[0]}</span>
        <span>Rival {review.shards[1]}</span>
        <button onClick={close}>{backLabel}</button>
      </footer>
    </section>
    {reading && <CardReader id={reading} onClose={() => read(undefined)} closeLabel="Back to review"/>}
  </dialog>, document.body);
}

export function ReviewButton({ game }: { game: GameState }) {
  const [open, setOpen] = useState(false);
  return <>
    <button className="review-launch" onClick={() => setOpen(true)}>Review match ›</button>
    {open && <Recap review={reviewOf(game)} close={() => setOpen(false)}/>}
  </>;
}
