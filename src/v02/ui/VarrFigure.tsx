import {hasEntrance,sharedModels,modelThumbnail,rigged} from './modelSource';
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

const clampZoom=(z:number)=>Math.min(2.35,Math.max(.8,z));

export function VarrFigure({id,star=1,action, large=false, close=false, take=0, facing=.42, spin=false, setZoom}:{
  id:string; star?:number; action:Maneuver; large?:boolean; close?:boolean; take?:number; facing?:number; spin?:boolean; setZoom?:React.Dispatch<React.SetStateAction<number>>;
}) {
  // Brief entrances reuse the board rig. Reserve the inspection mesh for the gallery.
  const entrance=large && !setZoom && rigged(id);
  const resolution=entrance ? 540 : large ? Math.min(1400,Math.ceil(innerWidth*1.75)) : 192;
  const ref=useRef<HTMLCanvasElement>(null);
  const angle=useRef(facing);
  const still=useSettings().reduceMotion || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const [missing,setMissing]=useState('');
  const pop=entrance && hasEntrance(id);
  const thumbnail=rigged(id) && (!large || pop) ? modelThumbnail(id,star) : '';
  const [status,setStatus]=useState('loading');
  useEffect(()=>{
    let running=true, frame=0;
    let release:(()=>void)|undefined;
    const canvas=ref.current!;
    const pointers=new Map<number,{x:number;y:number}>();
    let dirty=true;
    const down=(e:PointerEvent)=>{
      if(pointers.size>=2)return;
      canvas.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    };
    const move=(e:PointerEvent)=>{
      const point=pointers.get(e.pointerId);
      if(!point)return;
      const [a,b]=pointers.values();
      if(b){
        const other=point===a?b:a;
        const before=Math.hypot(point.x-other.x,point.y-other.y);
        const after=Math.hypot(e.clientX-other.x,e.clientY-other.y);
        if(before>4 && after>4)setZoom?.(z=>clampZoom(z*after/before));
      }else{
        angle.current+=(e.clientX-point.x)*6/canvas.getBoundingClientRect().width;
        dirty=true;
      }
      point.x=e.clientX;
      point.y=e.clientY;
    };
    const releaseDrag=(e:PointerEvent)=>{pointers.delete(e.pointerId);};
    if(large){
      canvas.addEventListener('lostpointercapture',releaseDrag);
      canvas.addEventListener('pointerdown',down);
      canvas.addEventListener('pointermove',move);
    }
    import('./varrCombat').then(async ({enlist})=>{
      if(!running)return;
      const {paint,leave}=await enlist(id,star,close,!large || entrance,still);
      if(!running){leave();return;}
      release=leave;
      let elapsed=0,last=0;
      const tick=(now:number)=>{
        if(!running)return;
        const moving=!still && (spin || (action==='Ready' ? large && (id==='seren' || rigged(id)) : elapsed<1.6));
        if(!document.hidden && (dirty || (moving && now-last>32))){
          if(last){
            const dt=Math.min(.26,(now-last)/1000);
            elapsed+=dt;
            if(spin && !still && !pointers.size)angle.current+=dt*.74;
          }
          const t=still ? (action==='Attack' ? (rigged(id) ? .504 : .57) : .63) : action==='Ready' ? elapsed : Math.min(1.6,elapsed);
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
  },[id,star,action,close,large,still,take,spin,setZoom,entrance]);
  return <span className="varr-live" data-champion={id} data-star={star} data-status={status} data-action={action} data-close={close||undefined}>
    {status!=='ready' && (thumbnail && missing!==thumbnail ?
      <img className="varr-thumbnail" alt="" src={thumbnail} onError={()=>setMissing(thumbnail)}/> :
      <EntranceArt id={id} star={star} close={close}/>)}
    <canvas aria-hidden="true" ref={ref} width={resolution} height={resolution}/>
    {large && !pop && status!=='ready' && <small>{status==='fallback'?'3D unavailable · Artwork':'Preparing 3D…'}</small>}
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
  const rankable=sharedModels||!hasSculpt(id)||rankedSculpt(id);
  const portrait=rigged(id) && close;
  const long=card.name.length>15;
  const front=id==='kael' && rigged(id) ? (portrait ? .16 : .04) : id!=='varr' ? .34 : !sharedModels ? -.127 : portrait ? .245 : .055;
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
        if(!art)setZoom(z=>clampZoom(z-e.deltaY*.001));
      }} style={{'--zoom':zoom} as React.CSSProperties}>
        {art ? <EntranceArt key={form} id={id} star={star} close={close}/> :
          <VarrFigure key={form+rear+(portrait ? '/portrait' : '')} id={id} star={star} large setZoom={setZoom} action={action} take={take} close={close}
            facing={rear?Math.PI:front} spin={spin && motion}/>}
      </div>
      {zoom!==1 && <button className="hall-reset" onClick={()=>setZoom(1)}>Reset zoom</button>}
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
        <span>{art?'Opening artwork':matchMedia('(pointer: coarse)').matches?'Drag to turn · Pinch to zoom':'Drag to turn · Scroll to zoom'}</span>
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
