/**
 * Malabar District Places, 18 Terrain-Matched Localities, 7 Honorific Roads/Nagars,
 * 14 Dedicated Landmark Bus Stops & Highway Kilometer Signboards
 *
 * Strictly fictional Kerala generic toponyms (ZERO real Kerala place/family names,
 * ZERO numbered angadis), terrain-matched scenery anchors (ഇൻഡസ്ട്രിയൽ ഏരിയ,
 * തോണിപ്പറമ്പ് with beached boats, foothill താഴത്തങ്ങാടി market), and kilometers (km) only.
 */

import {
  AIRPORT_WORLD_SPEC,
  MAHALLU_LANDMARKS,
  RAILWAY_WORLD_SPEC,
  ROAD_HALF_WIDTH,
  sampleEdgeAtT,
  type MahalluEdgeId,
} from '../../utils/mahalluLoopRoute';
import { WATERWAY_SPECS } from '../infrastructure/waterways';
import {
  AL_BAYAN_COMPOUNDS,
  AL_BAYAN_DISTRICT_SPEC,
} from '../districts/al-bayan-township/alBayanTownshipSpecs';
import { SERVICE_STATION_SPECS } from '../service-stations/stationsRegistry';
import { MOBILE_SHOP_LANDMARK_SPEC } from '../buildings/mobile-shop/manifest';
import { TRANSPORT_STAND_SPECS } from '../stands/transportStandsSpecs';
import { IRC_HIGHWAY_BUS_STOPS } from '../highway/ircHighwaySpecs';

export const MALABAR_DISTRICT_SPEC = {
  id: 'malabar',
  stateMl: 'കൈരളി സംസ്ഥാനം',
  stateEn: 'Kairali State',
  nameMl: 'മലബാർ ജില്ല',
  shortNameMl: 'മലബാർ',
  nameEn: 'Malabar District',
  subtitleMl: 'മലബാർ ജില്ല · കൈരളി സംസ്ഥാനം',
  centerX: -12,
  centerZ: 0,
} as const;

export interface DistinctMalabarArea {
  id: string;
  nameMl: string;
  nameEn: string;
  x: number;
  z: number;
  radiusM: number;
  color: string;
  terrainTag:
    | 'foothill_market'
    | 'hillside'
    | 'industrial'
    | 'boat_bank'
    | 'market'
    | 'town_center'
    | 'bazaar'
    | 'riverside'
    | 'backwater'
    | 'paddy'
    | 'agri'
    | 'coastal'
    | 'residential';
  keywords: string[];
}

/**
 * 18 Distinct Terrain-Matched Localities across Malabar District
 * (Every area separately named — ZERO numbered angadis, ZERO real Kerala house/family place names).
 */
