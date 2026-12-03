import { useEffect, useRef } from 'react';
import { Html } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { CuboidCollider, RapierRigidBody, RigidBody } from '@react-three/rapier';
import * as THREE from 'three';
import { updateProceduralEngine, playSFX } from '../../hooks/useAudioManager';
import { useGameStore } from '../../store/useGameStore';
import { getGroundHeight } from '../../utils/campusTerrain';

const BIKE_SPAWN: [number, number, number] = [22, 0.5, 65];
const MAX_FORWARD_SPEED = 24;
const MAX_REVERSE_SPEED = -7;
const ACCEL = 22;
const BRAKE_DECEL = 32;
const COAST_DECEL = 10;
const TURN_SPEED = 2.4;

export function Motorbike() {
  const bikeBodyRef = useRef<RapierRigidBody>(null);
  const visualRef = useRef<THREE.Group>(null);
  const keysRef = useRef<Record<string, boolean>>({});
  const speedRef = useRef(0);
  const headingRef = useRef(Math.PI);

  const isDriving = useGameStore((s) => s.isDriving);
  const timeOfDay = useGameStore((s) => s.timeOfDay);
  const headlightOn = timeOfDay === 'night' || timeOfDay === 'sunset';

  // Track keyboard state & F key mount/dismount
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

      keysRef.current[e.code] = true;

      if (e.code === 'KeyF') {
        const store = useGameStore.getState();
        if (store.activeDialogue) return;

        if (store.isDriving) {
          const vPos = store.vehiclePosition;
          speedRef.current = 0;
          store.vehicleSpeed.value = 0;
          store.setIsDriving(false);
          updateProceduralEngine(false, 0);
          store.teleportTo([vPos.x - 1.6, Math.max(0.5, vPos.y + 0.5), vPos.z]);
        } else {
          const body = bikeBodyRef.current;
          if (!body) return;
          const bPos = body.translation();
          const pPos = store.playerPosition;
          const dist = Math.hypot(pPos.x - bPos.x, pPos.z - bPos.z);
          if (dist <= 5.5) {
            store.setIsDriving(true);
            if (store.nearbyPrompt?.id === 'motorbike-ride') {
              store.setNearbyPrompt(null);
            }
          }
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      updateProceduralEngine(false, 0);
    };
  }, []);

  useFrame((_, delta) => {
    const body = bikeBodyRef.current;
    if (!body) return;

    const clampedDelta = Math.min(delta, 0.1);
    const pos = body.translation();
    const vel = body.linvel();

    // Rescue bike if it ever falls out of bounds
    if (pos.y < -2) {
      body.setTranslation({ x: BIKE_SPAWN[0], y: 1.5, z: BIKE_SPAWN[2] }, true);
      body.setLinvel({ x: 0, y: 0, z: 0 }, true);
      speedRef.current = 0;
      return;
    }

    const store = useGameStore.getState();
    const groundY = getGroundHeight(pos.x, pos.z);
    let nextY = pos.y;
    if (pos.y < groundY - 0.02 || (pos.y <= groundY + 0.35 && vel.y <= 0.1)) {
      nextY =
        pos.y < groundY - 0.02
          ? groundY
          : THREE.MathUtils.lerp(pos.y, groundY, Math.min(1, 20 * clampedDelta));
      body.setTranslation({ x: pos.x, y: nextY, z: pos.z }, true);
    }

    store.vehiclePosition.set(pos.x, nextY, pos.z);

    if (!store.isDriving) {
      // Gently dampen parked bike
      body.setLinvel({ x: vel.x * 0.85, y: 0, z: vel.z * 0.85 }, true);
      store.vehicleSpeed.value = 0;
      updateProceduralEngine(false, 0);

      // Show prompt when player walks close to the bike
      const dist = Math.hypot(store.playerPosition.x - pos.x, store.playerPosition.z - pos.z);
      if (dist <= 4.5 && !store.activeDialogue) {
        if (store.nearbyPrompt?.id !== 'motorbike-ride') {
          store.setNearbyPrompt({
            id: 'motorbike-ride',
            label: 'Nhấn F (hoặc E) để lái xe máy UIT',
            distance: dist,
            action: () => useGameStore.getState().setIsDriving(true),
          });
        }
      } else if (store.nearbyPrompt?.id === 'motorbike-ride') {
        store.setNearbyPrompt(null);
      }

      if (visualRef.current) {
        visualRef.current.rotation.y = headingRef.current;
      }
      return;
    }

    // Driving controls
    const keys = keysRef.current;
    const mobile = store.mobileInput;
    let throttle = 0;
    let steer = 0;

    if (store.cameraMode !== 'flycam') {
      if (keys['KeyW'] || keys['ArrowUp']) throttle += 1;
      if (keys['KeyS'] || keys['ArrowDown']) throttle -= 1;
      if (keys['KeyA'] || keys['ArrowLeft']) steer += 1;
      if (keys['KeyD'] || keys['ArrowRight']) steer -= 1;

      throttle += mobile.forward;
      steer -= mobile.right;
    }

    const handbrake = Boolean(keys['Space']);

    if (handbrake) {
      if (Math.abs(speedRef.current) < 0.8) {
        speedRef.current = 0;
      } else {
        speedRef.current -= Math.sign(speedRef.current) * BRAKE_DECEL * 1.4 * clampedDelta;
      }
    } else if (throttle > 0.05) {
      speedRef.current = Math.min(MAX_FORWARD_SPEED, speedRef.current + ACCEL * throttle * clampedDelta);
    } else if (throttle < -0.05) {
      const decel = speedRef.current > 0 ? BRAKE_DECEL : ACCEL * 0.6;
      speedRef.current = Math.max(MAX_REVERSE_SPEED, speedRef.current + decel * throttle * clampedDelta);
    } else {
      if (Math.abs(speedRef.current) < 0.3) {
        speedRef.current = 0;
      } else {
        speedRef.current -= Math.sign(speedRef.current) * COAST_DECEL * clampedDelta;
      }
    }

    if (Math.abs(speedRef.current) > 0.4 && Math.abs(steer) > 0.05) {
      const steerDir = speedRef.current >= 0 ? 1 : -1;
      headingRef.current += steer * steerDir * TURN_SPEED * clampedDelta;
    }

    const moveX = Math.sin(headingRef.current) * speedRef.current;
    const moveZ = Math.cos(headingRef.current) * speedRef.current;

    body.setLinvel({ x: moveX, y: 0, z: moveZ }, true);

    if (visualRef.current) {
      visualRef.current.rotation.y = headingRef.current;
    }

    // Sync playerPosition, heading & speed for CameraRig, Minimap, and Speedometer
    store.playerPosition.set(pos.x, nextY, pos.z);
    store.entityHeading.value = headingRef.current;
    store.vehicleSpeed.value = Math.abs(speedRef.current);
    
    // Try file-based engine sound, fallback to procedural
    const speedRatio = Math.abs(speedRef.current) / MAX_FORWARD_SPEED;
    if (speedRatio > 0.1) {
      playSFX(`engine-${Date.now()}`, '/audio/sfx/engine_rev.mp3', 0.4 * speedRatio, [pos.x, nextY, pos.z])
        .catch(() => updateProceduralEngine(true, speedRatio));
    } else {
      updateProceduralEngine(false, 0);
    }
  });

  return (
    <RigidBody
      ref={bikeBodyRef}
      type="dynamic"
      colliders={false}
      ccd
      lockRotations
      position={BIKE_SPAWN}
      linearDamping={0.4}
      friction={0.2}
    >
      <CuboidCollider args={[0.24, 0.26, 0.54]} position={[0, 0.26, 0]} />

      <group ref={visualRef} scale={0.56}>
        {/* Motorbike Frame */}
        <mesh position={[0, 0.55, 0]} castShadow>
          <boxGeometry args={[0.48, 0.42, 1.65]} />
          <meshStandardMaterial color="#0284c7" metalness={0.4} roughness={0.35} />
        </mesh>
        {/* Seat */}
        <mesh position={[0, 0.82, -0.18]} castShadow>
          <boxGeometry args={[0.4, 0.16, 0.78]} />
          <meshStandardMaterial color="#1e293b" roughness={0.85} />
        </mesh>
        {/* Handlebar Column & Bar */}
        <mesh position={[0, 0.98, 0.55]} rotation={[-0.25, 0, 0]} castShadow>
          <boxGeometry args={[0.14, 0.52, 0.14]} />
          <meshStandardMaterial color="#e2e8f0" metalness={0.5} roughness={0.3} />
        </mesh>
        <mesh position={[0, 1.2, 0.5]} castShadow>
          <boxGeometry args={[0.72, 0.08, 0.08]} />
          <meshStandardMaterial color="#0f172a" roughness={0.6} />
        </mesh>
        {/* Front & Rear Wheels */}
        <mesh position={[0, 0.3, 0.68]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.3, 0.3, 0.18, 12]} />
          <meshStandardMaterial color="#0f172a" roughness={0.9} />
        </mesh>
        <mesh position={[0, 0.3, -0.68]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.3, 0.3, 0.18, 12]} />
          <meshStandardMaterial color="#0f172a" roughness={0.9} />
        </mesh>

        {/* Headlight */}
        <mesh position={[0, 0.85, 0.84]}>
          <sphereGeometry args={[0.12, 10, 10]} />
          <meshStandardMaterial
            color="#fef9c3"
            emissive="#fde047"
            emissiveIntensity={headlightOn ? 2.5 : 0.4}
          />
        </mesh>
        <pointLight position={[0, 1.0, 2.2]} distance={18} intensity={headlightOn ? 3.5 : 0} color="#fef08a" />

        {/* Rider mesh visible while driving */}
        {isDriving && (
          <group position={[0, 0.55, -0.1]}>
            <mesh position={[0, 1.08, 0]} castShadow>
              <boxGeometry args={[0.34, 0.34, 0.34]} />
              <meshStandardMaterial color="#f5cba7" roughness={0.7} />
            </mesh>
            <mesh position={[0, 1.24, -0.01]} castShadow>
              <boxGeometry args={[0.38, 0.16, 0.38]} />
              <meshStandardMaterial color="#0284c7" roughness={0.4} />
            </mesh>
            <mesh position={[0, 0.65, 0]} castShadow>
              <boxGeometry args={[0.44, 0.5, 0.25]} />
              <meshStandardMaterial color="#0284c7" roughness={0.6} />
            </mesh>
          </group>
        )}

        {/* Floating label when parked */}
        {!isDriving && (
          <Html position={[0, 1.25, 0]} center occlude={false} zIndexRange={[10, 0]}>
            <div className="whitespace-nowrap rounded-full border border-sky-400/60 bg-slate-900/85 px-2.5 py-0.5 text-[11px] font-semibold text-sky-200 shadow-lg backdrop-blur-sm">
              Xe máy UIT [F]
            </div>
          </Html>
        )}
      </group>
    </RigidBody>
  );
}
