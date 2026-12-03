import { lazy, Suspense } from 'react';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import { CampusColliders } from './CampusColliders';

const UitImapModel = lazy(() =>
  import('./UitImapModel').then((m) => ({ default: m.UitImapModel }))
);
const PropsInstanced = lazy(() =>
  import('./PropsInstanced').then((m) => ({ default: m.PropsInstanced }))
);
const CampusPerimeterWall = lazy(() =>
  import('./CampusPerimeterWall').then((m) => ({ default: m.CampusPerimeterWall }))
);

export function CampusLayout() {
  return (
    <group name="campus-layout">
      {/* Lazy-loaded Real 3D UIT-iMap campus model, instanced props, and perimeter wall */}
      <Suspense fallback={null}>
        <UitImapModel />
        <PropsInstanced />
        <CampusPerimeterWall />
      </Suspense>

      {/* Lightweight real-world building & landmark colliders */}
      <CampusColliders />

      {/* Large safety ground plane (10m thick collider, top at y = 0) */}
      <RigidBody type="fixed" colliders={false} position={[0, -5, 0]}>
        <CuboidCollider args={[200, 5, 200]} />
        <mesh position={[0, 4.3, 0]} receiveShadow>
          <boxGeometry args={[400, 0.1, 400]} />
          <meshStandardMaterial color="#6b8e4e" roughness={0.95} metalness={0.0} />
        </mesh>
      </RigidBody>

      {/* Invisible outer safety colliders */}
      <RigidBody type="fixed">
        <CuboidCollider args={[125, 10, 1]} position={[0, 10, -125]} />
        <CuboidCollider args={[125, 10, 1]} position={[0, 10, 125]} />
        <CuboidCollider args={[1, 10, 125]} position={[-125, 10, 0]} />
        <CuboidCollider args={[1, 10, 125]} position={[125, 10, 0]} />
      </RigidBody>
    </group>
  );
}
