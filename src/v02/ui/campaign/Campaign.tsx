import { battleById, type Mark } from '../../campaign/oath';
import { Chronicle } from './Chronicle';
import { findBout, isWatch, watch } from '../../campaign/side';
import { chapterOpen as canEnterChapter, boutOpen } from './access';
import { AchievementToast } from '../progress/AchievementToast';
import type { Destination } from './AfterBout';
import './journey.css';
import { scene } from './portraits';
import { STUDIO } from '../../studio';
import { prizes } from '../../economy/unlocks';
import React, { useState } from 'react';
import { ACT_I } from '../../campaign/act1';
import type { Bout, Chapter, Difficulty, StoryLine } from '../../campaign/act1';
import { objectiveText } from '../../campaign/setup';
import { CARDS, DECKS } from '../../content/cards';
import { useProfile } from '../../economy/profile';
import { portraitImage } from '../cardart';
import { Wallet } from '../collect/Shop';

export interface StartBout { bout: Bout; difficulty: Difficulty; playerDeck: string }

const DIFF_NAMES: Record<Difficulty, string> = { contender: 'Contender', masterwork: 'Masterwork', omega: 'Omega' };
const label = (b: Bout) => (isWatch(b) ? 'Lantern Watch · ' + b.bout + ' / 3 · Proposed' : b.crowning ? 'The Crowning' : `Trial ${b.trial} · Bout ${b.bout}`);

function Lines({ lines }: { lines: StoryLine[] }) {
  return (
    <div className="story-lines">
      {lines.map((l, i) => (
        <p key={i} className={l.speaker === 'Narration' ? 'narration' : 'speech'}>
          {l.speaker !== 'Narration' && <b>{l.speaker}</b>}
          <span>{l.speaker === 'Narration' ? l.text : `“${l.text}”`}</span>
        </p>
      ))}
    </div>
  );
}

