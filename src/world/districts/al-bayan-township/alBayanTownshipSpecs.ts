/**
 * Al-Bayan Township (അൽ ബയാൻ ടൗൺഷിപ്പ്) — Master Spatial & 13-Zone Specification
 *
 * Pure TypeScript data module (ZERO Three.js imports) defining the dedicated
 * Al-Bayan Township district within Kairali (Kerala), India.
 *
 * Spatial guarantees:
 *  - Located on the pristine East Green Plateau (x ∈ [402, 514], z ∈ [-178, +178])
 *  - >= 40m clear of East Railway Corridor (x = 372)
 *  - >= 30m safely inside island coastline (radius 560m)
 *  - 14 flagship compounds covering ALL 13 Zones from the Al-Bayan Township Plan:
 *    - >= 10m road buffer from Al-Bayan Spine Avenue (x = 458, halfWidth 5.2m)
 *    - >= 16m inter-compound clearance along Z (50m pitch, 34m compound length)
 *    - Individual compound wall (ചുറ്റുമതിൽ), entrance archway (കവാടം), animated double gate
 *      (open ONLY in Free Roam), and internal car parking bay inside every compound!
 *  - Strictly aniconic, family-friendly, zero real-world personal names, full Arabic tashkeel.
 */

export type AlBayanZoneCategory =
  | 'spiritual_cultural'
  | 'educational'
  | 'healthcare_welfare'
  | 'residential_sufi_village'
  | 'commercial'
  | 'farming'
  | 'technology_energy'
  | 'industrial_eco'
  | 'science_observatory'
  | 'governance_waqf'
  | 'sports_recreation'
  | 'infrastructure_eco'
  | 'community_empowerment';

export interface AlBayanCompoundSpec {
  id: string;
  zoneNumber: number;
  category: AlBayanZoneCategory;
  /** Malayalam primary display title */
  nameMl: string;
  /** English display title */
  nameEn: string;
  /** Full-tashkeel Arabic architectural title */
  arabicTitle: string;
  /** Malayalam subtitle describing the constituent facilities from the Al-Bayan plan */
  subtitleMl: string;
  /** World X center of compound */
  x: number;
  /** World Z center of compound */
  z: number;
  /** Side relative to central spine avenue (x = 458): -1 = West row (faces +X), +1 = East row (faces -X) */
  roadSide: -1 | 1;
  /** Compound footprint half-width along X (meters) */
  compoundHalfX: number;
  /** Compound footprint half-depth along Z (meters) */
  compoundHalfZ: number;
  /** Primary accent hex color */
  accentHex: number;
  /** Architectural style archetype for 3D procedural builder */
  archetype:
    | 'grand_masjid'
    | 'sufi_retreat_heritage'
    | 'she_university_campus'
    | 'madrasa_schools_hostel'
    | 'specialty_hospital_wellness'
    | 'offgrid_sufi_village'
    | 'residential_villas_market'
    | 'organic_farming_greenhouse'
    | 'cyber_renewable_park'
    | 'eco_industrial_hub'
    | 'science_observatory'
    | 'governance_waqf_hall'
    | 'sports_academy_stadium'
    | 'infra_helipad_empowerment';
  /** Off-grid eco zone flag (zero grid electricity / zero petrol vehicles signposted) */
  isOffGridEco?: boolean;
  /** Search keywords for 2D/3D Map & GPS navigation */
  keywords: string[];
}

