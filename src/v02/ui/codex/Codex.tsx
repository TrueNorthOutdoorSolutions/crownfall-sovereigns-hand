import { championVoice, hasVoice, stopVoice } from '../audio';
import { useSettings } from '../../settings';
import { useProgress } from '../../progress/stats';
import { SetPreview } from '../collect/SetPreview';
import { Sigil } from '../Regalia';
import React, { useEffect, useMemo, useState } from 'react';
import { ALL_LINES, ORIGIN_COLORS } from '../../content/cards';
import type { ChampionLine } from '../../content/cards';
import { TRAIT_ICONS, portraitImage } from '../cardart';
import { CardShelf } from '../CardReader';
import { GLOSSARY, artUrl } from '../cardview';
import { RulesModal } from '../Match';
import { Wallet } from '../collect/Shop';
import './codex.css';

// The Codex: every champion with its cards and story, the Origins and Classes, and the rules and keywords.
// Champion stories come from prototype-v0.2/lore/champions/*.md (approved by the owner 2026-10-11) and load on demand.
const LORE = import.meta.glob('../../../../prototype-v0.2/lore/champions/*.md', { query: '?raw', import: 'default' }) as Record<string, () => Promise<string>>;
const loreFile = (canonId: string) => Object.entries(LORE).find(([path]) => path.endsWith(`/${canonId}.md`))?.[1];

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

export function Codex({ onBack }: { onBack: () => void }) {
  const [tab, setTab] = useState<Tab>('champions');
  const [edition, setEdition] = useState<'s1' | 's2'>('s1');
  const [pick, setPick] = useState<string | null>(null);
  const [rules, setRules] = useState(false);
  const [preview, setPreview] = useState(false);
  if (preview) return <SetPreview source="Codex" initial={CHAMPIONS.find(c => c.id === pick)?.s1.name} back={() => setPreview(false)}/>;
  return (
    <div className="screen hall hall-codex codex">
      <div className="screen-top">
        <button type="button" className="btn" onClick={pick ? () => setPick(null) : onBack}>{pick ? '← Codex' : '← Menu'}</button><h2><Sigil name="codex"/>Codex</h2>
        {!pick && <div className="cx-tabs">{(['champions', 'traits', 'rules'] as Tab[]).map((t) => <button type="button" key={t} className={`chip ${tab === t ? 'on' : ''}`} onClick={() => setTab(t)}>{t === 'champions' ? 'Champions' : t === 'traits' ? 'Origins & Classes' : 'Rules & Keywords'}</button>)}</div>}
        <div className="spacer" /><button className="btn gold" onClick={() => setPreview(true)}>Set 2 preview</button><Wallet />
      </div>
      <div key={pick ?? tab} className="screen-body">
        {pick ? <ChampionPage id={pick} /> : tab === 'champions' ? <ChampionGrid onPick={setPick} /> : tab === 'traits' ? <Traits onPick={setPick} edition={edition} setEdition={setEdition}/> : <Rules onRules={() => setRules(true)} />}
      </div>
      {rules && <RulesModal onClose={() => setRules(false)} />}
    </div>
  );
}

// Cosmetic milestones use completed matches already recorded by the profile.
function useMastery() {
  const { stats } = useProgress();
  return (id: string) => {
    const played = !!stats.set.champions_played?.includes(id);
    const wins = stats.sum['wins_with.' + id] ?? 0;
    const awakened = stats.sum['awaken.' + id] ?? 0;
    return { played, wins, awakened, complete: played && wins > 0 && awakened > 0 };
  };
}

