import { VoicePreview } from '../VoicePreview';
import React, { useState } from 'react';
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
  const terms = query.toLowerCase().trim().split(/\s+/);
  const matches = index.filter(row => terms.every(t => row.text.includes(t)));
  const inGroup = (g: string) => matches.filter(({ c }) => g === 'all' || family(c) === g);
  const rows = inGroup(group);
  const active = (rows.find(r => r.c.id === selected) ?? rows[0])?.c;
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
        <h3>Card type</h3>
        {groups.map(g => <button key={g} className={'chip' + (group === g ? ' on' : '')} aria-pressed={group === g} onClick={() => filter(g)}>
          {g === 'all' ? 'All cards' : g + 's'}<span>{inGroup(g).length}</span>
        </button>)}
        <button className="clear-shelf" onClick={reset}>Reset filters</button>
        <p>Clear Chapters IV and V to unlock both decks in Play vs AI. Set 2 cards aren’t in packs yet.</p>
      </aside>
      <section className="archive-list" key={group + query} aria-label="Set 2 results">
        {!rows.length && <p>No matches. Try a shorter search or reset the filters.</p>}
        {rows.map(({ c }) => <button key={c.id} aria-pressed={c === active} onClick={() => select(c.id)}>
          <i>{c.kind === 'ascension' && '↑'}{c.cost}</i><b>{c.name}</b>
          <span>{family(c) === 'champion' && isChampionCard(c) ? '★'.repeat(c.star) : family(c)}</span>
        </button>)}
      </section>
      {active && <Detail key={active.id} c={active}/>}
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
