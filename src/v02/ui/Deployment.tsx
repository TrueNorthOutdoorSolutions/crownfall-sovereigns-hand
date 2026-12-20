import {hasEntrance} from './modelSource';
import {inCourt,hasSculpt} from './courtRoster';
import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { sound } from './effects';
import { champion } from '../content/cards';
import { CardFace } from './cardview';
import { signature } from './signatures';
import './deployment.css';
import { VarrPractice, VarrFigure, EntranceArt } from './VarrFigure';

// Match spotlight duration including the card reveal.
export const summonTime = 3400;

function SummonFigure({preview,id}:{preview:boolean; id:string}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [active, setActive] = useState(false);
  useEffect(() => {
    const cancel = new AbortController();
    let dispose: (() => void) | undefined;
    const el = canvas.current!;
    const still = document.documentElement.classList.contains('reduce-motion') || matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (still && !preview) return;
    const lost = () => { if (!cancel.signal.aborted) setActive(false); };
    el.addEventListener('webglcontextlost', lost);
    import('./varrScene').then(async ({summon}) => {
      if (cancel.signal.aborted) return;
      const release = await summon(el, preview, still, () => setActive(true), id, cancel.signal);
      if (cancel.signal.aborted) release?.();
      else dispose = release;
    }).catch(lost);
    return () => {
      cancel.abort();
      el.removeEventListener('webglcontextlost', lost);
      dispose?.();
    };
  }, [preview,id]);
  return <canvas className="varr-model" data-ready={active || undefined} ref={canvas} aria-hidden="true"/>;
}

export function Deployment({ id, ms, preview=false, models=false, close=false }: { close?: boolean; id: string; ms: number; preview?: boolean; models?: boolean }) {
  const c = champion(id);
  const sprite=hasEntrance(c.canonId);
  if (sprite || hasSculpt(c.canonId) || ((preview || models) && inCourt(c.canonId))) {
    return <div className="deployment varr-court" data-sprite={sprite || undefined}>
      <div className="varr-stage" data-close={close || undefined}>
        {preview && !sprite ? <EntranceArt id={c.canonId} star={c.star} close={close}/> :
          <VarrFigure id={c.canonId} star={c.star} action="Move" large close={close} facing={sprite ? -.22 : undefined}/>}
      </div>
      {!preview && <div className="varr-reveal"><CardFace id={id} size="lg"/></div>}
    </div>;
  }
  const crest = signature(c.canonId, c.set === 2);
  return <div className="deployment" style={{ '--light': crest.tint, '--span': ms + 'ms' } as React.CSSProperties}>
    {(preview || models) && c.family === 'champion' && <SummonFigure id={id} preview={preview}/>}
    <div className="deploy-field" aria-hidden="true">
      <svg viewBox="-300 -300 600 600" className="deploy-seal" fill="none" stroke="currentColor">
        <circle r="201" strokeWidth="5" strokeDasharray="1 6"/>
        <circle r="211"/><circle r="226" stroke="#ffe3a1" strokeDasharray="20 4 2 4"/>
        <g transform={`rotate(${crest.angle})`}>
          {Array.from({length:crest.rays}, (_,i) => <path key={i} d={crest.mark}
            transform={`rotate(${360*i/crest.rays}) translate(0 -158)`} strokeWidth="2" fill="currentColor" fillOpacity=".26"/>)}
        </g>
      </svg>
      {Array.from({length:24}, (_,i) => <i key={i} style={{ '--bearing': (i*137.5)+'deg', '--reach': (230+i%5*24)+'px' } as React.CSSProperties}/>)}
    </div>
    <div className="deploy-print"><CardFace id={id} size="lg"/></div>
  </div>;
}

export function EntrancePreview({ id }: { id: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [close, setClose] = useState(false);
  const [rotate, setRotate] = useState(false);
  const key=champion(id).canonId;
  const hasPractice = inCourt(key);
  const [take, setTake] = useState(0);
  useEffect(() => {
    if (!take) return;
    const el = dialog.current!;
    if (!el.open) el.showModal();
  }, [take]);
  function play() {
    sound(champion(id).canonId === 'varr' ? 'formation' : 'deploy');
    setClose(false);
    setTake(n => n + 1);
  }
  return <>
    <button type="button" className="aw-play" onClick={play}>Watch entrance</button>
    {take > 0 && createPortal(<dialog ref={dialog} className="deploy-preview" data-portrait={close || undefined} aria-label={champion(id).name + ' entrance'}
      data-varr={hasPractice || undefined} onClose={() => { setTake(0); setRotate(false); }}>
      {rotate && hasPractice ? <VarrPractice initial={key} initialStar={champion(id).star} onExit={()=>setRotate(false)}/> : <>
      <Deployment key={take} id={id} ms={1150} preview close={close}/>
      <div>

          {hasPractice && <button className="btn" onClick={() => {
            setClose(false);
            setRotate(!rotate);
          }}>3D model</button>}
          <small className="turn-varr">Drag to rotate</small>
          <button className="btn varr-focus" onClick={() => {
            dialog.current?.querySelector('canvas.varr-model')?.dispatchEvent(new Event('varr-focus'));
            setClose(!close);
          }}>{close ? 'Full view' : 'Close-up'}</button>
        <button className="btn gold" onClick={play}>Replay entrance</button>
        <button className="btn" onClick={() => dialog.current?.close()}>Back to Codex</button></div>
      </>}
    </dialog>, document.body)}
  </>;
}
