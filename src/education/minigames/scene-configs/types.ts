import type {
  AirplaneSicFlightConfig,
  BalloonPopArcadeConfig,
  GreenCampusSortConfig,
  HelicopterRescueDropConfig,
  OrganetChainConfig,
  SargalayamSpotlightConfig,
  TagoreHallPassGateConfig,
  TrendCareerCompassConfig,
} from '../vehicle-arcade/NewVehicleArcadeGames';

export type MiniGameLessonKey =
  | 'p0_creator'
  | 'p0_prophet'
  | 'p1'
  | 'p3'
  | 'p4'
  | 'sb_ch1'
  | 'sb_ch2'
  | 'sb_ch3'
  | 'storyboard'
  | 'pov_1'
  | 'pov_2'
  | 'pov_3'
  | 'pov_4'
  | 'pov_6'
  | 'pov_7'
  | 'pov_8'
  | 'pov_journey'
  | 'l1_cosmic'
  | 'l1_roots'
  | 'l2_tiers'
  | 'l2_election_roles'
  | 'l2_centres'
  | 'l2_dawa_age'
  | 'l2_dawa_lanterns'
  | 'l2_vault'
  | 'l3_scrolls'
  | 'l3_mind_chain'
  | 'l4_climb'
  | 'l4_compass'
  | 'l4_crisis'
  | 'l4_cyber_shield'
  | 'l4_sahachari'
  | 'l4_trend_career'
  | 'l4_sargalayam'
  | 'l4_green_earth';

export interface TreeRainConfig {
  engine: 'tree_rain_garden';
  title: string;
  subtitle: string;
  toolEmoji: string;
  actionLabel: string;
  skyTheme: 'day' | 'rain' | 'garden';
  spots: { id: string; label: string; bloomEmoji: string; message: string }[];
  doneMessage: string;
}

export interface RoadVehicleConfig {
  engine: 'road_vehicle_drive';
  title: string;
  subtitle: string;
  vehicleType: 'car' | 'scooter' | 'bus' | 'van' | 'bicycle' | 'truck' | 'ambulance';
  weather: 'sunny' | 'evening' | 'rainy';
  driveLabel: string;
  serveLabel: string;
  stops: { id: string; emoji: string; label: string; actionLabel?: string; reward: string }[];
  doneMessage: string;
}

export interface TrainVoyageConfig {
  engine: 'train_station_voyage';
  title: string;
  subtitle: string;
  stations: { id: string; year: string; label: string; coachColor: string; note: string }[];
  doneMessage: string;
}

export interface CraneBuilderConfig {
  engine: 'mosque_crane_builder';
  title: string;
  subtitle: string;
  theme: 'mosque' | 'tower';
  flagVariant: 'skju' | 'skssf';
  blocks: { id: string; label: string; color: string; accent: string; note: string }[];
  doneMessage: string;
}

export interface FlagHoistConfig {
  engine: 'flag_rope_hoist';
  title: string;
  subtitle: string;
  levels: { pct: number; emoji: string; label: string; note: string }[];
  doneMessage: string;
}

export interface ShipSailConfig {
  engine: 'ship_harbor_sail';
  title: string;
  subtitle: string;
  islands: { id: string; lane: 0 | 1 | 2; emoji: string; label: string; note: string }[];
  doneMessage: string;
}

export interface BalloonClimbConfig {
  engine: 'balloon_altitude_climb';
  title: string;
  subtitle: string;
  gates: { id: string; emoji: string; label: string; note: string }[];
  doneMessage: string;
}

export interface CyberArcadeConfig {
  engine: 'cyber_shield_arcade';
  title: string;
  subtitle: string;
  waves: { id: string; isFake: boolean; emoji: string; text: string; feedback: string }[];
  doneMessage: string;
}

export type SceneGameConfig =
  | TreeRainConfig
  | RoadVehicleConfig
  | TrainVoyageConfig
  | CraneBuilderConfig
  | FlagHoistConfig
  | ShipSailConfig
  | BalloonClimbConfig
  | CyberArcadeConfig
  | AirplaneSicFlightConfig
  | HelicopterRescueDropConfig
  | BalloonPopArcadeConfig
  | TagoreHallPassGateConfig
  | TrendCareerCompassConfig
  | GreenCampusSortConfig
  | OrganetChainConfig
  | SargalayamSpotlightConfig;
