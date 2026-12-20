import {roster,hasSculpt,swordsman,rankedSculpt} from './courtRoster';
import {champion} from '../content/cards';
import {portraitImage} from './cardart';
import React, { useEffect, useRef, useState } from 'react';
import {setSetting,useSettings} from '../settings';
import type {Maneuver} from './varrCombat';
import {VoicePreview} from './VoicePreview';
import './varrFigure.css';

export function EntranceArt({id,star=1,close=false}:{id:string; star?:number;close?:boolean}){
  if(!hasSculpt(id)) return <span className="court-portrait" data-detail={close||undefined}>
    <img alt={champion(id).name} src={portraitImage(star===1?id:id+'-'+star)} draggable={false}/>
  </span>;
  const src=(id==='elara'||id==='seren')?id+'.webp':swordsman(id)?'kingdom.webp':id==='varr'?'varr/varr.webp':'entrances.webp';
  return <span className="entrance-art" data-hero={id} data-detail={close||undefined}>
    <img alt={champion(id).name} draggable={false} src={import.meta.env.BASE_URL+'v02/summons/'+src}/>
  </span>;
}

export function VarrFigure({id,star=1,action, large=false, close=false, take=0, facing=.42, spin=false}:{
  id:string; star?:number; action:Maneuver; large?:boolean; close?:boolean; take?:number; facing?:number; spin?:boolean;
}) {
  const resolution=large ? Math.min(1400,Math.ceil(innerWidth*1.75)) : 192;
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
    const releaseDrag=()=>{dragging=undefined;};
    if(large){
      canvas.addEventListener('lostpointercapture',releaseDrag);
      canvas.addEventListener('pointerdown',down);
      canvas.addEventListener('pointermove',move);
    }
    import('./varrCombat').then(async ({enlist})=>{
      if(!running)return;
      const {paint,leave}=await enlist(id,star);
      if(!running){leave();return;}
      release=leave;
      let elapsed=0,last=0;
      const tick=(now:number)=>{
        if(!running)return;
        const moving=!still && (spin || (action==='Ready' ? large && id==='seren' : elapsed<1.6));
        if(!document.hidden && (dirty || (moving && now-last>32))){
          if(last){
            const dt=Math.min(.26,(now-last)/1000);
            elapsed+=dt;
            if(spin && !still && dragging===undefined)angle.current+=dt*.74;
          }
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
      canvas.removeEventListener('lostpointercapture',releaseDrag);
      canvas.removeEventListener('pointerdown',down);
      canvas.removeEventListener('pointermove',move);
      release?.();
    };
  },[id,star,action,close,large,still,take,spin]);
  return <span className="varr-live" data-champion={id} data-star={star} data-status={status} data-action={action} data-close={close||undefined}>
    {status!=='ready' && <EntranceArt id={id} star={star} close={close}/>}
    <canvas aria-hidden="true" ref={ref} width={resolution} height={resolution}/>
    {large && status!=='ready' && <small>{status==='fallback'?'3D unavailable · Artwork':'Preparing 3D…'}</small>}
  </span>;
}

export function VarrPractice({initial='varr',initialStar=1,startArt=false,startBrowsing=false,onExit}:{startArt?:boolean;startBrowsing?:boolean;initial?:string;initialStar?:number;onExit:()=>void}){
  const [id,setId]=useState(initial);
  const [star,setStar]=useState(initialStar);
  const [browse,setBrowse]=useState(startBrowsing);
  const [filter,setFilter]=useState('');
  const card=champion(id);
  const index=roster.indexOf(id);
  const form=id+'/'+star;
  const {miniatures,reduceMotion}=useSettings();
  const [spin,setSpin]=useState(false);
  const [rear,setRear]=useState(false);
  const [zoom,setZoom]=useState(1);
  const motion=!reduceMotion && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  const [action,setAction]=useState<Maneuver>('Ready');
  const [take,setTake]=useState(0);
  const [close,setClose]=useState(false);
  const [art,setArt]=useState(startArt);
  function choose(key:string,rank=star){
    setRear(false);setSpin(false);setZoom(1);setClose(false);setId(key);setStar(rank);setAction('Ready');setTake(n=>n+1);
    setBrowse(false);setFilter('');
  }
  const matches=roster.filter(key=>champion(key).name.toLowerCase().includes(filter.trim().toLowerCase()));
  if(browse)return <section className="court-browser">
    <header><h2>Champions · {roster.length}</h2>
      <button className="btn" onClick={()=>{setBrowse(false);setFilter('');}}>Back</button>
    </header>
    <input type="search" aria-label="Search champions" placeholder="Search champions" value={filter}
      onChange={e=>setFilter(e.target.value)}/>
    <div>
      {matches.map(key=><button key={key} aria-pressed={id===key} onClick={()=>choose(key)}>
        <img loading="lazy" src={portraitImage(key)} alt=""/><span>{champion(key).name}</span>
      </button>)}
      {!matches.length && <p>No champions found.</p>}
    </div>
  </section>;
  const rankable=!hasSculpt(id)||rankedSculpt(id);
  const long=card.name.length>15;
  return <div className="champion-hall" style={{backgroundImage:'url('+import.meta.env.BASE_URL+'v02/summons/gallery.webp)'}}>
    <header>
      <button className="court-choose" onClick={()=>setBrowse(true)}>‹ Champion gallery</button>
      <strong>Crownfall</strong>
      <button onClick={onExit}>Back ›</button>
    </header>
    <section className="hall-label">
      <small>♛　{[...card.line.origins,...card.line.classes].join(' / ')}</small>
      <h1 data-long={long||undefined}>{card.name}</h1>
      <p>{card.title}</p>
      {rankable && <nav aria-label="Star level" className="hall-ranks">
        {[1,2,3].map(n=><button key={n} aria-label={n+' star'} aria-pressed={star===n}
          onClick={()=>{if(rankedSculpt(id))setArt(false);choose(id,n);}}>{'★'.repeat(n)}</button>)}
      </nav>}
      <VoicePreview ids={[star===1||!rankable?id:id+'-'+star]}/>
    </section>
    <div className="hall-platform" data-focus={close||undefined}>
      <div className="varr-stage" data-art={art||undefined} onWheel={e=>{
        if(!art)setZoom(z=>Math.min(2.35,Math.max(.8,z-e.deltaY*.001)));
      }} style={{'--zoom':zoom} as React.CSSProperties}>
        {art ? <EntranceArt key={form} id={id} close={close}/> :
          <VarrFigure key={form+rear} id={id} star={star} large action={action} take={take} close={close}
            facing={rear?Math.PI:id==='varr'?-.127:.34} spin={spin && motion}/>}
      </div>
    </div>
    <nav className="hall-views" aria-label="View">
      <button onClick={()=>{setSpin(false);setZoom(1);setArt(!art);}}>{art?'3D model':'Artwork'}</button>
      <button onClick={()=>{setZoom(1);setClose(!close);}}>{close?'Full view':'Close-up'}</button>
      {!art && <button onClick={()=>{setRear(!rear);setSpin(false);setClose(false);setZoom(1);setAction('Ready');}}>{rear?'Front':'Rear'}</button>}
      {motion && !art && <button aria-pressed={spin} onClick={()=>setSpin(!spin)}>{spin?'Stop rotation':'Rotate'}</button>}
      <button aria-pressed={miniatures} onClick={()=>setSetting('miniatures',!miniatures)}>Miniatures {miniatures?'on':'off'}</button>
    </nav>
    <footer>
      <nav className="hall-cycle" aria-label="Choose champion">
        <button aria-label="Previous champion" onClick={()=>choose(roster[(index+roster.length-1)%roster.length])}>‹</button>
        <span>{art?'Opening artwork':'Drag to turn · Scroll to zoom'}</span>
        <button aria-label="Next champion" onClick={()=>choose(roster[(index+1)%roster.length])}>›</button>
      </nav>
      <nav className="hall-actions" aria-label={card.name+" moves"}>
        {(['Ready','Move','Attack','Defend'] as const).map(a=>
          <button key={a} aria-pressed={!art && a===action} onClick={()=>{
            setRear(false);setArt(false);setZoom(1);setClose(false);setAction(a);setTake(n=>n+1);
          }}>{a}</button>)}
      </nav>
    </footer>
  </div>;
}
