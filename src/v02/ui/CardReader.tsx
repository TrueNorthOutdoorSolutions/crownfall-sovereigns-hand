import { PrintedImage } from './PrintedImage';
import { createPortal } from 'react-dom';
import { VoicePreview } from './VoicePreview';
import React, { useLayoutEffect, useRef, useState } from 'react';
import { CARDS, isChampionCard, isSpellCard } from '../content/cards';
import { CardFace, GLOSSARY, RulesText } from './cardview';
import { cardImage } from './cardart';

export function KeywordHelp({ id }: { id: string }) {
  const c = CARDS[id];
  const words = new Set<string>();
  if (isChampionCard(c) || c.kind === 'relic') c.keywords?.forEach(k => words.add(k));
  for (const k of Object.keys(GLOSSARY)) if (c.text.includes(k)) words.add(k);
  if (isSpellCard(c) && c.shardfall) words.add('Shardfall');
  if (isSpellCard(c) && c.swift) words.add('Swift');
  if (c.kind === 'relic') words.add('Relic');
  if (c.kind === 'edict') words.add('Edict');
  if (!words.size) return null;
  return <dl className="kwhelp">{[...words].map(w => <React.Fragment key={w}><dt>{w}</dt><dd>{GLOSSARY[w]}</dd></React.Fragment>)}</dl>;
}

type ReaderProps = {
  id: string;
  artwork?: React.ReactNode;
  compare?: React.ReactNode;
  live?: { might: number; guard: number };
  browse?: { index: number; length: number; label: string; select: (i: number) => void };
  onClose: () => void;
  closeLabel?: string;
  children?: React.ReactNode;
};

/** Keep navigation outside the play controls. Browsing never executes a hand action. */
export function CardReader({ id, artwork, compare, live, browse, onClose, closeLabel, children }: ReaderProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const layout = useRef<HTMLDivElement>(null);
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const body = useRef<HTMLDivElement>(null);
  const c = CARDS[id];
  const unit = isChampionCard(c);
  const kind = unit ? c.family : c.kind;
  const printed = cardImage(id);
  useLayoutEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  useLayoutEffect(() => {
    // Portrait phones scroll the entire layout. Wider screens scroll only the text.
    if (layout.current) layout.current.scrollTop = 0;
    if (body.current) body.current.scrollTop = 0;
    swipe.current = null;
  }, [id, browse?.index]);

  const move = (step: number) => {
    if (browse && browse.length > 1) browse.select((browse.index + step + browse.length) % browse.length);
  };
  return createPortal(<dialog ref={dialog} className="reader" aria-label={c.name}
    onClick={e => { e.stopPropagation(); if (e.target === e.currentTarget) onClose(); }}
    onCancel={e => { e.preventDefault(); onClose(); }}
    onKeyDown={e => {
      if (!browse || e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        move(e.key === 'ArrowLeft' ? -1 : 1);
      }
    }}>
    <section className="reader-panel">
      <header>
        {browse && browse.length > 1 && <button aria-label="Previous card" onClick={() => move(-1)}>←</button>}
        <span>{browse ? `${browse.label} · ${browse.index + 1} / ${browse.length}` : 'Card details'}</span>
        {browse && browse.length > 1 && <button aria-label="Next card" onClick={() => move(1)}>→</button>}
        <button className="reader-dismiss" aria-label="Close card" onClick={onClose}>×</button>
      </header>
      <div ref={layout} className="reader-layout">
        <div className="reader-face" aria-hidden="true" data-browse={browse && browse.length > 1 || undefined}
          onTouchStart={e => {
            const touch = e.touches[0];
            swipe.current = browse && e.touches.length === 1 ? { x: touch.clientX, y: touch.clientY } : null;
          }}
          onTouchCancel={() => { swipe.current = null; }}
          onTouchEnd={e => {
            const start = swipe.current;
            swipe.current = null;
            if (!start || e.touches.length) return;
            const touch = e.changedTouches[0];
            const dx = touch.clientX - start.x;
            if (Math.abs(dx) >= 48 && Math.abs(dx) > 1.5 * Math.abs(touch.clientY - start.y)) {
              move(dx < 0 ? 1 : -1);
            }
          }}>
          {artwork ?? (printed && !live ? <PrintedImage id={id} src={printed}/> : <CardFace id={id} size="lg" live={live}/>)}
        </div>
        <div className="reader-copy">
          <div ref={body} tabIndex={0} className="reader-body" aria-live="polite">
            <small>Set {c.set ?? 1} · {kind} {unit && '★'.repeat(c.star)}</small>
            <h2>{c.name}</h2>
            {compare}
            <VoicePreview ids={[id]}/>
            {unit && c.family === 'champion' && <p className="reader-title">{c.title}</p>}
            <div className="reader-stats">
              {c.kind !== 'token' && <span>{c.kind === 'scheme' ? 'Spring' : c.kind === 'ascension' ? 'Ascend' : 'Cost'} <b>{c.cost}</b></span>}
              {unit && <><span>Might <b>{live?.might ?? c.might}</b></span><span>Guard <b>{live?.guard ?? c.guard}</b></span></>}
              {c.kind === 'relic' && <>{!!c.might && <span>Might <b>+{c.might}</b></span>}{!!c.guard && <span>Guard <b>+{c.guard}</b></span>}</>}
            </div>
            {unit && c.ability && <strong>{c.ability}</strong>}
            {c.text && <p><RulesText text={c.text}/></p>}
            <KeywordHelp id={id}/>
            {c.set === 2 && !printed && <p className="reader-note">Set 2 preview · Temporary artwork</p>}
          </div>
          {children}
          <button className="reader-return" onClick={onClose}>{closeLabel ?? 'Close'}</button>
        </div>
      </div>
    </section>
  </dialog>, document.body);
}

/** Read-only groups, including opening hands and public piles. */
export function CardShelf({ ids, label, size = 'sm' }: { ids: string[]; label: string; size?: 'sm' | 'md' }) {
  const [index, select] = useState<number | null>(null);
  return <>
    {ids.map((id, i) => <button key={i} type="button" className="shelf-card" aria-label={`Inspect ${CARDS[id].name}, card ${i+1}`} onClick={() => select(i)}>
      <CardFace id={id} size={size}/>
    </button>)}
    {index !== null && ids[index] && <CardReader id={ids[index]} browse={{ index, length: ids.length, label, select }} onClose={() => select(null)} closeLabel="Back"/>}
  </>;
}
