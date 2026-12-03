let heightGrid: Float32Array | null = null;
let gridMin = -120;
let gridCell = 1.0;
let gridSize = 240;

export function setCampusHeightmap(
  grid: Float32Array,
  min: number,
  cell: number,
  size: number
) {
  heightGrid = grid;
  gridMin = min;
  gridCell = cell;
  gridSize = size;
}

/**
 * Returns the baked 3D campus surface elevation (Y) at world (x, z)
 * using bilinear interpolation over the heightmap baked from map.obj.
 */
export function getGroundHeight(x: number, z: number): number {
  if (!heightGrid) return 0;

  const fx = (x - gridMin) / gridCell - 0.5;
  const fz = (z - gridMin) / gridCell - 0.5;

  const x0 = Math.floor(fx);
  const z0 = Math.floor(fz);
  if (x0 < 0 || z0 < 0 || x0 >= gridSize - 1 || z0 >= gridSize - 1) {
    const cx = Math.max(0, Math.min(gridSize - 1, Math.round(fx)));
    const cz = Math.max(0, Math.min(gridSize - 1, Math.round(fz)));
    return heightGrid[cz * gridSize + cx] || 0;
  }

  const tx = fx - x0;
  const tz = fz - z0;

  const h00 = heightGrid[z0 * gridSize + x0];
  const h10 = heightGrid[z0 * gridSize + x0 + 1];
  const h01 = heightGrid[(z0 + 1) * gridSize + x0];
  const h11 = heightGrid[(z0 + 1) * gridSize + x0 + 1];

  const h0 = h00 + (h10 - h00) * tx;
  const h1 = h01 + (h11 - h01) * tx;
  return h0 + (h1 - h0) * tz;
}
