import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore } from '../../../store/useGameStore';
import { getGroundHeight } from '../../../utils/campusTerrain';

interface Placement {
  x: number;
  z: number;
  scale?: number;
  rotationY?: number;
}

const TREE_PLACEMENTS: Placement[] = [
  // Main avenue & plaza borders
  { x: -12, z: 58, scale: 1.05 },
  { x: 12, z: 58, scale: 1.1 },
  { x: -12, z: 46, scale: 0.95 },
  { x: 12, z: 46, scale: 1.0 },
  { x: -14, z: 34, scale: 1.15 },
  { x: 14, z: 34, scale: 1.05 },
  { x: -14, z: 22, scale: 0.95 },
  { x: 14, z: 22, scale: 1.0 },
  // West & East perimeter
  { x: -82, z: 60, scale: 1.2 },
  { x: -82, z: 42, scale: 1.1 },
  { x: -82, z: 24, scale: 1.0 },
  { x: -82, z: 6, scale: 1.15 },
  { x: -82, z: -12, scale: 1.05 },
  { x: -82, z: -30, scale: 1.2 },
  { x: -82, z: -48, scale: 1.1 },
  { x: -82, z: -66, scale: 1.0 },
  { x: 82, z: 60, scale: 1.15 },
  { x: 82, z: 42, scale: 1.05 },
  { x: 82, z: 24, scale: 1.1 },
  { x: 82, z: 6, scale: 1.0 },
  { x: 82, z: -12, scale: 1.2 },
  { x: 82, z: -30, scale: 1.05 },
  { x: 82, z: -48, scale: 1.15 },
  { x: 82, z: -66, scale: 1.0 },
  // North & South perimeter
  { x: -64, z: -74, scale: 1.1 },
  { x: -46, z: -74, scale: 1.2 },
  { x: -28, z: -74, scale: 1.0 },
  { x: -10, z: -74, scale: 1.15 },
  { x: 10, z: -74, scale: 1.05 },
  { x: 28, z: -74, scale: 1.1 },
  { x: 46, z: -74, scale: 1.2 },
  { x: 64, z: -74, scale: 1.0 },
  { x: -64, z: 74, scale: 1.15 },
  { x: -46, z: 74, scale: 1.0 },
  { x: -28, z: 74, scale: 1.1 },
  { x: 28, z: 74, scale: 1.05 },
  { x: 46, z: 74, scale: 1.15 },
  { x: 64, z: 74, scale: 1.0 },
  // Sports & Parking shade trees
  { x: -68, z: 48, scale: 1.1 },
  { x: -68, z: 22, scale: 1.0 },
  { x: -30, z: 48, scale: 0.95 },
  { x: 30, z: 52, scale: 1.05 },
  { x: 68, z: 52, scale: 1.1 },
  { x: 68, z: 24, scale: 1.0 },
];

const LAMP_PLACEMENTS: Placement[] = [
  { x: -8, z: 62 },
  { x: 8, z: 62 },
  { x: -8, z: 48 },
  { x: 8, z: 48 },
  { x: -8, z: 34 },
  { x: 8, z: 34 },
  { x: -8, z: 20 },
  { x: 8, z: 20 },
  { x: -24, z: 22 },
  { x: 24, z: 22 },
  { x: -38, z: 18 },
  { x: 38, z: 18 },
  { x: -28, z: -26 },
  { x: 28, z: -26 },
  { x: -16, z: -28 },
  { x: 16, z: -28 },
  { x: -32, z: 38 },
  { x: -64, z: 38 },
  { x: 32, z: 38 },
  { x: 64, z: 38 },
];

const BENCH_PLACEMENTS: Placement[] = [
  { x: -10, z: 42, rotationY: Math.PI / 2 },
  { x: 10, z: 42, rotationY: -Math.PI / 2 },
  { x: -10, z: 30, rotationY: Math.PI / 2 },
  { x: 10, z: 30, rotationY: -Math.PI / 2 },
  { x: -10, z: 18, rotationY: Math.PI / 2 },
  { x: 10, z: 18, rotationY: -Math.PI / 2 },
  { x: -28, z: 32, rotationY: 0 },
  { x: -28, z: 40, rotationY: 0 },
  { x: 28, z: 32, rotationY: 0 },
  { x: 28, z: 40, rotationY: 0 },
  { x: -14, z: -26, rotationY: Math.PI },
  { x: 14, z: -26, rotationY: Math.PI },
];

