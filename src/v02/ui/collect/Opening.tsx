import { sound } from '../effects';
import React, { useEffect, useState, useRef } from 'react';
import { FINISH_NAMES, RARITY_NAMES } from '../../economy/odds';
import type { Pack, Pull } from '../../economy/packs';
import { clearLastOpening, getProfile, saveReveal } from '../../economy/profile';
import { PRINTING_BY_ID } from '../cardart';
import { FoilCard } from './FoilCard';
import { PackArt } from './Shop';
import { CARDS } from '../../content/cards';
import { holdAchievementToasts } from '../progress/AchievementToast';
import { CardReader } from '../CardReader';
import { Crest } from '../Regalia';

const isBig = (c: Pull) => {
  const p = PRINTING_BY_ID[c.printing];
  return p.kind !== 'base' || p.rarity === 'mythic' || c.finish === 'rainbow';
};
const bigTitle = (c: Pull) => {
  const p = PRINTING_BY_ID[c.printing];
  if (p.kind === 'omega') return 'OMEGA MASTERWORK';
  if (p.kind === 'masterwork') return 'MASTERWORK';
  if (p.kind === 'alt') return c.finish !== 'normal' ? `Alternate Art · ${FINISH_NAMES[c.finish]}` : 'Alternate Art';
  if (c.finish === 'rainbow') return `Sovereign Rainbow ${RARITY_NAMES[p.rarity]}`;
  return `${RARITY_NAMES[p.rarity]}!`;
};

