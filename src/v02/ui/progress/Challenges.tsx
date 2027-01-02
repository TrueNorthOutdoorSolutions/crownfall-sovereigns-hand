// Challenges screen (PROPOSED 2026-10-11): 3 daily + 3 weekly challenges, one reroll a day, and the permanent
// Champion Challenges for the Tier V legends. Renders inside the 1600×900 stage like Collection and Decks.
import { Sigil } from '../Regalia';
import React, { useEffect, useState } from 'react';
import { LEGENDS, CHAMPION_CHALLENGES, activeChallenges, challengeText, championTiersDone, championValue } from '../../progress/challenges';
import type { ActiveChallenge } from '../../progress/challenges';
import { canReroll, claimChallenge, claimChampionChallenge, rerollChallenge } from '../../progress/claim';
import { useProgress } from '../../progress/stats';
import { portraitImage } from '../cardart';
import { artUrl } from '../cardview';
import { ValorGem, Wallet } from '../collect/Shop';
import { DECKS, STARTER_DECK_IDS } from '../../content/cards';
import './progress.css';
import './challenges.css';
import { CombatPuzzles } from './CombatPuzzles';

function left(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return d > 0 ? `${d}d ${h}h ${pad(m)}m` : `${pad(h)}:${pad(m)}:${pad(sec)}`;
}

/** Number of challenges (daily, weekly and Champion tiers) ready to claim, for a badge on the home tile. */
export function useChallengeBadge(): number {
  const p = useProgress();
  const now = new Date();
  const active = activeChallenges(now, p.ch.swaps).filter((a) => !p.ch.claimed[a.instance] && (p.ch.progress[a.instance] ?? 0) >= a.def.target).length;
  const champ = CHAMPION_CHALLENGES.reduce((n, c) => n + Math.max(0, championTiersDone(c, p.stats) - (p.ch.champClaimed[c.id] ?? 0)), 0);
  return active + champ;
}

// Keep each painting with its objective, including after a reroll.
const artByMetric: Record<string, string> = {
  matches: 'bramble', wins: 'sol', deploys: 'rowan', ascensions: 'aurex',
  awakenings: 'atlas', shards_broken: 'crownless', defeats: 'grimm',
  tactics: 'kael', schemes_sprung: 'noctara', relics: 'gearwick',
  edicts: 'borin', bouts_won: 'unwritten', champions_played: 'fen',
  tokens: 'mother', wins_custom: 'hexie', decks_won: 'solara',
  flawless_wins: 'veyra', win_streak: 'nyx',
};
const portrait = (id: string, rank: number) => portraitImage(id + '-' + rank) ?? artUrl(id, rank);

function Meter({ name, value, target }: { name: string; value: number; target: number }) {
  return <div className="quest-meter">
    <progress aria-label={name} value={value} max={target}/>
    <span>{value} / {target}</span>
  </div>;
}

