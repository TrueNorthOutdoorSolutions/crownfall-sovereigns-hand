import {hasEntrance} from './modelSource';
import {hasSculpt} from './courtRoster';
import { decisions, practiceFrom, type Decision } from './practice';
import { PracticePicker } from './PracticePicker';
import { MasteryResults } from './codex/Mastery';
import { AttackPath, CrownSeal, FallenCrown } from './LivingCrown';
import { AchievementToast } from './progress/AchievementToast';
import { battleById } from '../campaign/oath';
import { AfterBout, StoryOutcome, followUp, type Destination } from './campaign/AfterBout';
import { canStartDuel } from './deckAccess';
import { getProfile } from '../economy/profile';
import { deckLock, prizes } from '../economy/unlocks';
import { commandChanges, type CommandChange } from './commandReview';
import { rememberBattle, reviewOf } from './battleHistory';
import { useConfirm } from './Confirm';
import { checkpoint, readCheckpoint, watchCheckpoint, type SaveStatus, type Resume, type Ticket } from './session';
import { DEV_TOOLS } from '../devtools';
import { Crest, Sigil } from './Regalia';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CARDS, DECKS, champion, isChampionCard } from '../content/cards';
import {
  actor, apply, ascendBlockReason, newGame, legalActions, zonesFor, attackBlockReason, canAttack, canBlock, findChampion, guard, handPlayability, might, nextAscension,
  predictClash, round, top, SCHEME_ZONES, unblockedShards,
} from '../rules/engine';
import type { Action, ChampionInPlay, GameState, LogEntry, PlayerIndex } from '../rules/types';
import { chooseAction } from '../ai/bot';
import { Guide } from './Training';
import { guidedAction, lesson, matchesMove } from './trainingPlan';
import { CardReader, CardShelf, KeywordHelp } from './CardReader';
import { CardFace, ChampionToken, GLOSSARY } from './cardview';
import { eventText, ReviewButton, Recap } from './MatchReview';
import { humanize } from './text';
import { Clash, clashView } from './Clash';
import { sound } from './effects';
import { publicCues } from './cardAudio';
import { speakCard, announce, stopVoice, useBattleTempo } from './audio';
import { Deployment, summonTime } from './Deployment';
import { AscendFx } from './AscendFx';
import { cardBackUrl, portraitImage } from './cardart';
import { getSettings, setSetting, useSettings } from '../settings';
import type { AscendMoment } from './AscendFx';
import { rewardMatch } from '../economy/profile';
import { applySetup, judge, objectiveText } from '../campaign/setup';
import type { Verdict } from '../campaign/setup';
import type { Bout, BoutSetup, Objective } from '../campaign/act1';
import { getProgress, type Stats, commitMatch, summarizeMatch, trackField } from '../progress/stats';
import type { FieldTracker } from '../progress/stats';

const ME: PlayerIndex = 0;
const AI: PlayerIndex = 1;
const champLabel = (c: ChampionInPlay) => `${top(c).name} ${'★'.repeat(top(c).star)}`;

type Inspect = { kind: 'card'; id: string; live?: { might: number; guard: number } } | null;

function Forecast({ game, attacker, defender, blocking = false }: {
  game: GameState; attacker: ChampionInPlay; defender: ChampionInPlay; blocking?: boolean;
}) {
  const r = predictClash(game, attacker, defender, { blocking });
  const ambushed = r.ambush && r.defenderFalls;
  const row = (unit: ChampionInPlay, falls: boolean, hit: number, defense: number, stopped = false) => {
    const shield = unit.shield && !stopped && hit > 0 && hit >= defense;
    const outcome = falls ? 'Falls' : shield ? 'Shield breaks' : 'Survives';
    const detail = stopped ? 'Ambush prevents the return strike' : `${hit} Might vs ${defense} Guard`;
    return <span title={detail}>
      <span>{unit.owner === ME ? 'You' : 'Rival'} · {top(unit).name}</span>
      <em className={falls ? 'falls' : shield ? 'shield' : ''}>{outcome}</em>
    </span>;
  };
  const att = row(attacker, r.attackerFalls, r.dm, r.ag, ambushed);
  const def = row(defender, r.defenderFalls, r.am, r.dg);
  return <span className="forecast" aria-label="Predicted outcome">
    {attacker.owner === ME ? <>{att}{def}</> : <>{def}{att}</>}
    {ambushed && <small>Ambush prevents a return strike.</small>}
    {blocking && (r.defenderFalls && !r.attackerFalls
      ? <small>Breakthrough · 1 shard breaks</small>
      : <small className="safe-block">Attack blocked · 0 shards lost</small>)}
  </span>;
}

function phaseHint(s: GameState): string {
  if (s.phase === 'over') return '';
  const p = actor(s);
  if (p !== ME) return s.pending ? 'Your rival is deciding…' : `Your rival's turn — ${s.phase === 'main' ? 'Main step' : s.phase === 'battle' ? 'Battle' : 'After battle'}.`;
  if (s.pending) return 'Choose how to respond.';
  if (s.phase === 'main') return 'Main step: play cards from your hand, Ascend one champion if you like, then go to battle.';
  if (s.phase === 'battle') return 'Battle: select one of your ready champions, then choose its target — the rival Crown or a rival champion.';
  return 'After battle: you may Ascend a champion that was here when your turn began (even if it attacked). Then end your turn.';
}

export interface CampaignHooks { setup?: BoutSetup; objective: Objective; rivalName: string; onWin: () => boolean; advance: (target: Destination) => void }
// Stay upright when the underlying card turns sideways. Always show the
// difference from the printed form, including auras and temporary effects.
function FieldBonus({ game, unit }: { game: GameState; unit: ChampionInPlay }) {
  const card = top(unit);
  const attack = might(game, unit) - card.might;
  const defense = guard(game, unit) - card.guard;
  if (!attack && !defense) return null;
  const label = (value: number, stat: string) =>
    <span className={value < 0 ? 'penalty' : ''}>{value > 0 ? '+' : '−'}{Math.abs(value)} {stat}</span>;
  return <div key={attack + '/' + defense} className="field-bonus" role="status">
    {!!attack && label(attack, 'Might')}{!!defense && label(defense, 'Guard')}
  </div>;
}

type Attempt = Decision & { original: { won: boolean; rounds: number; shards: number[] } };

