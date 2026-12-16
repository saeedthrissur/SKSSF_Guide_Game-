/**
 * Place-First Administrative Boundary Sign Logic & Gulf SIC Tashkeel Registry
 *
 * Enforces:
 * 1. Administrative hierarchy across State (സംസ്ഥാനം), District (ജില്ല),
 *    Grama Panchayat / Panchayat / Municipality / Nagarasabha
 *    (ഗ്രാമപഞ്ചായത്ത് / പഞ്ചായത്ത് / മുനിസിപ്പാലിറ്റി / നഗരസഭ),
 *    and Wards (ഒന്നാം വാർഡ് .. ആറാം വാർഡ്) using fictional Kerala toponyms.
 * 2. Place-First + Exact Type Suffix formatting:
 *    - Entry side:    "[പേര്] [തരം]ലേക്ക് സ്വാഗതം"
 *    - Opposite side: "[പേര്] [തരം] — നന്ദി, വീണ്ടും വരിക"
 * 3. Border-Only placement strictly at real administrative boundary crossings.
 * 4. Full tashkeel (تَشْكِيلْ) Arabic locality names for Dubai / Gulf SIC hubs.
 */

import {
  AIRPORT_WORLD_SPEC,
  ROAD_HALF_WIDTH,
  sampleEdgeAtT,
  type MahalluEdgeId,
} from '../../utils/mahalluLoopRoute';
import {
  MALABAR_DISTINCT_AREAS,
  MALABAR_DISTRICT_SPEC,
  MALABAR_HONORIFIC_ROADS,
} from './malabarPlacesRegistry';

export type AdministrativeSuffixType =
  | 'grama_panchayat'
  | 'panchayat'
  | 'municipality'
  | 'nagarasabha'
  | 'ward'
  | 'district'
  | 'state'
  | 'area';

export interface FormattedBoundarySignText {
  /** Base full name, e.g. "തീരനഗർ ഗ്രാമപഞ്ചായത്ത്" or "ഒന്നാം വാർഡ്" */
  fullNameMl: string;
  /** Entry face text: "[പേര്] [തരം]ലേക്ക് സ്വാഗതം" */
  welcomeMl: string;
  /** Opposite/exit face text: "[പേര്] [തരം] — നന്ദി, വീണ്ടും വരിക" */
  farewellMl: string;
  tier: 'state' | 'district' | 'municipality' | 'panchayat' | 'ward' | 'gulf';
}

const SUFFIX_NOMINATIVE_ML: Record<AdministrativeSuffixType, string> = {
  grama_panchayat: 'ഗ്രാമപഞ്ചായത്ത്',
  panchayat: 'പഞ്ചായത്ത്',
  municipality: 'മുനിസിപ്പാലിറ്റി',
  nagarasabha: 'നഗരസഭ',
  ward: 'വാർഡ്',
  district: 'ജില്ല',
  state: 'സംസ്ഥാനം',
  area: 'ഏരിയ',
};

const SUFFIX_ALLATIVE_ML: Record<AdministrativeSuffixType, string> = {
  grama_panchayat: 'ഗ്രാമപഞ്ചായത്തിലേക്ക്',
  panchayat: 'പഞ്ചായത്തിലേക്ക്',
  municipality: 'മുനിസിപ്പാലിറ്റിയിലേക്ക്',
  nagarasabha: 'നഗരസഭയിലേക്ക്',
  ward: 'വാർഡിലേക്ക്',
  district: 'ജില്ലയിലേക്ക്',
  state: 'സംസ്ഥാനത്തിലേക്ക്',
  area: 'ഏരിയയിലേക്ക്',
};

/**
 * Formats a Place-First administrative boundary sign with exact type suffix:
 *  - Entry face:    "[പേര്] [തരം]ലേക്ക് സ്വാഗതം"
 *  - Opposite face: "[പേര്] [തരം] — നന്ദി, വീണ്ടും വരിക"
 */
