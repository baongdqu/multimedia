import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore } from '../../store/useGameStore';
import { getGroundHeight } from '../../utils/campusTerrain';

export const CROWD_COUNT = 56;

type CrowdRole = 'security' | 'night-owl' | 'jogger' | 'club' | 'day-student';
type CrowdBehavior = 'walking' | 'chatting' | 'resting' | 'jogging' | 'sheltering' | 'going-home';

interface CrowdAgent {
  id: number;
  role: CrowdRole;
  behavior: CrowdBehavior;
  x: number;
  z: number;
  yaw: number;
  targetX: number;
  targetZ: number;
  homeX: number;
  homeZ: number;
  partnerId: number | null;
  baseSpeed: number;
  timer: number;
  phase: number;
  visible: boolean;
  hasBackpack: boolean;
  shirtColor: string;
  pantsColor: string;
  hairColor: string;
}

const CAMPUS_HUBS: Array<[number, number]> = [
  [0, 66], // Main Gate
  [-5, 52], // Plaza Left
  [5, 52], // Plaza Right
  [0, 38], // Central Boulevard
  [-10, 22], // Building A Left
  [10, 22], // Building A Right
  [-36, 12], // Building B Walkway
  [36, 12], // Building C Walkway
  [-18, -24], // Building E Courtyard
  [26, 56], // Student Parking
  [-66, -2], // Cổng trước
  [-60, 10], // Đường vào Cổng trước -> Tòa E
  [-54, 22], // Quảng trường Tòa E / chữ UIT
  [-42, 18], // Lối giữa Tòa E & Tòa A
  [-32, 24], // Sảnh Tòa A
  [-22, 26], // Lối Tòa A -> Tòa B
  [0, 27], // Tòa B
  [0, 58], // Tòa C
  [22, 62], // Bãi giữ xe
  [18, 82], // Cổng sau
];

const CHAT_SPOTS: Array<[number, number]> = [
  [-6, 54],
  [6, 50],
  [-8, 36],
  [8, 34],
  [-12, 20],
  [12, 20],
  [-32, 13],
  [32, 13],
  [-16, -24],
  [22, 54],
  [-64, 4],
  [-56, 15],
  [-50, 24],
  [-40, 20],
  [-30, 25],
  [-12, 26],
  [4, 28],
  [-4, 58],
  [22, 60],
  [16, 80],
];

const SHELTER_SPOTS: Array<[number, number]> = [
  [-6, 18],
  [6, 18],
  [-38, 10],
  [38, 10],
  [-18, -22],
  [-52, 24],
  [-28, 24],
  [0, 24],
  [0, 56],
  [28, 56],
  [18, 82],
];

const SPORTS_TRACK: Array<[number, number]> = [
  [46, -10],
  [64, -10],
  [64, 8],
  [46, 8],
];

const SHIRT_PALETTE = [
  '#0284c7', // UIT Blue
  '#0ea5e9', // Sky Blue
  '#f8fafc', // White shirt
  '#1d4ed8', // Royal Blue
  '#334155', // Slate Hoodie
  '#0f766e', // Teal
  '#d97706', // Amber
  '#e11d48', // Coral Red
];

const PANTS_PALETTE = ['#1e293b', '#0f172a', '#334155', '#1e3a8a', '#27272a'];
const HAIR_PALETTE = ['#0f172a', '#1e293b', '#3f2e21', '#292524'];

function pseudoRandom(seed: number): number {
  const s = Math.sin(seed * 12.9898 + 4.1414) * 43758.5453;
  return s - Math.floor(s);
}

