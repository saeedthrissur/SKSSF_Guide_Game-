import type { KeralaCityVehicleId } from '../../storage/passes-rewards/featureUnlockStore';
import type { BuildingInteriorMode } from '../../world/buildings';

export type StructuredGameModeId =
  | 'quick_play'
  | 'knowledge_quiz'
  | 'career_story'
  | 'free_roam';

export type CareerChapterId =
  | 'ch1_madrasa_announcement'
  | 'ch2_madrasa_garden'
  | 'ch3_hospital_ambulance'
  | 'ch4_jcb_road_clearance'
  | 'ch5_flood_hospital_meds'
  | 'ch6_flood_sahachari_pack'
  | 'ch7_flood_logistics_haul'
  | 'ch8_flood_heli_city'
  | 'ch9_flood_boat_village';

export interface CareerChapterSpec {
  id: CareerChapterId;
  order: number;
  titleMl: string;
  titleEn: string;
  objectiveMl: string;
  requiredVehicle: KeralaCityVehicleId | 'on_foot';
  startMode: 'driving' | 'on_foot' | 'boat';
  floodActive: boolean;
  rewardXp: number;
  rewardSilver: number;
  nextChapterId: CareerChapterId | null;
  /** Optional swappable interior layout override for buildings during this chapter */
  buildingInteriorOverride?: {
    landmarkId: string;
    mode: BuildingInteriorMode;
  };
}

export interface FreeRoamInstitutionMission {
  vehicleKind: KeralaCityVehicleId;
  institutionMl: string;
  titleMl: string;
  descriptionMl: string;
  rewardXp: number;
  rewardSilver: number;
}
