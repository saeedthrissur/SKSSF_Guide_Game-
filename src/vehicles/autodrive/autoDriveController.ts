/**
 * AutoDriveController — Complete Autonomous Driving Orchestrator.
 *
 * Unifies:
 *   - Hardware/Engine Abstraction Layer (HalAdapter)
 *   - Watchdog heartbeat & stale perception fail-safe
 *   - Driving rules, right-of-way, geofence & overtake safety engine
 *   - Breadcrumb safe-pose tracking & anti-loop spatial failure memory
 *   - Multi-strategy A* path planner & frontier sector fallback
 *   - Blended Pure Pursuit + Stanley lateral controller
 *   - Curvature / TTC / jerk-limited / grade-compensated longitudinal controller
 *   - Escalating RecoveryStateMachine (L0_NORMAL -> L5_SAFE_HOLD)
 */

import type {
  ActuatorCommand,
  AutoDriveConfig,
  AutoDriveEvent,
  AutoDriveStepResult,
  HalAdapter,
  NavGraph,
  PerceptionFrame,
  RecoveryStateId,
} from './types';
import { evaluateDrivingRules } from './rulesEngine';
import { LongitudinalController } from './longitudinalController';
import { LateralController } from './lateralController';
import { MultiStrategyPathPlanner, type RoutePlanResult } from './pathPlanner';
import { RecoveryStateMachine } from './recoveryStateMachine';
import {
  BreadcrumbStack,
  SpatialFailureMemory,
  TempBlockedEdgeRegistry,
} from './spatialFailureMemory';

export class AutoDriveController {
  private readonly hal: HalAdapter;
  private config: AutoDriveConfig;
  private navGraph: NavGraph | null;

  private readonly longitudinal = new LongitudinalController();
  private readonly lateral: LateralController;
  private readonly planner = new MultiStrategyPathPlanner();
  private readonly recovery = new RecoveryStateMachine();
  private readonly failureMemory: SpatialFailureMemory;
  private readonly blockedEdges = new TempBlockedEdgeRegistry();
  private readonly breadcrumbs = new BreadcrumbStack();

  private lastValidHeartbeatMs: number | null = null;
  private lastStepTimestampMs: number | null = null;
  private lastPlannedRoute: RoutePlanResult | null = null;
  private lastCommand: ActuatorCommand | null = null;

  constructor(hal: HalAdapter, config: AutoDriveConfig, navGraph?: NavGraph | null) {
    this.hal = hal;
    this.config = config;
    this.navGraph = navGraph ?? null;
    this.lateral = new LateralController(config);
    this.failureMemory = new SpatialFailureMemory(
      config.recovery.failureCellSizeM,
      config.recovery.failureMemoryTtlMs
    );
  }

  public getConfig(): AutoDriveConfig {
    return this.config;
  }

  public setConfig(next: AutoDriveConfig): void {
    this.config = next;
  }

  public setNavGraph(graph: NavGraph | null): void {
    this.navGraph = graph;
  }

  public getRecoveryState(): RecoveryStateId {
    return this.recovery.getState();
  }

  public getLastRoutePlan(): RoutePlanResult | null {
    return this.lastPlannedRoute;
  }

  public getLastCommand(): ActuatorCommand | null {
    return this.lastCommand;
  }

  public getFailureMemory(): SpatialFailureMemory {
    return this.failureMemory;
  }

  public getBlockedEdgeRegistry(): TempBlockedEdgeRegistry {
    return this.blockedEdges;
  }

  public getBreadcrumbs(): BreadcrumbStack {
    return this.breadcrumbs;
  }

  public getPlanner(): MultiStrategyPathPlanner {
    return this.planner;
  }

  public reset(): void {
    this.longitudinal.reset();
    this.lateral.reset();
    this.recovery.reset();
    this.failureMemory.clear();
    this.lastValidHeartbeatMs = null;
    this.lastStepTimestampMs = null;
    this.lastPlannedRoute = null;
    this.lastCommand = null;
  }

  private emit(event: AutoDriveEvent): void {
    this.hal.emitEvent(event);
  }

