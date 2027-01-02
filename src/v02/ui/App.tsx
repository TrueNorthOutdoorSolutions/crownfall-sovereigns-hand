import {Prologue,showPrologue} from './Prologue';
import type { Destination } from './campaign/AfterBout';
import { chapterOf } from '../campaign/side';
import { canStartDuel } from './deckAccess';
import './showroom.css';
import { STUDIO } from '../studio';
import { deckLock } from '../economy/unlocks';
import { History } from './History';
import { Confirmations, useConfirm } from './Confirm';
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
import { loadMatch, readCheckpoint, setupFor, watchCheckpoint } from './session';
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
import { getProfile, useProfile } from '../economy/profile';
import type { Pack } from '../economy/packs';
import { Achievements, Challenges, AchievementToast, useAchievementBadge, useChallengeBadge } from './progress';
import { Codex } from './codex/Codex';
import { Settings } from './settings/Settings';

const Studio = STUDIO ? React.lazy(() => import('./Studio').then(m => ({ default: m.Studio }))) : null;
const W = 1600, H = 900;

/** Scale the desktop mat. Small screens switch to the scrolling layout in mobile.css. */
function Stage({ children, ribbons = true }: { children: React.ReactNode; ribbons?: boolean }) {
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const fit = () => setScale(Math.min(window.innerWidth / W, window.innerHeight / H));
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, []);
  return <div className="viewport"><div className="stage" style={{ transform: `translate(-50%, -50%) scale(${scale})` }}>{children}{ribbons && <AchievementToast />}</div></div>;
}

/** Both orientations work. Full screen is an optional player action. */
function FullScreen() {
  const [active, setActive] = useState(!!document.fullscreenElement);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const sync = () => setActive(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', sync);
    return () => document.removeEventListener('fullscreenchange', sync);
  }, []);
  if (!document.fullscreenEnabled) return null;
  const toggle = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
      setFailed(false);
    } catch { setFailed(true); }
  };
  return <button className="court-link phone-full" onClick={toggle} aria-pressed={active}>
    {failed ? 'Full screen unavailable' : active ? 'Exit full screen' : 'Full screen'}
  </button>;
}

function ArenaLink() {
  const ask = useConfirm();
  const [checking, setChecking] = useState(false);
  const pending = React.useRef<AbortController | null>(null);
  useEffect(() => () => {
    pending.current?.abort();
    pending.current = null;
  }, []);

  const visit = async () => {
    if (pending.current) return;
    const controller = new AbortController();
    pending.current = controller;
    setChecking(true);
    const timeout = window.setTimeout(() => controller.abort(), 4000);
    let paired: URL | undefined;
    let remote: URL | undefined;
    try {
      const target = new URL(import.meta.env.VITE_ARENA_URL?.trim() || '/vesper/', location.href);
      if (!['https:', 'http:'].includes(target.protocol) || target.username || target.password) throw new Error();
      if (target.origin !== location.origin) remote = target;
      const local = remote ? new URL('/vesper/', location.origin) : target;
      // Static hosts sometimes return our own index or a directory listing for a missing game.
      const response = await fetch(local, { signal: controller.signal, cache: 'no-store', redirect: 'error' });
      if (response.ok && response.headers.get('content-type')?.includes('text/html')) {
        const html = await response.text();
        const title = html.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1] ?? '';
        if (!controller.signal.aborted && /Arena of Ascension|Vesper/i.test(title) && /<script\b/i.test(html)) {
          paired = local;
        }
      }
    } catch { /* The paired player may be offline or unavailable on this host. */ }
    finally {
      window.clearTimeout(timeout);
    }
    if (pending.current !== controller) return;
    pending.current = null;
    setChecking(false);
    if (paired) return location.assign(paired.href);
    if (remote) {
      const url = remote.href;
      ask({
        title: 'Arena of Ascension',
        detail: 'The private Arena preview opens in another tab and may ask you to sign in. Return to this tab to continue Sovereign’s Hand.',
        accept: 'Open Arena', cancel: 'Stay here',
        proceed: () => window.open(url, '_blank', 'noopener,noreferrer'),
      });
    } else {
      ask({
        title: 'Arena unavailable',
        detail: 'We couldn’t reach Arena of Ascension. You can keep playing here or try again.',
        accept: 'Try again', cancel: 'Stay here', proceed: visit,
      });
    }
  };

  return <button className="court-link other-game" aria-label="Play our other game, Crownfall Arena of Ascension"
    aria-busy={checking} disabled={checking} onClick={visit}>
    <Crest/><span><small>{checking ? 'Connecting…' : 'Play our other game'}</small>Arena of Ascension</span><Sigil name="next"/>
  </button>;
}

