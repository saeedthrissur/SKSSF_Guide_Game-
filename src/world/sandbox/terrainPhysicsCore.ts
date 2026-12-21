/**
 * Active-Zone Sandspiel Earth & Water Cellular Physics Core
 *
 * Strictly active-zone only (28×28 grid, 1m cells -> 28m × 28m yard) so there is
 * zero background lag. Supports:
 *  - JCB digging (heightmap trench/pit deformation)
 *  - Dump truck unloading (soil mound accumulation + angle-of-repose avalanche)
 *  - Shallow water channel flow (flows downhill along dug trenches)
 */

export const SANDBOX_GRID_SIZE = 28;
export const SANDBOX_CELL_SIZE_M = 1.0;
export const SANDBOX_MIN_HEIGHT_M = -1.6;
export const SANDBOX_MAX_HEIGHT_M = 3.2;

export interface ActiveTerrainSnapshot {
  size: number;
  soil: Float32Array;
  water: Float32Array;
  dirty: boolean;
  totalDugVolume: number;
  totalDumpedVolume: number;
  totalWaterVolume: number;
}

export class ActiveZoneTerrainPhysics {
  public readonly size = SANDBOX_GRID_SIZE;
  public readonly soil: Float32Array;
  public readonly water: Float32Array;
  public dirty = true;
  public totalDugVolume = 0;
  public totalDumpedVolume = 0;
  public totalWaterVolume = 0;
  private settleFrames = 0;

  constructor() {
    const count = this.size * this.size;
    this.soil = new Float32Array(count);
    this.water = new Float32Array(count);
    this.reset();
  }

  private idx(gx: number, gz: number): number {
    return gz * this.size + gx;
  }

  public reset(): void {
    for (let gz = 0; gz < this.size; gz++) {
      for (let gx = 0; gx < this.size; gx++) {
        // Gentle starter mound on back-left & small starter drainage ditch along center-right
        const dxMound = gx - 7;
        const dzMound = gz - 7;
        const mound = Math.max(0, 1.35 - Math.hypot(dxMound, dzMound) * 0.24);
        const ditchMask = Math.abs(gx - 18) <= 2 && gz >= 6 && gz <= 22 ? -0.45 : 0;
        this.soil[this.idx(gx, gz)] = Math.max(
          SANDBOX_MIN_HEIGHT_M,
          Math.min(SANDBOX_MAX_HEIGHT_M, mound + ditchMask)
        );
        this.water[this.idx(gx, gz)] = ditchMask < 0 && gz <= 10 ? 0.35 : 0;
      }
    }
    this.totalDugVolume = 0;
    this.totalDumpedVolume = 0;
    this.totalWaterVolume = this.computeWaterTotal();
    this.dirty = true;
    this.settleFrames = 12;
  }

  private computeWaterTotal(): number {
    let sum = 0;
    for (let i = 0; i < this.water.length; i++) sum += this.water[i];
    return Math.round(sum * 10) / 10;
  }

  public digSoilAtLocal(lx: number, lz: number, radiusM = 2.6, depthM = 0.55): number {
    const cx = lx / SANDBOX_CELL_SIZE_M + this.size * 0.5;
    const cz = lz / SANDBOX_CELL_SIZE_M + this.size * 0.5;
    let moved = 0;
    for (let gz = 1; gz < this.size - 1; gz++) {
      for (let gx = 1; gx < this.size - 1; gx++) {
        const d = Math.hypot(gx - cx, gz - cz);
        if (d > radiusM) continue;
        const falloff = 1 - d / radiusM;
        const i = this.idx(gx, gz);
        const before = this.soil[i];
        const next = Math.max(SANDBOX_MIN_HEIGHT_M, before - depthM * falloff);
        this.soil[i] = next;
        moved += Math.max(0, before - next);
      }
    }
    if (moved > 0.001) {
      this.totalDugVolume = Math.round((this.totalDugVolume + moved) * 10) / 10;
      this.dirty = true;
      this.settleFrames = 16;
    }
    return moved;
  }