export function formatPlaceFirstBoundarySign(
  placeNameMl: string,
  suffixType: AdministrativeSuffixType
): FormattedBoundarySignText {
  const cleanName = placeNameMl.trim();
  const nominativeSuffix = SUFFIX_NOMINATIVE_ML[suffixType];
  const allativeSuffix = SUFFIX_ALLATIVE_ML[suffixType];

  const fullNameMl = cleanName.endsWith(nominativeSuffix)
    ? cleanName
    : `${cleanName} ${nominativeSuffix}`;

  const stemName = cleanName.endsWith(nominativeSuffix)
    ? cleanName.slice(0, cleanName.length - nominativeSuffix.length).trim()
    : cleanName;

  const welcomeMl = `${stemName} ${allativeSuffix} സ്വാഗതം`;
  const farewellMl = `${fullNameMl} — നന്ദി, വീണ്ടും വരിക`;

  const tier: FormattedBoundarySignText['tier'] =
    suffixType === 'state'
      ? 'state'
      : suffixType === 'district'
      ? 'district'
      : suffixType === 'municipality' || suffixType === 'nagarasabha'
      ? 'municipality'
      : suffixType === 'grama_panchayat' || suffixType === 'panchayat'
      ? 'panchayat'
      : 'ward';

  return { fullNameMl, welcomeMl, farewellMl, tier };
}

export interface LocalBodySpec {
  id: string;
  nameMl: string;
  suffixType: 'grama_panchayat' | 'panchayat' | 'municipality' | 'nagarasabha';
  fullNameMl: string;
  nameEn: string;
  color: string;
  centerX: number;
  centerZ: number;
}

export const MALABAR_LOCAL_BODIES: readonly LocalBodySpec[] = [
  {
    id: 'kayalkkara_municipality',
    nameMl: 'കായൽക്കര',
    suffixType: 'municipality',
    fullNameMl: 'കായൽക്കര മുനിസിപ്പാലിറ്റി',
    nameEn: 'Kayalkkara Municipality',
    color: '#0284c7',
    centerX: -120,
    centerZ: -38,
  },
  {
    id: 'kunnummal_grama_panchayat',
    nameMl: 'കുന്നുംമൽ',
    suffixType: 'grama_panchayat',
    fullNameMl: 'കുന്നുംമൽ ഗ്രാമപഞ്ചായത്ത്',
    nameEn: 'Kunnummal Grama Panchayat',
    color: '#059669',
    centerX: 168,
    centerZ: -52,
  },
  {
    id: 'theeranagar_grama_panchayat',
    nameMl: 'തീരനഗർ',
    suffixType: 'grama_panchayat',
    fullNameMl: 'തീരനഗർ ഗ്രാമപഞ്ചായത്ത്',
    nameEn: 'Theeranagar Grama Panchayat',
    color: '#0d9488',
    centerX: 14,
    centerZ: 158,
  },
] as const;

export interface WardSpec {
  id: string;
  wardNumber: number;
  ordinalMl: string;
  fullNameMl: string;
  localBodyId: LocalBodySpec['id'];
  centerX: number;
  centerZ: number;
}

export const MALABAR_WARDS: readonly WardSpec[] = [
  {
    id: 'ward_1',
    wardNumber: 1,
    ordinalMl: 'ഒന്നാം',
    fullNameMl: 'ഒന്നാം വാർഡ്',
    localBodyId: 'kayalkkara_municipality',
    centerX: -162,
    centerZ: -124,
  },
  {
    id: 'ward_2',
    wardNumber: 2,
    ordinalMl: 'രണ്ടാം',
    fullNameMl: 'രണ്ടാം വാർഡ്',
    localBodyId: 'kunnummal_grama_panchayat',
    centerX: 176,
    centerZ: -128,
  },
  {
    id: 'ward_3',
    wardNumber: 3,
    ordinalMl: 'മൂന്നാം',
    fullNameMl: 'മൂന്നാം വാർഡ്',
    localBodyId: 'kunnummal_grama_panchayat',
    centerX: 184,
    centerZ: 34,
  },
  {
    id: 'ward_4',
    wardNumber: 4,
    ordinalMl: 'നാലാം',
    fullNameMl: 'നാലാം വാർഡ്',
    localBodyId: 'kayalkkara_municipality',
    centerX: -144,
    centerZ: 18,
  },
  {
    id: 'ward_5',
    wardNumber: 5,
    ordinalMl: 'അഞ്ചാം',
    fullNameMl: 'അഞ്ചാം വാർഡ്',
    localBodyId: 'theeranagar_grama_panchayat',
    centerX: -172,
    centerZ: 112,
  },
  {
    id: 'ward_6',
    wardNumber: 6,
    ordinalMl: 'ആറാം',
    fullNameMl: 'ആറാം വാർഡ്',
    localBodyId: 'theeranagar_grama_panchayat',
    centerX: 68,
    centerZ: 192,
  },
] as const;