function ChampionGrid({ onPick }: { onPick: (id: string) => void }) {
  const mastery = useMastery();
  const [unfinished, setUnfinished] = useState(false);
  const [query, setQuery] = useState('');
  const [tier, setTier] = useState<number | 0>(0);
  const [origin, setOrigin] = useState('');
  const origins = useMemo(() => [...new Set(CHAMPIONS.flatMap((c) => c.s1.origins))].sort(), []);
  const list = CHAMPIONS.filter((c) => (!unfinished || !mastery(c.id).complete) && ([c.s1.name, c.s1.title, c.s2?.title].join(' ')).toLowerCase().includes(query.trim().toLowerCase()) && (!tier || c.s1.tier === tier) && (!origin || c.s1.origins.includes(origin)));
  return (
    <>
      <div className="coll-filters">
        <input type="search" placeholder="Champion or title" aria-label="Find a champion" value={query} onChange={e => setQuery(e.target.value)} />
        <button type="button" className={`chip ${tier === 0 ? 'on' : ''}`} onClick={() => setTier(0)}>All tiers</button>
        {TIERS.map((t) => <button type="button" key={t} className={`chip ${tier === t ? 'on' : ''}`} onClick={() => setTier(t)}>Tier {ROMAN[t]}</button>)}
        <span style={{ width: 16 }} />
        <select className="cx-select" value={origin} onChange={(e) => setOrigin(e.target.value)} aria-label="Filter by Origin">
          <option value="">Every Origin</option>
          {origins.map((o) => <option key={o} value={o}>{nice(o)}</option>)}
        </select>
        <button className={'chip' + (unfinished ? ' on' : '')} aria-pressed={unfinished} onClick={() => setUnfinished(!unfinished)}>Unmastered</button>
        <span className="cx-count">{list.length} of {CHAMPIONS.length} champions</span>
      </div>
      <div className="cx-grid">
        {!list.length && <p>No champions match these filters.</p>}
        {list.map((c) => (
          <button type="button" key={c.id} className="cx-champ" onClick={() => onPick(c.id)} style={{ ['--oc' as string]: ORIGIN_COLORS[c.s1.origins[0]] ?? '#c9a24a' }}>
            <span className="cx-portrait" style={{ backgroundImage: `url(${portraitImage(c.id) ?? artUrl(c.id, 1)})` }} />
            {mastery(c.id).complete && <span className="cx-medal"><Sigil name="achievements"/> Mastered</span>}
            <b>{c.s1.name}</b><small>{c.s1.title}</small>
            <span className="cx-meta">Tier {ROMAN[c.s1.tier]} · {c.s1.origins.map(nice).join(' / ')}</span>
          </button>
        ))}
      </div>
    </>
  );
}

function ChampionPage({ id }: { id: string }) {
  const c = CHAMPIONS.find((x) => x.id === id)!;
  const record = useMastery()(id);
  const settings = useSettings();
  useEffect(() => stopVoice, [id]);
  const [lore, setLore] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    const f = loreFile(id);
    if (f) f().then((t) => live && setLore(t)); else setLore('');
    return () => { live = false; };
  }, [id]);
  const ids = (l: ChampionLine) => { const lid = l.lineId ?? l.canonId; return l.forms.map((f) => (f.star === 1 ? lid : `${lid}-${f.star}`)); };
  return (
    <div className="cx-page">
      <header className="cx-head" style={{ ['--oc' as string]: ORIGIN_COLORS[c.s1.origins[0]] ?? '#c9a24a' }}>
        <span className="cx-portrait big" style={{ backgroundImage: `url(${portraitImage(c.id + '-3') ?? artUrl(c.id, 3)})` }} />
        <div>
          <h3>{c.s1.name}</h3><div className="cx-title">{c.s1.title}</div>
          {hasVoice(id) && <button className="btn cx-hear" disabled={settings.muted || !settings.voice}
            onClick={() => championVoice(id, false, true)}>{settings.muted || !settings.voice ? 'Voices muted' : '▶ Hear entrance'}</button>}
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
      <section>
      <div className="section-h">The Shattered Crown · Set 1</div>
      <div className="cx-cards"><CardShelf ids={ids(c.s1)} label="Set 1" size="md"/></div>
      {c.s2 && <>
        <div className="section-h">Beneath the Arena · Set 2 preview <small className="cx-note">{c.s2.title}</small></div>
        <div className="cx-cards"><CardShelf ids={ids(c.s2)} label="Set 2" size="md"/></div>
      </>}
      </section>
      <article>
      <div className="section-h">Story</div>
      {lore === null ? <p className="note">Opening the archive…</p> : lore ? <Lore text={lore} /> : <p className="note">This champion's story has not been written yet.</p>}
      </article>
    </div>
  );
}

/** Renders a lore file's simple Markdown, without the drafting notes meant for the owner. */
function Lore({ text }: { text: string }) {
  const blocks = text
    .replace(/\r/g, '')
    .replace(/^(## [^\n]+)\n/gm, '$1\n\n')
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter((b) => b && !/^#\s/.test(b) && !/^\*[^*]+\*$/.test(b) && !/Status:\s*PROPOSED/i.test(b))
    .map((b) => b.replace(/\s*\[canon[^\]]*\]/gi, '').replace(/^PROPOSED:\s*/i, ''));
  const inline = (s: string) => s.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g).map((part, i) =>
    part.startsWith('**') ? <b key={i}>{part.slice(2, -2)}</b> : part.startsWith('*') && part.length > 2 ? <i key={i}>{part.slice(1, -1)}</i> : part);
  return (
    <div className="cx-lore">
      {blocks.map((b, i) => b.startsWith('## ') ? <h4 key={i}>{b.slice(3)}</h4>
        : b.startsWith('>') ? <blockquote key={i}>{inline(b.replace(/^>\s?/gm, ''))}</blockquote>
        : /^[-*] /.test(b) ? <ul key={i}>{b.split('\n').map((li, j) => <li key={j}>{inline(li.replace(/^[-*] /, ''))}</li>)}</ul>
        : <p key={i}>{inline(b)}</p>)}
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
