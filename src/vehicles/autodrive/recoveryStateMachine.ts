/**
 * Deterministic Escalating Recovery State Machine (CRITICAL)
 *
 * State Ladder:
 *   L0_NORMAL               -> Normal autonomous driving
 *   L1_YIELD_WAIT           -> Wait calmly for dynamic obstacle (optional horn in game); timeout -> L2
 *   L2_REVERSE_ATTEMPT_1    -> Safe rear-checked reverse for d1 / t1 toward best open sector -> forward retry
 *   L3_ALTERNATE_REVERSE_BIAS -> Opposite-bias wider reverse (d2 / t2) or 3-point turn away from recorded failure hash
 *   L4_REROUTE_SEARCH       -> Mark failed edge TEMP_BLOCKED (TTL), run alternate path search
 *   L5_SAFE_HOLD            -> Exhausted MAX_CYCLES: game respawn OR real-world park-brake/hazards/takeover
 */

import type {
  AutoDriveConfig,
  AutoDriveEvent,
  DiagnosticSnapshot,
  DriveGear,
  PerceptionFrame,
  RecoveryStateId,
  TurnDirectionSign,
} from './types';
import type {
  BreadcrumbStack,
  SpatialFailureMemory,
  TempBlockedEdgeRegistry,
} from './spatialFailureMemory';

export interface RecoveryOverrideCommand {
  overrideActive: boolean;
  gear: DriveGear;
  throttle: number;
  brake: number;
  steerAngleRad: number;
  parkingBrake: boolean;
  hazardsOn: boolean;
  hornOn: boolean;
  turnSignal: 'none' | 'left' | 'right';
  emergencyStop: boolean;
  requestReroute: boolean;
  snapshot?: DiagnosticSnapshot;
  reason: string | null;
}

export interface RecoveryStepInput {
  frame: PerceptionFrame;
  dtSec: number;
  intentActive: boolean;
  blockedAhead: boolean;
  dynamicObstacleAhead: boolean;
  oscillating: boolean;
  config: AutoDriveConfig;
  failureMemory: SpatialFailureMemory;
  blockedEdges: TempBlockedEdgeRegistry;
  breadcrumbs: BreadcrumbStack;
  onEvent: (ev: AutoDriveEvent) => void;
  onGameRespawn?: (pose: PerceptionFrame['ego']) => void;
}

export class RecoveryStateMachine {
  private state: RecoveryStateId = 'L0_NORMAL';
  private stateTimerSec = 0;
  private stuckTimerSec = 0;
  private reverseStartX = 0;
  private reverseStartZ = 0;
  private activeBiasSign: TurnDirectionSign = 0;
  private cycleCount = 0;
  private collisionTimestampsMs: number[] = [];
  private activeFailureCellKey = '';
  private postReverseCheckActive = false;
  private postReverseCheckTimerSec = 0;

  public getState(): RecoveryStateId {
    return this.state;
  }

  public getCycleCount(): number {
    return this.cycleCount;
  }

  public reset(): void {
    this.state = 'L0_NORMAL';
    this.stateTimerSec = 0;
    this.stuckTimerSec = 0;
    this.activeBiasSign = 0;
    this.cycleCount = 0;
    this.collisionTimestampsMs = [];
    this.activeFailureCellKey = '';
    this.postReverseCheckActive = false;
    this.postReverseCheckTimerSec = 0;
  }

  private transitionTo(
    next: RecoveryStateId,
    frame: PerceptionFrame,
    reason: string,
    onEvent: (ev: AutoDriveEvent) => void
  ): void {
    const prev = this.state;
    this.state = next;
    this.stateTimerSec = 0;
    if (next === 'L2_REVERSE_ATTEMPT_1' || next === 'L3_ALTERNATE_REVERSE_BIAS') {
      this.reverseStartX = frame.ego.x;
      this.reverseStartZ = frame.ego.z;
    }
    onEvent({
      type: 'recovery_transition',
      timestampMs: frame.timestampMs,
      state: next,
      message: `${prev} -> ${next} (${reason})`,
      metadata: {
        cycleCount: this.cycleCount,
        biasSign: this.activeBiasSign,
        edgeId: frame.nav.currentEdgeId,
      },
    });
  }

