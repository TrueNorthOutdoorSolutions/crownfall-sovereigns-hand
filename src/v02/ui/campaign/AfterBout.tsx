import { battleById, saveStory, type Mark } from '../../campaign/oath';
import { scenes } from '../../campaign/arenaStory.json';
import { chapterOf, watch, isWatch } from '../../campaign/side';
import React, { useState } from 'react';
import { ACT_I, type Bout } from '../../campaign/act1';
import { CARDS, isChampionCard } from '../../content/cards';
import { getProfile } from '../../economy/profile';
import { CardReader } from '../CardReader';
import { portraitImage } from '../cardart';

export type Destination = { chapter: number; open?: string; prologue?: boolean; story?: Mark };

export function followUp(bout: Bout) {
  const chapter = chapterOf(bout.id);
  const battle = battleById(bout.id);
  if (battle) return { label: 'Continue story', to: { chapter, story: { page: battle.page + 1, oath: battle.oath } } };
  const path = isWatch(bout) ? watch : ACT_I.chapters[chapter].bouts;
  const next = path[path.findIndex(b => b.id === bout.id) + 1];
  const later = ACT_I.chapters[chapter + 1];
  if (next && !getProfile().campaign?.[next.id]) {
    return { label: 'Next bout · ' + next.title, to: { chapter, open: next.id } };
  }
  if (bout.crowning && later && !getProfile().campaign?.[later.bouts[0].id]) {
    return { label: 'Chapter ' + later.numeral + ' · ' + later.title, to: { chapter: chapter + 1, prologue: true } };
  }
}

export function AfterBout({ bout, first, unlock }: { bout: Bout; first: boolean; unlock?: string }) {
  const [reading, read] = useState<string>();
  if (isWatch(bout)) return <section className="bout-loot" role="status">
    <div><small>Lantern Watch · {bout.bout} / {watch.length}</small>
      <strong>{bout === watch.at(-1) ? 'Lantern Watch complete' : 'Side bout cleared'}</strong>
    </div>
  </section>;
  const last = ACT_I.chapters.at(-1)!.bouts.at(-1)!.id === bout.id;
  return <section className="bout-loot" aria-label="Campaign rewards">
    <div role="status">
      <small>{last ? 'Act I complete' : bout.crowning ? 'Chapter complete' : 'Bout cleared'}</small>
      <strong>{first ? '+' + bout.reward.valor + ' Valor' : 'Reward already claimed'}</strong>
      {unlock && <span>Deck unlocked · {unlock}</span>}
    </div>
    {first && bout.reward.cards?.map(id => {
      const card = CARDS[id];
      const name = card.name + (isChampionCard(card) ? ' ' + '★'.repeat(card.star) : '');
      return <button type="button" key={id} aria-label={'Inspect reward ' + name} onClick={() => read(id)}>
        <img alt="" src={portraitImage(id)} />
        <span>{name}<small>View card ›</small></span>
      </button>;
    })}
    {reading && <CardReader id={reading} onClose={() => read(undefined)} closeLabel="Back to rewards"/>}
  </section>;
}

export function StoryOutcome({ id, won }: { id: string; won: boolean }) {
  const battle = battleById(id)!;
  React.useEffect(() => {
    if (won) saveStory({ page: battle.page + 1, oath: battle.oath });
  }, [battle, won]);
  const scene = scenes.find(s => s.key === (won ? battle.victory : battle.defeat));
  return <section className="oath-outcome" aria-label="The Broken Oath">
    <strong>The Broken Oath · Battle {[1,2,4,5,6].indexOf(battle.page) + 1} of 5</strong>
    {scene?.items.map(item => {
      const line = 'line' in item && item.line;
      if (!line || (line.branch && line.branch !== battle.oath)) return null;
      return <div key={line.id}><b>{line.name}</b> {line.text}</div>;
    })}
  </section>;
}
