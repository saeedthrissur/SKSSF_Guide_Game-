/**
 * Authentic Kerala Bus Fleet Livery Registry (8 Iconic Services — Step 8)
 * Pure data module — ZERO Three.js imports (safe for 2D UI, Phone Timetable & Home Screen bundle).
 */

export type KeralaBusLiveryId =
  | 'ksrtc_ordinary'
  | 'ksrtc_super_fast'
  | 'ksrtc_super_deluxe'
  | 'ksrtc_minnal'
  | 'private_blue_local'
  | 'private_pink_limited'
  | 'private_green_intertown'
  | 'white_tourist';

export interface KeralaBusLiverySpec {
  id: KeralaBusLiveryId;
  nameMl: string;
  shortMl: string;
  englishLabel: string;
  operatorCategory: 'ksrtc' | 'private' | 'tourist';
  routeBoardMl: string;
  primaryHex: number;
  secondaryHex: number;
  stripeHex: number;
  roofHex: number;
  hasRoofAc: boolean;
  topSpeedKmh: number;
  badgeColorClass: string;
}

export const KERALA_BUS_FLEET: readonly KeralaBusLiverySpec[] = [
  {
    id: 'ksrtc_ordinary',
    nameMl: 'കെ.എസ്.ആർ.ടി.സി ഓർഡിനറി / സിറ്റി',
    shortMl: 'KSRTC ഓർഡിനറി',
    englishLabel: 'KSRTC Ordinary / City',
    operatorCategory: 'ksrtc',
    routeBoardMl: 'ഓഫീസ്പടി — താഴത്തങ്ങാടി — ഹാർബർ',
    primaryHex: 0xc81e1e,
    secondaryHex: 0xfacc15,
    stripeHex: 0xfef08a,
    roofHex: 0xe2e8f0,
    hasRoofAc: false,
    topSpeedKmh: 58,
    badgeColorClass: 'bg-red-600 text-amber-200',
  },
  {
    id: 'ksrtc_super_fast',
    nameMl: 'കെ.എസ്.ആർ.ടി.സി സൂപ്പർ ഫാസ്റ്റ്',
    shortMl: 'KSRTC സൂപ്പർ ഫാസ്റ്റ്',
    englishLabel: 'KSRTC Super Fast',
    operatorCategory: 'ksrtc',
    routeBoardMl: 'മലബാർ — എയർപോർട്ട് — കോഴിക്കോട്',
    primaryHex: 0xb91c1c,
    secondaryHex: 0xfef3c7,
    stripeHex: 0x1d4ed8,
    roofHex: 0xf8fafc,
    hasRoofAc: false,
    topSpeedKmh: 70,
    badgeColorClass: 'bg-rose-700 text-amber-100',
  },
  {
    id: 'ksrtc_super_deluxe',
    nameMl: 'കെ.എസ്.ആർ.ടി.സി സൂപ്പർ ഡീലക്സ് എക്സ്പ്രസ്',
    shortMl: 'KSRTC സൂപ്പർ ഡീലക്സ്',
    englishLabel: 'KSRTC Super Deluxe / Express',
    operatorCategory: 'ksrtc',
    routeBoardMl: 'മലബാർ — എറണാകുളം — തിരുവനന്തപുരം',
    primaryHex: 0x1e3a8a,
    secondaryHex: 0xe2e8f0,
    stripeHex: 0xf97316,
    roofHex: 0xf1f5f9,
    hasRoofAc: true,
    topSpeedKmh: 78,
    badgeColorClass: 'bg-blue-800 text-orange-200',
  },
  {
    id: 'ksrtc_minnal',
    nameMl: 'കെ.എസ്.ആർ.ടി.സി മിന്നൽ സൂപ്പർ എക്സ്പ്രസ്',
    shortMl: 'KSRTC മിന്നൽ',
    englishLabel: 'KSRTC Minnal',
    operatorCategory: 'ksrtc',
    routeBoardMl: 'മിന്നൽ · മലബാർ — കൊച്ചി — തിരുവനന്തപുരം',
    primaryHex: 0x0f172a,
    secondaryHex: 0xdc2626,
    stripeHex: 0xf59e0b,
    roofHex: 0x1e293b,
    hasRoofAc: true,
    topSpeedKmh: 84,
    badgeColorClass: 'bg-slate-900 text-amber-300',
  },
  {
    id: 'private_blue_local',
    nameMl: 'പ്രൈവറ്റ് ബ്ലൂ ലോക്കൽ ബസ്',
    shortMl: 'ബ്ലൂ ലോക്കൽ ബസ്',
    englishLabel: 'Private Blue Local',
    operatorCategory: 'private',
    routeBoardMl: 'ഓഫീസ്പടി — കുന്നുമ്മൽ — തോണിപ്പറമ്പ്',
    primaryHex: 0x0284c7,
    secondaryHex: 0xf8fafc,
    stripeHex: 0x0ea5e9,
    roofHex: 0xf1f5f9,
    hasRoofAc: false,
    topSpeedKmh: 62,
    badgeColorClass: 'bg-sky-600 text-white',
  },
  {
    id: 'private_pink_limited',
    nameMl: 'പിങ്ക് / റെഡ് ലിമിറ്റഡ് സ്റ്റോപ്പ് ബസ്',
    shortMl: 'പിങ്ക് ലിമിറ്റഡ് സ്റ്റോപ്പ്',
    englishLabel: 'Pink / Red Limited Stop',
    operatorCategory: 'private',
    routeBoardMl: 'ലിമിറ്റഡ് സ്റ്റോപ്പ് · ടൗൺ — എയർപോർട്ട്',
    primaryHex: 0xdb2777,
    secondaryHex: 0xfce7f3,
    stripeHex: 0xe11d48,
    roofHex: 0xfdf2f8,
    hasRoofAc: false,
    topSpeedKmh: 68,
    badgeColorClass: 'bg-pink-600 text-white',
  },
  {
    id: 'private_green_intertown',
    nameMl: 'ഗ്രീൻ ഇന്റർ-ടൗൺ ബസ്',
    shortMl: 'ഗ്രീൻ ഇന്റർ-ടൗൺ',
    englishLabel: 'Green Inter-town',
    operatorCategory: 'private',
    routeBoardMl: 'ഇന്റർ-ടൗൺ · മലബാർ — ഇൻഡസ്ട്രിയൽ — ഹാർബർ',
    primaryHex: 0x059669,
    secondaryHex: 0xecfdf5,
    stripeHex: 0xfacc15,
    roofHex: 0xf0fdf4,
    hasRoofAc: false,
    topSpeedKmh: 66,
    badgeColorClass: 'bg-emerald-600 text-white',
  },
  {
    id: 'white_tourist',
    nameMl: 'വൈറ്റ് ടൂറിസ്റ്റ് കോച്ച് ബസ്',
    shortMl: 'വൈറ്റ് ടൂറിസ്റ്റ് ബസ്',
    englishLabel: 'White Tourist Coach',
    operatorCategory: 'tourist',
    routeBoardMl: 'മലബാർ ഹെറിറ്റേജ് ടൂറിസ്റ്റ് കോച്ച്',
    primaryHex: 0xf8fafc,
    secondaryHex: 0x0d9488,
    stripeHex: 0xf59e0b,
    roofHex: 0xffffff,
    hasRoofAc: true,
    topSpeedKmh: 76,
    badgeColorClass: 'bg-slate-100 text-teal-800',
  },
];

export function getKeralaBusSpec(id: KeralaBusLiveryId): KeralaBusLiverySpec {
  return KERALA_BUS_FLEET.find((b) => b.id === id) ?? KERALA_BUS_FLEET[0];
}
