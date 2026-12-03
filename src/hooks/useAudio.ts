import { useEffect } from 'react';
import { useGameStore } from '../store/useGameStore';

let sharedAudioCtx: AudioContext | null = null;
let noiseBuffer: AudioBuffer | null = null;
let engineOsc: OscillatorNode | null = null;
let engineGain: GainNode | null = null;
let engineFilter: BiquadFilterNode | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new AudioCtx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    void sharedAudioCtx.resume();
  }
  return sharedAudioCtx;
}

function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (noiseBuffer) return noiseBuffer;
  const bufferSize = Math.floor(ctx.sampleRate * 0.08);
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.3));
  }
  noiseBuffer = buffer;
  return buffer;
}

const PENTATONIC_CHORDS = [
  [261.63, 329.63, 392.0, 523.25], // Cmaj
  [220.0, 261.63, 329.63, 440.0], // Am
  [174.61, 220.0, 261.63, 349.23], // Fmaj
  [196.0, 246.94, 293.66, 392.0], // Gmaj
];

export function useBackgroundMusic() {
  const isMuted = useGameStore((s) => s.isMuted);

  useEffect(() => {
    if (isMuted) {
      updateEngineSound(false, 0);
      return;
    }

    const ctx = getAudioContext();
    if (!ctx) return;

    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.0001, ctx.currentTime);
    masterGain.gain.exponentialRampToValueAtTime(0.06, ctx.currentTime + 1.2);
    masterGain.connect(ctx.destination);

    let chordIndex = 0;

    const playChord = () => {
      if (useGameStore.getState().isMuted) return;
      const now = ctx.currentTime;
      const chord = PENTATONIC_CHORDS[chordIndex % PENTATONIC_CHORDS.length];
      chordIndex += 1;

      chord.forEach((freq) => {
        const osc = ctx.createOscillator();
        const noteGain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now);

        noteGain.gain.setValueAtTime(0.0001, now);
        noteGain.gain.exponentialRampToValueAtTime(0.18 / chord.length, now + 0.8);
        noteGain.gain.exponentialRampToValueAtTime(0.0001, now + 3.8);

        osc.connect(noteGain);
        noteGain.connect(masterGain);

        osc.start(now);
        osc.stop(now + 3.9);
      });
    };

    playChord();
    const interval = window.setInterval(playChord, 3800);

    return () => {
      window.clearInterval(interval);
      try {
        masterGain.gain.setValueAtTime(0.0001, ctx.currentTime);
        masterGain.disconnect();
      } catch {
        // Ignore already disconnected node
      }
    };
  }, [isMuted]);
}

export function playFootstep(isSprinting: boolean) {
  if (useGameStore.getState().isMuted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const src = ctx.createBufferSource();
  src.buffer = getNoiseBuffer(ctx);

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(isSprinting ? 480 : 340, now);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(isSprinting ? 0.14 : 0.09, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);

  src.start(now);
}

export function updateEngineSound(active: boolean, speedRatio: number) {
  const muted = useGameStore.getState().isMuted;
  if (!active || muted) {
    if (engineGain && sharedAudioCtx) {
      engineGain.gain.setTargetAtTime(0.0001, sharedAudioCtx.currentTime, 0.08);
    }
    return;
  }

  const ctx = getAudioContext();
  if (!ctx) return;

  if (!engineOsc || !engineGain || !engineFilter) {
    engineOsc = ctx.createOscillator();
    engineFilter = ctx.createBiquadFilter();
    engineGain = ctx.createGain();

    engineOsc.type = 'sawtooth';
    engineOsc.frequency.setValueAtTime(55, ctx.currentTime);

    engineFilter.type = 'lowpass';
    engineFilter.frequency.setValueAtTime(220, ctx.currentTime);

    engineGain.gain.setValueAtTime(0.0001, ctx.currentTime);

    engineOsc.connect(engineFilter);
    engineFilter.connect(engineGain);
    engineGain.connect(ctx.destination);
    engineOsc.start();
  }

  const clamped = Math.min(1, Math.max(0, speedRatio));
  const now = ctx.currentTime;
  engineOsc.frequency.setTargetAtTime(55 + clamped * 100, now, 0.06);
  engineFilter.frequency.setTargetAtTime(200 + clamped * 380, now, 0.06);
  engineGain.gain.setTargetAtTime(0.035 + clamped * 0.045, now, 0.08);
}