export interface DubaiSicLocalitySpec {
  id: 'dubai' | 'deira' | 'bur_dubai' | 'al_karama' | 'al_quoz';
  arabicTashkeel: string;
  malayalamLabel: string;
  englishLabel: string;
  regionArabicTashkeel: string;
}

/**
 * Authentic Dubai / Gulf SIC Hub Localities rendered strictly with full Arabic tashkeel (تَشْكِيلْ).
 */
export const DUBAI_SIC_LOCALITIES: readonly DubaiSicLocalitySpec[] = [
  {
    id: 'dubai',
    arabicTashkeel: 'مَرْجَانُ',
    malayalamLabel: 'മർജാൻ എമിറേറ്റ് ഹബ്ബ്',
    englishLabel: 'Marjan Emirate Hub',
    regionArabicTashkeel: 'اَلْمَشْرِقُ السَّاحِلِيُّ',
  },
  {
    id: 'deira',
    arabicTashkeel: 'نُورُ الْبَحْرِ',
    malayalamLabel: 'നൂർ അൽ-ബഹ്‌ർ · മർജാൻ',
    englishLabel: 'Noor Al-Bahr, Marjan',
    regionArabicTashkeel: 'مَرْجَانُ · اَلْمَرْكَزُ التَّعْلِيمِيُّ',
  },
  {
    id: 'bur_dubai',
    arabicTashkeel: 'بَوَّابَةُ الْخَلِيجِ',
    malayalamLabel: 'ഖലീജ് ഗേറ്റ് · മർജാൻ',
    englishLabel: 'Khaleej Gate, Marjan',
    regionArabicTashkeel: 'مَرْجَانُ · مَرْكَزُ التَّآخِي',
  },
  {
    id: 'al_karama',
    arabicTashkeel: 'اَلْكَرَامَةُ السَّاحِلِيَّةُ',
    malayalamLabel: 'അൽ കറാമ കോസ്റ്റ് · മർജാൻ',
    englishLabel: 'Al Karama Coast, Marjan',
    regionArabicTashkeel: 'مَرْجَانُ · اَلْكَرَامَةُ',
  },
  {
    id: 'al_quoz',
    arabicTashkeel: 'اَلْوَاحَةُ الذَّهَبِيَّةُ',
    malayalamLabel: 'ഗോൾഡൻ ഒയാസിസ് · മർജാൻ',
    englishLabel: 'Golden Oasis, Marjan',
    regionArabicTashkeel: 'مَرْجَانُ · اَلْوَاحَةُ',
  },
] as const;

export interface FormattedGulfBoundarySign {
  welcomeAr: string;
  farewellAr: string;
  welcomeMl: string;
  farewellMl: string;
  subtitleAr: string;
}

/**
 * Generates two-sided full-tashkeel Arabic + Malayalam welcome/farewell board copy
 * for Dubai / Gulf SIC hubs.
 */
export function formatGulfBoundarySign(
  localityId: DubaiSicLocalitySpec['id']
): FormattedGulfBoundarySign {
  const loc =
    DUBAI_SIC_LOCALITIES.find((d) => d.id === localityId) ?? DUBAI_SIC_LOCALITIES[0];
  return {
    welcomeAr: `أَهْلًا وَسَهْلًا بِكُمْ فِي ${loc.arabicTashkeel}`,
    farewellAr: `${loc.arabicTashkeel} — شُكْرًا لِزِيَارَتِكُمْ`,
    welcomeMl: `${loc.malayalamLabel} — സ്വാഗതം`,
    farewellMl: `${loc.malayalamLabel} — നന്ദി, വീണ്ടും വരിക`,
    subtitleAr: loc.regionArabicTashkeel,
  };
}

export interface TwoSidedBoundarySignSpec {
  id: string;
  tier: 'state' | 'district' | 'municipality' | 'panchayat' | 'ward' | 'gulf';
  x: number;
  z: number;
  /** Front face normal heading (faces approaching traffic entering the zone) */
  facingRad: number;
  /** Entry face text (side A) */
  frontTitleMl: string;
  frontSubtitleMl: string;
  /** Opposite/exit face text (side B) */
  backTitleMl: string;
  backSubtitleMl: string;
}

