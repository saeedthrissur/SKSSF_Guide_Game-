/**
 * Runnable Unit & Edge-Case Simulation Test Suite for the Auto-Drive Controller Stack.
 * Run with: npx tsx src/vehicles/autodrive/autoDrive.test.ts
 */

import assert from 'node:assert/strict';
import {
  AutoDriveController,
  MultiStrategyPathPlanner,
  OscillationDampener,
  SpatialFailureMemory,
  TempBlockedEdgeRegistry,
  BreadcrumbStack,
  createAutoDriveConfig,
  getMalabarUnifiedNavGraph,
  planMalabarUnifiedRoute,
  queryUnifiedRoadSurface,
  type ActuatorCommand,
  type AutoDriveEvent,
  type EgoPose,
  type HalAdapter,
  type NavGraph,
  type NavGraphEdge,
  type NavGraphNode,
  type PerceptionFrame,
} from './index';

function makeBaseFrame(overrides: Partial<PerceptionFrame> = {}): PerceptionFrame {
  const base: PerceptionFrame = {
    frameId: 1,
    timestampMs: 1000,
    ego: { x: 0, y: 0, z: 0, yawRad: 0, pitchRad: 0, rollRad: 0 },
    kinematics: {
      speedMs: 0,
      longitudinalAccelMs2: 0,
      lateralAccelMs2: 0,
      steeringAngleRad: 0,
      yawRateRadS: 0,
      wheelRpm: 0,
      wheelSlipRatio: 0,
      collisionDetected: false,
    },
    road: {
      hasValidLane: true,
      laneConfidence: 0.95,
      laneCenterOffsetM: 0,
      laneHeadingErrorRad: 0,
      laneWidthM: 3.6,
      curvatureKappa: 0,
      upcomingCurvatureKappa: 0,
      speedLimitMs: 12.0,
      gradeSlopeRad: 0,
      surfaceFrictionMu: 0.9,
      isDeadEnd: false,
      isOneWay: false,
      isSchoolOrHazardZone: false,
      isAmbiguousIntersection: false,
      boundaries: {
        leftOffsetM: 4.0,
        rightOffsetM: 4.0,
        isLeftHardEdge: false,
        isRightHardEdge: false,
      },
    },
    obstacles: [],
    traffic: {
      signalPhase: 'green',
      distanceToSignalM: null,
      stopSignDistanceM: null,
      crosswalkDistanceM: null,
      crosswalkOccupied: false,
      mergePriorityYield: false,
      oncomingClearanceM: 80,
      visibilityRangeM: 120,
      overtakeAllowedZone: true,
    },
    frontSectors: [
      { angleOffsetRad: -0.6, freeDistanceM: 22, blockedByHardHazard: false, drivableScore: 0.9 },
      { angleOffsetRad: 0, freeDistanceM: 25, blockedByHardHazard: false, drivableScore: 0.95 },
      { angleOffsetRad: 0.6, freeDistanceM: 20, blockedByHardHazard: false, drivableScore: 0.85 },
    ],
    rearMinClearanceM: 10.0,
    rearSectors: [
      { angleOffsetRad: Math.PI - 0.35, freeDistanceM: 10, blockedByHardHazard: false, drivableScore: 0.9 },
      { angleOffsetRad: -Math.PI + 0.35, freeDistanceM: 10, blockedByHardHazard: false, drivableScore: 0.9 },
    ],
    nav: {
      currentNodeId: 'A',
      currentEdgeId: 'e_ab',
      goalNodeId: 'D',
      remainingDistanceM: 100,
      offRoute: false,
      navConfidence: 0.95,
      lookaheadWaypoints: [
        { x: 10, z: 0 },
        { x: 20, z: 0 },
      ],
    },
    health: {
      timestampMs: 1000,
      frameAgeMs: 20,
      gpsValid: true,
      lidarValid: true,
      cameraValid: true,
      imuValid: true,
      occluded: false,
      visibilityM: 120,
      heartbeatOk: true,
    },
    geofenceDistToEdgeM: 20,
  };
  return { ...base, ...overrides };
}