export const AL_BAYAN_DISTRICT_SPEC = {
  id: 'al_bayan_township',
  stateMl: 'കൈരളി സംസ്ഥാനം',
  stateEn: 'Kairali State',
  nameMl: 'അൽ ബയാൻ ടൗൺഷിപ്പ് ജില്ല',
  shortNameMl: 'അൽ ബയാൻ ടൗൺഷിപ്പ്',
  nameEn: 'Al-Bayan Township District',
  arabicName: 'مَدِينَةُ الْبَيَانِ التَّعْلِيمِيَّةِ',
  subtitleMl: '13 മേഖലകൾ · ആത്മീയ-വിദ്യാഭ്യാസ-ഹരിത ടൗൺഷിപ്പ്',
  centerX: 458,
  centerZ: 0,
  spineRoadX: 458,
  spineMinZ: -172,
  spineMaxZ: 172,
  spineHalfWidth: 5.2,
  bounds: {
    minX: 404,
    maxX: 514,
    minZ: -178,
    maxZ: 178,
  },
  /** Safe Free Roam spawn point right in front of Grand Masjid Avenue */
  spawnPoint: {
    x: 455.5,
    z: -145,
    headingRad: 0,
  },
  /** Emergency Helipad coordinates inside Infrastructure Zone (Zone 12) */
  helipad: {
    x: 490.6,
    z: 157.4,
    radiusM: 8.5,
  },
} as const;