export function Match({ ticket, onExit, onRematch, campaign, finishTraining, practice }: {
  practice?: Attempt;
  ticket: Ticket & { resume?: Resume };
  finishTraining: (screen: 'arena' | 'collection') => void;
  onExit: () => void;
  onRematch: (swap: boolean) => void;
  campaign?: CampaignHooks;
}) {
  const { decks, seed, training, resume } = ticket;
  const ask = useConfirm();
  const [game, setGame] = useState<GameState>(() => resume?.game ?? applySetup(newGame({ seed, decks, first: training ? 0 : undefined }), campaign?.setup));
  const moves = useRef(resume?.actions.slice() ?? []);
  const commands = useRef<CommandChange[]>(resume?.commands.slice() ?? []);
  const [review, setReview] = useState<'round' | 'command'>();
  const expectedSave = useRef(ticket.expectedSave);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('saved');
  const saved = saveStatus === 'saved';
  const saveWarning = saveStatus === 'changed'
    ? 'The saved match changed in another tab. This tab won’t overwrite it.'
    : 'This device couldn’t save the latest moves.';
  const [step, setStep] = useState(resume?.step ?? 0);
  const [guided, setGuided] = useState(resume?.guided ?? !!training);
  const expected = useMemo(() => guided ? guidedAction(game, lesson[step]) : undefined, [guided, game, step]);
  // The two opening plays are independent. Setting the Scheme first leaves the
  // champion lesson active, then skips the already completed Scheme lesson.
  const next = lesson[step + 1];
  const earlyScheme = expected?.type === 'deploy' && next?.move === 'setScheme' ? guidedAction(game, next) : undefined;
  const alreadySet = next?.move === 'setScheme' && game.players[ME].schemes.some(sc => sc.card === next.card);
  const coaching = guided && (!!expected || step === lesson.length);
  const advance = () => {
    if (expected) setStep(step + (alreadySet ? 2 : 1));
    else if (guided) setGuided(false);
  };
  const assisted = useRef(!!practice || !!resume?.assisted);
  const [choices, setChoices] = useState<Decision[]>();
  const [attempt, setAttempt] = useState<{ choice: Attempt; at: Resume; run: number }>();
  const deal = () => applySetup(newGame({ seed, decks }), campaign?.setup);
  const [unlock] = useState(() => {
    const prize = prizes.find((_, i) => ticket.bout?.bout.id === 'c' + (i + 1) + '-crowning');
    return prize && deckLock(getProfile(), prize) ? DECKS[prize].name : undefined;
  });
  const [firstClear, setFirstClear] = useState(false);
  const judged = useRef(false);
  const [verdict, setVerdict] = useState<Verdict>({ done: false });
  // Campaign objectives: judged after every change; a met survive goal ends the match as a win.
  useEffect(() => {
    if (!campaign || verdict.done) return;
    const v = judge(game, campaign.objective);
    if (!v.done || judged.current) return;
    judged.current = true;
    setVerdict(v);
    if (v.won && !assisted.current) setFirstClear(campaign.onWin());
    if (game.phase !== 'over') setGame({ ...game, phase: 'over', winner: 0, endReason: v.reason, pending: null, combat: null });
  }, [game, campaign, verdict.done]);
  const heard = useRef(new Set<string>());
  useEffect(() => {
    if (!resume) announce('match.welcome.03', true);
    return stopVoice;
  }, []);
  useEffect(() => {
    if (game.phase === 'over') {
      if (campaign && !verdict.done) return;
      if (!heard.current.has('result')) {
        heard.current.add('result');
        const won = verdict.done ? verdict.won : game.winner === ME;
        announce(won ? 'victory.02' : 'defeat.01', true);
      }
    } else if (game.players[ME].crown.length === 1 && !heard.current.has('danger')) {
      heard.current.add('danger');
      announce('player.low_health.01', true);
    } else if (game.phase === 'battle' && game.active === ME && !heard.current.has('battle')) {
      heard.current.add('battle');
      announce('combat.begin.01');
    }
  }, [game, campaign, verdict]);
  // Progression (achievements / challenges): follow the player's field, record the match once when it ends.
  const [before] = useState(() => getProgress().stats);
  const tracked = useRef<FieldTracker>(resume?.tracker ?? {});
  React.useLayoutEffect(() => {
    if (practice) return;
    setSaveStatus(checkpoint(ticket, { actions: moves.current, step, guided, assisted: assisted.current },
      game.phase === 'over', expectedSave));
  }, [ticket, game, step, guided, practice]);
  useEffect(() => {
    if (practice) return;
    return watchCheckpoint(() => {
      if (readCheckpoint() !== expectedSave.current) setSaveStatus('changed');
    });
  }, [practice]);
  useEffect(() => { tracked.current = trackField(tracked.current, game, ME); }, [game]);
  useEffect(() => {
    if (training || assisted.current || game.phase !== 'over' || (campaign && !verdict.done)) return;
    const won = verdict.done ? verdict.won : game.winner === ME;
    rememberBattle(game, ticket, won, verdict.done ? verdict.reason : game.endReason ?? '', commands.current);
    commitMatch(game.seed, summarizeMatch(game, tracked.current, { me: ME, won, deckId: decks[0], mode: campaign ? 'campaign' : 'ai' }));
  }, [game, verdict, campaign, decks, training, ticket]);
  const ready = true;
  const [selected, setSelected] = useState<number | null>(null);
  const [inspect, setInspect] = useState<Inspect>(null);
  /** Card opened for a closer look (owner 2026-10-11): tapping a card never plays it straight away. */
  const [viewing, setViewing] = useState<{ id: string; handIndex?: number; live?: { might: number; guard: number } } | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const settings = useSettings();
  const [fast, setFast] = useState(() => getSettings().speed === 'fast');
  const [showRules, setShowRules] = useState(false);
  const [view, setView] = useState<null | 'myFallen' | 'aiFallen' | 'myAsc'>(null);
  const [clash, setClash] = useState<ReturnType<typeof clashView> | null>(null);
  const [strike, setStrike] = useState<number | null>(null);
  useEffect(() => {
    if (strike === null) return;
    const timeout = setTimeout(() => setStrike(null), 480);
    return () => clearTimeout(timeout);
  }, [strike]);
  const previous = useRef(game);
  const pressure = Math.min(...game.players.map(p => p.crown.length));
  useBattleTempo(pressure, game.phase === 'over');
  const [banner, setBanner] = useState<{ key: number; text: string; tone: 'ascend' | 'shard' | 'turn' | 'scheme' } | null>(null);
  const [flashUid, setFlashUid] = useState<number | null>(null);
  const [fx, setFx] = useState<AscendMoment | null>(null);
  /** Card spotlight (owner 2026-10-13): every played card shows large in the middle for a moment. */
  const [spot, setSpot] = useState<{ key: number; id: string | null; mine: boolean; label: string; arrival?: number } | null>(null);
  /** Hand index of a Relic waiting for the champion to attach it to. */
  const [equipping, setEquipping] = useState<number | null>(null);
  const [cycling, setCycling] = useState(false);
  // Restored moves belong in the log, without replaying old celebrations.
  const lastLog = useRef(resume?.game.log.length ?? 0);
  const clearFx = React.useCallback(() => setFx(null), []);

  // React to new log entries: banners for Ascension, shard breaks, sprung Schemes and new turns.
  useEffect(() => {
    if (!ready) return;
    const fresh = game.log.filter((e) => e.n > lastLog.current);
    lastLog.current = game.log.length;
    const previousField = previous.current;
    const move = moves.current[moves.current.length - 1];
    if (move?.type === 'attack' && fresh.some(e => e.kind === 'attack')) setStrike(move.uid);
    const report = game.lastClash;
    const hit = report && fresh.find(e => e.n === report.n);
    if (hit && report) setClash(clashView(report, previousField, hit.player === ME));
    else if (fresh.length && (game.pending?.player === ME || fresh.some(e => e.kind === 'attack'))) setClash(null);
    previous.current = game;
    const pick = [...fresh].reverse().find((e) => e.kind === 'ascend' || e.kind === 'shard' || e.kind === 'scheme' || e.kind === 'turn');
    // Spotlight the most recent card played this update (face-down Schemes show the card back).
    const play = [...fresh].reverse().find((e) => e.card || /sets a Scheme face-down/.test(e.text));
    const arrival = play?.card && isChampionCard(CARDS[play.card]) && play.player != null
      ? game.players[play.player].field.find(unit => top(unit).id === play.card && !findChampion(previousField, unit.uid))
      : undefined;
    const losses = fresh.filter(e => e.kind === 'shard');
    const asc = [...fresh].reverse().find((e) => e.kind === 'ascend');
    if (asc) {
      const champ = game.players.flatMap(p => p.field).find(c => c.owner === asc.player &&
        previousField.players[c.owner].field.some(old => old.uid === c.uid && top(old).star < top(c).star));
      if (champ) {
        setFlashUid(champ.uid);
        const f = champ.stack[champ.stack.length - 1];
        if (!losses.length && (champion(f).star < 3 || getSettings().celebrations === 'off')) sound('ascend');
        if (getSettings().celebrations !== 'off') setFx({ key: asc.n, cardId: f, star: champion(f).star, mine: champ.owner === ME });
      }
    }
    if (losses.length) {
      const fallen = game.players.findIndex(p => !p.crown.length);
      if (fallen >= 0) sound(fallen === ME ? 'collapse' : 'triumph');
      else if (game.players[ME].crown.length === 1 && previousField.players[ME].crown.length > 1) sound('last');
      else if (report?.blocked && hit && report.defenderDefeated && !report.attackerDefeated) sound('pierce');
      else sound('shard');
    }
    else if (hit && report) sound(report.blocked ? 'block' : 'strike');
    else if (arrival && !asc && getSettings().celebrations === 'full') sound(top(arrival).canonId === 'varr' ? 'formation' : 'deploy');
    else if (!asc && fresh.length && game.players.some(p => p.field.some(unit => {
      const before = findChampion(previousField, unit.uid);
      return before && top(before).id === top(unit).id &&
        (might(game, unit) > might(previousField, before) || guard(game, unit) > guard(previousField, before));
    }))) sound('rally');
    else if (!asc && play) sound(!play.card || CARDS[play.card]?.kind === 'scheme' ? 'scheme' : 'play');
    for (const id of publicCues(previousField, game, fresh)) speakCard(id);
    if (play && getSettings().celebrations !== 'off') {
      const mine = play.player === ME;
      const verb = /springs/.test(play.text) ? 'springs' : /proclaims/.test(play.text) ? 'proclaims' : /deploys/.test(play.text) ? 'deploys'
        : /attaches/.test(play.text) ? 'attaches' : /sets a Scheme/.test(play.text) ? 'sets a Scheme' : 'casts';
      const you: Record<string, string> = { springs: 'spring', proclaims: 'proclaim', deploys: 'deploy', attaches: 'attach', 'sets a Scheme': 'set a Scheme', casts: 'cast' };
      setSpot({ key: play.n, arrival: arrival?.uid, id: play.card ?? null, mine, label: mine ? `You ${you[verb]}` : `Rival ${verb}` });
    }
    if (pick && !(play && pick.kind === 'scheme' && play.n === pick.n)) {
      const tone = pick.kind === 'ascend' ? 'ascend' : pick.kind === 'shard' ? 'shard' : pick.kind === 'scheme' ? 'scheme' : 'turn';
      const lost = losses.filter(e => e.player === pick.player).length;
      const remaining = pick.player == null ? 0 : game.players[pick.player].crown.length;
      const lossText = `${pick.player === ME ? 'You lose' : 'Rival loses'} ${lost} ${lost === 1 ? 'shard' : 'shards'} · ${remaining} left`;
      const text = pick.kind === 'turn' ? (game.active === ME ? `Round ${round(game)} · Your turn` : `Round ${round(game)} · Rival's turn`)
        : pick.kind === 'ascend' ? humanize(pick.text).replace(/ for \d+ Command.*$/, '!')
        : pick.kind === 'shard' ? lossText : humanize(pick.text).replace(/!.*$/, '!');
      if (tone !== 'ascend') setBanner({ key: pick.n, text, tone });
    }
  }, [game, ready]);

  const [landing, setLanding] = useState<number>();
  const entrance = spot?.arrival != null && settings.celebrations === 'full' && !fast;
  const showFigure = entrance && spot.id && champion(spot.id).family === 'champion' && (settings.miniatures || hasEntrance(champion(spot.id).canonId) || hasSculpt(champion(spot.id).canonId)) && !settings.reduceMotion && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  const spotMs = showFigure ? summonTime : entrance ? (spot.mine ? 1150 : 1500) : spot?.mine ? (fast ? 500 : 900) : (fast ? 700 : 1500);
  useEffect(() => {
    if (!spot) return;
    const timer = setTimeout(() => {
      setSpot(null);
      if (entrance) setLanding(spot.arrival);
    }, spotMs);
    return () => clearTimeout(timer);
  }, [spot, spotMs, entrance]);
  useEffect(() => {
    if (landing == null) return;
    const timer = setTimeout(() => setLanding(undefined), 560);
    return () => clearTimeout(timer);
  }, [landing]);
  useEffect(() => { if (!banner) return; const t = setTimeout(() => setBanner(null), banner.tone === 'turn' ? 1300 : 2000); return () => clearTimeout(t); }, [banner]);
  useEffect(() => { if (!clash) return; const t = setTimeout(() => setClash(null), fast ? 1400 : 2600); return () => clearTimeout(t); }, [clash, fast]);
  useEffect(() => { if (flashUid === null) return; const t = setTimeout(() => setFlashUid(null), 1600); return () => clearTimeout(t); }, [flashUid]);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), 3200); return () => clearTimeout(t); }, [toast]);

  // The AI acts whenever it holds the decision, at a pace a person can follow.
  // Test aids: #autoplay = the AI also plays your seat; #autoturns = it plays your turns but leaves blocks,
  // responses, Shardfall and target choices to you.
  const autoplay = DEV_TOOLS && !practice && !training && typeof location !== 'undefined' &&
    (location.hash === '#autoplay' || (location.hash === '#autoturns' && !game.pending));
  useEffect(() => {
    const who = actor(game);
    if (!ready || review || showRules || view || fx || (spot && !spot.mine) || game.phase === 'over' || who === null || (who !== AI && !autoplay)) return;
    const justClashed = clash !== null;
    const delay = fast ? 260 : justClashed ? 1500 : game.pending ? 900 : 750;
    const t = setTimeout(() => {
      const action = expected ?? chooseAction(game, who);
      const r = apply(game, who, action);
      if (!r.error) {
        if (who === ME && autoplay) assisted.current = true;
        // Let the deal finish while a card is open. Never cover a new decision
        // or offer a play for a different card that moved into this hand slot.
        const state = r.state;
        setViewing(open => {
          if (state.phase === 'over' || state.pending?.player === ME) return null;
          if (open?.handIndex !== undefined && state.players[ME].hand[open.handIndex] !== open.id) return null;
          return open;
        });
        advance();
        commands.current.push(...commandChanges(game, state));
        moves.current.push(action);
        setGame(state);
      }
    }, delay);
    return () => clearTimeout(t);
  }, [game, ready, fast, clash, autoplay, fx, spot, expected, review, showRules, view]);

  useEffect(() => { setSelected(null); setEquipping(null); setCycling(false); }, [game.phase, game.turn]);

  const followsGuide = (a: Action) => {
    if (!expected || matchesMove(expected, a) || (earlyScheme && matchesMove(earlyScheme, a))) return true;
    if (expected.type === 'shardfall' && a.type === 'shardfall') return true;
    if (expected.type === 'respond' && a.type === 'respond') {
      if (a.key === null) return false;
      const source = (key: string | null) => game.players[ME].schemes.find(sc => key === `s:${sc.sid}`)?.card;
      return !!source(expected.key) && source(expected.key) === source(a.key);
    }
    return false;
  };
  const act = (a: Action, leaveGuide = false) => {
    if (!leaveGuide && !followsGuide(a)) {
      setToast('Follow the gold highlight or choose “Continue without hints”.');
      return false;
    }
    const r = apply(game, ME, a);
    if (r.error) setToast(r.error);
    else {
      if (leaveGuide) setGuided(false);
      else if (!earlyScheme || !matchesMove(earlyScheme, a)) advance();
      commands.current.push(...commandChanges(game, r.state));
      moves.current.push(a);
      setGame(r.state);
      setInspect(null);
      setEquipping(null);
      setCycling(false);
      if (a.type === 'attack') setSelected(null);
    }
    return !r.error;
  };

  const me = game.players[ME];
  const them = game.players[AI];
  const myDecision = actor(game) === ME;
  const hand = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const row = hand.current;
    const next = row?.querySelector<HTMLElement>('[data-teach]');
    if (row && next && row.scrollWidth > row.clientWidth) {
      row.scrollLeft = next.offsetLeft - (row.clientWidth - next.offsetWidth) / 2;
    }
  }, [step, myDecision]);
  const pend = myDecision ? game.pending : null;
  const side = useRef<HTMLElement>(null);
  const boardJump = useRef<HTMLButtonElement>(null);
  const decisionJump = useRef<HTMLButtonElement>(null);
  const canReviewBoard = pend && pend.kind !== 'mulligan' && pend.kind !== 'discard';
  function jumpTo(button: HTMLButtonElement | null) {
    button?.focus({ preventScroll: true });
    button?.scrollIntoView({ block: 'start' });
  }
  React.useLayoutEffect(() => {
    const panel = side.current;
    if (!panel || !pend || pend.kind === 'mulligan' || pend.kind === 'discard') return;
    const board = panel.parentElement;
    if (!board || getComputedStyle(board).display !== 'block') return;
    const prompt = panel.querySelector<HTMLElement>('.init-guide, .decision');
    if (prompt && prompt.getBoundingClientRect().top > board.getBoundingClientRect().top + board.clientHeight * .45)
      board.scrollTop += prompt.getBoundingClientRect().top - board.getBoundingClientRect().top - 70;
  }, [pend]);
  const playability = useMemo(() => handPlayability(game, ME), [game]);

  const selChamp = selected !== null ? findChampion(game, selected) : null;
  const chooseKeys = new Set(pend?.kind === 'choose' ? pend.options.map((o) => o.key) : []);
  const blockKeys = new Set(pend?.kind === 'block' ? pend.options : []);
  const attackerNow = game.combat ? findChampion(game, game.combat.attacker) : null;

  const responses = pend?.kind === 'respond' ? pend.options : [];
  const shardIndex = pend?.kind === 'shardfall' ? me.hand.lastIndexOf(pend.card) : -1;
  // A Scheme in hand may have the same name as one already on the board.
  // Always use the engine's response key, never consume the hand copy.
  const handPrompt = (i: number) => {
    const id = me.hand[i];
    if (i === shardIndex) {
      const scheme = CARDS[id].kind === 'scheme';
      if (scheme && me.schemes.length >= SCHEME_ZONES) return;
      return { label: scheme ? 'Set face-down for free' : 'Cast for free', reason: 'Shardfall lets you play this card now.', action: { type: 'shardfall', use: true } as const };
    }
    const response = responses.find(o => o.key === `h:${i}` || me.schemes.some(sc => sc.card === id && o.key === `s:${sc.sid}`));
    if (response) return { label: response.label, reason: response.key.startsWith('s:') ? 'Spring the face-down copy. This copy stays in your hand.' : 'You can respond with this card now.', action: { type: 'respond', key: response.key } as const };
  };
  const clickHand = (i: number) => {
    if (pend?.kind === 'discard') return act({ type: 'discard', handIndex: i });
    if (pend?.kind === 'choose' && chooseKeys.has(`h:${i}`)) return act({ type: 'choose', key: `h:${i}` });
    if (pend && !handPrompt(i)) return setToast(CARDS[me.hand[i]].kind === 'scheme' ? 'Set this Scheme during your Main step. Only a set Scheme can spring.' : 'Answer the decision in the panel first.');
    if (cycling) return act({ type: 'cycle', handIndex: i });
    setInspect(null);
    setViewing({ id: me.hand[i], handIndex: i });
  };
  /** Play the card open in the viewer, once the player has chosen to. */
  const playViewed = (i: number, leaveGuide: boolean) => {
    setViewing(null);
    const prompt = handPrompt(i);
    if (prompt) return act(prompt.action, leaveGuide);
    const pl = playability[i];
    if (!pl?.action) return setToast(pl?.reason ?? 'Not now.');
    if (pl.action === 'equip') {
      if (equipping === i) return setEquipping(null);
      if (leaveGuide) setGuided(false);
      setEquipping(i);
      return setToast(`Choose one of your champions to hold ${CARDS[me.hand[i]].name}.`);
    }
    act({ type: pl.action, handIndex: i } as Action, leaveGuide);
  };
  const clickMine = (c: ChampionInPlay) => {
    if (pend?.kind === 'choose' && chooseKeys.has(`u:${c.uid}`)) return act({ type: 'choose', key: `u:${c.uid}` });
    if (pend?.kind === 'block' && blockKeys.has(c.uid)) return act({ type: 'block', uid: c.uid });
    if (pend) return;
    if (equipping !== null) {
      if (c.relic) return setToast(`${top(c).name} already holds a Relic.`);
      return act({ type: 'equip', handIndex: equipping, uid: c.uid });
    }
    setSelected(selected === c.uid ? null : c.uid);
  };
  const clickTheirs = (c: ChampionInPlay) => {
    if (pend?.kind === 'choose' && chooseKeys.has(`u:${c.uid}`)) return act({ type: 'choose', key: `u:${c.uid}` });
    if (pend) return;
    if (game.phase === 'battle' && selChamp && game.active === ME) {
      if (act({ type: 'attack', uid: selChamp.uid, target: c.uid })) setSelected(null);
      return;
    }
    // Otherwise tapping a rival champion just opens it to read.
    setInspect(null);
    setViewing({ id: c.stack[c.stack.length - 1], live: { might: might(game, c), guard: guard(game, c) } });
  };
  const attackCrown = () => {
    if (game.phase === 'battle' && selChamp && !pend && game.active === ME) { if (act({ type: 'attack', uid: selChamp.uid, target: 'crown' })) setSelected(null); }
  };

  const inspectChamp = (c: ChampionInPlay | null) => setInspect(c ? { kind: 'card', id: c.stack[c.stack.length - 1], live: { might: might(game, c), guard: guard(game, c) } } : null);
  const myTurnFree = game.active === ME && !game.pending && game.phase !== 'over';
  const canAttackSel = selChamp && game.phase === 'battle' && selChamp.owner === ME && canAttack(game, selChamp);

  // Keep the completed match mounted. A separate instance owns the temporary board.
  if (attempt) return <Match key={attempt.run} ticket={{ ...ticket, resume:attempt.at }} practice={attempt.choice}
    campaign={campaign} finishTraining={finishTraining} onExit={() => setAttempt(undefined)}
    onRematch={() => setAttempt({ ...attempt, run:attempt.run+1 })}/>;

  return (
    <div className={training ? 'match training' : 'match'} data-effects={settings.celebrations} data-speed={fast ? 'fast' : 'normal'}
      data-pressure={pressure === 1 ? 'last' : pressure <= 3 ? 'cracked' : 'whole'} data-turn={game.active === ME ? "mine" : "rival"} data-guide={myDecision ? expected?.type : undefined}>
      {choices && <PracticePicker choices={choices} close={() => setChoices(undefined)} choose={choice => {
        const at = practiceFrom(deal(), moves.current, choice.index);
        if (at) setAttempt({ at, run:0, choice:{ ...choice, original:{
          won:verdict.done ? verdict.won : game.winner === ME,
          rounds:round(game), shards:game.players.map(p => p.crown.length),
        } } });
        setChoices(undefined);
      }}/>}
      <div className="arena-bg" />
      <div className="match-scroll">
      <div className="battlefield">
      {canReviewBoard && <button type="button" className="match-jump" ref={boardJump}
        onClick={() => jumpTo(decisionJump.current)}>Back to decision ↓</button>}
      {game.combat && game.phase !== 'over' && !viewing && !view && !showRules && !fx &&
        <AttackPath combat={game.combat}/>}
      {/* ── Rival bar ── */}
      <div className="pbar rival">
        <div className="who"><b>{campaign ? campaign.rivalName : 'Rival · AI'}</b><span>{DECKS[them.deckId].name}</span></div>
        <Crown count={them.crown.length} onClick={attackCrown} targetable={!!canAttackSel} label="Rival Crown" />
        <div className="pstats">
          <button className="stat inspect-command" title="Review Command" aria-label={`Rival Command ${them.command} of ${them.commandMax}. Review Command`} onClick={() => setReview('command')}>
            <b>{them.command}/{them.commandMax}</b><span>Command</span>
          </button>
          <Stat label="Hand" value={them.hand.length} />
          <Stat label="Deck" value={them.deck.length} />
          <Stat label="Ascension" value={them.ascension.length} />
          <button type="button" className="statbtn" onClick={() => setView('aiFallen')}>Fallen {them.fallen.length}</button>
        </div>
      </div>
      <div className="field rival">
        {Array.from({ length: zonesFor(game, AI) }, (_, i) => {
          const c = them.field[i];
          return <div key={i} data-unit={c?.uid} data-arrival={c && c.uid === landing || undefined} data-striking={c && c.uid === strike || undefined} className={`slot ${c ? '' : 'empty'} ${i >= 4 ? 'extra' : ''}`}>{!c && <ZoneMark extra={i >= 4} />}{c && <ChampionToken s={game} c={c}
            motion={settings.celebrations==='off' ? undefined : clash?.right?.uid===c.uid ? 'Defend' :
              strike===c.uid || clash?.left?.uid===c.uid ? 'Attack' : landing===c.uid ? 'Move' : undefined}
            flash={flashUid === c.uid}
            targetable={!!canAttackSel || chooseKeys.has(`u:${c.uid}`)} selected={attackerNow?.uid === c.uid}
            onClick={() => clickTheirs(c)} onHover={(on) => inspectChamp(on ? c : null)} />}{c && <FieldBonus game={game} unit={c}/>}</div>;
        })}
      </div>
      <div className="scheme-row rival">{[0, 1, 2].map((i) => <div key={i} className={`scheme-slot ${them.schemes[i] ? 'set' : ''}`} title={them.schemes[i] ? 'A face-down Scheme' : 'Empty Scheme Zone'}>{them.schemes[i] ? '◈' : <SchemeMark />}<span>Scheme Zone</span></div>)}</div>
      {/* ── Game-mat side columns: Crowns on the left, piles on the right ── */}
      <CrownFan count={them.crown.length} side="rival" onClick={attackCrown} targetable={!!canAttackSel} />
      <CrownFan count={me.crown.length} side="mine" />
      <Piles side="rival" deck={them.deck.length} asc={them.ascension.length} fallen={them.fallen.length} onFallen={() => setView('aiFallen')} />
      <Piles side="mine" deck={me.deck.length} asc={me.ascension.length} fallen={me.fallen.length} onAsc={() => setView('myAsc')} onFallen={() => setView('myFallen')} />
      {/* ── Middle band ── */}
      <div className="midband">
        <div className="phase-pill">{game.phase === 'over' ? 'Match over' : `Round ${round(game)} · ${game.active === ME ? 'Your turn' : "Rival's turn"}`}</div>
        <TurnStrip phase={game.phase} />
        <div className="hint">{equipping !== null ? `Attaching ${CARDS[me.hand[equipping]]?.name}: click one of your champions without a Relic (click the card again to cancel).` : cycling ? 'Cycle: click a card in your hand to put it on the bottom of your deck and draw.' : phaseHint(game)}</div>
        {game.edict ? <button type="button" className="edict-pill" onClick={() => setViewing({ id: game.edict!.card })} onMouseEnter={() => setInspect({ kind: 'card', id: game.edict!.card })} onMouseLeave={() => setInspect(null)}
          title="The Edict in play applies to both players. A new Edict replaces it."><small>Edict</small>{CARDS[game.edict.card].name}</button>
          : <div className="edict-pill empty" title="No Edict in play. An Edict applies to both players."><small>Edict</small>Shared by both players</div>}
      </div>
      <div className="field mine">
        {Array.from({ length: zonesFor(game, ME) }, (_, i) => {
          const c = me.field[i];
          return <div key={i} data-teach={myDecision && expected && 'uid' in expected && c?.uid === expected.uid && selected !== c?.uid || undefined} data-unit={c?.uid} data-arrival={c && c.uid === landing || undefined} data-striking={c && c.uid === strike || undefined} className={`slot ${c ? '' : 'empty'} ${i >= 4 ? 'extra' : ''}`}>{!c && <ZoneMark extra={i >= 4} />}{c && <ChampionToken s={game} c={c}
            motion={settings.celebrations==='off' ? undefined : clash?.right?.uid===c.uid ? 'Defend' :
              strike===c.uid || clash?.left?.uid===c.uid ? 'Attack' : landing===c.uid ? 'Move' : undefined}
            flash={flashUid === c.uid}
            selected={selected === c.uid || attackerNow?.uid === c.uid}
            targetable={chooseKeys.has(`u:${c.uid}`) || blockKeys.has(c.uid) || (equipping !== null && !c.relic) || (myTurnFree && game.phase === 'battle' && canAttack(game, c))}
            onClick={() => clickMine(c)} onHover={(on) => inspectChamp(on ? c : null)} />}{c && <FieldBonus game={game} unit={c}/>}</div>;
        })}
      </div>
      {/* ── My bar ── */}
      <div className="pbar mine">
        <div className="who"><b>You</b><span>{DECKS[me.deckId].name}</span></div>
        <Crown count={me.crown.length} label="Your Crown" />
        <div className="pstats">
          <button className="command inspect-command" aria-label={`Your Command ${me.command}. Review Command`} onClick={() => setReview('command')} title="Command: +1 each turn (max 8), refilled at the start of your turn. Unspent Command pays for Schemes and Swift Tactics on your rival's turn.">
            <span>Command</span>
            {Array.from({ length: 8 }, (_, i) => <i key={i} className={i < me.command ? 'on' : i < me.commandMax ? 'spent' : ''}>{i + 1}</i>)}
            <b>{me.command}</b>
          </button>
          <Stat label="Deck" value={me.deck.length} />
          <button type="button" className="statbtn" onClick={() => setView('myAsc')}>Ascension {me.ascension.length}</button>
          <button type="button" className="statbtn" onClick={() => setView('myFallen')}>Fallen {me.fallen.length}</button>
        </div>

      </div>
      <div className="scheme-row mine"><>{[0, 1, 2].map((i) => {
          const sc = me.schemes[i];
          if (!sc) return <div key={i} className="scheme-slot mine"><SchemeMark /><span>Scheme Zone</span></div>;
          const response = responses.find(o => o.key === `s:${sc.sid}`);
          return <button type="button" key={i} className={`scheme-slot mine set ${response ? 'spring' : ''}`}
            onMouseEnter={() => setInspect({ kind: 'card', id: sc.card })} onMouseLeave={() => setInspect(null)}
            onClick={() => {
              setInspect(null);
              if (response) act({ type: 'respond', key: response.key });
              else setViewing({ id: sc.card });
            }} title={response?.label ?? 'View face-down Scheme'}>
            <small>{response ? 'Spring now' : 'Face-down'}</small>{CARDS[sc.card].name}
          </button>;
        })}</></div>
      {/* ── Hand ── */}
      <div className="hand" ref={hand}>
        {me.hand.map((id, i) => {
          const pl = playability[i];
          const choosable = pend?.kind === 'choose' && chooseKeys.has(`h:${i}`);
          const prompt = handPrompt(i);
          const playable = !!prompt || (!pend && !!pl?.action && (!expected || followsGuide({type: pl.action, handIndex: i} as Action)));
          const teach = expected && 'handIndex' in expected && expected.handIndex === i;
          return (
            <button type="button" key={`${id}-${i}`} data-teach={myDecision && teach || undefined} className={`handcard ${playable ? 'playable' : ''} ${choosable || pend?.kind === 'discard' || cycling ? 'choosable' : ''} ${equipping === i ? 'equipping' : ''}`}
              style={{ ['--i' as string]: i, ['--n' as string]: me.hand.length }} onClick={() => clickHand(i)}
              onMouseEnter={() => setInspect({ kind: 'card', id })} onMouseLeave={() => setInspect(null)}
              aria-label={`${CARDS[id].name}. ${prompt?.reason ?? pl?.reason ?? ''}`}>
              <CardFace id={id} size="sm" />
              {playable && (prompt || pl.action === 'setScheme') && <span className="scheme-tag">{prompt ? prompt.action.type === 'shardfall' ? 'Shardfall' : 'Respond' : 'Set free'}</span>}
              {pl && !pend && <span className={`hc-reason ${pl.action ? 'ok' : ''}`}>{pl.reason}</span>}
            </button>
          );
        })}
      </div>

      </div>
      {/* ── Side panel ── */}
      <aside className="side" ref={side}>
        <div className="side-title"><Crest/> {training ? 'Training' : campaign ? 'Campaign' : 'Play vs AI'}</div>
        {practice && <div className="practice-status">
          <b>Practice · Round {practice.round}</b>
          <span>Original move · {practice.label}</span>
          <button className="ghost" onClick={() => onRematch(false)}>Restart practice</button>
        </div>}
        <div className="side-top">
          <button type="button" className="ghost" onClick={() => setShowRules(true)}>Rules</button>
          <button type="button" aria-label={fast ? 'Speed: fast' : 'Speed: normal'} title="Toggle game speed" className={`ghost ${fast ? 'on' : ''}`} onClick={() => { setFast(!fast); setSetting('speed', fast ? 'normal' : 'fast'); }}>{fast ? 'Fast' : 'Normal'}</button>
          <button type="button" className="ghost" aria-pressed={settings.muted} onClick={() => setSetting('muted', !settings.muted)}>{settings.muted ? 'Unmute' : 'Mute'}</button>
          {practice ? <button className="ghost" onClick={onExit}>End practice</button> :
          <button type="button" className="ghost" title={saved ? 'Resume from the main menu on this device' : saveWarning} onClick={() => {
            if (saved && readCheckpoint() === expectedSave.current) onExit();
            else ask({ title: 'Leave without saving?', detail: saved ? 'The save changed elsewhere. Leaving will discard this tab’s progress.' : saveWarning + ' Leaving discards unsaved moves.',
              cancel: 'Keep playing', accept: 'Leave match', proceed: onExit });
          }}>{saved ? 'Save & exit' : 'Exit unsaved'}</button>}
        </div>
        {!practice && !saved && game.phase !== 'over' && <div role="status" className="save-alert">{saveWarning}</div>}
        {campaign && <section className="bout-goal" aria-label="Bout objective">
          <div><strong>Objective</strong>
            {campaign.objective.kind === 'survive'
              ? <span>Round {round(game)} / {campaign.objective.rounds}</span>
              : campaign.objective.kind === 'keepShards'
                ? <span className={me.crown.length < campaign.objective.n ? 'low' : ''}>{me.crown.length} left · {campaign.objective.n} needed</span>
                : <span>{them.crown.length} rival {them.crown.length === 1 ? 'shard' : 'shards'}</span>}
          </div>
          {objectiveText(campaign.objective)}
        </section>}
        {canReviewBoard && <button type="button" className="match-jump" ref={decisionJump}
          onClick={() => jumpTo(boardJump.current)}>↑ View battlefield</button>}
        {coaching && !viewing && pend?.kind !== 'mulligan' && <Guide step={step} selected={!!expected && 'uid' in expected && selected === expected.uid} release={() => setGuided(false)} />}
        <DecisionPanel expected={expected} game={game} pend={pend} act={act} setInspect={setInspect} />
        {!pend && myTurnFree && (
          <div className="actions">
            {selChamp && selChamp.owner === ME && <SelectedPanel game={game} c={selChamp} act={act} onAttackCrown={attackCrown} onClear={() => setSelected(null)} onView={() => setViewing({ id: selChamp.stack[selChamp.stack.length - 1], live: { might: might(game, selChamp), guard: guard(game, selChamp) } })} />}
            <div className="btnrow">
              {game.phase === 'main' && <button type="button" className="primary" onClick={() => act({ type: 'toBattle' })}>To battle ⚔</button>}
              {game.phase === 'main' && legalActions(game).some((a) => a.type === 'cycle') && <button type="button" className={`secondary ${cycling ? 'on' : ''}`} onClick={() => setCycling(!cycling)} title="Edict: once per turn, pay 1 Command to put a card from your hand on the bottom of your deck and draw a card.">{cycling ? 'Cancel cycle' : 'Cycle (1)'}</button>}
              {game.phase === 'battle' && <button type="button" className="primary" onClick={() => act({ type: 'endBattle' })}>End battle</button>}
              <button type="button" className={game.phase === 'after' ? 'primary' : 'secondary'} onClick={() => {
                const end = () => act({ type: 'endTurn' });
                if (!coaching && settings.confirmEndTurn && game.phase === 'main') {
                  ask({ title: 'Skip battle?', detail: 'Ending your turn now gives up your chance to attack this turn.',
                    cancel: 'Keep playing', accept: 'End turn', proceed: end });
                } else end();
              }}>End turn</button>
            </div>
          </div>
        )}
        <LogPanel log={game.log} open={() => setReview('round')}/>
      </aside>
      </div>

      {spot && game.phase !== 'over' && !showRules && !view && (
        <div key={spot.key} style={{ animationDuration: `${spotMs}ms` }} className={`spotlight ${pend ? 'compact' : ''} ${spot.mine ? 'mine' : 'theirs'}`} aria-live="polite" role="status">
          <div className="sp-label">{spot.label}{spot.id ? `: ${CARDS[spot.id]?.name ?? ''}` : ''}</div>
          {spot.id && entrance && !pend ? <Deployment id={spot.id} ms={spotMs} models={settings.miniatures}/> : spot.id ? <CardFace id={spot.id} size="lg" /> : <img className="sp-back" src={cardBackUrl} alt="A face-down Scheme" />}
        </div>
      )}
      {viewing && (() => {
        const i = viewing.handIndex;
        const pl = i !== undefined ? playability[i] : null;
        const c = CARDS[viewing.id];
        const prompt = i === undefined ? undefined : handPrompt(i);
        const action = prompt?.action ?? (pl?.action ? { type: pl.action, handIndex: i } as Action : undefined);
        const leaveGuide = !!action && !followsGuide(action);
        const verb = prompt ? prompt.label : !pl?.action ? null : pl.action === 'deploy' ? 'Deploy to the field' : pl.action === 'cast' ? `Cast ${c.name}` : pl.action === 'setScheme' ? 'Set face-down in a Scheme Zone' : pl.action === 'equip' ? 'Attach to a champion…' : 'Proclaim this Edict';
        return (
          <CardReader id={c.id} live={viewing.live} onClose={() => setViewing(null)}
            browse={i !== undefined && !pend ? { index: i, length: me.hand.length, label: 'Your hand',
              select: index => setViewing({ id: me.hand[index], handIndex: index }) } : undefined}
            closeLabel={leaveGuide ? 'Back to training' : verb && !prompt ? 'Keep in hand' : 'Close'}>
            {pl && <p className={`cv-reason ${action ? 'ok' : ''}`}>{prompt?.reason ?? pl.reason}</p>}
            {leaveGuide && <p className="cv-guide">This play ends the hints. You’ll keep playing the same match.</p>}
            {verb && i !== undefined && <div className="cv-btns">
              <button type="button" className={leaveGuide ? 'secondary' : 'primary'} onClick={() => playViewed(i, leaveGuide)}>{leaveGuide ? verb + ' · Leave guide' : verb}</button>
            </div>}
          </CardReader>
        );
      })()}
      {!viewing && !showRules && !view && inspect && <div className="inspector"><CardFace id={inspect.id} size="lg" live={inspect.live} /><KeywordHelp id={inspect.id} /></div>}
      {clash && !pend && !viewing && !showRules && !view && !fx && game.phase !== 'over' &&
        <Clash key={clash.n} result={clash} animate={settings.celebrations !== 'off'}/>}
      {banner && !(clash && !pend) && !viewing && !showRules && !view && !fx && game.phase !== 'over' && <div className={`banner ${banner.tone === 'shard' ? 'shard-event' : banner.tone}`} key={banner.key}>{banner.text}
        {banner.tone === 'shard' && settings.celebrations !== 'off' && <span className="shard-spray" aria-hidden="true">
          {Array.from({length:12}, (_,i) => <i key={i} style={{['--angle' as string]: i * 30 + 'deg'}}/>)}
        </span>}</div>}
      {fx && <AscendFx key={fx.key} m={fx} fast={fast || settings.celebrations === 'short'} onDone={clearFx} />}
      {toast && <div className="toast" role="status">{toast}</div>}
      {pend?.kind === 'mulligan' && (
        <div className="overlay">
          <div className="modal wide opening-deal">
            {ticket.bout && portraitImage(ticket.bout.bout.portrait)
              ? <img className="rival-face" src={portraitImage(ticket.bout.bout.portrait)} alt=""/>
              : <Crest/>}
            <div className="deal-names">{DECKS[decks[0]].name} <i>vs</i> {campaign?.rivalName ?? DECKS[decks[1]].name}</div>
            {practice && <button className="secondary" onClick={onExit}>End practice</button>}
            <h2>{coaching ? 'Five shards defend your Crown' : 'Your opening hand'}</h2>
            {campaign && <p className="deal-goal">{objectiveText(campaign.objective)}</p>}
            {coaching && <p>Break all five rival shards to win. Keep this hand to follow the gold highlights.</p>}
            <p>{game.first === ME ? 'You go first (no draw on your first turn).' : 'Your rival goes first. You start with 6 cards and +1 Command on your first turn.'} {!coaching && 'You may shuffle this hand back and draw the same number once.'}</p>
            <small className="deal-tip">Select any card to read it before deciding.</small>
            <div className="mull-hand"><CardShelf ids={me.hand} label="Opening hand"/></div>
            <div className="btnrow center"><button type="button" className="primary" onClick={() => act({ type: 'mulligan', redraw: false })}>Keep hand</button>
              {coaching ? <button className="secondary" onClick={() => { checkpoint(ticket, { actions: [], step, guided }, true, expectedSave); onExit(); }}>Skip training</button> : <button type="button" className="secondary" onClick={() => act({ type: 'mulligan', redraw: true })}>Redraw</button>}</div>
          </div>
        </div>
      )}
      {view && <PileView game={game} view={view} onClose={() => setView(null)} />}
      {review && <Recap review={reviewOf(game, commands.current)} live={review} close={() => setReview(undefined)} backLabel="Resume match"/>}
      {showRules && <RulesModal onClose={() => setShowRules(false)} />}
      {game.phase === 'over' && training && <div className="overlay results"><div className="modal">
        {game.players.some(p => !p.crown.length) && <FallenCrown mine={!game.players[ME].crown.length}/>}
        <div className="init-kicker">Training complete</div>
        <h1>{game.winner === ME ? 'Victory' : 'Defeat'}</h1>
        <p>{game.winner === ME ? 'The rival Crown has fallen.' : 'Your last shard broke. Try a new plan in your next battle.'}</p>
        <p>You broke {game.stats.shardsBroken[ME]} rival shards. Your rival broke {game.stats.shardsBroken[AI]}.</p>
        <ReviewButton game={game} commands={commands.current}/>
        <div className="btnrow center">
          <button className="primary" onClick={() => finishTraining('arena')}>Play vs AI</button>
          <button className="secondary" onClick={() => finishTraining('collection')}>Explore collection</button>
          <button className="secondary" onClick={onExit}>Menu</button>
        </div>
      </div></div>}
      {game.phase === 'over' && !training && (!campaign || verdict.done) && <Results practice={practice} openPractice={() => setChoices(decisions(deal(),moves.current))} before={before} bout={ticket.bout?.bout} advance={campaign?.advance} firstClear={firstClear} unlock={unlock} game={game} commands={commands.current} onRematch={onRematch} onExit={onExit} campaign={campaign ? verdict : undefined} assisted={assisted.current} />}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: React.ReactNode }) {
  return <div className="stat"><b>{value}</b><span>{label}</span></div>;
}

