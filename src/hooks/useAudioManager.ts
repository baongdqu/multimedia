import { useEffect, useRef } from 'react';
import { useGameStore } from '../store/useGameStore';

/**
 * Audio Manager - Hỗ trợ cả file audio (MP3/OGG) và procedural synthesis
 * Cung cấp: Ambient sounds, SFX, Music, UI sounds
 */

// ===== Types =====
type AudioCategory = 'master' | 'music' | 'ambient' | 'sfx' | 'ui';

interface AudioConfig {
  volume: number;
  loop: boolean;
  spatial: boolean; // 3D positional audio
  position?: [number, number, number]; // for spatial audio
  fadeIn?: number;
  fadeOut?: number;
}

interface LoadedAudio {
  buffer: AudioBuffer;
  source?: AudioBufferSourceNode;
  gainNode: GainNode;
  pannerNode?: PannerNode;
  config: AudioConfig;
  isPlaying: boolean;
}

// ===== Audio Context Singleton =====
let audioCtx: AudioContext | null = null;
let masterGain: GainNode | null = null;
let categoryGains: Record<AudioCategory, GainNode> = {} as Record<AudioCategory, GainNode>;
const audioCache = new Map<string, AudioBuffer>();

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
  if (!AudioCtx) return null;
  
  if (!audioCtx) {
    audioCtx = new AudioCtx();
    masterGain = audioCtx.createGain();
    masterGain.connect(audioCtx.destination);
    masterGain.gain.value = 1.0;
    
    // Create category gains
    const categories: AudioCategory[] = ['master', 'music', 'ambient', 'sfx', 'ui'];
    categories.forEach(cat => {
      const gain = audioCtx!.createGain();
      gain.connect(masterGain!);
      gain.gain.value = 1.0;
      categoryGains[cat] = gain;
    });
  }
  
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  return audioCtx;
}

// ===== Volume Control =====
export function setCategoryVolume(category: AudioCategory, volume: number) {
  const gain = categoryGains[category];
  if (gain) gain.gain.value = Math.max(0, Math.min(1, volume));
}

export function setMasterVolume(volume: number) {
  if (masterGain) masterGain.gain.value = Math.max(0, Math.min(1, volume));
}

export function getCategoryVolume(category: AudioCategory): number {
  return categoryGains[category]?.gain.value ?? 1;
}

// ===== Audio Loading =====
const failedAudioUrls = new Set<string>();

export async function loadAudio(url: string): Promise<AudioBuffer> {
  if (audioCache.has(url)) return audioCache.get(url)!;
  // Missing files are remembered so callers fall back to procedural sound without re-fetching every frame
  if (failedAudioUrls.has(url)) throw new Error(`Audio unavailable: ${url}`);
  
  const ctx = getAudioContext();
  if (!ctx) throw new Error('AudioContext not available');
  
  try {
    const response = await fetch(url);
    const contentType = response.headers.get('content-type') ?? '';
    if (!response.ok || contentType.includes('text/html')) {
      throw new Error(`HTTP ${response.status} (${contentType || 'unknown type'})`);
    }
    const arrayBuffer = await response.arrayBuffer();
    const buffer = await ctx.decodeAudioData(arrayBuffer);
    audioCache.set(url, buffer);
    return buffer;
  } catch (e) {
    failedAudioUrls.add(url);
    console.warn(`Failed to load audio (falling back to procedural): ${url}`);
    throw e;
  }
}

// Preload multiple audio files
export async function preloadAudio(urls: string[]): Promise<void> {
  await Promise.all(urls.map(url => loadAudio(url).catch(() => {})));
}

// ===== Audio Player Class =====
class AudioPlayer {
  private players = new Map<string, LoadedAudio>();
  private ctx: AudioContext | null = null;
  
  constructor() {
    this.ctx = getAudioContext();
  }
  
  private createGainNode(category: AudioCategory): GainNode {
    const gain = this.ctx!.createGain();
    gain.connect(categoryGains[category]);
    return gain;
  }
  
  private createPannerNode(position: [number, number, number]): PannerNode {
    const panner = this.ctx!.createPanner();
    panner.panningModel = 'HRTF';
    panner.distanceModel = 'inverse';
    panner.refDistance = 1;
    panner.maxDistance = 50;
    panner.rolloffFactor = 1;
    panner.positionX.value = position[0];
    panner.positionY.value = position[1];
    panner.positionZ.value = position[2];
    panner.connect(categoryGains.sfx); // spatial sounds go through sfx category
    return panner;
  }
  
