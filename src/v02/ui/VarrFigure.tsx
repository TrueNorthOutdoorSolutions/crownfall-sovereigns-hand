import {roster,type CourtId} from './courtRoster';
import {champion} from '../content/cards';
import {portraitImage} from './cardart';
import React, { useEffect, useRef, useState } from 'react';
import {setSetting,useSettings} from '../settings';
import type {Maneuver} from './varrCombat';
import './varrFigure.css';

export function EntranceArt({id,close=false}:{id:CourtId;close?:boolean}){
  const src=id==='varr'?'varr/varr.webp':'entrances.webp';
  return <span className="entrance-art" data-hero={id} data-detail={close||undefined}>
    <img alt={champion(id).name} draggable={false} src={import.meta.env.BASE_URL+'v02/summons/'+src}/>
  </span>;
}

export function VarrFigure({id,action, large=false, close=false, take=0, facing=.42}:{
  id:CourtId; action:Maneuver; large?:boolean; close?:boolean; take?:number; facing?:number;
}) {
  const resolution=large ? Math.min(760,Math.ceil(innerWidth*1.2)) : 192;
  const ref=useRef<HTMLCanvasElement>(null);
  const angle=useRef(facing);
  const still=useSettings().reduceMotion || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const [status,setStatus]=useState('loading');
  useEffect(()=>{
    let running=true, frame=0;
    let release:(()=>void)|undefined;
    const canvas=ref.current!;
    let dragging:number|undefined;
    let dirty=true;
    const down=(e:PointerEvent)=>{canvas.setPointerCapture(e.pointerId); dragging=e.clientX;};
    const move=(e:PointerEvent)=>{
      if(dragging===undefined || !canvas.hasPointerCapture(e.pointerId))return;
      angle.current+=(e.clientX-dragging)*6/canvas.getBoundingClientRect().width;
      dragging=e.clientX;
      dirty=true;
    };
    if(large){
      canvas.addEventListener('pointerdown',down);
      canvas.addEventListener('pointermove',move);
    }
    import('./varrCombat').then(async ({enlist})=>{
      if(!running)return;
      const {paint,leave}=await enlist(id);
      if(!running){leave();return;}
      release=leave;
      let elapsed=0,last=0;
      const tick=(now:number)=>{
        if(!running)return;
        const moving=!still && action!=='Ready' && elapsed<1.6;
        if(!document.hidden && (dirty || (moving && now-last>32))){
          if(last) elapsed+=Math.min(.26,(now-last)/1000);
          const t=still ? (action==='Attack' ? .57 : .63) : action==='Ready' ? elapsed : Math.min(1.6,elapsed);
          try {
            paint(canvas,action,t,angle.current,close);
          } catch { setStatus('fallback'); return; }
          if(!last)setStatus('ready');
          last=now;
          dirty=false;
        }
        if(large || moving)frame=requestAnimationFrame(tick);
      };
      frame=requestAnimationFrame(tick);
    }).catch(()=>{if(running)setStatus('fallback');});
    return ()=>{
      running=false;
      cancelAnimationFrame(frame);
      canvas.removeEventListener('pointerdown',down);
      canvas.removeEventListener('pointermove',move);
      release?.();
    };
  },[id,action,close,large,still,take]);
  return <span className="varr-live" data-champion={id} data-status={status} data-action={action} data-close={close||undefined}>
    {status!=='ready' && <EntranceArt id={id} close={close}/>}
    <canvas aria-hidden="true" ref={ref} width={resolution} height={resolution}/>
    {large && status!=='ready' && <small>{status==='fallback'?'3D unavailable · Artwork':'Preparing 3D…'}</small>}
  </span>;
}

export function VarrPractice({initial='varr',onExit}:{initial?:CourtId;onExit:()=>void}){
  const [id,setId]=useState(initial);
  const card=champion(id);
  const {miniatures}=useSettings();
  const [action,setAction]=useState<Maneuver>('Ready');
  const [take,setTake]=useState(0);
  const [close,setClose]=useState(false);
  const [art,setArt]=useState(false);
  return <div className="varr-practice">
    <header>
      <nav aria-label="Choose champion">
        {roster.map(key=><button key={key} aria-pressed={id===key} onClick={()=>{
          setId(key);setAction('Ready');setClose(false);
        }}><img src={portraitImage(key)} alt=""/>{champion(key).name}</button>)}
      </nav>
    </header>
    <div className="varr-stage">
      {art ? <EntranceArt key={id} id={id} close={close}/> :
        <VarrFigure key={id} id={id} large action={action} take={take} close={close}/>}
      <button type="button" className="court-art" onClick={()=>setArt(!art)}>{art?'3D model':'Artwork'}</button>
    </div>
    <small>{card.title} · {art?'Opening artwork':'Drag to rotate'}</small>
    <nav aria-label={card.name+" moves"}>
      {(['Ready','Move','Attack','Defend'] as const).map(a=>
        <button key={a} className="btn" aria-pressed={!art && a===action} onClick={()=>{
          setArt(false); setClose(false); setAction(a); setTake(n=>n+1);
        }}>{a}</button>)}
    </nav>
    <nav>
      <button className="btn" onClick={()=>setClose(!close)}>{close?'Full view':'Close-up'}</button>
      <button className="btn" aria-pressed={miniatures} onClick={()=>setSetting('miniatures',!miniatures)}>Miniatures {miniatures?'on':'off'}</button>
      <button className="btn" onClick={onExit}>Back</button>
    </nav>
  </div>;
}
