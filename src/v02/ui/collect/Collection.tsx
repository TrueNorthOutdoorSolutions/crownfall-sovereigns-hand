import { useConfirm } from '../Confirm';
import { useDeferredRibbons } from '../progress/AchievementToast';
import { SetPreview } from './SetPreview';
import { Sigil } from '../Regalia';
import { VoicePreview } from '../VoicePreview';
import React, { useEffect, useState } from 'react';
import { CARDS, isChampionCard, isEdictCard } from '../../content/cards';
import type { Printing, Rarity } from '../../content/printings';
import { FINISH_NAMES, RARITIES, RARITY_NAMES } from '../../economy/odds';
import type { Finish } from '../../economy/odds';
import { COLLECTION_LOCK, copiesOfCard, extraSalvagePlan, PLAYSET, forge, forgePrice, getProfile, syncProfile, ownKey, salvageExtras, salvageOne, salvageValue, useProfile } from '../../economy/profile';
import { PRINTINGS } from '../cardart';
import { FoilCard } from './FoilCard';
import { Wallet } from './Shop';

const FINISHES: Finish[] = ['normal', 'holo', 'gilded', 'prismatic', 'rainbow'];
type Group = 'base' | 'alt' | 'special' | 'recent';
const typeOf = (p: Printing) => { const c = CARDS[p.cardId]; return isChampionCard(c) ? 'champion' : isEdictCard(c) ? 'edict' : 'spell'; };

