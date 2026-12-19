import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { sound } from './effects';
import { champion } from '../content/cards';
import { CardFace } from './cardview';
import { signature } from './signatures';
import './deployment.css';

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

export function Deployment({ id, ms, preview=false, models=false, rotate=false, close=false }: { rotate?: boolean; close?: boolean; id: string; ms: number; preview?: boolean; models?: boolean }) {
  const c = champion(id);
  if (c.canonId === 'varr' && !rotate) {
    return <div className="deployment varr-court">
      <div className="varr-stage" data-close={close || undefined}>
        <img src={import.meta.env.BASE_URL + 'v02/summons/varr/varr.webp'} alt={c.name}/>
      </div>
      {!preview && <div className="varr-reveal"><CardFace id={id} size="lg"/></div>}
    </div>;
  }
  const crest = signature(c.canonId, c.set === 2);
  return <div className="deployment" style={{ '--light': crest.tint, '--span': ms + 'ms' } as React.CSSProperties}>
    {(preview || models || c.canonId === 'varr') && c.family === 'champion' && <SummonFigure id={id} preview={preview}/>}
    <div className="deploy-field" aria-hidden="true">
      <svg viewBox="-300 -300 600 600" className="deploy-seal" fill="none" stroke="currentColor">
        <circle r="201" strokeWidth="5" strokeDasharray="1 6"/>
        <circle r="211"/><circle r="226" stroke="#ffe3a1" strokeDasharray="20 4 2 4"/>
        <g transform={`rotate(${crest.angle})`}>
          {Array.from({length:crest.rays}, (_,i) => <path key={i} d={crest.mark}
            transform={`rotate(${360*i/crest.rays}) translate(0 -158)`} strokeWidth="2" fill="currentColor" fillOpacity=".26"/>)}
        </g>
      </svg>
      {c.canonId === 'varr' && [-2,-1,1,2].map(i =>
        <div className="deploy-shield" key={i} style={{ '--rank':Math.abs(i), '--side':Math.sign(i) } as React.CSSProperties}>
          <div><svg viewBox="-37 -106 74 110">
            <path d="M0 -103L34 -87 29 -41 0 -5 -29 -41 -34 -87Z" fill="none" stroke="#ffedbf"/>
            <path d={crest.mark} fill="none" stroke="#ffdc91" strokeWidth="2"/></svg></div>
        </div>)}
      {Array.from({length:24}, (_,i) => <i key={i} style={{ '--bearing': (i*137.5)+'deg', '--reach': (230+i%5*24)+'px' } as React.CSSProperties}/>)}
    </div>
    <div className="deploy-print"><CardFace id={id} size="lg"/></div>
  </div>;
}

export function EntrancePreview({ id }: { id: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [close, setClose] = useState(false);
  const [rotate, setRotate] = useState(false);
  const isVarr = champion(id).canonId === 'varr';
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
      data-varr={isVarr || undefined} onClose={() => { setTake(0); setRotate(false); }}>
      <Deployment key={take} id={id} ms={1150} preview rotate={rotate} close={close}/>
      <div>

          {isVarr && <button className="btn" onClick={() => {
            setClose(false);
            setRotate(!rotate);
          }}>{rotate ? 'Artwork' : '3D model'}</button>}
          <small className="turn-varr">Drag to rotate</small>
          <button className="btn varr-focus" onClick={() => {
            dialog.current?.querySelector('canvas.varr-model')?.dispatchEvent(new Event('varr-focus'));
            setClose(!close);
          }}>{close ? 'Full view' : 'Close-up'}</button>
        <button className="btn gold" onClick={play}>Replay entrance</button>
        <button className="btn" onClick={() => dialog.current?.close()}>Back to Codex</button></div>
    </dialog>, document.body)}
  </>;
}
