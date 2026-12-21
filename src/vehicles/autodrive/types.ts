/**
 * Core Autonomous Driving Stack Types & Hardware/Engine Abstraction Layer (HAL)
 * Works identically across:
 *   1) Game Worlds (WebGL / Three.js / Unity / Godot / 2D Canvas)
 *   2) Real-World & Simulation Robotics (ROS2 / Python / C++ bridges)
 *
 * Strictly zero framework/engine dependencies.
 */

export type RuleProfileId =
  | 'GAME_ARCADE'
  | 'GAME_SIM'
  | 'REAL_WORLD_STRICT'
  | 'OFFROAD_SURVIVAL';

export type ObstacleClass =
  | 'vehicle'
  | 'pedestrian'
  | 'barrier'
  | 'water_cliff'
  | 'unknown';

export type TrafficLightPhase = 'green' | 'yellow' | 'red' | 'unknown';

export type DriveGear = 'P' | 'R' | 'N' | 'D' | 'S';

export type RecoveryStateId =
  | 'L0_NORMAL'
  | 'L1_YIELD_WAIT'
  | 'L2_REVERSE_ATTEMPT_1'
  | 'L3_ALTERNATE_REVERSE_BIAS'
  | 'L4_REROUTE_SEARCH'
  | 'L5_SAFE_HOLD';

export type TurnDirectionSign = -1 | 0 | 1; // -1 = right, 0 = neutral, +1 = left

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface EgoPose {
  x: number;
  y: number;
  z: number;
  yawRad: number;
  pitchRad: number;
  rollRad: number;
}

export interface EgoKinematics {
  speedMs: number;
  longitudinalAccelMs2: number;
  lateralAccelMs2: number;
  steeringAngleRad: number;
  yawRateRadS: number;
  wheelRpm: number;
  wheelSlipRatio: number; // 0 = full grip, 1 = complete lock/spin
  collisionDetected: boolean;
}

export interface RoadBoundarySample {
  leftOffsetM: number; // distance from ego lane center to left drivable edge
  rightOffsetM: number; // distance from ego lane center to right drivable edge
  isLeftHardEdge: boolean; // wall/cliff/water
  isRightHardEdge: boolean;
}

export interface RoadGeometry {
  hasValidLane: boolean;
  laneConfidence: number; // 0..1 (drops on missing markings / ambiguous intersections)
  laneCenterOffsetM: number; // signed lateral error from lane centerline (+ left, - right)
  laneHeadingErrorRad: number; // ego yaw minus lane tangent yaw
  laneWidthM: number;
  curvatureKappa: number; // signed 1/m (0 = straight)
  upcomingCurvatureKappa: number; // peak curvature in lookahead window
  speedLimitMs: number;
  gradeSlopeRad: number; // + uphill, - downhill
  surfaceFrictionMu: number; // ~0.9 dry asphalt, ~0.55 wet, ~0.35 gravel/ice
  isDeadEnd: boolean;
  isOneWay: boolean;
  isSchoolOrHazardZone: boolean;
  isAmbiguousIntersection: boolean;
  boundaries: RoadBoundarySample;
}

export interface PerceivedObstacle {
  id: string;
  classification: ObstacleClass;
  isDynamic: boolean;
  /** Center position in ego-relative forward(+x)/left(+y)/up(+z) frame OR world frame */
  worldPos: Vec3;
  relativePos: { forwardM: number; lateralM: number; verticalM: number };
  relativeVel: { forwardMs: number; lateralMs: number };
  boundingBox: { lengthM: number; widthM: number; heightM: number };
  predictedPath: ReadonlyArray<{ x: number; z: number; tSec: number }>;
  confidence: number; // 0..1
}

export interface TrafficContext {
  signalPhase: TrafficLightPhase;
  distanceToSignalM: number | null;
  stopSignDistanceM: number | null;
  crosswalkDistanceM: number | null;
  crosswalkOccupied: boolean;
  mergePriorityYield: boolean;
  oncomingClearanceM: number | null; // null = occluded / unknown
  visibilityRangeM: number;
  overtakeAllowedZone: boolean;
}

export interface SectorOccupancySample {
  angleOffsetRad: number; // relative to ego forward (0 = straight, + = left, - = right)
  freeDistanceM: number; // 0..maxRange
  blockedByHardHazard: boolean; // water/cliff/wall
  drivableScore: number; // 0..1 normalized clearance/surface score
}

export interface NavigationState {
  currentNodeId: string | null;
  currentEdgeId: string | null;
  goalNodeId: string | null;
  remainingDistanceM: number;
  offRoute: boolean;
  navConfidence: number; // 0..1 (drops on GPS/NavMesh loss)
  lookaheadWaypoints: ReadonlyArray<{ x: number; z: number; speedLimitMs?: number; kappa?: number }>;
}

export interface SensorHealth {
  timestampMs: number;
  frameAgeMs: number;
  gpsValid: boolean;
  lidarValid: boolean;
  cameraValid: boolean;
  imuValid: boolean;
  occluded: boolean;
  visibilityM: number;
  heartbeatOk: boolean;
}

export interface PerceptionFrame {
  frameId: number;
  timestampMs: number;
  ego: EgoPose;
  kinematics: EgoKinematics;
  road: RoadGeometry;
  obstacles: ReadonlyArray<PerceivedObstacle>;
  traffic: TrafficContext;
  /** Radial occupancy sectors covering front & rear hemispheres for frontier/reverse checks */
  frontSectors: ReadonlyArray<SectorOccupancySample>;
  rearMinClearanceM: number;
  rearSectors: ReadonlyArray<SectorOccupancySample>;
  nav: NavigationState;
  health: SensorHealth;
  geofenceDistToEdgeM?: number; // negative = outside hard geofence!
}