  /** Pulls one perception frame from the HAL, computes actuation, and applies it. */
  public runOnce(dtSecOverride?: number): AutoDriveStepResult {
    const frame = this.hal.readPerception();
    const nowMs = this.hal.getClockMs();
    const dtSec =
      dtSecOverride ??
      (this.lastStepTimestampMs === null
        ? 0.05
        : Math.max(0.005, Math.min(0.25, (nowMs - this.lastStepTimestampMs) / 1000)));
    return this.step(frame, dtSec, nowMs);
  }

  /** Pure stepping entry-point for deterministic testing & custom simulation loops. */
  public step(
    rawFrame: PerceptionFrame,
    dtSec: number,
    clockMs?: number
  ): AutoDriveStepResult {
    const dt = Math.max(0.005, Math.min(0.25, dtSec));
    const nowMs = clockMs ?? rawFrame.timestampMs;
    this.lastStepTimestampMs = nowMs;

    // 1) Watchdog heartbeat timeout enforcement
    let frame = rawFrame;
    if (frame.health.heartbeatOk && frame.health.frameAgeMs <= this.config.safety.maxFrameAgeMs) {
      this.lastValidHeartbeatMs = nowMs;
    } else if (
      this.lastValidHeartbeatMs !== null &&
      nowMs - this.lastValidHeartbeatMs > this.config.safety.watchdogTimeoutMs
    ) {
      frame = {
        ...frame,
        health: { ...frame.health, heartbeatOk: false },
      };
    }

    // 2) Evaluate driving rules, right-of-way, geofence, sensor health & overtake safety
    const rules = evaluateDrivingRules(frame, this.config);

    if (rules.geofenceViolated) {
      this.emit({
        type: 'geofence_violation',
        timestampMs: nowMs,
        state: this.recovery.getState(),
        message: 'Hard geofence breached — emergency halt commanded',
        metadata: { distToEdgeM: frame.geofenceDistToEdgeM ?? null },
      });
    } else if (rules.emergencyStop) {
      this.emit({
        type: 'emergency_stop',
        timestampMs: nowMs,
        state: this.recovery.getState(),
        message: rules.yieldReason ?? 'emergency_stop',
      });
    } else if (rules.sensorDegraded) {
      this.emit({
        type: 'sensor_degraded',
        timestampMs: nowMs,
        state: this.recovery.getState(),
        message: rules.warnings[0] ?? 'sensor_degraded',
        metadata: {
          frameAgeMs: frame.health.frameAgeMs,
          gpsValid: frame.health.gpsValid,
          navConfidence: frame.nav.navConfidence,
        },
      });
    }

    // 3) Immediate watchdog / geofence hard safety override (never bypassed by recovery)
    if (rules.yieldReason === 'watchdog_heartbeat_timeout' || rules.geofenceViolated) {
      const safeCmd: ActuatorCommand = {
        timestampMs: nowMs,
        throttle: 0,
        brake: 1.0,
        steerAngleRad: 0,
        gear: 'P',
        parkingBrake: true,
        hazardsOn: true,
        hornOn: false,
        turnSignal: 'none',
        emergencyStop: true,
        targetSpeedMs: 0,
        recoveryState: this.recovery.getState(),
        activeStrategy: rules.yieldReason ?? 'hard_safety_stop',
        diagnosticReason: rules.yieldReason,
      };
      this.lastCommand = safeCmd;
      this.hal.applyCommand(safeCmd);
      return {
        command: safeCmd,
        recoveryState: this.recovery.getState(),
        targetSpeedMs: 0,
        degradedMode: true,
      };
    }

    // 4) Record verified safe breadcrumbs for backtrack / game respawn
    const centerHazardAhead = frame.frontSectors.some(
      (s) => Math.abs(s.angleOffsetRad) < 0.3 && s.blockedByHardHazard && s.freeDistanceM < 2.0
    );
    if (
      this.recovery.getState() === 'L0_NORMAL' &&
      !rules.mustStop &&
      !rules.sensorDegraded &&
      !centerHazardAhead &&
      !frame.kinematics.collisionDetected &&
      !frame.road.isDeadEnd &&
      frame.nav.navConfidence >= 0.5 &&
      frame.health.gpsValid
    ) {
      this.breadcrumbs.pushIfSafe(
        frame.ego,
        frame.nav.currentNodeId,
        frame.nav.currentEdgeId,
        nowMs
      );
    }

    // 5) Compute frontier / local corridor fallback heading from occupancy sectors
    const frontier = this.planner.pickBestFrontierHeading(
      frame.frontSectors,
      frame.ego.x,
      frame.ego.z,
      frame.ego.yawRad,
      this.failureMemory,
      nowMs
    );

    // 6) Longitudinal & Lateral control computation
    const creepRequested =
      rules.sensorDegraded ||
      frame.road.isAmbiguousIntersection ||
      frame.nav.navConfidence < this.config.safety.offRoadConfidenceThreshold;

    const longOut = this.longitudinal.compute(
      frame,
      rules,
      this.config,
      dt,
      creepRequested
    );

    const latOut = this.lateral.compute(
      frame,
      this.config,
      dt,
      frontier?.angleOffsetRad ?? null
    );

    const dynamicObstacleAhead = Boolean(
      longOut.blockingObstacle?.isDynamic &&
        longOut.nearestFrontClearanceM <= this.config.safety.minStaticClearanceM + 6.0
    );

    // Forward intent remains true when blocked unexpectedly by a wall/obstacle so stuck detection fires
    const intentActive =
      !rules.mustStop &&
      (frame.nav.remainingDistanceM > 1.0 || longOut.blockedAhead || longOut.targetSpeedMs > 0.25);

    // 7) Run escalating RecoveryStateMachine
    const override = this.recovery.step({
      frame,
      dtSec: dt,
      intentActive,
      blockedAhead: longOut.blockedAhead,
      dynamicObstacleAhead,
      oscillating: latOut.oscillating,
      config: this.config,
      failureMemory: this.failureMemory,
      blockedEdges: this.blockedEdges,
      breadcrumbs: this.breadcrumbs,
      onEvent: (ev) => this.emit(ev),
      onGameRespawn: this.hal.requestRespawnAtBreadcrumb
        ? (pose) => this.hal.requestRespawnAtBreadcrumb!(pose)
        : undefined,
    });

    // 8) Dispatch multi-strategy reroute when L4 requests it
    if (
      override.requestReroute &&
      this.navGraph &&
      frame.nav.currentNodeId &&
      frame.nav.goalNodeId
    ) {
      this.lastPlannedRoute = this.planner.planRoute(
        this.navGraph,
        frame.nav.currentNodeId,
        frame.nav.goalNodeId,
        this.blockedEdges,
        this.breadcrumbs,
        nowMs,
        frame.nav.currentEdgeId
      );
    }

    // 9) Merge nominal control + recovery override into final ActuatorCommand
    const turnSignal: ActuatorCommand['turnSignal'] = override.overrideActive
      ? override.turnSignal
      : latOut.steerAngleRad > 0.16
        ? 'left'
        : latOut.steerAngleRad < -0.16
          ? 'right'
          : 'none';

    const command: ActuatorCommand = {
      timestampMs: nowMs,
      throttle: override.overrideActive ? override.throttle : longOut.throttle,
      brake: override.overrideActive ? override.brake : longOut.brake,
      steerAngleRad: override.overrideActive ? override.steerAngleRad : latOut.steerAngleRad,
      gear: override.overrideActive ? override.gear : 'D',
      parkingBrake: override.overrideActive ? override.parkingBrake : false,
      hazardsOn: override.overrideActive ? override.hazardsOn : false,
      hornOn: override.overrideActive ? override.hornOn : false,
      turnSignal,
      emergencyStop: override.overrideActive
        ? override.emergencyStop
        : longOut.emergencyBrake,
      targetSpeedMs: override.overrideActive ? 0 : longOut.targetSpeedMs,
      recoveryState: this.recovery.getState(),
      activeStrategy: override.overrideActive
        ? override.reason ?? this.recovery.getState()
        : latOut.usedFrontierFallback
          ? `${longOut.strategy}+${latOut.strategy}`
          : longOut.strategy,
      diagnosticReason:
        override.reason ??
        rules.yieldReason ??
        (rules.warnings.length > 0 ? rules.warnings[0] : null),
    };

    this.lastCommand = command;
    this.hal.applyCommand(command);

    return {
      command,
      recoveryState: this.recovery.getState(),
      targetSpeedMs: command.targetSpeedMs,
      degradedMode: rules.sensorDegraded || latOut.usedFrontierFallback,
      snapshot: override.snapshot,
    };
  }
}