function createInitialAgents(): CrowdAgent[] {
  const agents: CrowdAgent[] = [];

  for (let i = 0; i < CROWD_COUNT; i++) {
    const r1 = pseudoRandom(i * 3 + 1);
    const r2 = pseudoRandom(i * 3 + 2);
    const r3 = pseudoRandom(i * 3 + 3);

    let role: CrowdRole = 'day-student';
    if (i < 2) role = 'security';
    else if (i < 5) role = 'night-owl';
    else if (i < 11) role = 'jogger';
    else if (i < 15) role = 'club';

    const homeX = i % 2 === 0 ? -72 : 20 + (r1 - 0.5) * 8;
    const homeZ = i % 2 === 0 ? -2 + (r1 - 0.5) * 6 : 84;

    // Pair indices 16..35 as 10 social chat pairs (even -> partner i+1, odd -> partner i-1)
    let partnerId: number | null = null;
    if (i >= 16 && i < 36) {
      partnerId = i % 2 === 0 ? i + 1 : i - 1;
    }

    let x = 0;
    let z = 45;
    let targetX = 0;
    let targetZ = 35;
    let behavior: CrowdBehavior = 'walking';

    if (role === 'security') {
      x = i === 0 ? -4 : 8;
      z = i === 0 ? 68 : 22;
      targetX = -x;
      targetZ = z;
      x = i === 0 ? -68 : -20;
      z = i === 0 ? -4 : 25;
      targetX = i === 0 ? -68 : -26;
      targetZ = i === 0 ? 6 : 25;
    } else if (role === 'jogger') {
      const wpIdx = (i - 5) % SPORTS_TRACK.length;
      const nextWp = SPORTS_TRACK[(wpIdx + 1) % SPORTS_TRACK.length];
      x = SPORTS_TRACK[wpIdx][0] + (r1 - 0.5) * 2;
      z = SPORTS_TRACK[wpIdx][1] + (r2 - 0.5) * 2;
      targetX = nextWp[0];
      targetZ = nextWp[1];
      behavior = 'jogging';
    } else if (partnerId !== null) {
      const pairIdx = Math.floor((i - 16) / 2) % CHAT_SPOTS.length;
      const spot = CHAT_SPOTS[pairIdx];
      const side = i % 2 === 0 ? -0.65 : 0.65;
      x = spot[0] + side;
      z = spot[1] + (r1 - 0.5) * 0.4;
      targetX = spot[0] - side;
      targetZ = spot[1];
      behavior = 'chatting';
    } else {
      const hub = CAMPUS_HUBS[i % CAMPUS_HUBS.length];
      const nextHub = CAMPUS_HUBS[(i * 3 + 2) % CAMPUS_HUBS.length];
      x = hub[0] + (r1 - 0.5) * 8;
      z = hub[1] + (r2 - 0.5) * 8;
      targetX = nextHub[0] + (r2 - 0.5) * 5;
      targetZ = nextHub[1] + (r3 - 0.5) * 5;
      behavior = i % 5 === 0 ? 'resting' : 'walking';
    }

    agents.push({
      id: i,
      role,
      behavior,
      x,
      z,
      yaw: Math.atan2(targetX - x, targetZ - z),
      targetX,
      targetZ,
      homeX,
      homeZ,
      partnerId,
      baseSpeed: role === 'jogger' ? 3.2 + r1 * 0.6 : role === 'security' ? 1.45 : 1.7 + r2 * 0.7,
      timer: 5 + r3 * 12,
      phase: r1 * Math.PI * 2,
      visible: true,
      hasBackpack: role !== 'security' && role !== 'jogger' && r2 > 0.2,
      shirtColor: role === 'security' ? '#1e3a8a' : SHIRT_PALETTE[i % SHIRT_PALETTE.length],
      pantsColor: role === 'security' ? '#0f172a' : PANTS_PALETTE[i % PANTS_PALETTE.length],
      hairColor: HAIR_PALETTE[i % HAIR_PALETTE.length],
    });
  }

  return agents;
}

function shouldStayOnCampus(role: CrowdRole, timeOfDay: string): boolean {
  if (timeOfDay === 'day') return true;
  if (timeOfDay === 'sunset') return role !== 'day-student'; // 15 stay (+8 NPCs = 23)
  return role === 'security' || role === 'night-owl'; // 5 stay (+8 NPCs = 13)
}