  public dumpSoilAtLocal(lx: number, lz: number, radiusM = 2.8, heightM = 0.65): number {
    const cx = lx / SANDBOX_CELL_SIZE_M + this.size * 0.5;
    const cz = lz / SANDBOX_CELL_SIZE_M + this.size * 0.5;
    let added = 0;
    for (let gz = 1; gz < this.size - 1; gz++) {
      for (let gx = 1; gx < this.size - 1; gx++) {
        const d = Math.hypot(gx - cx, gz - cz);
        if (d > radiusM) continue;
        const falloff = (1 - d / radiusM) * (1 - d / radiusM * 0.35);
        const i = this.idx(gx, gz);
        const before = this.soil[i];
        const next = Math.min(SANDBOX_MAX_HEIGHT_M, before + heightM * falloff);
        this.soil[i] = next;
        added += Math.max(0, next - before);
      }
    }
    if (added > 0.001) {
      this.totalDumpedVolume = Math.round((this.totalDumpedVolume + added) * 10) / 10;
      this.dirty = true;
      this.settleFrames = 20;
    }
    return added;
  }

  public pourWaterAtLocal(lx: number, lz: number, radiusM = 2.2, depthM = 0.45): void {
    const cx = lx / SANDBOX_CELL_SIZE_M + this.size * 0.5;
    const cz = lz / SANDBOX_CELL_SIZE_M + this.size * 0.5;
    for (let gz = 1; gz < this.size - 1; gz++) {
      for (let gx = 1; gx < this.size - 1; gx++) {
        const d = Math.hypot(gx - cx, gz - cz);
        if (d > radiusM) continue;
        const falloff = 1 - d / radiusM;
        const i = this.idx(gx, gz);
        this.water[i] = Math.min(1.6, this.water[i] + depthM * falloff);
      }
    }
    this.totalWaterVolume = this.computeWaterTotal();
    this.dirty = true;
    this.settleFrames = 32;
  }

  /**
   * Advances cellular avalanche (soil angle of repose) and shallow-water channel flow.
   * Automatically sleeps when settled so idle FPS remains untouched!
   */
  public step(dt: number): boolean {
    if (this.settleFrames <= 0) return false;
    this.settleFrames -= 1;

    const maxSoilSlope = 0.42;
    const soilRelax = Math.min(0.45, dt * 6.5);
    const waterFlow = Math.min(0.42, dt * 8.0);
    let anyMoved = false;

    for (let gz = 1; gz < this.size - 1; gz++) {
      for (let gx = 1; gx < this.size - 1; gx++) {
        const i = this.idx(gx, gz);
        const h = this.soil[i];
        const w = this.water[i];
        const nIdx = [i - 1, i + 1, i - this.size, i + this.size];

        // 1. Soil angle-of-repose slumping (prevents unrealistic vertical spikes)
        for (let n = 0; n < 4; n++) {
          const ni = nIdx[n];
          const diff = h - this.soil[ni];
          if (diff > maxSoilSlope) {
            const transfer = (diff - maxSoilSlope) * 0.2 * soilRelax;
            if (transfer > 0.002) {
              this.soil[i] -= transfer;
              this.soil[ni] += transfer;
              anyMoved = true;
            }
          }
        }

        // 2. Shallow-water downhill flow into trenches & dug pits
        if (w > 0.015) {
          const totalH = this.soil[i] + w;
          let lowestNi = -1;
          let lowestTotal = totalH;
          for (let n = 0; n < 4; n++) {
            const ni = nIdx[n];
            const nTotal = this.soil[ni] + this.water[ni];
            if (nTotal < lowestTotal - 0.025) {
              lowestTotal = nTotal;
              lowestNi = ni;
            }
          }
          if (lowestNi >= 0) {
            const flow = Math.min(w * 0.5, (totalH - lowestTotal) * waterFlow);
            if (flow > 0.003) {
              this.water[i] -= flow;
              this.water[lowestNi] += flow;
              anyMoved = true;
            }
          }
        }
      }
    }

    if (anyMoved) {
      this.dirty = true;
      this.totalWaterVolume = this.computeWaterTotal();
      if (this.settleFrames < 4) this.settleFrames = 4;
    }
    return anyMoved;
  }

  public getSnapshot(): ActiveTerrainSnapshot {
    return {
      size: this.size,
      soil: this.soil,
      water: this.water,
      dirty: this.dirty,
      totalDugVolume: this.totalDugVolume,
      totalDumpedVolume: this.totalDumpedVolume,
      totalWaterVolume: this.totalWaterVolume,
    };
  }
}
