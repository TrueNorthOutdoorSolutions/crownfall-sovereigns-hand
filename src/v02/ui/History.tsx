import { getProfile } from '../economy/profile';
import { deckLock } from '../economy/unlocks';
import React, { useState } from 'react';
import { CARDS, isChampionCard, STARTER_DECK_IDS } from '../content/cards';
import { limit, readBattles, type Battle } from './battleHistory';
import { Recap } from './MatchReview';
import { Sigil } from './Regalia';
import { humanize } from './text';

import { artUrl } from './cardview';
import { portraitImage } from './cardart';

function BattlePortrait({ battle }: { battle: Battle }) {
  const entry = battle.log.find(e => e.player === 0 && e.kind === 'play' && e.card &&
    Object.hasOwn(CARDS, e.card) && isChampionCard(CARDS[e.card]));
  const card = entry?.card && CARDS[entry.card];
  const src = card && isChampionCard(card) && (portraitImage(card.id) ?? artUrl(card.canonId, card.star));
  return src ? <img src={src} alt=""/> : <Sigil name="battle"/>;
}

export function History({ back, rematch }: { back: () => void; rematch: (decks: Battle['decks']) => void }) {
  const [games] = useState(readBattles);
  const [selected, select] = useState<Battle>();
  const [mode, setMode] = useState('All');
  const visible = games.filter(b => mode === 'All' || b.campaign === (mode === 'Campaign'));
  const wins = visible.filter(b => b.won).length;
  return <main className="screen hall history">
    <header className="screen-top">
      <button className="btn" onClick={back}>← Home</button>
      <h2><Sigil name="history"/>Match history</h2>
    </header>
    <div className="screen-body">
      <section className="ledger">
        <p>Last {limit} matches on this device · Training and assisted games are excluded.</p>
        <nav aria-label="Match type">
          {['All','Play vs AI','Campaign'].map(m =>
            <button className={'chip' + (m === mode ? ' on' : '')} aria-pressed={m === mode} key={m} onClick={() => setMode(m)}>{m}</button>)}
          {!!visible.length && <strong>{wins} won · {visible.length - wins} lost</strong>}
        </nav>
        {!visible.length && <article className="empty-history">
          <Sigil name="battle"/>
          <h3>No matches yet</h3>
          <p>Finish {mode === 'All' ? 'an AI match or campaign bout' : mode === 'Campaign' ? 'a campaign bout' : 'an AI match'} to review every round here.</p>
        </article>}
        {visible.map(b => <article key={b.id} className={b.won ? 'won' : 'lost'}>
          <div className="battle-art"><BattlePortrait battle={b}/></div>
          <div className="outcome">
            <small>{b.campaign ? 'Campaign' : 'Play vs AI'}</small>
            <h3>{b.won ? 'Victory' : 'Defeat'}</h3>
            <time>{new Date(b.finished).toLocaleString(undefined, {month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})}</time>
          </div>
          <div className="pairing">
            <b>{b.mine} <i>vs</i> {b.rival}</b>
            <p>{humanize(b.reason)}</p>
            <span>{b.rounds} {b.rounds === 1 ? 'round' : 'rounds'} · Final shards · You {b.shards[0]} / Rival {b.shards[1]}</span>
          </div>
          <div className="history-actions">
            <button className="btn gold" onClick={() => select(b)}>Review match</button>
            {!b.campaign && !deckLock(getProfile(), b.decks[0]) && b.decks.every(id => STARTER_DECK_IDS.includes(id)) &&
              <button className="btn" onClick={() => rematch(b.decks)}>Rematch</button>}
          </div>
        </article>)}
      </section>
    </div>
    {selected && <Recap review={selected} close={() => select(undefined)} backLabel="Back to history"/>}
  </main>;
}
