import { VoicePreview } from '../VoicePreview';
import React, { useLayoutEffect, useRef, useState } from 'react';
import { CARDS, isChampionCard, type Card } from '../../content/cards';
import { portraitImage } from '../cardart';
import { RulesText } from '../cardview';
import { cardText } from '../text';
import { Sigil } from '../Regalia';

const cards = Object.values(CARDS).filter(c => c.set === 2 && c.kind !== 'token');
const family = (c: Card) => isChampionCard(c) ? c.family : c.kind;
const groups = ['all', 'champion', 'monster', 'guardian', 'relic', 'tactic', 'scheme', 'edict'];
const traits = (c: Card) => isChampionCard(c) ? [...c.line.origins, ...c.line.classes] : [];
const index = cards.map(c => ({ c, text: [cardText(c), family(c), ...traits(c), c.rarity,
  c.kind === 'relic' ? c.keywords?.join(' ') : '', 'swift' in c && c.swift ? 'Swift' : '',
  'shardfall' in c && c.shardfall ? 'Shardfall' : ''].join(' ').toLowerCase() }));

export function SetPreview({ back, source = 'Collection', initial = '' }: {
  back: () => void; source?: string; initial?: string;
}) {
  const [query, search] = useState(initial);
  const [group, filter] = useState('all');
  const [selected, select] = useState('');
  const results = useRef<HTMLElement>(null);
  const controls = useRef<HTMLDivElement>(null);
  const [inspecting, inspect] = useState(false);
  useLayoutEffect(() => {
    if (!inspecting) return;
    const bar = controls.current;
    if (bar?.offsetHeight) {
      if (!bar.contains(document.activeElement)) bar.querySelector('button')?.focus({ preventScroll: true });
      bar.scrollIntoView({ block: 'start' });
    }
    inspect(false);
  }, [inspecting]);
  function returnToList() {
    const button = results.current?.querySelector<HTMLButtonElement>('[aria-pressed=true]');
    button?.focus({ preventScroll: true });
    button?.scrollIntoView({ block: 'center' });
  }
  const terms = query.toLowerCase().trim().split(/\s+/);
  const matches = index.filter(row => terms.every(t => row.text.includes(t)));
  const inGroup = (g: string) => matches.filter(({ c }) => g === 'all' || family(c) === g);
  const rows = inGroup(group);
  const position = Math.max(0, rows.findIndex(r => r.c.id === selected));
  const active = rows[position]?.c;
  function openCard(i: number) {
    select(rows[i].c.id);
    inspect(true);
  }
  const reset = () => { search(''); filter('all'); select(''); };
  return <div className="screen hall archive">
    <header className="screen-top">
      <button className="btn" onClick={back}>← {source}</button>
      <h2><Sigil name="collection"/>Beneath the Arena</h2>
      <div className="spacer"/>Set 2 preview · {cards.length} cards
    </header>
    <div className="screen-body">
      <aside className="shelves">
        <input type="search" aria-label="Search Set 2" placeholder="Name, trait or ability" value={query} onChange={e => search(e.target.value)} />
        <select className="archive-type" aria-label="Card type" value={group} onChange={e => filter(e.target.value)}>
          {groups.map(g => <option key={g} value={g}>{g === 'all' ? 'All cards' : g[0].toUpperCase() + g.slice(1) + 's'} ({inGroup(g).length})</option>)}
        </select>
        <h3>Card type</h3>
        {groups.map(g => <button key={g} className={'chip' + (group === g ? ' on' : '')} aria-pressed={group === g} onClick={() => filter(g)}>
          {g === 'all' ? 'All cards' : g + 's'}<span>{inGroup(g).length}</span>
        </button>)}
        <button className="clear-shelf" onClick={reset}>Reset filters</button>
        <p>Clear Chapters IV and V to unlock both decks in Play vs AI. Set 2 cards aren’t in packs yet.</p>
      </aside>
      <section ref={results} className="archive-list" key={group + query} aria-label="Set 2 results">
        {!rows.length && <p>No matches. Try a shorter search or reset the filters.</p>}
        {rows.map(({ c }, i) => <button key={c.id} aria-pressed={c === active} onClick={() => openCard(i)}>
          <i>{c.kind === 'ascension' && '↑'}{c.cost}</i><b>{c.name}</b>
          <span>{family(c) === 'champion' && isChampionCard(c) ? '★'.repeat(c.star) : family(c)}</span>
        </button>)}
      </section>
      {active && <div className="archive-detail">
        <div ref={controls} className="archive-controls">
          <button onClick={returnToList}>↑ Results</button>
          <span>{position + 1} / {rows.length}</span>
          <button aria-label="Previous card" disabled={!position} onClick={() => openCard(position - 1)}>←</button>
          <button aria-label="Next card" disabled={position === rows.length - 1} onClick={() => openCard(position + 1)}>→</button>
        </div>
        <Detail key={active.id} c={active}/>
      </div>}
    </div>
  </div>;
}

function Detail({ c }: { c: Card }) {
  const unit = isChampionCard(c);
  const relic = c.kind === 'relic';
  const portrait = unit && c.family === 'champion' ? portraitImage(c.canonId + (c.star === 1 ? '' : '-' + c.star)) : c.kind === 'edict' ? portraitImage(c.host) : null;
  return <article aria-live="polite">
    <div className="archive-art" style={portrait ? { backgroundImage: 'url(' + portrait + ')' } : undefined}>
      {!portrait && <Sigil name={unit ? 'battle' : 'codex'}/>}
      <small>{portrait ? 'Set 1 portrait · Set 2 art pending' : 'Preview · Art in progress'}</small>
    </div>
    <section>
      <small>{family(c)} · {c.rarity} {unit && c.family === 'champion' && '★'.repeat(c.star)}</small>
      <h2>{c.name}</h2>
      <VoicePreview ids={[c.id]}/>
      {unit && c.family === 'champion' && <div>{c.title} · {traits(c).join(' · ')}</div>}
      <div className="archive-values">
        <b>{c.kind === 'ascension' ? 'Ascend' : 'Cost'} {c.cost}</b>
        {(unit || relic) && <>
          {c.might !== undefined && <b>Might {relic && '+'}{c.might}</b>}
          {c.guard !== undefined && <b>Guard {relic && '+'}{c.guard}</b>}
        </>}
      </div>
      {(unit || relic) && <strong>{c.keywords?.join(' · ')}</strong>}
      {unit && c.ability && <strong>{c.ability}</strong>}
      {'swift' in c && c.swift && <strong>Swift</strong>}
      {'shardfall' in c && c.shardfall && <strong>Shardfall</strong>}
      <RulesText text={c.text ?? ''}/>
      {unit && (c.line.epithetProposed || c.line.abilityProposed) && <footer>PROPOSED · {[c.line.epithetProposed && 'Title', c.line.abilityProposed && 'Ability name'].filter(Boolean).join(' · ')}</footer>}
    </section>
  </article>;
}
