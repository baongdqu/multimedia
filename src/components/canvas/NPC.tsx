import { useRef, useState } from 'react';
import { Html } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { NPCData, UIT_NPCS, UIT_QUESTS, UIT_QUIZZES } from '../../data/uitData';
import { useGameStore } from '../../store/useGameStore';
import { getGroundHeight } from '../../utils/campusTerrain';
import { playUISound } from '../../hooks/useAudioManager';

const NPC_INTERACT_RADIUS = 5.5;
const NPC_LABEL_RADIUS = 45;

interface NpcRuntimeState {
  x: number;
  z: number;
  targetX: number;
  targetZ: number;
  rotY: number;
  mode: 'idle' | 'walking' | 'waving';
  timer: number;
  walkPhase: number;
}

function openNpcDialogue(npc: NPCData) {
  const store = useGameStore.getState();
  const activeQuest = UIT_QUESTS[store.currentQuestIndex] ?? null;
  const greeting =
    npc.randomGreetings[Math.floor(Math.random() * npc.randomGreetings.length)] ??
    npc.dialogues[0];
  const quiz = UIT_QUIZZES[Math.floor(Math.random() * UIT_QUIZZES.length)];

  // Play interaction sound
  playUISound(`npc-${npc.id}`, '/audio/ui/notification.mp3').catch(() => {});

  if (activeQuest && activeQuest.targetNpcId === npc.id) {
    store.completeQuest(activeQuest.id, activeQuest.rewardDrl);
    store.openDialogue({
      type: 'npc',
      title: npc.name,
      subtitle: npc.role,
      lines: [activeQuest.completionText, greeting, ...npc.dialogues],
      questReward: activeQuest.rewardDrl,
      quiz,
    });
    return;
  }

  store.openDialogue({
    type: 'npc',
    title: npc.name,
    subtitle: npc.role,
    lines: [greeting, ...npc.dialogues],
    quiz,
  });
}

function pickRandomTarget(npc: NPCData): { x: number; z: number } {
  const angle = Math.random() * Math.PI * 2;
  const radius = (0.35 + Math.random() * 0.65) * npc.patrolRadius;
  return {
    x: npc.position[0] + Math.cos(angle) * radius,
    z: npc.position[2] + Math.sin(angle) * radius,
  };
}

