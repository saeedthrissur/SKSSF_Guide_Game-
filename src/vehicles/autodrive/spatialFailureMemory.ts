/**
 * Anti-Loop & Memory Mechanisms:
 *  - SpatialFailureMemory: hashes grid cell + heading bucket + attempt counts + TTL
 *  - TempBlockedEdgeRegistry: temporary graph edge ban/inflation with TTL decay
 *  - BreadcrumbStack: last verified safe junction poses for reverse-trace / respawn
 *  - OscillationDampener: detects L-R-L steering thrashing & locks smoothed bias
 */

import type { EgoPose, TurnDirectionSign } from './types';

export interface SpatialFailureEntry {
  key: string;
  cellX: number;
  cellZ: number;
  headingBucket: number;
  attemptCount: number;
  weight: number;
  triedSignsMask: number; // bit 0 = right(-1), bit 1 = left(+1)
  lastBiasSign: TurnDirectionSign;
  firstTimestampMs: number;
  lastTimestampMs: number;
}

export class SpatialFailureMemory {
  private readonly entries = new Map<string, SpatialFailureEntry>();
  private readonly cellSizeM: number;
  private readonly ttlMs: number;

  constructor(cellSizeM = 4.0, ttlMs = 60_000) {
    this.cellSizeM = Math.max(1.0, cellSizeM);
    this.ttlMs = Math.max(1_000, ttlMs);
  }

