/**
 * Mission-Specific Extra Control Overrides Registry
 * Defines optional mission-contextual controls (PA Mic for Announcement, Garden Hose for Madrasa Garden,
 * Winch Rope for City Flood Relief, Fire Cannon for Fire Rescue) while respecting universal 3-state visibility.
 */

import type { HudControlId, HudControlVisibilityMode } from '../hudControlRegistry';

export interface MissionControlOverrideSpec {
  missionId: string;
  highlightedControls: readonly HudControlId[];
  recommendedDefaults?: Partial<Record<HudControlId, HudControlVisibilityMode>>;
}

export const MISSION_CONTROL_OVERRIDES: readonly MissionControlOverrideSpec[] = [
  {
    missionId: 'ch1_madrasa_announcement',
    highlightedControls: ['pa_mic'],
    recommendedDefaults: { pa_mic: 'hud' },
  },
  {
    missionId: 'ch2_madrasa_garden',
    highlightedControls: ['onfoot_aux'],
    recommendedDefaults: { onfoot_aux: 'drawer' },
  },
  {
    missionId: 'ch3_hospital_ambulance',
    highlightedControls: ['siren'],
    recommendedDefaults: { siren: 'hud' },
  },
  {
    missionId: 'ch4_jcb_road_clear',
    highlightedControls: ['jcb_controls'],
    recommendedDefaults: { jcb_controls: 'hud' },
  },
  {
    missionId: 'ch8_flood_heli_city',
    highlightedControls: ['heli_winch'],
    recommendedDefaults: { heli_winch: 'hud', heli_flight_aux: 'drawer' },
  },
  {
    missionId: 'ch9_flood_boat_village',
    highlightedControls: ['boat_aux'],
    recommendedDefaults: { boat_aux: 'drawer' },
  },
] as const;

export function getMissionControlOverride(missionId: string | null): MissionControlOverrideSpec | undefined {
  if (!missionId) return undefined;
  return MISSION_CONTROL_OVERRIDES.find((m) => m.missionId === missionId);
}
