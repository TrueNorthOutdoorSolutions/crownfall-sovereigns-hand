import { DeckCoach } from './DeckCoach';
import { useDeferredRibbons } from '../progress/AchievementToast';
import { STUDIO } from '../../studio';
import { CardReader } from '../CardReader';
import { deckLock } from '../../economy/unlocks';
import { useConfirm } from '../Confirm';
import { Sigil } from '../Regalia';
import React, { useMemo, useState } from 'react';
import { CARDS, DECKS, STARTER_DECK_IDS, isChampionCard, isEdictCard } from '../../content/cards';
import type { Rarity } from '../../content/printings';
import { ASCENSION_MAX, ASCENSION_COPIES, MAX_COPIES, DECK_SIZE, checkDeck, fromStarter, registerDeck } from '../../economy/decks';
import { RARITIES, RARITY_NAMES } from '../../economy/odds';
import { copiesOfCard, deleteDeck, saveDeck, useProfile } from '../../economy/profile';
import type { SavedDeck } from '../../economy/profile';
import { portraitImage, PRINTINGS } from '../cardart';
import { FoilCard } from './FoilCard';
import { Wallet } from './Shop';

const BASE = PRINTINGS.filter((p) => p.kind === 'base');
type Kind = 'champion' | 'ascension' | 'spell' | 'edict';
const kindOf = (id: string): Kind => { const c = CARDS[id]; return isChampionCard(c) ? (c.kind === 'ascension' ? 'ascension' : 'champion') : isEdictCard(c) ? 'edict' : 'spell'; };
const KIND_NAMES: Record<Kind, string> = { champion: '★ Champions', ascension: '★★ / ★★★ Ascension', spell: 'Tactics & Schemes', edict: 'Edicts' };
const label = (id: string) => { const c = CARDS[id]; return isChampionCard(c) ? `${c.name} ${'★'.repeat(c.star)}` : c.name; };
const costOf = (id: string) => (CARDS[id] as { cost: number }).cost;
const newId = () => Math.random().toString(36).slice(2, 10);
const OPPONENTS = STARTER_DECK_IDS.filter((d) => (DECKS[d].set ?? 1) === 1);

