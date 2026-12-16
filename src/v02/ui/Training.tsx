import React from 'react';
import { CARDS } from '../content/cards';
import { cardImage } from './cardart';
import { lesson } from './trainingPlan';
import './training.css';

const seen = 'sovereigns-hand-training-v1';
export function offerTraining() {
  try { return !location.hash && !localStorage.getItem(seen) && !localStorage.getItem('sovereigns-hand-progress-v1'); }
  catch { return false; }
}
export function rememberTraining() {
  try { localStorage.setItem(seen, 'seen'); } catch { /* playable without storage */ }
}

export function Welcome({ start, skip }: { start: () => void; skip: () => void }) {
  return <main className="initiation">
    <div className="init-frame" />
    <div className="init-copy">
      <img className="init-logo" src={import.meta.env.BASE_URL + 'v02/home-title-v4.webp'} alt="Crownfall · Sovereign’s Hand" />
      <div className="init-kicker">The Arena Announcer</div>
      <h1>Welcome,<br/>Sovereign.</h1>
      <p>Five shards hold your Crown together. Break your rival’s five before they break yours.</p>
      <p>I’ll guide your first moves. How the battle ends is up to you.</p>
      <button className="init-start" autoFocus onClick={start}>Begin training <span aria-hidden="true">◆</span></button>
      <button className="init-skip" onClick={skip}>Explore on my own</button>
    </div>
    <div className="init-fan" aria-hidden="true">{['kael','kael-2','kael-3'].map(id=><img key={id} src={cardImage(id)} alt="" />)}</div>
    <div className="init-caption">One champion <span>◆</span> Three stars</div>
  </main>;
}

export function Guide({ step, selected, release }: { step: number; selected: boolean; release: () => void }) {
  const beat = lesson[step];
  const prompt = beat?.card && beat.side === 0 ? beat.cue + ' ' + CARDS[beat.card].name : beat?.cue;
  const cue = selected && beat?.move === 'attack' ? 'Attack the Crown' : selected && beat?.move === 'ascend' ? 'Choose Ascend' : prompt;
  return <section className="init-guide" aria-live="polite" aria-atomic="true">
    <small>Arena Announcer</small>
    <progress value={step} max={lesson.length} aria-label="Guided match progress" />
    <h2>{beat?.title ?? 'The field is yours'}</h2>
    <p>{beat?.line ?? 'Two rival shards remain. Attack again or keep a blocker ready. From here, you command.'}</p>
    {beat ? <strong>◆ {cue}</strong> : <button className="primary" onClick={release}>Take command</button>}
    {beat && <button className="init-release" onClick={release}>Continue without hints</button>}
  </section>;
}