export const MALABAR_DISTINCT_AREAS: readonly DistinctMalabarArea[] = [
  {
    id: 'thazhathangadi',
    nameMl: 'താഴത്തങ്ങാടി',
    nameEn: 'Thazhathangadi',
    x: 112,
    z: -136,
    radiusM: 56,
    color: '#34d399',
    terrainTag: 'foothill_market',
    keywords: ['thazhathangadi', 'താഴത്തങ്ങാടി', 'foothill', 'market', 'shops', 'angadi'],
  },
  {
    id: 'melangadi',
    nameMl: 'മേലങ്ങാടി',
    nameEn: 'Melangadi',
    x: 244,
    z: -98,
    radiusM: 54,
    color: '#fb923c',
    terrainTag: 'hillside',
    keywords: ['melangadi', 'മേലങ്ങാടി', 'upper', 'hill', 'angadi'],
  },
  {
    id: 'vadakke_angadi',
    nameMl: 'വടക്കേ അങ്ങാടി',
    nameEn: 'Vadakke Angadi',
    x: -72,
    z: -164,
    radiusM: 54,
    color: '#c084fc',
    terrainTag: 'market',
    keywords: ['vadakke angadi', 'വടക്കേ അങ്ങാടി', 'north', 'shops'],
  },
  {
    id: 'thekke_angadi',
    nameMl: 'തെക്കേ അങ്ങാടി',
    nameEn: 'Thekke Angadi',
    x: -164,
    z: 118,
    radiusM: 56,
    color: '#2dd4bf',
    terrainTag: 'market',
    keywords: ['thekke angadi', 'തെക്കേ അങ്ങാടി', 'south', 'angadi'],
  },
  {
    id: 'market_area',
    nameMl: 'മാർക്കറ്റ് ഏരിയ',
    nameEn: 'Market Area',
    x: -222,
    z: 56,
    radiusM: 54,
    color: '#f472b6',
    terrainTag: 'market',
    keywords: ['market', 'മാർക്കറ്റ്', 'supermarket', 'shop'],
  },
  {
    id: 'central_area',
    nameMl: 'സെൻട്രൽ ഏരിയ',
    nameEn: 'Central Area',
    x: -18,
    z: 6,
    radiusM: 56,
    color: '#38bdf8',
    terrainTag: 'town_center',
    keywords: ['central', 'സെൻട്രൽ', 'town', 'center'],
  },
  {
    id: 'bazaar',
    nameMl: 'ബസാർ',
    nameEn: 'Bazaar',
    x: 108,
    z: -52,
    radiusM: 54,
    color: '#fbbf24',
    terrainTag: 'bazaar',
    keywords: ['bazaar', 'ബസാർ', 'petrol', 'office', 'skssf'],
  },
  {
    id: 'vadakkemoola',
    nameMl: 'വടക്കേമൂല',
    nameEn: 'Vadakkemoola',
    x: -154,
    z: -158,
    radiusM: 56,
    color: '#a78bfa',
    terrainTag: 'residential',
    keywords: ['vadakkemoola', 'വടക്കേമൂല', 'north', 'auditorium', 'park'],
  },
  {
    id: 'industrial_area',
    nameMl: 'ഇൻഡസ്ട്രിയൽ ഏരിയ',
    nameEn: 'Industrial Area',
    x: -226,
    z: -94,
    radiusM: 60,
    color: '#94a3b8',
    terrainTag: 'industrial',
    keywords: ['industrial', 'ഇൻഡസ്ട്രിയൽ', 'factory', 'warehouse', 'container', 'truck'],
  },
  {
    id: 'puzhakara',
    nameMl: 'പുഴക്കര',
    nameEn: 'Puzhakara',
    x: -292,
    z: -16,
    radiusM: 58,
    color: '#06b6d4',
    terrainTag: 'riverside',
    keywords: ['puzhakara', 'പുഴക്കര', 'river', 'kadavu', 'water'],
  },
  {
    id: 'kayalkkara',
    nameMl: 'കായൽക്കര',
    nameEn: 'Kayalkkara',
    x: -278,
    z: 112,
    radiusM: 60,
    color: '#0284c7',
    terrainTag: 'backwater',
    keywords: ['kayalkkara', 'കായൽക്കര', 'kayal', 'backwater', 'jetty'],
  },
  {
    id: 'thonipparambu',
    nameMl: 'തോണിപ്പറമ്പ്',
    nameEn: 'Thonipparambu',
    x: -268,
    z: 38,
    radiusM: 52,
    color: '#0891b2',
    terrainTag: 'boat_bank',
    keywords: ['thonipparambu', 'തോണിപ്പറമ്പ്', 'thoni', 'boat', 'canoe', 'തോണി', 'പറമ്പ്'],
  },
  {
    id: 'nelvayal',
    nameMl: 'നെൽവയൽ',
    nameEn: 'Nelvayal',
    x: -96,
    z: -52,
    radiusM: 54,
    color: '#84cc16',
    terrainTag: 'paddy',
    keywords: ['nelvayal', 'നെൽവയൽ', 'paddy', 'field'],
  },
  {
    id: 'agri_valley',
    nameMl: 'അഗ്രി വാലി',
    nameEn: 'Agri Valley',
    x: -92,
    z: 56,
    radiusM: 54,
    color: '#22c55e',
    terrainTag: 'agri',
    keywords: ['agri', 'valley', 'അഗ്രി വാലി', 'farm', 'garden'],
  },
  {
    id: 'kizhakkekkara',
    nameMl: 'കിഴക്കേക്കര',
    nameEn: 'Kizhakkekkara',
    x: 242,
    z: 64,
    radiusM: 64,
    color: '#10b981',
    terrainTag: 'residential',
    keywords: ['kizhakkekkara', 'കിഴക്കേക്കര', 'east', 'masjid', 'sahachari'],
  },
  {
    id: 'kunnummal_valavu',
    nameMl: 'കുന്നുംമൽ വളവ്',
    nameEn: 'Kunnummal Valavu',
    x: 196,
    z: -146,
    radiusM: 62,
    color: '#fb7185',
    terrainTag: 'hillside',
    keywords: ['kunnummal', 'valavu', 'കുന്നുംമൽ', 'വളവ്', 'hill', 'hospital', 'albirr'],
  },
  {
    id: 'theeranagar',
    nameMl: 'തീരനഗർ',
    nameEn: 'Theeranagar',
    x: -14,
    z: 226,
    radiusM: 66,
    color: '#0ea5e9',
    terrainTag: 'coastal',
    keywords: ['theeranagar', 'തീരനഗർ', 'coast', 'beach', 'sea', 'harbor'],
  },
  {
    id: 'thekkethalakkal',
    nameMl: 'തെക്കേത്തലക്കൽ',
    nameEn: 'Thekkethalakkal',
    x: 146,
    z: 184,
    radiusM: 62,
    color: '#f59e0b',
    terrainTag: 'residential',
    keywords: ['thekkethalakkal', 'തെക്കേത്തലക്കൽ', 'south', 'school', 'campus'],
  },
] as const;

export interface HonorificRoadSpec {
  id: string;
  nameMl: string;
  nameEn: string;
  honorificAr: string;
  edgeIds: MahalluEdgeId[];
  anchorX: number;
  anchorZ: number;
}

/**
 * Honorific-title roads & nagars honoring Samastha Kerala Jem-iyyathul Ulama predecessors
 * — strictly using recognizable honorific titles/personal names WITHOUT real Kerala house/place names,
 * with full tashkeel Arabic honorifics.
 */
export const MALABAR_HONORIFIC_ROADS: readonly HonorificRoadSpec[] = [
  {
    id: 'shamsul_ulama_road',
    nameMl: 'ശംസുൽ ഉലമ നഗർ / റോഡ്',
    nameEn: 'Shamsul Ulama Nagar / Road',
    honorificAr: 'نَوَّرَ اللّٰهُ مَرْقَدَهُ',
    edgeIds: ['c2_top_mid', 'c2_outer_right'],
    anchorX: 162,
    anchorZ: -128,
  },
  {
    id: 'raeesul_muhaqqiqeen_road',
    nameMl: 'റഈസുൽ മുഹഖിഖീൻ റോഡ്',
    nameEn: 'Raeesul Muhaqqiqeen Road',
    honorificAr: 'نَوَّرَ اللّٰهُ مَرْقَدَهُ',
    edgeIds: ['chord_vert_n'],
    anchorX: 68,
    anchorZ: -54,
  },
  {
    id: 'sayyidul_ulama_nagar',
    nameMl: 'സയ്യിദുൽ ഉലമ നഗർ',
    nameEn: 'Sayyidul Ulama Nagar',
    honorificAr: 'حَفِظَهُ اللّٰهُ',
    edgeIds: ['chord_vert_s'],
    anchorX: 120,
    anchorZ: 18,
  },
  {
    id: 'bafaqi_thangal_road',
    nameMl: 'വടക്കേമൂല ഹെറിറ്റേജ് റോഡ്',
    nameEn: 'Vadakkemoola Heritage Road',
    honorificAr: 'حَيُّ التُّرَاثِ الْعِلْمِيِّ',
    edgeIds: ['c1_outer_n'],
    anchorX: -146,
    anchorZ: -138,
  },
  {
    id: 'shaikhul_jamia_nagar',
    nameMl: 'ശൈഖുൽ ജാമിഅ നഗർ',
    nameEn: 'Shaikhul Jamia Nagar',
    honorificAr: 'حَفِظَهُ اللّٰهُ',
    edgeIds: ['c2_bot_mid'],
    anchorX: 132,
    anchorZ: 158,
  },
  {
    id: 'shihab_thangal_road',
    nameMl: 'മലബാർ സൗഹൃദ റോഡ്',
    nameEn: 'Malabar Sauhrida Road',
    honorificAr: 'شَارِعُ الْإِخَاءِ وَالسَّلَامِ',
    edgeIds: ['cross_west'],
    anchorX: -138,
    anchorZ: 4,
  },
  {
    id: 'tajul_ulama_mullakkoya_nagar',
    nameMl: 'താജുൽ ഉലമ നഗർ',
    nameEn: 'Tajul Ulama Nagar',
    honorificAr: 'تَاجُ الْعُلَمَاءِ · نَوَّرَ اللّٰهُ مَرْقَدَهُ',
    edgeIds: ['c1_outer_s'],
    anchorX: -158,
    anchorZ: 134,
  },
] as const;