  public computeKey(x: number, z: number, yawRad: number): {
    key: string;
    cellX: number;
    cellZ: number;
    headingBucket: number;
  } {
    const cellX = Math.floor(x / this.cellSizeM);
    const cellZ = Math.floor(z / this.cellSizeM);
    const normYaw = ((yawRad % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    const headingBucket = Math.floor((normYaw / (Math.PI * 2)) * 8) % 8; // 45-degree sectors
    return {
      key: `${cellX}:${cellZ}:${headingBucket}`,
      cellX,
      cellZ,
      headingBucket,
    };
  }

  public recordFailure(
    x: number,
    z: number,
    yawRad: number,
    triedSign: TurnDirectionSign,
    nowMs: number,
    weightDelta = 1.0
  ): SpatialFailureEntry {
    this.prune(nowMs);
    const h = this.computeKey(x, z, yawRad);
    const signBit = triedSign < 0 ? 1 : triedSign > 0 ? 2 : 0;
    const existing = this.entries.get(h.key);
    if (existing) {
      existing.attemptCount += 1;
      existing.weight += weightDelta;
      existing.triedSignsMask |= signBit;
      if (triedSign !== 0) existing.lastBiasSign = triedSign;
      existing.lastTimestampMs = nowMs;
      return existing;
    }
    const created: SpatialFailureEntry = {
      key: h.key,
      cellX: h.cellX,
      cellZ: h.cellZ,
      headingBucket: h.headingBucket,
      attemptCount: 1,
      weight: weightDelta,
      triedSignsMask: signBit,
      lastBiasSign: triedSign,
      firstTimestampMs: nowMs,
      lastTimestampMs: nowMs,
    };
    this.entries.set(h.key, created);
    return created;
  }

  public lookup(x: number, z: number, yawRad: number, nowMs: number): SpatialFailureEntry | null {
    this.prune(nowMs);
    const { key } = this.computeKey(x, z, yawRad);
    return this.entries.get(key) ?? null;
  }

  /** Returns the opposite bias sign that has not yet been exhausted in this failure cell. */
  public pickOppositeBias(
    x: number,
    z: number,
    yawRad: number,
    leftClear: boolean,
    rightClear: boolean,
    nowMs: number
  ): TurnDirectionSign {
    const entry = this.lookup(x, z, yawRad, nowMs);
    const triedRight = ((entry?.triedSignsMask ?? 0) & 1) !== 0;
    const triedLeft = ((entry?.triedSignsMask ?? 0) & 2) !== 0;
    const last = entry?.lastBiasSign ?? 0;

    if (last === 1 && rightClear && !triedRight) return -1;
    if (last === -1 && leftClear && !triedLeft) return 1;
    if (!triedLeft && leftClear) return 1;
    if (!triedRight && rightClear) return -1;
    if (last === 1 && rightClear) return -1;
    if (last === -1 && leftClear) return 1;
    return leftClear ? 1 : rightClear ? -1 : 0;
  }

  public getHeadingPenalty(x: number, z: number, yawRad: number, nowMs: number): number {
    const entry = this.lookup(x, z, yawRad, nowMs);
    if (!entry) return 0;
    const ageFrac = Math.max(0, 1 - (nowMs - entry.lastTimestampMs) / this.ttlMs);
    return entry.weight * ageFrac;
  }

  public prune(nowMs: number): void {
    for (const [k, entry] of this.entries) {
      if (nowMs - entry.lastTimestampMs > this.ttlMs) {
        this.entries.delete(k);
      }
    }
  }

  public size(): number {
    return this.entries.size;
  }

  public clear(): void {
    this.entries.clear();
  }
}

export interface TempBlockedEdge {
  edgeId: string;
  penaltyFactor: number; // Infinity = hard temp ban
  expiresAtMs: number;
  reason: string;
}

export class TempBlockedEdgeRegistry {
  private readonly blocked = new Map<string, TempBlockedEdge>();

  public markBlocked(
    edgeId: string,
    nowMs: number,
    ttlMs: number,
    reason: string,
    penaltyFactor = Infinity
  ): void {
    this.blocked.set(edgeId, {
      edgeId,
      penaltyFactor,
      expiresAtMs: nowMs + ttlMs,
      reason,
    });
  }

  public getPenaltyFactor(edgeId: string, nowMs: number): number {
    const rec = this.blocked.get(edgeId);
    if (!rec) return 1.0;
    if (nowMs >= rec.expiresAtMs) {
      this.blocked.delete(edgeId);
      return 1.0;
    }
    return rec.penaltyFactor;
  }

  public isHardBlocked(edgeId: string, nowMs: number): boolean {
    return !Number.isFinite(this.getPenaltyFactor(edgeId, nowMs));
  }

  public prune(nowMs: number): void {
    for (const [k, rec] of this.blocked) {
      if (nowMs >= rec.expiresAtMs) this.blocked.delete(k);
    }
  }

  public listActive(nowMs: number): TempBlockedEdge[] {
    this.prune(nowMs);
    return Array.from(this.blocked.values());
  }
}

export interface SafeBreadcrumb {
  pose: EgoPose;
  nodeId: string | null;
  edgeId: string | null;
  timestampMs: number;
}

export class BreadcrumbStack {
  private readonly items: SafeBreadcrumb[] = [];
  private readonly maxItems: number;
  private readonly minSpacingM: number;

  constructor(maxItems = 32, minSpacingM = 4.5) {
    this.maxItems = maxItems;
    this.minSpacingM = minSpacingM;
  }

  public pushIfSafe(pose: EgoPose, nodeId: string | null, edgeId: string | null, nowMs: number): void {
    const last = this.items[this.items.length - 1];
    if (last) {
      const dist = Math.hypot(pose.x - last.pose.x, pose.z - last.pose.z);
      if (dist < this.minSpacingM) return;
    }
    this.items.push({ pose: { ...pose }, nodeId, edgeId, timestampMs: nowMs });
    if (this.items.length > this.maxItems) {
      this.items.shift();
    }
  }

  public getLastSafe(): SafeBreadcrumb | null {
    return this.items.length > 0 ? this.items[this.items.length - 1] : null;
  }

  public popLastSafe(): SafeBreadcrumb | null {
    return this.items.pop() ?? null;
  }

  public snapshot(): ReadonlyArray<SafeBreadcrumb> {
    return this.items;
  }
}

export class OscillationDampener {
  private readonly signHistory: number[] = [];
  private readonly windowSize: number;
  private readonly flipTrigger: number;
  private readonly lockDurationMs: number;
  private lockedBiasSign: TurnDirectionSign = 0;
  private lockUntilMs = 0;

  constructor(windowSize = 12, flipTrigger = 4, lockDurationSec = 2.0) {
    this.windowSize = Math.max(4, windowSize);
    this.flipTrigger = Math.max(2, flipTrigger);
    this.lockDurationMs = lockDurationSec * 1000;
  }

  public update(steerRad: number, nowMs: number): {
    oscillating: boolean;
    lockedSign: TurnDirectionSign;
    smoothedSteerRad: number;
  } {
    const s = Math.abs(steerRad) < 0.04 ? 0 : steerRad > 0 ? 1 : -1;
    if (s !== 0) {
      this.signHistory.push(s);
      if (this.signHistory.length > this.windowSize) {
        this.signHistory.shift();
      }
    }

    let flips = 0;
    for (let i = 1; i < this.signHistory.length; i++) {
      if (this.signHistory[i] !== this.signHistory[i - 1]) flips += 1;
    }

    if (nowMs < this.lockUntilMs && this.lockedBiasSign !== 0) {
      // Lock steering to consistent smoothed sign so vehicle stops thrashing L-R-L
      const clampedMag = Math.min(Math.abs(steerRad), 0.35);
      return {
        oscillating: true,
        lockedSign: this.lockedBiasSign,
        smoothedSteerRad: this.lockedBiasSign * clampedMag,
      };
    }

    if (flips >= this.flipTrigger) {
      const avg = this.signHistory.reduce((acc, v) => acc + v, 0);
      this.lockedBiasSign = avg >= 0 ? 1 : -1;
      this.lockUntilMs = nowMs + this.lockDurationMs;
      this.signHistory.length = 0;
      return {
        oscillating: true,
        lockedSign: this.lockedBiasSign,
        smoothedSteerRad: this.lockedBiasSign * Math.min(Math.abs(steerRad), 0.32),
      };
    }

    this.lockedBiasSign = 0;
    return {
      oscillating: false,
      lockedSign: 0,
      smoothedSteerRad: steerRad,
    };
  }

  public reset(): void {
    this.signHistory.length = 0;
    this.lockedBiasSign = 0;
    this.lockUntilMs = 0;
  }
}
