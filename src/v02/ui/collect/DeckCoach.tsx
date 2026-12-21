import { PrintedImage } from '../PrintedImage';
import { CardReader } from '../CardReader';
import React, { useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { CARDS, isChampionCard } from '../../content/cards';
import { ASCENSION_MAX, DECK_SIZE } from '../../economy/decks';
import type { SavedDeck } from '../../economy/profile';
import { basePrinting, imgUrl, portraitImage } from '../cardart';
import { breakdown, opening, plan, styles, type Style } from './deckPlan';
import './coach.css';

type Inspect = (ids: string[], index: number) => void;
function Hand({ draft, inspect }: { draft: SavedDeck; inspect: Inspect }) {
  const [second, setSecond] = useState(false);
  const [hand, setHand] = useState<string[]>([]);
  const { cards, draws, chance } = opening(draft,second);
  function deal() {
    // Sample without replacement, setting the five hidden Crown shards aside first.
    const draw = () => cards.splice(Math.floor(Math.random()*cards.length),1)[0];
    for (let i=0;i<5;i++) draw();
    setHand(Array.from({length: draws},draw));
  }
  return <section className="coach-hand">
    <h3>Practice hand</h3>
    <div className="coach-options">{[false,true].map(turn =>
      <button key={Number(turn)} aria-pressed={turn===second} onClick={() => {setSecond(turn);setHand([]);}}>
        {turn ? 'Second · 6 cards' : 'First · 5 cards'}</button>)}</div>
    <p><b>{chance}%</b> chance to open with a champion costing {second ? '2 Command or less' : '1 Command or less'} before a redraw.</p>
    <button onClick={deal}>{hand.length ? 'Deal again' : 'Deal practice hand'}</button>
    <div className="coach-draw" aria-live="polite">{hand.map((id,i) => <button key={i} onClick={() => inspect(hand,i)}><PrintedImage id={id} src={imgUrl(basePrinting(id)!)} alt={CARDS[id].name}/></button>)}</div>
  </section>;
}

function Added({ cards, inspect }: { cards: string[]; inspect: Inspect }) {
  const ids = [...new Set(cards)];
  return <div className="coach-cards">{ids.map((id,i) => {
    const c = CARDS[id];
    return <button key={id} onClick={() => inspect(ids,i)}>
      <img src={portraitImage(id)} alt=""/>
      <span>{c.name}<small>{isChampionCard(c) ? '★'.repeat(c.star) : c.kind} · {c.cost} Command</small></span>
      <b>×{cards.filter(k => k===id).length}</b>
    </button>;
  })}</div>;
}

export function DeckCoach({ deck, owned, close, apply }: {
  deck: SavedDeck; owned: (id:string) => number; close: () => void; apply: (draft:SavedDeck) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [reading, read] = useState<{ids:string[]; index:number}>();
  const inspect: Inspect = (ids,index) => read({ids,index});
  const [style, setStyle] = useState<Style>('Balanced');
  const { draft, check, additions, forms } = plan(deck,owned,style);
  const { curve, champions, tactics, schemes } = breakdown(draft);
  const count = additions.length + forms.length;
  const needsMain = deck.main.reduce((n,[,copies]) => n+copies,0) < DECK_SIZE;
  const hero = draft.main.find(([id]) => CARDS[id].kind==='champion')?.[0];
  useLayoutEffect(() => {
    const node = dialog.current!;
    node.showModal();
    return () => node.close();
  }, []);
  return createPortal(<dialog className="deck-coach" aria-label="Deck coach" ref={dialog}
    onCancel={e => {e.preventDefault();close();}}>
    <header>{hero && <img alt="" src={portraitImage(hero+'-3')}/>}
      <div><small>Deck coach</small><h2>{deck.name || 'New deck'}</h2></div>
      <button onClick={close}>Back</button>
    </header>
    <div className="coach-scroll">
      {needsMain && <>
        <div className="coach-options">{(Object.keys(styles) as Style[]).map(s =>
          <button key={s} aria-pressed={s===style} onClick={() => setStyle(s)}>{s}</button>)}</div>
        <p>{{Balanced:'Aim for a mix of early and late champions.',Swift:'Favor champions that cost less Command.',Heavy:'Favor more costly champions for later rounds.'}[style]} Keeps your picks and adds only cards you own. With fewer cards, styles can give the same result.</p>
      </>}
      <div className="coach-body">
        <section>
          <h3>Command cost</h3>
          <div className="coach-bars">{curve.map((n,i) => <div key={i}>
            <b>{n}</b><i style={{height: 65*n/Math.max(1,...curve)}}/><small>{['0–1','2','3','4','5+'][i]}</small>
          </div>)}</div>
          <p>{champions} champions · {tactics} Tactics · {schemes} Schemes
            {draft.main.some(([id]) => CARDS[id].kind === 'edict') && ' · Edict included'}</p>
          {check.ok && <Hand inspect={inspect} key={style} draft={draft}/>}
        </section>
        <section aria-live="polite">
          {check.errors.map(e => <p className="coach-error" key={e}>{e}</p>)}
          {check.warnings.map(e => <p key={e}>{e}</p>)}
          {!check.ok && <p>Review the draft and your available copies. You can still edit by hand.</p>}
          {check.ok && !count && <p>Your deck is legal. Try a practice hand to see how it opens.</p>}
          {check.ok && !!count && <>
            {!!additions.length && <><h3>Add to deck · {additions.length}</h3><Added inspect={inspect} cards={additions}/></>}
            {!!forms.length && <><h3>Add to Ascension Pile · {forms.length}</h3><Added inspect={inspect} cards={forms}/></>}
          </>}
        </section>
      </div>
    </div>
    {reading && <CardReader id={reading.ids[reading.index]} closeLabel="Back to coach" onClose={() => read(undefined)}
      browse={{index:reading.index, length:reading.ids.length, label:'Deck coach', select:index => inspect(reading.ids,index)}}/>}
    <footer><span>Deck {check.mainCount}/{DECK_SIZE} · Ascension {check.ascCount}/{ASCENSION_MAX}</span>
      {check.ok && !!count ? <button className="coach-apply" onClick={() => apply(draft)}>Add {count} cards</button> :
        <button onClick={close}>Return to deck</button>}</footer>
  </dialog>,document.body);
}