/** Game-mat styling (starter-deck playmat, 2026-10-11): zone marks and the turn strip. */
function ZoneMark({ extra }: { extra?: boolean }) {
  return <span className="zone-mark" aria-hidden="true"><Crest/>{extra ? <>5th Zone<small>Sovereign Crown</small></> : <>Champion<br />Zone</>}</span>;
}
function SchemeMark() {
  return <span className="scheme-mark" aria-hidden="true" />;
}
const STEPS: [string, string][] = [['ready', 'Ready'], ['draw', 'Draw'], ['main', 'Main'], ['battle', 'Battle'], ['end', 'End']];
function TurnStrip({ phase }: { phase: string }) {
  const now = phase === 'main' ? 'main' : phase === 'battle' ? 'battle' : phase === 'after' ? 'end' : phase === 'over' ? '' : 'ready';
  return (
    <ol className="turnstrip" aria-label="Turn steps">
      {STEPS.map(([k, label], i) => <li key={k} className={now === k ? 'now' : ''} aria-current={now === k ? 'step' : undefined}>{i > 0 && <span className="arrow">→</span>}{label}</li>)}
    </ol>
  );
}

/** Five visible facets per Crown. Keep the complete crest clickable when targeting. */
function CrownFan({ count, side, onClick, targetable }: { count: number; side: 'rival' | 'mine'; onClick?: () => void; targetable?: boolean }) {
  return (
    <button type="button" data-shards={count} className={`crownfan ${side} ${targetable ? 'targetable' : ''}`} onClick={onClick} disabled={!onClick}
      aria-label={`${side === 'rival' ? 'Rival' : 'Your'} Crown: ${count} of 5 shards${targetable ? '. Click to attack it.' : ''}`}>
      <CrownSeal count={count}/>
      <b>{side === 'mine' ? 'Your' : 'Rival'} Crown</b>
      <span className="facets">{[0,1,2,3,4].map(i => <i key={i} className={i < count ? 'lit' : 'lost'}/>)}</span>
      <span className="crown-count">{targetable ? 'Attack the Crown' : count === 1 ? 'Last shard' : `${count} / 5 shards`}</span>
    </button>
  );
}
/** Game-mat piles: Deck, Ascension Pile and Fallen for one player. */
function Piles({ side, deck, asc, fallen, onAsc, onFallen }: { side: 'rival' | 'mine'; deck: number; asc: number; fallen: number; onAsc?: () => void; onFallen?: () => void }) {
  return (
    <div className={`piles ${side}`}>
      <div className="pile-tile" title="Deck"><Sigil name="decks"/><b>{deck}</b><small>Deck</small></div>
      <button type="button" className="pile-tile" onClick={onAsc} disabled={!onAsc} title="Ascension Pile: face-down, never drawn"><Sigil name="ascend"/><b>{asc}</b><small>Ascension</small></button>
      <button type="button" className="pile-tile" onClick={onFallen} disabled={!onFallen} title="Fallen pile"><Sigil name="fallen"/><b>{fallen}</b><small>Fallen</small></button>
    </div>
  );
}