function Spotlight({ pull, dismiss }: { pull: Pull; dismiss: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  React.useLayoutEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return <dialog ref={dialog} className={'pull-dialog prize-' + PRINTING_BY_ID[pull.printing].kind} aria-label={bigTitle(pull)}
    onCancel={e => { e.preventDefault(); dismiss(); }} onClick={dismiss}>
    <div className="prize-halo" aria-hidden="true">{Array.from({length:24}, (_,i) => <i key={i} style={{ transform:'rotate(' + i * 15 + 'deg)' }}/>)}</div>
    <h2>{bigTitle(pull)}</h2>
    <FoilCard printing={pull.printing} finish={pull.finish} width={360}/>
    <button>Continue</button>
  </dialog>;
}

const fresh = (packs: Pack[], index: number) => ({
  index, open: false, shown: packs[index]?.map(() => false) ?? [], summary: false,
});

export function Opening({ packs, onLeave, sandbox = false }: {
  sandbox?: boolean;
  packs: Pack[];
  onLeave: (destination: 'menu' | 'collection' | 'shop') => void;
}) {
  const [progress, update] = useState(() => {
    const saved = !sandbox && getProfile().reveal;
    return saved && packs[saved.index] && Array.isArray(saved.shown) && saved.shown.length === packs[saved.index].length
      ? { ...saved, paused: false } : fresh(packs, 0);
  });
  const { index, open, shown, summary } = progress;
  const pack = packs[index];
  const [tearing, setTearing] = useState(false);
  const [specials, setSpecials] = useState<Pull[]>([]);
  const [reading, read] = useState<number | null>(null);
  const [view, filter] = useState<'highlights' | 'new' | 'all'>('highlights');
  const [page, turn] = useState(0);
  const scroll = useRef<HTMLDivElement>(null);
  const revealing = !summary && !!pack;
  React.useLayoutEffect(() => {
    if (!revealing) return;
    holdAchievementToasts(true);
    return () => holdAchievementToasts(false);
  }, [revealing]);
  useEffect(() => { if (!sandbox) saveReveal(packs, progress); }, [sandbox, packs, progress]);
  React.useLayoutEffect(() => { if (scroll.current) scroll.current.scrollTop = 0; }, [index, open, summary, page, view]);
  useEffect(() => {
    if (!tearing || !revealing) return;
    const quick = matchMedia('(prefers-reduced-motion: reduce)').matches || document.querySelector('.reduce-motion');
    const t = setTimeout(() => {
      update(old => ({ ...old, open: true }));
      setTearing(false);
    }, quick ? 0 : 620);
    return () => clearTimeout(t);
  }, [tearing, revealing]);

  const reveal = (single?: number) => {
    const next = shown.map((seen, k) => seen || single === undefined || k === single);
    update({ ...progress, shown: next });
    const special = pack.filter((c, k) => next[k] && !shown[k] && isBig(c));
    sound(special.length ? 'foil' : 'reveal');
    setSpecials(special);
  };
  const leave = (destination: 'menu' | 'collection' | 'shop') => {
    if (sandbox) return onLeave(destination);
    if (revealing) saveReveal(packs, { ...progress, paused: true });
    else clearLastOpening(packs);
    onLeave(destination);
  };
  const results = () => update({ ...progress, summary: true });
  const all = React.useMemo(() => packs.flat(), [packs]);
  const best = React.useMemo(() => all.filter(c => isBig(c) || c.finish !== 'normal' ||
    PRINTING_BY_ID[c.printing].rarity === 'epic'), [all]);
  const additions = React.useMemo(() => all.filter(c => c.newPrinting), [all]);
  const list = revealing ? pack.filter((_, k) => shown[k]) : view === 'highlights' ? best : view === 'new' ? additions : all;
  const selected = reading === null ? undefined : list[reading];
  const printing = selected && PRINTING_BY_ID[selected.printing];
  const reader = selected && printing && reading !== null && <CardReader id={printing.cardId}
    artwork={<FoilCard printing={selected.printing} finish={selected.finish} width={360}/>}
    browse={{ index: reading, length: list.length, label: 'Revealed cards', select: read }} onClose={() => read(null)}>
    <span>{selected.newPrinting && 'New to collection · '}{printing.kind === 'base' ? RARITY_NAMES[printing.rarity] : bigTitle({...selected, finish:'normal'})} · {FINISH_NAMES[selected.finish]}</span>
  </CardReader>;

  if (!revealing) return <div className="vault haul" ref={scroll}>
    <header><Crest/><small>{packs.length} {packs.length === 1 ? 'pack' : 'packs'} opened</small>
      <h1>{all.length} cards {sandbox ? 'previewed' : 'collected'}</h1>
      <nav>
        <button aria-pressed={view === 'highlights'} onClick={() => { filter('highlights'); turn(0); }}>Highlights · {best.length}</button>
        {!!additions.length && <button aria-pressed={view === 'new'} onClick={() => { filter('new'); turn(0); }}>New to collection · {additions.length}</button>}
        <button aria-pressed={view === 'all'} onClick={() => { filter('all'); turn(0); }}>All cards · {all.length}</button>
      </nav>
    </header>
    <div className="haul-grid">
      {list.slice(page * 20, page * 20 + 20).map((c,k) =>
        <div className="pull-tile" key={k}>
          <FoilCard printing={c.printing} finish={c.finish} width={170} onClick={() => read(page * 20 + k)}/>
          {c.newPrinting && <span className="new-print">New</span>}
        </div>)}
    </div>
    <footer>
      {list.length > 20 && <>
        <button disabled={!page} onClick={() => turn(page - 1)}>Previous</button>
        <span>{page + 1} / {Math.ceil(list.length / 20)}</span>
        <button disabled={(page + 1) * 20 >= list.length} onClick={() => turn(page + 1)}>Next</button>
      </>}
      <nav aria-label="After opening">
        <button onClick={() => leave('menu')}>{sandbox ? 'Back to studio' : 'Home'}</button>
        {!sandbox && <><button className="gold" onClick={() => leave('shop')}>Back to shop</button>
        <button onClick={() => leave('collection')}>View collection</button></>}
      </nav>
    </footer>
    {reader}
  </div>;

  return <div ref={scroll} className="opening vault">
    <header><small>Pack {index + 1} of {packs.length}</small>
      <h1>The Shattered Crown</h1>
      <p aria-live="polite">{open ? `${list.length} of ${pack.length} revealed · Select a revealed card to inspect it`
        : sandbox ? 'Sandbox · Your chosen card is first.' : 'Cards added to your collection. Open now or resume from Home.'}</p>
    </header>
    {!open ? <button className={tearing ? 'sealed tear' : 'sealed'} aria-label="Break the seal" disabled={tearing} onClick={() => { sound('seal'); setTearing(true); }}>
      <PackArt width={280} />
    </button> : <div className="reveal-row">
      {pack.map((c, k) => {
        const p = PRINTING_BY_ID[c.printing];
        return <button type="button" key={k} className={`flip ${shown[k] ? 'shown' : 'unseen'} r-${p.rarity} ${p.kind !== 'base' ? 'special' : ''}`}
          aria-label={shown[k] ? 'Inspect ' + CARDS[p.cardId].name : 'Reveal card ' + (k + 1)}
          onClick={() => shown[k] ? read(shown.slice(0,k).filter(Boolean).length) : reveal(k)}>
          {shown[k] && c.newPrinting && <span className="new-print">New</span>}
          <div className="inner" aria-hidden="true">
            <div className="face back"><FoilCard printing={c.printing} faceDown width={186} tilt={false}/></div>
            <div className="face front"><FoilCard printing={c.printing} finish={c.finish} width={186}/></div>
          </div>
        </button>;
      })}
    </div>}
    <footer className="controls">
      <button onClick={() => leave('menu')}>{sandbox ? 'Back to studio' : 'Home'}</button>
      {!open ? <button className="gold" disabled={tearing} onClick={() => { sound('seal'); setTearing(true); }}>Open pack</button>
        : list.length < pack.length ? <button className="gold" onClick={() => reveal()}>Reveal all</button>
        : index + 1 < packs.length ? <button className="gold" onClick={() => update(fresh(packs, index + 1))}>Next pack</button>
        : <button className="gold" onClick={results}>See results</button>}
      {(!open || index + 1 < packs.length) && <button onClick={results}>Skip to results</button>}
    </footer>
    {specials.length > 0 && <Spotlight key={specials.length} pull={specials[0]} dismiss={() => setSpecials(queue => queue.slice(1))}/>}
    {reader}
  </div>;
}
