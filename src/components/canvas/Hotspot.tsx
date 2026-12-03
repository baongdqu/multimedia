import { useRef, useState } from 'react';
import { Html } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Landmark, UIT_LANDMARKS } from '../../data/uitData';
import { useGameStore } from '../../store/useGameStore';
import { playUISound } from '../../hooks/useAudioManager';

const INTERACT_RADIUS = 5.5;
const LABEL_VISIBLE_RADIUS = 45;

function openLandmarkDialogue(landmark: Landmark) {
  playUISound(`hotspot-${landmark.id}`, '/audio/ui/notification.mp3').catch(() => {});
  useGameStore.getState().openDialogue({
    type: 'hotspot',
    title: landmark.name,
    subtitle: 'Điểm thông tin khuôn viên UIT',
    lines: [landmark.description],
    details: landmark.details,
  });
}

export function Hotspot() {
  const markerRefs = useRef<(THREE.Mesh | null)[]>([]);
  const ringRefs = useRef<(THREE.Mesh | null)[]>([]);
  const checkTimerRef = useRef(0);
  const visibleKeyRef = useRef('');
  const [visibleIds, setVisibleIds] = useState<string[]>(['gate']);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    UIT_LANDMARKS.forEach((_, idx) => {
      const marker = markerRefs.current[idx];
      const ring = ringRefs.current[idx];
      if (marker) {
        marker.rotation.y = t * 1.4;
        marker.position.y = 1.85 + Math.sin(t * 2.5 + idx) * 0.2;
      }
      if (ring) {
        const pulse = 1 + Math.sin(t * 3 + idx) * 0.12;
        ring.scale.set(pulse, pulse, 1);
      }
    });

    // Throttle proximity check to 10Hz to minimize per-frame overhead
    checkTimerRef.current += delta;
    if (checkTimerRef.current < 0.1) return;
    checkTimerRef.current = 0;

    const playerPos = useGameStore.getState().playerPosition;
    let closestLandmark: Landmark | null = null;
    let closestDist = INTERACT_RADIUS;
    const nextVisible: string[] = [];

    UIT_LANDMARKS.forEach((landmark) => {
      const dx = playerPos.x - landmark.position[0];
      const dz = playerPos.z - landmark.position[2];
      const dist = Math.hypot(dx, dz);
      if (dist <= LABEL_VISIBLE_RADIUS) {
        nextVisible.push(landmark.id);
      }
      if (dist < closestDist) {
        closestDist = dist;
        closestLandmark = landmark;
      }
    });

    const nextKey = nextVisible.join(',');
    if (nextKey !== visibleKeyRef.current) {
      visibleKeyRef.current = nextKey;
      setVisibleIds(nextVisible);
    }

    const store = useGameStore.getState();
    const current = store.nearbyPrompt;

    if (closestLandmark) {
      const lm: Landmark = closestLandmark;
      const promptId = `hotspot-${lm.id}`;
      // Let closer NPC prompt win if an NPC is nearer than this hotspot
      const npcIsCloser =
        current &&
        current.id.startsWith('npc-') &&
        typeof current.distance === 'number' &&
        current.distance <= closestDist;

      if (!npcIsCloser && current?.id !== promptId) {
        store.setNearbyPrompt({
          id: promptId,
          label: `Xem thông tin: ${lm.shortName}`,
          distance: closestDist,
          action: () => openLandmarkDialogue(lm),
        });
      }
    } else if (current?.id.startsWith('hotspot-')) {
      store.setNearbyPrompt(null);
    }
  });

  return (
    <group name="campus-hotspots">
      {UIT_LANDMARKS.map((landmark, idx) => (
        <group key={landmark.id} position={[landmark.position[0], 0, landmark.position[2]]}>
          {/* Glowing Floating Octahedron */}
          <mesh
            ref={(el) => {
              markerRefs.current[idx] = el;
            }}
            position={[0, 1.85, 0]}
            onClick={(e) => {
              e.stopPropagation();
              openLandmarkDialogue(landmark);
            }}
            onPointerOver={() => {
              document.body.style.cursor = 'pointer';
            }}
            onPointerOut={() => {
              document.body.style.cursor = 'auto';
            }}
          >
            <octahedronGeometry args={[0.55, 0]} />
            <meshStandardMaterial
              color="#06b6d4"
              emissive="#22d3ee"
              emissiveIntensity={1.4}
              roughness={0.2}
              metalness={0.3}
            />
          </mesh>

          {/* Ground Halo Ring */}
          <mesh
            ref={(el) => {
              ringRefs.current[idx] = el;
            }}
            position={[0, 0.08, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
          >
            <ringGeometry args={[0.85, 1.15, 28]} />
            <meshBasicMaterial color="#22d3ee" transparent opacity={0.65} side={THREE.DoubleSide} />
          </mesh>

          {/* Floating Label (distance-culled for 60fps & clean UI) */}
          {visibleIds.includes(landmark.id) && (
            <Html position={[0, 2.9, 0]} center occlude={false} zIndexRange={[10, 0]}>
              <button
                type="button"
                onClick={() => openLandmarkDialogue(landmark)}
                className="whitespace-nowrap rounded-full border border-cyan-400/50 bg-slate-900/80 px-2.5 py-0.5 text-[11px] font-semibold text-cyan-200 shadow-lg backdrop-blur-sm transition hover:bg-cyan-600 hover:text-white"
              >
                {landmark.shortName}
              </button>
            </Html>
          )}
        </group>
      ))}
    </group>
  );
}