class MockHal implements HalAdapter {
  public readonly kind = 'sim_harness' as const;
  public nowMs = 1000;
  public lastCmd: ActuatorCommand | null = null;
  public events: AutoDriveEvent[] = [];
  public respawnCalls: EgoPose[] = [];
  public nextFrame: PerceptionFrame = makeBaseFrame();

  public getClockMs(): number {
    return this.nowMs;
  }

  public readPerception(): PerceptionFrame {
    return this.nextFrame;
  }

  public applyCommand(command: ActuatorCommand): void {
    this.lastCmd = command;
  }

  public emitEvent(event: AutoDriveEvent): void {
    this.events.push(event);
  }

  public requestRespawnAtBreadcrumb(pose: EgoPose): void {
    this.respawnCalls.push(pose);
  }
}

function buildTestNavGraph(): NavGraph {
  const nodes = new Map<string, NavGraphNode>([
    ['A', { id: 'A', x: 0, z: 0 }],
    ['B', { id: 'B', x: 30, z: 0 }],
    ['C', { id: 'C', x: 15, z: 25 }],
    ['D', { id: 'D', x: 60, z: 0 }],
    ['S', { id: 'S', x: 0, z: -20, isSafeZone: true }],
  ]);

  const edges = new Map<string, NavGraphEdge>([
    [
      'e_ab',
      {
        id: 'e_ab',
        from: 'A',
        to: 'B',
        lengthM: 30,
        speedLimitMs: 12,
        gradeSlopeRad: 0,
        oneWay: false,
        trafficFactor: 1.0,
        waypoints: [{ x: 15, z: 0 }, { x: 30, z: 0 }],
      },
    ],
    [
      'e_bd',
      {
        id: 'e_bd',
        from: 'B',
        to: 'D',
        lengthM: 30,
        speedLimitMs: 12,
        gradeSlopeRad: 0,
        oneWay: false,
        trafficFactor: 1.0,
        waypoints: [{ x: 45, z: 0 }, { x: 60, z: 0 }],
      },
    ],
    [
      'e_ac',
      {
        id: 'e_ac',
        from: 'A',
        to: 'C',
        lengthM: 32,
        speedLimitMs: 10,
        gradeSlopeRad: 0,
        oneWay: false,
        trafficFactor: 1.0,
        isAlternateBranch: true,
        waypoints: [{ x: 10, z: 12 }, { x: 15, z: 25 }],
      },
    ],
    [
      'e_cd',
      {
        id: 'e_cd',
        from: 'C',
        to: 'D',
        lengthM: 52,
        speedLimitMs: 10,
        gradeSlopeRad: 0,
        oneWay: false,
        trafficFactor: 1.0,
        isAlternateBranch: true,
        waypoints: [{ x: 35, z: 12 }, { x: 60, z: 0 }],
      },
    ],
    [
      'e_as',
      {
        id: 'e_as',
        from: 'A',
        to: 'S',
        lengthM: 20,
        speedLimitMs: 8,
        gradeSlopeRad: 0,
        oneWay: false,
        trafficFactor: 1.0,
        waypoints: [{ x: 0, z: -10 }, { x: 0, z: -20 }],
      },
    ],
  ]);

  const adjacency = new Map<string, string[]>([
    ['A', ['e_ab', 'e_ac', 'e_as']],
    ['B', ['e_bd']],
    ['C', ['e_cd']],
    ['D', []],
    ['S', []],
  ]);

  return { nodes, edges, adjacency };
}

function runTest(name: string, fn: () => void): void {
  fn();
  console.log(`PASS: ${name}`);
}