function Crown({ count, onClick, targetable, label }: { count: number; onClick?: () => void; targetable?: boolean; label: string }) {
  const prev = useRef(count);
  const [cracking, setCracking] = useState<number[]>([]);
  useEffect(() => {
    const prior = prev.current;
    prev.current = count;
    if (count === prior) return;
    setCracking(Array.from({length: Math.max(0, prior-count)}, (_,i) => count+i));
    const t = setTimeout(() => setCracking([]), 1200);
    return () => clearTimeout(t);
  }, [count]);
  return (
    <button type="button" data-shards={count} className={`crown ${targetable ? 'targetable' : ''}`} onClick={onClick} disabled={!onClick} aria-label={`${label}: ${count} of 5 shards`}>
      {Array.from({ length: 5 }, (_, i) => <span key={i} className={`shard ${i < count ? 'whole' : 'broken'} ${cracking.includes(i) ? 'cracking' : ''}`} />)}
      <b>{count}</b>{targetable && <em>Attack the Crown</em>}
    </button>
  );
}

function SelectedPanel({ game, c, act, onAttackCrown, onClear, onView }: { game: GameState; c: ChampionInPlay; act: (a: Action) => boolean; onAttackCrown: () => void; onClear: () => void; onView?: () => void }) {
  const them = game.players[AI];
  const next = nextAscension(game, c);
  const ascWhy = ascendBlockReason(game, c);
  const attackWhy = game.phase === 'battle' ? attackBlockReason(game, c) : null;
  const loss = Math.min(them.crown.length, unblockedShards(game, c));
  const blockers = them.field.filter((b) => !b.exhausted && canBlock(b, c));
  return (
    <div className="selpanel">
      <div className="sel-head"><b>{champLabel(c)}</b><span>⚔{might(game, c)} ⛨{guard(game, c)}</span><button type="button" className="x" onClick={onClear} aria-label="Deselect">×</button></div>
      {onView && <button type="button" className="ghost sel-view" onClick={onView}>View card</button>}
      {game.phase === 'battle' && (attackWhy ? <p className="why">{attackWhy}</p> : (
        <div className="targets">
          <button type="button" className="tgt" onClick={onAttackCrown}>
            <b>Attack the Crown</b>
            <span>{loss} shard{loss === 1 ? '' : 's'} at risk if unblocked. {blockers.length ? `Can block with ${blockers.map(champLabel).join(', ')}.` : 'No ready blocker. A response can still stop this attack.'}</span>
          </button>
          {!!them.field.length && <small className="forecast-caption">Predictions before responses</small>}
          {them.field.map((t) => (
            <button type="button" key={t.uid} className="tgt" onClick={() => act({ type: 'attack', uid: c.uid, target: t.uid })}>
              <b>Attack {champLabel(t)}{t.exhausted ? ' (sideways)' : ''}</b><Forecast game={game} attacker={c} defender={t}/>
            </button>
          ))}
        </div>
      ))}
      {next && (
        <div className="ascend-box">
          <div className="asc-preview"><CardFace id={next.id} size="sm" /></div>
          <div>
            <b>Ascend to {'★'.repeat(next.star)}</b>
            <p>{`Cost ↑${next.cost}. Might ${next.might}, Guard ${next.guard}. `}{next.text}</p>
            <p className="why">Ascending turns {top(c).name} sideways: it can't attack or block until your next turn.</p>
            <button type="button" className="primary" disabled={!!ascWhy} onClick={() => act({ type: 'ascend', uid: c.uid })}>Ascend</button>
            {ascWhy && <p className="why">{ascWhy}</p>}
          </div>
        </div>
      )}
    </div>
  );
}