  private computeBestRearSideClearance(frame: PerceptionFrame): { leftClear: boolean; rightClear: boolean } {
    let leftBest = 0;
    let rightBest = 0;
    for (const s of frame.rearSectors) {
      if (s.blockedByHardHazard) continue;
      if (s.angleOffsetRad > 0.08) leftBest = Math.max(leftBest, s.freeDistanceM);
      if (s.angleOffsetRad < -0.08) rightBest = Math.max(rightBest, s.freeDistanceM);
    }
    if (frame.rearSectors.length === 0) {
      return { leftClear: frame.road.boundaries.leftOffsetM >= 1.5, rightClear: frame.road.boundaries.rightOffsetM >= 1.5 };
    }
    return { leftClear: leftBest >= 1.8, rightClear: rightBest >= 1.8 };
  }

  private computeSafeReverseActuation(
    frame: PerceptionFrame,
    config: AutoDriveConfig,
    steerBiasSign: TurnDirectionSign,
    targetReverseDistM: number,
    maxReverseTimeSec: number
  ): {
    done: boolean;
    rearUnsafe: boolean;
    throttle: number;
    brake: number;
    steerAngleRad: number;
  } {
    const traveled = Math.hypot(frame.ego.x - this.reverseStartX, frame.ego.z - this.reverseStartZ);
    const rearUnsafe = frame.rearMinClearanceM <= config.recovery.minRearClearanceM;

    if (rearUnsafe) {
      return {
        done: true,
        rearUnsafe: true,
        throttle: 0,
        brake: 0.9,
        steerAngleRad: 0,
      };
    }

    if (traveled >= targetReverseDistM || this.stateTimerSec >= maxReverseTimeSec) {
      return {
        done: true,
        rearUnsafe: false,
        throttle: 0,
        brake: 0.55,
        steerAngleRad: 0,
      };
    }

    // Reverse steering-lock reversal mapping: backing with negated wheel sign swings nose toward desired bias!
    const steerMag = Math.min(config.vehicle.maxSteerRad * 0.78, 0.48);
    const steerAngleRad = -steerBiasSign * steerMag;

    // Gentle speed regulation in reverse with slope rollback protection
    const revSpeed = Math.abs(Math.min(0, frame.kinematics.speedMs));
    const speedLimit = config.vehicle.maxReverseSpeedMs * 0.75;
    const uphillReverseDrag = frame.road.gradeSlopeRad < -0.05 ? 0.14 : 0;
    const throttle = revSpeed < speedLimit ? Math.min(0.65, 0.34 + uphillReverseDrag) : 0;
    const brake = revSpeed > speedLimit + 0.6 ? 0.4 : 0;

    return { done: false, rearUnsafe: false, throttle, brake, steerAngleRad };
  }