// 1) Sudden dynamic obstacle triggers emergency stop & L1_YIELD_WAIT, then clears
runTest('sudden obstacle emergency TTC + L1 yield wait & clear', () => {
  const hal = new MockHal();
  const cfg = createAutoDriveConfig('GAME_SIM');
  const ctrl = new AutoDriveController(hal, cfg, buildTestNavGraph());

  let t = 1000;
  const dt = 0.1;
  const dynamicObstacleFrame = () =>
    makeBaseFrame({
      timestampMs: t,
      kinematics: { ...makeBaseFrame().kinematics, speedMs: 0.05 },
      obstacles: [
        {
          id: 'truck-1',
          classification: 'vehicle',
          isDynamic: true,
          worldPos: { x: 4.5, y: 0, z: 0 },
          relativePos: { forwardM: 4.5, lateralM: 0, verticalM: 0 },
          relativeVel: { forwardMs: -5.5, lateralMs: 0 },
          boundingBox: { lengthM: 4.0, widthM: 2.0, heightM: 2.0 },
          predictedPath: [],
          confidence: 0.98,
        },
      ],
      frontSectors: [{ angleOffsetRad: 0, freeDistanceM: 1.1, blockedByHardHazard: false, drivableScore: 0.1 }],
      health: { ...makeBaseFrame().health, timestampMs: t },
    });

  // First tick triggers emergency TTC brake immediately
  const r0 = ctrl.step(dynamicObstacleFrame(), dt, t);
  assert.equal(r0.command.emergencyStop, true, 'expected emergencyStop on sudden low-TTC obstacle');
  assert.equal(r0.command.brake, 1.0, 'expected full brake on emergency stop');

  // Remain blocked until stuckDurationSec expires -> enters L1_YIELD_WAIT
  for (let i = 0; i < 24; i++) {
    t += 100;
    ctrl.step(dynamicObstacleFrame(), dt, t);
  }
  assert.equal(ctrl.getRecoveryState(), 'L1_YIELD_WAIT', 'expected L1_YIELD_WAIT for dynamic obstacle');

  // Dynamic obstacle moves away -> returns cleanly to L0_NORMAL
  t += 100;
  const clear = ctrl.step(
    makeBaseFrame({ timestampMs: t, health: { ...makeBaseFrame().health, timestampMs: t } }),
    dt,
    t
  );
  assert.equal(clear.recoveryState, 'L0_NORMAL', 'expected recovery back to L0_NORMAL once cleared');
});

// 2) Dead-end U-turn vs narrow alley 3-point turn vs reverse-out evaluation
runTest('dead-end turnaround width thresholds & dead-end speed cap', () => {
  const planner = new MultiStrategyPathPlanner();
  const cfg = createAutoDriveConfig('GAME_SIM');

  const wide = planner.evaluateTurnaround(14.0, cfg, 6, 4);
  assert.equal(wide.feasibleSingleUTurn, true);
  assert.equal(wide.requiresThreePointTurn, false);
  assert.equal(wide.preferredTurnSign, 1);

  const alley = planner.evaluateTurnaround(7.5, cfg, 2, 5);
  assert.equal(alley.feasibleSingleUTurn, false);
  assert.equal(alley.requiresThreePointTurn, true);
  assert.equal(alley.preferredTurnSign, -1);

  const tooNarrow = planner.evaluateTurnaround(4.2, cfg, 1, 1);
  assert.equal(tooNarrow.feasibleSingleUTurn, false);
  assert.equal(tooNarrow.requiresThreePointTurn, false);
  assert.equal(tooNarrow.reason, 'too_narrow_must_reverse_out');

  const hal = new MockHal();
  const ctrl = new AutoDriveController(hal, cfg);
  const res = ctrl.step(
    makeBaseFrame({
      road: { ...makeBaseFrame().road, isDeadEnd: true },
    }),
    0.1,
    1000
  );
  assert.ok(res.targetSpeedMs <= cfg.vehicle.creepSpeedMs + 1e-6, 'expected dead-end speed capped to creep');
});

