import type { KeralaCityVehicleId } from '../../storage/passes-rewards/featureUnlockStore';

export type ContextSteeringScheme = 'wheel' | 'buttons' | 'tilt';
export type ContextControlDeckMode =
  | 'ground_drive'
  | 'jcb_excavator'
  | 'crane_hoist'
  | 'helicopter_flight'
  | 'marine_boat'
  | 'on_foot_pov';

export interface VehicleControlProfile {
  deckMode: ContextControlDeckMode;
  defaultSteering: ContextSteeringScheme;
  labelMl: string;
  labelEn: string;
  hintMl: string;
}

/**
 * Context-aware default control profiles automatically applied whenever
 * the player enters a vehicle or walks on foot (while still permitting
 * manual customization of wheel/buttons/tilt for ground vehicles).
 */
export function getDefaultControlProfile(
  vehicleKind: KeralaCityVehicleId,
  onFootOrGarden: boolean
): VehicleControlProfile {
  if (onFootOrGarden) {
    return {
      deckMode: 'on_foot_pov',
      defaultSteering: 'wheel',
      labelMl: 'നടത്തം · ജോയ്സ്റ്റിക് + ലുക്ക് + ജമ്പ്',
      labelEn: 'On-Foot · Joystick + Drag Look + Sprint/Jump',
      hintMl: 'ഇടത് ജോയ്സ്റ്റിക് നടക്കാൻ · വലത് സ്വൈപ്പ് നോക്കാൻ · സ്പ്രിന്റ്/ജമ്പ്/ഫ്ലാഷ്‌ലൈറ്റ്',
    };
  }
  if (vehicleKind === 'boat') {
    return {
      deckMode: 'marine_boat',
      defaultSteering: 'wheel',
      labelMl: 'മറൈൻ ബോട്ട് കൺട്രോൾ',
      labelEn: 'Marine Boat Deck · Throttle + Rudder + Anchor',
      hintMl: 'ത്രോട്ടിൽ/റിവേഴ്സ് ലിവർ · റഡർ സ്റ്റിയറിംഗ് · ആങ്കർ & റിലീഫ് ഡെലിവറി',
    };
  }
  if (vehicleKind === 'helicopter') {
    return {
      deckMode: 'helicopter_flight',
      defaultSteering: 'buttons',
      labelMl: 'ഹെലികോപ്റ്റർ 6-DOF + വിഞ്ച് കൺട്രോൾ',
      labelEn: 'Helicopter 6-DOF Flight & Winch Deck',
      hintMl: 'ഓട്ടോ-ഹോവർ · റോടർ സ്റ്റാർട്ട് · വിഞ്ച് ഡ്രോപ്പ് · ഡ്യുവൽ സ്റ്റിക്ക്',
    };
  }
  if (vehicleKind === 'jcb') {
    return {
      deckMode: 'jcb_excavator',
      defaultSteering: 'wheel',
      labelMl: 'JCB ഡ്രൈവ് + ഫ്രണ്ട്/ബാക്ക് എക്സ്കവേറ്റർ',
      labelEn: 'JCB Drive + Front Loader / Rear Backhoe',
      hintMl: 'സ്റ്റിയറിംഗ് + പെഡലുകൾ · I/J/K/L & U/O അല്ലെങ്കിൽ ഡ്യുവൽ സ്റ്റിക്ക്',
    };
  }
  if (vehicleKind === 'crane') {
    return {
      deckMode: 'crane_hoist',
      defaultSteering: 'wheel',
      labelMl: 'മൊബൈൽ ക്രെയിൻ · ടററ്റ് + ബൂം + ഹുക്ക്',
      labelEn: 'Mobile Crane · Turret + Boom + Winch Hook',
      hintMl: 'ഔട്ട്‌റിഗ്ഗർ ജാക്കുകൾ · ബൂം ഉയർത്തൽ · ടററ്റ് തിരിക്കൽ · ഹുക്ക് ലിഫ്റ്റ്',
    };
  }
  return {
    deckMode: 'ground_drive',
    defaultSteering: 'wheel',
    labelMl: 'സ്റ്റിയറിംഗ് വീൽ + പെഡലുകൾ',
    labelEn: 'Steering Wheel + Pedals',
    hintMl: 'സ്റ്റിയറിംഗ് വീൽ · ക്രൂയിസ് · വൈപ്പർ · ഹസാർഡ് · സെൻസിറ്റിവിറ്റി',
  };
}
