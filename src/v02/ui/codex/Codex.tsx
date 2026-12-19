import { useDeferredRibbons } from '../progress/AchievementToast';
import { MasteryBanner, MasteryRoutes, recordFor, type Routes } from './Mastery';
import { EntrancePreview } from '../Deployment';
import { AscendFx } from '../AscendFx';
import { VoicePreview } from '../VoicePreview';
import { useProgress } from '../../progress/stats';
import { SetPreview } from '../collect/SetPreview';
import { Sigil } from '../Regalia';
import React, { useMemo, useState } from 'react';
import { ALL_LINES, ORIGIN_COLORS } from '../../content/cards';
import type { ChampionLine } from '../../content/cards';
import { TRAIT_ICONS, portraitImage } from '../cardart';
import { CardShelf } from '../CardReader';
import { GLOSSARY, artUrl } from '../cardview';
import { RulesModal } from '../Match';
import { Wallet } from '../collect/Shop';
import './codex.css';

// The Codex: every champion with its cards and story, the Origins and Classes, and the rules and keywords.
import { Chronicle, loreOf, Seasons } from '../campaign/Chronicle';

const B = import.meta.env.BASE_URL;

const nice = (s: string) => s.split('-').map((w) => w[0].toUpperCase() + w.slice(1)).join(' ');
const TIERS = [1, 2, 3, 4, 5] as const;
const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V'];

/** The 55 champions, one entry each, with their Set 1 and Set 2 lines. */
const CHAMPIONS = (() => {
  const by = new Map<string, { s1?: ChampionLine; s2?: ChampionLine }>();
  for (const l of ALL_LINES) {
    if ((l.family ?? 'champion') !== 'champion') continue;
    const e = by.get(l.canonId) ?? {};
    if ((l.set ?? 1) === 2) e.s2 = l; else e.s1 = l;
    by.set(l.canonId, e);
  }
  return [...by.entries()].filter(([, e]) => e.s1).map(([id, e]) => ({ id, s1: e.s1!, s2: e.s2 }))
    .sort((a, b) => a.s1.tier - b.s1.tier || a.s1.name.localeCompare(b.s1.name));
})();

type Tab = 'champions' | 'traits' | 'rules';

const defaultFilters = { query: '', tier: 0, origin: '', filter: 'all' };
type Filters = typeof defaultFilters;

