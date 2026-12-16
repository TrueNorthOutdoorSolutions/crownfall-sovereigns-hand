import React, { useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { GameState, LogEntry } from '../rules/types';
import { round } from '../rules/engine';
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

function Recap({ game, close }: { game: GameState; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const list = useRef<HTMLOListElement>(null);
  const [selected, select] = useState(round(game));
  const [shards, filter] = useState(false);
  useLayoutEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  useLayoutEffect(() => {
    const el = list.current!;
    dialog.current?.querySelector('nav [aria-pressed=true]')?.scrollIntoView({ block:'nearest', inline:'nearest' });
    el.scrollTop = !shards && selected === round(game) ? el.scrollHeight : 0;
  }, [selected, shards, game]);
  const entries = game.log.filter(e => shards ? e.kind === 'shard' : Math.floor(e.turn / 2) + 1 === selected);
  return createPortal(<dialog className="reader recap" ref={dialog} aria-label="Match review"
    onCancel={e => { e.preventDefault(); close(); }} onClick={e => { if (e.target === e.currentTarget) close(); }}>
    <section className="reader-panel">
      <header>Match review<button className="reader-dismiss" aria-label="Close review" onClick={close}>×</button></header>
      <nav aria-label="Review by round">
        <button aria-pressed={shards} onClick={() => filter(true)}>Shards lost</button>
        {Array.from({length:round(game)}, (_, i) =>
          <button key={i} aria-pressed={!shards && selected === i + 1} onClick={() => { select(i + 1); filter(false); }}>Round {i+1}</button>)}
      </nav>
      <ol ref={list} tabIndex={0} aria-label={shards ? 'All broken shards' : 'Round ' + selected}>
        {!entries.length && <li>No shards broke during this match.</li>}
        {entries.map(e => <li key={e.n} className={'event-' + e.kind}>
          <small>{shards ? 'Round ' + (Math.floor(e.turn / 2) + 1) : labels[e.kind]}</small>
          <span>{eventText(e)}</span>
        </li>)}
      </ol>
      <footer>
        <span>Final shards · You {game.players[0].crown.length}</span>
        <span>Rival {game.players[1].crown.length}</span>
        <button onClick={close}>Back to results</button>
      </footer>
    </section>
  </dialog>, document.body);
}

export function ReviewButton({ game }: { game: GameState }) {
  const [open, setOpen] = useState(false);
  return <>
    <button className="review-launch" onClick={() => setOpen(true)}>Review match ›</button>
    {open && <Recap game={game} close={() => setOpen(false)}/>}
  </>;
}