export interface LandmarkBusStopSpec {
  id: string;
  nameMl: string;
  nameEn: string;
  areaId: string;
  x: number;
  z: number;
  /** Heading of shelter facing the road */
  facingRad: number;
  roadX: number;
  roadZ: number;
  transitHubKind: 'bus' | 'water_metro' | 'railway' | 'airport';
  keywords: string[];
}

function createRoadsideBusStop(
  id: string,
  nameMl: string,
  nameEn: string,
  areaId: string,
  edgeId: MahalluEdgeId,
  t: number,
  side: -1 | 1,
  transitHubKind: LandmarkBusStopSpec['transitHubKind'] = 'bus',
  keywords: string[] = []
): LandmarkBusStopSpec {
  const s = sampleEdgeAtT(edgeId, t);
  const offsetM = ROAD_HALF_WIDTH + 4.3;
  const x = s.x + s.rx * side * offsetM;
  const z = s.z + s.rz * side * offsetM;
  const toRoadX = s.x - x;
  const toRoadZ = s.z - z;
  const facingRad = Math.atan2(toRoadX, toRoadZ);
  return {
    id,
    nameMl,
    nameEn,
    areaId,
    x,
    z,
    facingRad,
    roadX: s.x,
    roadZ: s.z,
    transitHubKind,
    keywords,
  };
}

/**
 * All 14 Dedicated Landmark Bus Stops across Malabar.
 */
export const MALABAR_BUS_STOPS: readonly LandmarkBusStopSpec[] = [
  createRoadsideBusStop(
    'stop_pallippadi',
    'പള്ളിപ്പടി',
    'Pallippadi',
    'kizhakkekkara',
    'c2_outer_right',
    0.74,
    -1,
    'bus',
    ['pallippadi', 'പള്ളിപ്പടി', 'masjid', 'palli', 'പള്ളി']
  ),
  createRoadsideBusStop(
    'stop_albirr',
    'സ്കൂൾപ്പടി / അൽബിർ പടി',
    'Schoolpadi / Al-Birr Padi',
    'kunnummal_valavu',
    'c2_top_mid',
    0.58,
    -1,
    'bus',
    ['albirr', 'al-birr', 'അൽബിർ', 'സ്കൂൾപ്പടി', 'schoolpadi', 'preschool', 'പ്രീ-സ്കൂൾ', 'madrasa']
  ),
  createRoadsideBusStop(
    'stop_hospitalpadi',
    'ആശുപത്രിപ്പടി',
    'Hospitalpadi',
    'kunnummal_valavu',
    'c2_outer_right',
    0.17,
    -1,
    'bus',
    ['hospitalpadi', 'ആശുപത്രിപ്പടി', 'hospital', 'ആശുപത്രി']
  ),
  createRoadsideBusStop(
    'stop_officepadi',
    'ഓഫീസ്പടി',
    'Officepadi',
    'bazaar',
    'chord_vert_n',
    0.58,
    -1,
    'bus',
    ['officepadi', 'ഓഫീസ്പടി', 'office', 'skssf', 'samastha', 'ഓഫീസ്']
  ),
  createRoadsideBusStop(
    'stop_kodathipadi',
    'കോടതിപ്പടി',
    'Kodathipadi',
    'central_area',
    'cross_west',
    0.22,
    1,
    'bus',
    ['kodathipadi', 'കോടതിപ്പടി', 'court', 'central', 'കോടതി']
  ),
  createRoadsideBusStop(
    'stop_sahachari_clinic',
    'സഹചാരി ക്ലിനിക്ക്',
    'Sahachari Clinic',
    'kizhakkekkara',
    'c2_outer_right',
    0.45,
    -1,
    'bus',
    ['sahachari', 'clinic', 'സഹചാരി', 'ക്ലിനിക്ക്']
  ),
  createRoadsideBusStop(
    'stop_industrial_area',
    'ഇൻഡസ്ട്രിയൽ ഏരിയ',
    'Industrial Area',
    'industrial_area',
    'c1_outer_n',
    0.16,
    -1,
    'bus',
    ['industrial', 'ഇൻഡസ്ട്രിയൽ', 'construction', 'factory', 'warehouse']
  ),
  createRoadsideBusStop(
    'stop_park',
    'പാർക്ക്',
    'Park',
    'vadakkemoola',
    'c1_outer_n',
    0.54,
    -1,
    'bus',
    ['park', 'പാർക്ക്', 'auditorium', 'garden']
  ),
  createRoadsideBusStop(
    'stop_campus',
    'ക്യാമ്പസ് മുക്ക്',
    'Campus Mukku',
    'thekkethalakkal',
    'c2_bot_mid',
    0.48,
    1,
    'bus',
    ['campus', 'ക്യാമ്പസ്', 'ക്യാമ്പസ് മുക്ക്', 'school', 'library', 'സ്കൂൾ']
  ),
  createRoadsideBusStop(
    'stop_market',
    'മാർക്കറ്റ് സ്റ്റോപ്പ്',
    'Market Stop',
    'market_area',
    'c1_outer_s',
    0.42,
    -1,
    'bus',
    ['market', 'മാർക്കറ്റ്', 'supermarket', 'സൂപ്പർമാർക്കറ്റ്']
  ),
  createRoadsideBusStop(
    'stop_bazaar',
    'ബസാർ സ്റ്റോപ്പ്',
    'Bazaar Stop',
    'bazaar',
    'chord_vert_n',
    0.24,
    1,
    'bus',
    ['bazaar', 'ബസാർ', 'petrol', 'shop']
  ),
  createRoadsideBusStop(
    'stop_kadavu_water_metro',
    'ബോട്ട് കടവ് / വാട്ടർ മെട്രോ കടവ്',
    'Boat Kadavu / Water Metro Kadavu',
    'thonipparambu',
    'cross_west',
    0.88,
    1,
    'water_metro',
    ['kadavu', 'water metro', 'കടവ്', 'ബോട്ട് കടവ്', 'വാട്ടർ മെട്രോ', 'boat', 'jetty', 'ബോട്ട്', 'തോണിപ്പറമ്പ്']
  ),
  createRoadsideBusStop(
    'stop_railway_station',
    'റെയിൽവേ സ്റ്റേഷൻ സ്റ്റോപ്പ്',
    'Railway Station Stop',
    'thekke_angadi',
    'c1_outer_s',
    0.84,
    -1,
    'railway',
    ['railway', 'train', 'റെയിൽവേ', 'സ്റ്റേഷൻ', 'ട്രെയിൻ']
  ),
  {
    id: 'stop_airport',
    nameMl: 'എയർപോർട്ട് സ്റ്റോപ്പ്',
    nameEn: 'Airport Stop',
    areaId: 'vadakkemoola',
    x: AIRPORT_WORLD_SPEC.accessRoadX + 8.5,
    z: AIRPORT_WORLD_SPEC.accessRoadEndZ + 22,
    facingRad: -Math.PI * 0.5,
    roadX: AIRPORT_WORLD_SPEC.accessRoadX,
    roadZ: AIRPORT_WORLD_SPEC.accessRoadEndZ + 22,
    transitHubKind: 'airport',
    keywords: ['airport', 'എയർപോർട്ട്', 'flight', 'helipad', 'വിമാനത്താവളം'],
  },
] as const;