export function Codex({ onBack, ...routes }: Routes & { onBack: () => void }) {
  useDeferredRibbons();
  const screen = React.useRef<HTMLDivElement>(null);
  const [story, showStory] = useState(false);
  const [tab, setTab] = useState<Tab>('champions');
  const [edition, setEdition] = useState<'s1' | 's2'>('s1');
  const [pick, setPick] = useState<string | null>(null);
  const [rules, setRules] = useState(false);
  const [preview, setPreview] = useState(false);
  const [filters, setFilters] = useState(defaultFilters);
  const body = React.useRef<HTMLDivElement>(null);
  // Phones scroll the whole screen. Desktop scrolls just the panel below the tabs.
  const positions = React.useRef(new Map<string, { outer: number; inner: number }>());
  const page = pick ?? tab;
  function rememberPosition() {
    positions.current.set(page, { outer: screen.current?.scrollTop ?? 0, inner: body.current?.scrollTop ?? 0 });
  }
  function openChampion(id: string) {
    rememberPosition();
    setPick(id);
  }
  React.useLayoutEffect(() => {
    if (preview) return;
    const saved = positions.current.get(page);
    if (screen.current) screen.current.scrollTop = saved?.outer ?? 0;
    if (body.current) body.current.scrollTop = saved?.inner ?? 0;
    positions.current.delete(page);
  }, [page, preview]);
  if (preview) return <SetPreview source="Codex" initial={CHAMPIONS.find(c => c.id === pick)?.s1.name} back={() => setPreview(false)}/>;
  return (
    <div ref={screen} className="screen hall hall-codex codex">
      <div className="screen-top">
        <button type="button" className="btn" onClick={pick ? () => setPick(null) : onBack}>{pick ? '← Codex' : '← Menu'}</button><h2><Sigil name="codex"/>Codex</h2>
        {!pick && <div className="cx-tabs">{(['champions', 'traits', 'rules'] as Tab[]).map((t) => <button type="button" key={t} className={`chip ${tab === t ? 'on' : ''}`} onClick={() => setTab(t)}>{t === 'champions' ? 'Champions' : t === 'traits' ? 'Origins & Classes' : 'Rules & Keywords'}</button>)}</div>}
        <div className="spacer" /><button className="btn" onClick={() => showStory(true)}>Arena story</button><button className="btn gold" onClick={() => { rememberPosition(); setPreview(true); }}>Set 2 preview</button><Wallet />
      </div>
      <div ref={body} key={page} className="screen-body">
        {pick ? (
          <>
            <ChampionPage id={pick} {...routes} />
            <button type="button" className="btn cx-return" onClick={() => setPick(null)}>
              ← Back to {tab === 'traits' ? 'Origins & Classes' : 'Champions'}
            </button>
          </>
        ) : tab === 'champions' ? (
          <ChampionGrid onPick={openChampion} filters={filters} setFilters={setFilters} />
        ) : tab === 'traits' ? (
          <Traits onPick={openChampion} edition={edition} setEdition={setEdition}/>
        ) : <Rules onRules={() => setRules(true)} />}
      </div>
      {story && <Chronicle close={() => showStory(false)}/>}
      {rules && <RulesModal onClose={() => setRules(false)} />}
    </div>
  );
}

// Cosmetic milestones use completed matches already recorded by the profile.
function useMastery() {
  const { stats } = useProgress();
  return (id: string) => recordFor(stats,id);
}

function ChampionGrid({ onPick, filters, setFilters }: {
  onPick: (id: string) => void;
  filters: Filters;
  setFilters: (next: Filters) => void;
}) {
  const mastery = useMastery();
  const { filter, query, tier, origin } = filters;
  const visible = (id: string) => {
    const record = mastery(id);
    if (filter === 'unfinished') return !record.complete;
    if (filter === 'close') return record.count === 2;
    if (filter === 'done') return record.complete;
    return true;
  };
  const origins = useMemo(() => [...new Set(CHAMPIONS.flatMap((c) => c.s1.origins))].sort(), []);
  const list = CHAMPIONS.filter((c) => visible(c.id) && ([c.s1.name, c.s1.title, c.s2?.title].join(' ')).toLowerCase().includes(query.trim().toLowerCase()) && (!tier || c.s1.tier === tier) && (!origin || c.s1.origins.includes(origin)));
  return (
    <>
      <MasteryBanner pick={onPick}/>
      <div className="coll-filters">
        <input type="search" placeholder="Champion or title" aria-label="Find a champion" value={query} onChange={e => setFilters({ ...filters, query: e.target.value })} />
        <button type="button" className={`chip ${tier === 0 ? 'on' : ''}`} onClick={() => setFilters({ ...filters, tier: 0 })}>All tiers</button>
        {TIERS.map((t) => <button type="button" key={t} className={`chip ${tier === t ? 'on' : ''}`} onClick={() => setFilters({ ...filters, tier: t })}>Tier {ROMAN[t]}</button>)}
        <span style={{ width: 16 }} />
        <select className="cx-select" value={origin} onChange={(e) => setFilters({ ...filters, origin: e.target.value })} aria-label="Filter by Origin">
          <option value="">Every Origin</option>
          {origins.map((o) => <option key={o} value={o}>{nice(o)}</option>)}
        </select>
        <select className="cx-select" value={filter} onChange={e => setFilters({ ...filters, filter: e.target.value })} aria-label="Filter by mastery">
          <option value="all">All progress</option>
          <option value="unfinished">Unmastered</option>
          <option value="close">One goal left</option>
          <option value="done">Mastered</option>
        </select>
        {(query || tier !== 0 || origin || filter !== 'all') && (
          <button type="button" className="chip" onClick={() => setFilters(defaultFilters)}>Clear filters</button>
        )}
        <span className="cx-count" role="status">{list.length} of {CHAMPIONS.length} champions</span>
      </div>
      <div className="cx-grid">
        {!list.length && <p style={{ gridColumn: '1 / -1' }}>No champions match these filters.</p>}
        {list.map((c) => (
          <button type="button" key={c.id} className="cx-champ" onClick={() => onPick(c.id)} style={{ ['--oc' as string]: ORIGIN_COLORS[c.s1.origins[0]] ?? '#c9a24a' }}>
            <span className="cx-portrait" style={{ backgroundImage: `url(${portraitImage(c.id) ?? artUrl(c.id, 1)})` }} />
            {mastery(c.id).complete && <span className="cx-medal"><Sigil name="achievements"/> Mastered</span>}
            <span className="master-marks" aria-label={mastery(c.id).count+' of 3 milestones'}>{mastery(c.id).marks.map((met,i) => <i key={i} data-met={met}/>)}</span>
            <b>{c.s1.name}</b><small>{c.s1.title}</small>
            <span className="cx-meta">Tier {ROMAN[c.s1.tier]} · {c.s1.origins.map(nice).join(' / ')}</span>
          </button>
        ))}
      </div>
    </>
  );
}