const SHRUB_PLACEMENTS: Placement[] = [
  // Entrance & main boulevard hedges
  { x: -7, z: 72, scale: 1.0 },
  { x: 7, z: 72, scale: 1.0 },
  { x: -9.5, z: 54, scale: 1.1 },
  { x: 9.5, z: 54, scale: 1.1 },
  { x: -9.5, z: 40, scale: 0.9 },
  { x: 9.5, z: 40, scale: 0.9 },
  { x: -9.5, z: 26, scale: 1.0 },
  { x: 9.5, z: 26, scale: 1.0 },
  // Building A front plaza planters
  { x: -14, z: 16, scale: 1.2 },
  { x: -8, z: 16, scale: 1.1 },
  { x: 8, z: 16, scale: 1.1 },
  { x: 14, z: 16, scale: 1.2 },
  // Building B & C walkways
  { x: -34, z: 6, scale: 1.0 },
  { x: -42, z: 6, scale: 1.1 },
  { x: -50, z: 6, scale: 1.0 },
  { x: 34, z: 6, scale: 1.0 },
  { x: 42, z: 6, scale: 1.1 },
  { x: 50, z: 6, scale: 1.0 },
  // Building E plaza
  { x: -24, z: -20, scale: 1.15 },
  { x: -16, z: -20, scale: 1.0 },
  { x: -10, z: -20, scale: 1.1 },
  { x: -24, z: -30, scale: 1.05 },
  { x: -10, z: -30, scale: 1.05 },
  // Sports & Parking edges
  { x: -34, z: 24, scale: 1.1 },
  { x: -34, z: 46, scale: 1.0 },
  { x: -62, z: 24, scale: 1.1 },
  { x: -62, z: 46, scale: 1.0 },
  { x: 34, z: 24, scale: 1.05 },
  { x: 62, z: 24, scale: 1.05 },
  { x: 34, z: 50, scale: 1.1 },
  { x: 62, z: 50, scale: 1.1 },
  // Near main entrance gate pillars
  { x: -14, z: 82, scale: 1.2 },
  { x: -18, z: 82, scale: 1.0 },
  { x: 14, z: 82, scale: 1.2 },
  { x: 18, z: 82, scale: 1.0 },
  { x: 0, z: 42, scale: 1.3 },
];

const BIN_PLACEMENTS: Placement[] = [
  { x: -6.5, z: 60 },
  { x: 6.5, z: 60 },
  { x: -9.5, z: 36 },
  { x: 9.5, z: 36 },
  { x: -9.5, z: 20 },
  { x: 9.5, z: 20 },
  { x: -26, z: 35 },
  { x: 26, z: 35 },
  { x: -36, z: 14 },
  { x: 36, z: 14 },
  { x: -20, z: -23 },
  { x: 10, z: -23 },
  { x: -42, z: 25 },
  { x: 42, z: 26 },
];

const BIKE_PLACEMENTS: Placement[] = (() => {
  const bikes: Placement[] = [];
  const rowsZ = [56, 60];
  const colsX = [28, 31, 34, 37, 40, 43, 46, 49];
  rowsZ.forEach((z, rIdx) => {
    colsX.forEach((x, cIdx) => {
      bikes.push({
        x,
        z,
        rotationY: rIdx % 2 === 0 ? Math.PI / 2 : -Math.PI / 2 + (cIdx % 3) * 0.04,
      });
    });
  });
  return bikes;
})();

