import * as THREE from 'three';
import { create } from 'zustand';
import { QuizQuestion, UIT_QUESTS } from '../data/uitData';

export type CameraMode = 'third-person' | 'first-person' | 'flycam';
export type TimeOfDay = 'day' | 'sunset' | 'night';

export interface CampusBounds {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface DialoguePayload {
  type: 'npc' | 'hotspot';
  title: string;
  subtitle?: string;
  lines: string[];
  details?: string[];
  questReward?: number;
  quiz?: QuizQuestion;
}

export interface NearbyPrompt {
  id: string;
  label: string;
  distance?: number;
  action: () => void;
}

const STORAGE_KEY = 'uit_3d_gta_progress_v1';

interface SavedProgress {
  drlPoints: number;
  currentQuestIndex: number;
  completedQuestIds: string[];
}

function loadProgress(): SavedProgress {
  if (typeof window === 'undefined') {
    return { drlPoints: 0, currentQuestIndex: 0, completedQuestIds: [] };
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { drlPoints: 0, currentQuestIndex: 0, completedQuestIds: [] };
    const parsed = JSON.parse(raw) as Partial<SavedProgress>;
    return {
      drlPoints: typeof parsed.drlPoints === 'number' ? parsed.drlPoints : 0,
      currentQuestIndex: typeof parsed.currentQuestIndex === 'number' ? parsed.currentQuestIndex : 0,
      completedQuestIds: Array.isArray(parsed.completedQuestIds) ? parsed.completedQuestIds : [],
    };
  } catch {
    return { drlPoints: 0, currentQuestIndex: 0, completedQuestIds: [] };
  }
}

function saveProgress(progress: SavedProgress) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

const initialProgress = loadProgress();

interface GameState {
  cameraMode: CameraMode;
  setCameraMode: (mode: CameraMode) => void;
  toggleCameraMode: () => void;

  cameraLockHeading: boolean;
  toggleCameraLockHeading: () => void;

  timeOfDay: TimeOfDay;
  setTimeOfDay: (time: TimeOfDay) => void;

  gameMinutes: number;
  autoTime: boolean;
  toggleAutoTime: () => void;
  advanceGameTime: (deltaMinutes: number) => void;

  isRaining: boolean;
  toggleRain: () => void;

  campusBounds: CampusBounds;
  setCampusBounds: (bounds: CampusBounds) => void;

  terrainVersion: number;
  bumpTerrainVersion: () => void;

  teleportTarget: [number, number, number] | null;
  teleportTo: (target: [number, number, number]) => void;
  clearTeleportTarget: () => void;

  activeDialogue: DialoguePayload | null;
  openDialogue: (payload: DialoguePayload) => void;
  closeDialogue: () => void;

  nearbyPrompt: NearbyPrompt | null;
  setNearbyPrompt: (prompt: NearbyPrompt | null) => void;

  isMuted: boolean;
  toggleMute: () => void;

  isDriving: boolean;
  setIsDriving: (driving: boolean) => void;

  drlPoints: number;
  currentQuestIndex: number;
  completedQuestIds: string[];
  completeQuest: (questId: string, rewardDrl: number) => void;
  addDrlPoints: (pts: number) => void;
  resetProgress: () => void;