export interface JunctionKmDestination {
  labelMl: string;
  kmText: string;
  arrow: '↑' | '←' | '→';
}

export interface JunctionKmSignboardSpec {
  id: string;
  x: number;
  z: number;
  facingRad: number;
  variant: 'green' | 'blue';
  headerMl: string;
  entries: JunctionKmDestination[];
}

function buildRoadsideKmBoard(
  id: string,
  edgeId: MahalluEdgeId,
  t: number,
  side: -1 | 1,
  variant: 'green' | 'blue',
  headerMl: string,
  entries: JunctionKmDestination[]
): JunctionKmSignboardSpec {
  const s = sampleEdgeAtT(edgeId, t);
  const offsetM = ROAD_HALF_WIDTH + 4.8;
  const x = s.x + s.rx * side * offsetM;
  const z = s.z + s.rz * side * offsetM;
  const facingRad = Math.atan2(-s.tx, -s.tz);
  return { id, x, z, facingRad, variant, headerMl, entries };
}

/**
 * Green/Blue Highway Kilometer Direction Signboards mounted at major Malabar junctions (km ONLY).
 */
export const JUNCTION_KM_SIGNBOARDS: readonly JunctionKmSignboardSpec[] = [
  buildRoadsideKmBoard(
    'km_rb_north',
    'c2_top_mid',
    0.16,
    -1,
    'green',
    'ശംസുൽ ഉലമ റോഡ് · മലബാർ',
    [
      { labelMl: 'താഴത്തങ്ങാടി മാർക്കറ്റ്', kmText: '0.5 km', arrow: '↑' },
      { labelMl: 'അൽബിർ പ്രീ-സ്കൂൾ', kmText: '0.8 km', arrow: '↑' },
      { labelMl: 'കുന്നുംമൽ വളവ് · ആശുപത്രിപ്പടി', kmText: '1.9 km', arrow: '→' },
    ]
  ),
  buildRoadsideKmBoard(
    'km_tj_north',
    'c2_outer_right',
    0.09,
    -1,
    'green',
    'കുന്നുംമൽ വളവ് ഹൈവേ',
    [
      { labelMl: 'ആശുപത്രിപ്പടി · മേലങ്ങാടി', kmText: '0.8 km', arrow: '↑' },
      { labelMl: 'സഹചാരി ക്ലിനിക്ക്', kmText: '1.5 km', arrow: '↑' },
      { labelMl: 'പള്ളിപ്പടി · കിഴക്കേക്കര', kmText: '2.3 km', arrow: '↑' },
    ]
  ),
  buildRoadsideKmBoard(
    'km_tj_east',
    'chord_vert_n',
    0.54,
    -1,
    'blue',
    'റഈസുൽ മുഹഖിഖീൻ റോഡ്',
    [
      { labelMl: 'ഓഫീസ്പടി · ബസാർ', kmText: '0.4 km', arrow: '↑' },
      { labelMl: 'കോടതിപ്പടി · സെൻട്രൽ ഏരിയ', kmText: '0.9 km', arrow: '←' },
      { labelMl: 'തോണിപ്പറമ്പ് · ബോട്ട് കടവ്', kmText: '2.4 km', arrow: '←' },
    ]
  ),
  buildRoadsideKmBoard(
    'km_rb_south',
    'c1_outer_s',
    0.14,
    -1,
    'green',
    'താജുൽ ഉലമ നഗർ ജംഗ്ഷൻ',
    [
      { labelMl: 'തീരനഗർ · ഹാർബർ', kmText: '1.2 km', arrow: '←' },
      { labelMl: 'തെക്കേ അങ്ങാടി · മാർക്കറ്റ്', kmText: '1.7 km', arrow: '↑' },
      { labelMl: 'കായൽക്കര · തോണിപ്പറമ്പ്', kmText: '2.3 km', arrow: '↑' },
    ]
  ),
  buildRoadsideKmBoard(
    'km_cross_west',
    'cross_west',
    0.38,
    -1,
    'blue',
    'മലബാർ സൗഹൃദ റോഡ്',
    [
      { labelMl: 'നെൽവയൽ · അഗ്രി വാലി', kmText: '0.7 km', arrow: '↑' },
      { labelMl: 'തോണിപ്പറമ്പ് · വാട്ടർ മെട്രോ', kmText: '1.8 km', arrow: '↑' },
      { labelMl: 'ഇൻഡസ്ട്രിയൽ ഏരിയ', kmText: '2.1 km', arrow: '→' },
    ]
  ),
  buildRoadsideKmBoard(
    'km_west_north',
    'c1_outer_n',
    0.66,
    -1,
    'green',
    'വടക്കേമൂല ഹെറിറ്റേജ് റോഡ്',
    [
      { labelMl: 'ഇൻഡസ്ട്രിയൽ ഏരിയ', kmText: '1.1 km', arrow: '←' },
      { labelMl: 'എയർപോർട്ട് സ്റ്റോപ്പ്', kmText: '2.9 km', arrow: '←' },
      { labelMl: 'വടക്കേ അങ്ങാടി · പാർക്ക്', kmText: '0.6 km', arrow: '↑' },
    ]
  ),
  buildRoadsideKmBoard(
    'km_south_campus',
    'c2_bot_mid',
    0.78,
    1,
    'blue',
    'ശൈഖുൽ ജാമിഅ നഗർ',
    [
      { labelMl: 'ക്യാമ്പസ് മുക്ക് · വായനശാല', kmText: '0.5 km', arrow: '↑' },
      { labelMl: 'കിഴക്കേക്കര · പള്ളിപ്പടി', kmText: '1.6 km', arrow: '→' },
      { labelMl: 'റെയിൽവേ സ്റ്റേഷൻ സ്റ്റോപ്പ്', kmText: '2.7 km', arrow: '←' },
    ]
  ),
];