export function PropsInstanced() {
  const timeOfDay = useGameStore((s) => s.timeOfDay);
  const terrainVersion = useGameStore((s) => s.terrainVersion);
  const isNight = timeOfDay === 'night';
  const isSunset = timeOfDay === 'sunset';
  const isLampLit = isNight || isSunset;

  const trunkRef = useRef<THREE.InstancedMesh>(null);
  const canopyLowerRef = useRef<THREE.InstancedMesh>(null);
  const canopyUpperRef = useRef<THREE.InstancedMesh>(null);

  const lampPoleRef = useRef<THREE.InstancedMesh>(null);
  const lampHeadRef = useRef<THREE.InstancedMesh>(null);
  const lampInnerGlowRef = useRef<THREE.InstancedMesh>(null);
  const lampOuterGlowRef = useRef<THREE.InstancedMesh>(null);
  const lampGroundPoolRef = useRef<THREE.InstancedMesh>(null);

  const benchSeatRef = useRef<THREE.InstancedMesh>(null);
  const benchLegLeftRef = useRef<THREE.InstancedMesh>(null);
  const benchLegRightRef = useRef<THREE.InstancedMesh>(null);

  const shrubRef = useRef<THREE.InstancedMesh>(null);
  const binBodyRef = useRef<THREE.InstancedMesh>(null);
  const binLidRef = useRef<THREE.InstancedMesh>(null);

  const bikeBodyRef = useRef<THREE.InstancedMesh>(null);
  const bikeWheelFrontRef = useRef<THREE.InstancedMesh>(null);
  const bikeWheelRearRef = useRef<THREE.InstancedMesh>(null);

  const flagRef = useRef<THREE.Mesh>(null);

  const dummy = useMemo(() => new THREE.Object3D(), []);

  useFrame((state) => {
    if (flagRef.current) {
      flagRef.current.rotation.y = Math.sin(state.clock.elapsedTime * 3.2) * 0.18;
    }
  });

  useLayoutEffect(() => {
    // Trees
    TREE_PLACEMENTS.forEach((p, i) => {
      const s = (p.scale ?? 1) * 1.25;
      const gy = getGroundHeight(p.x, p.z);

      dummy.position.set(p.x, gy + 1.25 * s, p.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      trunkRef.current?.setMatrixAt(i, dummy.matrix);

      dummy.position.set(p.x, gy + 3.1 * s, p.z);
      dummy.updateMatrix();
      canopyLowerRef.current?.setMatrixAt(i, dummy.matrix);

      dummy.position.set(p.x, gy + 4.4 * s, p.z);
      dummy.updateMatrix();
      canopyUpperRef.current?.setMatrixAt(i, dummy.matrix);
    });
    if (trunkRef.current) trunkRef.current.instanceMatrix.needsUpdate = true;
    if (canopyLowerRef.current) canopyLowerRef.current.instanceMatrix.needsUpdate = true;
    if (canopyUpperRef.current) canopyUpperRef.current.instanceMatrix.needsUpdate = true;

    // Street Lamps
    LAMP_PLACEMENTS.forEach((p, i) => {
      const gy = getGroundHeight(p.x, p.z);
      dummy.position.set(p.x, gy + 2.5, p.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      lampPoleRef.current?.setMatrixAt(i, dummy.matrix);

      dummy.position.set(p.x, gy + 5.15, p.z);
      dummy.updateMatrix();
      lampHeadRef.current?.setMatrixAt(i, dummy.matrix);
      lampInnerGlowRef.current?.setMatrixAt(i, dummy.matrix);
      lampOuterGlowRef.current?.setMatrixAt(i, dummy.matrix);

      dummy.position.set(p.x, gy + 0.04, p.z);
      dummy.rotation.set(-Math.PI / 2, 0, 0);
      dummy.updateMatrix();
      lampGroundPoolRef.current?.setMatrixAt(i, dummy.matrix);
    });
    if (lampPoleRef.current) lampPoleRef.current.instanceMatrix.needsUpdate = true;
    if (lampHeadRef.current) lampHeadRef.current.instanceMatrix.needsUpdate = true;
    if (lampInnerGlowRef.current) lampInnerGlowRef.current.instanceMatrix.needsUpdate = true;
    if (lampOuterGlowRef.current) lampOuterGlowRef.current.instanceMatrix.needsUpdate = true;
    if (lampGroundPoolRef.current) lampGroundPoolRef.current.instanceMatrix.needsUpdate = true;

    // Stone Benches
    BENCH_PLACEMENTS.forEach((p, i) => {
      const gy = getGroundHeight(p.x, p.z);
      const rotY = p.rotationY ?? 0;
      const dx = Math.cos(rotY) * 0.75;
      const dz = -Math.sin(rotY) * 0.75;

      dummy.position.set(p.x, gy + 0.52, p.z);
      dummy.rotation.set(0, rotY, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      benchSeatRef.current?.setMatrixAt(i, dummy.matrix);

      dummy.position.set(p.x - dx, gy + 0.23, p.z - dz);
      dummy.updateMatrix();
      benchLegLeftRef.current?.setMatrixAt(i, dummy.matrix);

      dummy.position.set(p.x + dx, gy + 0.23, p.z + dz);
      dummy.updateMatrix();
      benchLegRightRef.current?.setMatrixAt(i, dummy.matrix);
    });
    if (benchSeatRef.current) benchSeatRef.current.instanceMatrix.needsUpdate = true;
    if (benchLegLeftRef.current) benchLegLeftRef.current.instanceMatrix.needsUpdate = true;
    if (benchLegRightRef.current) benchLegRightRef.current.instanceMatrix.needsUpdate = true;

    // Shrubs
    SHRUB_PLACEMENTS.forEach((p, i) => {
      const s = p.scale ?? 1;
      const gy = getGroundHeight(p.x, p.z);
      dummy.position.set(p.x, gy + 0.45 * s, p.z);
      dummy.rotation.set(0, i * 0.6, 0);
      dummy.scale.set(1.25 * s, 0.85 * s, 1.15 * s);
      dummy.updateMatrix();
      shrubRef.current?.setMatrixAt(i, dummy.matrix);
    });
    if (shrubRef.current) shrubRef.current.instanceMatrix.needsUpdate = true;

    // Trash Bins
    BIN_PLACEMENTS.forEach((p, i) => {
      const gy = getGroundHeight(p.x, p.z);
      dummy.position.set(p.x, gy + 0.4, p.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      binBodyRef.current?.setMatrixAt(i, dummy.matrix);

      dummy.position.set(p.x, gy + 0.84, p.z);
      dummy.updateMatrix();
      binLidRef.current?.setMatrixAt(i, dummy.matrix);
    });
    if (binBodyRef.current) binBodyRef.current.instanceMatrix.needsUpdate = true;
    if (binLidRef.current) binLidRef.current.instanceMatrix.needsUpdate = true;

    // Parked Motorbikes
    BIKE_PLACEMENTS.forEach((p, i) => {
      const gy = getGroundHeight(p.x, p.z);
      const rotY = p.rotationY ?? 0;
      const fx = Math.sin(rotY) * 0.55;
      const fz = Math.cos(rotY) * 0.55;

      dummy.position.set(p.x, gy + 0.62, p.z);
      dummy.rotation.set(0, rotY, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      bikeBodyRef.current?.setMatrixAt(i, dummy.matrix);

      dummy.position.set(p.x + fx, gy + 0.28, p.z + fz);
      dummy.rotation.set(0, rotY, Math.PI / 2);
      dummy.updateMatrix();
      bikeWheelFrontRef.current?.setMatrixAt(i, dummy.matrix);

      dummy.position.set(p.x - fx, gy + 0.28, p.z - fz);
      dummy.updateMatrix();
      bikeWheelRearRef.current?.setMatrixAt(i, dummy.matrix);
    });
    if (bikeBodyRef.current) bikeBodyRef.current.instanceMatrix.needsUpdate = true;
    if (bikeWheelFrontRef.current) bikeWheelFrontRef.current.instanceMatrix.needsUpdate = true;
    if (bikeWheelRearRef.current) bikeWheelRearRef.current.instanceMatrix.needsUpdate = true;
  }, [dummy, terrainVersion]);

  return (
    <group name="campus-instanced-props">
      {/* Trees */}
      <instancedMesh ref={trunkRef} args={[undefined, undefined, TREE_PLACEMENTS.length]} castShadow receiveShadow>
        <cylinderGeometry args={[0.2, 0.28, 2.5, 7]} />
        <meshStandardMaterial color="#78350f" roughness={0.9} />
      </instancedMesh>
      <instancedMesh ref={canopyLowerRef} args={[undefined, undefined, TREE_PLACEMENTS.length]} castShadow receiveShadow>
        <coneGeometry args={[1.65, 2.4, 7]} />
        <meshStandardMaterial color="#15803d" roughness={0.85} />
      </instancedMesh>
      <instancedMesh ref={canopyUpperRef} args={[undefined, undefined, TREE_PLACEMENTS.length]} castShadow receiveShadow>
        <dodecahedronGeometry args={[1.15, 0]} />
        <meshStandardMaterial color="#22c55e" roughness={0.8} />
      </instancedMesh>

      {/* Street Lamps */}
      <instancedMesh ref={lampPoleRef} args={[undefined, undefined, LAMP_PLACEMENTS.length]} castShadow>
        <cylinderGeometry args={[0.08, 0.12, 5.0, 8]} />
        <meshStandardMaterial color="#334155" metalness={0.6} roughness={0.4} />
      </instancedMesh>
      <instancedMesh ref={lampHeadRef} args={[undefined, undefined, LAMP_PLACEMENTS.length]}>
        <sphereGeometry args={[0.28, 10, 10]} />
        <meshStandardMaterial
          color={isLampLit ? '#fef08a' : '#f8fafc'}
          emissive={isLampLit ? '#fde047' : '#000000'}
          emissiveIntensity={isNight ? 1.8 : isSunset ? 0.9 : 0}
          roughness={0.3}
        />
      </instancedMesh>
      <instancedMesh
        ref={lampInnerGlowRef}
        args={[undefined, undefined, LAMP_PLACEMENTS.length]}
        visible={isLampLit}
      >
        <sphereGeometry args={[0.62, 12, 10]} />
        <meshBasicMaterial
          color="#fef08a"
          transparent
          opacity={isNight ? 0.34 : 0.16}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </instancedMesh>
      <instancedMesh
        ref={lampOuterGlowRef}
        args={[undefined, undefined, LAMP_PLACEMENTS.length]}
        visible={isLampLit}
      >
        <sphereGeometry args={[1.35, 12, 10]} />
        <meshBasicMaterial
          color="#fde047"
          transparent
          opacity={isNight ? 0.12 : 0.06}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </instancedMesh>
      <instancedMesh
        ref={lampGroundPoolRef}
        args={[undefined, undefined, LAMP_PLACEMENTS.length]}
        visible={isLampLit}
      >
        <circleGeometry args={[3.2, 20]} />
        <meshBasicMaterial
          color="#fef08a"
          transparent
          opacity={isNight ? 0.14 : 0.06}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </instancedMesh>

      {/* Stone Benches */}
      <instancedMesh ref={benchSeatRef} args={[undefined, undefined, BENCH_PLACEMENTS.length]} castShadow receiveShadow>
        <boxGeometry args={[2.0, 0.14, 0.58]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.85} />
      </instancedMesh>
      <instancedMesh ref={benchLegLeftRef} args={[undefined, undefined, BENCH_PLACEMENTS.length]} castShadow receiveShadow>
        <boxGeometry args={[0.18, 0.46, 0.48]} />
        <meshStandardMaterial color="#64748b" roughness={0.9} />
      </instancedMesh>
      <instancedMesh ref={benchLegRightRef} args={[undefined, undefined, BENCH_PLACEMENTS.length]} castShadow receiveShadow>
        <boxGeometry args={[0.18, 0.46, 0.48]} />
        <meshStandardMaterial color="#64748b" roughness={0.9} />
      </instancedMesh>

      {/* Ornamental Shrubs */}
      <instancedMesh ref={shrubRef} args={[undefined, undefined, SHRUB_PLACEMENTS.length]} castShadow receiveShadow>
        <dodecahedronGeometry args={[0.75, 0]} />
        <meshStandardMaterial color="#16a34a" roughness={0.85} />
      </instancedMesh>

      {/* Campus Trash Bins */}
      <instancedMesh ref={binBodyRef} args={[undefined, undefined, BIN_PLACEMENTS.length]} castShadow receiveShadow>
        <cylinderGeometry args={[0.24, 0.2, 0.8, 8]} />
        <meshStandardMaterial color="#0284c7" roughness={0.5} />
      </instancedMesh>
      <instancedMesh ref={binLidRef} args={[undefined, undefined, BIN_PLACEMENTS.length]} castShadow>
        <cylinderGeometry args={[0.26, 0.26, 0.1, 8]} />
        <meshStandardMaterial color="#0f172a" roughness={0.6} />
      </instancedMesh>

      {/* Parked Motorbikes */}
      <instancedMesh ref={bikeBodyRef} args={[undefined, undefined, BIKE_PLACEMENTS.length]} castShadow receiveShadow>
        <boxGeometry args={[0.42, 0.52, 1.45]} />
        <meshStandardMaterial color="#38bdf8" metalness={0.35} roughness={0.45} />
      </instancedMesh>
      <instancedMesh ref={bikeWheelFrontRef} args={[undefined, undefined, BIKE_PLACEMENTS.length]} castShadow>
        <cylinderGeometry args={[0.28, 0.28, 0.14, 10]} />
        <meshStandardMaterial color="#0f172a" roughness={0.85} />
      </instancedMesh>
      <instancedMesh ref={bikeWheelRearRef} args={[undefined, undefined, BIKE_PLACEMENTS.length]} castShadow>
        <cylinderGeometry args={[0.28, 0.28, 0.14, 10]} />
        <meshStandardMaterial color="#0f172a" roughness={0.85} />
      </instancedMesh>

      {/* Central Plaza Flagpole */}
      <group position={[10, getGroundHeight(10, 58), 58]}>
        <mesh position={[0, 0.35, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[1.4, 1.7, 0.7, 8]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.7} />
        </mesh>
        <mesh position={[0, 6.2, 0]} castShadow>
          <cylinderGeometry args={[0.08, 0.14, 11.4, 10]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.75} roughness={0.25} />
        </mesh>
        <mesh ref={flagRef} position={[1.1, 11.0, 0]} castShadow>
          <boxGeometry args={[2.1, 1.3, 0.06]} />
          <meshStandardMaterial color="#dc2626" roughness={0.7} />
        </mesh>
      </group>
    </group>
  );
}
