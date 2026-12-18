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

type Sound = 'collapse' | 'triumph' | 'last' | 'rally' | 'strike' | 'block' | 'shard' | 'ascend' | 'scheme' | 'play' | 'seal' | 'foil' | 'reveal';
export function sound(cue: Sound) {
  const audio = ctx, out = bus;
  if (!audio || !out || document.hidden || getSettings().muted || !getSettings().effects) return;
  const tone = (hz: number, end: number, delay: number, duration: number, volume: number, wave: OscillatorType = 'sine') => {
    const t = audio.currentTime + delay;
    const osc = audio.createOscillator(), env = audio.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(hz, t);
    osc.frequency.exponentialRampToValueAtTime(end, t + duration);
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(volume, t + .007);
    env.gain.exponentialRampToValueAtTime(.0001, t + duration);
    osc.connect(env).connect(out);
    osc.start(t);
    osc.stop(t + duration);
  };
  switch (cue) {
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
    case 'play': tone(270, 85, 0, .16, .22, 'triangle'); break;
    case 'seal': tone(90, 370, 0, .36, .32, 'triangle'); tone(200, 50, .18, .28, .45); break;
    case 'reveal': tone(659, 659, 0, .23, .15); break;
    case 'foil':
    case 'ascend':
      [293.66,440,587.33,739.99,880].forEach((f,i) => tone(f, f, i*.08, .86, .17));
      break;
  }
}