const FACE: Record<DeckId, [string, number]> = { banner: ['sol', 3], ember: ['aurex', 3], iron: ['grimm', 3], veil: ['noctara', 3], vault: ['atlas', 3], brood: ['unwritten', 3] };
const SETS: [number, string][] = [[1, 'Set 1 · The Shattered Crown'], [2, 'Set 2 · Beneath the Arena']];
const newSeed = () => (Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0; // UI only: the engine itself never reads the clock

export function App() {
  const [intro,show]=useState(showPrologue);
  const finish=React.useCallback(()=>show(false),[]);
  if(intro)return <Prologue done={finish}/>;
  return <Confirmations><Game replay={()=>show(true)}/></Confirmations>;
}

function Game({replay}:{replay:()=>void}) {
  const ask = useConfirm();
  const [destination, navigate] = useState<Destination>();
  const [match, setMatch] = useState<(Ticket & { resume?: Resume }) | null>(null);
  const [saved, setSaved] = useState(loadMatch);
  const [welcome, setWelcome] = useState(false);
  const newPlayer = !STUDIO && !saved && offerTraining();
  const begin = (ticket: Ticket): void => {
    if (!ticket.bout && !canStartDuel(ticket.decks[0])) return;
    const expectedSave = readCheckpoint();
    const start = () => {
      if (readCheckpoint() !== expectedSave) return begin(ticket);
      setSaved(null);
      setMatch({ ...ticket, expectedSave });
    };
    if (!expectedSave) return start();
    ask({
      title: 'Replace saved match?',
      detail: saved && saved.expectedSave === expectedSave
        ? `Starting a new match will replace your round ${round(saved.resume.game)} save against ${saved.bout?.bout.rival ?? DECKS[saved.decks[1]].name}.`
        : 'Another match is saved on this device. Starting a new one replaces that progress.',
      accept: 'Start new match', cancel: 'Keep save', proceed: start,
    });
  };
  const [draft, setDraft] = useState<string>();
  const [mine, setMine] = useState<DeckId>('banner');
  const [hovered, hover] = useState<DeckId | null>(null);
  const [rivalPick, setRivalPick] = useState(0);
  const [rules, setRules] = useState(false);
  const [screen, setScreen] = useState<'studio' | 'menu' | 'arena' | 'shop' | 'collection' | 'decks' | 'campaign' | 'achievements' | 'challenges' | 'codex' | 'history' | 'settings'>(STUDIO ? 'studio' : 'menu');
  useEffect(() => {
    if (match || (screen !== 'menu' && screen !== 'arena')) return;
    const refresh = () => setSaved(previous =>
      readCheckpoint() === (previous?.expectedSave ?? null) ? previous : loadMatch());
    refresh();
    return watchCheckpoint(refresh);
  }, [match, screen]);
  useSoundtrack(!!match);
  const { muted } = useSettings();
  const achBadge = useAchievementBadge();
  const chBadge = useChallengeBadge();
  // A pack opening interrupted by a refresh resumes where it left off.
  const { lastOpening, reveal } = useProfile();
  const [recent, showRecent] = useState(false);
  const [opening, setOpening] = useState<Pack[] | null>(() => reveal?.paused ? null : lastOpening);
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
      <Stage ribbons={false}>
        <Match ticket={match} finishTraining={screen => { setMatch(null); setScreen(screen); }} key={match.seed} onExit={() => {
          const pending = loadMatch();
          setSaved(pending);
          if (pending || !match.bout) setScreen('menu');
          else navigate({ chapter: chapterOf(match.bout.bout.id) });
          setMatch(null);
        }}
          campaign={match.bout ? {
            setup: setupFor(match.bout),
            objective: match.bout.bout.objective, rivalName: match.bout.bout.rival,
            onWin: () => clearBout(match.bout!.bout.id, match.bout!.bout.reward).first,
            advance: target => { navigate(target); setSaved(null); setMatch(null); setScreen('campaign'); },
          } : undefined}
          onRematch={(swap) => {
            if (!match.bout && !canStartDuel(match.decks[swap ? 1 : 0])) return;
            begin({ decks: swap && !match.bout ? [match.decks[1], match.decks[0]] : match.decks, seed: newSeed(), bout: match.bout }); }} />
      </Stage>
    );
  }
  // Test aid: #fx=<card id> previews that card's Ascension celebration (e.g. #fx=crownless-3, #fx=bramble-2).
  const fxPreview = DEV_TOOLS && typeof location !== 'undefined' ? /#fx=([\w@-]+)/.exec(location.hash)?.[1] : undefined;
  if (fxPreview && CARDS[fxPreview]) {
    const star = (CARDS[fxPreview] as { star?: number }).star ?? 2;
    return <Stage><div className="menu"><div className="arena-bg menu-bg" /><AscendFx m={{ key: 1, cardId: fxPreview, star, mine: true }} fast={false} hold onDone={() => { location.hash = ''; location.reload(); }} /></div></Stage>;
  }
  if (Studio && screen === 'studio') return <Stage><React.Suspense fallback="Loading studio…"><Studio campaign={() => setScreen('campaign')} home={() => setScreen('menu')}/></React.Suspense></Stage>;
  if (opening) return <Stage><Opening packs={opening} onLeave={destination => { showRecent(destination === 'collection'); setOpening(null); setScreen(destination); }} /></Stage>;
  if (screen === 'history') return <Stage><History back={() => setScreen('menu')}
    briefing={target => { navigate(target); setScreen('campaign'); }}
    rematch={decks => begin({ decks, seed: newSeed() })}/></Stage>;
  if (screen === 'shop') return <Stage><Shop onBack={() => setScreen('menu')} onOpened={setOpening} /></Stage>;
  if (screen === 'collection') return <Stage><Collection recent={recent} onBack={() => { showRecent(false); setScreen('menu'); }} /></Stage>;
  if (screen === 'campaign') return <Stage ribbons={false}><Campaign destination={destination} onBack={() => { navigate(undefined); setScreen('menu'); }} onStart={(b) => begin({ decks: [b.playerDeck, b.bout.crowning ? b.bout.crowning[b.difficulty].deck : b.bout.deck], seed: newSeed(), bout: b })} /></Stage>;
  if (screen === 'achievements') return <Stage><Achievements onBack={() => setScreen('menu')} /></Stage>;
  if (screen === 'challenges') return <Stage><Challenges onBack={() => setScreen('menu')} /></Stage>;
  if (screen === 'settings') return <Stage><Settings replay={replay} onBack={() => { setSaved(loadMatch()); setScreen('menu'); }} /></Stage>;
  if (screen === 'codex') return <Stage><Codex
    choose={deck => { setMine(deck); setRivalPick(0); setScreen('arena'); }}
    build={id => { setDraft(id); setScreen('decks'); }}
    onBack={() => setScreen('menu')} /></Stage>;
  if (screen === 'decks') return <Stage><Decks champion={draft} onBack={() => { setDraft(undefined); setScreen('menu'); }} onPlay={(deck, opp) => { setDraft(undefined); setScreen('decks'); begin({ decks: [deck, opp], seed: newSeed() }); }} /></Stage>;
  const selectDeck = (d: DeckId) => { setMine(d); setRivalPick(0); };
  const opponent = other(mine);
  const lock = (id: string) => deckLock(getProfile(), id);
  const duel = screen === 'arena';
  const featured = duel ? mine : hovered ?? mine;
  const modes = [
    ['collection', 'Collection'], ['decks', 'Decks'], ['codex', 'Codex'], ['challenges', 'Challenges'],
    ['achievements', 'Achievements'], ['shop', 'Shop'], ['history', 'Match history'], ['settings', 'Settings'],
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
            <ArenaLink/>}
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
          {STUDIO && <button className="court-link" onClick={() => setScreen('studio')}>Developer studio</button>}
          <FullScreen/>
        </header>
        {!duel ? <>
          <section className="court-main">
            <h1><Wordmark/></h1>
            <button className="royal-action" aria-label="Play vs AI — Play Battle" onClick={() => setScreen('arena')}><Sigil name="battle"/> Play vs AI <Sigil name="next"/></button>
            <button className="court-secondary" onClick={() => setScreen('campaign')}><Sigil name="codex"/> Campaign</button>
            {lastOpening && <button className="resume-packs" onClick={() => setOpening(lastOpening)}>
              <Sigil name="shop"/> Resume packs <span>{(reveal?.index ?? 0) + 1} / {lastOpening.length}</span>
            </button>}
            <button className="court-link init-replay" onClick={() => setWelcome(true)}>{newPlayer ? 'Start guided match' : 'Guided match'} <span>›</span></button>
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
          <footer className="court-companion"><ArenaLink/></footer>
        </> : <>
          <section className="choose">
            <small>Play vs AI</small>
            <h1>Choose your deck</h1>
            {SETS.map(([n, name]) => <div key={n} className="choose-set">
              <h2>{name}</h2>
              {(STARTER_DECK_IDS as DeckId[]).filter(d => (DECKS[d].set ?? 1) === n).map(d =>
                <button className="choose-row" key={d} onClick={() => selectDeck(d)} aria-pressed={d === mine}>
                  <img src={cover(d)} alt=""/>
                  <span><b>{DECKS[d].name}</b>{lock(d) || DECKS[d].origins}</span>
                  <i aria-hidden="true">{lock(d) ? '🔒' : mine === d ? '◆' : '◇'}</i>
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
            {lock(mine) ? <button className="royal-action primary big" onClick={() => setScreen('campaign')}>{lock(mine)} to unlock ›</button> :
            <button className="royal-action primary big" onClick={() => begin({decks:[mine,opponent],seed:newSeed()})}><Sigil name="battle"/> Begin battle <Sigil name="next"/></button>}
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
