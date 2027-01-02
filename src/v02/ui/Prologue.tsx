import React,{useEffect,useRef,useState} from 'react';
import {cardImage,cardBackUrl} from './cardart';
import {getSettings} from '../settings';
import {STUDIO} from '../studio';
import {Crest,Wordmark} from './Regalia';
import './prologue.css';

const sessionKey='sovereigns-hand-intro-v1';
const reduced=()=>getSettings().reduceMotion || matchMedia('(prefers-reduced-motion: reduce)').matches;
export function showPrologue(){
  if(STUDIO || location.hash)return false;
  if(new URLSearchParams(location.search).get('intro')==='1')return true;
  try{return !sessionStorage.getItem(sessionKey) && !reduced();}
  catch{return false;}
}

function FirstDraw(){
  return <div className="film-flight" aria-hidden="true">
    <img src={cardBackUrl} alt=""/>
    {Array.from({length:5},(_,i)=>
      <div key={i} style={{'--phase':i*72+'deg'} as React.CSSProperties}><i/></div>)}
  </div>;
}

// Private builds can supply a film alongside the game without bundling the art.
const movie=import.meta.env.VITE_OPENING_FILM as string|undefined;
export function Prologue({done}:{done:()=>void}){
  const [useFilm,setFilm]=useState(()=>!!movie && !reduced());
  if(!useFilm)return <LivePrologue done={done}/>;
  return <OpeningFilm done={done} fallback={()=>setFilm(false)}/>;
}

function OpeningFilm({done,fallback}:{done:()=>void;fallback:()=>void}){
  const video=useRef<HTMLVideoElement>(null);
  const [muted,setMuted]=useState(true);
  const [paused,setPaused]=useState(false);
  const [progress,setProgress]=useState(0);
  const toggle=React.useCallback(()=>{
    const el=video.current!;
    if(el.paused)void el.play().catch(()=>setPaused(true));
    else el.pause();
  },[]);
  const finish=React.useCallback(()=>{
    try{sessionStorage.setItem(sessionKey,'seen');}catch{/* Storage is optional. */}
    done();
  },[done]);
  useEffect(()=>{
    const el=video.current!,settings=getSettings();
    let active=true;
    el.volume=settings.music/100;
    el.muted=settings.muted || !settings.music;
    const play=async()=>{
      if(document.hidden)return;
      try{await el.play();}catch{
        if(!active || document.hidden)return;
        el.muted=true;
        try{await el.play();}catch{if(active)setPaused(true);}
      }
      if(active)setMuted(el.muted);
    };
    let resumeOnReturn=document.hidden;
    const visibility=()=>{
      if(document.hidden){
        resumeOnReturn=!el.paused;
        el.pause();
      }else if(resumeOnReturn){
        resumeOnReturn=false;
        void play();
      }
    };
    const key=(e:KeyboardEvent)=>{
      if(e.key==='Escape')finish();
      if(e.code==='Space' && !e.repeat && !(e.target instanceof HTMLButtonElement)){
        e.preventDefault();
        toggle();
      }
    };
    document.addEventListener('visibilitychange',visibility);
    document.addEventListener('keydown',key);
    void play();
    return ()=>{
      active=false;
      el.pause();
      document.removeEventListener('visibilitychange',visibility);
      document.removeEventListener('keydown',key);
    };
  },[finish,toggle]);
  return <div className="film opening-film" role="region" aria-label="Crownfall, Sovereign’s Hand">
    <video ref={video} playsInline src={movie} onEnded={finish} onError={fallback}
      onTimeUpdate={e=>{
        const el=e.currentTarget;
        if(el.duration)setProgress(el.currentTime/el.duration);
      }}
      onPlaying={()=>setPaused(false)} onPause={()=>setPaused(true)}/>
    <div className="film-controls">
      <progress aria-label="Intro progress" value={progress}/>
      <button onClick={toggle}>{paused?'Play intro':'Pause intro'}</button>
      {getSettings().music>0 && <button onClick={()=>{
        const el=video.current!;
        el.muted=!el.muted;
        setMuted(el.muted);
      }}>{muted?'Enable sound':'Mute intro'}</button>}
      <button className="film-skip" onClick={finish}>Skip intro <span aria-hidden="true">›</span></button>
    </div>
  </div>;
}