export function Decks({ onBack, onPlay, champion }: { champion?: string; onBack: () => void; onPlay: (deckId: string, opponent: string) => void }) {
  useDeferredRibbons();
  const profile = useProfile();
  const ask = useConfirm();
  const [edit, setEdit] = useState<SavedDeck | null>(() => {
    if (!champion) return null;
    const ascension = [champion+'-2',champion+'-3'];
    if (![champion,...ascension].every(id => copiesOfCard(profile,id) > 0)) return null;
    return { id:newId(), name:CARDS[champion].name, main:[[champion,1]], ascension, updated:Date.now() };
  });
  const original = React.useRef<SavedDeck | null>(edit);
  const [coach, setCoach] = useState(false);
  const [undo, setUndo] = useState<SavedDeck>();
  const [listView, showList] = useState(false);
  const openDeck = (deck: SavedDeck) => {
    setUndo(undefined);
    original.current = deck;
    showList(false);
    setKind('all');
    setSearch('');
    setRarity('all');
    setSource(playtest ? 'all' : 'owned');
    setEdit(deck);
  };
  const [kind, setKind] = useState<Kind | 'all'>('all');
  const [source, setSource] = useState<'owned' | 'recent' | 'all'>('owned');
  const [reading, inspect] = useState<string>();
  const [rarity, setRarity] = useState<Rarity | 'all'>('all');
  const [search, setSearch] = useState('');
  const [playtest, setPlaytest] = useState(false);
  const [opp, setOpp] = useState(OPPONENTS[1] ?? OPPONENTS[0]);
  const inventory = useMemo(() => {
    const counts = new Map<string, number>();
    const recent = new Set<string>();
    for (const p of PRINTINGS) {
      if (profile.recent?.[p.id]) recent.add(p.cardId);
      if (!counts.has(p.cardId)) counts.set(p.cardId, copiesOfCard(profile, p.cardId));
    }
    return { counts, recent };
  }, [profile]);
  const owned = (id: string) => playtest ? 99 : inventory.counts.get(id) ?? 0;

  const pool = useMemo(() => BASE.filter(p => kind === 'all' || kindOf(p.cardId) === kind)
    .filter(p => source === 'recent' ? inventory.recent.has(p.cardId) : source === 'all' || (inventory.counts.get(p.cardId) ?? 0) > 0)
    .filter((p) => rarity === 'all' || p.rarity === rarity)
    .filter((p) => !search || CARDS[p.cardId].name.toLowerCase().includes(search.toLowerCase())), [kind, rarity, search, source, inventory]);

  if (!edit) {
    return (
      <div className="screen hall hall-decks">
        <div className="screen-top"><button type="button" className="btn" onClick={onBack}>← Menu</button><h2><Sigil name="decks"/>Decks</h2><div className="spacer" /><Wallet /></div>
        <div className="screen-body">
          <div className="section-h" style={{ marginTop: 0 }}>Your decks</div>
          <div className="decklist">
            {profile.decks.length === 0 && <p className="note">No decks yet. Start from a starter deck or an empty list.</p>}
            {profile.decks.map((d) => {
              const chk = checkDeck(d.main, d.ascension);
              const own = checkDeck(d.main, d.ascension, owned);
              return (
                <div className="deckrow" key={d.id}>
                  <b>{d.name}</b><span className="note">{chk.mainCount}/{DECK_SIZE} cards · {chk.ascCount}/{ASCENSION_MAX} Ascension · {!chk.ok ? `${chk.errors.length} rule problem${chk.errors.length === 1 ? '' : 's'}` : own.ok ? 'ready to play' : 'missing cards · edit to review'}</span>
                  <div className="spacer" />
                  <button type="button" className="btn gold" disabled={!own.ok} onClick={() => onPlay(registerDeck(d), opp)}>Play vs {DECKS[opp].name}</button>
                  <button type="button" className="btn" onClick={() => openDeck(d)}>Edit</button>
                  <button type="button" className="btn" onClick={() => ask({
                    title: 'Delete deck?', detail: `Remove “${d.name}” from this device? The cards stay in your collection.`,
                    cancel: 'Keep deck', accept: 'Delete deck', proceed: () => deleteDeck(d.id),
                  })}>Delete</button>
                </div>
              );
            })}
          </div>
          <div className="coll-filters rival-choice" role="group" aria-label="Choose your AI opponent">
            <b>Choose your AI opponent</b>
            {OPPONENTS.map((o) => <button type="button" key={o} aria-pressed={opp === o} className={`chip ${opp === o ? 'on' : ''}`} onClick={() => setOpp(o)}>{opp === o && '✓ '}{DECKS[o].name}</button>)}
          </div>
          <div className="section-h">New deck</div>
          <div className="coll-filters">
            <button type="button" className="build-from blank" onClick={() => openDeck({ id: newId(), name: 'New deck', main: [], ascension: [], updated: Date.now() })}><Sigil name="decks"/>Empty deck</button>
            {OPPONENTS.map((o) => <button type="button" key={o} className="build-from" disabled={!!deckLock(profile, o)} onClick={() => openDeck(fromStarter(o, newId()))}>
                <img alt="" src={portraitImage(DECKS[o].main.find(([id]) => isChampionCard(CARDS[id]))?.[0] ?? '')}/>
                <span>{deckLock(profile, o) || 'Start from'}<b>{DECKS[o].name}</b></span>
              </button>)}
          </div>
        </div>
      </div>
    );
  }

  const chk = checkDeck(edit.main, edit.ascension, playtest ? undefined : owned);
  const inMain = (id: string) => edit.main.find(([c]) => c === id)?.[1] ?? 0;
  const inPile = (id: string) => edit.ascension.filter((c) => c === id).length;
  const canAdd = (id: string) => {
    const asc = kindOf(id) === 'ascension';
    const used = asc ? inPile(id) : inMain(id);
    return used < owned(id) && used < (asc ? ASCENSION_COPIES : MAX_COPIES);
  };
  const add = (id: string) => {
    if (!canAdd(id)) return;
    setUndo(undefined);
    if (kindOf(id) === 'ascension') setEdit({ ...edit, ascension: [...edit.ascension, id] });
    else setEdit({ ...edit, main: inMain(id) ? edit.main.map(([c, n]) => [c, c === id ? n + 1 : n] as [string, number]) : [...edit.main, [id, 1]] });
  };
  const remove = (id: string) => {
    setUndo(undefined);
    if (kindOf(id) === 'ascension') { const i = edit.ascension.lastIndexOf(id); setEdit({ ...edit, ascension: edit.ascension.filter((_, j) => j !== i) }); }
    else setEdit({ ...edit, main: edit.main.map(([c, n]) => [c, c === id ? n - 1 : n] as [string, number]).filter(([, n]) => n > 0) });
  };
  const groups: Kind[] = ['champion', 'spell', 'edict'];
  const sorted = (ids: [string, number][]) => [...ids].sort((a, b) => costOf(a[0]) - costOf(b[0]) || label(a[0]).localeCompare(label(b[0])));
  const pile = Object.entries(edit.ascension.reduce<Record<string, number>>((m, id) => ({ ...m, [id]: (m[id] ?? 0) + 1 }), {})) as [string, number][];

  return (
    <div className="screen hall hall-decks editing">
      <div className="screen-top">
        <button type="button" className="btn" onClick={() => {
          if (JSON.stringify(edit) === JSON.stringify(original.current)) setEdit(null);
          else ask({ title: 'Discard changes?', detail: `Your changes to “${edit.name}” have not been saved.`,
            cancel: 'Keep editing', accept: 'Discard changes', proceed: () => setEdit(null) });
        }}>← Decks</button>
        <input className="deckname" value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} aria-label="Deck name" maxLength={40} />
        <div className="spacer" />
        {STUDIO && <label className="note" style={{ display: 'flex', gap: 6, alignItems: 'center' }} title="Build with every Set 1 card, owned or not, for playtesting">
          <input type="checkbox" checked={playtest} onChange={(e) => { setPlaytest(e.target.checked); setSource(e.target.checked ? 'all' : 'owned'); }} /> Playtest: all cards
        </label>}
        <button type="button" className="btn" onClick={() => setCoach(true)}>Deck coach</button>
        <button type="button" className="btn gold" onClick={() => { saveDeck(edit); setEdit(null); }}>Save deck</button>
      </div>
      {coach && <DeckCoach deck={edit} owned={id => inventory.counts.get(id) ?? 0}
        close={() => setCoach(false)} apply={draft => {
          setUndo(edit);
          setEdit(draft);
          showList(true);
          setCoach(false);
        }}/>}
      {undo && <div className="coach-undo" role="status">Cards added to draft
        <button className="chip" onClick={() => { setEdit({ ...undo, name:edit.name }); setUndo(undefined); }}>Undo additions</button>
      </div>}
      <nav className="deck-switch" aria-label="Deck builder">
        <button aria-pressed={!listView} onClick={() => showList(false)}>Cards</button>
        <button aria-pressed={listView} onClick={() => showList(true)}>Deck {chk.mainCount}/{DECK_SIZE} · Ascension {chk.ascCount}/{ASCENSION_MAX}</button>
      </nav>
      <div className={'builder ' + (listView ? 'list-view' : 'cards-view')}>
        <div className="pool">
          <div className="pool-tabs" role="group" aria-label="Card pool">
            {(['owned', 'recent', 'all'] as const).map(k =>
              <button key={k} aria-pressed={source === k} disabled={k === 'recent' && !profile.recent}
                onClick={() => { setSource(k); setKind('all'); setSearch(''); setRarity('all'); }}>
                {k === 'owned' ? 'My cards' : k === 'recent' ? 'Last opening' : 'Browse set'}
              </button>)}
            <span aria-live="polite">{pool.length} cards</span>
          </div>
          <div className="coll-filters">
            <button type="button" className={'chip ' + (kind === 'all' ? 'on' : '')} onClick={() => setKind('all')}>All types</button>
            {(Object.keys(KIND_NAMES) as Kind[]).map((k) => <button type="button" key={k} className={`chip ${kind === k ? 'on' : ''}`} onClick={() => setKind(k)}>{KIND_NAMES[k]}</button>)}
            <select className="cx-select" aria-label="Card rarity" value={rarity} onChange={e => setRarity(e.target.value as Rarity | 'all')}>
              <option value="all">All rarities</option>
              {RARITIES.map(r => <option key={r} value={r}>{RARITY_NAMES[r]}</option>)}
            </select>
            <input type="search" className="search" placeholder="Search name" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search cards" />
          </div>
          {!pool.length && <p className="note">No cards match. Select My cards to clear filters.</p>}
          <div className="pool-grid">
            {pool.map((p) => {
              const have = owned(p.cardId), used = kindOf(p.cardId) === 'ascension' ? inPile(p.cardId) : inMain(p.cardId);
              return (
                <div key={p.id} className={`coll-item ${have ? '' : 'missing'}`}>
                  <FoilCard lazy printing={p.id} width={150} onClick={() => inspect(p.cardId)} />
                  <div className="pool-actions">
                    <button aria-label={'Remove from deck ' + label(p.cardId)} disabled={!used} onClick={() => remove(p.cardId)}>−</button>
                    <span>{used} in deck{!playtest && <small>{have} owned</small>}</span>
                    <button aria-label={'Add to deck ' + label(p.cardId)} disabled={!canAdd(p.cardId)} onClick={() => add(p.cardId)}>+</button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
        {reading && <CardReader id={reading} onClose={() => inspect(undefined)} closeLabel="Back to deck" />}
        <div className="decklist-panel">
          <div className="deck-state" role="status">{chk.ok ? 'Ready to play' : 'Draft · ' + chk.errors.length + (chk.errors.length === 1 ? ' issue' : ' issues')}</div>
          <div className={`counts ${chk.mainCount === DECK_SIZE ? 'good' : ''}`}>Deck {chk.mainCount}/{DECK_SIZE}</div>
          {groups.map((g) => {
            const rows = sorted(edit.main.filter(([id]) => kindOf(id) === g));
            if (!rows.length) return null;
            return (
              <div key={g}><div className="grp">{KIND_NAMES[g]} ({rows.reduce((n, [, c]) => n + c, 0)})</div>
                {rows.map(([id, n]) => <div className={'row' + (owned(id) < n ? ' short-copy' : '')} key={id}><span className="cost">{costOf(id)}</span><span className="nm">{label(id)}</span><span>{owned(id) < n ? owned(id) + '/' + n : '×' + n}</span><button type="button" className="mini" onClick={() => remove(id)} aria-label={`Remove ${label(id)}`}>−</button><button type="button" className="mini" onClick={() => add(id)} aria-label={`Add ${label(id)}`} disabled={!canAdd(id)}>+</button></div>)}
              </div>
            );
          })}
          <div className={`counts ${chk.ascCount ? 'good' : ''}`} style={{ marginTop: 10 }}>Ascension Pile {chk.ascCount}/{ASCENSION_MAX}</div>
          {pile.map(([id, n]) => <div className={'row' + (owned(id) < n ? ' short-copy' : '')} key={id}><span className="cost">↑{costOf(id)}</span><span className="nm">{label(id)}</span><span>{owned(id) < n ? owned(id) + '/' + n : '×' + n}</span><button type="button" className="mini" onClick={() => remove(id)} aria-label={`Remove ${label(id)}`}>−</button></div>)}
          <div className="checks">
            {chk.errors.map((e) => <div key={e} className="err">✕ {e}</div>)}
            {chk.warnings.map((w) => <div key={w} className="warn">! {w}</div>)}
            {chk.ok && <div className="okmsg">✓ Legal deck</div>}
          </div>
          <button type="button" className="btn gold" disabled={!chk.ok} onClick={() => { saveDeck(edit); onPlay(registerDeck(edit), opp); }}>Save and play vs {DECKS[opp].name}</button>
        </div>
      </div>
    </div>
  );
}