export interface ActuatorCommand {
  timestampMs: number;
  throttle: number; // 0..1
  brake: number; // 0..1
  steerAngleRad: number; // + left, - right
  gear: DriveGear;
  parkingBrake: boolean;
  hazardsOn: boolean;
  hornOn: boolean;
  turnSignal: 'none' | 'left' | 'right';
  emergencyStop: boolean;
  targetSpeedMs: number;
  recoveryState: RecoveryStateId;
  activeStrategy: string;
  diagnosticReason: string | null;
}

export interface AutoDriveEvent {
  type:
    | 'recovery_transition'
    | 'reroute_triggered'
    | 'edge_temp_blocked'
    | 'overtake_aborted'
    | 'emergency_stop'
    | 'sensor_degraded'
    | 'geofence_violation'
    | 'safe_hold_takeover'
    | 'game_respawn_request';
  timestampMs: number;
  state: RecoveryStateId;
  message: string;
  metadata?: Record<string, string | number | boolean | null>;
}

/** Hardware / Game-Engine Abstraction Layer (HAL) */
export interface HalAdapter {
  readonly kind: 'game_engine' | 'ros2_robotics' | 'sim_harness';
  getClockMs(): number;
  readPerception(): PerceptionFrame;
  applyCommand(command: ActuatorCommand): void;
  emitEvent(event: AutoDriveEvent): void;
  requestRespawnAtBreadcrumb?(pose: EgoPose): void;
}

export interface NavGraphNode {
  id: string;
  x: number;
  z: number;
  isSafeZone?: boolean;
}

export interface NavGraphEdge {
  id: string;
  from: string;
  to: string;
  lengthM: number;
  speedLimitMs: number;
  gradeSlopeRad: number;
  oneWay: boolean;
  trafficFactor: number; // >= 1.0
  isDeadEnd?: boolean;
  isAlternateBranch?: boolean;
  waypoints: ReadonlyArray<{ x: number; z: number }>;
}

export interface NavGraph {
  nodes: ReadonlyMap<string, NavGraphNode>;
  edges: ReadonlyMap<string, NavGraphEdge>;
  adjacency: ReadonlyMap<string, ReadonlyArray<string>>; // nodeId -> outgoing edgeIds
}

export interface VehicleParams {
  wheelbaseM: number;
  lengthM: number;
  widthM: number;
  maxSteerRad: number;
  maxSteerRateRadS: number;
  minTurnRadiusM: number;
  maxAccelMs2: number;
  comfortDecelMs2: number;
  emergencyDecelMs2: number;
  maxJerkMs3: number;
  maxLateralAccelMs2: number;
  maxReverseSpeedMs: number;
  creepSpeedMs: number;
}

export interface RecoveryConfig {
  stuckSpeedEpsMs: number;
  stuckDurationSec: number;
  collisionWindowSec: number;
  collisionCountTrigger: number;
  yieldWaitTimeoutSec: number;
  reverseDist1M: number;
  reverseTime1Sec: number;
  reverseDist2M: number;
  reverseTime2Sec: number;
  minRearClearanceM: number;
  maxCyclesBeforeSafeHold: number;
  tempBlockEdgeTtlMs: number;
  failureCellSizeM: number;
  failureMemoryTtlMs: number;
}

export interface SafetyConfig {
  minStaticClearanceM: number;
  minDynamicTtcComfortSec: number;
  minDynamicTtcEmergencySec: number;
  maxFrameAgeMs: number;
  watchdogTimeoutMs: number;
  minVisibilityForFullSpeedM: number;
  minOvertakeClearanceM: number;
  geofenceMarginM: number;
  enforceOneWay: boolean;
  enforceTrafficSignals: boolean;
  enforceCrosswalkYield: boolean;
  enforceHardGeofence: boolean;
  schoolZoneSpeedLimitMs: number;
  offRoadConfidenceThreshold: number;
}

export interface ControlConfig {
  purePursuitGainK: number;
  minLookaheadM: number;
  maxLookaheadM: number;
  stanleyGainK: number;
  stanleySoftSpeedMs: number;
  lateralBlendPurePursuit: number; // 0..1 weight vs Stanley
  understeerGain: number;
  oscillationWindowSize: number;
  oscillationFlipTrigger: number;
  oscillationLockSec: number;
}

export interface AutoDriveConfig {
  profile: RuleProfileId;
  vehicle: VehicleParams;
  control: ControlConfig;
  safety: SafetyConfig;
  recovery: RecoveryConfig;
  allowGameRespawn: boolean;
  allowHornSignal: boolean;
}

export interface DiagnosticSnapshot {
  timestampMs: number;
  profile: RuleProfileId;
  recoveryState: RecoveryStateId;
  cycleCount: number;
  activeEdgeId: string | null;
  ego: EgoPose;
  speedMs: number;
  reason: string;
  frameAgeMs: number;
  failureCellKey: string;
}

export interface AutoDriveStepResult {
  command: ActuatorCommand;
  recoveryState: RecoveryStateId;
  targetSpeedMs: number;
  degradedMode: boolean;
  snapshot?: DiagnosticSnapshot;
}
