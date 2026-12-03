import { CuboidCollider, RigidBody } from '@react-three/rapier';

const LAMP_COORDS: [number, number][] = [
  [-8, 62],
  [8, 62],
  [-8, 48],
  [8, 48],
  [-8, 34],
  [8, 34],
  [-8, 20],
  [8, 20],
  [-24, 22],
  [24, 22],
  [-38, 18],
  [38, 18],
  [-28, -26],
  [28, -26],
  [-16, -28],
  [16, -28],
  [-32, 38],
  [-64, 38],
  [32, 38],
  [64, 38],
];

export function CampusColliders() {
  return (
    <RigidBody type="fixed" name="campus-building-colliders">
      {/* Central Plaza Flagpole pedestal */}
      <CuboidCollider args={[1.5, 1, 1.5]} position={[10, 1, 58]} />

      {/* Street Lamp Posts */}
      {LAMP_COORDS.map(([x, z], idx) => (
        <CuboidCollider key={idx} args={[0.22, 2.5, 0.22]} position={[x, 2.5, z]} />
      ))}
    </RigidBody>
  );
}