// 3) Repeated front obstacle after reverse: L0 -> L2 -> repeat hit -> L3 opposite bias -> L4 reroute
runTest('repeat obstacle escalates L2 -> L3 opposite bias -> L4 reroute & TEMP_BLOCKED', () => {
  const hal = new MockHal();
  const cfg = createAutoDriveConfig('GAME_SIM', {
    recovery: {
      stuckDurationSec: 0.5,
      reverseDist1M: 1.5,
      reverseTime1Sec: 0.5,
      reverseDist2M: 2.0,
      reverseTime2Sec: 0.5,
      maxCyclesBeforeSafeHold: 3,
    },
  });
  const graph = buildTestNavGraph();
  const ctrl = new AutoDriveController(hal, cfg, graph);
  let t = 1000;
  const dt = 0.1;

  const staticWallFrame = (x: number) =>
    makeBaseFrame({
      timestampMs: t,
      ego: { x, y: 0, z: 0, yawRad: 0, pitchRad: 0, rollRad: 0 },
      kinematics: { ...makeBaseFrame().kinematics, speedMs: 0 },
      frontSectors: [{ angleOffsetRad: 0, freeDistanceM: 0.9, blockedByHardHazard: true, drivableScore: 0 }],
      rearMinClearanceM: 12.0,
      health: { ...makeBaseFrame().health, timestampMs: t },
    });

  // Trigger L2_REVERSE_ATTEMPT_1
  for (let i = 0; i < 6; i++) {
    t += 100;
    ctrl.step(staticWallFrame(0), dt, t);
  }
  assert.equal(ctrl.getRecoveryState(), 'L2_REVERSE_ATTEMPT_1', 'expected L2 reverse attempt');

  const l2Event = hal.events.find((e) => e.state === 'L2_REVERSE_ATTEMPT_1');
  const firstBias = l2Event?.metadata?.biasSign;
  assert.ok(firstBias === 1 || firstBias === -1, 'expected valid non-zero initial bias sign');

  // Step L2 reverse gradually backward until it completes and returns to L0_NORMAL
  for (let i = 0; i < 6; i++) {
    t += 100;
    const revX = -0.3 * (i + 1); // 1.5m reached on tick 5
    const f = staticWallFrame(revX);
    f.frontSectors = [{ angleOffsetRad: 0, freeDistanceM: 0.9 - revX, blockedByHardHazard: true, drivableScore: 0.2 }];
    ctrl.step(f, dt, t);
    if (ctrl.getRecoveryState() === 'L0_NORMAL') break;
  }
  assert.equal(ctrl.getRecoveryState(), 'L0_NORMAL');

  // Forward retry hits the SAME cell hash again -> must escalate to L3 with OPPOSITE bias sign
  for (let i = 0; i < 6; i++) {
    t += 100;
    ctrl.step(staticWallFrame(0), dt, t);
    if (ctrl.getRecoveryState() === 'L3_ALTERNATE_REVERSE_BIAS') break;
  }
  assert.equal(ctrl.getRecoveryState(), 'L3_ALTERNATE_REVERSE_BIAS', 'expected L3 on repeat hit');
  const l3Event = hal.events.find((e) => e.state === 'L3_ALTERNATE_REVERSE_BIAS');
  const secondBias = l3Event?.metadata?.biasSign;
  assert.equal(secondBias, -Number(firstBias), 'L3 must pick OPPOSITE bias sign from L2');

  // Finish L3 -> escalates to L4, marks e_ab TEMP_BLOCKED, dispatches alternate route via C
  for (let i = 0; i < 6; i++) {
    t += 100;
    ctrl.step(staticWallFrame(-2.1), dt, t);
  }
  assert.equal(ctrl.getBlockedEdgeRegistry().isHardBlocked('e_ab', t), true, 'e_ab must be TEMP_BLOCKED');
  const route = ctrl.getLastRoutePlan();
  assert.ok(route && route.success, 'expected alternate route plan from L4');
  assert.deepEqual(route!.edgeIds, ['e_ac', 'e_cd'], 'expected reroute via alternate branch e_ac -> e_cd');
});

// 4) Rear-blocked safety guard aborts reverse immediately and escalates to L4
runTest('rear blocked during reverse immediately aborts to L4', () => {
  const hal = new MockHal();
  const cfg = createAutoDriveConfig('GAME_SIM', {
    recovery: { stuckDurationSec: 0.3, minRearClearanceM: 2.0 },
  });
  const ctrl = new AutoDriveController(hal, cfg, buildTestNavGraph());
  let t = 1000;

  const pinchedFrame = () =>
    makeBaseFrame({
      timestampMs: t,
      frontSectors: [{ angleOffsetRad: 0, freeDistanceM: 0.8, blockedByHardHazard: true, drivableScore: 0 }],
      rearMinClearanceM: 0.9, // unsafe rear wall!
      health: { ...makeBaseFrame().health, timestampMs: t },
    });

  for (let i = 0; i < 5; i++) {
    t += 100;
    ctrl.step(pinchedFrame(), 0.1, t);
  }

  assert.ok(
    hal.events.some((e) => e.state === 'L4_REROUTE_SEARCH' && e.message.includes('rear_blocked_during_L2')),
    'expected immediate abort of reverse into L4 when rear is blocked'
  );
  assert.equal(ctrl.getBlockedEdgeRegistry().isHardBlocked('e_ab', t), true);
});