export function CampusCrowd() {
  const headRef = useRef<THREE.InstancedMesh>(null);
  const hairRef = useRef<THREE.InstancedMesh>(null);
  const torsoRef = useRef<THREE.InstancedMesh>(null);
  const backpackRef = useRef<THREE.InstancedMesh>(null);
  const leftArmRef = useRef<THREE.InstancedMesh>(null);
  const rightArmRef = useRef<THREE.InstancedMesh>(null);
  const leftLegRef = useRef<THREE.InstancedMesh>(null);
  const rightLegRef = useRef<THREE.InstancedMesh>(null);

  const agentsRef = useRef<CrowdAgent[]>(createInitialAgents());

  const rootObj = useMemo(() => new THREE.Object3D(), []);
  const partObj = useMemo(() => new THREE.Object3D(), []);
  const worldMat = useMemo(() => new THREE.Matrix4(), []);

  // Initialize per-instance outfits, hair, pants & skin colors
  useLayoutEffect(() => {
    const color = new THREE.Color();
    const agents = agentsRef.current;

    agents.forEach((agent, i) => {
      color.set('#f5cba7');
      headRef.current?.setColorAt(i, color);

      color.set(agent.hairColor);
      hairRef.current?.setColorAt(i, color);

      color.set(agent.shirtColor);
      torsoRef.current?.setColorAt(i, color);
      leftArmRef.current?.setColorAt(i, color);
      rightArmRef.current?.setColorAt(i, color);

      color.set('#0f172a');
      backpackRef.current?.setColorAt(i, color);

      color.set(agent.pantsColor);
      leftLegRef.current?.setColorAt(i, color);
      rightLegRef.current?.setColorAt(i, color);
    });

    [headRef, hairRef, torsoRef, backpackRef, leftArmRef, rightArmRef, leftLegRef, rightLegRef].forEach(
      (ref) => {
        if (ref.current?.instanceColor) ref.current.instanceColor.needsUpdate = true;
      }
    );
  }, []);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const store = useGameStore.getState();
    const timeOfDay = store.timeOfDay;
    const isRaining = store.isRaining;
    const playerPos = store.playerPosition;
    const agents = agentsRef.current;
    const elapsed = state.clock.elapsedTime;

    let activeCount = 0;

    for (let i = 0; i < agents.length; i++) {
      const a = agents[i];
      const stay = shouldStayOnCampus(a.role, timeOfDay);

      // School time-of-day transitions: return in morning, head home in afternoon/night
      if (!stay) {
        if (a.visible && a.behavior !== 'going-home') {
          a.behavior = 'going-home';
          a.targetX = a.homeX;
          a.targetZ = a.homeZ;
          a.timer = 26;
        }
      } else if (!a.visible || a.behavior === 'going-home') {
        const wasHidden = !a.visible;
        a.visible = true;
        if (wasHidden) {
          a.x = a.homeX;
          a.z = a.homeZ;
        }
        const hub = CAMPUS_HUBS[(i + Math.floor(elapsed)) % CAMPUS_HUBS.length];
        a.behavior = a.role === 'jogger' ? 'jogging' : 'walking';
        a.targetX = hub[0] + (pseudoRandom(i + 7) - 0.5) * 6;
        a.targetZ = hub[1] + (pseudoRandom(i + 13) - 0.5) * 6;
        a.timer = 8 + pseudoRandom(i + 19) * 10;
      }

      if (!a.visible) {
        // Hide off-campus agents cleanly (zero scale)
        worldMat.makeScale(0, 0, 0);
        headRef.current?.setMatrixAt(i, worldMat);
        hairRef.current?.setMatrixAt(i, worldMat);
        torsoRef.current?.setMatrixAt(i, worldMat);
        backpackRef.current?.setMatrixAt(i, worldMat);
        leftArmRef.current?.setMatrixAt(i, worldMat);
        rightArmRef.current?.setMatrixAt(i, worldMat);
        leftLegRef.current?.setMatrixAt(i, worldMat);
        rightLegRef.current?.setMatrixAt(i, worldMat);
        continue;
      }

      activeCount += 1;

      // Rain shelter instinct for outdoor students
      if (stay && isRaining && a.behavior !== 'sheltering' && a.role !== 'security') {
        let bestSpot = SHELTER_SPOTS[0];
        let bestDistSq = Infinity;
        for (let s = 0; s < SHELTER_SPOTS.length; s++) {
          const dx = SHELTER_SPOTS[s][0] - a.x;
          const dz = SHELTER_SPOTS[s][1] - a.z;
          const dSq = dx * dx + dz * dz;
          if (dSq < bestDistSq) {
            bestDistSq = dSq;
            bestSpot = SHELTER_SPOTS[s];
          }
        }
        a.behavior = 'sheltering';
        a.targetX = bestSpot[0] + (pseudoRandom(i * 5) - 0.5) * 3.5;
        a.targetZ = bestSpot[1] + (pseudoRandom(i * 7) - 0.5) * 2.5;
      } else if (stay && !isRaining && a.behavior === 'sheltering') {
        const hub = CAMPUS_HUBS[i % CAMPUS_HUBS.length];
        a.behavior = a.role === 'jogger' ? 'jogging' : 'walking';
        a.targetX = hub[0];
        a.targetZ = hub[1];
        a.timer = 8;
      }

      // Check player proximity for social greeting wave
      const toPlayerX = playerPos.x - a.x;
      const toPlayerZ = playerPos.z - a.z;
      const distPlayerSq = toPlayerX * toPlayerX + toPlayerZ * toPlayerZ;
      const isGreetingPlayer =
        distPlayerSq < 12.25 && a.behavior !== 'going-home' && a.behavior !== 'jogging';

      a.timer -= dt;
      let moveSpeed = 0;

      if (a.behavior === 'going-home') {
        const dx = a.targetX - a.x;
        const dz = a.targetZ - a.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 2.2 || a.timer <= 0) {
          a.visible = false;
          continue;
        }
        moveSpeed = a.baseSpeed * 1.2;
      } else if (a.behavior === 'jogging') {
        const dx = a.targetX - a.x;
        const dz = a.targetZ - a.z;
        if (Math.hypot(dx, dz) < 1.6) {
          // Pick next corner of sports track or pause briefly to catch breath
          if (a.timer <= 0) {
            a.behavior = 'resting';
            a.timer = 4.5;
          } else {
            const nextIdx = (Math.floor(elapsed * 0.25) + i) % SPORTS_TRACK.length;
            a.targetX = SPORTS_TRACK[nextIdx][0] + (pseudoRandom(i + elapsed) - 0.5) * 2;
            a.targetZ = SPORTS_TRACK[nextIdx][1] + (pseudoRandom(i * 2 + elapsed) - 0.5) * 2;
          }
        } else {
          moveSpeed = a.baseSpeed;
        }
      } else if (a.behavior === 'chatting') {
        if (a.partnerId !== null) {
          const partner = agents[a.partnerId];
          if (partner && partner.visible) {
            const faceYaw = Math.atan2(partner.x - a.x, partner.z - a.z);
            let diff = faceYaw - a.yaw;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            a.yaw += diff * Math.min(1, 6 * dt);
          }
        }
        if (a.timer <= 0) {
          a.behavior = 'walking';
          const nextHub = CAMPUS_HUBS[(i + Math.floor(elapsed)) % CAMPUS_HUBS.length];
          a.targetX = nextHub[0] + (pseudoRandom(i + Math.floor(elapsed)) - 0.5) * 7;
          a.targetZ = nextHub[1] + (pseudoRandom(i * 3 + Math.floor(elapsed)) - 0.5) * 7;
          a.timer = 10 + pseudoRandom(i + 31) * 10;
        }
      } else if (a.behavior === 'resting') {
        if (a.timer <= 0) {
          if (a.role === 'jogger') {
            a.behavior = 'jogging';
            a.timer = 16;
          } else {
            a.behavior = 'walking';
            const nextHub = CAMPUS_HUBS[(i + Math.floor(elapsed)) % CAMPUS_HUBS.length];
            a.targetX = nextHub[0] + (pseudoRandom(i + 5) - 0.5) * 7;
            a.targetZ = nextHub[1] + (pseudoRandom(i + 9) - 0.5) * 7;
            a.timer = 10 + pseudoRandom(i + 11) * 10;
          }
        }
      } else if (a.behavior === 'sheltering') {
        const dx = a.targetX - a.x;
        const dz = a.targetZ - a.z;
        if (Math.hypot(dx, dz) > 1.0) {
          moveSpeed = a.baseSpeed * 1.55;
        }
      } else {
        // Walking between UIT landmarks
        const dx = a.targetX - a.x;
        const dz = a.targetZ - a.z;
        const dist = Math.hypot(dx, dz);

        if (dist < 1.3 || a.timer <= 0) {
          // Decide next human state: chat with partner, rest briefly, or walk onward
          if (a.partnerId !== null && agents[a.partnerId]?.visible && (i + Math.floor(elapsed)) % 3 === 0) {
            const spot = CHAT_SPOTS[Math.floor((i - 16) / 2) % CHAT_SPOTS.length];
            const side = i % 2 === 0 ? -0.65 : 0.65;
            a.targetX = spot[0] + side;
            a.targetZ = spot[1];
            if (Math.hypot(a.targetX - a.x, a.targetZ - a.z) < 1.4) {
              a.behavior = 'chatting';
              a.timer = 10 + pseudoRandom(i + 2) * 8;
            } else {
              a.timer = 14;
            }
          } else if (a.role !== 'security' && Math.floor(elapsed + i) % 4 === 0) {
            a.behavior = 'resting';
            a.timer = 5 + pseudoRandom(i + 4) * 5;
          } else if (a.role === 'security') {
            a.targetX = i === 0 ? (a.x > 0 ? -6 : 6) : a.x > 0 ? -12 : 12;
            a.targetZ = i === 0 ? 68 : 22;
            if (i === 0) {
              a.targetX = -68;
              a.targetZ = a.z > 0 ? -6 : 6;
            } else {
              a.targetX = a.x < -20 ? -14 : -26;
              a.targetZ = 25;
            }
            a.timer = 14;
          } else {
            const nextHub = CAMPUS_HUBS[(i * 7 + Math.floor(elapsed)) % CAMPUS_HUBS.length];
            a.targetX = nextHub[0] + (pseudoRandom(i + Math.floor(elapsed)) - 0.5) * 8;
            a.targetZ = nextHub[1] + (pseudoRandom(i * 2 + Math.floor(elapsed)) - 0.5) * 8;
            a.timer = 12 + pseudoRandom(i + 15) * 10;
          }
        } else if (!isGreetingPlayer) {
          moveSpeed = a.baseSpeed;
        }
      }

      if (moveSpeed > 0) {
        const dx = a.targetX - a.x;
        const dz = a.targetZ - a.z;
        const dist = Math.hypot(dx, dz) || 1;
        let vx = (dx / dist) * moveSpeed;
        let vz = (dz / dist) * moveSpeed;

        // Soft personal-space avoidance with nearby agents
        for (let j = Math.max(0, i - 8); j < Math.min(agents.length, i + 9); j++) {
          if (j === i || !agents[j].visible) continue;
          const ox = a.x - agents[j].x;
          const oz = a.z - agents[j].z;
          const dSq = ox * ox + oz * oz;
          if (dSq > 0.001 && dSq < 1.35) {
            const inv = 1 / Math.sqrt(dSq);
            vx += ox * inv * 0.9;
            vz += oz * inv * 0.9;
          }
        }

        a.x = THREE.MathUtils.clamp(a.x + vx * dt, -85, 85);
        a.z = THREE.MathUtils.clamp(a.z + vz * dt, -72, 77);

        const targetYaw = Math.atan2(vx, vz);
        let diff = targetYaw - a.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        a.yaw += diff * Math.min(1, 8 * dt);

        a.phase += dt * (a.behavior === 'jogging' || isRaining ? 13 : 8);
      } else if (isGreetingPlayer) {
        const facePlayer = Math.atan2(toPlayerX, toPlayerZ);
        let diff = facePlayer - a.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        a.yaw += diff * Math.min(1, 7 * dt);
      }

      // Compute grounded root transform (soles touch getGroundHeight cleanly)
      const gy = getGroundHeight(a.x, a.z);
      rootObj.position.set(a.x, gy, a.z);
      rootObj.rotation.set(0, a.yaw, 0);
      rootObj.scale.setScalar(0.45);
      rootObj.updateMatrix();

      const swing = moveSpeed > 0 ? Math.sin(a.phase) * (a.behavior === 'jogging' ? 0.85 : 0.6) : 0;
      const talkGesture =
        a.behavior === 'chatting' && !isGreetingPlayer
          ? Math.sin(elapsed * 4.5 + i) * 0.35
          : 0;
      const headNod =
        a.behavior === 'chatting' ? Math.sin(elapsed * 3.2 + i * 1.7) * 0.08 : 0;
      const idleBreath = moveSpeed === 0 ? Math.sin(elapsed * 2 + i) * 0.025 : 0;
      const waveAngle = isGreetingPlayer ? 2.55 + Math.sin(elapsed * 9 + i) * 0.42 : 0;

      // Head
      partObj.position.set(0, 1.29 + idleBreath, 0);
      partObj.rotation.set(headNod, 0, 0);
      partObj.scale.set(1, 1, 1);
      partObj.updateMatrix();
      worldMat.multiplyMatrices(rootObj.matrix, partObj.matrix);
      headRef.current?.setMatrixAt(i, worldMat);

      // Hair
      partObj.position.set(0, 1.45 + idleBreath, -0.02);
      partObj.rotation.set(headNod, 0, 0);
      partObj.updateMatrix();
      worldMat.multiplyMatrices(rootObj.matrix, partObj.matrix);
      hairRef.current?.setMatrixAt(i, worldMat);

      // Torso
      partObj.position.set(0, 0.84 + idleBreath * 0.5, 0);
      partObj.rotation.set(a.behavior === 'jogging' ? 0.1 : 0, 0, 0);
      partObj.updateMatrix();
      worldMat.multiplyMatrices(rootObj.matrix, partObj.matrix);
      torsoRef.current?.setMatrixAt(i, worldMat);

      // Backpack (optional per student)
      if (a.hasBackpack) {
        partObj.position.set(0, 0.87 + idleBreath * 0.5, -0.18);
        partObj.rotation.set(a.behavior === 'jogging' ? 0.1 : 0, 0, 0);
        partObj.scale.set(1, 1, 1);
      } else {
        partObj.scale.set(0, 0, 0);
      }
      partObj.updateMatrix();
      worldMat.multiplyMatrices(rootObj.matrix, partObj.matrix);
      backpackRef.current?.setMatrixAt(i, worldMat);

      // Left Arm (shoulder pivot at y=1.04)
      partObj.scale.set(1, 1, 1);
      partObj.position.set(-0.31, 1.04 + idleBreath * 0.5, 0);
      partObj.rotation.set(swing + talkGesture, 0, 0);
      partObj.translateY(-0.2);
      partObj.updateMatrix();
      worldMat.multiplyMatrices(rootObj.matrix, partObj.matrix);
      leftArmRef.current?.setMatrixAt(i, worldMat);

      // Right Arm (waves when greeting player, gestures when chatting)
      partObj.position.set(0.31, 1.04 + idleBreath * 0.5, 0);
      partObj.rotation.set(
        isGreetingPlayer ? 0 : -swing - talkGesture * 0.8,
        0,
        waveAngle
      );
      partObj.translateY(-0.2);
      partObj.updateMatrix();
      worldMat.multiplyMatrices(rootObj.matrix, partObj.matrix);
      rightArmRef.current?.setMatrixAt(i, worldMat);

      // Left Leg (hip pivot at y=0.54 -> soles at y=0.000)
      partObj.position.set(-0.12, 0.54, 0);
      partObj.rotation.set(-swing, 0, 0);
      partObj.translateY(-0.27);
      partObj.updateMatrix();
      worldMat.multiplyMatrices(rootObj.matrix, partObj.matrix);
      leftLegRef.current?.setMatrixAt(i, worldMat);

      // Right Leg (hip pivot at y=0.54 -> soles at y=0.000)
      partObj.position.set(0.12, 0.54, 0);
      partObj.rotation.set(swing, 0, 0);
      partObj.translateY(-0.27);
      partObj.updateMatrix();
      worldMat.multiplyMatrices(rootObj.matrix, partObj.matrix);
      rightLegRef.current?.setMatrixAt(i, worldMat);
    }

    store.activeCrowdCount.value = activeCount;

    [headRef, hairRef, torsoRef, backpackRef, leftArmRef, rightArmRef, leftLegRef, rightLegRef].forEach(
      (ref) => {
        if (ref.current) ref.current.instanceMatrix.needsUpdate = true;
      }
    );
  });

  return (
    <group name="campus-autonomous-crowd">
      <instancedMesh ref={headRef} args={[undefined, undefined, CROWD_COUNT]} frustumCulled={false} castShadow>
        <boxGeometry args={[0.36, 0.36, 0.36]} />
        <meshStandardMaterial roughness={0.7} />
      </instancedMesh>
      <instancedMesh ref={hairRef} args={[undefined, undefined, CROWD_COUNT]} frustumCulled={false}>
        <boxGeometry args={[0.39, 0.14, 0.39]} />
        <meshStandardMaterial roughness={0.8} />
      </instancedMesh>
      <instancedMesh ref={torsoRef} args={[undefined, undefined, CROWD_COUNT]} frustumCulled={false} castShadow>
        <boxGeometry args={[0.46, 0.56, 0.26]} />
        <meshStandardMaterial roughness={0.6} />
      </instancedMesh>
      <instancedMesh ref={backpackRef} args={[undefined, undefined, CROWD_COUNT]} frustumCulled={false}>
        <boxGeometry args={[0.34, 0.42, 0.14]} />
        <meshStandardMaterial roughness={0.75} />
      </instancedMesh>
      <instancedMesh ref={leftArmRef} args={[undefined, undefined, CROWD_COUNT]} frustumCulled={false}>
        <boxGeometry args={[0.14, 0.48, 0.14]} />
        <meshStandardMaterial roughness={0.65} />
      </instancedMesh>
      <instancedMesh ref={rightArmRef} args={[undefined, undefined, CROWD_COUNT]} frustumCulled={false}>
        <boxGeometry args={[0.14, 0.48, 0.14]} />
        <meshStandardMaterial roughness={0.65} />
      </instancedMesh>
      <instancedMesh ref={leftLegRef} args={[undefined, undefined, CROWD_COUNT]} frustumCulled={false} castShadow>
        <boxGeometry args={[0.18, 0.54, 0.18]} />
        <meshStandardMaterial roughness={0.8} />
      </instancedMesh>
      <instancedMesh ref={rightLegRef} args={[undefined, undefined, CROWD_COUNT]} frustumCulled={false} castShadow>
        <boxGeometry args={[0.18, 0.54, 0.18]} />
        <meshStandardMaterial roughness={0.8} />
      </instancedMesh>
    </group>
  );
}