export function Challenges({ onBack }: { onBack: () => void }) {
  const p = useProgress();
  const [now, setNow] = useState(() => new Date());
  const [group, setGroup] = useState<'timed' | 'legends' | 'puzzles'>('timed');
  const legends = group === 'legends';
  const [selected, select] = useState(LEGENDS[0][0]);
  const [swap, setSwap] = useState<ActiveChallenge | null>(null);
  const [msg, setMsg] = useState('');
  const dialog = React.useRef<HTMLDialogElement>(null);
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(t); }, []);
  useEffect(() => { if (!msg) return; const t = setTimeout(() => setMsg(''), 2600); return () => clearTimeout(t); }, [msg]);
  useEffect(() => {
    if (swap) dialog.current?.showModal();
    else dialog.current?.close();
  }, [swap]);
  const active = activeChallenges(now, p.ch.swaps);
  const timed = active.map(a => {
    const value = Math.min(p.ch.progress[a.instance] ?? 0, a.def.target);
    const claimed = !!p.ch.claimed[a.instance];
    return { a, value, claimed, owed: !claimed && value === a.def.target ? a.def.valor : 0 };
  });
  const permanent = CHAMPION_CHALLENGES.map(c => {
    const done = championTiersDone(c, p.stats);
    const target = c.tiers[Math.min(done, c.tiers.length - 1)];
    const owed = c.valor.slice(p.ch.champClaimed[c.id] ?? 0, done).reduce((n, x) => n + x, 0);
    return { c, done, target, owed };
  });
  const total = [...timed, ...permanent].reduce((n, x) => n + x.owed, 0);
  const rerollOk = canReroll(now);
  const collect = (amount: number) => setMsg(amount ? `Claimed ${amount} Valor.` : 'No reward available.');
  const claimAll = () => {
    const at = new Date();
    let amount = 0;
    for (const {a, owed} of timed) if (owed) amount += claimChallenge(a.instance, at);
    for (const {c, owed} of permanent) if (owed) amount += claimChampionChallenge(c.id);
    collect(amount);
  };
  const decks = STARTER_DECK_IDS.filter(id => DECKS[id].main.some(([card]) => card.split('@')[0] === selected));
  const legendName = LEGENDS.find(([id]) => id === selected)![1];

  return <div className="screen hall hall-challenges">
    <header className="screen-top">
      <button className="btn" onClick={onBack}>← Menu</button>
      <h2><Sigil name="challenges"/>Challenges</h2>
      <div className="spacer"/>
      {total > 0 && <button className="btn gold" onClick={claimAll}>Claim all · {total} Valor</button>}
      <Wallet/>
    </header>
    <main className="quests">
      <nav aria-label="Challenge groups">
        <button aria-pressed={group==='timed'} onClick={() => setGroup('timed')}>Daily &amp; weekly {timed.some(x => x.owed) && <i/>}</button>
        <button aria-pressed={legends} onClick={() => setGroup('legends')}>Champion challenges {permanent.some(x => x.owed) && <i/>}</button>
        <button aria-pressed={group==='puzzles'} onClick={() => setGroup('puzzles')}>Combat puzzles</button>
        <span>{group==='puzzles' ? 'Practice · No Valor or match rewards' : legends ? 'Permanent · Progress carries over between matches' : rerollOk ? 'One free reroll today · Daily or weekly' : 'Next reroll at midnight'}</span>
      </nav>
      {group==='puzzles' ? <CombatPuzzles/> : !legends ? (['daily','weekly'] as const).map(period => {
        const list = timed.filter(x => x.a.def.category === period);
        return <section key={period} className={period}>
          <header><h3>{period === 'daily' ? 'Daily' : 'Weekly'}</h3>
            <span>{list.filter(x => x.value === x.a.def.target).length} of {list.length} complete</span>
            <b>{period === 'weekly' ? 'Resets Monday' : 'Resets at midnight'} · {left(list[0].a.endsAt - now.getTime())}</b>
          </header>
          <div className="quest-row">
            {list.map(({ a, value, claimed, owed }) => {
              const { name, target, metric, desc, valor } = a.def;
              const art = artByMetric[metric.split(':')[1]] ?? 'sol';
              return <article key={a.instance} className={owed ? 'ready' : ''}>
                <img alt="" src={portrait(art, period === 'daily' ? 2 : 3)}/>
                <h4>{name}</h4><p>{challengeText(desc, target)}</p>
                <Meter name={name} value={value} target={target}/>
                <footer><span><ValorGem/>{valor} Valor</span>
                  {claimed ? <b>✓ Claimed</b> : owed ?
                    <button className="btn gold" onClick={() => collect(claimChallenge(a.instance))}>Claim</button> :
                    <button className="btn" disabled={!rerollOk} aria-label={`Reroll ${name}`} onClick={() => setSwap(a)}>↻ Reroll</button>}
                </footer>
              </article>;
            })}
          </div>
        </section>;
      }) : <div className="legend-board">
        <aside aria-label="Tier V champions">
          {LEGENDS.map(([id, name]) => <button key={id} aria-pressed={selected === id} onClick={() => select(id)}>
            <img alt="" src={portrait(id, 2)}/>{name}
            {permanent.some(x => x.c.champion === id && x.owed) && <i aria-label="Reward ready"/>}
          </button>)}
        </aside>
        <section key={selected}>
          <header style={{backgroundImage:`url("${portrait(selected, 3)}")`}}>
            <small>Act I · Tier V</small><h3>{legendName}</h3>
            <p>{decks.length ? 'Starter decks · ' + decks.map(id => DECKS[id].name).join(' / ') : 'Build a deck with this champion in Decks.'}</p>
          </header>
          {permanent.filter(x => x.c.champion === selected).map(({ c, target, done, owed }) =>
            <article key={c.id}>
              <h4>{c.name}</h4><p>{challengeText(c.desc, target)}</p>
              <Meter name={c.name} value={Math.min(championValue(c, p.stats), target)} target={target}/>
              <footer>{c.tiers.map((goal, i) => <span key={goal} className={i < done ? 'earned' : ''} title={challengeText(c.desc, goal)}>
                {i < done && '✓ '}{goal} · <ValorGem/>{c.valor[i]}
              </span>)}
              {owed ? <button className="btn gold" onClick={() => collect(claimChampionChallenge(c.id))}>Claim {owed} Valor</button> : done === c.tiers.length && <b>✓ Complete</b>}
              </footer>
            </article>)}
        </section>
      </div>}
    </main>
    <dialog className="swap-quest" ref={dialog} onCancel={() => setSwap(null)}>
      <small>Use today’s reroll?</small><h3>{swap?.def.name}</h3>
      <p>You’ll lose progress on this challenge. Its replacement starts at zero. Your next reroll is available at midnight.</p>
      <footer><button className="btn" onClick={() => setSwap(null)}>Keep challenge</button>
        <button className="btn gold" onClick={() => {
          if (swap) setMsg(rerollChallenge(swap.instance) ?? 'Challenge replaced.');
          setSwap(null);
        }}>Use reroll</button></footer>
    </dialog>
    {msg && <div className="pg-msg" role="status">{msg}</div>}
  </div>;
}