export const AL_BAYAN_COMPOUNDS: readonly AlBayanCompoundSpec[] = [
  // ======================== WEST ROW (x = 428, faces East toward Spine x = 458) ========================
  {
    id: 'albayan_grand_masjid',
    zoneNumber: 1,
    category: 'spiritual_cultural',
    nameMl: 'അൽ ബയാൻ ഗ്രാൻഡ് മസ്ജിദ് & സൂഫി ലൈബ്രറി',
    nameEn: 'Al-Bayan Grand Masjid & Sufi Library',
    arabicTitle: 'مَسْجِدُ الْبَيَانِ الْكَبِيرُ وَمَكْتَبَةُ التَّصَوُّفِ',
    subtitleMl: 'വിശാലമായ പ്രാർത്ഥനാ ഹാൾ · സൂഫി ലൈബ്രറി · പരിസ്ഥിതി സൗഹൃദ രൂപകൽപ്പന',
    x: 428,
    z: -150,
    roadSide: -1,
    compoundHalfX: 12,
    compoundHalfZ: 17,
    accentHex: 0x059669,
    archetype: 'grand_masjid',
    keywords: ['al bayan', 'അൽ ബയാൻ', 'masjid', 'grand masjid', 'sufi library', 'മസ്ജിദ്', 'ആത്മീയം'],
  },
  {
    id: 'albayan_sufi_retreat_heritage',
    zoneNumber: 1,
    category: 'spiritual_cultural',
    nameMl: 'സൂഫി റിട്രീറ്റ് · ശുഹദാ മ്യൂസിയം & പൈതൃക ഗ്രാമം',
    nameEn: 'Sufi Retreat, Shuhada Museum & Living Heritage Village',
    arabicTitle: 'مَرْكَزُ السَّكِينَةِ وَمَتْحَفُ الشُّهَدَاءِ وَمَمَرُّ شَمْسِ الْعُلَمَاءِ',
    subtitleMl: 'ധ്യാന ക്യാബിനുകൾ · ഇന്റർഫെയ്ത്ത് പീസ് ഗാർഡൻ · പണ്ഡിത സ്മാരക ഇടനാഴി',
    x: 428,
    z: -100,
    roadSide: -1,
    compoundHalfX: 12,
    compoundHalfZ: 17,
    accentHex: 0x0d9488,
    archetype: 'sufi_retreat_heritage',
    keywords: ['sufi retreat', 'shuhada', 'museum', 'interfaith', 'heritage', 'സൂഫി', 'ശുഹദാ', 'മ്യൂസിയം', 'പൈതൃകം'],
  },
  {
    id: 'albayan_she_university',
    zoneNumber: 2,
    category: 'educational',
    nameMl: 'ഷീ ക്യാമ്പസ് & ഇസ്‌ലാമിക് യൂണിവേഴ്സിറ്റി',
    nameEn: 'SHE Campus & Islamic University',
    arabicTitle: 'جَامِعَةُ الْبَيَانِ الْإِسْلَامِيَّةُ وَمُجَمَّعُ التَّعْلِيمِ',
    subtitleMl: 'നിയമം · ശാസ്ത്രം · ഇസ്‌ലാമിക പഠനം · മീഡിയ സ്റ്റുഡിയോ & ഗവേഷണ കേന്ദ്രം',
    x: 428,
    z: -50,
    roadSide: -1,
    compoundHalfX: 12,
    compoundHalfZ: 17,
    accentHex: 0x1d4ed8,
    archetype: 'she_university_campus',
    keywords: ['she campus', 'university', 'college', 'education', 'ഷീ ക്യാമ്പസ്', 'യൂണിവേഴ്സിറ്റി', 'വിദ്യാഭ്യാസം'],
  },
  {
    id: 'albayan_madrasa_schools',
    zoneNumber: 2,
    category: 'educational',
    nameMl: 'മദ്റസകൾ, സ്കൂളുകൾ & ആൺ-പെൺ ഹോസ്റ്റലുകൾ',
    nameEn: 'Madrasas, Schools, Vocational Academy & Hostels',
    arabicTitle: 'مَدَارِسُ الْبَيَانِ وَمَعْهَدُ الْمَهَارَاتِ وَالسَّكَنُ الطُّلَّابِيُّ',
    subtitleMl: 'പ്രത്യേക ആൺ-പെൺ മദ്റസകൾ · തൊഴിൽ പരിശീലനം · അധ്യാപക പരിശീലന കേന്ദ്രം',
    x: 428,
    z: 0,
    roadSide: -1,
    compoundHalfX: 12,
    compoundHalfZ: 17,
    accentHex: 0x2563eb,
    archetype: 'madrasa_schools_hostel',
    keywords: ['madrasa', 'school', 'hostel', 'vocational', 'മദ്റസ', 'സ്കൂൾ', 'ഹോസ്റ്റൽ', 'അക്കാദമി'],
  },
  {
    id: 'albayan_hospital_wellness',
    zoneNumber: 3,
    category: 'healthcare_welfare',
    nameMl: 'സ്പെഷ്യാലിറ്റി ആശുപത്രി & ഹോളിസ്റ്റിക് വെൽനസ്',
    nameEn: 'Specialty Hospital, Counseling & Care Sanctuary',
    arabicTitle: 'مُسْتَشْفَى الْبَيَانِ التَّخَصُّصِيُّ وَمَرْكَزُ الرِّعَايَةِ',
    subtitleMl: 'കൗൺസിലിംഗ് · മാനസികാരോഗ്യ കേന്ദ്രം · വയോജന-ശിശു-ഭിന്നശേഷി പരിചരണം',
    x: 428,
    z: 50,
    roadSide: -1,
    compoundHalfX: 12,
    compoundHalfZ: 17,
    accentHex: 0x0284c7,
    archetype: 'specialty_hospital_wellness',
    keywords: ['hospital', 'wellness', 'counseling', 'elderly', 'care', 'ആശുപത്രി', 'ആരോഗ്യം', 'വെൽനസ്'],
  },
  {
    id: 'albayan_offgrid_sufi_village',
    zoneNumber: 4,
    category: 'residential_sufi_village',
    nameMl: 'ഓഫ്-ഗ്രിഡ് ഇക്കോ സൂഫി വില്ലേജ്',
    nameEn: 'Off-Grid Eco Sufi Village (Zero-Grid Sanctuary)',
    arabicTitle: 'قَرْيَةُ الصُّوفِيَّةِ الْبِيئِيَّةُ الصَّدِيقَةُ لِلْأَرْضِ',
    subtitleMl: 'വൈദ്യുതി-പെട്രോൾ വാഹന വിമുക്തം · പ്രകൃതിദത്ത ഭവനങ്ങൾ · പൊതു പൂന്തോട്ടങ്ങൾ',
    x: 428,
    z: 100,
    roadSide: -1,
    compoundHalfX: 12,
    compoundHalfZ: 17,
    accentHex: 0x65a30d,
    archetype: 'offgrid_sufi_village',
    isOffGridEco: true,
    keywords: ['sufi village', 'off grid', 'eco', 'residential', 'സൂഫി വില്ലേജ്', 'ഇക്കോ', 'താമസം'],
  },
  {
    id: 'albayan_governance_waqf',
    zoneNumber: 10,
    category: 'governance_waqf',
    nameMl: 'ഭരണകേന്ദ്രം · വഖഫ് ഓഫീസ് & കമ്മ്യൂണിറ്റി കൗൺസിൽ',
    nameEn: 'Governance Hub, Charity & Waqf Office',
    arabicTitle: 'مَرْكَزُ الْإِدَارَةِ وَمَكْتَبُ الْوَقْفِ وَالشُّورَى',
    subtitleMl: 'അഡ്മിനിസ്ട്രേറ്റീവ് ഹബ് · ചാരിറ്റി-വഖഫ് ഓഫീസ് · കമ്മ്യൂണിറ്റി കൗൺസിൽ ഹാൾ',
    x: 428,
    z: 150,
    roadSide: -1,
    compoundHalfX: 12,
    compoundHalfZ: 17,
    accentHex: 0x4338ca,
    archetype: 'governance_waqf_hall',
    keywords: ['governance', 'waqf', 'charity', 'council', 'ഭരണം', 'വഖഫ്', 'കൗൺസിൽ', 'ഓഫീസ്'],
  },

  // ======================== EAST ROW (x = 488, faces West toward Spine x = 458) ========================
  {
    id: 'albayan_science_observatory',
    zoneNumber: 9,
    category: 'science_observatory',
    nameMl: 'ശാസ്ത്ര മ്യൂസിയം & വാനനിരീക്ഷണാലയം',
    nameEn: 'Islamic Science Museum & Astronomical Observatory',
    arabicTitle: 'مَرْصَدُ الْبَيَانِ الْفَلَكِيُّ وَمَتْحَفُ الْعُلُومِ',
    subtitleMl: 'സുസ്ഥിര ഗവേഷണ ലാബുകൾ · ഇസ്‌ലാമിക് സയൻസ് മ്യൂസിയം · ഒബ്സർവേറ്ററി ഡോം',
    x: 488,
    z: -150,
    roadSide: 1,
    compoundHalfX: 12,
    compoundHalfZ: 17,
    accentHex: 0x4f46e5,
    archetype: 'science_observatory',
    keywords: ['science', 'observatory', 'astronomy', 'lab', 'ശാസ്ത്രം', 'വാനനിരീക്ഷണാലയം', 'മ്യൂസിയം'],
  },
  {
    id: 'albayan_cyber_renewable',
    zoneNumber: 7,
    category: 'technology_energy',
    nameMl: 'സൈബർ സെന്റർ & റിന്യൂവബിൾ എനർജി പാർക്ക്',
    nameEn: 'Cyber Center, Renewable Energy Park & Tech Hub',
    arabicTitle: 'حَدِيقَةُ الطَّاقَةِ الْمُتَجَدِّدَةِ وَمَرْكَزُ التِّقْنِيَةِ',
    subtitleMl: 'സോളാർ-വിൻഡ്-ബയോഗ്യാസ് · സ്മാർട്ട് കമാൻഡ് സെന്റർ · ഡിജിറ്റൽ മീഡിയ സ്റ്റുഡിയോ',
    x: 488,
    z: -100,
    roadSide: 1,
    compoundHalfX: 12,
    compoundHalfZ: 17,
    accentHex: 0x0891b2,
    archetype: 'cyber_renewable_park',
    keywords: ['cyber', 'technology', 'solar', 'wind', 'renewable', 'energy', 'സൈബർ', 'സാങ്കേതികവിദ്യ', 'സോളാർ'],
  },
  {
    id: 'albayan_commercial_villas',
    zoneNumber: 5,
    category: 'commercial',
    nameMl: 'വാണിജ്യ മാർക്കറ്റ് · മോഡേൺ വില്ലകൾ & ടൂറിസം ഹബ്',
    nameEn: 'Commercial Market, Co-Working & Residential Villas',
    arabicTitle: 'سُوقُ الْبَيَانِ التِّجَارِيُّ وَمَرْكَزُ السِّيَاحَةِ',
    subtitleMl: 'പ്രാദേശിക മാർക്കറ്റ് · കോ-വർക്കിംഗ് സ്പേസ് · ടൂറിസം ഓഫീസ് · താമസ വില്ലകൾ',
    x: 488,
    z: -50,
    roadSide: 1,
    compoundHalfX: 12,
    compoundHalfZ: 17,
    accentHex: 0xd97706,
    archetype: 'residential_villas_market',
    keywords: ['commercial', 'market', 'tourism', 'villa', 'apartment', 'വാണിജ്യം', 'മാർക്കറ്റ്', 'ടൂറിസം'],
  },
  {
    id: 'albayan_organic_farming',
    zoneNumber: 6,
    category: 'farming',
    nameMl: 'ജൈവ കൃഷി ഫാം · ഗ്രീൻഹൗസ് & കർഷക വിപണി',
    nameEn: 'Organic Educational Farm, Greenhouses & Farmers Market',
    arabicTitle: 'مَزْرَعَةُ الْبَيَانِ الْعُضْوِيَّةُ وَالْبُيُوتُ الْمَحْمِيَّةُ',
    subtitleMl: 'ജൈവ വിദ്യാഭ്യാസ ഫാമുകൾ · ഗ്രീൻഹൗസുകൾ · പ്രതിവാര കർഷക വിപണി',
    x: 488,
    z: 0,
    roadSide: 1,
    compoundHalfX: 12,
    compoundHalfZ: 17,
    accentHex: 0x16a34a,
    archetype: 'organic_farming_greenhouse',
    keywords: ['farming', 'organic', 'greenhouse', 'farmers market', 'കൃഷി', 'ജൈവ', 'ഗ്രീൻഹൗസ്'],
  },
  {
    id: 'albayan_eco_industrial',
    zoneNumber: 8,
    category: 'industrial_eco',
    nameMl: 'ഇക്കോ-വ്യവസായ പാർക്ക് & ഹരിത പരിശീലന കേന്ദ്രം',
    nameEn: 'Eco-Friendly Manufacturing & Green Industry Hub',
    arabicTitle: 'مَجْمَعُ الصِّنَاعَاتِ الْخَضْرَاءِ وَالتَّدْرِيبِ',
    subtitleMl: 'പരിസ്ഥിതി സൗഹൃദ ഉൽപ്പാദനം · ഹരിത വ്യവസായ പരിശീലന കേന്ദ്രം',
    x: 488,
    z: 50,
    roadSide: 1,
    compoundHalfX: 12,
    compoundHalfZ: 17,
    accentHex: 0xea580c,
    archetype: 'eco_industrial_hub',
    keywords: ['industrial', 'manufacturing', 'green industry', 'വ്യവസായം', 'ഇക്കോ'],
  },
  {
    id: 'albayan_sports_recreation',
    zoneNumber: 11,
    category: 'sports_recreation',
    nameMl: 'സ്പോർട്സ് അക്കാദമി · ഫുട്ബോൾ & സാംസ്കാരിക വേദി',
    nameEn: 'Sports Academy, Football Pitch, Pool & Cultural Amphitheater',
    arabicTitle: 'أَكَادِيمِيَّةُ الرِّيَاضَةِ وَالْمَسْرَحُ الثَّقَافِيُّ',
    subtitleMl: 'ഫുട്ബോൾ ഗ്രൗണ്ട് · സ്വിമ്മിംഗ് പൂൾ · ഫിറ്റ്നസ് സെന്റർ · കലാ ആംഫിതിയേറ്റർ',
    x: 488,
    z: 100,
    roadSide: 1,
    compoundHalfX: 12,
    compoundHalfZ: 17,
    accentHex: 0x10b981,
    archetype: 'sports_academy_stadium',
    keywords: ['sports', 'football', 'swimming', 'amphitheater', 'കായികം', 'ഫുട്ബോൾ', 'സ്പോർട്സ്'],
  },
  {
    id: 'albayan_infra_empowerment',
    zoneNumber: 12,
    category: 'infrastructure_eco',
    nameMl: 'ഹെലിപാഡ് · സീറോ-വേസ്റ്റ് പ്ലാന്റ് & ശാക്തീകരണ ഹബ്',
    nameEn: 'Emergency Helipad, Zero-Waste Plant & Community Empowerment Hub',
    arabicTitle: 'مَهْبِطُ الطَّوَارِئِ وَمَرْكَزُ تَمْكِينِ الْمُجْتَمَعِ',
    subtitleMl: 'എമർജൻസി ഹെലിപാഡ് · മഴവെള്ള സംഭരണം · വനിതാ സഹകരണ-പ്രവാസി-പൂർവ്വവിദ്യാർത്ഥി കേന്ദ്രം',
    x: 488,
    z: 150,
    roadSide: 1,
    compoundHalfX: 12,
    compoundHalfZ: 17,
    accentHex: 0x0f766e,
    archetype: 'infra_helipad_empowerment',
    keywords: [
      'helipad',
      'zero waste',
      'rainwater',
      'women cooperative',
      'expatriate',
      'alumni',
      'ഹെലിപാഡ്',
      'പ്രവാസി',
      'ശാക്തീകരണം',
    ],
  },
] as const;