function buildRoadsideBorderSign(
  id: string,
  edgeId: MahalluEdgeId,
  t: number,
  side: -1 | 1,
  placeNameMl: string,
  suffixType: AdministrativeSuffixType,
  subtitleMl: string,
  reverseFacing = false
): TwoSidedBoundarySignSpec {
  const s = sampleEdgeAtT(edgeId, t);
  const offsetM = ROAD_HALF_WIDTH + 3.6;
  const x = s.x + s.rx * side * offsetM;
  const z = s.z + s.rz * side * offsetM;
  const facingRad = reverseFacing
    ? Math.atan2(s.tx, s.tz)
    : Math.atan2(-s.tx, -s.tz);
  const formatted = formatPlaceFirstBoundarySign(placeNameMl, suffixType);
  return {
    id,
    tier: formatted.tier,
    x,
    z,
    facingRad,
    frontTitleMl: formatted.welcomeMl,
    frontSubtitleMl: subtitleMl,
    backTitleMl: formatted.farewellMl,
    backSubtitleMl: subtitleMl,
  };
}

/**
 * STRICTLY BORDER-ONLY two-sided 3D administrative welcome/farewell boards.
 * Positioned exclusively at real State, District, Municipality, Grama Panchayat,
 * Ward, and International/Dubai Terminal boundaries (never scattered mid-road).
 */
export const ADMINISTRATIVE_BORDER_SIGNS: readonly TwoSidedBoundarySignSpec[] = [
  // 1. State Boundary Gateway at Airport Highway Entrance (Kairali State)
  (() => {
    const f = formatPlaceFirstBoundarySign('കൈരളി', 'state');
    return {
      id: 'border_state_kairali_airport',
      tier: f.tier,
      x: AIRPORT_WORLD_SPEC.accessRoadX - 8.4,
      z: AIRPORT_WORLD_SPEC.accessRoadEndZ + 56,
      facingRad: 0,
      frontTitleMl: f.welcomeMl,
      frontSubtitleMl: 'KAIRALI STATE · അന്താരാഷ്ട്ര കവാടം',
      backTitleMl: f.farewellMl,
      backSubtitleMl: 'KAIRALI STATE · സുരക്ഷിത യാത്ര',
    };
  })(),

  // 2. Dubai / Gulf SIC International Departures Gate Board (Full Tashkeel Arabic)
  (() => {
    const g = formatGulfBoundarySign('dubai');
    return {
      id: 'border_gulf_dubai_sic_gate',
      tier: 'gulf' as const,
      x: AIRPORT_WORLD_SPEC.accessRoadX + 8.4,
      z: AIRPORT_WORLD_SPEC.accessRoadEndZ + 56,
      facingRad: Math.PI,
      frontTitleMl: g.welcomeAr,
      frontSubtitleMl: 'نُورُ الْبَحْرِ · بَوَّابَةُ الْخَلِيجِ · اَلْكَرَامَةُ · اَلْوَاحَةُ',
      backTitleMl: g.farewellAr,
      backSubtitleMl: 'മർജാൻ അന്താരാഷ്ട്ര വ്യോമ ടെർമിനൽ',
    };
  })(),

  // 3. District Boundary Gateway (Malabar District — South Coastal Harbor Gateway)
  buildRoadsideBorderSign(
    'border_district_malabar_south',
    'c1_outer_s',
    0.06,
    1,
    'മലബാർ',
    'district',
    'കൈരളി സംസ്ഥാനം · MALABAR DISTRICT'
  ),

  // 4. Local Body Border: Kunnummal Grama Panchayat (North-East Highway Crossing)
  buildRoadsideBorderSign(
    'border_panchayat_kunnummal_north',
    'c2_top_mid',
    0.26,
    1,
    'കുന്നുംമൽ',
    'grama_panchayat',
    'മലബാർ ജില്ല · KUNNUMMAL GRAMA PANCHAYAT'
  ),

  // 5. Local Body Border: Kayalkkara Municipality (Central-West Border Crossing)
  buildRoadsideBorderSign(
    'border_municipality_kayalkkara_west',
    'cross_west',
    0.16,
    -1,
    'കായൽക്കര',
    'municipality',
    'മലബാർ ജില്ല · KAYALKKARA MUNICIPALITY'
  ),

  // 6. Local Body Border: Theeranagar Grama Panchayat (South Campus Highway Border)
  buildRoadsideBorderSign(
    'border_panchayat_theeranagar_south',
    'c2_bot_mid',
    0.84,
    -1,
    'തീരനഗർ',
    'grama_panchayat',
    'മലബാർ ജില്ല · THEERANAGAR GRAMA PANCHAYAT'
  ),

  // 7. Ward Boundaries — strictly at actual ward crossing chords
  buildRoadsideBorderSign(
    'border_ward_1_north',
    'c1_outer_n',
    0.82,
    1,
    'ഒന്നാം',
    'ward',
    'കായൽക്കര മുനിസിപ്പാലിറ്റി · WARD 01'
  ),
  buildRoadsideBorderSign(
    'border_ward_2_hill',
    'c2_outer_right',
    0.04,
    1,
    'രണ്ടാം',
    'ward',
    'കുന്നുംമൽ ഗ്രാമപഞ്ചായത്ത് · WARD 02'
  ),
  buildRoadsideBorderSign(
    'border_ward_3_east',
    'c2_outer_right',
    0.56,
    1,
    'മൂന്നാം',
    'ward',
    'കുന്നുംമൽ ഗ്രാമപഞ്ചായത്ത് · WARD 03'
  ),
  buildRoadsideBorderSign(
    'border_ward_4_central',
    'chord_vert_n',
    0.88,
    -1,
    'നാലാം',
    'ward',
    'കായൽക്കര മുനിസിപ്പാലിറ്റി · WARD 04'
  ),
  buildRoadsideBorderSign(
    'border_ward_5_market',
    'c1_outer_s',
    0.58,
    1,
    'അഞ്ചാം',
    'ward',
    'തീരനഗർ ഗ്രാമപഞ്ചായത്ത് · WARD 05'
  ),
  buildRoadsideBorderSign(
    'border_ward_6_coast',
    'c2_bot_mid',
    0.34,
    -1,
    'ആറാം',
    'ward',
    'തീരനഗർ ഗ്രാമപഞ്ചായത്ത് · WARD 06'
  ),
];