// 5) GPS / NavMesh loss triggers cautious speed cap + frontier sector fallback
runTest('GPS/NavMesh loss engages frontier sector fallback & speed cap', () => {
  const hal = new MockHal();
  const cfg = createAutoDriveConfig('REAL_WORLD_STRICT');
  const ctrl = new AutoDriveController(hal, cfg);

  const res = ctrl.step(
    makeBaseFrame({
      road: { ...makeBaseFrame().road, hasValidLane: false, laneConfidence: 0.1 },
      nav: { ...makeBaseFrame().nav, navConfidence: 0.1, offRoute: true, lookaheadWaypoints: [] },
      health: { ...makeBaseFrame().health, gpsValid: false },
      frontSectors: [
        { angleOffsetRad: -0.5, freeDistanceM: 2.5, blockedByHardHazard: false, drivableScore: 0.2 },
        { angleOffsetRad: 0, freeDistanceM: 2.0, blockedByHardHazard: false, drivableScore: 0.15 },
        { angleOffsetRad: 0.55, freeDistanceM: 24.0, blockedByHardHazard: false, drivableScore: 0.98 },
      ],
    }),
    0.1,
    1000
  );

  assert.equal(res.degradedMode, true, 'expected degradedMode=true on GPS/NavMesh loss');
  assert.ok(res.command.activeStrategy.includes('frontier_sector_fallback'));
  assert.ok(res.command.steerAngleRad > 0.05, 'expected positive left steer toward open +0.55 rad frontier');
  assert.ok(res.targetSpeedMs <= cfg.vehicle.creepSpeedMs + 1e-6, 'expected cautious creep speed cap');
});

// 6) Watchdog heartbeat timeout & hard geofence violation stop immediately
runTest('watchdog heartbeat timeout & hard geofence violation', () => {
  const hal = new MockHal();
  const cfg = createAutoDriveConfig('REAL_WORLD_STRICT');
  const ctrl = new AutoDriveController(hal, cfg);

  // Establish initial healthy heartbeat
  ctrl.step(makeBaseFrame({ timestampMs: 1000, health: { ...makeBaseFrame().health, timestampMs: 1000 } }), 0.1, 1000);

  // Stale frame exceeding watchdogTimeoutMs (400ms)
  const wd = ctrl.step(
    makeBaseFrame({
      timestampMs: 1600,
      health: { ...makeBaseFrame().health, timestampMs: 1000, frameAgeMs: 600, heartbeatOk: true },
    }),
    0.1,
    1600
  );
  assert.equal(wd.command.emergencyStop, true);
  assert.equal(wd.command.parkingBrake, true);
  assert.equal(wd.command.gear, 'P');
  assert.equal(wd.command.diagnosticReason, 'watchdog_heartbeat_timeout');

  // Hard geofence breach
  const gf = ctrl.step(
    makeBaseFrame({
      timestampMs: 1700,
      geofenceDistToEdgeM: -0.5,
      health: { ...makeBaseFrame().health, timestampMs: 1700, frameAgeMs: 10, heartbeatOk: true },
    }),
    0.1,
    1700
  );
  assert.equal(gf.command.emergencyStop, true);
  assert.equal(gf.command.brake, 1.0);
  assert.equal(gf.command.diagnosticReason, 'hard_geofence_violation');
});