export type GpsTravelMode = 'driving' | 'walking' | 'transit';

export interface SearchableMalabarPlace {
  id: string;
  category:
    | 'state'
    | 'district'
    | 'local_body'
    | 'ward'
    | 'area'
    | 'landmark'
    | 'bus_stop'
    | 'transit'
    | 'road';
  nameMl: string;
  nameEn: string;
  subtitleMl: string;
  x: number;
  z: number;
  icon: string;
  searchBlob: string;
  /** Preferred semantic zoom value when selected from search */
  preferredZoom?: number;
}

/**
 * Returns every searchable place across all 7 Semantic Zoom Layers:
 * State, District, Municipalities/Grama Panchayats, 6 Wards, 18 Localities,
 * 7 Honorific Roads, Landmarks (Al-Birr Pre-School etc.), 14 Bus Stops, Railway, Water Metro & Airport.
 */
export function getAllSearchableMalabarPlaces(): SearchableMalabarPlace[] {
  const results: SearchableMalabarPlace[] = [
    {
      id: 'state_kairali',
      category: 'state',
      nameMl: MALABAR_DISTRICT_SPEC.stateMl,
      nameEn: MALABAR_DISTRICT_SPEC.stateEn,
      subtitleMl: 'സംസ്ഥാനം · കൈരളി തീരം',
      x: MALABAR_DISTRICT_SPEC.centerX,
      z: MALABAR_DISTRICT_SPEC.centerZ,
      icon: '🏛️',
      searchBlob: 'kairali state കൈരളി സംസ്ഥാനം kerala'.toLowerCase(),
      preferredZoom: 1.0,
    },
    {
      id: 'district_malabar',
      category: 'district',
      nameMl: MALABAR_DISTRICT_SPEC.nameMl,
      nameEn: MALABAR_DISTRICT_SPEC.nameEn,
      subtitleMl: 'ജില്ല · കൈരളി സംസ്ഥാനം',
      x: MALABAR_DISTRICT_SPEC.centerX,
      z: MALABAR_DISTRICT_SPEC.centerZ,
      icon: '🗺️',
      searchBlob: 'malabar district മലബാർ ജില്ല'.toLowerCase(),
      preferredZoom: 1.48,
    },
    {
      id: 'lb_kayalkkara_municipality',
      category: 'local_body',
      nameMl: 'കായൽക്കര മുനിസിപ്പാലിറ്റി',
      nameEn: 'Kayalkkara Municipality',
      subtitleMl: 'മുനിസിപ്പാലിറ്റി · മലബാർ ജില്ല',
      x: -120,
      z: -38,
      icon: '🏢',
      searchBlob: 'kayalkkara municipality കായൽക്കര മുനിസിപ്പാലിറ്റി നഗരസഭ'.toLowerCase(),
      preferredZoom: 2.25,
    },
    {
      id: 'lb_kunnummal_grama_panchayat',
      category: 'local_body',
      nameMl: 'കുന്നുംമൽ ഗ്രാമപഞ്ചായത്ത്',
      nameEn: 'Kunnummal Grama Panchayat',
      subtitleMl: 'ഗ്രാമപഞ്ചായത്ത് · മലബാർ ജില്ല',
      x: 168,
      z: -52,
      icon: '🏡',
      searchBlob: 'kunnummal grama panchayat കുന്നുംമൽ ഗ്രാമപഞ്ചായത്ത് പഞ്ചായത്ത്'.toLowerCase(),
      preferredZoom: 2.25,
    },
    {
      id: 'lb_theeranagar_grama_panchayat',
      category: 'local_body',
      nameMl: 'തീരനഗർ ഗ്രാമപഞ്ചായത്ത്',
      nameEn: 'Theeranagar Grama Panchayat',
      subtitleMl: 'ഗ്രാമപഞ്ചായത്ത് · മലബാർ ജില്ല',
      x: 14,
      z: 158,
      icon: '🌊',
      searchBlob: 'theeranagar grama panchayat തീരനഗർ ഗ്രാമപഞ്ചായത്ത് പഞ്ചായത്ത്'.toLowerCase(),
      preferredZoom: 2.25,
    },
    ...[
      { num: 1, ml: 'ഒന്നാം വാർഡ്', lb: 'കായൽക്കര മുനിസിപ്പാലിറ്റി', x: -162, z: -124 },
      { num: 2, ml: 'രണ്ടാം വാർഡ്', lb: 'കുന്നുംമൽ ഗ്രാമപഞ്ചായത്ത്', x: 176, z: -128 },
      { num: 3, ml: 'മൂന്നാം വാർഡ്', lb: 'കുന്നുംമൽ ഗ്രാമപഞ്ചായത്ത്', x: 184, z: 34 },
      { num: 4, ml: 'നാലാം വാർഡ്', lb: 'കായൽക്കര മുനിസിപ്പാലിറ്റി', x: -144, z: 18 },
      { num: 5, ml: 'അഞ്ചാം വാർഡ്', lb: 'തീരനഗർ ഗ്രാമപഞ്ചായത്ത്', x: -172, z: 112 },
      { num: 6, ml: 'ആറാം വാർഡ്', lb: 'തീരനഗർ ഗ്രാമപഞ്ചായത്ത്', x: 68, z: 192 },
    ].map((w) => ({
      id: `ward_${w.num}`,
      category: 'ward' as const,
      nameMl: w.ml,
      nameEn: `Ward ${w.num}`,
      subtitleMl: `${w.lb} · വാർഡ് ${w.num}`,
      x: w.x,
      z: w.z,
      icon: '🏷️',
      searchBlob: `${w.ml} ward ${w.num} വാർഡ് ${w.lb}`.toLowerCase(),
      preferredZoom: 3.45,
    })),
  ];

  for (const area of MALABAR_DISTINCT_AREAS) {
    results.push({
      id: `area_${area.id}`,
      category: 'area',
      nameMl: area.nameMl,
      nameEn: area.nameEn,
      subtitleMl: `മലബാർ ജില്ല · ${area.nameEn}`,
      x: area.x,
      z: area.z,
      icon: area.terrainTag === 'industrial' ? '🏭' : area.terrainTag === 'boat_bank' ? '🛶' : '🗺️',
      searchBlob: `${area.nameMl} ${area.nameEn} ${area.keywords.join(' ')} malabar മലബാർ`.toLowerCase(),
      preferredZoom: 3.6,
    });
  }

  for (const road of MALABAR_HONORIFIC_ROADS) {
    results.push({
      id: `road_${road.id}`,
      category: 'road',
      nameMl: road.nameMl,
      nameEn: road.nameEn,
      subtitleMl: `${road.honorificAr} · മലബാർ`,
      x: road.anchorX,
      z: road.anchorZ,
      icon: '🛣️',
      searchBlob: `${road.nameMl} ${road.nameEn} road nagar റോഡ് നഗർ`.toLowerCase(),
      preferredZoom: 5.2,
    });
  }

  for (const stop of MALABAR_BUS_STOPS) {
    const icon =
      stop.transitHubKind === 'airport'
        ? '✈️'
        : stop.transitHubKind === 'railway'
        ? '🚆'
        : stop.transitHubKind === 'water_metro'
        ? '⛴️'
        : '🚏';
    results.push({
      id: stop.id,
      category: 'bus_stop',
      nameMl: stop.nameMl,
      nameEn: stop.nameEn,
      subtitleMl:
        stop.transitHubKind === 'bus'
          ? `ബസ് സ്റ്റോപ്പ് · ${stop.nameEn}`
          : `ട്രാൻസിറ്റ് ഹബ് · ${stop.nameEn}`,
      x: stop.roadX,
      z: stop.roadZ,
      icon,
      searchBlob: `${stop.nameMl} ${stop.nameEn} ${stop.keywords.join(' ')} bus stop സ്റ്റോപ്പ്`.toLowerCase(),
    });
  }

  for (const lm of MAHALLU_LANDMARKS) {
    const isAlBirr = lm.id === 'madrasa';
    const displayNameMl = isAlBirr ? 'അൽബിർ പ്രീ-സ്കൂൾ' : lm.nameMl;
    const displayNameEn = isAlBirr ? 'Al-Birr Pre-School' : lm.id.replace(/_/g, ' ');
    results.push({
      id: `lm_${lm.id}`,
      category: 'landmark',
      nameMl: displayNameMl,
      nameEn: displayNameEn,
      subtitleMl: isAlBirr ? 'അൽബിർ പ്രീ-സ്കൂൾ · കുന്നുംമൽ വളവ്' : 'മലബാർ ലാൻഡ്‌മാർക്ക്',
      x: lm.x,
      z: lm.z,
      icon:
        lm.id === 'masjid'
          ? '🕌'
          : lm.id === 'hospital'
          ? '🏥'
          : isAlBirr
          ? '🏫'
          : lm.id === 'petrol_pump'
          ? '⛽'
          : lm.id === 'fire_station'
          ? '🚒'
          : '📍',
      searchBlob: `${displayNameMl} ${lm.nameMl} ${lm.shortMl} ${displayNameEn} ${lm.id}`.toLowerCase(),
    });
  }

  for (const st of RAILWAY_WORLD_SPEC.stations) {
    results.push({
      id: `rail_${st.id}`,
      category: 'transit',
      nameMl: st.nameMl,
      nameEn: 'Railway Station',
      subtitleMl: 'റെയിൽവേ സ്റ്റേഷൻ',
      x: st.x,
      z: st.z,
      icon: '🚆',
      searchBlob: `${st.nameMl} railway train station റെയിൽവേ ട്രെയിൻ`.toLowerCase(),
    });
  }

  for (const jt of [
    { id: 'boat_jetty', nameMl: 'ബോട്ട് കടവ് · വാട്ടർ മെട്രോ കടവ്', x: WATERWAY_SPECS.boatJetty.x, z: WATERWAY_SPECS.boatJetty.z },
    { id: 'coastal_jetty', nameMl: 'തീരനഗർ കടൽ ജെട്ടി', x: WATERWAY_SPECS.coastalJetty.x, z: WATERWAY_SPECS.coastalJetty.z },
    { id: 'ship_harbor', nameMl: 'മലബാർ കപ്പൽ ഹാർബർ', x: WATERWAY_SPECS.shipHarbor.x, z: WATERWAY_SPECS.shipHarbor.z },
  ]) {
    results.push({
      id: `jetty_${jt.id}`,
      category: 'transit',
      nameMl: jt.nameMl,
      nameEn: 'Water Metro Jetty',
      subtitleMl: 'വാട്ടർ മെട്രോ കടവ്',
      x: jt.x,
      z: jt.z,
      icon: '⛴️',
      searchBlob: `${jt.nameMl} water metro jetty kadavu boat വാട്ടർ മെട്രോ കടവ്`.toLowerCase(),
    });
  }

  results.push({
    id: 'hub_airport',
    category: 'transit',
    nameMl: 'മലബാർ വിമാനത്താവളം',
    nameEn: 'Malabar Airport',
    subtitleMl: 'അന്താരാഷ്ട്ര വിമാനത്താവളം · ഹെലിപാഡ്',
    x: AIRPORT_WORLD_SPEC.terminalX,
    z: AIRPORT_WORLD_SPEC.terminalZ,
    icon: '✈️',
    searchBlob: 'airport malabar വിമാനത്താവളം എയർപോർട്ട് helipad flight'.toLowerCase(),
  });

  // Dedicated District: Al-Bayan Township (അൽ ബയാൻ ടൗൺഷിപ്പ് ജില്ല) & all 13-Zone Compounds
  results.push({
    id: 'district_al_bayan_township',
    category: 'area',
    nameMl: AL_BAYAN_DISTRICT_SPEC.nameMl,
    nameEn: AL_BAYAN_DISTRICT_SPEC.nameEn,
    subtitleMl: AL_BAYAN_DISTRICT_SPEC.subtitleMl,
    x: AL_BAYAN_DISTRICT_SPEC.centerX,
    z: AL_BAYAN_DISTRICT_SPEC.centerZ,
    icon: '🕌',
    searchBlob: 'al bayan township district അൽ ബയാൻ ടൗൺഷിപ്പ് ജില്ല 13 zones sufi village masjid'.toLowerCase(),
  });

  for (const comp of AL_BAYAN_COMPOUNDS) {
    results.push({
      id: comp.id,
      category: 'landmark',
      nameMl: comp.nameMl,
      nameEn: comp.nameEn,
      subtitleMl: `അൽ ബയാൻ ടൗൺഷിപ്പ് · മേഖല ${comp.zoneNumber}`,
      x: comp.roadSide === -1 ? comp.x + 24 : comp.x - 24,
      z: comp.z,
      icon: comp.zoneNumber === 1 ? '🕌' : comp.zoneNumber === 2 ? '🎓' : comp.zoneNumber === 3 ? '🏥' : comp.zoneNumber === 4 ? '🌿' : comp.zoneNumber === 7 ? '⚡' : comp.zoneNumber === 9 ? '🔭' : comp.zoneNumber === 11 ? '⚽' : comp.zoneNumber === 12 ? '🚁' : '🏛️',
      searchBlob: `${comp.nameMl} ${comp.nameEn} ${comp.subtitleMl} al bayan അൽ ബയാൻ ${comp.keywords.join(' ')}`.toLowerCase(),
    });
  }

  // 4 Service Stations (Vehicle Wash, Paint Shop, Mechanic Garage, Ship Drydock)
  const stationMeta: Record<string, { nameEn: string; icon: string; extraKw: string }> = {
    vehicle_wash: { nameEn: 'Vehicle Wash', icon: '🧼', extraKw: 'car wash clean water' },
    paint_shop: { nameEn: 'Paint Shop', icon: '🎨', extraKw: 'auto paint color booth livery' },
    mechanic_garage: { nameEn: 'Mechanic Garage', icon: '🔧', extraKw: 'repair maintenance fitness fuel ev' },
    ship_drydock: { nameEn: 'Ship Drydock', icon: '⚓', extraKw: 'boat ship hull repair fitness harbor' },
  };
  for (const st of SERVICE_STATION_SPECS) {
    const m = stationMeta[st.kind] || { nameEn: st.kind, icon: '🛠️', extraKw: '' };
    results.push({
      id: st.id,
      category: 'landmark',
      nameMl: st.nameMl,
      nameEn: m.nameEn,
      subtitleMl: `${m.nameEn} · സർവീസ് സ്റ്റേഷൻ`,
      x: st.roadAnchorX ?? st.x,
      z: st.roadAnchorZ ?? st.z,
      icon: m.icon,
      searchBlob: `${st.nameMl} ${m.nameEn} ${m.extraKw} service station വാഹന ഫിറ്റ്നസ് അറ്റകുറ്റപ്പണി`.toLowerCase(),
      preferredZoom: st.marineOnly ? 4.4 : 5.4,
    });
  }

  results.push({
    id: MOBILE_SHOP_LANDMARK_SPEC.id,
    category: 'landmark',
    nameMl: MOBILE_SHOP_LANDMARK_SPEC.nameMl,
    nameEn: 'Mobile Shop & Fast Charger',
    subtitleMl: 'മൊബൈൽ ഷോപ്പ് · ബാറ്ററി 100% ചാർജിംഗ് സ്റ്റേഷൻ',
    x: MOBILE_SHOP_LANDMARK_SPEC.roadAnchorX,
    z: MOBILE_SHOP_LANDMARK_SPEC.roadAnchorZ,
    icon: '📱',
    searchBlob: `${MOBILE_SHOP_LANDMARK_SPEC.nameMl} ${MOBILE_SHOP_LANDMARK_SPEC.arabicLabel} mobile shop battery charge smartphone charger മൊബൈൽ ഷോപ്പ് ചാർജിംഗ്`.toLowerCase(),
    preferredZoom: 5.4,
  });

  // Transport Stands (KSRTC, Private Bus, Auto-Rickshaw, Taxi)
  for (const stand of TRANSPORT_STAND_SPECS) {
    const icon =
      stand.kind === 'ksrtc_bus'
        ? '🚌'
        : stand.kind === 'private_bus'
        ? '🚍'
        : stand.kind === 'auto_stand'
        ? '🛺'
        : '🚕';
    results.push({
      id: stand.id,
      category: 'transit',
      nameMl: stand.nameMl,
      nameEn: stand.nameEn,
      subtitleMl: stand.subtitleMl,
      x: stand.x,
      z: stand.z,
      icon,
      searchBlob: `${stand.nameMl} ${stand.nameEn} ${stand.nameAr} ${stand.keywords.join(' ')}`.toLowerCase(),
      preferredZoom: 5.0,
    });
  }

  // NH-66 IRC Highway Service Road Bus Stops (strictly on Service Roads only)
  for (const stop of IRC_HIGHWAY_BUS_STOPS) {
    results.push({
      id: stop.id,
      category: 'bus_stop',
      nameMl: stop.nameMl,
      nameEn: 'NH-66 Service Road Bus Stop',
      subtitleMl: stop.subtitleMl,
      x: stop.x,
      z: stop.z,
      icon: '🚏',
      searchBlob: `${stop.nameMl} ${stop.subtitleMl} nh66 highway service road bus stop ഹൈവേ സർവീസ് റോഡ് ബസ് സ്റ്റോപ്പ്`.toLowerCase(),
      preferredZoom: 5.0,
    });
  }

  return results;
}

