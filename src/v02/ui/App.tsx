import { Crest, Sigil, Wordmark } from './Regalia';
import { useSoundtrack } from './audio';
import { setSetting, useSettings } from '../settings';
import { cardImage, portraitImage } from './cardart';
import React, { useEffect, useState } from 'react';
import { CARDS, DECKS, RULES_VERSION, STARTER_DECK_IDS } from '../content/cards';
import type { DeckId } from '../content/cards';
import { Welcome, offerTraining, rememberTraining } from './Training';
import { TRAINING_SEED } from './trainingPlan';
import { Match, RulesModal } from './Match';
import { artUrl } from './cardview';
import { Collection } from './collect/Collection';
import { Campaign } from './campaign/Campaign';
import { loadMatch, setupFor } from './session';
import type { Resume, Ticket } from './session';
import { round } from '../rules/engine';
import { DEV_TOOLS } from '../devtools';
import { clearBout } from '../economy/profile';
import { Decks } from './collect/Decks';
import { Opening } from './collect/Opening';
import { Shop, Wallet } from './collect/Shop';
import './collect/collect.css';
import './phone.css';
import { AscendFx } from './AscendFx';
import { getProfile } from '../economy/profile';
import type { Pack } from '../economy/packs';
import { Achievements, Challenges, AchievementToast, useAchievementBadge, useChallengeBadge } from './progress';
import { Codex } from './codex/Codex';
import { Settings } from './settings/Settings';

const W = 1600, H = 900;
/** Menu stage on a sideways phone: 640 tall (text about 40% larger than the 900-tall stage), at least 1200 wide; a
 *  16:9 phone that is too narrow for that keeps 1200 wide and grows taller instead. */
const MENU_H = 640, MENU_MIN_W = 1200;

/** Fixed 1600×900 stage scaled to fit the window, so the battlefield layout never breaks.
 *  Phones (2026-12-16): a phone held sideways is wider than 16:9, so during a match the stage stretches to the
 *  phone's full width and the side panel uses the extra room to draw its text larger (phone.css). A phone held
 *  upright is asked to turn sideways. */
function Stage({ children, match = false }: { children: React.ReactNode; match?: boolean }) {
  const [view, setView] = useState({ scale: 1, wide: W, high: H, phone: false, upright: false });
  const [stayUpright, setStayUpright] = useState(false);
  useEffect(() => {
    const fit = () => {
      const w = window.innerWidth, h = window.innerHeight;
      const phone = Math.min(w, h) <= 500;
      const upright = h > w && w <= 600;
      // Menus on a sideways phone: a shorter stage (MENU_H tall, as wide as the phone) so their text draws larger.
      if (phone && !match && !upright) {
        const scale = Math.min(h / MENU_H, w / MENU_MIN_W);
        setView({ scale, wide: w / scale, high: h / scale, phone, upright });
        return;
      }
      const scale = Math.min(w / W, h / H);
      setView({ scale, wide: phone ? Math.min(W * 1.3, w / scale) : W, high: H, phone, upright });
    };
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, [match]);
  const sidePx = view.wide - 1280;
  const vars = { '--wide': `${view.wide}px`, '--side-px': `${sidePx}px`, '--side-zoom': String(Math.max(1, Math.min(2, sidePx / 320))) } as React.CSSProperties;
  return <div className="viewport">
    <div className={view.phone ? (match ? 'stage phone' : 'stage phone menu-phone') : 'stage'} style={{ ...vars, ...(view.phone && !match && !view.upright ? { width: view.wide, height: view.high } : {}), transform: `translate(-50%, -50%) scale(${view.scale})` }}>{children}<AchievementToast /></div>
    {view.upright && !stayUpright && <TurnSideways onStay={() => setStayUpright(true)} />}
  </div>;
}

/** Shown on a phone held upright: the arena is built for a sideways screen. */
function TurnSideways({ onStay }: { onStay: () => void }) {
  const canFull = typeof document !== 'undefined' && !!document.fullscreenEnabled;
  const goFull = async () => {
    try {
      await document.documentElement.requestFullscreen();
      await (screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> }).lock?.('landscape');
    } catch { /* not supported: the player turns the phone by hand */ }
  };
  return <div className="turn-sideways" role="dialog" aria-modal="true" aria-labelledby="turn-title">
    <div className="ts-phone" aria-hidden="true"><span /></div>
    <h2 id="turn-title">Turn your phone sideways</h2>
    <p>The arena is built for a sideways screen, so your cards and choices have room to breathe.</p>
    {canFull && <button type="button" className="primary" onClick={goFull}>Play full screen</button>}
    <button type="button" className="ghost" onClick={onStay}>Stay upright</button>
  </div>;
}

