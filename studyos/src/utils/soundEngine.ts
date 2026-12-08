import { AmbientSoundType } from '../types/study';

let activeCtx: AudioContext | null = null;
let activeSource: AudioNode | null = null;
let activeGain: GainNode | null = null;
let activeSoundType: AmbientSoundType = 'off';

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!activeCtx || activeCtx.state === 'closed') {
    activeCtx = new Ctx();
  }
  if (activeCtx.state === 'suspended') {
    void activeCtx.resume().catch(() => {});
  }
  return activeCtx;
}

export function playCompletionChime(): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.14);
      gain.gain.setValueAtTime(0.0001, now + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.09, now + idx * 0.14 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.14 + 0.55);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.14);
      osc.stop(now + idx * 0.14 + 0.58);
    });
  } catch {
    // Ignore browser autoplay restrictions
  }
}

export function stopAmbientSound(): void {
  try {
    if (activeSource && 'stop' in activeSource && typeof (activeSource as AudioBufferSourceNode).stop === 'function') {
      (activeSource as AudioBufferSourceNode).stop();
    }
    activeSource?.disconnect();
    activeGain?.disconnect();
  } catch {
    // Ignore teardown errors
  } finally {
    activeSource = null;
    activeGain = null;
    activeSoundType = 'off';
  }
}

export function syncAmbientSound(type: AmbientSoundType, shouldPlay: boolean): void {
  if (!shouldPlay || type === 'off') {
    if (activeSource) stopAmbientSound();
    return;
  }
  if (activeSoundType === type && activeSource) {
    return;
  }

  stopAmbientSound();

  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const bufferSize = ctx.sampleRate * 3;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    // Generate filtered pink/brown noise depending on ambience preset
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < bufferSize; i += 1) {
      const white = Math.random() * 2 - 1;
      if (type === 'whitenoise') {
        data[i] = white * 0.25;
      } else if (type === 'cafe') {
        b0 = 0.997 * b0 + white * 0.03;
        b1 = 0.985 * b1 + white * 0.04;
        b2 = 0.95 * b2 + white * 0.06;
        const swell = 0.7 + 0.3 * Math.sin((i / ctx.sampleRate) * 1.4);
        data[i] = (b0 + b1 * 0.5 + b2 * 0.25) * swell * 0.65;
      } else {
        // Rain: soft pink texture with occasional crisp droplets
        b0 = 0.992 * b0 + white * 0.06;
        const droplet = Math.random() > 0.9985 ? (Math.random() - 0.5) * 0.6 : 0;
        data[i] = (b0 * 0.7 + white * 0.08 + droplet) * 0.55;
      }
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = type === 'whitenoise' ? 'lowpass' : type === 'rain' ? 'bandpass' : 'lowpass';
    filter.frequency.setValueAtTime(
      type === 'rain' ? 1400 : type === 'cafe' ? 680 : 2400,
      ctx.currentTime,
    );
    if (type === 'rain') {
      filter.Q.setValueAtTime(0.65, ctx.currentTime);
    }

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.08, ctx.currentTime + 0.5);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start();

    activeSource = src;
    activeGain = gain;
    activeSoundType = type;
  } catch {
    // Ignore restricted audio environments
  }
}