export function NPC() {
  const npcRefs = useRef<(THREE.Group | null)[]>([]);
  const leftArmRefs = useRef<(THREE.Mesh | null)[]>([]);
  const rightArmRefs = useRef<(THREE.Mesh | null)[]>([]);
  const leftLegRefs = useRef<(THREE.Mesh | null)[]>([]);
  const rightLegRefs = useRef<(THREE.Mesh | null)[]>([]);

  const statesRef = useRef<NpcRuntimeState[]>(
    UIT_NPCS.map((npc, idx) => ({
      x: npc.position[0],
      z: npc.position[2],
      targetX: npc.position[0],
      targetZ: npc.position[2],
      rotY: idx * 0.9,
      mode: idx % 2 === 0 ? 'idle' : 'walking',
      timer: 1.5 + (idx % 3) * 1.2,
      walkPhase: idx * 1.1,
    }))
  );

  const checkTimerRef = useRef(0);
  const visibleKeyRef = useRef('');
  const [visibleIds, setVisibleIds] = useState<string[]>(['npc-gate', 'npc-plaza']);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const clampedDelta = Math.min(delta, 0.1);
    const playerPos = useGameStore.getState().playerPosition;

    UIT_NPCS.forEach((npc, idx) => {
      const group = npcRefs.current[idx];
      const st = statesRef.current[idx];
      if (!group || !st) return;

      const dxPlayer = playerPos.x - st.x;
      const dzPlayer = playerPos.z - st.z;
      const distSqPlayer = dxPlayer * dxPlayer + dzPlayer * dzPlayer;

      // Pause patrol and turn toward player when player is nearby
      if (distSqPlayer < 49) {
        const targetAngle = Math.atan2(dxPlayer, dzPlayer);
        let diff = targetAngle - st.rotY;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        st.rotY += diff * Math.min(1, 8 * clampedDelta);

        group.position.set(st.x, getGroundHeight(st.x, st.z), st.z);
        group.rotation.y = st.rotY;

        // Friendly wave when greeting nearby player
        const waveAngle = -2.2 + Math.sin(t * 6 + idx) * 0.35;
        if (rightArmRefs.current[idx]) rightArmRefs.current[idx]!.rotation.x = waveAngle;
        if (leftArmRefs.current[idx]) leftArmRefs.current[idx]!.rotation.x *= 0.85;
        if (leftLegRefs.current[idx]) leftLegRefs.current[idx]!.rotation.x *= 0.85;
        if (rightLegRefs.current[idx]) rightLegRefs.current[idx]!.rotation.x *= 0.85;
        return;
      }

      // Autonomous patrol state machine
      st.timer -= clampedDelta;
      if (st.timer <= 0) {
        if (st.mode === 'walking') {
          st.mode = Math.random() < 0.35 ? 'waving' : 'idle';
          st.timer = 2.0 + Math.random() * 2.8;
        } else {
          const next = pickRandomTarget(npc);
          st.targetX = next.x;
          st.targetZ = next.z;
          st.mode = 'walking';
          st.timer = 3.5 + Math.random() * 3.5;
        }
      }

      if (st.mode === 'walking') {
        const dx = st.targetX - st.x;
        const dz = st.targetZ - st.z;
        const dist = Math.hypot(dx, dz);

        if (dist < 0.25) {
          st.mode = 'idle';
          st.timer = 2.0 + Math.random() * 2.5;
        } else {
          const step = Math.min(dist, npc.walkSpeed * clampedDelta);
          st.x += (dx / dist) * step;
          st.z += (dz / dist) * step;

          const targetAngle = Math.atan2(dx, dz);
          let diff = targetAngle - st.rotY;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          st.rotY += diff * Math.min(1, 7 * clampedDelta);

          st.walkPhase += clampedDelta * 7.5;
          const swing = Math.sin(st.walkPhase) * 0.55;
          if (leftArmRefs.current[idx]) leftArmRefs.current[idx]!.rotation.x = swing;
          if (rightArmRefs.current[idx]) rightArmRefs.current[idx]!.rotation.x = -swing;
          if (leftLegRefs.current[idx]) leftLegRefs.current[idx]!.rotation.x = -swing;
          if (rightLegRefs.current[idx]) rightLegRefs.current[idx]!.rotation.x = swing;
        }
      } else if (st.mode === 'waving') {
        const wave = -2.1 + Math.sin(t * 5.5 + idx) * 0.3;
        if (rightArmRefs.current[idx]) rightArmRefs.current[idx]!.rotation.x = wave;
        if (leftArmRefs.current[idx]) leftArmRefs.current[idx]!.rotation.x *= 0.85;
        if (leftLegRefs.current[idx]) leftLegRefs.current[idx]!.rotation.x *= 0.85;
        if (rightLegRefs.current[idx]) rightLegRefs.current[idx]!.rotation.x *= 0.85;
      } else {
        const settle = Math.min(1, 8 * clampedDelta);
        if (leftArmRefs.current[idx]) leftArmRefs.current[idx]!.rotation.x *= 1 - settle;
        if (rightArmRefs.current[idx]) rightArmRefs.current[idx]!.rotation.x *= 1 - settle;
        if (leftLegRefs.current[idx]) leftLegRefs.current[idx]!.rotation.x *= 1 - settle;
        if (rightLegRefs.current[idx]) rightLegRefs.current[idx]!.rotation.x *= 1 - settle;
      }

      group.position.set(st.x, getGroundHeight(st.x, st.z), st.z);
      group.rotation.y = st.rotY;
    });

    // Throttle proximity & label visibility check to 10Hz
    checkTimerRef.current += clampedDelta;
    if (checkTimerRef.current < 0.1) return;
    checkTimerRef.current = 0;

    let closestNpc: NPCData | null = null;
    let closestDist = NPC_INTERACT_RADIUS;
    const nextVisible: string[] = [];

    UIT_NPCS.forEach((npc, idx) => {
      const st = statesRef.current[idx];
      const dx = playerPos.x - st.x;
      const dz = playerPos.z - st.z;
      const dist = Math.hypot(dx, dz);
      if (dist <= NPC_LABEL_RADIUS) {
        nextVisible.push(npc.id);
      }
      if (dist < closestDist) {
        closestDist = dist;
        closestNpc = npc;
      }
    });

    const nextKey = nextVisible.join(',');
    if (nextKey !== visibleKeyRef.current) {
      visibleKeyRef.current = nextKey;
      setVisibleIds(nextVisible);
    }

    const store = useGameStore.getState();
    const current = store.nearbyPrompt;

    if (closestNpc) {
      const npc: NPCData = closestNpc;
      const promptId = `npc-${npc.id}`;
      const hotspotIsCloser =
        current &&
        current.id.startsWith('hotspot-') &&
        typeof current.distance === 'number' &&
        current.distance < closestDist;

      if (!hotspotIsCloser && current?.id !== promptId) {
        store.setNearbyPrompt({
          id: promptId,
          label: `Trò chuyện với ${npc.name}`,
          distance: closestDist,
          action: () => openNpcDialogue(npc),
        });
      }
    } else if (current?.id.startsWith('npc-')) {
      store.setNearbyPrompt(null);
    }
  });

  return (
    <group name="campus-npcs">
      {UIT_NPCS.map((npc, idx) => (
        <group
          key={npc.id}
          ref={(el) => {
            npcRefs.current[idx] = el;
          }}
          position={npc.position}
          onClick={(e) => {
            e.stopPropagation();
            openNpcDialogue(npc);
          }}
          onPointerOver={() => {
            document.body.style.cursor = 'pointer';
          }}
          onPointerOut={() => {
            document.body.style.cursor = 'auto';
          }}
        >
          <group scale={0.45}>
            {/* Head */}
            <mesh position={[0, 1.29, 0]} castShadow>
              <boxGeometry args={[0.36, 0.36, 0.36]} />
              <meshStandardMaterial color="#f5cba7" roughness={0.7} />
            </mesh>
            {/* Hair */}
            <mesh position={[0, 1.45, -0.02]} castShadow>
              <boxGeometry args={[0.39, 0.14, 0.39]} />
              <meshStandardMaterial color="#27272a" roughness={0.8} />
            </mesh>
            {/* Shirt */}
            <mesh position={[0, 0.84, 0]} castShadow>
              <boxGeometry args={[0.46, 0.56, 0.26]} />
              <meshStandardMaterial color={npc.shirtColor} roughness={0.6} />
            </mesh>
            {/* Left Arm */}
            <mesh
              ref={(el) => {
                leftArmRefs.current[idx] = el;
              }}
              position={[-0.31, 0.84, 0]}
              castShadow
            >
              <boxGeometry args={[0.14, 0.48, 0.14]} />
              <meshStandardMaterial color={npc.shirtColor} roughness={0.6} />
            </mesh>
            {/* Right Arm */}
            <mesh
              ref={(el) => {
                rightArmRefs.current[idx] = el;
              }}
              position={[0.31, 0.84, 0]}
              castShadow
            >
              <boxGeometry args={[0.14, 0.48, 0.14]} />
              <meshStandardMaterial color={npc.shirtColor} roughness={0.6} />
            </mesh>
            {/* Left Leg (sole at y = 0) */}
            <mesh
              ref={(el) => {
                leftLegRefs.current[idx] = el;
              }}
              position={[-0.12, 0.27, 0]}
              castShadow
            >
              <boxGeometry args={[0.18, 0.54, 0.18]} />
              <meshStandardMaterial color="#1e293b" roughness={0.8} />
            </mesh>
            {/* Right Leg (sole at y = 0) */}
            <mesh
              ref={(el) => {
                rightLegRefs.current[idx] = el;
              }}
              position={[0.12, 0.27, 0]}
              castShadow
            >
              <boxGeometry args={[0.18, 0.54, 0.18]} />
              <meshStandardMaterial color="#1e293b" roughness={0.8} />
            </mesh>
          </group>

          {/* Name Tag (distance-culled) */}
          {visibleIds.includes(npc.id) && (
            <Html position={[0, 1.15, 0]} center occlude={false} zIndexRange={[10, 0]}>
              <button
                type="button"
                onClick={() => openNpcDialogue(npc)}
                className="whitespace-nowrap rounded-lg border border-amber-400/50 bg-slate-900/85 px-2.5 py-0.5 text-[11px] font-semibold text-amber-200 shadow-lg backdrop-blur-sm transition hover:bg-amber-500 hover:text-slate-950"
              >
                {npc.name}
              </button>
            </Html>
          )}
        </group>
      ))}
    </group>
  );
}