export interface ResolvedAdministrativeZone {
  stateMl: string;
  districtMl: string;
  localBodyMl: string;
  localBodyType: LocalBodySpec['suffixType'];
  wardMl: string;
  localityMl: string;
  localityEn: string;
  roadNameMl: string;
  roadHonorificAr: string;
}

/**
 * Resolves exact Malabar administrative hierarchy (Locality, Honorific Road, Ward,
 * Grama Panchayat / Municipality, District, State) for any world (x, z) coordinate.
 */
export function resolveAdministrativeZoneAt(
  x: number,
  z: number
): ResolvedAdministrativeZone {
  // Nearest distinct locality
  let bestArea = MALABAR_DISTINCT_AREAS[0];
  let bestAreaDist = Infinity;
  for (const area of MALABAR_DISTINCT_AREAS) {
    const d = Math.hypot(x - area.x, z - area.z);
    if (d < bestAreaDist) {
      bestAreaDist = d;
      bestArea = area;
    }
  }

  // Nearest Ward (Voronoi partition)
  let bestWard = MALABAR_WARDS[0];
  let bestWardDist = Infinity;
  for (const ward of MALABAR_WARDS) {
    const d = Math.hypot(x - ward.centerX, z - ward.centerZ);
    if (d < bestWardDist) {
      bestWardDist = d;
      bestWard = ward;
    }
  }

  const localBody =
    MALABAR_LOCAL_BODIES.find((lb) => lb.id === bestWard.localBodyId) ??
    MALABAR_LOCAL_BODIES[0];

  // Nearest Honorific Road/Nagar
  let bestRoad = MALABAR_HONORIFIC_ROADS[0];
  let bestRoadDist = Infinity;
  for (const rd of MALABAR_HONORIFIC_ROADS) {
    const d = Math.hypot(x - rd.anchorX, z - rd.anchorZ);
    if (d < bestRoadDist) {
      bestRoadDist = d;
      bestRoad = rd;
    }
  }

  return {
    stateMl: MALABAR_DISTRICT_SPEC.stateMl,
    districtMl: MALABAR_DISTRICT_SPEC.nameMl,
    localBodyMl: localBody.fullNameMl,
    localBodyType: localBody.suffixType,
    wardMl: bestWard.fullNameMl,
    localityMl: bestArea.nameMl,
    localityEn: bestArea.nameEn,
    roadNameMl: bestRoad.nameMl,
    roadHonorificAr: bestRoad.honorificAr,
  };
}
