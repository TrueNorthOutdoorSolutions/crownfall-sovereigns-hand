import React, { useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { portraitImage } from './cardart';
import type { Decision } from './practice';
import './practice.css';

export function PracticePicker({ choices, choose, close }: {
  choices: Decision[]; choose: (choice: Decision) => void; close: () => void;
}) {
  const rounds = [...new Set(choices.map(c => c.round))].reverse();
  const [selected, select] = useState(rounds[0]);
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return createPortal(<dialog className="reader practice-picker" ref={ref} aria-label="Practice a decision"
    onCancel={e => { e.preventDefault(); close(); }}>
    <section className="reader-panel">
      <header>Practice a decision<button className="reader-dismiss" aria-label="Back to results" onClick={close}>×</button></header>
      <p>Pick a move to go back to the moment before it. Your original result stands. Practice is unsaved and awards no progress or Valor.</p>
      <nav aria-label="Rounds with choices">{rounds.map(n =>
        <button key={n} aria-pressed={selected===n} onClick={() => select(n)}>Round {n}</button>)}</nav>
      <div className="practice-list" key={selected}>
        {!choices.length && <p>No decisions available to retry.</p>}
        {choices.filter(c => c.round===selected).reverse().map(c =>
          <button key={c.index} onClick={() => choose(c)}>
            {c.card && portraitImage(c.card) ? <img src={portraitImage(c.card)} alt=""/> : <i aria-hidden="true">◆</i>}
            <span><b>{c.label}</b><small>{c.command} Command · Shards {c.shards[0]} vs {c.shards[1]}</small></span>
            <strong>Try ›</strong>
          </button>)}
      </div>
    </section>
  </dialog>, document.body);
}
