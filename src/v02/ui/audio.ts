import { useEffect } from 'react';
import { getSettings, useSettings } from '../settings';

// Crownfall's English announcer clips and two tracks from Arena of Ascension.
const url = (id: string) => import.meta.env.BASE_URL + 'v02/audio/' + id + '.mp3';
type Cue = 'match.welcome.03' | 'champion.three_star.01' | 'player.low_health.01' | 'victory.02' | 'defeat.01' | 'combat.begin.01';
let music: HTMLAudioElement | undefined;
let voice: HTMLAudioElement | undefined;
let started = false;

function mix() {
  const s = getSettings();
  if (voice) {
    voice.volume = s.muted ? 0 : s.voice / 100;
    if (document.hidden || !voice.volume) voice.pause();
  }
  if (!music) return;
  music.volume = s.muted ? 0 : s.music / 100 * (voice && !voice.paused ? .28 : 1);
  if (!music.volume || document.hidden) music.pause();
  else if (music.paused && started) void music.play().catch(() => {});
}
function start() {
  started = true;
  mix();
}
export function announce(id: Cue, interrupt = false) {
  const s = getSettings();
  if (!started || document.hidden || s.muted || !s.voice || (!interrupt && voice && !voice.paused)) return;
  voice?.pause();
  const clip = voice = new Audio(url(id));
  clip.volume = s.voice / 100;
  clip.onended = () => { if (voice === clip) voice = undefined; mix(); };
  clip.onerror = () => { if (voice === clip) voice = undefined; mix(); };
  void clip.play().then(mix).catch(() => { if (voice === clip) voice = undefined; mix(); });
}
export function useSoundtrack(inMatch: boolean) {
  const settings = useSettings();
  useEffect(() => {
    music = new Audio();
    music.loop = true;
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
export function stopVoice() {
  voice?.pause();
  voice = undefined;
  mix();
}