  /** Mutable refs updated in useFrame to avoid 60fps React re-renders */
  mobileInput: {
    forward: number;
    right: number;
    jump: boolean;
    sprint: boolean;
  };
  playerPosition: THREE.Vector3;
  playerRotationY: number;
  setPlayerRotationY: (y: number) => void;
  cameraYaw: number;
  setCameraYaw: (yaw: number) => void;
  entityHeading: { value: number };
  vehiclePosition: THREE.Vector3;
  vehicleSpeed: { value: number };
  stamina: { value: number };
  activeCrowdCount: { value: number };
}

export const useGameStore = create<GameState>((set) => ({
  cameraMode: 'third-person',
  setCameraMode: (mode) => set({ cameraMode: mode }),
  toggleCameraMode: () =>
    set((state) => ({
      cameraMode:
        state.cameraMode === 'third-person'
          ? 'first-person'
          : state.cameraMode === 'first-person'
            ? 'flycam'
            : 'third-person',
    })),

  cameraLockHeading: false,
  toggleCameraLockHeading: () =>
    set((state) => ({ cameraLockHeading: !state.cameraLockHeading })),

  timeOfDay: 'day',
  setTimeOfDay: (time) =>
    set({
      timeOfDay: time,
      autoTime: false,
      gameMinutes: time === 'day' ? 540 : time === 'sunset' ? 1050 : 1260,
    }),

  gameMinutes: 540, // 09:00 AM
  autoTime: true,
  toggleAutoTime: () => set((state) => ({ autoTime: !state.autoTime })),
  advanceGameTime: (deltaMinutes) =>
    set((state) => {
      if (!state.autoTime) return state;
      const nextMinutes = (state.gameMinutes + deltaMinutes) % 1440;
      let nextTime: TimeOfDay = 'day';
      if (nextMinutes >= 1020 && nextMinutes < 1140) {
        nextTime = 'sunset';
      } else if (nextMinutes >= 1140 || nextMinutes < 360) {
        nextTime = 'night';
      }
      if (nextTime === state.timeOfDay) {
        return { gameMinutes: nextMinutes };
      }
      return { gameMinutes: nextMinutes, timeOfDay: nextTime };
    }),

  isRaining: false,
  toggleRain: () => set((state) => ({ isRaining: !state.isRaining })),

  campusBounds: { minX: -90, maxX: 90, minZ: -80, maxZ: 80 },
  setCampusBounds: (bounds) => set({ campusBounds: bounds }),

  terrainVersion: 0,
  bumpTerrainVersion: () => set((state) => ({ terrainVersion: state.terrainVersion + 1 })),

  teleportTarget: null,
  teleportTo: (target) => set({ teleportTarget: target, isDriving: false }),
  clearTeleportTarget: () => set({ teleportTarget: null }),

  activeDialogue: null,
  openDialogue: (payload) => set({ activeDialogue: payload }),
  closeDialogue: () => set({ activeDialogue: null }),

  nearbyPrompt: null,
  setNearbyPrompt: (prompt) => set({ nearbyPrompt: prompt }),

  isMuted: false,
  toggleMute: () => set((state) => ({ isMuted: !state.isMuted })),

  isDriving: false,
  setIsDriving: (driving) => set({ isDriving: driving }),

  drlPoints: initialProgress.drlPoints,
  currentQuestIndex: initialProgress.currentQuestIndex,
  completedQuestIds: initialProgress.completedQuestIds,
  completeQuest: (questId, rewardDrl) =>
    set((state) => {
      if (state.completedQuestIds.includes(questId)) return state;
      const nextCompleted = [...state.completedQuestIds, questId];
      const nextDrl = state.drlPoints + rewardDrl;
      const nextIndex = Math.min(UIT_QUESTS.length, state.currentQuestIndex + 1);
      saveProgress({
        drlPoints: nextDrl,
        currentQuestIndex: nextIndex,
        completedQuestIds: nextCompleted,
      });
      return {
        drlPoints: nextDrl,
        currentQuestIndex: nextIndex,
        completedQuestIds: nextCompleted,
      };
    }),
  addDrlPoints: (pts) =>
    set((state) => {
      const nextDrl = state.drlPoints + pts;
      saveProgress({
        drlPoints: nextDrl,
        currentQuestIndex: state.currentQuestIndex,
        completedQuestIds: state.completedQuestIds,
      });
      return { drlPoints: nextDrl };
    }),
  resetProgress: () => {
    const empty = { drlPoints: 0, currentQuestIndex: 0, completedQuestIds: [] };
    saveProgress(empty);
    set(empty);
  },

  mobileInput: {
    forward: 0,
    right: 0,
    jump: false,
    sprint: false,
  },

  playerPosition: new THREE.Vector3(-66, 0, -2),
  playerRotationY: 0,
  setPlayerRotationY: (y) => set({ playerRotationY: y }),
  cameraYaw: 0,
  setCameraYaw: (yaw) => set({ cameraYaw: yaw }),
  entityHeading: { value: Math.PI },
  vehiclePosition: new THREE.Vector3(22, 0, 65),
  vehicleSpeed: { value: 0 },
  stamina: { value: 100 },
  activeCrowdCount: { value: 56 },
}));
