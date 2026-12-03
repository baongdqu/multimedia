import { useEffect, useMemo } from 'react';
import { useLoader } from '@react-three/fiber';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import * as THREE from 'three';
import { MTLLoader } from 'three/examples/jsm/loaders/MTLLoader.js';
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { useGameStore } from '../../../store/useGameStore';
import { setCampusHeightmap } from '../../../utils/campusTerrain';

const TARGET_CAMPUS_SPAN = 220;
const MODEL_BASE_PATH = '/models/uit-imap-model-design/';
const WINDOW_MATERIAL_NAMES = new Set(['UIT_glasswindow_main', 'UIT_glasswindow_supporting']);

interface WallBox {
  x: number;
  z: number;
  halfW: number;
  halfD: number;
}

function bakeWallColliders(group: THREE.Group): WallBox[] {
  const GRID_MIN = -115;
  const CELL = 1.5;
  const GRID_SIZE = 154; // 154 * 1.5 = 231m (-115..116)
  const grid = new Uint8Array(GRID_SIZE * GRID_SIZE);

  const markPoint = (x: number, z: number) => {
    const gx = Math.floor((x - GRID_MIN) / CELL);
    const gz = Math.floor((z - GRID_MIN) / CELL);
    if (gx >= 0 && gx < GRID_SIZE && gz >= 0 && gz < GRID_SIZE) {
      grid[gz * GRID_SIZE + gx] = 1;
    }
  };

  const sampleSegment = (ax: number, az: number, bx: number, bz: number) => {
    const dist = Math.hypot(bx - ax, bz - az);
    const steps = Math.min(20, Math.max(1, Math.ceil(dist / 0.75)));
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      markPoint(ax + (bx - ax) * t, az + (bz - az) * t);
    }
  };

  const v0 = new THREE.Vector3();
  const v1 = new THREE.Vector3();
  const v2 = new THREE.Vector3();
  const e1 = new THREE.Vector3();
  const e2 = new THREE.Vector3();
  const normal = new THREE.Vector3();

  group.traverse((child) => {
    if (!(child as THREE.Mesh).isMesh) return;
    const pos = (child as THREE.Mesh).geometry.getAttribute('position');
    if (!pos) return;

    for (let i = 0; i + 2 < pos.count; i += 3) {
      v0.fromBufferAttribute(pos, i);
      v1.fromBufferAttribute(pos, i + 1);
      v2.fromBufferAttribute(pos, i + 2);

      const minY = Math.min(v0.y, v1.y, v2.y);
      const maxY = Math.max(v0.y, v1.y, v2.y);
      const minX = Math.min(v0.x, v1.x, v2.x);
      const maxX = Math.max(v0.x, v1.x, v2.x);
      const minZ = Math.min(v0.z, v1.z, v2.z);
      const maxZ = Math.max(v0.z, v1.z, v2.z);
      const horizSpan = Math.hypot(maxX - minX, maxZ - minZ);
      // Catch all solid building walls while skipping thin canopy poles (<0.85m) & overhead roofs (>1.2m)
      if (minY > 1.2 || maxY < 1.6 || maxY - minY < 0.9 || horizSpan < 0.85) continue;

      // Keep the open central breezeway / passage through Tòa C passable
      const triCx = (v0.x + v1.x + v2.x) / 3;
      const triCz = (v0.z + v1.z + v2.z) / 3;
      if (triCx >= -6 && triCx <= 10 && triCz >= 50 && triCz <= 74) continue;

      e1.subVectors(v1, v0);
      e2.subVectors(v2, v0);
      normal.crossVectors(e1, e2);
      const len = normal.length();
      if (len < 1e-6) continue;
      // Skip horizontal surfaces (ground, roads, roofs, terraces)
      if (Math.abs(normal.y / len) >= 0.7) continue;

      sampleSegment(v0.x, v0.z, v1.x, v1.z);
      sampleSegment(v1.x, v1.z, v2.x, v2.z);
      sampleSegment(v2.x, v2.z, v0.x, v0.z);
      markPoint((v0.x + v1.x + v2.x) / 3, (v0.z + v1.z + v2.z) / 3);
    }
  });

  // Merge contiguous occupied cells per row into horizontal wall strips
  const boxes: WallBox[] = [];
  for (let gz = 0; gz < GRID_SIZE; gz++) {
    let gx = 0;
    while (gx < GRID_SIZE) {
      if (grid[gz * GRID_SIZE + gx] === 0) {
        gx += 1;
        continue;
      }
      const startX = gx;
      while (gx < GRID_SIZE && grid[gz * GRID_SIZE + gx] === 1) {
        gx += 1;
      }
      const runLen = gx - startX;
      boxes.push({
        x: GRID_MIN + (startX + runLen * 0.5) * CELL,
        z: GRID_MIN + (gz + 0.5) * CELL,
        halfW: (runLen * CELL) * 0.5,
        halfD: CELL * 0.5,
      });
    }
  }

  return boxes;
}

