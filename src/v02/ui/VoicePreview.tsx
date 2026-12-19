import React, { useEffect, useState } from 'react';
import { useSettings } from '../settings';
import { previewCard } from './audio';
import { cardCue } from './cardAudio';
import './voices.css';

export function VoicePreview({ ids }: { ids: string[] }) {
  const { muted, voice } = useSettings();
  const [active, select] = useState<string>();
  const disabled = muted || !voice;
  const playing = active && ids.includes(active) && !disabled ? active : undefined;
  useEffect(() => {
    if (!playing) { select(undefined); return; }
    return previewCard(playing, () => select(undefined));
  }, [playing]);
  const titles = ['Entrance', 'Ascension', 'Awakening'];
  return <div className="voice-samples" role="group" aria-label="Card audio">
    {disabled ? <small>Voices muted</small> : ids.map((id,i) => {
      const title = ids.length === 1 ? (cardCue(id).champion ? 'Hear voice' : 'Hear card') : titles[i];
      const on = playing === id;
      return <button type="button" key={id} aria-pressed={on} onClick={() => select(on ? undefined : id)}>
        <svg aria-hidden="true" viewBox="0 0 16 16">
          <path fill="currentColor" d={on ? 'M3 3H13V13H3Z' : 'M3 1L14 8L3 15Z'}/>
        </svg>{title}
      </button>;
    })}
  </div>;
}
