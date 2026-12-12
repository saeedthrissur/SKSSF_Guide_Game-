/**
 * Full Mission Auto-Play (Interactive Walkthrough) Decision Engine.
 * Determines active objective waypoint, context-aware lighting/wiper automation,
 * reverse unstuck notifications, and contextual mission action triggers.
 */

import type { KeralaCityVehicleId } from '../../storage/passes-rewards/featureUnlockStore';

export type AutoPlayActionKind =
  | 'drive_to_stop'
  | 'reverse_unstuck'
  | 'broadcast_announcement'
  | 'deliver_medical'
  | 'spray_fire_cannon'
  | 'clear_jcb_debris'
  | 'winch_air_drop'
  | 'boat_shore_deliver'
  | 'refuel_vehicle'
  | 'idle';

export interface MissionAutoPlaySnapshot {
  vehicleKind: KeralaCityVehicleId;
  fuelPct: number;
  distanceToActiveStopM: number;
  activeStopLabelMl: string;
  isNearFuelStation: boolean;
  isMissionDone: boolean;
  isNightOrEvening?: boolean;
  isRaining?: boolean;
  isReversingToUnstuck?: boolean;
}

export interface MissionAutoPlayDirective {
  action: AutoPlayActionKind;
  bannerMl: string;
  shouldStopVehicle: boolean;
  shouldTriggerContextButton: boolean;
  autoHeadlightsOn: boolean;
  autoWipersOn: boolean;
}

export function resolveMissionAutoPlayDirective(
  snapshot: MissionAutoPlaySnapshot
): MissionAutoPlayDirective {
  const autoHeadlightsOn = Boolean(snapshot.isNightOrEvening);
  const autoWipersOn = Boolean(snapshot.isRaining);

  if (snapshot.isMissionDone) {
    return {
      action: 'idle',
      bannerMl: 'മിഷൻ പൂർത്തിയായി!',
      shouldStopVehicle: true,
      shouldTriggerContextButton: false,
      autoHeadlightsOn,
      autoWipersOn,
    };
  }

  if (snapshot.isReversingToUnstuck) {
    return {
      action: 'reverse_unstuck',
      bannerMl: 'ഓട്ടോ-പ്ലേ: തടസ്സം ഒഴിവാക്കാൻ റിവേഴ്‌സ് എടുക്കുന്നു...',
      shouldStopVehicle: false,
      shouldTriggerContextButton: false,
      autoHeadlightsOn,
      autoWipersOn,
    };
  }

  if (snapshot.fuelPct <= 14) {
    return {
      action: 'refuel_vehicle',
      bannerMl: snapshot.isNearFuelStation
        ? 'ഓട്ടോ-പ്ലേ: ഇന്ധനം നിറയ്ക്കുന്നു...'
        : 'ഓട്ടോ-പ്ലേ: അടുത്തുള്ള ഇന്ധന സ്റ്റേഷനിലേക്ക് നീങ്ങുന്നു...',
      shouldStopVehicle: snapshot.isNearFuelStation,
      shouldTriggerContextButton: snapshot.isNearFuelStation,
      autoHeadlightsOn,
      autoWipersOn,
    };
  }

  const atStop = snapshot.distanceToActiveStopM <= 11.5;
  if (!atStop) {
    return {
      action: 'drive_to_stop',
      bannerMl: `ഓട്ടോ-പ്ലേ: ${snapshot.activeStopLabelMl}-ലേക്ക് നീങ്ങുന്നു (${Math.round(snapshot.distanceToActiveStopM)}m)`,
      shouldStopVehicle: false,
      shouldTriggerContextButton: false,
      autoHeadlightsOn,
      autoWipersOn,
    };
  }

  switch (snapshot.vehicleKind) {
    case 'ambulance':
      return {
        action: 'deliver_medical',
        bannerMl: `ഓട്ടോ-പ്ലേ: ${snapshot.activeStopLabelMl}-ൽ മെഡിക്കൽ കിറ്റ് നൽകുന്നു`,
        shouldStopVehicle: true,
        shouldTriggerContextButton: true,
        autoHeadlightsOn,
        autoWipersOn,
      };
    case 'fireforce':
      return {
        action: 'spray_fire_cannon',
        bannerMl: `ഓട്ടോ-പ്ലേ: ${snapshot.activeStopLabelMl}-ൽ വാട്ടർ കാനൺ ഉപയോഗിക്കുന്നു`,
        shouldStopVehicle: true,
        shouldTriggerContextButton: true,
        autoHeadlightsOn,
        autoWipersOn,
      };
    case 'jcb':
      return {
        action: 'clear_jcb_debris',
        bannerMl: `ഓട്ടോ-പ്ലേ: ${snapshot.activeStopLabelMl}-ലെ തടസ്സം നീക്കുന്നു`,
        shouldStopVehicle: true,
        shouldTriggerContextButton: true,
        autoHeadlightsOn,
        autoWipersOn,
      };
    case 'helicopter':
      return {
        action: 'winch_air_drop',
        bannerMl: `ഓട്ടോ-പ്ലേ: ${snapshot.activeStopLabelMl}-ൽ വിഞ്ച് വഴി റിലീഫ് കിറ്റ് ഇറക്കുന്നു`,
        shouldStopVehicle: true,
        shouldTriggerContextButton: true,
        autoHeadlightsOn,
        autoWipersOn,
      };
    case 'boat':
      return {
        action: 'boat_shore_deliver',
        bannerMl: `ഓട്ടോ-പ്ലേ: ${snapshot.activeStopLabelMl}-ൽ ബോട്ട് വഴി റിലീഫ് കിറ്റ് കൈമാറുന്നു`,
        shouldStopVehicle: true,
        shouldTriggerContextButton: true,
        autoHeadlightsOn,
        autoWipersOn,
      };
    case 'car':
    default:
      return {
        action: 'broadcast_announcement',
        bannerMl: `ഓട്ടോ-പ്ലേ: ${snapshot.activeStopLabelMl}-ൽ അനൗൺസ്‌മെന്റ് നടത്തുന്നു`,
        shouldStopVehicle: true,
        shouldTriggerContextButton: true,
        autoHeadlightsOn,
        autoWipersOn,
      };
  }
}
