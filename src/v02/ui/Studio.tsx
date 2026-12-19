import React, { useState } from 'react';
import { CARDS } from '../content/cards';
import { FINISH_NAMES, type Finish } from '../economy/odds';
import { openPack, rng, type Pack } from '../economy/packs';
import { PRINTINGS } from './cardart';
import { FoilCard } from './collect/FoilCard';
import { Opening } from './collect/Opening';

export function Studio({ campaign, home }: { campaign: () => void; home: () => void }) {
  const [kind, group] = useState('omega');
  const [query, search] = useState('');
  const [selected, select] = useState('S1-OM10');
  const [finish, polish] = useState<Finish>('normal');
  const [packs, play] = useState<Pack[]>();
  const cards = PRINTINGS.filter(p => p.kind === kind &&
    (CARDS[p.cardId].name + ' ' + p.no).toLowerCase().includes(query.trim().toLowerCase()));
  const card = cards.find(p => p.id === selected) ?? cards[0];
  const foil = kind === 'masterwork' || kind === 'omega' ? 'gilded' : finish;
  function test() {
    const pack = openPack(rng(crypto.getRandomValues(new Uint32Array(1))[0]));
    pack[0] = { printing: card.id, finish: foil, slot: 'hero' };
    play([pack]);
  }
  if (packs) return <Opening sandbox packs={packs} onLeave={() => play(undefined)}/>;
  return <div className="screen hall rehearsal">
    <header className="screen-top"><button className="btn" onClick={home}>Sandbox home</button>
      <h2>Developer studio</h2><div className="spacer"/>
      <button className="btn gold" onClick={campaign}>Explore all chapters</button></header>
    <div className="screen-body"><section>
      <small>Private sandbox · separate save</small><h2>Pack rehearsal</h2>
      <p>Choose the first card. The rest of the pack is random. No Valor is spent and no cards are added.</p>
      <label>Edition<select value={kind} onChange={e => { group(e.target.value); search(''); }}>
        <option value="base">Set 1</option><option value="alt">Alternate Art</option>
        <option value="masterwork">Masterwork</option><option value="omega">Omega</option></select></label>
      <label>Search<input type="search" value={query} placeholder="Name or number" onChange={e => search(e.target.value)}/></label>
      <label>Card<select disabled={!card} value={card?.id ?? ''} onChange={e => select(e.target.value)}>
        {!card && <option value="">No matches</option>}
        {cards.map(p => <option key={p.id} value={p.id}>{p.no} · {CARDS[p.cardId].name}</option>)}</select></label>
      <label>Finish<select disabled={kind === 'omega' || kind === 'masterwork'} value={foil} onChange={e => polish(e.target.value as Finish)}>
        {Object.entries(FINISH_NAMES).map(([f,n]) => <option key={f} value={f}>{n}</option>)}</select></label>
      <button disabled={!card} className="btn gold" onClick={test}>Test pack opening</button>
    </section>{card && <FoilCard printing={card.id} finish={foil} width={375}/>}</div>
  </div>;
}