function DecisionPanel({ game, pend, act, setInspect, expected }: { expected?: Action; game: GameState; pend: GameState['pending']; act: (a: Action) => boolean; setInspect: (i: Inspect) => void }) {
  if (!pend || pend.kind === 'mulligan') return null;
  const att = game.combat ? findChampion(game, game.combat.attacker) : null;
  const def = game.combat?.defender != null ? findChampion(game, game.combat.defender) : null;
  const portrait = att && portraitImage(top(att).id);
  const pressure = game.players[ME].crown.length;
  const incoming = att?.owner === AI && game.combat?.target === 'crown';
  const context = att ? (
    <p className="ctx">
      {incoming && <span className="incoming" data-critical={pressure === 1}>
        {portrait && <img src={portrait} alt=""/>}
        <span>{champLabel(att)}</span><span aria-hidden="true">{def ? <Sigil name="challenges"/> : '→'}</span>
        <Crest/><strong>{pressure === 1 ? 'Last shard' : pressure + ' shards'}</strong>
      </span>}
      {`${att.owner === ME ? 'Your' : "Rival's"} ${champLabel(att)} (⚔${might(game, att)} ⛨${guard(game, att)}) is attacking `}
      {def ? `${def.owner === ME ? 'your' : 'their'} ${champLabel(def)} (⚔${might(game, def)} ⛨${guard(game, def)}).` : game.combat?.target === 'crown' ? (att.owner === ME ? 'the rival Crown.' : 'your Crown.') : '.'}
      {att && def && <Forecast game={game} attacker={att} defender={def} blocking={game.combat?.target === 'crown'}/>}
    </p>
  ) : null;
  switch (pend.kind) {
    case 'block': {
      const a = att!;
      const loss = Math.min(game.players[ME].crown.length, unblockedShards(game, a));
      return (
        <div className="decision">
          <h3>Block?</h3>{context}
          <div className="block-outcome"><Sigil name="challenges"/> A block saves your shards. If the attacker beats your blocker and survives, Breakthrough still breaks 1.</div>
          <small className="forecast-caption">Predictions before responses</small>
          {pend.options.map((uid) => {
            const b = findChampion(game, uid)!;
            return <button type="button" key={uid} className="opt" data-teach={expected?.type === 'block' && expected.uid === uid || undefined} onClick={() => act({ type: 'block', uid })}><b>Block with {champLabel(b)}</b><Forecast game={game} attacker={a} defender={b} blocking/></button>;
          })}
          <button type="button" className="opt warn" data-teach={expected?.type === 'block' && expected.uid === null || undefined} onClick={() => act({ type: 'block', uid: null })}><b>Don't block</b><span>{`${loss} shard${loss === 1 ? '' : 's'} will break unless you respond.`}</span></button>
        </div>
      );
    }
    case 'respond':
      return (
        <div className="decision">
          <h3>Respond?</h3>{context}
          {pend.options.map((o) => {
            const id = o.key.startsWith('s:') ? game.players[ME].schemes.find((x) => x.sid === Number(o.key.slice(2)))?.card : game.players[ME].hand[Number(o.key.slice(2))];
            return <button type="button" key={o.key} className="opt" data-teach={expected?.type === 'respond' && expected.key === o.key || undefined} onMouseEnter={() => id && setInspect({ kind: 'card', id })} onMouseLeave={() => setInspect(null)}
              onClick={() => act({ type: 'respond', key: o.key })}><b>{o.label}</b><span>{id ? CARDS[id].text : ''}</span></button>;
          })}
          <button type="button" className="opt" data-teach={expected?.type === 'respond' && expected.key === null || undefined} onClick={() => act({ type: 'respond', key: null })}><b>Pass</b><span>Let the fight resolve.</span></button>
        </div>
      );
    case 'choose':
      return (
        <div className="decision">
          <h3>Choose</h3><p className="ctx">{pend.prompt}</p>
          {pend.options.map((o) => <button type="button" key={o.key} className="opt" data-teach={expected?.type === 'choose' && expected.key === o.key || undefined} onClick={() => act({ type: 'choose', key: o.key })}><b>{o.label}</b></button>)}
          {pend.optional && <button type="button" className="opt" onClick={() => act({ type: 'choose', key: null })}><b>Skip</b></button>}
          <p className="note">You can also click a highlighted champion or card.</p>
        </div>
      );
    case 'shardfall': {
      const c = CARDS[pend.card];
      const full = c.kind === 'scheme' && game.players[ME].schemes.length >= SCHEME_ZONES;
      return (
        <div className="decision shardfall">
          <h3>Shardfall!</h3>
          <p className="ctx">Your broken shard was <b>{c.name}</b>. {full ? 'Your Scheme Zones are full. Keep this card in your hand.' : <>You may {c.kind === 'scheme' ? 'set it face-down' : 'cast it'} right now for free, or keep it in your hand.</>}</p>
          <div className="sf-card"><CardFace id={pend.card} size="sm" /></div>
          <button type="button" className="opt" disabled={full} onClick={() => act({ type: 'shardfall', use: true })}><b>{c.kind === 'scheme' ? 'Set it free' : 'Cast it free'}</b></button>
          <button type="button" className="opt" onClick={() => act({ type: 'shardfall', use: false })}><b>Keep it in hand</b></button>
        </div>
      );
    }
    case 'discard':
      return <div className="decision"><h3>Hand limit</h3><p className="ctx">You have more than 8 cards. Click {pend.count} card{pend.count > 1 ? 's' : ''} in your hand to discard.</p></div>;
  }
}

