import { useLayoutEffect, useMemo, useRef } from 'react';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import * as THREE from 'three';

interface Segment {
  x: number;
  z: number;
  rotY: number;
  length: number;
}

const WALL_X = 114;
const WALL_Z = 104;
const SEGMENT_LEN = 8;

function buildPerimeterLayout(): {
  segments: Segment[];
  pillars: { x: number; z: number }[];
} {
  const segments: Segment[] = [];
  const pillars: { x: number; z: number }[] = [];

  // North wall (z = -86, x from -96 to +96)
  for (let x = -WALL_X + SEGMENT_LEN / 2; x <= WALL_X - SEGMENT_LEN / 2; x += SEGMENT_LEN) {
    segments.push({ x, z: -WALL_Z, rotY: 0, length: SEGMENT_LEN });
  }
  for (let x = -WALL_X; x <= WALL_X; x += SEGMENT_LEN) {
    pillars.push({ x, z: -WALL_Z });
  }

  // South wall (z = +86, leave entrance gap [-10, 10])
  for (let x = -WALL_X + SEGMENT_LEN / 2; x <= WALL_X - SEGMENT_LEN / 2; x += SEGMENT_LEN) {
    if (Math.abs(x) < 10) continue;
    segments.push({ x, z: WALL_Z, rotY: 0, length: SEGMENT_LEN });
  }
  for (let x = -WALL_X; x <= WALL_X; x += SEGMENT_LEN) {
    if (Math.abs(x) < 9) continue;
    pillars.push({ x, z: WALL_Z });
  }

  // West & East walls (x = -96 and x = +96, z from -86 to +86)
  for (let z = -WALL_Z + SEGMENT_LEN / 2; z <= WALL_Z - SEGMENT_LEN / 2; z += SEGMENT_LEN) {
    segments.push({ x: -WALL_X, z, rotY: Math.PI / 2, length: SEGMENT_LEN });
    segments.push({ x: WALL_X, z, rotY: Math.PI / 2, length: SEGMENT_LEN });
  }
  for (let z = -WALL_Z + SEGMENT_LEN; z <= WALL_Z - SEGMENT_LEN; z += SEGMENT_LEN) {
    pillars.push({ x: -WALL_X, z });
    pillars.push({ x: WALL_X, z });
  }

  return { segments, pillars };
}

export function CampusPerimeterWall() {
  const { segments, pillars } = useMemo(() => buildPerimeterLayout(), []);
  const wallBaseRef = useRef<THREE.InstancedMesh>(null);
  const wallTrimRef = useRef<THREE.InstancedMesh>(null);
  const pillarRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  useLayoutEffect(() => {
    segments.forEach((seg, i) => {
      dummy.position.set(seg.x, 1.05, seg.z);
      dummy.rotation.set(0, seg.rotY, 0);
      dummy.scale.set(seg.length / SEGMENT_LEN, 1, 1);
      dummy.updateMatrix();
      wallBaseRef.current?.setMatrixAt(i, dummy.matrix);

      dummy.position.set(seg.x, 2.2, seg.z);
      dummy.updateMatrix();
      wallTrimRef.current?.setMatrixAt(i, dummy.matrix);
    });
    if (wallBaseRef.current) wallBaseRef.current.instanceMatrix.needsUpdate = true;
    if (wallTrimRef.current) wallTrimRef.current.instanceMatrix.needsUpdate = true;

    pillars.forEach((p, i) => {
      dummy.position.set(p.x, 1.35, p.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      pillarRef.current?.setMatrixAt(i, dummy.matrix);
    });
    if (pillarRef.current) pillarRef.current.instanceMatrix.needsUpdate = true;
  }, [segments, pillars, dummy]);

  return (
    <group name="campus-perimeter-wall">
      {/* Main white concrete wall body */}
      <instancedMesh
        ref={wallBaseRef}
        args={[undefined, undefined, segments.length]}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[SEGMENT_LEN, 2.1, 0.45]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.85} />
      </instancedMesh>

      {/* UIT signature blue top trim */}
      <instancedMesh
        ref={wallTrimRef}
        args={[undefined, undefined, segments.length]}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[SEGMENT_LEN, 0.25, 0.52]} />
        <meshStandardMaterial color="#0284c7" roughness={0.5} />
      </instancedMesh>

      {/* Concrete pillars */}
      <instancedMesh
        ref={pillarRef}
        args={[undefined, undefined, pillars.length]}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[0.75, 2.7, 0.75]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.75} />
      </instancedMesh>

      {/* Twin tall UIT entrance gate pillars */}
      {[-10, 10].map((gateX) => (
        <group key={gateX} position={[gateX, 0, WALL_Z]}>
          <mesh position={[0, 2.2, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.4, 4.4, 1.4]} />
            <meshStandardMaterial color="#0284c7" roughness={0.45} />
          </mesh>
          <mesh position={[0, 4.55, 0]} castShadow>
            <boxGeometry args={[1.65, 0.35, 1.65]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.5} />
          </mesh>
        </group>
      ))}

      {/* Physical colliders matching visible perimeter walls (leaving entrance gap open) */}
      <RigidBody type="fixed">
        <CuboidCollider args={[WALL_X, 2, 0.4]} position={[0, 2, -WALL_Z]} />
        <CuboidCollider args={[1, 2, WALL_Z]} position={[-WALL_X, 2, 0]} />
        <CuboidCollider args={[1, 2, WALL_Z]} position={[WALL_X, 2, 0]} />
        <CuboidCollider args={[(WALL_X - 10) / 2, 2, 0.4]} position={[-(WALL_X + 10) / 2, 2, WALL_Z]} />
        <CuboidCollider args={[(WALL_X - 10) / 2, 2, 0.4]} position={[(WALL_X + 10) / 2, 2, WALL_Z]} />
      </RigidBody>
    </group>
  );
}
