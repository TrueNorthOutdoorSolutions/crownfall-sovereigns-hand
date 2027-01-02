import React from 'react';
import { ALL_LINES, CARDS, DECKS, STARTER_DECK_IDS } from '../../content/cards';
import { useProgress, type Stats } from '../../progress/stats';
import { copiesOfCard, useProfile } from '../../economy/profile';
import { deckLock } from '../../economy/unlocks';
import { saveKey } from '../../studio';
import { portraitImage } from '../cardart';
import './mastery.css';

const key = saveKey('mastery-focus');
const roster = ALL_LINES.filter(l => (l.set ?? 1) === 1 && (l.family ?? 'champion') === 'champion').map(l => l.canonId);
export function focusId() {
  try {
    const id = localStorage.getItem(key);
    return id && roster.includes(id) ? id : undefined;
  } catch { return undefined; }
}

export function recordFor(stats: Stats, id: string) {
  const played = !!stats.set.champions_played?.includes(id);
  const wins = stats.sum['wins_with.' + id] ?? 0;
  const awakened = stats.sum['awaken.' + id] ?? 0;
  const marks = [played, wins > 0, awakened > 0];
  const count = marks.filter(Boolean).length;
  const next = !played ? 'Deploy in a match' : !wins ? 'Win after deploying' : !awakened ? 'Reach three stars' : 'Mastered';
  return { played, wins, awakened, count, complete: count === 3, next, marks };
}

export function MasteryBanner({ pick }: { pick: (id: string) => void }) {
  const { stats } = useProgress();
  const records = roster.map(id => ({ id, ...recordFor(stats,id) }));
  const total = records.filter(r => r.complete).length;
  const focus = focusId();
  const profile = useProfile();
  const ready = roster.filter(id => starters(id).some(s => s.full && !deckLock(profile,s.deck)));
  function suggested() {
    return records.filter(r => !r.complete && ready.includes(r.id)).sort((a,b) => b.count-a.count)[0]?.id;
  }
  const id = focus ?? suggested() ?? records.find(r => !r.complete)?.id ?? roster[0];
  return <button className="master-banner" onClick={() => pick(id)}>
    <img src={portraitImage(id+'-3')} alt=""/>
    <span><small>{focus ? 'Tracking' : total === roster.length ? 'All mastered' : 'Suggested goal'}</small>
      <strong>{CARDS[id].name}</strong>{recordFor(stats,id).next}</span>
    <span><small>Champion mastery</small><strong>{total} / {roster.length}</strong>
      <progress aria-label="Champions mastered" max={roster.length} value={total}/></span>
  </button>;
}

// A champion in the main deck may have neither higher form in the Ascension pile.
function starters(id: string) {
  return STARTER_DECK_IDS.flatMap(deck => {
    const d = DECKS[deck];
    const base = d.main.find(([card]) => CARDS[card].name === CARDS[id].name)?.[0];
    if (!base) return [];
    return [{ deck, full: ['-2','-3'].every(s => d.ascension.includes(base+s)) }];
  });
}

export type Routes = { choose: (deck: string) => void; build: (id: string) => void };
export function MasteryRoutes({ id, choose, build }: Routes & { id: string }) {
  const profile = useProfile();
  const [tracked, track] = React.useState(focusId);
  const [error, fail] = React.useState(false);
  const routes = starters(id).sort((a,b) => Number(b.full)-Number(a.full));
  const missing = ['', '-2', '-3'].flatMap((suffix,i) => copiesOfCard(profile,id+suffix) ? [] : ['★'.repeat(i+1)]);
  function toggle() {
    const next = tracked === id ? undefined : id;
    try { localStorage.setItem(key,next ?? ''); track(next); fail(false); }
    catch { fail(true); }
  }
  return <div className="master-routes">
    <button className="chip" aria-pressed={tracked===id} onClick={toggle}>{tracked===id ? 'Stop tracking' : 'Track champion'}</button>
    {error && <span role="status">Couldn’t save on this device.</span>}
    {routes.map(({deck,full}) => <button key={deck} className="btn" onClick={() => choose(deck)}>
      {DECKS[deck].name}<small>{full ? 'All three stars' : 'One star only'} · {deckLock(profile,deck) || 'Choose deck ›'}</small>
    </button>)}
    {missing.length ? <span>Set 1 forms to collect · {missing.join(' / ')}</span> :
      <button className="btn gold" onClick={() => build(id)}>Build a deck<small>Start with all three Set 1 forms</small></button>}
  </div>;
}

export function MasteryResults({ before }: { before: Stats }) {
  const { stats } = useProgress();
  const focus = focusId();
  const gains = roster.flatMap(id => {
    const old = recordFor(before,id);
    const now = recordFor(stats,id);
    if (old.count === now.count) return [];
    const labels = ['Deployed','First win','Three stars'].filter((_,i) => now.marks[i] && !old.marks[i]);
    return [{id, ...now, labels}];
  }).sort((a,b) => b.count-a.count);
  if (!focus && !gains.length) return null;
  return <details className="master-results">
    <summary>{gains.some(g => g.complete) ? 'Mastered · '+gains.filter(g => g.complete).map(g => CARDS[g.id].name).join(', ') :
      gains.length ? 'Champion progress · '+gains.length : CARDS[focus!].name+' · '+recordFor(stats,focus!).next}</summary>
    {focus && <p>Tracking {CARDS[focus].name} · {recordFor(stats,focus).next}</p>}
    {gains.map(g => <div key={g.id}><img src={portraitImage(g.id)} alt=""/>
      <span><b>{CARDS[g.id].name}</b> · {g.count}/3<br/>{g.labels.join(' · ')}</span></div>)}
  </details>;
}
