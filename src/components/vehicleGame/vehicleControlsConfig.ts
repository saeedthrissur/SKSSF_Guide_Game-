import type { KeralaCityVehicleId } from '../../utils/featureUnlockStore';

export type ContextSteeringScheme = 'wheel' | 'buttons' | 'tilt';
export type ContextControlDeckMode = 'ground_drive' | 'jcb_excavator' | 'helicopter_flight' | 'on_foot_pov';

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
 * manual customization of wheel/arrows/tilt for ground vehicles).
 */
export function getDefaultControlProfile(
  vehicleKind: KeralaCityVehicleId,
  onFootOrGarden: boolean
): VehicleControlProfile {
  if (onFootOrGarden) {
    return {
      deckMode: 'on_foot_pov',
      defaultSteering: 'wheel',
      labelMl: 'നടത്തം · ജോയ്സ്റ്റിക് + ലുക്ക്',
      labelEn: 'On-Foot · Joystick + Drag Look',
      hintMl: 'ഇടത് ജോയ്സ്റ്റിക് നടക്കാൻ · വലത് സ്വൈപ്പ് തിരിഞ്ഞുനോക്കാൻ (PC: WASD + Mouse)',
    };
  }
  if (vehicleKind === 'helicopter') {
    return {
      deckMode: 'helicopter_flight',
      defaultSteering: 'buttons',
      labelMl: 'ഹെലികോപ്റ്റർ ഫ്ലൈറ്റ് കൺട്രോൾ',
      labelEn: 'Helicopter 6-DOF Flight Deck',
      hintMl: 'ഉയരാൻ/താഴാൻ + മുന്നോട്ട്/പിന്നോട്ട് + സ്ട്രാഫ് + യോ തിരിക്കൽ',
    };
  }
  if (vehicleKind === 'jcb') {
    return {
      deckMode: 'jcb_excavator',
      defaultSteering: 'wheel',
      labelMl: 'JCB ഡ്രൈവ് + ഫ്രണ്ട്/ബാക്ക് എക്സ്കവേറ്റർ',
      labelEn: 'JCB Drive + Front Loader / Rear Backhoe',
      hintMl: 'സ്റ്റിയറിംഗ് + പെഡലുകൾ · ഫ്രണ്ട് ലോഡറും റിയർ ബാക്ക്ഹോയും മാറ്റാം',
    };
  }
  return {
    deckMode: 'ground_drive',
    defaultSteering: 'wheel',
    labelMl: 'സ്റ്റിയറിംഗ് വീൽ + പെഡലുകൾ',
    labelEn: 'Steering Wheel + Pedals',
    hintMl: 'സ്റ്റിയറിംഗ് വീൽ ഉപയോഗിച്ച് തിരിക്കുക · ആക്സിലറേറ്റർ/ബ്രേക്ക്',
  };
}
