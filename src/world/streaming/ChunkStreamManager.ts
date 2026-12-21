/**
 * GTA San Andreas-Style Proximity Chunk Stream Manager
 *
 * Keeps only nearby 3D world chunks, landmarks, and props active around the player
 * while smoothly culling distant chunks beyond the fog horizon using hysteresis
 * (unloadRadius > loadRadius) to prevent boundary pop-in/flicker.
 *
 * Zero per-frame heap allocations inside update().
 */

import * as THREE from 'three';

export interface WorldChunkEntry {
  id: string;
  centerX: number;
  centerZ: number;
  /** Radius of the chunk's own geometry so large complexes stay visible until fully past the horizon */
  boundingRadius: number;
  /** Distance from player to chunk edge where the chunk activates */
  loadRadius: number;
  /** Distance from player to chunk edge where the chunk unloads (always > loadRadius for hysteresis) */
  unloadRadius: number;
  group: THREE.Object3D;
  /** Keep core landmarks (runway, ocean, terrain, active mission targets) always rendered */
  alwaysLoaded?: boolean;
  onActivate?: () => void;
  onDeactivate?: () => void;
}

interface InternalChunkRecord extends WorldChunkEntry {
  active: boolean;
  effectiveLoadSq: number;
  effectiveUnloadSq: number;
}

export class ChunkStreamManager {
  private readonly chunks: InternalChunkRecord[] = [];
  private enabled = true;
  private activeCount = 0;
  private baseRadiusScale = 1.0;
  private radiusScale = 1.0;

  constructor(options?: { enabled?: boolean; radiusScale?: number }) {
    if (options?.enabled !== undefined) this.enabled = options.enabled;
    if (options?.radiusScale !== undefined) {
      const clamped = Math.max(0.45, Math.min(2.5, options.radiusScale));
      this.baseRadiusScale = clamped;
      this.radiusScale = clamped;
    }
  }

  public registerChunk(entry: WorldChunkEntry): void {
    const loadR = Math.max(40, entry.loadRadius) * this.radiusScale + entry.boundingRadius;
    const unloadR = Math.max(entry.loadRadius + 45, entry.unloadRadius) * this.radiusScale + entry.boundingRadius;
    const record: InternalChunkRecord = {
      ...entry,
      active: true,
      effectiveLoadSq: loadR * loadR,
      effectiveUnloadSq: unloadR * unloadR,
    };
    this.chunks.push(record);
    this.activeCount += 1;
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) {
      let count = 0;
      for (let i = 0; i < this.chunks.length; i++) {
        const c = this.chunks[i];
        if (!c.active) {
          c.active = true;
          c.group.visible = true;
          c.onActivate?.();
        }
        count += 1;
      }
      this.activeCount = count;
    }
  }

  /**
   * Set the graphics-tier baseline radius scale (e.g. 1.25 High, 0.92 Medium, 0.52 Low 3D Lite).
   */
  public setBaseRadiusScale(scale: number): void {
    const clamped = Math.max(0.45, Math.min(1.6, scale));
    if (Math.abs(clamped - this.baseRadiusScale) < 0.02) return;
    this.baseRadiusScale = clamped;
    this.setRadiusScale(clamped);
  }

  /**
   * Dynamically scale streaming draw distance (e.g. expand slightly when flying high in Helicopter).
   */
  public setRadiusScale(scale: number): void {
    const clamped = Math.max(0.45, Math.min(2.4, scale));
    if (Math.abs(clamped - this.radiusScale) < 0.04) return;
    this.radiusScale = clamped;
    for (let i = 0; i < this.chunks.length; i++) {
      const c = this.chunks[i];
      const loadR = Math.max(40, c.loadRadius) * clamped + c.boundingRadius;
      const unloadR = Math.max(c.loadRadius + 45, c.unloadRadius) * clamped + c.boundingRadius;
      c.effectiveLoadSq = loadR * loadR;
      c.effectiveUnloadSq = unloadR * unloadR;
    }
  }

  /**
   * Call once per frame (or throttled every few frames) with the player's world X/Z position,
   * optional heading & speed for directional lookahead streaming.
   * Performs zero object allocations.
   */
  public update(
    playerX: number,
    playerZ: number,
    altitudeM = 0,
    headingRad = 0,
    speedMps = 0
  ): void {
    if (!this.enabled || this.chunks.length === 0) return;

    // Expand visibility envelope smoothly when airborne so high-altitude helicopter flights see the island clearly
    const altMultiplier = altitudeM > 14 ? Math.min(2.0, 1.0 + (altitudeM - 14) * 0.018) : 1.0;
    const desiredScale = this.baseRadiusScale * altMultiplier;
    this.setRadiusScale(desiredScale);

    // Directional lookahead lead along forward heading vector (-sin(heading), -cos(heading))
    const absSpeed = speedMps < 0 ? -speedMps : speedMps;
    const leadDist = absSpeed > 0.5 ? Math.min(125, absSpeed * 2.3) : 0;
    const lookX = playerX - Math.sin(headingRad) * leadDist;
    const lookZ = playerZ - Math.cos(headingRad) * leadDist;

    let active = 0;
    for (let i = 0; i < this.chunks.length; i++) {
      const c = this.chunks[i];
      if (c.alwaysLoaded) {
        if (!c.active) {
          c.active = true;
          c.group.visible = true;
          c.onActivate?.();
        }
        active += 1;
        continue;
      }

      const dx = c.centerX - playerX;
      const dz = c.centerZ - playerZ;
      const distSq = dx * dx + dz * dz;

      const ldx = c.centerX - lookX;
      const ldz = c.centerZ - lookZ;
      const lookDistSq = ldx * ldx + ldz * ldz;

      if (c.active) {
        if (distSq > c.effectiveUnloadSq && lookDistSq > c.effectiveUnloadSq) {
          c.active = false;
          c.group.visible = false;
          c.onDeactivate?.();
        } else {
          active += 1;
        }
      } else {
        if (distSq <= c.effectiveLoadSq || lookDistSq <= c.effectiveLoadSq) {
          c.active = true;
          c.group.visible = true;
          c.onActivate?.();
          active += 1;
        }
      }
    }
    this.activeCount = active;
  }

  public getActiveChunkCount(): number {
    return this.activeCount;
  }

  public getTotalChunkCount(): number {
    return this.chunks.length;
  }

  public clear(): void {
    this.chunks.length = 0;
    this.activeCount = 0;
  }
}