/** Check whether a world (x, z) point lies inside the Al-Bayan Township district bounds */
export function isInsideAlBayanTownship(x: number, z: number, margin = 0): boolean {
  const b = AL_BAYAN_DISTRICT_SPEC.bounds;
  return x >= b.minX - margin && x <= b.maxX + margin && z >= b.minZ - margin && z <= b.maxZ + margin;
}

/**
 * Checks whether a point (x, z) hits a solid building or closed compound wall inside Al-Bayan Township.
 * When `gatesOpen === true` (Free Roam ONLY), the 7.4m entrance gateway on the Spine-facing side
 * is wide open so players & vehicles can drive smoothly right into internal car parking bays!
 */
export function checkAlBayanTownshipSolidCollision(
  x: number,
  z: number,
  radiusM: number,
  gatesOpen: boolean
): { blocked: boolean; hitLabelMl?: string } {
  if (!isInsideAlBayanTownship(x, z, 6)) return { blocked: false };

  for (const c of AL_BAYAN_COMPOUNDS) {
    const lx = x - c.x;
    const lz = z - c.z;
    // Quick outer bounding skip
    if (
      Math.abs(lx) > c.compoundHalfX + radiusM + 0.6 ||
      Math.abs(lz) > c.compoundHalfZ + radiusM + 0.6
    ) {
      continue;
    }

    // Core architectural structure footprint (leaves generous spacious internal parking + walkways inside!)
    // Building sits shifted slightly toward the rear of the compound so the front has a clean car parking courtyard
    const bCenterX = -c.roadSide * -2.6; // West row (roadSide=-1) -> building center at lx=-2.6; East row (roadSide=+1) -> lx=+2.6
    const bHalfX = 6.2;
    const bHalfZ = 8.4;
    if (
      Math.abs(lx - bCenterX) < bHalfX + radiusM &&
      Math.abs(lz) < bHalfZ + radiusM &&
      c.archetype !== 'sports_academy_stadium' &&
      c.archetype !== 'infra_helipad_empowerment'
    ) {
      return { blocked: true, hitLabelMl: c.nameMl };
    }

    // Perimeter compound wall collision (thickness 0.45m)
    const wallThick = 0.45 + radiusM;
    const gateSideX = -c.roadSide * c.compoundHalfX; // West row (-1) gate is at +12; East row (+1) gate is at -12
    const backSideX = c.roadSide * c.compoundHalfX;

    // Back wall (solid)
    if (Math.abs(lx - backSideX) < wallThick && Math.abs(lz) <= c.compoundHalfZ + radiusM) {
      return { blocked: true, hitLabelMl: `${c.nameMl} ചുറ്റുമതിൽ` };
    }
    // North & South side walls (solid)
    if (
      (Math.abs(lz - c.compoundHalfZ) < wallThick || Math.abs(lz + c.compoundHalfZ) < wallThick) &&
      Math.abs(lx) <= c.compoundHalfX + radiusM
    ) {
      return { blocked: true, hitLabelMl: `${c.nameMl} ചുറ്റുമതിൽ` };
    }
    // Front road-facing wall with 7.4m entrance gateway centered at lz = 0 (open when gatesOpen === true)
    if (Math.abs(lx - gateSideX) < wallThick && Math.abs(lz) <= c.compoundHalfZ + radiusM) {
      const insideGateOpening = Math.abs(lz) < 3.6 - radiusM * 0.45;
      if (!gatesOpen || !insideGateOpening) {
        return { blocked: true, hitLabelMl: gatesOpen ? `${c.nameMl} കവാടം` : `${c.nameMl} ഗേറ്റ്` };
      }
    }
  }

  return { blocked: false };
}