function ChampionPage({ id, ...routes }: Routes & { id: string }) {
  const c = CHAMPIONS.find((x) => x.id === id)!;
  const record = useMastery()(id);
  const [replay, play] = useState<string>();
  const ids = (l: ChampionLine) => { const lid = l.lineId ?? l.canonId; return l.forms.map((f) => (f.star === 1 ? lid : `${lid}-${f.star}`)); };
  return (
    <div className="cx-page">
      <header className="cx-head" style={{ ['--oc' as string]: ORIGIN_COLORS[c.s1.origins[0]] ?? '#c9a24a' }}>
        <span className="cx-portrait big" style={{ backgroundImage: `url(${portraitImage(c.id + '-3') ?? artUrl(c.id, 3)})` }} />
        <div>
          <h3>{c.s1.name}</h3><div className="cx-title">{c.s1.title}</div>
          <VoicePreview ids={ids(c.s1)}/>
          {id === 'varr' && <EntrancePreview id={ids(c.s1)[0]}/>}
          <div className="cx-tags">
            <span>Tier {ROMAN[c.s1.tier]}</span>
            {c.s1.origins.map((o) => <span key={o} className="origin">{nice(o)}</span>)}
            {c.s1.classes.map((k) => <span key={k}>{nice(k)}</span>)}
            {c.s2 && <span className="s2">Set 2: {c.s2.classes.map(nice).join(' / ')}</span>}
          </div>
        </div>
        <div className="cx-record">
          <strong><Sigil name="achievements"/> {record.complete ? 'Mastered' : 'Champion mastery'}</strong>
          <span data-met={record.played}>{record.played ? '✓ Deployed' : 'Deploy in a match'}</span>
          <span data-met={!!record.wins}>{record.wins ? '✓ Wins · ' + record.wins : 'Win after deploying'}</span>
          <span data-met={!!record.awakened}>{record.awakened ? '✓ Awakenings · ' + record.awakened : 'Reach three stars'}</span>
        </div>
      </header>
      <MasteryRoutes id={id} {...routes}/>
      <section>
      <div className="section-h">The Shattered Crown · Set 1</div>
      <div className="cx-cards"><CardShelf ids={ids(c.s1)} label="Set 1" size="md"/></div>
      {c.s2 && <>
        <div className="section-h">Beneath the Arena · Set 2 preview <small className="cx-note">{c.s2.title}</small></div>
        <div className="cx-cards"><CardShelf ids={ids(c.s2)} label="Set 2" size="md"/></div>
      </>}
      </section>
      <article>
      <div className="section-h">Arena of Ascension · Codex</div>
      <p className="cx-lore">{loreOf(id)}</p>
      <div className="section-h">Across the seasons</div>
      <Seasons id={id}/>
      <div className="aw-replays">
        {id !== 'varr' && <EntrancePreview id={ids(c.s1)[0]}/>}
        {[c.s1,c.s2].map((line,i) => line && <button type="button" className="aw-play" key={i}
          onClick={() => play(ids(line)[2])}>★ Watch Set {i + 1} Awakening</button>)}
      </div>
      {replay && <AscendFx m={{ cardId:replay, key:1, star:3, mine:true }} fast={false} onDone={() => play(undefined)}/>}
      </article>
    </div>
  );
}

