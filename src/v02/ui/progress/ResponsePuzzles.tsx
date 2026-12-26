import React, { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { CARDS } from '../../content/cards';
import { champName, guard, might, top } from '../../rules/engine';
import { saveKey } from '../../studio';
import { portraitImage } from '../cardart';
import { play } from './puzzles';
import { options, startTrial, trials, verdict } from './responses';
import './responses.css';

const key=saveKey('response-puzzles');
function completed():string[] {
  try {
    const saved=JSON.parse(localStorage.getItem(key) || '[]');
    if(Array.isArray(saved)) return trials.filter(t=>saved.includes(t.id)).map(t=>t.id);
  } catch { /* Session only. */ }
  return [];
}

export function ResponsePuzzles() {
  const [done, setDone]=useState(completed);
  const [temporary, setTemporary]=useState(false);
  const [index,setIndex]=useState(()=>Math.max(0,trials.findIndex(t=>!done.includes(t.id))));
  const [path,setPath]=useState<number[]>([]);
  const [hint,showHint]=useState(false);
  const panel=useRef<HTMLDivElement>(null);
  const controls=useRef<HTMLDivElement>(null);
  const trial=trials[index];
  const start=useMemo(()=>startTrial(trial),[trial]);
  const {game,steps}=useMemo(()=>{
    const steps:string[]=[];
    let game=start;
    for(const i of path) {
      const choice=options(game)[i];
      steps.push(choice.label);
      game=play(game,choice.action);
    }
    return {game,steps};
  },[start,path]);
  const actions=options(game);
  const result=actions.length ? undefined : verdict(trial,start,game);
  const clash=game.lastClash;
  const pending=game.pending;
  const available=new Set(actions.flatMap(({action})=>{
    if(action.type!=='respond' || !action.key) return [];
    const [kind,number]=action.key.split(':');
    return kind==='h' ? [game.players[0].hand[Number(number)]] :
      game.players[0].schemes.filter(s=>s.sid===Number(number)).map(s=>s.card);
  }));
  const prompt=pending?.kind==='block' ? 'Who blocks?' : pending?.kind==='choose' ? pending.prompt : 'Choose one response';
  const next=trials.findIndex((t,i)=>i>index && !done.includes(t.id));
  const remaining=trials.findIndex(t=>!done.includes(t.id));
  useLayoutEffect(()=>{
    if(path.length) controls.current?.scrollIntoView({block:'nearest'});
    else if(panel.current && panel.current.getBoundingClientRect().top<0) panel.current.scrollIntoView({block:'start'});
  },[path,index]);
  function go(i:number) {
    setIndex(i);
    setPath([]);
    showHint(false);
  }
  function select(i:number) {
    const after=play(game,actions[i].action);
    setPath([...path,i]);
    if(options(after).length || !verdict(trial,start,after).solved || done.includes(trial.id)) return;
    const solved=[...new Set([...completed(),...done,trial.id])];
    setDone(solved);
    try { localStorage.setItem(key,JSON.stringify(solved)); } catch { setTemporary(true); }
  }
  return <div className="puzzle response-lab" ref={panel}>
    <div className="puzzle-steps" role="group" aria-label="Choose a response puzzle">
      <b>{done.length} / {trials.length} solved{temporary && ' · Session only'}</b>
      {trials.map((t,i)=><button key={t.id} aria-label={'Response puzzle '+(i+1)}
        aria-pressed={index===i} onClick={()=>go(i)}>{i+1}{done.includes(t.id) && ' ✓'}</button>)}
    </div>
    <div className="response-layout">
      <div className="response-board">
        <small>Keep both shards · Puzzle {index+1}</small>
        <h3>{trial.title}</h3><p>{trial.objective}</p>
        {start.players.slice().reverse().map((p,i)=><div key={i}>
          <small>{i ? 'Starting defenders' : 'Incoming attack'}</small>
          {p.field.map(c=><div key={c.uid} className="response-unit">
            <img src={portraitImage(top(c).id)} alt=""/>
            <div><b>{champName(c)}</b>{i===1 && c.exhausted && <em>Sideways</em>}
              <div>{might(start,c)} Might · {guard(start,c)} Guard</div>
              {top(c).keywords.length>0 && <small>{top(c).keywords.join(' · ')}</small>}
            </div>
          </div>)}
        </div>)}
      </div>
      <div className="response-cards">
        <h4>Your options</h4>
        <p>These Schemes were set last turn. Your rival will pass.</p>
        {[...trial.schemes,...(trial.swift?[trial.swift]:[])].map(id=>{
          const c=CARDS[id];
          return <div key={id} data-available={pending?.kind==='respond' && available.has(id)}>
            <small>{id===trial.swift?'Swift · In hand':'Scheme · Set'} · {c.cost} Command</small>
            <b>{c.name}</b>{c.text}
            {pending?.kind==='respond' && <strong>{available.has(id) ? 'Available now' :
              c.cost>game.players[0].command ? 'Not enough Command' : 'Trigger not met'}</strong>}
          </div>;
        })}
      </div>
      <div className="response-actions" ref={controls}>
        <small>{game.players[0].command} Command · {game.players[0].crown.length} shards</small>
        {steps.length>0 && <ol>{steps.map((s,i)=><li key={i}>{s}</li>)}</ol>}
        <div aria-live="polite">
          {result ? <>
            <h4>{result.solved ? done.length===trials.length?'All six solved':'Solved' : 'Try another move'}</h4>
            <p>{result.solved ? trial.lesson : result.notes}</p>
            {clash && <small>At impact · Might / Guard<br/>{clash.attacker} · {clash.attackerMight}/{clash.attackerGuard}<br/>{clash.defender} · {clash.defenderMight}/{clash.defenderGuard}</small>}
            {result.solved && <button className="btn gold" onClick={()=>go(next>=0?next:remaining>=0?remaining:(index+1)%trials.length)}>
              {remaining<0?'Replay next':'Next puzzle'}</button>}
          </> : <>
            <h4>{prompt}</h4>
            {actions.map((a,i)=><button className="response-move" key={path.length+'-'+i} onClick={()=>select(i)}>{a.label}</button>)}
          </>}
        </div>
        <div className="response-tools">
          {!!path.length && <button className="chip" onClick={()=>setPath(path.slice(0,-1))}>Undo</button>}
          {!!path.length && <button className="chip" onClick={()=>go(index)}>Restart</button>}
          <button className="chip" aria-expanded={hint} onClick={()=>showHint(!hint)}>{hint?'Hide hint':'Hint'}</button>
        </div>
        {hint && <p>{trial.hint}</p>}
      </div>
    </div>
  </div>;
}
