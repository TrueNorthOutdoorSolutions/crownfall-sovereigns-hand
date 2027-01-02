import { ResponsePuzzles } from './ResponsePuzzles';
import React, { useMemo, useRef, useState } from 'react';
import { champName, guard, might, top } from '../../rules/engine';
import type { ChampionInPlay, GameState } from '../../rules/types';
import { saveKey } from '../../studio';
import { portraitImage } from '../cardart';
import { goals, position, puzzles, resolve } from './puzzles';
import './puzzles.css';

const key = saveKey('combat-puzzles');
function progress() {
  try {
    const saved = JSON.parse(localStorage.getItem(key) || '[]');
    if (Array.isArray(saved)) return puzzles.filter(p => saved.includes(p.id)).map(p => p.id);
  } catch { /* Session only. */ }
  return [];
}

function Fighter({ unit, game }: { unit:ChampionInPlay; game:GameState }) {
  const card = top(unit);
  const art = portraitImage(card.id) ?? (card.id === 'guardian-golem' ? import.meta.env.BASE_URL+'v02/ribbons/boss_golem.webp' : undefined);
  return <>
    {art ? <img src={art} alt=""/> : <span className="puzzle-gem" aria-hidden="true">◆</span>}
    <div>
      <b>{champName(unit)}</b>
      <strong>{might(game,unit)} Might · {guard(game,unit)} Guard</strong>
      {card.keywords.length > 0 && <small>{card.keywords.join(' · ')}</small>}
      {card.text && <span>{card.text}</span>}
    </div>
  </>;
}

export function CombatPuzzles() {
  const [advanced, setAdvanced] = useState(false);
  return <>
    <div className="puzzle-series" role="group" aria-label="Puzzle series">
      <button className="chip" aria-pressed={!advanced} onClick={() => setAdvanced(false)}>Blocking</button>
      <button className="chip" aria-pressed={advanced} onClick={() => setAdvanced(true)}>Schemes &amp; Swift</button>
    </div>
    {advanced ? <ResponsePuzzles/> : <BlockPuzzles/>}
  </>;
}

function BlockPuzzles() {
  const [done, setDone] = useState(progress);
  const [index, setIndex] = useState(() => Math.max(0,puzzles.findIndex(p => !done.includes(p.id))));
  const [attempted, setAttempted] = useState<{ uid:number|null; result:ReturnType<typeof resolve> }>();
  const answer = attempted?.uid;
  const result = attempted?.result;
  const [temporary, setTemporary] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const puzzle = puzzles[index];
  const game = useMemo(() => position(puzzle),[puzzle]);
  const report = useRef<HTMLDivElement>(null);
  React.useLayoutEffect(() => {
    if (result) report.current?.scrollIntoView({block:'nearest'});
    else if (panel.current && panel.current.getBoundingClientRect().top < 0)
      panel.current.scrollIntoView({block:'start'});
  }, [result,index]);
  const clash = result?.clash;
  function go(i: number) {
    setAttempted(undefined);
    setIndex(i);
  }
  function attempt(uid:number|null) {
    const verdict = resolve(puzzle,game,uid);
    setAttempted({ uid, result:verdict });
    if (!verdict.solved || done.includes(puzzle.id)) return;
    const next = [...new Set([...progress(),...done,puzzle.id])];
    setDone(next);
    try { localStorage.setItem(key,JSON.stringify(next)); } catch { setTemporary(true); }
  }
  const remaining = puzzles.findIndex(p => !done.includes(p.id));
  const next = puzzles.findIndex((p,i) => i>index && !done.includes(p.id));
  return <div className="puzzle" ref={panel}>
    <div className="puzzle-steps" role="group" aria-label="Choose a puzzle">
      <b>{done.length} / {puzzles.length} solved{temporary && ' · Session only'}</b>
      {puzzles.map((p,i) => <button key={p.id} aria-label={'Puzzle '+(i+1)+(done.includes(p.id) ? ', solved' : '')}
        aria-pressed={index===i} onClick={() => go(i)}>{done.includes(p.id) ? '✓' : i+1}</button>)}
    </div>
    <div className="puzzle-layout">
      <div className="puzzle-brief">
        <small>Puzzle {index+1} · Two shards left</small>
        <h3>{puzzle.title}</h3>
        <p>{goals[puzzle.goal]}</p>
        <div className="puzzle-foe"><Fighter game={game} unit={game.players[1].field[0]}/></div>
        <p className="puzzle-note">Your rival attacks the Crown. All units are already in play. Neither side will play a response.</p>
      </div>
      <div className="puzzle-choices">
        <h4>Who blocks?</h4>
        {game.players[0].field.map(unit => <button key={unit.uid} aria-pressed={answer===unit.uid}
          onClick={() => attempt(unit.uid)}><Fighter game={game} unit={unit}/></button>)}
        <button className="puzzle-pass" aria-pressed={answer===null} onClick={() => attempt(null)}>Don’t block</button>
      </div>
    </div>
    <div ref={report} className="puzzle-report" data-solved={result?.solved} role="status">
      {result ? <>
        <div>
          <b>{result.solved ? done.length===puzzles.length ? 'All seven solved' : 'Solved' : 'Try another move'}
            {result.remaining !== undefined && ' · Shards 2 → '+result.remaining}</b>
          <p>{result.text}</p>
          {clash && <small>At impact · Attacker {clash.attackerMight}/{clash.attackerGuard} · Blocker {clash.defenderMight}/{clash.defenderGuard} (Might/Guard)</small>}
          <p>{puzzle.lesson}</p>
        </div>
        {result.solved && <button className="btn gold" onClick={() => go(remaining<0 ? (index+1)%puzzles.length : next>=0 ? next : remaining)}>
          {remaining<0 ? 'Replay next' : 'Next puzzle'}</button>}
      </> : <span>Choose a defender or let the attack through. You can try every option.</span>}
    </div>
  </div>;
}
