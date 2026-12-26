import React, { useEffect, useState } from 'react';
import { CARDS, isChampionCard, isSpellCard } from '../content/cards';
import './printedImage.css';

type Props = {
  id: string;
  src: string;
  alt?: string;
  className?: string;
  lazy?: boolean;
  live?: { might: number; guard: number };
};

// Slots are reused when drawing, browsing, flipping packs and ascending.
// Reset the image and its retry budget together, even for cached responses.
export function PrintedImage(props: Props) {
  return <PrintRequest key={props.src} {...props}/>;
}

function PrintRequest({id, src, alt = '', className, lazy, live}: Props) {
  const [attempt, setAttempt] = useState(0);
  const [status, setStatus] = useState<'loading' | 'failed' | 'ready'>('loading');
  useEffect(() => {
    if (status !== 'failed') return;
    const retry = () => {
      setStatus('loading');
      setAttempt(n => n + 1);
    };
    // Bypass a cached failed response, but stop after two automatic retries.
    const timer = attempt < 2 && navigator.onLine
      ? window.setTimeout(retry, attempt ? 1800 : 400) : undefined;
    window.addEventListener('online', retry);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('online', retry);
    };
  }, [status, attempt]);

  const url = attempt ? src + (src.includes('?') ? '&' : '?') + 'retry=' + attempt : src;
  // Use only this exact printing's separate portrait, never a different edition.
  const number = (attempt || status === 'failed') && src.split('?', 1)[0].match(/\/cards\/s1\/(\d{3})\.webp$/)?.[1];
  const portrait = number ? `${import.meta.env.BASE_URL}v02/portraits/${number}.webp` : undefined;
  return <>
    <img src={url} alt={alt} draggable={false} className={className}
      loading={lazy ? 'lazy' : 'eager'}
      style={status === 'ready' ? undefined : { opacity: 0 }}
      onLoad={() => setStatus('ready')} onError={() => setStatus('failed')}/>
    {status !== 'ready' && <PrintSummary id={id} portrait={portrait} live={live}/>}
  </>;
}

function PrintSummary({id, portrait, live}: Pick<Props, 'id' | 'live'> & {portrait?: string}) {
  const c = CARDS[id];
  const unit = isChampionCard(c);
  const type = unit ? '★'.repeat(c.star) : isSpellCard(c) && c.swift ? 'Swift Tactic' : c.kind;
  const backgroundImage = portrait
    ? `linear-gradient(#06132329, #081d30ed 41%, #06121d 90%), url("${portrait}")`
    : undefined;
  return <span className="print-summary" style={{backgroundImage}} aria-hidden="true">
    <span className="print-meta">{type}{c.kind !== 'token' && <> · {c.kind === 'ascension' ? '↑' : 'Cost '}{c.cost}</>}</span>
    <strong>{c.name}</strong>
    {unit && <span className="print-stats">Might {live?.might ?? c.might} · Guard {live?.guard ?? c.guard}</span>}
    <span className="print-rules">
      {unit && c.keywords.length > 0 && <b>{c.keywords.join(' · ')}</b>}
      {unit && c.ability && <b>{c.ability}</b>}
      {c.text}
    </span>
  </span>;
}