export function Collection({ onBack, recent }: { recent?: boolean; onBack: () => void }) {
  const profile = useProfile();
  const ask = useConfirm();
  const [preview, setPreview] = useState(false);
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState<Group>(recent && profile.recent ? 'recent' : 'base');
  const [special, editionFilter] = useState<'all' | 'masterwork' | 'omega'>('all');
  const [rarity, setRarity] = useState<Rarity | 'all'>('all');
  const [kind, setKind] = useState<'all' | 'champion' | 'spell' | 'edict'>('all');
  const [show, setShow] = useState<'all' | 'owned' | 'missing'>('all');
  const [open, setOpen] = useState<Printing | null>(null);
  const [msg, notify] = useState<{ text: string; error: boolean } | null>(null);
  const setMsg = (text: string, error = false) => notify({ text, error });
  const exchange = (action: () => void) => {
    const confirm = () => {
      // The confirmation may describe a different quantity or deck impact now.
      if (syncProfile() || profile !== getProfile()) {
        return setMsg('Collection changed in another tab. Review your cards and try again.', true);
      }
      action();
    };
    if (!navigator.locks) return confirm();
    void navigator.locks.request(COLLECTION_LOCK, { ifAvailable: true }, lock => {
      if (lock) confirm();
      else setMsg('Another exchange is in progress. Please try again.', true);
    }).catch(() => setMsg('Check your balance before trying again.', true));
  };
  useEffect(() => { if (!msg) return; const t = setTimeout(() => notify(null), msg.error ? 7500 : 3000); return () => clearTimeout(t); }, [msg]);

  const feedback = msg && <div className="exchange-feedback" role={msg.error ? 'alert' : 'status'}>{msg.text}</div>;
  const reviewExtras = () => {
    const { gained, count } = extraSalvagePlan();
    if (!count) return setMsg('No extra copies to salvage.');
    ask({
      title: 'Salvage extra copies?',
      detail: `Exchange ${count} standard ${count === 1 ? 'copy' : 'copies'} for ${gained.toLocaleString()} Valor. Keep two of each, all foils and all special editions.`,
      accept: 'Salvage extras', cancel: 'Keep cards',
      proceed: () => exchange(() => {
        const result = salvageExtras();
        if (typeof result === 'string') return setMsg(result, true);
        setMsg(`Salvaged extras for ${result.toLocaleString()} Valor.`);
      }),
    });
  };
  const reviewCopy = (p: Printing, finish: Finish) => {
    const left = copiesOfCard(profile, p.cardId) - 1;
    const affected = profile.decks.filter(d =>
      d.main.some(([id,n]) => id === p.cardId && n > left) ||
      d.ascension.filter(id => id === p.cardId).length > left);
    const warning = affected.length ? ' You’ll be short a copy in ' +
      affected.map(d => '“' + d.name + '”').join(', ') + '. You can edit those decks to play again.' : '';
    const amount = salvageValue(p.rarity, finish).toLocaleString();
    const name = CARDS[p.cardId].name;
    ask({
      title: affected.length ? 'Used in a saved deck' : 'Salvage this copy?',
      detail: `Exchange one ${FINISH_NAMES[finish]} ${name} (#${p.no}) for ${amount} Valor. You’ll have ${left} left across all finishes and editions.${warning}`,
      accept: 'Salvage for ' + amount + ' Valor', cancel: 'Keep card',
      proceed: () => exchange(() => {
        const result = salvageOne(p.id, finish);
        setMsg(typeof result === 'number' ? `Salvaged ${FINISH_NAMES[finish]} ${name} for ${result.toLocaleString()} Valor.` : result, typeof result === 'string');
      }),
    });
  };

  const owned = (p: Printing, f?: Finish) => (f ? profile.owned[ownKey(p.id, f)] ?? 0 : FINISHES.reduce((n, x) => n + (profile.owned[ownKey(p.id, x)] ?? 0), 0));
  const latest = group === 'recent';
  useDeferredRibbons();
  const received = (p: Printing) => latest ? profile.recent?.[p.id] : undefined;
  const cover = (p: Printing) => {
    const pull = received(p);
    return (['rainbow', 'prismatic', 'gilded', 'holo'] as Finish[])
      .find(f => (pull ? pull.finishes[f] ?? 0 : owned(p, f)) > 0) ?? 'normal';
  };
  const edition = latest ? PRINTINGS.filter(p => received(p)) : PRINTINGS.filter(p => group === 'special' ? p.kind === 'masterwork' || p.kind === 'omega' : p.kind === group);
  const term = query.trim().toLowerCase();
  const matches = edition.filter(p => (kind === 'all' || typeOf(p) === kind)
    && (p.no + ' ' + CARDS[p.cardId].name).toLowerCase().includes(term)
    && (show === 'all' || (show === 'owned') === (owned(p) > 0)));
  const category = (p: Printing) => group === 'special' ? p.kind : p.rarity;
  const active = group === 'special' ? special : rarity;
  const visible = matches.filter(p => active === 'all' || category(p) === active);
  const count = (key: string) => <span className="pool-count" aria-hidden="true">
    {matches.filter(p => category(p) === key).length}
  </span>;
  const have = edition.filter(p => owned(p) > 0).length;
  const completed = !latest && have > 0 && have === edition.length;
  const total = latest ? edition.reduce((n,p) => n + (received(p)?.count ?? 0), 0) : 0;

  if (preview) return <SetPreview back={() => setPreview(false)}/>;
  return (
    <div className="screen hall hall-collection">
      <div className="screen-top">
        <button type="button" className="btn" onClick={onBack}>← Menu</button><h2><Sigil name="collection"/>Collection</h2><div className="spacer" />
        <button className="btn gold" onClick={() => setPreview(true)}>Set 2 preview</button>
        <button type="button" className="btn" title={`Turn standard copies beyond ${PLAYSET} of a card into Valor`} onClick={reviewExtras}>Salvage extras</button>
        <Wallet />
      </div>
      <div className="screen-body">
        <aside className="shelves">
          <input type="search" placeholder="Card name or number" aria-label="Find a card" value={query} onChange={e => setQuery(e.target.value)} />
          <span className="coll-stats">{latest
            ? total + ' cards · ' + edition.length + ' distinct printings'
            : have + ' / ' + edition.length + ' collected in edition'}</span>
          {completed && <strong className="edition-complete"><Sigil name="achievements"/> Edition complete</strong>}
          {!latest && <progress aria-label="Collected cards" value={have} max={edition.length || 1}/>}
          <h3>Edition</h3>
          {profile.recent && <button className={'chip ' + (latest ? 'on' : '')} aria-pressed={latest} onClick={() => {
            setGroup('recent'); setKind('all'); setRarity('all'); setShow('all'); setQuery('');
          }}>Last opening</button>}
          {(['base', 'alt', 'special'] as Group[]).map((g) => <button type="button" key={g} className={`chip ${group === g ? 'on' : ''}`} onClick={() => { setGroup(g); setRarity('all'); setKind('all'); editionFilter('all'); }}>{g === 'base' ? 'Set 1 (248)' : g === 'alt' ? 'Alternate Art (52)' : 'Masterworks & Omegas (20)'}</button>)}
          {latest ? <p className="receipt-note">Copies pulled in your last completed opening. Select a card to see its finishes.</p> : group === 'special' ? <>
            <h3>Special printing</h3>
            {(['all','masterwork','omega'] as const).map(k => <button key={k} className={'chip ' + (special === k ? 'on' : '')} aria-pressed={special === k} onClick={() => editionFilter(k)}>{k === 'all' ? 'Both editions' : k === 'omega' ? 'Omega' : 'Masterwork'}{k !== 'all' && count(k)}</button>)}
          </> : <>
          <h3>{group === 'alt' ? 'Base card rarity' : 'Rarity'}</h3>
          <button type="button" className={`chip ${rarity === 'all' ? 'on' : ''}`} aria-pressed={rarity === 'all'} onClick={() => setRarity('all')}>All rarities</button>
          {RARITIES.map((r) => <button type="button" key={r} className={`chip ${rarity === r ? 'on' : ''}`} aria-pressed={rarity === r} onClick={() => setRarity(r)}>{RARITY_NAMES[r]}{count(r)}</button>)}
          <h3>Type</h3>
          {(['all', 'champion', 'spell', 'edict'] as const).map((k) => <button type="button" key={k} className={`chip ${kind === k ? 'on' : ''}`} onClick={() => setKind(k)}>{k === 'all' ? 'All types' : k === 'champion' ? 'Champions' : k === 'spell' ? 'Tactics & Schemes' : 'Edicts'}</button>)}
          </>}
          <h3>Ownership</h3>
          {(['all', 'owned', 'missing'] as const).map((k) => <button type="button" key={k} className={`chip ${show === k ? 'on' : ''}`} onClick={() => setShow(k)}>{k === 'all' ? 'All cards' : k === 'owned' ? 'Owned' : 'Not owned'}</button>)}
          <button className="clear-shelf" onClick={() => { setQuery(''); setGroup('base'); setKind('all'); setRarity('all'); setShow('all'); }}>Reset filters</button>
        </aside>
        <div className="coll-grid" aria-label={visible.length + ' matching cards'} key={[group, active, kind, show, query].join('|')}>
          {!visible.length && <p className="note">No cards match these filters.</p>}
          {visible.map((p) => {
            const n = owned(p), foils = n - owned(p, 'normal');
            const pull = received(p);
            return (
              <div key={p.id} className={`coll-item ${n ? '' : 'missing'}`}>
                <FoilCard lazy printing={p.id} finish={cover(p)} width={184} onClick={() => { notify(null); setOpen(p); }} />
                {pull?.first && <span className="new-print">New</span>}
                {pull ? <div className="cnt">{p.no} · Pulled ×{pull.count}</div> : <div className="cnt">{p.no} · {n ? '×' + n : 'Not owned'}{foils > 0 && <span className="fo">{foils} foil</span>}</div>}
              </div>
            );
          })}
        </div>
      </div>
      {open && (
        <div className="modal-back" onClick={() => { notify(null); setOpen(null); }}>
          <div className="detail" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={CARDS[open.cardId].name}>
            <FoilCard printing={open.id} finish={cover(open)} width={380} />
            <div className="info">
              <h3>{CARDS[open.cardId].name}</h3>
              <VoicePreview ids={[open.cardId]}/>
              {latest && <p className="receipt-note">Last opening · {FINISHES.filter(f => received(open)?.finishes[f])
                .map(f => FINISH_NAMES[f] + ' ×' + received(open)?.finishes[f]).join(' · ')}</p>}
              <div className="note">{open.no}{open.kind === 'base' ? '/248' : ''}{open.kind === 'base' ? ' · ' + RARITY_NAMES[open.rarity] : open.kind === 'alt' ? ' · Base rarity · ' + RARITY_NAMES[open.rarity] : ''}{open.kind === 'alt' ? ' · Alternate Art' : open.kind === 'masterwork' ? ' · Masterwork' : open.kind === 'omega' ? ' · Omega Masterwork' : ''}</div>
              {open.kind !== 'base' && <div className="finishes">
                {FINISHES.filter((f) => (open.kind === 'masterwork' || open.kind === 'omega' ? f === 'gilded' : true)).map((f) => (
                  <span key={f} className="chip" style={{ cursor: 'default' }}>{FINISH_NAMES[f]} ×{owned(open, f)}</span>
                ))}
              </div>}
              {open.kind === 'base' && (
                <>
                  <div className="exchange-info">
                    <strong>{profile.valor.toLocaleString()} Valor · {profile.starstones.toLocaleString()} Starstones</strong>
                    {feedback ?? <span>Forge a finish or salvage a copy for Valor. Decks use up to {PLAYSET} copies of a card.</span>}
                  </div>
                  <table className="forge-table">
                    <thead><tr><th>Finish</th><th>Owned</th><th>Forge</th><th>Salvage</th></tr></thead>
                    <tbody>
                      {FINISHES.map((f) => {
                        const pr = forgePrice(open.rarity, f), n = owned(open, f), name = CARDS[open.cardId].name;
                        return (
                          <tr key={f}>
                            <td><b>{FINISH_NAMES[f]}</b></td>
                            <td>×{n}</td>
                            <td className="fg-buy">
                              <button type="button" className="btn gold" disabled={profile.valor < pr.valor} aria-label={`Forge ${FINISH_NAMES[f]} ${name} for ${pr.valor} Valor`}
                                onClick={() => exchange(() => {
                                  const error = forge(open.id, f, 'valor');
                                  setMsg(error ?? `Forged ${FINISH_NAMES[f]} ${name}.`, !!error);
                                })}>✧ {pr.valor.toLocaleString()}</button>
                              <button type="button" className="btn stone" disabled={profile.starstones < pr.starstones} aria-label={`Forge ${FINISH_NAMES[f]} ${name} for ${pr.starstones} Starstones`}
                                onClick={() => exchange(() => {
                                  const error = forge(open.id, f, 'starstones');
                                  setMsg(error ?? `Forged ${FINISH_NAMES[f]} ${name}.`, !!error);
                                })}>✦ {pr.starstones.toLocaleString()}</button>
                            </td>
                            <td><button type="button" className="btn" disabled={n === 0} title={`Turn one ${FINISH_NAMES[f]} copy into Valor`} aria-label={`Salvage ${FINISH_NAMES[f]} ${name}`} onClick={() => reviewCopy(open, f)}>+✧ {salvageValue(open.rarity, f).toLocaleString()}</button></td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </>
              )}
              <button type="button" className="btn" onClick={() => { notify(null); setOpen(null); }}>Close</button>
            </div>
          </div>
        </div>
      )}
      {!open && feedback}
    </div>
  );
}
