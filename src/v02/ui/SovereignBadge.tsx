import React from 'react';
import { OUTSIDERS_MAX, SOVEREIGNS } from '../content/sovereigns';

export const sovereignImage = (id: string) => `${import.meta.env.BASE_URL}v02/sovereigns/${id}.webp`;

/** A player's Sovereign in the match bar: portrait and name; its power shows on hover, focus or tap. Dimmed once a once-per-game power is spent. */
export function SovereignBadge({ id, used }: { id?: string; used?: boolean }) {
  const s = id ? SOVEREIGNS[id] : undefined;
  if (!s) return null;
  return <button type="button" className={`sovereign-badge ${used ? 'spent' : ''}`} aria-label={`Sovereign ${s.name}: ${s.text}${used ? ' Already used.' : ''}`}>
    <img src={sovereignImage(s.id)} alt="" /><b>{s.name}{used ? ' · used' : ''}</b>
    <span role="tooltip"><b>{s.name}</b>{s.epithet}<br />{s.text}</span>
  </button>;
}

/** Deck builder: choose one Sovereign, or none. */
export function SovereignPicker({ value, onChange }: { value?: string; onChange: (id: string | undefined) => void }) {
  const s = value ? SOVEREIGNS[value] : undefined;
  return <div className="sovereign-picker">
    <div className="grp">Sovereign</div>
    <div className="sovereign-row" role="group" aria-label="Choose your Sovereign">
      {Object.values(SOVEREIGNS).map((x) => <button type="button" key={x.id} aria-pressed={value === x.id} aria-label={x.name} title={`${x.name}: ${x.text}`}
        className={value === x.id ? 'on' : ''} onClick={() => onChange(value === x.id ? undefined : x.id)}><img src={sovereignImage(x.id)} alt="" /></button>)}
    </div>
    <p className="note">{s ? <><b>{s.name}</b>: {s.text} Your champions follow two Origins, plus up to {OUTSIDERS_MAX} others.</> : 'No Sovereign: any mix of Origins, but no power.'}</p>
  </div>;
}
