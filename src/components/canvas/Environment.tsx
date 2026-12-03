import { useEffect, useMemo, useRef } from 'react';
import { Sky, Stars } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore } from '../../store/useGameStore';

const RAIN_COUNT = 500;

interface CloudSpec {
  x: number;
  y: number;
  z: number;
  speed: number;
  puffs: Array<{ offset: [number, number, number]; scale: [number, number, number] }>;
}

function CloudLayer({
  visible,
  count,
  color,
  opacity,
}: {
  visible: boolean;
  count: number;
  color: string;
  opacity: number;
}) {
  const groupRef = useRef<THREE.Group>(null);

  const clouds = useMemo<CloudSpec[]>(() => {
    const list: CloudSpec[] = [];
    for (let i = 0; i < 24; i++) {
      // Deterministic 360-degree ring distribution so clouds are always visible above the horizon
      const s1 = Math.sin(i * 12.9898 + 1.23) * 43758.5453;
      const s2 = Math.sin(i * 78.233 + 4.56) * 24634.6345;
      const s3 = Math.sin(i * 39.425 + 7.89) * 19531.1234;
      const r1 = s1 - Math.floor(s1);
      const r2 = s2 - Math.floor(s2);
      const r3 = s3 - Math.floor(s3);

      const angle = (i / 24) * Math.PI * 2 + (r1 - 0.5) * 0.22;
      const radius = 120 + r2 * 45;
      const baseScale = 5.5 + r3 * 4.0;
      list.push({
        x: Math.cos(angle) * radius,
        y: 22 + r2 * 22,
        z: Math.sin(angle) * radius,
        speed: 0.006,
        puffs: [
          { offset: [0, 0, 0], scale: [baseScale * 1.35, baseScale * 0.65, baseScale * 0.95] },
          {
            offset: [-baseScale * 0.95, -baseScale * 0.12, baseScale * 0.15],
            scale: [baseScale * 0.95, baseScale * 0.55, baseScale * 0.8],
          },
          {
            offset: [baseScale * 0.95, -baseScale * 0.1, -baseScale * 0.15],
            scale: [baseScale * 1.0, baseScale * 0.55, baseScale * 0.8],
          },
          {
            offset: [baseScale * 0.15, baseScale * 0.35, 0],
            scale: [baseScale * 0.85, baseScale * 0.55, baseScale * 0.75],
          },
        ],
      });
    }
    return list;
  }, []);

  const sharedGeo = useMemo(() => new THREE.SphereGeometry(1, 7, 5), []);

  useFrame((_, delta) => {
    const grp = groupRef.current;
    if (!grp || !visible) return;
    const step = Math.min(delta, 0.1);
    grp.rotation.y += 0.006 * step;
  });

  if (!visible) return null;

  return (
    <group ref={groupRef}>
      {clouds.slice(0, count).map((c, idx) => (
        <group key={idx} position={[c.x, c.y, c.z]}>
          {c.puffs.map((puff, pIdx) => (
            <mesh
              key={pIdx}
              geometry={sharedGeo}
              position={puff.offset}
              scale={puff.scale}
              frustumCulled={false}
            >
              <meshBasicMaterial color={color} transparent opacity={opacity} fog={false} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

function CrescentMoon({ visible }: { visible: boolean }) {
  const moonRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    if (!visible || !moonRef.current) return;
    moonRef.current.lookAt(state.camera.position);
  });

  if (!visible) return null;

  return (
    <group ref={moonRef} position={[-45, 36, -145]}>
      {/* Subtle outer moonlight halo */}
      <mesh position={[0, 0, -0.25]}>
        <circleGeometry args={[14, 32]} />
        <meshBasicMaterial
          color="#fef08a"
          transparent
          opacity={0.16}
          fog={false}
          depthWrite={false}
        />
      </mesh>
      {/* Bright lunar disc */}
      <mesh position={[0, 0, 0]}>
        <circleGeometry args={[9.5, 40]} />
        <meshBasicMaterial color="#fef9c3" fog={false} />
      </mesh>
      {/* Offset dark-sky occluder disc to carve a crisp crescent silhouette */}
      <mesh position={[3.2, 2.2, 0.25]}>
        <circleGeometry args={[8.6, 40]} />
        <meshBasicMaterial color="#020617" fog={false} />
      </mesh>
    </group>
  );
}

function RainSystem({ visible }: { visible: boolean }) {
  const pointsRef = useRef<THREE.Points>(null);

  const positions = useMemo(() => {
    const arr = new Float32Array(RAIN_COUNT * 3);
    for (let i = 0; i < RAIN_COUNT; i++) {
      arr[i * 3] = (Math.random() - 0.5) * 60;
      arr[i * 3 + 1] = Math.random() * 24;
      arr[i * 3 + 2] = (Math.random() - 0.5) * 60;
    }
    return arr;
  }, []);

  useFrame((_, delta) => {
    const pts = pointsRef.current;
    if (!pts || !visible) return;
    const playerPos = useGameStore.getState().playerPosition;
    const attr = pts.geometry.getAttribute('position') as THREE.BufferAttribute;
    const arr = attr.array as Float32Array;
    const fall = Math.min(delta, 0.1) * 26;

    for (let i = 0; i < RAIN_COUNT; i++) {
      let y = arr[i * 3 + 1] - fall;
      if (y < 0) y = 24;
      arr[i * 3 + 1] = y;
    }
    attr.needsUpdate = true;
    pts.position.set(playerPos.x, 0, playerPos.z);
  });

  return (
    <points ref={pointsRef} visible={visible} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={RAIN_COUNT}
          array={positions}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial color="#bae6fd" size={0.18} transparent opacity={0.65} sizeAttenuation />
    </points>
  );
}

export function Environment() {
  const timeOfDay = useGameStore((s) => s.timeOfDay);
  const isRaining = useGameStore((s) => s.isRaining);
  const advanceGameTime = useGameStore((s) => s.advanceGameTime);

  // Advance in-game clock by +2 minutes every real second when autoTime is active
  useEffect(() => {
    const timer = window.setInterval(() => {
      advanceGameTime(2);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [advanceGameTime]);

  const isNight = timeOfDay === 'night';
  const isSunset = timeOfDay === 'sunset';
  const isDay = !isNight && !isSunset;

  const bgColor = isNight
    ? '#020617'
    : isRaining
      ? '#94a3b8'
      : isSunset
        ? '#991b1b'
        : '#38bdf8';

  const fogColor = isNight
    ? '#0f172a'
    : isRaining
      ? '#cbd5e1'
      : isSunset
        ? '#f87171'
        : '#dbeafe';

  const fogNear = isNight ? 65 : isRaining ? 75 : isSunset ? 90 : 110;
  const fogFar = isNight ? 220 : isRaining ? 250 : isSunset ? 260 : 290;

  const ambientIntensity = isNight
    ? 0.28
    : isSunset
      ? isRaining
        ? 0.42
        : 0.48
      : isRaining
        ? 0.55
        : 0.65;

  const ambientColor = isNight ? '#93c5fd' : isSunset ? '#fecaca' : '#fffbeb';
  const hemiSky = isNight ? '#1e3a8a' : isSunset ? '#ef4444' : '#bae6fd';
  const hemiGround = isNight ? '#0f172a' : isSunset ? '#7f1d1d' : '#65a30d';
  const hemiIntensity = isNight ? 0.35 : isSunset ? 0.52 : 0.62;

  const dirPos: [number, number, number] = isNight
    ? [-45, 70, -100]
    : isSunset
      ? [30, 22, -135]
      : [42, 85, -110];

  const dirIntensity = isNight
    ? 0.38
    : isSunset
      ? isRaining
        ? 0.85
        : 1.25
      : isRaining
        ? 1.0
        : 1.65;

  const dirColor = isNight ? '#60a5fa' : isSunset ? '#fb923c' : '#fff7ed';

  return (
    <>
      <color attach="background" args={[bgColor]} />
      <fog attach="fog" args={[fogColor, fogNear, fogFar]} />

      {!isNight && !isRaining && (
        <Sky
          sunPosition={isSunset ? [30, 1.2, -155] : [42, 34, -145]}
          turbidity={isSunset ? 10 : 1.8}
          rayleigh={isSunset ? 4.0 : 0.55}
          mieCoefficient={isSunset ? 0.012 : 0.003}
          mieDirectionalG={isSunset ? 0.85 : 0.7}
        />
      )}

      {/* Day Sun & warm sunlight glow */}
      {isDay && !isRaining && (
        <group position={[42, 34, -145]}>
          <mesh>
            <sphereGeometry args={[10, 24, 24]} />
            <meshBasicMaterial color="#fef08a" fog={false} />
          </mesh>
          <mesh>
            <sphereGeometry args={[18, 24, 24]} />
            <meshBasicMaterial
              color="#fde047"
              transparent
              opacity={0.38}
              fog={false}
              depthWrite={false}
            />
          </mesh>
          <mesh>
            <sphereGeometry args={[32, 24, 24]} />
            <meshBasicMaterial
              color="#fef9c3"
              transparent
              opacity={0.16}
              fog={false}
              depthWrite={false}
            />
          </mesh>
        </group>
      )}

      {/* Sunset half-set Sun on horizon */}
      {isSunset && !isRaining && (
        <group position={[30, 0, -155]}>
          <mesh>
            <sphereGeometry args={[18, 24, 24]} />
            <meshBasicMaterial color="#fde047" fog={false} />
          </mesh>
          <mesh>
            <sphereGeometry args={[28, 24, 24]} />
            <meshBasicMaterial
              color="#ef4444"
              transparent
              opacity={0.45}
              fog={false}
              depthWrite={false}
            />
          </mesh>
        </group>
      )}

      {/* Clouds: dense white ring in Day, sparse reddish-pink in Sunset */}
      <CloudLayer
        visible={!isNight && !isRaining}
        count={isSunset ? 6 : 24}
        color={isSunset ? '#fda4af' : '#ffffff'}
        opacity={isSunset ? 0.78 : 0.94}
      />

      {/* Night Sky: dense stars & crescent moon */}
      {isNight && !isRaining && (
        <>
          <Stars radius={155} depth={55} count={5000} factor={5} saturation={0.2} fade speed={0.6} />
          <CrescentMoon visible />
        </>
      )}

      {/* Persistent light nodes avoid Three.js shader recompilation stalls */}
      <ambientLight intensity={ambientIntensity} color={ambientColor} />
      <hemisphereLight args={[hemiSky, hemiGround, hemiIntensity]} />
      <directionalLight
        castShadow
        position={dirPos}
        intensity={dirIntensity}
        color={dirColor}
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-110}
        shadow-camera-right={110}
        shadow-camera-top={110}
        shadow-camera-bottom={-110}
        shadow-camera-near={1}
        shadow-camera-far={300}
        shadow-bias={-0.001}
        shadow-normalBias={0.14}
      />

      <RainSystem visible={isRaining} />
    </>
  );
}