/**
 * Al-Bayan Grand Masjid (Zone 1) full Masjid features spec:
 * Supports Adhan listening, Prayer (നിസ്കാരം) after Adhan, quiet zone enforcement,
 * gate opening, 360° prayer drone orbit, and dynamic nearest-masjid GPS routing!
 */
export const AL_BAYAN_MASJID_ZONE = (() => {
  const m = AL_BAYAN_COMPOUNDS.find((c) => c.id === 'albayan_grand_masjid') ?? AL_BAYAN_COMPOUNDS[0];
  return {
    id: 'albayan_grand_masjid' as const,
    nameMl: 'അൽ ബയാൻ ഗ്രാൻഡ് മസ്ജിദ്',
    arabicName: 'اَلْمَسْجِدُ الْجَامِعُ بِمَدِينَةِ الْبَيَانِ',
    centerX: m.x,
    centerZ: m.z,
    // Front gate opens east onto Al-Bayan Spine Avenue (x = 458)
    gateX: m.x + m.compoundHalfX,
    gateZ: m.z,
    // Spacious front prayer parking courtyard inside gate
    parkX: m.x + m.compoundHalfX - 4.5,
    parkZ: m.z,
    parkRadiusM: 12.5,
    courtyardRadiusM: 19.0,
    quietZoneRadiusM: 34.0,
  };
})();

export function isInAlBayanMasjidParkZone(x: number, z: number): boolean {
  return (
    Math.hypot(x - AL_BAYAN_MASJID_ZONE.parkX, z - AL_BAYAN_MASJID_ZONE.parkZ) <=
      AL_BAYAN_MASJID_ZONE.parkRadiusM ||
    Math.hypot(x - AL_BAYAN_MASJID_ZONE.centerX, z - AL_BAYAN_MASJID_ZONE.centerZ) <= 15.0
  );
}

export function isInAlBayanMasjidCourtyard(x: number, z: number): boolean {
  return (
    Math.hypot(x - AL_BAYAN_MASJID_ZONE.centerX, z - AL_BAYAN_MASJID_ZONE.centerZ) <=
    AL_BAYAN_MASJID_ZONE.courtyardRadiusM
  );
}

export function isInAlBayanMasjidQuietZone(x: number, z: number): boolean {
  return (
    Math.hypot(x - AL_BAYAN_MASJID_ZONE.centerX, z - AL_BAYAN_MASJID_ZONE.centerZ) <=
    AL_BAYAN_MASJID_ZONE.quietZoneRadiusM
  );
}

