import React, { useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { scenes } from '../../campaign/arenaStory.json';
import canon from '../../../../prototype-v0.2/data/canon-snapshot.json';
import { battleAt, playKey, reached, saveStory, type Oath, type Mark } from '../../campaign/oath';
import type { Bout } from '../../campaign/act1';
import { getProfile } from '../../economy/profile';
import { ALL_LINES, CARDS } from '../../content/cards';
import { saveKey } from '../../studio';
import { portraitImage } from '../cardart';
import './chronicle.css';

const pages = [
  ['00.01'], ['01.01','01.03','01.04','01.05'], ['02.01','02.03','02.04','02.05','02.06'],
  ['10.01','10.02'], ['10.03','10.04','10.06','10.07','10.08'], ['12.01','12.03'],
  ['12.04','12.05','12.06','12.08'], ['12.07'], ['00.02'],
];
const choicePage = 3;
const key = saveKey('arena-reading');
function bookmark(key: string, start?: Mark): Mark {
  try {
    const m = start ?? JSON.parse(localStorage.getItem(key) || 'null');
    if (Number.isInteger(m?.page) && pages[m.page] &&
        (key !== playKey || reached(m, id => !!getProfile().campaign?.[id])) &&
        (m.page <= choicePage || m.oath === 'aurelia' || m.oath === 'varr')) return m;
  } catch { /* Reading without storage is supported. */ }
  return { page: 0 };
}

export const loreOf = (id: string) => canon.champions.find(c => c.id === id)?.lore;
const pretty = (v: string) => v[0].toUpperCase() + v.slice(1);
export function Seasons({ id }: { id: string }) {
  const lines = ALL_LINES.filter(l => l.canonId === id);
  return <div className="story-seasons">{[1,2].map(set => {
    const l = lines.find(x => (x.set ?? 1) === set);
    return l && <div key={set}><small>Set {set} · {l.origins.map(pretty).join(' / ')}</small>
      <b>{l.title}</b><span>{l.classes.map(pretty).join(' · ')}</span></div>;
  })}</div>;
}

export function Chronicle({ close, play, start }: { close: () => void; play?: (bout: Bout) => void; start?: Mark }) {
  const storage = play ? playKey : key;
  const dialog = useRef<HTMLDialogElement>(null);
  const text = useRef<HTMLDivElement>(null);
  const [mark, setMark] = useState(() => bookmark(storage, start));
  const {page,oath} = mark;
  const battle = play && battleAt(mark);
  useLayoutEffect(() => {
    if (storage === playKey) return saveStory(mark);
    try { localStorage.setItem(storage, JSON.stringify(mark)); } catch { /* Session only. */ }
  }, [storage, mark]);
  const [pick, setPick] = useState<string>();
  function go(index: number, branch = oath) {
    const next = { page: index, oath: branch };
    setPick(undefined);
    setMark(next);
  }
  useLayoutEffect(() => {
    const node = dialog.current!;
    node.showModal();
    return () => node.close();
  }, []);
  useLayoutEffect(() => {
    text.current!.scrollTop = 0;
    text.current!.focus({ preventScroll:true });
  }, [page, oath]);

  // Use the exact dialogue. Arena-only round instructions, recruitment and unlock
  // messages are not card-game objectives. Alternate outcomes stay optional.
  const sections = pages[page].map(k => {
    const scene = scenes.find(s => s.key === k)!;
    const lines = scene.items.flatMap(i => 'line' in i && i.line && (!i.line.branch || i.line.branch === oath) ? [i.line] : []);
    return { scene, lines };
  }).filter(s => s.lines.length || s.scene.kind === 'choice')
    .filter(({scene}) => !play || (!['victory','defeat'].includes(scene.kind) && !['02.03','02.04','12.05'].includes(scene.key)));
  const cast = [...new Set(sections.flatMap(s => s.lines.map(l => l.speaker)).filter(id => loreOf(id)))];
  const hero = pick ?? cast[0] ?? (page === 7 ? 'crownless' : 'kael');
  const name = canon.champions.find(c => c.id === hero)!.name;
  return createPortal(<dialog className="arena-book" ref={dialog} aria-label="The Broken Oath"
    onCancel={e => { e.preventDefault(); close(); }}>
    <div className="book-frame">
      <aside style={{backgroundImage:'url(' + portraitImage(hero + '-3') + ')'}}>
        <div><h3>{name}</h3><p>{loreOf(hero)}</p><Seasons id={hero}/></div>
      </aside>
      <section>
        <header><span>Arena of Ascension · The Broken Oath</span>
          <button onClick={close}>{play ? 'Campaign map' : 'Back to Codex'}</button></header>
        <div className="book-text" ref={text} tabIndex={-1}>
          {play && page === 0 && <div className="oath-brief">
            <strong>The Broken Oath · Five optional battles</strong>
            <span>Fight alongside Kael and Rowan. Choose your ally on the Arena stair. Your progress stays on this device.</span>
          </div>}
          {battle && <div className="oath-brief">
            <small>Proposed card battle · Opening field</small>
            <strong>{battle.rules}</strong>
            <span>Your shards · {battle.setup?.myCrown} &nbsp; Rival shards · {battle.setup?.rivalCrown}</span>
            {page === 6 && <span>Break the rival Crown to win. {CARDS['guardian-golem'].text}</span>}
          </div>}
          <h2>{sections[0].scene.title}</h2>
          {cast.length > 1 && <nav aria-label="Characters">{cast.map(id =>
            <button key={id} aria-pressed={hero === id} onClick={() => setPick(id)}>
              {canon.champions.find(c => c.id === id)!.name}</button>)}</nav>}
          <details className="book-mobile" key={hero}><summary>{name} · Across the seasons</summary>
            <p>{loreOf(hero)}</p><Seasons id={hero}/>
          </details>
          {sections.map(({scene,lines},i) => {
            const words = lines.map(l => <p key={l.id} data-line={l.id} className={l.speaker === 'narrator' ? 'narrated' : ''}>
              {l.speaker !== 'narrator' && <b>{l.name}</b>}<span>{l.text}</span></p>);
            if (scene.kind === 'defeat' || scene.key === '02.03' || scene.key === '02.04')
              return <details key={scene.key}><summary>{scene.title}</summary>{words}</details>;
            return <div key={scene.key}>
              {!!i && <h4>{scene.title}</h4>}{words}
              {scene.kind === 'choice' && <small>{play ? 'Your chosen ally starts the next two battles beside you. Your deck and Arena save stay the same.' : 'This choice follows you through the story on this device. It has no effect on your deck or Arena save.'}</small>}
            </div>;
          })}
        </div>
        <footer className={page === choicePage ? "book-choice" : undefined}>
          <button onClick={() => go(page - 1)} disabled={!page}>Back</button>
          {battle && getProfile().campaign?.[battle.id]
            ? <button onClick={() => go(page+1)}>Continue story</button>
            : <span>{page + 1} / {pages.length}</span>}
          {page === choicePage ? sections.at(-1)!.scene.items.map(item => 'option' in item &&
            <button key={item.option} className="book-gold" onClick={() => go(page+1,item.option as Oath)}>{item.label}</button>) :
            play && battle ? <button className="book-gold" onClick={() => play(battle)}>Play battle</button> :
            <button className="book-gold" onClick={() => go((page+1)%pages.length)}>{page === pages.length-1 ? (play ? 'Play again' : 'Read again') : 'Continue story'}</button>}
        </footer>
      </section>
    </div>
  </dialog>,document.body);
}