function LivePrologue({done}:{done:()=>void}){
  const [quiet]=useState(reduced);
  const [playing,setPlaying]=useState(false);
  const audio=useRef<HTMLAudioElement>(null);
  const canvas=useRef<HTMLCanvasElement>(null);
  const stage=useRef<HTMLDivElement>(null);
  const clock=useRef(0);
  const play=()=>{
    const track=audio.current;
    if(!track || document.hidden)return;
    track.volume=getSettings().music/100;
    track.currentTime=clock.current;
    void track.play().catch(()=>{});
  };
  useEffect(()=>{
    const el=stage.current!,track=audio.current!;
    let running=true,frame=0,previous=performance.now(),resumeSound=false;
    let crown:ReturnType<typeof import('./introCrown').createCrown>|undefined;
    const finish=()=>{
      try{sessionStorage.setItem(sessionKey,'seen');}catch{/* Storage is optional. */}
      done();
    };
    const escape=(e:KeyboardEvent)=>{if(e.key==='Escape')finish();};
    function visibility(){
      previous=performance.now();
      el.classList.toggle('paused',document.hidden);
      if(document.hidden){resumeSound=!track.paused;track.pause();}
      else if(resumeSound)play();
    }
    const tick=(now:number)=>{
      if(!running)return;
      if(!document.hidden)clock.current+=Math.max(0,now-previous)/1000;
      previous=now;
      const t=clock.current;
      if(t>=(quiet?3:12)){finish();return;}
      if(crown && t>=2.85 && t<7.2){
        try {
          crown.draw(t-3);
          el.dataset.rendered='yes';
        } catch {
          crown.dispose();
          crown=undefined;
          delete el.dataset.rendered;
        }
      }
      frame=requestAnimationFrame(tick);
    };
    if(!quiet){
      import('./introCrown').then(({createCrown})=>{
        if(running) crown=createCrown(canvas.current!);
      }).catch(()=>{/* Keep the gold crest when WebGL is unavailable. */});
      if(!getSettings().muted && getSettings().music)play();
    }
    visibility();
    frame=requestAnimationFrame(tick);
    document.addEventListener('visibilitychange',visibility);
    document.addEventListener('keydown',escape);
    el.querySelector('.film-skip')!.addEventListener('click',finish);
    return ()=>{
      running=false;
      cancelAnimationFrame(frame);
      track.pause();
      crown?.dispose();
      document.removeEventListener('visibilitychange',visibility);
      document.removeEventListener('keydown',escape);
      el.querySelector('.film-skip')?.removeEventListener('click',finish);
    };
  },[done,quiet]);
  return <div ref={stage} className={'film'+(quiet?' quiet':'')} role="region" aria-label="Crownfall, Sovereign’s Hand">
    <div className="film-world"/>
    <div className="film-halo"/>
    <div className="film-dust" aria-hidden="true">{Array.from({length:90},(_,i)=>
      <i key={i} style={{left:(i*37.71%100)+'%',top:(i*71.11%100)+'%',animationDelay:-(i%17)*.37+'s'}}/>)}</div>
    <FirstDraw/>
    <div className="film-crown" aria-hidden="true"><Crest/><canvas ref={canvas}/></div>
    <div className="film-flare"/>
    <div className="film-sparks" aria-hidden="true">{Array.from({length:56},(_,i)=>
      <i key={i} style={{'--a':i*137.5+'deg','--distance':(24+i*17%48)+'vmax',animationDelay:(6.27+i%6*.034)+'s'} as React.CSSProperties}/>)}</div>
    <div className="film-hand" aria-hidden="true">
      {['bramble','kira','varr','grimm','pip'].map((id,i)=>
        <div key={id} style={{'--n':i-2,'--d':Math.abs(i-2),zIndex:3-Math.abs(i-2)} as React.CSSProperties}>
          <img src={cardImage(id+'-3')} alt=""/><img src={cardBackUrl} alt=""/>
        </div>)}
    </div>
    <div className="film-name"><Wordmark/></div>
    <audio ref={audio} src={import.meta.env.BASE_URL+'v02/audio/five-shards.mp3'} onPlaying={e=>{
      const track=e.currentTarget;
      if(Math.abs(track.currentTime-clock.current)>.18)track.currentTime=clock.current;
      setPlaying(true);
    }} onPause={()=>setPlaying(false)}/>
    <div className="film-controls">
      {!quiet && getSettings().music>0 && <button onClick={()=>playing?audio.current?.pause():play()}>{playing?'Mute intro':'Enable sound'}</button>}
      <button className="film-skip">Skip intro <span aria-hidden="true">›</span></button>
    </div>
  </div>;
}
