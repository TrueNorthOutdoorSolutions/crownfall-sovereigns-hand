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

function Summit(){
  return <div className="summit">
    <svg viewBox="0 0 320 154" aria-hidden="true">
      <defs><linearGradient id="icecap" x2=".2" y2="1">
        <stop stopColor="#fff9df"/><stop offset=".56" stopColor="#f4d095"/><stop offset="1" stopColor="#97632f"/>
      </linearGradient></defs>
      <circle cx="160" cy="102" r="84" fill="none" stroke="#d8be84" strokeWidth=".8" strokeDasharray="304 300" transform="rotate(166 160 102)"/>
      <path fill="url(#icecap)" fillRule="evenodd" d="M3 139 95 65 110 80 160 9 209 84 229 61 317 139 229 79 236 100 224 95 211 106 193 86 169 53 181 90 164 76 121 125 138 94 118 103 160 29 79 138 96 99 83 109 95 81Z"/>
      <path fill="#89dadd" d="M181 90 231 139 171 107 160 115 143 118 164 86Z" opacity=".7"/>
      <path fill="#fff4cc" d="M160 0 163 9 175 12 163 14 160 27 157 14 145 12 157 9Z"/>
    </svg>
    <strong>Northern Summit</strong><span>Studios</span><small>Presents</small>
  </div>;
}

export function Prologue({done}:{done:()=>void}){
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
      if(t>=(quiet?4:12)){finish();return;}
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
  return <div ref={stage} className={'film'+(quiet?' quiet':'')} role="region" aria-label="Northern Summit Studios presents Crownfall, Sovereign’s Hand">
    <div className="film-world"/>
    <div className="film-halo"/>
    <div className="film-dust" aria-hidden="true">{Array.from({length:90},(_,i)=>
      <i key={i} style={{left:(i*37.71%100)+'%',top:(i*71.11%100)+'%',animationDelay:-(i%17)*.37+'s'}}/>)}</div>
    <Summit/>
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