/** Act I map: chapters, Trials and Bouts. Bouts unlock in order; the Crowning comes last. */
export function Campaign({ destination, onBack, onStart }: { destination?: Destination; onBack: () => void; onStart: (s: StartBout) => void }) {
  const profile = useProfile();
  const cleared = (id: string) => !!profile.campaign?.[id];
  // A chapter opens once the previous chapter's Crowning is won; the screen opens on the furthest open chapter.
  const chapterOpen = (i: number) => canEnterChapter(profile, i);
  const [chapterIdx, setChapterIdx] = useState(() => {
    const target = destination?.chapter;
    if (target !== undefined && ACT_I.chapters[target] && (STUDIO || chapterOpen(target))) return target;
    let i = 0;
    while (i + 1 < ACT_I.chapters.length && chapterOpen(i + 1)) i++;
    return i;
  });
  const activeTab = React.useRef<HTMLButtonElement>(null);
  React.useLayoutEffect(() => {
    const tab = activeTab.current;
    const tabs = tab?.parentElement;
    if (tab && tabs && tabs.scrollWidth > tabs.clientWidth) {
      tabs.scrollLeft = tab.offsetLeft - tabs.offsetLeft - 8;
    }
  }, [chapterIdx]);
  const chapter: Chapter = ACT_I.chapters[chapterIdx];
  const unlocked = (b: Bout) => boutOpen(profile, chapter, b);
  const next = chapter.bouts.find(b => !cleared(b.id) && unlocked(b));
  const [open, setOpen] = useState<Bout | null>(() => {
    const target = findBout(chapter, destination?.open);
    return target && !battleById(target.id) && (STUDIO || unlocked(target)) ? target : null;
  });
  const [reading, read] = useState<Mark | boolean>(() => {
    const battle = battleById(destination?.open);
    return destination?.story ?? (battle && unlocked(battle) ? { page: battle.page, oath: battle.oath } : false);
  });
  const [intro, setIntro] = useState(() => destination ? !!destination.prologue : !chapter.bouts.some(b => cleared(b.id)));
  React.useEffect(() => {
    if (!open && !intro) return;
    const close = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setOpen(null); setIntro(false); }
    };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [open, intro]);
  const done = chapter.bouts.filter((b) => cleared(b.id)).length;
  const act2Done = STUDIO; // Masterwork and Omega Crownings reopen once Act II is complete.

  return (
    <div className="screen campaign">
      {(reading || (intro && chapterIdx === 0)) && <Chronicle
        start={typeof reading === 'object' ? reading : undefined}
        play={bout => {
          read(false);
          setIntro(false);
          onStart({ bout, difficulty: 'contender', playerDeck: ACT_I.chapters[0].playerDeck });
        }} close={() => { read(false); setIntro(false); }}/>}
      <div className="camp-bg" aria-hidden="true" />
      <div inert={intro || !!open} className="screen-top"><button type="button" className="btn" onClick={onBack}>← Menu</button>
        <h2>{STUDIO && 'Sandbox · '}Act I · {ACT_I.title}</h2><div className="spacer" /><Wallet /></div>
      <div inert={intro || !!open} className="screen-body camp-body">
        <div className="camp-chapter">
          <div className="camp-tabs">
            {ACT_I.chapters.map((c, i) => (
              <button type="button" key={c.id} ref={i === chapterIdx ? activeTab : undefined} aria-pressed={i === chapterIdx}
                className={`chip ${i === chapterIdx ? 'on' : ''}`} disabled={!STUDIO && !chapterOpen(i)}
                onClick={() => { setChapterIdx(i); setIntro(!c.bouts.some(b => cleared(b.id))); }}>
                Chapter {c.numeral} · {c.title}{STUDIO || chapterOpen(i) ? '' : ' 🔒'}</button>
            ))}
          </div>
          <section className="chapter-banner" style={{ backgroundImage: 'url(' + portraitImage(chapter.legend + '-3') + ')' }}>
            <div>
              <span className="camp-num">Chapter {chapter.numeral} · {done} / {chapter.bouts.length} bouts</span>
              <h3>{chapter.title}</h3>
              <progress aria-label="Chapter progress" value={done} max={chapter.bouts.length}/>
              <span>The Crowning · {CARDS[chapter.legend].name}</span>
              {prizes[chapterIdx] && <span className="chapter-reward">
                {cleared(chapter.bouts.at(-1)!.id) || profile.previousClears?.includes(chapter.bouts.at(-1)!.id) ? 'Unlocked' : 'Win the Crowning to unlock'} · {DECKS[prizes[chapterIdx]].name}
              </span>}
            </div>
            <div>
              {next ? <button type="button" className="btn gold" onClick={() => setOpen(next)}>Next · {next.title}</button> :
                <strong>{chapterIdx === ACT_I.chapters.length - 1 ? 'Act I complete' : 'Chapter complete'}</strong>}
              <button type="button" className="btn" onClick={() => read(true)}>Play Arena story</button>
              {chapterIdx !== 0 && <button type="button" className="btn" onClick={() => setIntro(true)}>Chapter notes</button>}
            </div>
          </section>
          {!intro && !open && <AchievementToast />}
          {chapterIdx === 0 && <section className="watch-route" aria-label="Lantern Watch">
            <div><span>Optional · Proposed</span><h3>Lantern Watch</h3>
              <small>{watch.filter(b => cleared(b.id)).length} / {watch.length} cleared · No bout rewards</small>
            </div>
            {watch.map((b,i) => {
              const locked = !STUDIO && !unlocked(b);
              return <button type="button" key={b.id} disabled={locked} onClick={() => setOpen(b)}
                style={{ backgroundImage: 'url(' + portraitImage(b.portrait) + ')' }}>
                <span>{cleared(b.id) ? '✓ Cleared' : locked ? 'Locked' : ['Survive','Defend','Duel'][i]}</span>
                <b>{b.title}</b>
              </button>;
            })}
          </section>}
          {[1, 2, 3, 4].map((t) => (
            <div key={t} className="camp-trial">
              <div className="camp-trial-name">{t <= 3 ? `Trial ${t} · ${chapter.trials[t - 1]}` : 'The Crowning'}</div>
              <div className="camp-nodes">
                {chapter.bouts.filter((b) => b.trial === t).map((b) => {
                  const ok = STUDIO || unlocked(b), won = cleared(b.id);
                  return (
                    <button type="button" key={b.id} aria-current={next === b ? 'step' : undefined} className={`camp-node ${won ? 'won' : ''} ${ok ? '' : 'locked'} ${b.crowning ? 'crowning' : ''}`} disabled={!ok} onClick={() => setOpen(b)}
                      aria-label={`${label(b)}: ${b.title}${won ? ', cleared' : ok ? '' : ', locked'}`}>
                      <span className="cn-art" style={{ backgroundImage: `url(${portraitImage(scene.get(b.id)!)})` }} />
                      <span className="cn-label">{next === b && 'Next · '}{label(b)}</span>
                      <b>{b.title}</b>
                      {won && <span className="cn-done">✓</span>}
                      {!ok && <span className="cn-lock">🔒</span>}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
          <div className="camp-later note">{cleared('c8-crowning') ? 'Act I complete. Act II · Beneath the Arena is coming, and with it the Masterwork and Omega Crownings.' : 'Act II · Beneath the Arena follows Act I.'}</div>
        </div>
      </div>

      {intro && chapterIdx !== 0 && (
        <div className="modal-back" onClick={() => setIntro(false)}>
          <div className="story-panel" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="Prologue">
            <div className="sp-art wide" style={{ backgroundImage: 'url(' + portraitImage(chapter.legend + '-3') + ')' }} />
            <div className="sp-text"><span className="camp-num">Card campaign · Chapter {chapter.numeral} · Proposed</span><h3>{chapter.title}</h3><Lines lines={chapter.intro} />
              <button type="button" className="btn gold" onClick={() => setIntro(false)}>Begin</button></div>
          </div>
        </div>
      )}

      {open && (
        <div className="modal-back" onClick={() => setOpen(null)}>
          <div className="story-panel" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label={open.title}>
            <div className="sp-art portrait" style={{ ['--pic' as string]: `url(${portraitImage(scene.get(open.id)!)})` }}><img src={portraitImage(scene.get(open.id)!)} alt="" /></div>
            <div className="sp-text">
              <button type="button" className="btn to-map" onClick={() => setOpen(null)}>← Campaign map</button>
              <span className="camp-num">{label(open)}</span>
              <h3>{open.title}</h3>
              {isWatch(open) ? <Lines lines={open.story}/> : <details className="bout-notes">
                <summary>Card campaign notes · Proposed</summary>
                <Lines lines={open.story}/>
              </details>}
              <div className="sp-rules">
                <div><b>Objective</b> {objectiveText(open.objective)}</div>
                {open.rules && <div><b>Rules</b> {open.rules}</div>}
                <div><b>Rival</b> {open.rival} · <b>Your deck</b> {chapter.playerDeckName}</div>
                {isWatch(open) ? <div>Optional side story. No Valor or cards for clearing this bout.</div> :
                <div><b>Reward</b> ✧ {open.reward.valor} Valor{open.reward.cards?.length ? ` · ${open.reward.cards.map((c) => `${CARDS[c].name}${(CARDS[c] as { star?: number }).star && (CARDS[c] as { star: number }).star > 1 ? ` ${'★'.repeat((CARDS[c] as { star: number }).star)}` : ''}`).join(', ')}` : ''}{cleared(open.id) || profile.previousClears?.includes(open.id) ? ' (already claimed)' : ''}</div>}
              </div>
              {open.crowning ? (
                <div className="sp-diff">
                  {(['contender', 'masterwork', 'omega'] as Difficulty[]).map((d) => {
                    const locked = d !== 'contender' && !act2Done;
                    return <button type="button" key={d} className={`btn ${d === 'contender' ? 'gold' : ''}`} disabled={locked}
                      title={locked ? 'Reopens once Act II is complete.' : ''} onClick={() => onStart({ bout: open, difficulty: d, playerDeck: chapter.playerDeck })}>
                      {DIFF_NAMES[d]}{locked ? ' 🔒' : ''}</button>;
                  })}
                  <p className="note">Masterwork and Omega Crownings reopen after Act II, with the legend’s Masterwork and Omega cards.</p>
                </div>
              ) : <button type="button" className="btn gold" onClick={() => onStart({ bout: open, difficulty: 'contender', playerDeck: chapter.playerDeck })}>Begin Bout</button>}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
