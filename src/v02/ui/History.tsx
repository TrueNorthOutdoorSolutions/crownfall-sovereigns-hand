import { chapterOf, findBout } from '../campaign/side';
import { ACT_I } from '../campaign/act1';
import { STUDIO } from '../studio';
import { chapterOpen, boutOpen } from './campaign/access';
import type { Destination } from './campaign/AfterBout';
import { useDeferredRibbons } from './progress/AchievementToast';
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

// Existing history IDs encode [seed, decks, bout ID, difficulty]. Unknown
// or retired bouts remain reviewable without a link to the current campaign.
function campaignEntry(battle: Battle) {
  if (!battle.campaign) return;
  let key: unknown;
  try { key = JSON.parse(battle.id); } catch { return; }
  if (!Array.isArray(key)) return;
  const id = key[2];
  const index = chapterOf(id);
  const chapter = ACT_I.chapters[index];
  const bout = chapter && findBout(chapter, id);
  if (!bout) return;
  const profile = getProfile();
  const allowed = STUDIO || (chapterOpen(profile, index) && boutOpen(profile, chapter, bout));
  return {
    label: 'Chapter ' + chapter.numeral + ' · ' + bout.title,
    target: allowed ? { chapter: index, open: bout.id } : undefined,
  };
}

export function History({ back, rematch, briefing }: {
  back: () => void;
  rematch: (decks: Battle['decks']) => void;
  briefing: (target: Destination) => void;
}) {
  useDeferredRibbons();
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
        {visible.map(b => {
          const entry = campaignEntry(b);
          const target = entry?.target;
          return <article key={b.id} className={b.won ? 'won' : 'lost'}>
            <div className="battle-art"><BattlePortrait battle={b}/></div>
            <div className="outcome">
              <small>{b.campaign ? 'Campaign' : 'Play vs AI'}</small>
              <h3>{b.won ? 'Victory' : 'Defeat'}</h3>
              <time>{new Date(b.finished).toLocaleString(undefined, {month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})}</time>
            </div>
            <div className="pairing">
              {entry && <div className="history-bout">{entry.label}</div>}
              <b>{b.mine} <i>vs</i> {b.rival}</b>
              {b.reason !== 'Victory.' && <p>{humanize(b.reason)}</p>}
              <span>{b.rounds} {b.rounds === 1 ? 'round' : 'rounds'} · Final shards · You {b.shards[0]} / Rival {b.shards[1]}</span>
            </div>
            <div className="history-actions">
              <button className="btn gold" onClick={() => select(b)}>Review match</button>
              {target && <button className="btn" onClick={() => briefing(target)}>View bout</button>}
              {!b.campaign && !deckLock(getProfile(), b.decks[0]) && b.decks.every(id => STARTER_DECK_IDS.includes(id)) &&
                <button className="btn" onClick={() => rematch(b.decks)}>Rematch</button>}
            </div>
          </article>;
        })}
      </section>
    </div>
    {selected && <Recap outcome={selected} review={selected} close={() => select(undefined)} backLabel="Back to history"/>}
  </main>;
}