  async play(
    id: string, 
    urlOrBuffer: string | AudioBuffer, 
    config: Partial<AudioConfig> = {}
  ): Promise<void> {
    if (!this.ctx) return;
    
    const defaultConfig: AudioConfig = {
      volume: 1,
      loop: false,
      spatial: false,
      fadeIn: 0.1,
      fadeOut: 0.1,
    };
    const finalConfig = { ...defaultConfig, ...config };
    
    // Stop existing if same id
    this.stop(id);
    
    let buffer: AudioBuffer;
    if (typeof urlOrBuffer === 'string') {
      buffer = await loadAudio(urlOrBuffer);
    } else {
      buffer = urlOrBuffer;
    }
    
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = finalConfig.loop;
    
    const gainNode = this.createGainNode(finalConfig.spatial ? 'sfx' : 'ambient');
    gainNode.gain.value = 0;
    
    let pannerNode: PannerNode | undefined;
    if (finalConfig.spatial && finalConfig.position) {
      pannerNode = this.createPannerNode(finalConfig.position);
      source.connect(pannerNode);
      pannerNode.connect(gainNode);
    } else {
      source.connect(gainNode);
    }
    
    // Fade in
    const now = this.ctx.currentTime;
    if (finalConfig.fadeIn && finalConfig.fadeIn > 0) {
      gainNode.gain.setValueAtTime(0, now);
      gainNode.gain.linearRampToValueAtTime(finalConfig.volume, now + finalConfig.fadeIn);
    } else {
      gainNode.gain.value = finalConfig.volume;
    }
    
    source.start(0);
    
    const player: LoadedAudio = {
      buffer,
      source,
      gainNode,
      pannerNode,
      config: finalConfig,
      isPlaying: true,
    };
    this.players.set(id, player);
    
    // Auto-cleanup when ended (non-looping)
    if (!finalConfig.loop) {
      source.onended = () => {
        this.players.delete(id);
      };
    }
  }
  
  stop(id: string, fadeOut = true): void {
    const player = this.players.get(id);
    if (!player || !this.ctx) return;
    
    const now = this.ctx.currentTime;
    
    if (fadeOut && player.config.fadeOut && player.config.fadeOut > 0) {
      player.gainNode.gain.cancelScheduledValues(now);
      player.gainNode.gain.setValueAtTime(player.gainNode.gain.value, now);
      player.gainNode.gain.linearRampToValueAtTime(0, now + player.config.fadeOut);
      
      setTimeout(() => {
        try { player.source?.stop(); } catch {}
        try { player.gainNode.disconnect(); } catch {}
        if (player.pannerNode) { try { player.pannerNode.disconnect(); } catch {} }
        this.players.delete(id);
      }, player.config.fadeOut * 1000 + 50);
    } else {
      try { player.source?.stop(); } catch {}
      try { player.gainNode.disconnect(); } catch {}
      if (player.pannerNode) { try { player.pannerNode.disconnect(); } catch {} }
      this.players.delete(id);
    }
  }
  
  stopAll(category?: AudioCategory): void {
    this.players.forEach((player, id) => {
      if (!category || player.config.spatial === (category === 'sfx')) {
        this.stop(id, false);
      }
    });
  }
  
  setVolume(id: string, volume: number): void {
    const player = this.players.get(id);
    if (player && this.ctx) {
      player.gainNode.gain.value = Math.max(0, Math.min(1, volume));
    }
  }
  
  updatePosition(id: string, position: [number, number, number]): void {
    const player = this.players.get(id);
    if (player && player.pannerNode) {
      player.pannerNode.positionX.value = position[0];
      player.pannerNode.positionY.value = position[1];
      player.pannerNode.positionZ.value = position[2];
    }
  }
  
  isPlaying(id: string): boolean {
    return this.players.get(id)?.isPlaying ?? false;
  }
}

// Singleton instance
const audioPlayer = new AudioPlayer();

// ===== Convenience Functions =====

// Music
export const playMusic = (url: string, volume = 0.5) => 
  audioPlayer.play(`music-${url}`, url, { loop: true, volume, fadeIn: 2, fadeOut: 2, spatial: false });

export const stopMusic = (url: string) => 
  audioPlayer.stop(`music-${url}`);

export const fadeMusic = (url: string, volume: number, duration = 1) => {
  const player = audioPlayer['players'].get(`music-${url}`);
  if (player) {
    const ctx = getAudioContext();
    if (ctx) {
      player.gainNode.gain.cancelScheduledValues(ctx.currentTime);
      player.gainNode.gain.linearRampToValueAtTime(volume, ctx.currentTime + duration);
    }
  }
};

// Ambient (environmental loops)
export const playAmbient = (id: string, url: string, volume = 0.4, position?: [number, number, number]) =>
  audioPlayer.play(`ambient-${id}`, url, { 
    loop: true, 
    volume, 
    fadeIn: 3, 
    fadeOut: 3, 
    spatial: !!position,
    position 
  });

export const stopAmbient = (id: string) => audioPlayer.stop(`ambient-${id}`);

