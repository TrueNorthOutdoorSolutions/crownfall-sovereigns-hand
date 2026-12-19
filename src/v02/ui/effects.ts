import { getSettings } from '../settings';

let ctx: AudioContext | undefined;
let bus: GainNode | undefined;

// Unlock synthesis only on a player gesture. Audio is optional on restricted browsers.
export function unlockEffects() {
  if (getSettings().muted || !window.AudioContext) return;
  try {
    if (!ctx) {
      ctx = new AudioContext();
      bus = ctx.createGain();
      bus.connect(ctx.destination);
      mixEffects();
    }
    if (ctx.state === 'suspended') void ctx.resume().catch(() => {});
  } catch { /* Allow silent play. */ }
}

export function mixEffects() {
  if (!ctx || !bus) return;
  const s = getSettings();
  bus.gain.setTargetAtTime(document.hidden || s.muted ? 0 : s.effects / 100, ctx.currentTime, .01);
}

type Sound = 'formation' | 'deploy' | 'awaken' | 'pierce' | 'collapse' | 'triumph' | 'last' | 'rally' | 'strike' | 'block' | 'shard' | 'ascend' | 'scheme' | 'play' | 'seal' | 'foil' | 'reveal';
export function sound(cue: Sound, rays = 6, duration = 4.2) {
  const audio = ctx, out = bus;
  if (!audio || !out || document.hidden || getSettings().muted || !getSettings().effects) return;
  const chord = cue === 'awaken' ? audio.createGain() : undefined;
  chord?.connect(out);
  const tone = (hz: number, end: number, delay: number, duration: number, volume: number, wave: OscillatorType = 'sine') => {
    const t = audio.currentTime + delay;
    const osc = audio.createOscillator(), env = audio.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(hz, t);
    osc.frequency.exponentialRampToValueAtTime(end, t + duration);
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(volume, t + .007);
    env.gain.exponentialRampToValueAtTime(.0001, t + duration);
    osc.connect(env).connect(chord ?? out);
    osc.start(t);
    osc.stop(t + duration);
  };
  switch (cue) {
    case 'awaken': {
      const root = [146.83, 164.81, 196, 220, 246.94][rays % 5];
      tone(root / 2, root, 0, .55, .17, 'triangle');
      [2, 3, 4].forEach((n,i) => {
        const delay = duration * (.15 + .06*i);
        tone(root*n, root*n, delay, .75, .12);
        tone(root*n*2, root*n*2, delay, .42, .04);
      });
      tone(175, 42, duration*.27, .6, .25);
      // Skipping or replaying should never stack scheduled chords.
      return () => { chord?.gain.setTargetAtTime(0, audio.currentTime, .012); };
    }
    case 'pierce':
      tone(430, 78, 0, .17, .15, 'triangle');
      tone(195, 34, .13, .48, .32);
      [1046, 1568, 2093].forEach((hz,i) => tone(hz, hz*.84, .15+i*.03, .38, .07));
      break;
    case 'rally':
      tone(196, 392, 0, .27, .16, 'triangle');
      tone(587, 587, .08, .32, .12);
      tone(784, 784, .14, .44, .10);
      break;
    case 'strike':
    case 'block':
      tone(210, 42, 0, .35, .55, 'triangle');
      if (cue === 'block') [587, 894, 1510].forEach(f => tone(f, f * .99, .04, .45, .09));
      break;
    case 'collapse':
    case 'triumph': {
      tone(155, 32, 0, .86, .42, 'triangle');
      const chord = cue === 'triumph' ? [294, 440, 587, 740] : [294, 220, 175, 147];
      chord.forEach((hz,i) => tone(hz, hz, .16+i*.092, 1.12, .095));
      [1976, 2637, 1568, 3136].forEach((hz,i) => tone(hz, hz*.92, .08+i*.03, .7, .055));
      break;
    }
    case 'last':
      // A brief double beat on arrival, never a loop under the player's decision.
      tone(103, 48, .20, .24, .34);
      tone(86, 43, .39, .28, .25);
      // fall through to the glass impact
    case 'shard':
      tone(130, 38, 0, .58, .45);
      [1568, 1175, 2349, 988, 1760].forEach((f,i) => tone(f, f * .94, .031*i, .48, .073));
      break;
    case 'scheme': tone(920, 190, 0, .31, .19); tone(170, 680, .08, .45, .18); break;
    case 'formation':
      // Paired shield strikes above the common deployment drum.
      for (const delay of [.28, .39]) {
        tone(820, 760, delay, .22, .044, 'triangle');
        tone(1740, 1630, delay, .14, .022);
      }
      tone(135, 53, .38, .38, .14);
      // falls through
    case 'deploy':
      tone(140, 360, 0, .17, .062, 'triangle');
      tone(182, 49, .17, .36, .24);
      tone(440, 112, .17, .13, .09, 'triangle');
      break;
    case 'play': tone(270, 85, 0, .16, .22, 'triangle'); break;
    case 'seal': tone(90, 370, 0, .36, .32, 'triangle'); tone(200, 50, .18, .28, .45); break;
    case 'reveal': tone(659, 659, 0, .23, .15); break;
    case 'foil':
    case 'ascend':
      [293.66,440,587.33,739.99,880].forEach((f,i) => tone(f, f, i*.08, .86, .17));
      break;
  }
}