function bakeTerrainHeightmap(group: THREE.Group): {
  grid: Float32Array;
  min: number;
  cell: number;
  size: number;
} {
  const MIN = -120;
  const CELL = 1.0;
  const SIZE = 240;
  const grid = new Float32Array(SIZE * SIZE);
  grid.fill(-999);

  const v0 = new THREE.Vector3();
  const v1 = new THREE.Vector3();
  const v2 = new THREE.Vector3();
  const e1 = new THREE.Vector3();
  const e2 = new THREE.Vector3();
  const normal = new THREE.Vector3();

  group.traverse((child) => {
    if (!(child as THREE.Mesh).isMesh) return;
    const pos = (child as THREE.Mesh).geometry.getAttribute('position');
    if (!pos) return;

    for (let i = 0; i + 2 < pos.count; i += 3) {
      v0.fromBufferAttribute(pos, i);
      v1.fromBufferAttribute(pos, i + 1);
      v2.fromBufferAttribute(pos, i + 2);

      const minY = Math.min(v0.y, v1.y, v2.y);
      const maxY = Math.max(v0.y, v1.y, v2.y);
      if (maxY > 1.65 || minY < -0.5) continue;

      e1.subVectors(v1, v0);
      e2.subVectors(v2, v0);
      normal.crossVectors(e1, e2);
      const len = normal.length();
      if (len < 1e-6) continue;
      if (Math.abs(normal.y / len) < 0.65) continue;

      const minX = Math.min(v0.x, v1.x, v2.x);
      const maxX = Math.max(v0.x, v1.x, v2.x);
      const minZ = Math.min(v0.z, v1.z, v2.z);
      const maxZ = Math.max(v0.z, v1.z, v2.z);

      const gx0 = Math.max(0, Math.floor((minX - MIN) / CELL));
      const gx1 = Math.min(SIZE - 1, Math.floor((maxX - MIN) / CELL));
      const gz0 = Math.max(0, Math.floor((minZ - MIN) / CELL));
      const gz1 = Math.min(SIZE - 1, Math.floor((maxZ - MIN) / CELL));

      const denom = (v1.z - v2.z) * (v0.x - v2.x) + (v2.x - v1.x) * (v0.z - v2.z);
      if (Math.abs(denom) < 1e-7) continue;

      for (let gz = gz0; gz <= gz1; gz++) {
        const cz = MIN + (gz + 0.5) * CELL;
        for (let gx = gx0; gx <= gx1; gx++) {
          const cx = MIN + (gx + 0.5) * CELL;
          const w0 = ((v1.z - v2.z) * (cx - v2.x) + (v2.x - v1.x) * (cz - v2.z)) / denom;
          const w1 = ((v2.z - v0.z) * (cx - v2.x) + (v0.x - v2.x) * (cz - v2.z)) / denom;
          const w2 = 1 - w0 - w1;
          if (w0 >= -0.05 && w1 >= -0.05 && w2 >= -0.05) {
            const y = Math.max(0, Math.min(1.65, w0 * v0.y + w1 * v1.y + w2 * v2.y));
            const idx = gz * SIZE + gx;
            if (y > grid[idx]) {
              grid[idx] = y;
            }
          }
        }
      }
    }
  });

  for (let i = 0; i < grid.length; i++) {
    if (grid[i] < 0) grid[i] = 0;
  }

  return { grid, min: MIN, cell: CELL, size: SIZE };
}