// 7) Real-world L5_SAFE_HOLD (no respawn, park brake + hazards + snapshot) vs Game AI respawn
runTest('real-world L5_SAFE_HOLD vs game AI respawn at breadcrumb', () => {
  // Real-world strict: NEVER respawns, engages park brake + hazards + DiagnosticSnapshot
  const rwHal = new MockHal();
  const rwCfg = createAutoDriveConfig('REAL_WORLD_STRICT', {
    recovery: {
      stuckDurationSec: 0.3,
      reverseDist1M: 1.0,
      reverseTime1Sec: 0.3,
      reverseDist2M: 1.0,
      reverseTime2Sec: 0.3,
      maxCyclesBeforeSafeHold: 1,
    },
  });
  const rwCtrl = new AutoDriveController(rwHal, rwCfg);
  let t = 1000;
  // Seed safe breadcrumb
  rwCtrl.step(makeBaseFrame({ timestampMs: t, health: { ...makeBaseFrame().health, timestampMs: t } }), 0.1, t);

  const wall = () =>
    makeBaseFrame({
      timestampMs: t,
      frontSectors: [{ angleOffsetRad: 0, freeDistanceM: 0.8, blockedByHardHazard: true, drivableScore: 0 }],
      rearMinClearanceM: 10,
      health: { ...makeBaseFrame().health, timestampMs: t },
    });

  let holdSnap = undefined;
  for (let i = 0; i < 25; i++) {
    t += 100;
    const res = rwCtrl.step(wall(), 0.1, t);
    if (res.snapshot) holdSnap = res.snapshot;
  }
  assert.equal(rwCtrl.getRecoveryState(), 'L5_SAFE_HOLD');
  assert.equal(rwHal.respawnCalls.length, 0, 'REAL_WORLD_STRICT must NEVER respawn');
  assert.equal(rwHal.lastCmd?.parkingBrake, true);
  assert.equal(rwHal.lastCmd?.hazardsOn, true);
  assert.equal(rwHal.lastCmd?.throttle, 0);
  assert.ok(holdSnap !== undefined, 'expected DiagnosticSnapshot on L5_SAFE_HOLD');

  // Game Arcade: respawns cleanly at last safe breadcrumb and resets to L0_NORMAL
  const gHal = new MockHal();
  const gCfg = createAutoDriveConfig('GAME_ARCADE', {
    recovery: {
      stuckDurationSec: 0.3,
      reverseDist1M: 1.0,
      reverseTime1Sec: 0.3,
      reverseDist2M: 1.0,
      reverseTime2Sec: 0.3,
      maxCyclesBeforeSafeHold: 1,
    },
  });
  const gCtrl = new AutoDriveController(gHal, gCfg);
  t = 1000;
  gCtrl.step(makeBaseFrame({ timestampMs: t, ego: { x: 10, y: 0, z: 5, yawRad: 0, pitchRad: 0, rollRad: 0 }, health: { ...makeBaseFrame().health, timestampMs: t } }), 0.1, t);
  for (let i = 0; i < 25; i++) {
    t += 100;
    gCtrl.step(wall(), 0.1, t);
    if (gHal.respawnCalls.length > 0) break;
  }
  assert.equal(gHal.respawnCalls.length, 1, 'GAME_ARCADE should request respawn at safe breadcrumb');
  assert.equal(gHal.respawnCalls[0].x, 10);
  assert.equal(gCtrl.getRecoveryState(), 'L0_NORMAL', 'expected reset to L0_NORMAL after respawn');
});

// 8) TempBlockedEdgeRegistry TTL expiry restores primary A* route
runTest('A* rerouting avoids TEMP_BLOCKED edges and restores after TTL expiry', () => {
  const graph = buildTestNavGraph();
  const planner = new MultiStrategyPathPlanner();
  const blocked = new TempBlockedEdgeRegistry();
  const crumbs = new BreadcrumbStack();

  const p1 = planner.planRoute(graph, 'A', 'D', blocked, crumbs, 1000);
  assert.deepEqual(p1.edgeIds, ['e_ab', 'e_bd']);

  blocked.markBlocked('e_ab', 1000, 5000, 'test_block', Infinity);
  const p2 = planner.planRoute(graph, 'A', 'D', blocked, crumbs, 2000);
  assert.deepEqual(p2.edgeIds, ['e_ac', 'e_cd']);

  // After TTL expires, e_ab is usable again
  const p3 = planner.planRoute(graph, 'A', 'D', blocked, crumbs, 7000);
  assert.deepEqual(p3.edgeIds, ['e_ab', 'e_bd']);
});

