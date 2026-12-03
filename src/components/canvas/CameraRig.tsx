import { useEffect, useRef } from 'react';
import { OrbitControls } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore } from '../../store/useGameStore';

const DEFAULT_CAMERA_DISTANCE = 4.4;
const MIN_CAMERA_DISTANCE = 2.0;
const MAX_CAMERA_DISTANCE = 18.0;
const CAMERA_HEIGHT_OFFSET = 1.05;
const FOLLOW_SMOOTH = 18;

export function CameraRig() {
  const cameraMode = useGameStore((s) => s.cameraMode);
  const toggleCameraMode = useGameStore((s) => s.toggleCameraMode);
  const toggleCameraLockHeading = useGameStore((s) => s.toggleCameraLockHeading);
  const { camera, gl } = useThree();

  const yawRef = useRef(0);
  const pitchRef = useRef(0.32);
  const distanceRef = useRef(DEFAULT_CAMERA_DISTANCE);
  const isDraggingRef = useRef(false);
  const smoothPlayerPosRef = useRef(new THREE.Vector3());
  const initializedRef = useRef(false);
  const lookTargetRef = useRef(new THREE.Vector3());

  // Toggle camera mode (V) and camera heading lock (H)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (e.code === 'KeyV') {
        toggleCameraMode();
      } else if (e.code === 'KeyH') {
        toggleCameraLockHeading();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [toggleCameraMode, toggleCameraLockHeading]);

  // Mouse drag rotation in third-person and first-person modes
  useEffect(() => {
    if (cameraMode === 'flycam') return;
    const dom = gl.domElement;

    const onPointerDown = (e: PointerEvent) => {
      if (e.button === 0 || e.button === 2) {
        isDraggingRef.current = true;
      }
    };
    const onPointerUp = () => {
      isDraggingRef.current = false;
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!isDraggingRef.current) return;
      if (!useGameStore.getState().cameraLockHeading) {
        yawRef.current -= e.movementX * 0.005;
        useGameStore.getState().setCameraYaw(yawRef.current);
      }
      const isFirstPerson = useGameStore.getState().cameraMode === 'first-person';
      pitchRef.current = THREE.MathUtils.clamp(
        pitchRef.current + e.movementY * 0.004,
        isFirstPerson ? -0.85 : 0.05,
        isFirstPerson ? 0.85 : 1.15
      );
    };

    const onWheel = (e: WheelEvent) => {
      if (useGameStore.getState().cameraMode !== 'third-person') return;
      e.preventDefault();
      distanceRef.current = THREE.MathUtils.clamp(
        distanceRef.current + e.deltaY * 0.005,
        MIN_CAMERA_DISTANCE,
        MAX_CAMERA_DISTANCE
      );
    };

    dom.addEventListener('pointerdown', onPointerDown);
    dom.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointermove', onPointerMove);
    return () => {
      dom.removeEventListener('pointerdown', onPointerDown);
      dom.removeEventListener('wheel', onWheel);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointermove', onPointerMove);
    };
  }, [cameraMode, gl]);

  useFrame((_, delta) => {
    if (cameraMode === 'flycam') return;

    const dt = Math.min(delta, 0.05);
    const store = useGameStore.getState();
    const playerPos = store.playerPosition;

    if (!initializedRef.current || smoothPlayerPosRef.current.distanceToSquared(playerPos) > 144) {
      smoothPlayerPosRef.current.copy(playerPos);
      initializedRef.current = true;
    } else {
      smoothPlayerPosRef.current.lerp(playerPos, 1 - Math.exp(-FOLLOW_SMOOTH * dt));
    }

    const target = smoothPlayerPosRef.current;

    if (store.cameraLockHeading) {
      const targetYaw = store.entityHeading.value + Math.PI;
      let diff = targetYaw - yawRef.current;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      yawRef.current += diff * Math.min(1, 10 * dt);
      store.setCameraYaw(yawRef.current);
    }

    const yaw = yawRef.current;
    const pitch = pitchRef.current;

    if (cameraMode === 'first-person') {
      const eyeY = target.y + (store.isDriving ? 0.85 : 0.62);
      camera.position.set(target.x, eyeY, target.z);
      const clampedPitch = THREE.MathUtils.clamp(pitch, -0.85, 0.85);
      lookTargetRef.current.set(
        target.x - Math.sin(yaw) * Math.cos(clampedPitch) * 10,
        eyeY - Math.sin(clampedPitch) * 10,
        target.z - Math.cos(yaw) * Math.cos(clampedPitch) * 10
      );
      camera.lookAt(lookTargetRef.current);
      return;
    }

    const camDist = distanceRef.current;
    const horizontalDist = Math.cos(pitch) * camDist;
    const verticalDist = Math.sin(pitch) * camDist + CAMERA_HEIGHT_OFFSET;

    camera.position.set(
      target.x + Math.sin(yaw) * horizontalDist,
      target.y + verticalDist,
      target.z + Math.cos(yaw) * horizontalDist
    );

    lookTargetRef.current.set(target.x, target.y + 0.65, target.z);
    camera.lookAt(lookTargetRef.current);
  });

  if (cameraMode === 'flycam') {
    const pos = useGameStore.getState().playerPosition;
    return (
      <OrbitControls
        makeDefault
        target={[pos.x, pos.y + 1.5, pos.z]}
        maxPolarAngle={Math.PI / 2 - 0.05}
        minDistance={5}
        maxDistance={220}
      />
    );
  }

  return null;
}