function sliceNonIndexedGeometry(
  source: THREE.BufferGeometry,
  start: number,
  count: number
): THREE.BufferGeometry {
  const sliced = new THREE.BufferGeometry();
  const posAttr = source.getAttribute('position');
  const normAttr = source.getAttribute('normal');
  const uvAttr = source.getAttribute('uv');

  const end = Math.min(start + count, posAttr.count);
  const actualCount = end - start;
  if (actualCount <= 0) return sliced;

  const posArray = new Float32Array(actualCount * 3);
  for (let i = 0; i < actualCount; i++) {
    const idx = start + i;
    posArray[i * 3] = posAttr.getX(idx);
    posArray[i * 3 + 1] = posAttr.getY(idx);
    posArray[i * 3 + 2] = posAttr.getZ(idx);
  }
  sliced.setAttribute('position', new THREE.BufferAttribute(posArray, 3));

  if (normAttr) {
    const normArray = new Float32Array(actualCount * 3);
    for (let i = 0; i < actualCount; i++) {
      const idx = start + i;
      normArray[i * 3] = normAttr.getX(idx);
      normArray[i * 3 + 1] = normAttr.getY(idx);
      normArray[i * 3 + 2] = normAttr.getZ(idx);
    }
    sliced.setAttribute('normal', new THREE.BufferAttribute(normArray, 3));
  }

  if (uvAttr) {
    const uvArray = new Float32Array(actualCount * 2);
    for (let i = 0; i < actualCount; i++) {
      const idx = start + i;
      uvArray[i * 2] = uvAttr.getX(idx);
      uvArray[i * 2 + 1] = uvAttr.getY(idx);
    }
    sliced.setAttribute('uv', new THREE.BufferAttribute(uvArray, 2));
  }

  return sliced;
}

function normalizeAttributesForMerge(
  geom: THREE.BufferGeometry,
  includeUv: boolean
): THREE.BufferGeometry | null {
  const posAttr = geom.getAttribute('position');
  if (!posAttr || posAttr.count === 0) return null;

  if (!geom.getAttribute('normal')) {
    geom.computeVertexNormals();
  }

  // Strip mismatched extra attributes so mergeGeometries succeeds uniformly
  for (const attrName of Object.keys(geom.attributes)) {
    if (attrName !== 'position' && attrName !== 'normal' && !(includeUv && attrName === 'uv')) {
      geom.deleteAttribute(attrName);
    }
  }

  if (includeUv && !geom.getAttribute('uv')) {
    geom.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(posAttr.count * 2), 2));
  }

  return geom;
}