export const updateAmbientPosition = (id: string, position: [number, number, number]) =>
  audioPlayer.updatePosition(`ambient-${id}`, position);

// SFX (one-shot sound effects)
export const playSFX = (id: string, url: string, volume = 1, position?: [number, number, number]) =>
  audioPlayer.play(`sfx-${id}`, url, { 
    volume, 
    spatial: !!position,
    position,
    fadeIn: 0.05,
  });

export const stopSFX = (id: string) => audioPlayer.stop(`sfx-${id}`);

// UI Sounds
export const playUISound = (id: string, url: string, volume = 0.7) =>
  audioPlayer.play(`ui-${id}`, url, { volume, fadeIn: 0.02 });

// ===== Procedural Audio (Original Synthesis) =====

// Noise buffer for footsteps
let noiseBuffer: AudioBuffer | null = null;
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

// Pentatonic chords for background music
const PENTATONIC_CHORDS = [
  [261.63, 329.63, 392.0, 523.25], // Cmaj
  [220.0, 261.63, 329.63, 440.0],  // Am
  [174.61, 220.0, 261.63, 349.23], // Fmaj
  [196.0, 246.94, 293.66, 392.0],  // Gmaj
];

let chordInterval: number | null = null;
let engineOsc: OscillatorNode | null = null;
let engineGain: GainNode | null = null;
let engineFilter: BiquadFilterNode | null = null;

// Background procedural music
export function startProceduralMusic() {
  const ctx = getAudioContext();
  if (!ctx) return;
  
  if (chordInterval) return; // Already playing
  
  const masterGain = ctx.createGain();
  masterGain.gain.setValueAtTime(0.0001, ctx.currentTime);
  masterGain.gain.exponentialRampToValueAtTime(1.0, ctx.currentTime + 1.2);
  masterGain.connect(categoryGains.music);
  
  let chordIndex = 0;
  
  const playChord = () => {
    if (useGameStore.getState().isMuted) return;
    const now = ctx.currentTime;
    const chord = PENTATONIC_CHORDS[chordIndex % PENTATONIC_CHORDS.length];
    chordIndex++;
    
    chord.forEach((freq) => {
      const osc = ctx.createOscillator();
      const noteGain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      
      noteGain.gain.setValueAtTime(0.0001, now);
      noteGain.gain.exponentialRampToValueAtTime(0.5 / chord.length, now + 0.8);
      noteGain.gain.exponentialRampToValueAtTime(0.0001, now + 3.8);
      
      osc.connect(noteGain);
      noteGain.connect(masterGain);
      osc.start(now);
      osc.stop(now + 3.9);
    });
  };
  
  playChord();
  chordInterval = window.setInterval(playChord, 3800);
  
  // Store for cleanup
  (window as any).__proceduralMusic = { masterGain, chordInterval };
}

export function stopProceduralMusic() {
  if (chordInterval) {
    window.clearInterval(chordInterval);
    chordInterval = null;
  }
  const stored = (window as any).__proceduralMusic;
  if (stored?.masterGain) {
    try {
      stored.masterGain.gain.setValueAtTime(0.0001, getAudioContext()?.currentTime ?? 0);
      stored.masterGain.disconnect();
    } catch {}
  }
}

// Procedural footstep
export function playProceduralFootstep(isSprinting: boolean) {
  if (useGameStore.getState().isMuted) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  
  const now = ctx.currentTime;
  const src = ctx.createBufferSource();
  src.buffer = getNoiseBuffer(ctx);
  
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(isSprinting ? 900 : 650, now);
  
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(isSprinting ? 0.55 : 0.4, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
  
  src.connect(filter);
  filter.connect(gain);
  gain.connect(categoryGains.sfx);
  
  src.start(now);
}

// Procedural engine sound
export function updateProceduralEngine(active: boolean, speedRatio: number) {
  const muted = useGameStore.getState().isMuted;
  if (!active || muted) {
    if (engineGain && audioCtx) {
      engineGain.gain.setTargetAtTime(0.0001, audioCtx.currentTime, 0.08);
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
    engineGain.connect(categoryGains.sfx);
    engineOsc.start();
  }
  
  const clamped = Math.min(1, Math.max(0, speedRatio));
  const now = ctx.currentTime;
  engineOsc.frequency.setTargetAtTime(55 + clamped * 100, now, 0.06);
  engineFilter.frequency.setTargetAtTime(200 + clamped * 380, now, 0.06);
  engineGain.gain.setTargetAtTime(0.09 + clamped * 0.12, now, 0.08);
}

// Short confirmation chime so the player immediately hears that audio is working
function playStartupChime(ctx: AudioContext) {
  const now = ctx.currentTime;
  [659.25, 880].forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now + i * 0.14);
    gain.gain.setValueAtTime(0.0001, now + i * 0.14);
    gain.gain.exponentialRampToValueAtTime(0.35, now + i * 0.14 + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.14 + 0.5);
    osc.connect(gain);
    gain.connect(categoryGains.ui);
    osc.start(now + i * 0.14);
    osc.stop(now + i * 0.14 + 0.55);
  });
}