  public step(input: RecoveryStepInput): RecoveryOverrideCommand {
    const {
      frame,
      dtSec,
      intentActive,
      blockedAhead,
      dynamicObstacleAhead,
      oscillating,
      config,
      failureMemory,
      blockedEdges,
      breadcrumbs,
      onEvent,
      onGameRespawn,
    } = input;

    const dt = Math.max(0.005, Math.min(0.25, dtSec));
    this.stateTimerSec += dt;

    // Track collisions within sliding window W
    if (frame.kinematics.collisionDetected) {
      this.collisionTimestampsMs.push(frame.timestampMs);
    }
    const cutoffMs = frame.timestampMs - config.recovery.collisionWindowSec * 1000;
    this.collisionTimestampsMs = this.collisionTimestampsMs.filter((t) => t >= cutoffMs);
    const collisionBurst = this.collisionTimestampsMs.length >= config.recovery.collisionCountTrigger;

    // Post-reverse monitoring window: detect immediately if forward attempt hits SAME cell/zone again!
    if (this.state === 'L0_NORMAL' && this.postReverseCheckActive) {
      this.postReverseCheckTimerSec += dt;
      const curKey = failureMemory.computeKey(frame.ego.x, frame.ego.z, frame.ego.yawRad).key;
      const sameZoneHit =
        (blockedAhead && frame.kinematics.speedMs < config.recovery.stuckSpeedEpsMs + 0.3) ||
        frame.kinematics.collisionDetected ||
        curKey === this.activeFailureCellKey && blockedAhead;

      const repeatDebounceSec = Math.min(0.4, config.recovery.stuckDurationSec * 0.5);
      if (sameZoneHit && this.postReverseCheckTimerSec >= repeatDebounceSec) {
        this.postReverseCheckActive = false;
        this.collisionTimestampsMs.length = 0;
        this.cycleCount += 1;
        failureMemory.recordFailure(frame.ego.x, frame.ego.z, frame.ego.yawRad, this.activeBiasSign, frame.timestampMs, 1.5);
        const rearSides = this.computeBestRearSideClearance(frame);
        this.activeBiasSign = failureMemory.pickOppositeBias(
          frame.ego.x,
          frame.ego.z,
          frame.ego.yawRad,
          rearSides.leftClear,
          rearSides.rightClear,
          frame.timestampMs
        );
        if (this.cycleCount >= config.recovery.maxCyclesBeforeSafeHold) {
          this.transitionTo('L5_SAFE_HOLD', frame, 'max_recovery_cycles_exhausted', onEvent);
        } else {
          this.transitionTo('L3_ALTERNATE_REVERSE_BIAS', frame, 'repeat_hit_same_failure_zone', onEvent);
        }
      } else if (this.postReverseCheckTimerSec > 4.5 && frame.kinematics.speedMs > 1.2) {
        // Successfully escaped failure zone! Reset escalation cleanly.
        this.postReverseCheckActive = false;
        this.cycleCount = 0;
      }
    }

    // ---- L0_NORMAL ----
    if (this.state === 'L0_NORMAL') {
      const slowAndTrying =
        Math.abs(frame.kinematics.speedMs) < config.recovery.stuckSpeedEpsMs && intentActive;
      if (slowAndTrying) {
        this.stuckTimerSec += dt;
      } else {
        this.stuckTimerSec = Math.max(0, this.stuckTimerSec - dt * 1.5);
      }

      if (
        this.stuckTimerSec >= config.recovery.stuckDurationSec ||
        collisionBurst ||
        (oscillating && slowAndTrying)
      ) {
        this.stuckTimerSec = 0;
        this.collisionTimestampsMs.length = 0;
        this.activeFailureCellKey = failureMemory.computeKey(frame.ego.x, frame.ego.z, frame.ego.yawRad).key;

        if (dynamicObstacleAhead) {
          this.transitionTo('L1_YIELD_WAIT', frame, 'dynamic_obstacle_blocking', onEvent);
        } else {
          const rearSides = this.computeBestRearSideClearance(frame);
          this.activeBiasSign = failureMemory.pickOppositeBias(
            frame.ego.x,
            frame.ego.z,
            frame.ego.yawRad,
            rearSides.leftClear,
            rearSides.rightClear,
            frame.timestampMs
          );
          failureMemory.recordFailure(frame.ego.x, frame.ego.z, frame.ego.yawRad, this.activeBiasSign, frame.timestampMs, 1.0);
          this.transitionTo('L2_REVERSE_ATTEMPT_1', frame, 'static_stuck_or_collision_burst', onEvent);
        }
      } else {
        return {
          overrideActive: false,
          gear: 'D',
          throttle: 0,
          brake: 0,
          steerAngleRad: 0,
          parkingBrake: false,
          hazardsOn: false,
          hornOn: false,
          turnSignal: 'none',
          emergencyStop: false,
          requestReroute: false,
          reason: null,
        };
      }
    }

    // ---- L1_YIELD_WAIT ----
    if (this.state === 'L1_YIELD_WAIT') {
      if (!blockedAhead) {
        this.transitionTo('L0_NORMAL', frame, 'obstacle_cleared', onEvent);
        return {
          overrideActive: false,
          gear: 'D',
          throttle: 0,
          brake: 0,
          steerAngleRad: 0,
          parkingBrake: false,
          hazardsOn: false,
          hornOn: false,
          turnSignal: 'none',
          emergencyStop: false,
          requestReroute: false,
          reason: null,
        };
      }
      if (this.stateTimerSec >= config.recovery.yieldWaitTimeoutSec) {
        const rearSides = this.computeBestRearSideClearance(frame);
        this.activeBiasSign = failureMemory.pickOppositeBias(
          frame.ego.x,
          frame.ego.z,
          frame.ego.yawRad,
          rearSides.leftClear,
          rearSides.rightClear,
          frame.timestampMs
        );
        failureMemory.recordFailure(frame.ego.x, frame.ego.z, frame.ego.yawRad, this.activeBiasSign, frame.timestampMs, 1.0);
        this.transitionTo('L2_REVERSE_ATTEMPT_1', frame, 'yield_wait_timeout', onEvent);
      } else {
        return {
          overrideActive: true,
          gear: 'D',
          throttle: 0,
          brake: 0.65,
          steerAngleRad: 0,
          parkingBrake: false,
          hazardsOn: false,
          hornOn: config.allowHornSignal && this.stateTimerSec > 1.2 && this.stateTimerSec < 1.8,
          turnSignal: 'none',
          emergencyStop: false,
          requestReroute: false,
          reason: 'waiting_for_dynamic_obstacle',
        };
      }
    }

    // ---- L2_REVERSE_ATTEMPT_1 ----
    if (this.state === 'L2_REVERSE_ATTEMPT_1') {
      const rev = this.computeSafeReverseActuation(
        frame,
        config,
        this.activeBiasSign,
        config.recovery.reverseDist1M,
        config.recovery.reverseTime1Sec
      );
      if (rev.rearUnsafe) {
        // Rear blocked immediately — escalate directly to reroute search!
        this.cycleCount += 1;
        this.transitionTo('L4_REROUTE_SEARCH', frame, 'rear_blocked_during_L2', onEvent);
      } else if (rev.done) {
        this.postReverseCheckActive = true;
        this.postReverseCheckTimerSec = 0;
        this.transitionTo('L0_NORMAL', frame, 'L2_reverse_complete_retry_forward', onEvent);
        return {
          overrideActive: true,
          gear: 'D',
          throttle: 0.25,
          brake: 0,
          steerAngleRad: this.activeBiasSign * Math.min(config.vehicle.maxSteerRad * 0.7, 0.45),
          parkingBrake: false,
          hazardsOn: true,
          hornOn: false,
          turnSignal: this.activeBiasSign > 0 ? 'left' : this.activeBiasSign < 0 ? 'right' : 'none',
          emergencyStop: false,
          requestReroute: false,
          reason: 'L2_forward_exit_bias',
        };
      } else {
        return {
          overrideActive: true,
          gear: 'R',
          throttle: rev.throttle,
          brake: rev.brake,
          steerAngleRad: rev.steerAngleRad,
          parkingBrake: false,
          hazardsOn: true,
          hornOn: false,
          turnSignal: this.activeBiasSign > 0 ? 'left' : this.activeBiasSign < 0 ? 'right' : 'none',
          emergencyStop: false,
          requestReroute: false,
          reason: 'L2_safe_reverse_corridor',
        };
      }
    }

    // ---- L3_ALTERNATE_REVERSE_BIAS ----
    if (this.state === 'L3_ALTERNATE_REVERSE_BIAS') {
      const rev = this.computeSafeReverseActuation(
        frame,
        config,
        this.activeBiasSign,
        config.recovery.reverseDist2M,
        config.recovery.reverseTime2Sec
      );
      if (rev.rearUnsafe) {
        this.transitionTo('L4_REROUTE_SEARCH', frame, 'rear_blocked_during_L3', onEvent);
      } else if (rev.done) {
        // After wider opposite-bias reverse, escalate straight to L4 reroute so we NEVER repeat the same bad edge!
        this.transitionTo('L4_REROUTE_SEARCH', frame, 'L3_complete_marking_edge_blocked', onEvent);
      } else {
        return {
          overrideActive: true,
          gear: 'R',
          throttle: rev.throttle,
          brake: rev.brake,
          steerAngleRad: rev.steerAngleRad,
          parkingBrake: false,
          hazardsOn: true,
          hornOn: false,
          turnSignal: this.activeBiasSign > 0 ? 'left' : this.activeBiasSign < 0 ? 'right' : 'none',
          emergencyStop: false,
          requestReroute: false,
          reason: 'L3_opposite_bias_wide_reverse',
        };
      }
    }

    // ---- L4_REROUTE_SEARCH ----
    if (this.state === 'L4_REROUTE_SEARCH') {
      if (frame.nav.currentEdgeId) {
        blockedEdges.markBlocked(
          frame.nav.currentEdgeId,
          frame.timestampMs,
          config.recovery.tempBlockEdgeTtlMs,
          'L4_escalation_temp_block',
          Infinity
        );
        onEvent({
          type: 'edge_temp_blocked',
          timestampMs: frame.timestampMs,
          state: this.state,
          message: `Marked edge ${frame.nav.currentEdgeId} TEMP_BLOCKED`,
          metadata: { edgeId: frame.nav.currentEdgeId, ttlMs: config.recovery.tempBlockEdgeTtlMs },
        });
      }

      if (this.cycleCount >= config.recovery.maxCyclesBeforeSafeHold) {
        this.transitionTo('L5_SAFE_HOLD', frame, 'all_reroute_cycles_exhausted', onEvent);
      } else {
        onEvent({
          type: 'reroute_triggered',
          timestampMs: frame.timestampMs,
          state: this.state,
          message: 'Executing alternate path search avoiding TEMP_BLOCKED corridors',
          metadata: { cycleCount: this.cycleCount },
        });
        this.postReverseCheckActive = true;
        this.postReverseCheckTimerSec = 0;
        this.transitionTo('L0_NORMAL', frame, 'L4_reroute_dispatched', onEvent);
        return {
          overrideActive: true,
          gear: 'D',
          throttle: 0.22,
          brake: 0,
          steerAngleRad: this.activeBiasSign * Math.min(config.vehicle.maxSteerRad * 0.65, 0.42),
          parkingBrake: false,
          hazardsOn: true,
          hornOn: false,
          turnSignal: this.activeBiasSign > 0 ? 'left' : this.activeBiasSign < 0 ? 'right' : 'none',
          emergencyStop: false,
          requestReroute: true,
          reason: 'L4_reroute_new_corridor',
        };
      }
    }

    // ---- L5_SAFE_HOLD / RECOVERY_FAILED ----
    const snapshot: DiagnosticSnapshot = {
      timestampMs: frame.timestampMs,
      profile: config.profile,
      recoveryState: 'L5_SAFE_HOLD',
      cycleCount: this.cycleCount,
      activeEdgeId: frame.nav.currentEdgeId,
      ego: { ...frame.ego },
      speedMs: frame.kinematics.speedMs,
      reason: 'recovery_cycles_exhausted_safe_hold',
      frameAgeMs: frame.health.frameAgeMs,
      failureCellKey: this.activeFailureCellKey,
    };

    if (config.allowGameRespawn && onGameRespawn) {
      const safe = breadcrumbs.getLastSafe();
      if (safe) {
        onEvent({
          type: 'game_respawn_request',
          timestampMs: frame.timestampMs,
          state: 'L5_SAFE_HOLD',
          message: 'Game AI fallback: respawning cleanly at last safe breadcrumb',
        });
        onGameRespawn(safe.pose);
        this.reset();
      }
    } else {
      onEvent({
        type: 'safe_hold_takeover',
        timestampMs: frame.timestampMs,
        state: 'L5_SAFE_HOLD',
        message: 'Real-World fail-safe: parking brake + hazards + zero torque + takeover requested',
        metadata: { cell: snapshot.failureCellKey, cycles: snapshot.cycleCount },
      });
    }

    return {
      overrideActive: true,
      gear: 'P',
      throttle: 0,
      brake: 1.0,
      steerAngleRad: 0,
      parkingBrake: true,
      hazardsOn: true,
      hornOn: false,
      turnSignal: 'none',
      emergencyStop: true,
      requestReroute: false,
      snapshot,
      reason: 'L5_safe_hold_parking_brake_engaged',
    };
  }
}