function LogPanel({ log, open }: { log: LogEntry[]; open: () => void }) {
  const items = log.slice(-60).reverse();
  return (
    <div className="log" aria-live="polite">
      <h4>Battle log <button className="log-review" onClick={open}>Pause &amp; review</button></h4>
      <ol>{items.map((e) => <li key={e.n} data-boost={e.kind === 'effect' && /[+]\d+ (Might|Guard)|gains \d+ Command/.test(e.text) || undefined} className={`k-${e.kind} ${e.player === ME ? 'me' : e.player === AI ? 'ai' : ''}`}>{eventText(e)}</li>)}</ol>
    </div>
  );
}

function PileView({ game, view, onClose }: { game: GameState; view: 'myFallen' | 'aiFallen' | 'myAsc'; onClose: () => void }) {
  const ids = view === 'myAsc' ? game.players[ME].ascension : view === 'myFallen' ? game.players[ME].fallen : game.players[AI].fallen;
  const title = view === 'myAsc' ? 'Your Ascension Pile' : view === 'myFallen' ? 'Your Fallen pile' : "Rival's Fallen pile";
  const ref = useRef<HTMLDialogElement>(null);
  React.useLayoutEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog className="pile-view" ref={ref} aria-labelledby="pile-title"
      onCancel={e => {
        if (e.target !== e.currentTarget) return;
        e.preventDefault();
        onClose();
      }}
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <section className="modal wide">
        <header>
          <h2 id="pile-title">{title} <span>· {ids.length}</span></h2>
          <button type="button" className="secondary" onClick={onClose}>Close</button>
        </header>
        <div className="pile-scroll">
          {view === 'myAsc' && <p>These forms are never drawn. Ascend a champion that was on the field when your turn began: pay its ↑ cost, place the next form on top, and turn it sideways.</p>}
          <div className="pile">{ids.length ? <CardShelf ids={ids} label={title}/> : <p>Empty.</p>}</div>
        </div>
      </section>
    </dialog>
  );
}

