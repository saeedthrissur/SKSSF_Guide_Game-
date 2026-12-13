/**
 * Unified Missions Registry — Assembles Career Campaign Chapters (Ch 1–9),
 * Future Global Flight Expansion (Ch 10), and Free Roam Institution Missions.
 */
import type { CareerChapterId, CareerChapterSpec } from './shared/careerCampaignTypes';
import { CHAPTER_01_ANNOUNCEMENT_SPEC } from './chapter-01-announcement';
import { CHAPTER_02_MADRASA_GARDEN_SPEC } from './chapter-02-madrasa-garden';
import { CHAPTER_03_AMBULANCE_SPEC } from './chapter-03-ambulance-aid';
import { CHAPTER_04_JCB_CLEARANCE_SPEC } from './chapter-04-jcb-clearance';
import { CHAPTER_05_FLOOD_MEDS_SPEC } from './chapter-05-flood-meds';
import { CHAPTER_06_SAHACHARI_PACK_SPEC } from './chapter-06-sahachari-pack';
import { CHAPTER_07_LOGISTICS_HAUL_SPEC } from './chapter-07-logistics-haul';
import { CHAPTER_08_HELI_CITY_RELIEF_SPEC } from './chapter-08-heli-city-relief';
import { CHAPTER_09_BOAT_VILLAGE_AID_SPEC } from './chapter-09-boat-village-aid';

export type {
  CareerChapterId,
  CareerChapterSpec,
  FreeRoamInstitutionMission,
  StructuredGameModeId,
} from './shared/careerCampaignTypes';

export { CHAPTER_01_ANNOUNCEMENT_SPEC, CHAPTER_01_JEEP_CONTROLS_OVERRIDE } from './chapter-01-announcement';
export { CHAPTER_02_MADRASA_GARDEN_SPEC, CHAPTER_02_WATERING_CONTROLS_OVERRIDE } from './chapter-02-madrasa-garden';
export { CHAPTER_03_AMBULANCE_SPEC } from './chapter-03-ambulance-aid';
export { CHAPTER_04_JCB_CLEARANCE_SPEC } from './chapter-04-jcb-clearance';
export { CHAPTER_05_FLOOD_MEDS_SPEC } from './chapter-05-flood-meds';
export { CHAPTER_06_SAHACHARI_PACK_SPEC, SAHACHARI_KIT_ITEMS } from './chapter-06-sahachari-pack';
export { CHAPTER_07_LOGISTICS_HAUL_SPEC } from './chapter-07-logistics-haul';
export { CHAPTER_08_HELI_CITY_RELIEF_SPEC, CHAPTER_08_WINCH_CONFIG } from './chapter-08-heli-city-relief';
export { CHAPTER_09_BOAT_VILLAGE_AID_SPEC, CHAPTER_09_BOAT_CONFIG } from './chapter-09-boat-village-aid';
export { CHAPTER_10_GLOBAL_FLIGHT_BLUEPRINT } from './chapter-10-global-flight';
export { FREE_ROAM_INSTITUTION_MISSIONS, FREE_ROAM_SANDBOX_FLAGS } from './free-roam';
export {
  JCB_EXCAVATOR_MISSIONS,
  MOBILE_CRANE_MISSIONS,
  ALL_HEAVY_MACHINERY_MISSIONS,
  type HeavyMachineryMissionSpec,
  type HeavyMachineryVehicleType,
} from './heavy-machinery/jcbCraneMissions';
export {
  PASSENGER_TRAIN_MISSIONS,
  GOODS_TRAIN_MISSIONS,
  ALL_TRAIN_MISSIONS,
  type TrainMissionSpec,
  type DrivableTrainKind,
} from './rail-transit/trainMissions';
export {
  ELEVATED_TRANSIT_MISSIONS,
  type ElevatedTransitMissionSpec,
} from './rail-transit/metroMonorailMissions';
export {
  ROAD_CLEANUP_MISSIONS,
  getRoadCleanupMissionById,
  type RoadCleanupHazardKind,
  type RoadCleanupMissionSpec,
  type RoadCleanupSiteSpec,
} from './rescue-cleanup/roadCleanupMissions';

export const CAREER_STORY_CHAPTERS: readonly CareerChapterSpec[] = [
  CHAPTER_01_ANNOUNCEMENT_SPEC,
  CHAPTER_02_MADRASA_GARDEN_SPEC,
  CHAPTER_03_AMBULANCE_SPEC,
  CHAPTER_04_JCB_CLEARANCE_SPEC,
  CHAPTER_05_FLOOD_MEDS_SPEC,
  CHAPTER_06_SAHACHARI_PACK_SPEC,
  CHAPTER_07_LOGISTICS_HAUL_SPEC,
  CHAPTER_08_HELI_CITY_RELIEF_SPEC,
  CHAPTER_09_BOAT_VILLAGE_AID_SPEC,
];

const CAREER_STORAGE_KEY = 'skssf_career_story_chapter_v1';

export function loadSavedCareerChapterId(): CareerChapterId {
  if (typeof window === 'undefined') return 'ch1_madrasa_announcement';
  try {
    const raw = window.localStorage.getItem(CAREER_STORAGE_KEY);
    if (raw && CAREER_STORY_CHAPTERS.some((c) => c.id === raw)) {
      return raw as CareerChapterId;
    }
  } catch {
    // ignore storage errors
  }
  return 'ch1_madrasa_announcement';
}

export function saveCareerChapterId(id: CareerChapterId): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CAREER_STORAGE_KEY, id);
  } catch {
    // ignore storage errors
  }
}

export function getCareerChapterSpec(id: CareerChapterId): CareerChapterSpec {
  return CAREER_STORY_CHAPTERS.find((c) => c.id === id) ?? CAREER_STORY_CHAPTERS[0];
}
