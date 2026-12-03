import { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CapsuleCollider, RapierRigidBody, RigidBody } from '@react-three/rapier';
import * as THREE from 'three';
import { SPAWN_POINT } from '../../data/uitData';
import { playProceduralFootstep, playSFX } from '../../hooks/useAudioManager';
import { useGameStore } from '../../store/useGameStore';
import { getGroundHeight } from '../../utils/campusTerrain';

const WALK_SPEED = 7;
const SPRINT_SPEED = 13;
const JUMP_FORCE = 7.5;

export function Player() {
  const rigidBodyRef = useRef<RapierRigidBody>(null);
  const visualRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Mesh>(null);
  const rightArmRef = useRef<THREE.Mesh>(null);
  const leftLegRef = useRef<THREE.Mesh>(null);
  const rightLegRef = useRef<THREE.Mesh>(null);

  const keysRef = useRef<Record<string, boolean>>({});
  const walkPhaseRef = useRef(0);
  const stepTimerRef = useRef(0);
  const facingAngleRef = useRef(Math.PI);

  const teleportTarget = useGameStore((s) => s.teleportTarget);
  const clearTeleportTarget = useGameStore((s) => s.clearTeleportTarget);
  const cameraMode = useGameStore((s) => s.cameraMode);
  const isDriving = useGameStore((s) => s.isDriving);

  // Track keyboard inputs
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      keysRef.current[e.code] = true;
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  // Safe Fast Travel teleportation
  useEffect(() => {
    if (!teleportTarget || !rigidBodyRef.current) return;
    const [x, y, z] = teleportTarget;
    rigidBodyRef.current.setTranslation({ x, y: y + 1.5, z }, true);
    rigidBodyRef.current.setLinvel({ x: 0, y: 0, z: 0 }, true);
    useGameStore.getState().playerPosition.set(x, y + 1.5, z);
    clearTeleportTarget();
  }, [teleportTarget, clearTeleportTarget]);

  useFrame((_, delta) => {
    const body = rigidBodyRef.current;
    if (!body) return;

    const store = useGameStore.getState();

    // While driving the motorbike, park the player RigidBody out of collision
    // and regenerate stamina cleanly (Motorbike updates playerPosition)
    if (store.isDriving) {
      body.setTranslation({ x: 0, y: 60, z: 0 }, true);
      body.setLinvel({ x: 0, y: 0, z: 0 }, true);
      store.stamina.value = Math.min(100, store.stamina.value + 20 * delta);
      return;
    }

    const pos = body.translation();
    if (pos.y < -2) {
      body.setTranslation({ x: pos.x, y: 2, z: pos.z }, true);
      body.setLinvel({ x: 0, y: 0, z: 0 }, true);
      store.playerPosition.set(pos.x, 2, pos.z);
      return;
    }

    const vel = body.linvel();
    store.playerPosition.set(pos.x, pos.y, pos.z);

    // Disable player movement while in flycam mode
    const keys = keysRef.current;
    const mobileInput = store.mobileInput;
    let inputForward = 0;
    let inputRight = 0;

    if (cameraMode !== 'flycam') {
      if (keys['KeyW'] || keys['ArrowUp']) inputForward += 1;
      if (keys['KeyS'] || keys['ArrowDown']) inputForward -= 1;
      if (keys['KeyD'] || keys['ArrowRight']) inputRight += 1;
      if (keys['KeyA'] || keys['ArrowLeft']) inputRight -= 1;

      inputForward += mobileInput.forward;
      inputRight += mobileInput.right;
    }

    const isMoving = Math.abs(inputForward) > 0.01 || Math.abs(inputRight) > 0.01;
    const wantsSprint = Boolean(keys['ShiftLeft'] || keys['ShiftRight'] || mobileInput.sprint);
    const isSprinting = isMoving && wantsSprint && store.stamina.value > 1;

    if (isSprinting) {
      store.stamina.value = Math.max(0, store.stamina.value - 24 * delta);
    } else {
      store.stamina.value = Math.min(100, store.stamina.value + 16 * delta);
    }

    const speed = isSprinting ? SPRINT_SPEED : WALK_SPEED;

    let moveX = 0;
    let moveZ = 0;

    if (store.cameraLockHeading && cameraMode !== 'flycam') {
      if (Math.abs(inputRight) > 0.01) {
        facingAngleRef.current -= inputRight * 2.6 * delta;
      }
      if (Math.abs(inputForward) > 0.01) {
        const forwardSign = Math.sign(inputForward);
        moveX = Math.sin(facingAngleRef.current) * speed * forwardSign;
        moveZ = Math.cos(facingAngleRef.current) * speed * forwardSign;
      }
    } else if (isMoving) {
      const yaw = useGameStore.getState().cameraYaw;
      // Forward vector from camera yaw (-sin(yaw), -cos(yaw))
      const forwardX = -Math.sin(yaw);
      const forwardZ = -Math.cos(yaw);
      const rightX = Math.cos(yaw);
      const rightZ = -Math.sin(yaw);

      const dirX = forwardX * inputForward + rightX * inputRight;
      const dirZ = forwardZ * inputForward + rightZ * inputRight;
      const len = Math.hypot(dirX, dirZ) || 1;

      moveX = (dirX / len) * speed;
      moveZ = (dirZ / len) * speed;

      // Smoothly rotate character towards movement direction
      const targetAngle = Math.atan2(moveX, moveZ);
      let angleDiff = targetAngle - facingAngleRef.current;
      while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
      while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
      facingAngleRef.current += angleDiff * Math.min(1, 12 * delta);
    }

    store.entityHeading.value = facingAngleRef.current;

    // Grounded & smooth 3D terrain surface following
    const groundY = getGroundHeight(pos.x, pos.z);
    let nextVelY = vel.y;
    const isGrounded = pos.y <= groundY + 0.14 && Math.abs(vel.y) < 0.35;

    if (cameraMode !== 'flycam' && (keys['Space'] || mobileInput.jump) && isGrounded) {
      nextVelY = JUMP_FORCE;
    } else if (pos.y < groundY - 0.02 || (pos.y <= groundY + 0.35 && vel.y <= 0.1)) {
      const targetY = pos.y < groundY - 0.02 ? groundY : THREE.MathUtils.lerp(pos.y, groundY, Math.min(1, 20 * delta));
      body.setTranslation({ x: pos.x, y: targetY, z: pos.z }, true);
      nextVelY = 0;
    }

    body.setLinvel({ x: moveX, y: nextVelY, z: moveZ }, true);

    // Animate visual character
    if (visualRef.current) {
      visualRef.current.rotation.y = facingAngleRef.current;
    }

    if (isMoving && isGrounded) {
      walkPhaseRef.current += delta * (isSprinting ? 14 : 9);
      const swing = Math.sin(walkPhaseRef.current) * 0.65;
      if (leftArmRef.current) leftArmRef.current.rotation.x = swing;
      if (rightArmRef.current) rightArmRef.current.rotation.x = -swing;
      if (leftLegRef.current) leftLegRef.current.rotation.x = -swing;
      if (rightLegRef.current) rightLegRef.current.rotation.x = swing;

      const stepInterval = isSprinting ? 0.28 : 0.42;
      stepTimerRef.current += delta;
      if (stepTimerRef.current >= stepInterval) {
        stepTimerRef.current = 0;
        // Try file-based footstep first, fallback to procedural
        const surface = isSprinting ? 'gravel' : 'concrete';
        playSFX(`footstep-${Date.now()}`, `/audio/sfx/footstep_${surface}.mp3`, 0.6)
          .catch(() => playProceduralFootstep(isSprinting));
      }
    } else {
      stepTimerRef.current = 0;
      const settle = Math.min(1, 10 * delta);
      if (leftArmRef.current) leftArmRef.current.rotation.x *= 1 - settle;
      if (rightArmRef.current) rightArmRef.current.rotation.x *= 1 - settle;
      if (leftLegRef.current) leftLegRef.current.rotation.x *= 1 - settle;
      if (rightLegRef.current) rightLegRef.current.rotation.x *= 1 - settle;
    }
  });

  return (
    <RigidBody
      ref={rigidBodyRef}
      type="dynamic"
      colliders={false}
      ccd
      lockRotations
      position={SPAWN_POINT}
      linearDamping={0.5}
      friction={0.2}
    >
      <CapsuleCollider args={[0.19, 0.15]} position={[0, 0.34, 0]} />

      {/* Low-Poly UIT Student Avatar (hidden while riding motorbike or in first-person, soles at y = 0) */}
      <group ref={visualRef} visible={!isDriving && cameraMode !== 'first-person'} scale={0.45}>
        {/* Head */}
        <mesh position={[0, 1.29, 0]} castShadow>
          <boxGeometry args={[0.36, 0.36, 0.36]} />
          <meshStandardMaterial color="#f5cba7" roughness={0.7} />
        </mesh>
        {/* Hair */}
        <mesh position={[0, 1.45, -0.02]} castShadow>
          <boxGeometry args={[0.39, 0.14, 0.39]} />
          <meshStandardMaterial color="#1e293b" roughness={0.8} />
        </mesh>
        {/* Torso (UIT Blue Shirt) */}
        <mesh position={[0, 0.84, 0]} castShadow>
          <boxGeometry args={[0.46, 0.56, 0.26]} />
          <meshStandardMaterial color="#0284c7" roughness={0.6} />
        </mesh>
        {/* Backpack */}
        <mesh position={[0, 0.87, -0.18]} castShadow>
          <boxGeometry args={[0.34, 0.42, 0.14]} />
          <meshStandardMaterial color="#0f172a" roughness={0.75} />
        </mesh>
        {/* Left Arm */}
        <mesh ref={leftArmRef} position={[-0.31, 0.84, 0]} castShadow>
          <boxGeometry args={[0.14, 0.48, 0.14]} />
          <meshStandardMaterial color="#38bdf8" roughness={0.6} />
        </mesh>
        {/* Right Arm */}
        <mesh ref={rightArmRef} position={[0.31, 0.84, 0]} castShadow>
          <boxGeometry args={[0.14, 0.48, 0.14]} />
          <meshStandardMaterial color="#38bdf8" roughness={0.6} />
        </mesh>
        {/* Left Leg (bottom at 0.27 - 0.27 = 0.000) */}
        <mesh ref={leftLegRef} position={[-0.12, 0.27, 0]} castShadow>
          <boxGeometry args={[0.18, 0.54, 0.18]} />
          <meshStandardMaterial color="#1e293b" roughness={0.8} />
        </mesh>
        {/* Right Leg (bottom at 0.27 - 0.27 = 0.000) */}
        <mesh ref={rightLegRef} position={[0.12, 0.27, 0]} castShadow>
          <boxGeometry args={[0.18, 0.54, 0.18]} />
          <meshStandardMaterial color="#1e293b" roughness={0.8} />
        </mesh>
      </group>
    </RigidBody>
  );
}