// ===== React Hook =====
export function useAudioManager() {
  const isMuted = useGameStore((s) => s.isMuted);
  const timeOfDay = useGameStore((s) => s.timeOfDay);
  const isRaining = useGameStore((s) => s.isRaining);
  
  // Initialize audio context on first user interaction
  const unlocked = useRef(false);
  
  useEffect(() => {
    const unlockAudio = () => {
      const ctx = getAudioContext(); // resumes the context inside a user gesture
      const firstUnlock = !unlocked.current;
      unlocked.current = true;
      if (!useGameStore.getState().isMuted) {
        setMasterVolume(1);
        startProceduralMusic();
        if (firstUnlock && ctx) playStartupChime(ctx);
      }
    };
    
    const events = ['pointerdown', 'click', 'keydown'] as const;
    events.forEach((evt) => window.addEventListener(evt, unlockAudio));
    return () => {
      events.forEach((evt) => window.removeEventListener(evt, unlockAudio));
    };
  }, []);
  
  // Mute handling (also restarts music when the user un-mutes)
  useEffect(() => {
    if (isMuted) {
      setMasterVolume(0);
      stopProceduralMusic();
      audioPlayer.stopAll();
    } else {
      setMasterVolume(1);
      if (unlocked.current) startProceduralMusic();
    }
  }, [isMuted]);
  
  // Time of day ambient sounds
  useEffect(() => {
    if (isMuted) return;
    
    const ctx = getAudioContext();
    if (!ctx) return;
    
    // Stop all ambient
    ['day', 'sunset', 'night', 'rain'].forEach(id => stopAmbient(id));
    
    // Play time-of-day ambient
    const ambientMap: Record<string, string> = {
      day: '/audio/ambient/day_ambience.mp3',
      sunset: '/audio/ambient/sunset_ambience.mp3',
      night: '/audio/ambient/night_ambience.mp3',
    };
    
    if (ambientMap[timeOfDay]) {
      playAmbient(timeOfDay, ambientMap[timeOfDay], 0.3).catch(() => {});
    }
    
    // Rain
    if (isRaining) {
      playAmbient('rain', '/audio/ambient/rain.mp3', 0.5).catch(() => {});
    } else {
      stopAmbient('rain');
    }
    
    return () => {
      ['day', 'sunset', 'night', 'rain'].forEach(id => stopAmbient(id));
    };
  }, [timeOfDay, isRaining, isMuted]);
  
  return {
    // File-based
    playMusic,
    stopMusic,
    fadeMusic,
    playAmbient,
    stopAmbient,
    updateAmbientPosition,
    playSFX,
    stopSFX,
    playUISound,
    // Procedural
    startProceduralMusic,
    stopProceduralMusic,
    playProceduralFootstep,
    updateProceduralEngine,
    // Volume
    setCategoryVolume,
    setMasterVolume,
    getCategoryVolume,
  };
}

// ===== Preload Helper =====
export const AUDIO_ASSETS = {
  music: [
    '/audio/music/background_day.mp3',
    '/audio/music/background_night.mp3',
  ],
  ambient: [
    '/audio/ambient/day_ambience.mp3',
    '/audio/ambient/sunset_ambience.mp3',
    '/audio/ambient/night_ambience.mp3',
    '/audio/ambient/rain.mp3',
    '/audio/ambient/wind.mp3',
    '/audio/ambient/birds.mp3',
    '/audio/ambient/city_distant.mp3',
  ],
  sfx: [
    '/audio/sfx/footstep_grass.mp3',
    '/audio/sfx/footstep_concrete.mp3',
    '/audio/sfx/footstep_gravel.mp3',
    '/audio/sfx/engine_idle.mp3',
    '/audio/sfx/engine_rev.mp3',
    '/audio/sfx/door_open.mp3',
    '/audio/sfx/door_close.mp3',
  ],
  ui: [
    '/audio/ui/click.mp3',
    '/audio/ui/hover.mp3',
    '/audio/ui/notification.mp3',
    '/audio/ui/quest_complete.mp3',
    '/audio/ui/menu_open.mp3',
    '/audio/ui/menu_close.mp3',
  ],
};

export async function preloadAllAudio() {
  const allUrls = [
    ...AUDIO_ASSETS.music,
    ...AUDIO_ASSETS.ambient,
    ...AUDIO_ASSETS.sfx,
    ...AUDIO_ASSETS.ui,
  ];
  await preloadAudio(allUrls);
}