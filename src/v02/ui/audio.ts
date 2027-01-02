import { cardCue, recorded } from './cardAudio';
import { unlockEffects, mixEffects } from './effects';
import { useEffect } from 'react';
import { getSettings, useSettings } from '../settings';

// Crownfall's English announcer clips and two tracks from Arena of Ascension.
// Bundle URLs only. Playback still loads one clip at a time.
const takes = import.meta.glob<string>('../performances/*.mp3', { eager: true, query: '?url', import: 'default' });
const replacements = new Map(Object.entries(takes).map(([path, src]) => {
  const key = path.slice('../performances/'.length, -4);
  return [recorded[key] ?? 'cards/' + key, src];
}));
const url = (id: string) => replacements.get(id) ?? import.meta.env.BASE_URL + 'v02/audio/' + id + '.mp3';
type Cue = string;
interface Waiting { cue: Cue; until: number; champion: boolean }
const waiting: Waiting[] = [];
let previewClip: HTMLAudioElement | undefined;

// A preview may be stopped by its own panel, never by closing an unrelated card.
export function previewCard(id: string, done: () => void) {
  const clip = announce(cardCue(id).file, true);
  if (!clip) { done(); return; }
  previewClip = clip;
  const clear = () => {
    clip.removeEventListener('ended', finish);
    clip.removeEventListener('pause', finish);
    clip.removeEventListener('error', finish);
  };
  const finish = () => { clear(); done(); };
  clip.addEventListener('ended', finish, {once:true});
  clip.addEventListener('pause', finish, {once:true});
  clip.addEventListener('error', finish, {once:true});
  return () => { clear(); if (voice === clip) stopVoice(); };
}

export function speakCard(id: string) {
  const settings = getSettings();
  const { file, champion } = cardCue(id);
  if (!started || settings.muted || !settings.voice || document.hidden ||
      settings.cardVoices === 'off' || (!champion && settings.cardVoices === 'champions')) return;
  // A quick opening play takes priority over the welcome or battle introduction.
  if (!voice || voice.paused || voice === previewClip || introduction === voice) {
    announce(file, true);
    return;
  }
  // A rapid chain gets one voice at a time. Preserve champion reactions first.
  if (waiting.some(w => w.cue === file)) return;
  if (waiting.length === 2) {
    const expendable = waiting.findIndex(w => !w.champion);
    if (expendable < 0 && !champion) return;
    waiting.splice(Math.max(0, expendable), 1);
  }
  waiting.push({ cue: file, champion, until: performance.now() + (champion ? 3200 : 2100) });
}
let tempo = 1;
let music: HTMLAudioElement | undefined;
let voice: HTMLAudioElement | undefined;
let introduction: HTMLAudioElement | undefined;

let started = false;

function mix() {
  mixEffects();
  const s = getSettings();
  if (voice) {
    voice.volume = s.muted ? 0 : s.voice / 100;
    if (document.hidden || !voice.volume) { waiting.length = 0; voice.pause(); }
  }
  if (!music) return;
  music.volume = s.muted ? 0 : s.music / 100 * (voice && !voice.paused ? .28 : 1);
  if (!music.volume || document.hidden) music.pause();
  else if (music.paused && started) void music.play().catch(() => {});
}
function start() {
  unlockEffects();
  started = true;
  mix();
}
export function announce(id: Cue, interrupt = false): HTMLAudioElement | undefined {
  const s = getSettings();
  if (!started || document.hidden || s.muted || !s.voice || (!interrupt && voice && !voice.paused)) return;
  if (interrupt) waiting.length = 0;
  previewClip = undefined;
  voice?.pause();
  const clip = voice = new Audio(url(id));
  introduction = id === 'match.welcome.03' || id === 'combat.begin.01' ? clip : undefined;
  clip.volume = s.voice / 100;
  const finish = () => {
    if (voice !== clip) return;
    voice = undefined;
    introduction = undefined;
    previewClip = undefined;
    while (waiting.length) {
      const next = waiting.shift()!;
      if (performance.now() < next.until && announce(next.cue)) break;
    }
    mix();
  };
  clip.onended = clip.onerror = finish;
  void clip.play().then(mix).catch(finish);
  return clip;
}
export function useSoundtrack(inMatch: boolean) {
  const settings = useSettings();
  useEffect(() => {
    music = new Audio();
    music.loop = true;
    music.playbackRate = inMatch ? tempo : 1;
    music.preload = 'none';
    music.src = url(inMatch ? 'swords-and-ashes' : 'across-the-kingdom');
    document.addEventListener('click', start, true);
    document.addEventListener('keydown', start, true);
    document.addEventListener('visibilitychange', mix);
    mix();
    return () => {
      document.removeEventListener('click', start, true);
      document.removeEventListener('keydown', start, true);
      document.removeEventListener('visibilitychange', mix);
      music?.pause();
      music = undefined;
    };
  }, [inMatch]);
  useEffect(mix, [settings]);
}
// Keep the same track and its position as the last shards come under threat.
export function useBattleTempo(shards: number, finished: boolean) {
  useEffect(() => {
    tempo = finished ? 1 : shards === 1 ? 1.09 : shards === 2 ? 1.04 : 1;
    if (music) music.playbackRate = tempo;
    return () => { tempo = 1; };
  }, [shards, finished]);
}
export function stopVoice() {
  introduction = undefined;
  previewClip = undefined;
  waiting.length = 0;
  voice?.pause();
  voice = undefined;
  mix();
}