export interface GpsModePlanSummary {
  mode: GpsTravelMode;
  distanceKm: number;
  etaMinutes: number;
  headlineMl: string;
  stepsMl: string[];
  nearestBoardStop?: LandmarkBusStopSpec;
  nearestDropStop?: LandmarkBusStopSpec;
}

/**
 * Computes a realistic 3-mode GPS summary (Walking / Driving / Public Transit)
 * including nearest Bus Stop, Water Metro, Railway, or Airport transfer guidance.
 */
export function computeGpsModePlan(
  mode: GpsTravelMode,
  fromX: number,
  fromZ: number,
  toX: number,
  toZ: number,
  destinationLabelMl: string
): GpsModePlanSummary {
  const rawMeters = Math.hypot(toX - fromX, toZ - fromZ);
  const roadMultiplier = mode === 'walking' ? 1.18 : 1.32;
  const realisticKm = Math.max(0.1, Number(((rawMeters * roadMultiplier) / 145).toFixed(1)));

  if (mode === 'walking') {
    const etaMin = Math.max(1, Math.round((realisticKm / 4.8) * 60));
    return {
      mode,
      distanceKm: realisticKm,
      etaMinutes: etaMin,
      headlineMl: `🚶 നടക്കേണ്ട ദൂരം ${realisticKm.toFixed(1)} km · ~${etaMin} മിനിറ്റ്`,
      stepsMl: [
        'ഫുട്പാത്തിലൂടെ സുരക്ഷിതമായി നടക്കുക (സീബ്രാ ക്രോസിംഗ് ഉപയോഗിക്കൂ).',
        `${destinationLabelMl} ലക്ഷ്യസ്ഥാനത്തേക്ക് നേരെ എത്താം.`,
      ],
    };
  }

  if (mode === 'driving') {
    const etaMin = Math.max(1, Math.round((realisticKm / 34) * 60));
    return {
      mode,
      distanceKm: realisticKm,
      etaMinutes: etaMin,
      headlineMl: `🚗 ഡ്രൈവിംഗ് ${realisticKm.toFixed(1)} km · ~${etaMin} മിനിറ്റ്`,
      stepsMl: [
        'കൈരളി ഇടതുവശം ലെയ്ൻ പാലിച്ച് റോഡ് വഴി ഓടിക്കുക.',
        `ഓട്ടോ-റൈഡ് ON ആക്കിയാൽ നേരിട്ട് ${destinationLabelMl} എത്തിക്കും.`,
      ],
    };
  }

  let boardStop = MALABAR_BUS_STOPS[0];
  let boardDist = Infinity;
  let dropStop = MALABAR_BUS_STOPS[0];
  let dropDist = Infinity;

  for (const st of MALABAR_BUS_STOPS) {
    const db = Math.hypot(st.roadX - fromX, st.roadZ - fromZ);
    if (db < boardDist) {
      boardDist = db;
      boardStop = st;
    }
    const dd = Math.hypot(st.roadX - toX, st.roadZ - toZ);
    if (dd < dropDist) {
      dropDist = dd;
      dropStop = st;
    }
  }

  const walkToBoardKm = Math.max(0.1, Number((boardDist / 145).toFixed(1)));
  const walkFromDropKm = Math.max(0.1, Number((dropDist / 145).toFixed(1)));
  const transitModeLabel =
    dropStop.transitHubKind === 'water_metro' || boardStop.transitHubKind === 'water_metro'
      ? 'ബസ് + വാട്ടർ മെട്രോ'
      : dropStop.transitHubKind === 'railway' || boardStop.transitHubKind === 'railway'
      ? 'ബസ് + റെയിൽവേ'
      : dropStop.transitHubKind === 'airport'
      ? 'ബസ് → എയർപോർട്ട് ഷട്ടിൽ'
      : 'മലബാർ ലോക്കൽ ബസ്';

  const etaMin = Math.max(2, Math.round((realisticKm / 24) * 60 + 2));

  return {
    mode: 'transit',
    distanceKm: realisticKm,
    etaMinutes: etaMin,
    headlineMl: `🚌 ${transitModeLabel} · ${realisticKm.toFixed(1)} km · ~${etaMin} മിനിറ്റ്`,
    stepsMl:
      boardStop.id === dropStop.id
        ? [
            `ഏറ്റവും അടുത്ത സ്റ്റോപ്പ്: ${boardStop.nameMl} (${walkToBoardKm.toFixed(1)} km).`,
            `നേരിട്ട് ${destinationLabelMl} ലക്ഷ്യസ്ഥാനത്തേക്ക് നടക്കാം.`,
          ]
        : [
            `1. ${boardStop.nameMl} സ്റ്റോപ്പിലേക്ക് നടക്കുക (${walkToBoardKm.toFixed(1)} km).`,
            `2. ${transitModeLabel} വഴി ${dropStop.nameMl} സ്റ്റോപ്പിൽ ഇറങ്ങുക.`,
            `3. അവിടെ നിന്ന് ${destinationLabelMl} (${walkFromDropKm.toFixed(1)} km).`,
          ],
    nearestBoardStop: boardStop,
    nearestDropStop: dropStop,
  };
}
