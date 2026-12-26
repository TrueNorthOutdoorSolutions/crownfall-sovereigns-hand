import React, { useEffect, useLayoutEffect, useRef } from 'react';
import { CARDS, isChampionCard } from '../content/cards';
import { cardImage, portraitImage } from './cardart';
import { createPortal } from 'react-dom';
import { signature } from './signatures';
import { sound } from './effects';
import './awakening.css';

export interface AscendMoment { key: number; cardId: string; star: number; mine: boolean }

/** Ascension celebrations. ★★ is a quick burst over the board; ★★★ is a short cinematic the players can tap past.
 *  Both shorten on fast speed and respect reduced motion (CSS). The AI waits while one is showing. */
export function AscendFx({ m, fast, onDone, hold }: { m: AscendMoment; fast: boolean; onDone: () => void; hold?: boolean }) {
  const big = m.star >= 3;
  const ms = big ? (fast ? 2200 : 4200) : (fast ? 1000 : 1900);
  const finish = useRef(onDone);
  useLayoutEffect(() => { finish.current = onDone; });
  useEffect(() => { if (hold) return; const t = setTimeout(() => finish.current(), ms); return () => clearTimeout(t); }, [m.key, ms, hold]);
  const c = CARDS[m.cardId];
  if (!isChampionCard(c)) return null;
  const img = cardImage(m.cardId);
  const design = signature(c.canonId, c.set === 2);
  const art = portraitImage(c.id) ?? portraitImage(c.canonId + '-' + c.star);

  if (!big) {
    return (
      <div className={`afx afx2 ${m.mine ? 'mine' : 'theirs'}`} aria-live="polite" style={{ '--afx-ms': `${ms}ms`, '--aura':design.tint } as React.CSSProperties}>
        <div className="afx-ring" /><div className="afx-ring r2" />
        <div className="afx-sparks">{Array.from({ length: 14 }, (_, i) => <i key={i} style={{ ['--a' as string]: `${(i * 360) / 14}deg` }} />)}</div>
        {(img || art) && <img className="afx-card" src={img ?? art} alt="" />}
        <div className="afx-title"><span className="stars">★★</span> {c.name} Ascends</div>
      </div>
    );
  }
  return <Awakening id={m.cardId} mine={m.mine} ms={ms} finish={onDone} design={design} art={art}/>;
}

function Awakening({ id, mine, ms, finish, design, art }: {
  id: string; mine: boolean; ms: number; finish: () => void; design: ReturnType<typeof signature>; art?: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);

  useLayoutEffect(() => {
    const node = dialog.current!;
    node.showModal();
    const stop = sound('awaken', design.rays, ms / 1000);
    return () => { stop?.(); node.close(); };
  }, [design.rays, ms]);
  const c = CARDS[id];
  if (!isChampionCard(c)) return null;
  const { tint, rays, angle, mark } = design;
  const second = c.set === 2;
  return createPortal(<dialog ref={dialog} className="awakening afx3" data-champion={id} data-mark={design.shape}
    style={{ '--aura':tint, '--sweep':angle+'deg', '--duration':ms+'ms', '--painting':'url('+art+')' } as React.CSSProperties}
    aria-label={c.name + ' reaches three stars'} onCancel={e => { e.preventDefault(); finish(); }} onClick={finish}>
    <div className="aw-stage">
      <div className="aw-scene" aria-hidden="true"/>
      <div className="aw-focus">
        <svg className="aw-wheel" viewBox="-340 -340 680 680" aria-hidden="true">
          <g fill="none" stroke="currentColor">
            <circle r="192" strokeDasharray="1 6" strokeWidth="6"/>
            <circle r="202"/><circle r="212" strokeDasharray="28 7"/>
            <circle r="278" strokeOpacity=".34"/>
            {Array.from({length:rays},(_,i) => <g key={i} transform={`rotate(${360*i/rays}) translate(0 -201)`}>
              <path className="aw-mark" style={{ '--phase': (i % 4)*.018 } as React.CSSProperties} d={mark} strokeWidth="2" strokeLinejoin="round" fill="currentColor" fillOpacity=".15"/>
              <path d="M0-10 5 0 0 10-5 0Z" fill="#fff4b6"/>
            </g>)}
          </g>
        </svg>
        <div className="aw-window"><img src={art} alt="" fetchPriority="high"/></div>
        <div className="aw-dust" aria-hidden="true">{Array.from({length:36},(_,i) =>
          <i key={i} style={{'--bearing':i*137.5+'deg','--distance':(42+(i*17)%49)+'cqw','--lag':(i%7)*.012} as React.CSSProperties}/>)}</div>
        <div className="aw-stars" aria-hidden="true"><span>★</span><span>★</span><span>★</span></div>
      </div>
      <div className="aw-caption">
        <small>{mine ? 'Your champion' : 'Rival champion'} · Set {c.set}</small>
        <h2>{c.name}</h2><p>{c.title}</p>
        <strong>{c.ability}</strong>
      </div>
      <div className="aw-foot">
        {second && !portraitImage(id) && <small>Set 2 preview · Set 1 portrait</small>}
        <button type="button">Continue ›</button>
      </div>
    </div>
  </dialog>,document.body);
}
