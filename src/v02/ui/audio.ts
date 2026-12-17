import { unlockEffects, mixEffects } from './effects';
import { useEffect } from 'react';
import { getSettings, useSettings } from '../settings';

// Crownfall's English announcer clips and two tracks from Arena of Ascension.
const url = (id: string) => import.meta.env.BASE_URL + 'v02/audio/' + id + '.mp3';
const voices = {
  // Temporary Flite performances of the Arena lines, pending actor recordings.
  bramble: ['bramble-arrival', 'bramble-ascend'],
  kael: ['ACT01_ENC01_SCENE03_KAEL_001', 'ACT01_ENC01_SCENE04_KAEL_001'],
  rowan: ['ACT01_ENC01_SCENE03_ROWAN_002', 'ACT01_ENC01_SCENE04_ROWAN_002'],
  aurelia: ['ACT01_ENC10_SCENE06_AURELIA_001'],
  varr: ['ACT01_ENC10_SCENE06_VARR_002', 'ACT01_ENC12_SCENE08_VARR_003'],
} as const;
export const hasVoice = (id: string) => Object.hasOwn(voices, id);
export function championVoice(id: string, ascend = false, preview = false) {
  if (!Object.hasOwn(voices, id)) return;
  const clips = voices[id as keyof typeof voices];
  const cue = clips[ascend ? 1 : 0];
  if (!cue) return;
  // Keep at most one short response while the announcer finishes speaking.
  if (!preview && voice && !voice.paused) {
    waiting = { cue, until: performance.now() + 1600 };
    return;
  }
  announce(cue, preview);
}
type Cue = typeof voices[keyof typeof voices][number] | 'match.welcome.03' | 'champion.three_star.01' | 'player.low_health.01' | 'victory.02' | 'defeat.01' | 'combat.begin.01';
let tempo = 1;
let music: HTMLAudioElement | undefined;
let voice: HTMLAudioElement | undefined;
let waiting: { cue: Cue; until: number } | undefined;
let started = false;

function mix() {
  mixEffects();
  const s = getSettings();
  if (voice) {
    voice.volume = s.muted ? 0 : s.voice / 100;
    if (document.hidden || !voice.volume) { waiting = undefined; voice.pause(); }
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
export function announce(id: Cue, interrupt = false) {
  const s = getSettings();
  if (!started || document.hidden || s.muted || !s.voice || (!interrupt && voice && !voice.paused)) return;
  waiting = undefined;
  voice?.pause();
  const clip = voice = new Audio(url(id));
  clip.volume = s.voice / 100;
  const finish = () => {
    if (voice !== clip) return;
    voice = undefined;
    const next = waiting;
    waiting = undefined;
    if (next && performance.now() < next.until) announce(next.cue);
    mix();
  };
  clip.onended = clip.onerror = finish;
  void clip.play().then(mix).catch(finish);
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
  waiting = undefined;
  voice?.pause();
  voice = undefined;
  mix();
}
