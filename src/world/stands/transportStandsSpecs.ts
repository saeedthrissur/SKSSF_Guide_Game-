/**
 * Public Transport Stands Registry
 *
 * Dedicated sheltered bays placed cleanly clear of roadways and waterways:
 *  1. KSRTC Bus Terminal Stand (near NH-66 East Service Road & Station East approach)
 *  2. Private Bus Stand (near NH-66 South Service Road & Theeranagar plaza)
 *  3. Auto-Rickshaw Stand (near Malabar Station South approach)
 *  4. Taxi Stand (near Airport Approach & NH-66 North Service Road)
 */

export type TransportStandKind = 'ksrtc_bus' | 'private_bus' | 'auto_stand' | 'taxi_stand';

export interface TransportStandSpec {
  id: string;
  kind: TransportStandKind;
  nameMl: string;
  nameAr: string;
  nameEn: string;
  subtitleMl: string;
  x: number;
  z: number;
  headingRad: number;
  accentHex: number;
  roofHex: number;
  bayLengthM: number;
  bayDepthM: number;
  keywords: string[];
}

export const TRANSPORT_STAND_SPECS: readonly TransportStandSpec[] = [
  {
    id: 'stand_ksrtc_terminal',
    kind: 'ksrtc_bus',
    nameMl: 'കെ.എസ്.ആർ.ടി.സി ബസ് ടെർമിനൽ സ്റ്റാൻഡ്',
    nameAr: 'مَوْقِفُ حَافِلَاتِ كَيْرَالِي الْعَامَّةِ',
    nameEn: 'KSRTC Bus Terminal Stand',
    subtitleMl: 'NH-66 സർവീസ് റോഡ് · സ്റ്റേഷൻ ഈസ്റ്റ് ടെർമിനൽ',
    x: 331,
    z: -42,
    headingRad: -Math.PI * 0.5,
    accentHex: 0xdc2626,
    roofHex: 0x991b1b,
    bayLengthM: 22,
    bayDepthM: 12,
    keywords: ['ksrtc', 'bus stand', 'terminal', 'കെ.എസ്.ആർ.ടി.സി', 'ബസ് സ്റ്റാൻഡ്', 'ടെർമിനൽ'],
  },
  {
    id: 'stand_private_bus',
    kind: 'private_bus',
    nameMl: 'മലബാർ പ്രൈവറ്റ് ബസ് സ്റ്റാൻഡ്',
    nameAr: 'مَوْقِفُ الْحَافِلَاتِ الْخَاصَّةِ',
    nameEn: 'Private Bus Stand',
    subtitleMl: 'NH-66 തെക്കൻ സർവീസ് റോഡ് · തീരനഗർ ജംഗ്ഷൻ',
    x: 42,
    z: 186,
    headingRad: 0,
    accentHex: 0x0284c7,
    roofHex: 0x0369a1,
    bayLengthM: 19,
    bayDepthM: 11,
    keywords: ['private bus', 'bus stand', 'പ്രൈവറ്റ് ബസ്', 'ബസ് സ്റ്റാൻഡ്', 'തീരനഗർ'],
  },
  {
    id: 'stand_auto_rickshaw',
    kind: 'auto_stand',
    nameMl: 'ഓട്ടോ-റിക്ഷാ സ്റ്റാൻഡ് (സൗത്ത് സ്റ്റേഷൻ)',
    nameAr: 'مَوْقِفُ عَرَبَاتِ الْأَوْتُو',
    nameEn: 'Auto-Rickshaw Stand',
    subtitleMl: 'സൗത്ത് റെയിൽവേ സ്റ്റേഷൻ അപ്രോച്ച്',
    x: -92,
    z: 298,
    headingRad: Math.PI * 0.5,
    accentHex: 0xd97706,
    roofHex: 0x0f172a,
    bayLengthM: 14,
    bayDepthM: 7.5,
    keywords: ['auto', 'auto stand', 'rickshaw', 'ഓട്ടോ', 'ഓട്ടോ സ്റ്റാൻഡ്'],
  },
  {
    id: 'stand_taxi_airport',
    kind: 'taxi_stand',
    nameMl: 'ടാക്സി സ്റ്റാൻഡ് (എയർപോർട്ട് അപ്രോച്ച്)',
    nameAr: 'مَوْقِفُ سَيَّارَاتِ الْأُجْرَةِ',
    nameEn: 'Airport Taxi Stand',
    subtitleMl: 'NH-66 വടക്കൻ സർവീസ് റോഡ് · എയർപോർട്ട് കവാടം',
    x: -74,
    z: -278,
    headingRad: Math.PI * 0.5,
    accentHex: 0x059669,
    roofHex: 0x065f46,
    bayLengthM: 16,
    bayDepthM: 8.5,
    keywords: ['taxi', 'cab', 'taxi stand', 'ടാക്സി', 'ടാക്സി സ്റ്റാൻഡ്', 'airport'],
  },
] as const;