export function RulesModal({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  React.useLayoutEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  function jump(index: number) {
    const section = ref.current?.querySelectorAll<HTMLElement>('.rules-body section')[index];
    section?.focus({ preventScroll: true });
    section?.scrollIntoView({ block: 'start' });
  }
  return (
    <dialog className="quick-rules" ref={ref} aria-labelledby="rules-title"
      onCancel={e => { e.preventDefault(); onClose(); }}
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal rules">
        <header>
          <h2 id="rules-title">The Shattered Crown — quick rules</h2>
          <button type="button" className="secondary" onClick={onClose}>Close</button>
        </header>
        <nav aria-label="Quick rules sections">
          {['Turn', 'Combat', 'Ascension', 'Keywords'].map((label, i) =>
            <button key={label} type="button" onClick={() => jump(i)}>{label}</button>)}
        </nav>
        <div className="rules-body" tabIndex={0}>
          <p className="lead">Break your rival’s last Crown Shard to win. Keep champions ready to block on your rival’s turn.</p>
          <div className="rules-cols">
            <section tabIndex={-1}><h3>Your turn</h3><ol>
              <li><b>Rise</b>: your cards stand up; Command +1 (max 8) and refills. From round 10 you break one of your own shards first.</li>
              <li><b>Draw</b> 1. The first player skips their first draw. With an empty deck, break a shard instead.</li>
              <li><b>Main</b>: deploy ★ champions, cast Tactics, set Schemes face-down (free), and Ascend once.</li>
              <li><b>Battle</b>: attack one champion at a time.</li>
              <li><b>After battle</b>: Ascend if you haven't.</li>
              <li><b>End</b>: discard to 8. Unspent Command pays for Schemes and Swift Tactics on your rival's turn.</li></ol></section>
            <section tabIndex={-1}><h3>Combat</h3><ol>
              <li>Attack the <b>Crown</b> or any rival champion. The attacker turns sideways.</li>
              <li>Crown attacks can be <b>blocked</b> by one ready champion (it turns sideways unless Bulwark).</li>
              <li><b>Respond</b>: the defender may spring a Scheme. In a clash, either side can use a Swift Tactic. Defender first, one response each.</li>
              <li><b>Clash</b>: Positive Might ≥ Guard defeats, both ways at once. No damage stays.</li>
              <li>Unblocked: <b>1 shard</b> breaks (★★★: 2). <b>Breakthrough</b>: if the attacker beats its blocker and survives, 1 shard still breaks.</li></ol></section>
            <section tabIndex={-1}><h3>Ascension</h3><p>★★ and ★★★ forms wait in your Ascension Pile; you never draw them. Once per turn, before or after battle: choose a champion that was on the field when your turn began, pay ↑, place the next form on top and <b>turn it sideways</b> (no attack or block until your next turn).</p>
              <h3>Shards</h3><p>A broken shard goes to its owner's hand. <b>Shardfall</b> cards can be played free at once. You lose when your last shard breaks.</p></section>
          </div>
          <section tabIndex={-1}>
            <h3>Keywords</h3>
            <dl className="kwhelp">{Object.keys(GLOSSARY).sort().map(k =>
              <div key={k}><dt>{k}</dt><dd>{GLOSSARY[k]}</dd></div>)}</dl>
          </section>
        </div>
      </div>
    </dialog>
  );
}

// Valor is paid once per finished match (the seed identifies the match; guards against double renders).
const rewarded = new Map<number, ReturnType<typeof rewardMatch>>();
function rewardOnce(seed: number, won: boolean) {
  if (!rewarded.has(seed)) rewarded.set(seed, rewardMatch(won));
  return rewarded.get(seed)!;
}

function Results({ practice, openPractice, before, bout, advance, firstClear, unlock, game, commands, onRematch, onExit, campaign, assisted = false }: {
  practice?: Attempt; openPractice: () => void;
  before: Stats; bout?: Bout; advance?: CampaignHooks['advance']; firstClear: boolean; unlock?: string;
  game: GameState; commands: CommandChange[]; onRematch: (swap: boolean) => void;
  onExit: () => void; campaign?: Verdict; assisted?: boolean;
}) {
  const won = campaign?.done ? campaign.won : game.winner === ME;
  const next = bout && won && !assisted && advance ? followUp(bout) : undefined;
  const reason = humanize(game.endReason ?? '');
  const lastMoves = game.log.filter(e => ['attack', 'clash', 'scheme', 'shard', 'ascend'].includes(e.kind) || (e.kind === 'effect' && e.text.includes('(clash)'))).slice(-5);
  // Pay Valor after the screen has drawn, never during render (paying updates the profile the toast is watching).
  const [reward, setReward] = useState<ReturnType<typeof rewardOnce> | null>(null);
  useEffect(() => { if (!campaign && !assisted) setReward(rewardOnce(game.seed, won)); }, [campaign, assisted, game.seed, won]);
  return (
    <div className="overlay results">
      <div className={`modal ${won ? 'victory' : 'defeat'}`}>
        {game.players.some(p => !p.crown.length) && <FallenCrown mine={!game.players[ME].crown.length}/>}
        <h1>{won ? 'Victory' : 'Defeat'}</h1>
        <p className="lead">{campaign?.done ? campaign.reason === 'Victory.' ? bout?.title : campaign.reason : reason}</p>
        {bout && !assisted && (battleById(bout.id) ? <StoryOutcome id={bout.id} won={won}/> : won && <AfterBout bout={bout} first={firstClear} unlock={unlock}/>)}
        <div className="res-stats">
          <div><b>{round(game)}</b><span>rounds</span></div>
          <div><b>{game.stats.shardsBroken[ME]}</b><span>shards you broke</span></div>
          <div><b>{game.stats.shardsBroken[AI]}</b><span>shards rival broke</span></div>
          <div><b>{game.stats.ascends[ME]}</b><span>your Ascensions</span></div>
          <div><b>{game.stats.schemes[ME]}</b><span>Schemes you sprang</span></div>
        </div>
        {practice && <table className="practice-compare">
          <caption>Practice from round {practice.round} · Original rewards unchanged</caption>
          <thead><tr><th>Match</th><th>Result</th><th>Rounds</th><th>You</th><th>Rival</th></tr></thead>
          <tbody>{[practice.original,{ won, rounds:round(game), shards:game.players.map(p => p.crown.length) }].map((row,i) =>
            <tr key={i}><th scope="row">{i ? 'Practice' : 'Original'}</th><td>{row.won ? 'Won' : 'Lost'}</td>
              <td>{row.rounds}</td>{row.shards.map((n,k) => <td key={k}>{n} {n===1 ? 'shard' : 'shards'}</td>)}</tr>)}</tbody>
        </table>}
        {assisted && !practice && <p className="note">Test aids played part of this match, so it earns no Valor or progress.</p>}
        {reward && <div className="valor-reward" aria-label="Valor earned"><b>+{reward.total} ✧ Valor</b>{reward.lines.map(([l, n]) => <span key={l}>{l} +{n}</span>)}</div>}
        {!assisted && <MasteryResults before={before}/>}
        {!practice && <AchievementToast />}
        {!!lastMoves.length && <details className="recent-moves" open={!campaign}>
          <summary>Last moves</summary>
          <ol className="res-log">{lastMoves.map(e => <li key={e.n}>{eventText(e)}</li>)}</ol>
        </details>}
        <div className="review-tools">
          {!assisted && <button type="button" className="review-launch" onClick={openPractice}>Practice a decision</button>}
          <ReviewButton game={game} commands={commands} outcome={{won, reason: campaign?.done ? campaign.reason : game.endReason ?? ''}}/>
        </div>
        <div className="btnrow center">
          {practice ? <>
            <button className="primary" onClick={() => onRematch(false)}>Try again</button>
            <button className="secondary" onClick={onExit}>Original results</button>
          </> : campaign ? <>
            {next && advance && <button type="button" className="primary big" onClick={() => advance(next.to)}>{next.label}</button>}
            <button type="button" className={next ? 'secondary' : 'primary big'} onClick={onExit}>Campaign map</button>
            <button type="button" className="secondary" onClick={() => onRematch(false)}>Retry Bout</button>
          </> : <>
            {canStartDuel(game.players[0].deckId) && <button type="button" className="primary big" onClick={() => onRematch(false)}>Rematch</button>}
            {canStartDuel(game.players[1].deckId) && <button type="button" className="secondary" onClick={() => onRematch(true)}>Rematch with decks swapped</button>}
            <button type="button" className="secondary" onClick={onExit}>Menu</button>
          </>}
        </div>
        {DEV_TOOLS && <p className="note">Seed {game.seed} · rules {game.rulesVersion}</p>}
      </div>
    </div>
  );
}

export { champion };
