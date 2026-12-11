/**
 * Full Mission Auto-Play (Interactive Walkthrough) Decision Engine.
 * Determines active objective waypoint and contextual mission action triggers
 * (e.g., announcement broadcast, medical drop, fire cannon spray, winch drop, or boat delivery).
 */

import type { KeralaCityVehicleId } from '../../storage/passes-rewards/featureUnlockStore';

export type AutoPlayActionKind =
  | 'drive_to_stop'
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
}

export interface MissionAutoPlayDirective {
  action: AutoPlayActionKind;
  bannerMl: string;
  shouldStopVehicle: boolean;
  shouldTriggerContextButton: boolean;
}

export function resolveMissionAutoPlayDirective(
  snapshot: MissionAutoPlaySnapshot
): MissionAutoPlayDirective {
  if (snapshot.isMissionDone) {
    return {
      action: 'idle',
      bannerMl: 'മിഷൻ പൂർത്തിയായി!',
      shouldStopVehicle: true,
      shouldTriggerContextButton: false,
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
    };
  }

  const atStop = snapshot.distanceToActiveStopM <= 11.5;
  if (!atStop) {
    return {
      action: 'drive_to_stop',
      bannerMl: `ഓട്ടോ-പ്ലേ: ${snapshot.activeStopLabelMl}-ലേക്ക് നീങ്ങുന്നു (${Math.round(snapshot.distanceToActiveStopM)}m)`,
      shouldStopVehicle: false,
      shouldTriggerContextButton: false,
    };
  }

  switch (snapshot.vehicleKind) {
    case 'ambulance':
      return {
        action: 'deliver_medical',
        bannerMl: `ഓട്ടോ-പ്ലേ: ${snapshot.activeStopLabelMl}-ൽ മെഡിക്കൽ കിറ്റ് നൽകുന്നു`,
        shouldStopVehicle: true,
        shouldTriggerContextButton: true,
      };
    case 'fireforce':
      return {
        action: 'spray_fire_cannon',
        bannerMl: `ഓട്ടോ-പ്ലേ: ${snapshot.activeStopLabelMl}-ൽ വാട്ടർ കാനൺ ഉപയോഗിക്കുന്നു`,
        shouldStopVehicle: true,
        shouldTriggerContextButton: true,
      };
    case 'jcb':
      return {
        action: 'clear_jcb_debris',
        bannerMl: `ഓട്ടോ-പ്ലേ: ${snapshot.activeStopLabelMl}-ലെ തടസ്സം നീക്കുന്നു`,
        shouldStopVehicle: true,
        shouldTriggerContextButton: true,
      };
    case 'helicopter':
      return {
        action: 'winch_air_drop',
        bannerMl: `ഓട്ടോ-പ്ലേ: ${snapshot.activeStopLabelMl}-ൽ വിഞ്ച് വഴി റിലീഫ് കിറ്റ് ഇറക്കുന്നു`,
        shouldStopVehicle: true,
        shouldTriggerContextButton: true,
      };
    case 'boat':
      return {
        action: 'boat_shore_deliver',
        bannerMl: `ഓട്ടോ-പ്ലേ: ${snapshot.activeStopLabelMl}-ൽ ബോട്ട് വഴി റിലീഫ് കിറ്റ് കൈമാറുന്നു`,
        shouldStopVehicle: true,
        shouldTriggerContextButton: true,
      };
    case 'car':
    default:
      return {
        action: 'broadcast_announcement',
        bannerMl: `ഓട്ടോ-പ്ലേ: ${snapshot.activeStopLabelMl}-ൽ അനൗൺസ്‌മെന്റ് നടത്തുന്നു`,
        shouldStopVehicle: true,
        shouldTriggerContextButton: true,
      };
  }
}