export function UitImapModel() {
  const timeOfDay = useGameStore((s) => s.timeOfDay);
  const setCampusBounds = useGameStore((s) => s.setCampusBounds);
  const bumpTerrainVersion = useGameStore((s) => s.bumpTerrainVersion);

  const materials = useLoader(MTLLoader, `${MODEL_BASE_PATH}map.mtl`, (loader) => {
    loader.setResourcePath(MODEL_BASE_PATH);
  });

  const rawObj = useLoader(OBJLoader, `${MODEL_BASE_PATH}map.obj`, (loader) => {
    materials.preload();
    loader.setMaterials(materials);
  });

  const {
    mergedGroup,
    wallBoxes,
    heightmap,
    computedBounds,
    windowMaterials,
    uitSignMaterials,
    bollardMaterials,
  } = useMemo(() => {
    const clone = rawObj.clone(true);

    // Compute raw bounds to normalize scale, center X/Z, and ground min.y to 0
    const box = new THREE.Box3().setFromObject(clone);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const maxHorizontalSpan = Math.max(size.x, size.z, 0.001);
    const scaleFactor = TARGET_CAMPUS_SPAN / maxHorizontalSpan;

    clone.scale.setScalar(scaleFactor);
    clone.position.set(
      -center.x * scaleFactor,
      -box.min.y * scaleFactor,
      -center.z * scaleFactor
    );
    clone.updateMatrixWorld(true);

    const normalizedBox = new THREE.Box3().setFromObject(clone);
    const collectedWindowMats = new Set<THREE.MeshPhongMaterial | THREE.MeshStandardMaterial>();
    const collectedUitSignMats = new Set<THREE.MeshPhongMaterial | THREE.MeshStandardMaterial>();
    const collectedBollardMats = new Set<THREE.MeshPhongMaterial | THREE.MeshStandardMaterial>();
    const uitSignMatCache = new Map<
      THREE.Material,
      THREE.MeshPhongMaterial | THREE.MeshStandardMaterial
    >();
    const bollardMatCache = new Map<
      THREE.Material,
      THREE.MeshPhongMaterial | THREE.MeshStandardMaterial
    >();
    const materialBuckets = new Map<THREE.Material, THREE.BufferGeometry[]>();

    const BOLLARD_MAT_NAMES = new Set(['M00_Soft_Cloud', 'FrontColor', 'M03_Pewter_Shine']);
    const SIGN_MAT_NAMES = new Set([
      'UIT_azure',
      'UIT_main_blue',
      'M00_Soft_Cloud',
      'FrontColor',
      'D03_Lemon_Mist',
    ]);

    const MATERIAL_DEPTH_LAYER: Record<string, [number, number]> = {
      Color_E08: [8, 8],
      G02_Spring_Lime: [5, 5],
      M07_Charcoal_Gleam: [4, 4],
      M06_Steel_Smoke: [3.5, 3.5],
      M05_Graphite_Haze: [3, 3],
      _auto_1: [2.5, 2.5],
      M03_Pewter_Shine: [2, 2],
      UIT_azure: [-1, -2],
      B03_Apricot_Glow: [-2, -4],
      J05_Violet_Prism: [-3, -6],
      M00_Soft_Cloud: [-5, -10],
      FrontColor: [-5.5, -11],
    };
    const preparedMats = new Set<THREE.Material>();
    let materialOrder = 0;

    const prepareMaterial = (mat: THREE.Material) => {
      if (preparedMats.has(mat)) return;
      preparedMats.add(mat);

      mat.side = THREE.FrontSide;
      mat.polygonOffset = true;

      const explicitLayer = MATERIAL_DEPTH_LAYER[mat.name];
      if (explicitLayer) {
        mat.polygonOffsetFactor = explicitLayer[0];
        mat.polygonOffsetUnits = explicitLayer[1];
      } else {
        const step = ++materialOrder;
        mat.polygonOffsetFactor = -(0.5 + step * 0.25);
        mat.polygonOffsetUnits = -(1 + step * 0.5);
      }
      if ('roughness' in mat && typeof (mat as THREE.MeshStandardMaterial).roughness === 'number') {
        (mat as THREE.MeshStandardMaterial).roughness = Math.max(
          0.4,
          (mat as THREE.MeshStandardMaterial).roughness
        );
      }
      if (WINDOW_MATERIAL_NAMES.has(mat.name) && 'emissive' in mat) {
        collectedWindowMats.add(mat as THREE.MeshPhongMaterial | THREE.MeshStandardMaterial);
      }
      mat.needsUpdate = true;
    };

    const getClonedMat = (
      mat: THREE.Material,
      cache: Map<THREE.Material, THREE.MeshPhongMaterial | THREE.MeshStandardMaterial>,
      bucketSet: Set<THREE.MeshPhongMaterial | THREE.MeshStandardMaterial>
    ): THREE.Material => {
      const cached = cache.get(mat);
      if (cached) return cached;
      const cloned = mat.clone() as THREE.MeshPhongMaterial | THREE.MeshStandardMaterial;
      prepareMaterial(cloned);
      if ('emissive' in cloned) {
        bucketSet.add(cloned);
      }
      cache.set(mat, cloned);
      return cloned;
    };

    clone.traverse((child) => {
      if (!(child as THREE.Mesh).isMesh) return;
      const mesh = child as THREE.Mesh;
      if (!mesh.geometry || !mesh.geometry.getAttribute('position')) return;

      const baseGeom = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
      baseGeom.applyMatrix4(mesh.matrixWorld);
      if (!baseGeom.getAttribute('normal')) {
        baseGeom.computeVertexNormals();
      }

      // Strictly detect only the Tòa E plaza 8 bollard lamps and "UIT" 3D letters (excluding trees)
      baseGeom.computeBoundingBox();
      const bb = baseGeom.boundingBox;
      let isBollardMesh = false;
      let isUitSignMesh = false;
      if (bb) {
        const sx = bb.max.x - bb.min.x;
        const sy = bb.max.y - bb.min.y;
        const sz = bb.max.z - bb.min.z;
        const cx = (bb.min.x + bb.max.x) * 0.5;
        const cz = (bb.min.z + bb.max.z) * 0.5;
        const inPlaza = cx >= -70 && cx <= -40 && cz >= 4 && cz <= 36;
        if (inPlaza) {
          if (
            sx >= 0.15 &&
            sx <= 1.0 &&
            sy >= 0.15 &&
            sy <= 1.0 &&
            sz >= 0.15 &&
            sz <= 1.0 &&
            bb.max.y <= 2.2
          ) {
            isBollardMesh = true;
          } else if (bb.min.y >= 0.0 && bb.max.y <= 5.5 && sx < 12 && sz < 12 && sy >= 0.25) {
            isUitSignMesh = true;
          }
        }
      }

      const resolveMat = (origMat: THREE.Material): THREE.Material => {
        if (isBollardMesh && BOLLARD_MAT_NAMES.has(origMat.name)) {
          return getClonedMat(origMat, bollardMatCache, collectedBollardMats);
        }
        if (isUitSignMesh && SIGN_MAT_NAMES.has(origMat.name)) {
          return getClonedMat(origMat, uitSignMatCache, collectedUitSignMats);
        }
        prepareMaterial(origMat);
        return origMat;
      };

      if (Array.isArray(mesh.material)) {
        if (baseGeom.groups.length > 0) {
          for (const grp of baseGeom.groups) {
            const origMat = mesh.material[grp.materialIndex ?? 0] ?? mesh.material[0];
            if (!origMat) continue;
            const mat = resolveMat(origMat);
            const subGeom = sliceNonIndexedGeometry(baseGeom, grp.start, grp.count);
            if (!subGeom.getAttribute('position')) continue;
            const bucket = materialBuckets.get(mat) ?? [];
            bucket.push(subGeom);
            materialBuckets.set(mat, bucket);
          }
        } else if (mesh.material[0]) {
          const mat = resolveMat(mesh.material[0]);
          const bucket = materialBuckets.get(mat) ?? [];
          bucket.push(baseGeom);
          materialBuckets.set(mat, bucket);
        }
      } else if (mesh.material) {
        const mat = resolveMat(mesh.material);
        const bucket = materialBuckets.get(mat) ?? [];
        bucket.push(baseGeom);
        materialBuckets.set(mat, bucket);
      }
    });

    // Merge all geometries sharing the same material into a single draw call
    const group = new THREE.Group();
    group.name = 'uit-imap-merged';

    materialBuckets.forEach((geoms, mat) => {
      const hasTexture = Boolean((mat as THREE.MeshPhongMaterial).map);
      const readyGeoms: THREE.BufferGeometry[] = [];
      for (const g of geoms) {
        const normalized = normalizeAttributesForMerge(g, hasTexture);
        if (normalized) readyGeoms.push(normalized);
      }
      if (readyGeoms.length === 0) return;

      const merged = mergeGeometries(readyGeoms, false);
      if (!merged) return;

      merged.computeBoundingSphere();
      const mergedMesh = new THREE.Mesh(merged, mat);
      mergedMesh.castShadow = false;
      mergedMesh.receiveShadow = true;
      mergedMesh.frustumCulled = true;
      mergedMesh.matrixAutoUpdate = false;
      mergedMesh.updateMatrix();
      group.add(mergedMesh);
    });

    const wallBoxes = bakeWallColliders(group);
    const heightmap = bakeTerrainHeightmap(group);

    return {
      mergedGroup: group,
      wallBoxes,
      heightmap,
      computedBounds: {
        minX: normalizedBox.min.x,
        maxX: normalizedBox.max.x,
        minZ: normalizedBox.min.z,
        maxZ: normalizedBox.max.z,
      },
      windowMaterials: Array.from(collectedWindowMats),
      uitSignMaterials: Array.from(collectedUitSignMats),
      bollardMaterials: Array.from(collectedBollardMats),
    };
  }, [rawObj]);

  useEffect(() => {
    setCampusBounds(computedBounds);
    setCampusHeightmap(heightmap.grid, heightmap.min, heightmap.cell, heightmap.size);
    bumpTerrainVersion();
  }, [computedBounds, heightmap, setCampusBounds, bumpTerrainVersion]);

  useEffect(() => {
    const isNight = timeOfDay === 'night';
    const isSunset = timeOfDay === 'sunset';
    windowMaterials.forEach((mat) => {
      mat.emissive.set(isNight ? '#fef08a' : '#000000');
      if ('emissiveIntensity' in mat) {
        mat.emissiveIntensity = isNight ? 0.65 : 0;
      }
      mat.needsUpdate = true;
    });
    uitSignMaterials.forEach((mat) => {
      const glowColor = mat.name === 'D03_Lemon_Mist' ? '#fde047' : '#38bdf8';
      mat.emissive.set(isNight || isSunset ? glowColor : '#000000');
      if ('emissiveIntensity' in mat) {
        mat.emissiveIntensity = isNight ? 2.0 : isSunset ? 0.85 : 0;
      }
      mat.needsUpdate = true;
    });
    bollardMaterials.forEach((mat) => {
      mat.emissive.set(isNight || isSunset ? '#fef08a' : '#000000');
      if ('emissiveIntensity' in mat) {
        mat.emissiveIntensity = isNight ? 2.2 : isSunset ? 0.9 : 0;
      }
      mat.needsUpdate = true;
    });
  }, [timeOfDay, windowMaterials, uitSignMaterials, bollardMaterials]);

  return (
    <>
      <primitive object={mergedGroup} />
      <RigidBody type="fixed" name="uit-imap-wall-colliders">
        {wallBoxes.map((b, idx) => (
          <CuboidCollider
            key={idx}
            args={[b.halfW, 2.5, b.halfD]}
            position={[b.x, 2.5, b.z]}
          />
        ))}
      </RigidBody>
    </>
  );
}