// 9) OscillationDampener locks smoothed sign on rapid L-R-L thrashing
runTest('OscillationDampener suppresses L-R-L steering thrash', () => {
  const damp = new OscillationDampener(10, 4, 2.0);
  const seq = [0.3, -0.3, 0.3, -0.3, 0.3];
  let last = damp.update(0, 1000);
  for (let i = 0; i < seq.length; i++) {
    last = damp.update(seq[i], 1000 + i * 100);
  }
  assert.equal(last.oscillating, true, 'expected oscillation detection');
  const lockedSign = last.lockedSign;
  assert.ok(lockedSign === 1 || lockedSign === -1);

  // Opposite input during lock window must stay clamped to locked sign
  const next = damp.update(-lockedSign * 0.5, 1600);
  assert.equal(Math.sign(next.smoothedSteerRad), lockedSign, 'expected smoothed steer locked against reversal');
});

// 10) SpatialFailureMemory picks opposite bias & decays with TTL
runTest('SpatialFailureMemory cell hashing, opposite bias & TTL decay', () => {
  const mem = new SpatialFailureMemory(4.0, 5000);
  mem.recordFailure(1.0, 1.0, 0, 1, 1000, 1.0);
  assert.equal(mem.pickOppositeBias(1.2, 1.1, 0.05, true, true, 1200), -1);
  assert.ok(mem.getHeadingPenalty(1.0, 1.0, 0, 1500) > 0);
  assert.equal(mem.getHeadingPenalty(1.0, 1.0, 0, 7000), 0);
});

// 11) Unified 25-road Malabar graph connects Masjid -> Airport -> Al-Bayan -> Shipyard -> Coastal Jetty
runTest('Unified 25-road Malabar graph routes seamlessly across all outer connectors', () => {
  const bundle = getMalabarUnifiedNavGraph();
  assert.equal(bundle.coreEdgeCount, 10, 'expected 10 core twin-circle edges');
  assert.equal(bundle.connectorEdgeCount, 15, 'expected 15 outer connector roads');
  assert.ok(bundle.junctionCount >= 14, `expected >=14 stitched junctions, got ${bundle.junctionCount}`);

  // Route 1: Masjid (240, 116) -> Airport Boulevard / Terminal (-24.6, -302)
  const toAirport = planMalabarUnifiedRoute(240, 116, -24.6, -302);
  assert.equal(toAirport.success, true, 'Masjid -> Airport must be reachable');
  assert.ok(toAirport.waypoints.length >= 4);

  // Route 2: Airport -> Al-Bayan Spine (458, 0)
  const toAlBayan = planMalabarUnifiedRoute(-24.6, -302, 458, 0);
  assert.equal(toAlBayan.success, true, 'Airport -> Al-Bayan must be reachable');

  // Route 3: Al-Bayan -> Shipyard Harbor (245, 468)
  const toShipyard = planMalabarUnifiedRoute(458, 0, 245, 468);
  assert.equal(toShipyard.success, true, 'Al-Bayan -> Shipyard must be reachable');

  // Route 4: Shipyard -> Coastal Jetty (-24, 516)
  const toJetty = planMalabarUnifiedRoute(245, 468, -24, 516);
  assert.equal(toJetty.success, true, 'Shipyard -> Coastal Jetty must be reachable');

  // Outer connector roads MUST be recognized as drivable roads (fixes bug A4!)
  assert.equal(queryUnifiedRoadSurface(458, 0).onAnyRoad, true, 'Al-Bayan Spine must be onAnyRoad');
  assert.equal(queryUnifiedRoadSurface(-24.6, -250).onAnyRoad, true, 'Airport Blvd must be onAnyRoad');
  assert.equal(queryUnifiedRoadSurface(212, 368).onAnyRoad, true, 'Shipyard road must be onAnyRoad');
  assert.equal(queryUnifiedRoadSurface(340, -168).onAnyRoad, true, 'NE Ring must be onAnyRoad');
});

console.log('\nAll 11 autonomous driving test scenarios passed.');