const FACE: Record<DeckId, [string, number]> = { banner: ['sol', 3], ember: ['aurex', 3], iron: ['grimm', 3], veil: ['noctara', 3], vault: ['atlas', 3], brood: ['unwritten', 3] };
const SETS: [number, string][] = [[1, 'Set 1 · The Shattered Crown'], [2, 'Set 2 · Beneath the Arena']];
const newSeed = () => (Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0; // UI only: the engine itself never reads the clock

export function App() {
  const [match, setMatch] = useState<(Ticket & { resume?: Resume }) | null>(null);
  const [saved, setSaved] = useState(loadMatch);
  const [welcome, setWelcome] = useState(() => !saved && offerTraining());
  const begin = (ticket: Ticket) => {
    if (saved && !window.confirm('Start a new match? This replaces your saved match on this device.')) return;
    setSaved(null);
    setMatch(ticket);
  };
  const [mine, setMine] = useState<DeckId>('banner');
  const [hovered, hover] = useState<DeckId | null>(null);
  const [rivalPick, setRivalPick] = useState(0);
  const [rules, setRules] = useState(false);
  const [screen, setScreen] = useState<'menu' | 'arena' | 'shop' | 'collection' | 'decks' | 'campaign' | 'achievements' | 'challenges' | 'codex' | 'settings'>('menu');
  useSoundtrack(!!match);
  const { muted } = useSettings();
  const achBadge = useAchievementBadge();
  const chBadge = useChallengeBadge();
  // A pack opening interrupted by a refresh resumes where it left off.
  const [opening, setOpening] = useState<Pack[] | null>(() => getProfile().lastOpening);
  // The AI plays another starter deck of the same set: its partner first (Banner/Ember, Iron/Veil, Vault/Brood),
  // and "Change rival" steps through the rest.
  const rivalsOf = (d: DeckId): DeckId[] => {
    const set = (STARTER_DECK_IDS as DeckId[]).filter((x) => (DECKS[x].set ?? 1) === (DECKS[d].set ?? 1));
    const partner = set[set.indexOf(d) ^ 1];
    const rest = set.filter((x) => x !== d);
    return partner && partner !== d ? [partner, ...rest.filter((x) => x !== partner)] : rest;
  };
  const other = (d: DeckId): DeckId => { const r = rivalsOf(d); return r.length ? r[rivalPick % r.length] : d; };

  if (welcome && !opening) {
    const close = () => { rememberTraining(); setWelcome(false); };
    return <Stage><Welcome skip={close} start={() => {
      close();
      begin({ decks: ['banner', 'ember'], seed: TRAINING_SEED, training: true });
    }} /></Stage>;
  }
  if (match) {
    return (
      <Stage match>
        <Match ticket={match} finishTraining={screen => { setMatch(null); setScreen(screen); }} key={match.seed} onExit={() => {
          const pending = loadMatch();
          setSaved(pending);
          if (pending || match.training) setScreen('menu');
          setMatch(null);
        }}
          campaign={match.bout ? {
            setup: setupFor(match.bout),
            objective: match.bout.bout.objective, rivalName: match.bout.bout.rival,
            onResult: (won) => { if (won) clearBout(match.bout!.bout.id, match.bout!.bout.reward); },
          } : undefined}
          onRematch={(swap) => setMatch({ decks: swap && !match.bout ? [match.decks[1], match.decks[0]] : match.decks, seed: newSeed(), bout: match.bout })} />
      </Stage>
    );
  }
  // Test aid: #fx=<card id> previews that card's Ascension celebration (e.g. #fx=crownless-3, #fx=bramble-2).
  const fxPreview = DEV_TOOLS && typeof location !== 'undefined' ? /#fx=([\w@-]+)/.exec(location.hash)?.[1] : undefined;
  if (fxPreview && CARDS[fxPreview]) {
    const star = (CARDS[fxPreview] as { star?: number }).star ?? 2;
    return <Stage><div className="menu"><div className="arena-bg menu-bg" /><AscendFx m={{ key: 1, cardId: fxPreview, star, mine: true }} fast={false} hold onDone={() => { location.hash = ''; location.reload(); }} /></div></Stage>;
  }
  if (opening) return <Stage><Opening packs={opening} onDone={() => { setOpening(null); setScreen('collection'); }} /></Stage>;
  if (screen === 'shop') return <Stage><Shop onBack={() => setScreen('menu')} onOpened={setOpening} /></Stage>;
  if (screen === 'collection') return <Stage><Collection onBack={() => setScreen('menu')} /></Stage>;
  if (screen === 'campaign') return <Stage><Campaign onBack={() => setScreen('menu')} onStart={(b) => begin({ decks: [b.playerDeck, b.bout.crowning ? b.bout.crowning[b.difficulty].deck : b.bout.deck], seed: newSeed(), bout: b })} /></Stage>;
  if (screen === 'achievements') return <Stage><Achievements onBack={() => setScreen('menu')} /></Stage>;
  if (screen === 'challenges') return <Stage><Challenges onBack={() => setScreen('menu')} /></Stage>;
  if (screen === 'settings') return <Stage><Settings onBack={() => { setSaved(loadMatch()); setScreen('menu'); }} /></Stage>;
  if (screen === 'codex') return <Stage><Codex onBack={() => setScreen('menu')} /></Stage>;
  if (screen === 'decks') return <Stage><Decks onBack={() => setScreen('menu')} onPlay={(deck, opp) => { setScreen('decks'); begin({ decks: [deck, opp], seed: newSeed() }); }} /></Stage>;
  const selectDeck = (d: DeckId) => { setMine(d); setRivalPick(0); };
  const opponent = other(mine);
  const duel = screen === 'arena';
  const featured = duel ? mine : hovered ?? mine;
  const modes = [
    ['collection', 'Collection'], ['decks', 'Decks'], ['codex', 'Codex'], ['challenges', 'Challenges'],
    ['achievements', 'Achievements'], ['shop', 'Shop'], ['settings', 'Settings'],
  ] as const;
  const face = (d: DeckId) => FACE[d][0] + '-3';
  const cover = (d: DeckId) => portraitImage(face(d)) ?? artUrl(...FACE[d]);
  return (
    <Stage>
      <main className={duel ? 'court duel' : 'court home'}>
        <div className="court-scene" aria-hidden="true" />
        <div className="showcase" key={featured} aria-hidden="true">
          {['', '-2', '-3'].map(rank => <img key={rank} src={cardImage(FACE[featured][0] + rank)} alt=""/>)}
        </div>
        <div className="court-sky" aria-hidden="true">
          {Array.from({length: 22}, (_,i) => <i key={i} style={{left: (35 + (i*37)%64)+'%', bottom: (i*17)%62+'%', animationDelay: -i*1.37+'s'}}/>)}
        </div>
        <header className="court-top">
          {duel ? <button className="court-link" onClick={() => setScreen('menu')}>← &nbsp; Home</button> :
            <button className="court-link" aria-label="Arena of Ascension — Enter Arena" onClick={() => location.assign(import.meta.env.VITE_ARENA_URL || (import.meta.env.DEV ? location.protocol + '//' + location.hostname + ':3240/' : '/'))}>
              <Crest/> Arena of Ascension <Sigil name="next"/>
            </button>}
          {saved && <button className="resume-match" onClick={() => {
            const current = loadMatch();
            if (!current) { setSaved(null); return; }
            setScreen(current.bout ? 'campaign' : 'menu');
            setMatch(current);
            setSaved(null);
          }}>
            <Sigil name="battle"/><span>Resume match<small>{saved.training ? 'Guided match' : saved.bout?.bout.title ?? DECKS[saved.decks[0]].name} · Round {round(saved.resume.game)}</small></span>
            <Sigil name="next"/>
          </button>}
          <Wallet/>
          <button className="court-link" aria-pressed={muted} onClick={() => setSetting('muted', !muted)}>{muted ? 'Sound off' : 'Sound on'}</button>
          <button className="court-link" onClick={() => setRules(true)}>How to play</button>
        </header>
        {!duel ? <>
          <section className="court-main">
            <h1><Wordmark/></h1>
            <button className="royal-action" aria-label="Play vs AI — Play Battle" onClick={() => setScreen('arena')}><Sigil name="battle"/> Play vs AI <Sigil name="next"/></button>
            <button className="court-secondary" onClick={() => setScreen('campaign')}><Sigil name="codex"/> Campaign</button>
            <button className="court-link init-replay" onClick={() => setWelcome(true)}>Guided match <span>›</span></button>
          </section>
          <aside className="court-cast" aria-label="Featured champions">
            <div key={featured} aria-live="polite"><b>{CARDS[face(featured)].name}</b></div>
            <div className="court-faces">{(STARTER_DECK_IDS as DeckId[]).map(d =>
              <button key={d} aria-label={CARDS[face(d)].name} title={CARDS[face(d)].name} aria-pressed={mine === d} onMouseEnter={() => hover(d)} onMouseLeave={() => hover(null)} onFocus={() => hover(d)} onBlur={() => hover(null)} onClick={() => selectDeck(d)}>
                <img alt="" src={cover(d)}/>
              </button>)}</div>
          </aside>
          <nav className="court-dock" aria-label="Main menu">
            {modes.map(([id,label]) => <button key={id} onClick={() => setScreen(id)}>
              <Sigil name={id}/>{label}
              {((id === 'achievements' && achBadge > 0) || (id === 'challenges' && chBadge > 0)) && <i aria-label="New"/>}
            </button>)}
          </nav>
        </> : <>
          <section className="choose">
            <small>Play vs AI</small>
            <h1>Choose your deck</h1>
            {SETS.map(([n, name]) => <div key={n} className="choose-set">
              <h2>{name}</h2>
              {(STARTER_DECK_IDS as DeckId[]).filter(d => (DECKS[d].set ?? 1) === n).map(d =>
                <button className="choose-row" key={d} onClick={() => selectDeck(d)} aria-pressed={d === mine}>
                  <img src={cover(d)} alt=""/>
                  <span><b>{DECKS[d].name}</b>{DECKS[d].origins}</span>
                  <i aria-hidden="true">{mine === d ? '◆' : '◇'}</i>
                </button>)}
            </div>)}
          </section>
          <section className="duel-info">
            <div key={mine} aria-live="polite">
              <small>{DECKS[mine].set === 2 ? 'Set 2 deck · Set 1 cards shown' : 'Your deck'}</small>
              <h2>{DECKS[mine].name}</h2><p>{DECKS[mine].pitch}</p>
            </div>
            <div className="duel-opponent">
              <img src={cover(opponent)} alt=""/>
              <span><small>AI rival</small><b>{DECKS[opponent].name}</b></span>
              {rivalsOf(mine).length > 1 && <button className="court-link" onClick={() => setRivalPick(n => n+1)}>Change rival ↻</button>}
            </div>
            <button className="royal-action primary big" onClick={() => begin({decks:[mine,opponent],seed:newSeed()})}><Sigil name="battle"/> Begin battle <Sigil name="next"/></button>
          </section>
          <footer className="duel-foot">
            <button onClick={() => setScreen('decks')}>My decks</button>
            <button onClick={() => setScreen('shop')}>Shop</button>
            <span>Rules {RULES_VERSION} · Progress saves in this browser</span>
          </footer>
        </>}
        {rules && <RulesModal onClose={() => setRules(false)} />}
      </main>
    </Stage>
  );
}