const atlasIcons = new Set([...TRAIT_ICONS, 'artillerist', 'assassin', 'astral', 'crownless', 'gearbound', 'hexbound',
  'hollow', 'riftborn', 'saboteur', 'summoner', 'titanborn', 'umbral', 'verdant', 'voltborn', 'warden']);

function Traits({ onPick, edition, setEdition }: {
  onPick: (id: string) => void; edition: 's1' | 's2'; setEdition: (set: 's1' | 's2') => void;
}) {
  const group = (key: 'origins' | 'classes') => {
    const m = new Map<string, typeof CHAMPIONS>();
    for (const c of CHAMPIONS) for (const t of c[edition]?.[key] ?? []) {
      m.set(t, [...(m.get(t) ?? []), c]);
    }
    return [...m.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  };
  const section = (title: string, rows: ReturnType<typeof group>) => (
    <section>
      <h3 className="section-h">{title}</h3>
      <div className="cx-traits">
        {rows.map(([t, cs]) => (
          <article className="cx-trait" key={t} style={{ ['--oc' as string]: ORIGIN_COLORS[t] ?? '#c9a24a' }}>
            <div className="cx-trait-h">
              {atlasIcons.has(t) ? <img src={B + 'v02/traits/' + t + '.webp'} alt=""/> : <Sigil name={title === 'Origins' ? 'codex' : 'battle'}/>}
              <b>{nice(t)}</b><small>{cs.length} {cs.length === 1 ? 'champion' : 'champions'}</small>
            </div>
            <div className="cx-names">{cs.map(c =>
              <button type="button" key={c.id} onClick={() => onPick(c.id)}>
                <img loading="lazy" alt="" src={portraitImage(c.id) ?? artUrl(c.id, 1)}/>
                {c[edition]!.name}
              </button>)}</div>
          </article>
        ))}
      </div>
    </section>
  );
  return <div className="trait-atlas">
    <nav aria-label="Card set">
      <button className={'chip' + (edition === 's1' ? ' on' : '')} aria-pressed={edition === 's1'} onClick={() => setEdition('s1')}>The Shattered Crown</button>
      <button className={'chip' + (edition === 's2' ? ' on' : '')} aria-pressed={edition === 's2'} onClick={() => setEdition('s2')}>Beneath the Arena</button>
      {edition === 's2' && <span>Set 2 preview · Set 1 portraits</span>}
    </nav>
    {section('Origins', group('origins'))}{section('Classes', group('classes'))}
  </div>;
}

function Rules({ onRules }: { onRules: () => void }) {
  return (
    <>
      <p className="note">Break your rival’s last Crown Shard to win. <button type="button" className="btn gold" onClick={onRules}>Open the quick rules</button></p>
      <div className="section-h">Keywords and terms</div>
      <dl className="cx-glossary">{Object.entries(GLOSSARY).map(([k, v]) => <React.Fragment key={k}><dt>{k}</dt><dd>{v}</dd></React.Fragment>)}</dl>
    </>
  );
}
