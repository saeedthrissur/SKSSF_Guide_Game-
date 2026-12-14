/**
 * 7-Continent Spherical Globe Hierarchy, 8 Airports (4 Domestic + 4 International SIC)
 * & 4 Inter-State Playable Regions (Step 9)
 *
 * Pure data & spherical math module — ZERO Three.js imports (safe for Home Screen & 2D UI).
 * Enforces full Arabic tashkeel (تَشْكِيلْ), strictly aniconic family-friendly naming,
 * and zero sacred/spiritual or real-world personal/royal place duplicates.
 */

export type ContinentId =
  | 'asia'
  | 'africa'
  | 'europe'
  | 'north_america'
  | 'south_america'
  | 'oceania'
  | 'antarctica';

export type InterStateRegionId =
  | 'kairali'
  | 'tamizhagam'
  | 'ganga_valley'
  | 'deccan_plateau';

export interface ContinentSpec {
  id: ContinentId;
  nameEn: string;
  nameMl: string;
  arabicName: string;
  centerLat: number;
  centerLon: number;
  colorHex: string;
  accentHex: string;
  summaryMl: string;
  sampleCountries: readonly {
    id: string;
    nameMl: string;
    arabicName: string;
    states: readonly {
      id: string;
      nameMl: string;
      districts: readonly {
        id: string;
        nameMl: string;
        taluks: readonly {
          id: string;
          nameMl: string;
          wards: readonly string[];
        }[];
      }[];
    }[];
  }[];
}

export interface AirportHubSpec {
  code: string;
  category: 'domestic' | 'international';
  nameMl: string;
  arabicName: string;
  cityMl: string;
  countryMl: string;
  continentId: ContinentId;
  linkedRegionId: InterStateRegionId;
  lat: number;
  lon: number;
  runwayLengthM: number;
  seaplaneDockAvailable: boolean;
  flightDurationLabelMl: string;
  rewardCoins: number;
}

export interface InterStateRegionMissionSpec {
  id: string;
  regionId: InterStateRegionId;
  titleMl: string;
  badgeMl: string;
  descriptionMl: string;
  recommendedVehicle: 'jcb' | 'crane' | 'ambulance' | 'car' | 'seaplane';
  targetX: number;
  targetZ: number;
  rewardCoins: number;
}

export interface InterStateRegionSpec {
  id: InterStateRegionId;
  nameMl: string;
  englishName: string;
  arabicName: string;
  subZonesMl: readonly string[];
  climateNoteMl: string;
  defaultSeason: 'summer' | 'monsoon' | 'winter' | 'spring';
  groundTintHex: number;
  skyTintHex: number;
  fogDensityMultiplier: number;
  airportCode: string;
  lat: number;
  lon: number;
  spawnPose: { x: number; z: number; headingRad: number };
  highlightsMl: readonly string[];
  missions: readonly InterStateRegionMissionSpec[];
}

/** Seamless wrap-around longitude [-180, 180) so globe travel never hits a dead-end wall */
export function wrapLongitudeDeg(lon: number): number {
  let wrapped = ((lon + 180) % 360 + 360) % 360 - 180;
  if (wrapped === -180) wrapped = 180;
  return wrapped;
}

/** Clamp latitude smoothly within polar bounds [-85, 85] */
export function clampLatitudeDeg(lat: number): number {
  return Math.max(-85, Math.min(85, lat));
}

/** Convert geographic (lat, lon) in degrees to unit 3D sphere coordinates (Y-up, right-handed) */
export function latLonToSphereXYZ(
  latDeg: number,
  lonDeg: number,
  radius: number
): { x: number; y: number; z: number } {
  const phi = ((90 - latDeg) * Math.PI) / 180;
  const theta = ((lonDeg + 180) * Math.PI) / 180;
  return {
    x: -radius * Math.sin(phi) * Math.cos(theta),
    y: radius * Math.cos(phi),
    z: radius * Math.sin(phi) * Math.sin(theta),
  };
}

export const SEVEN_CONTINENTS: readonly ContinentSpec[] = [
  {
    id: 'asia',
    nameEn: 'Asia',
    nameMl: 'ഏഷ്യ',
    arabicName: 'آسْيَا',
    centerLat: 22,
    centerLon: 76,
    colorHex: '#10b981',
    accentHex: '#34d399',
    summaryMl: 'കൈരളി, തമിഴകം, ഗംഗാവാലി, ഡെക്കാൻ പീഠഭൂമി & ഗൾഫ് SIC കേന്ദ്രങ്ങൾ',
    sampleCountries: [
      {
        id: 'india',
        nameMl: 'ഇന്ത്യ',
        arabicName: 'اَلْهِنْدْ',
        states: [
          {
            id: 'kairali',
            nameMl: 'കൈരളി (കേരളം)',
            districts: [
              {
                id: 'malabar',
                nameMl: 'മലബാർ ജില്ല',
                taluks: [
                  {
                    id: 'theeranagar_taluk',
                    nameMl: 'തീരനഗർ താലൂക്ക്',
                    wards: ['വാർഡ് 1 (ഓഫീസ്പടി)', 'വാർഡ് 2 (താഴത്തങ്ങാടി)', 'വാർഡ് 3 (കുന്നുമ്മൽ)', 'വാർഡ് 4 (തോണിപ്പറമ്പ്)', 'വാർഡ് 5 (ഇൻഡസ്ട്രിയൽ ഏരിയ)', 'വാർഡ് 6 (തീരനഗർ ഹാർബർ)'],
                  },
                ],
              },
              {
                id: 'al_bayan_township',
                nameMl: 'അൽ ബയാൻ ടൗൺഷിപ്പ് ജില്ല',
                taluks: [
                  {
                    id: 'albayan_spiritual_edu_taluk',
                    nameMl: 'ആത്മീയ-വിദ്യാഭ്യാസ-ശാസ്ത്ര മേഖല (1–3, 9)',
                    wards: [
                      'മേഖല 1 (ഗ്രാൻഡ് മസ്ജിദ് & സൂഫി റിട്രീറ്റ്)',
                      'മേഖല 2 (ഷീ ക്യാമ്പസ്, യൂണിവേഴ്സിറ്റി & മദ്റസകൾ)',
                      'മേഖല 3 (സ്പെഷ്യാലിറ്റി ആശുപത്രി & വെൽനസ്)',
                      'മേഖല 9 (ശാസ്ത്ര മ്യൂസിയം & വാനനിരീക്ഷണാലയം)',
                    ],
                  },
                  {
                    id: 'albayan_eco_community_taluk',
                    nameMl: 'ഹരിത-സാങ്കേതിക-സാമൂഹിക മേഖല (4–8, 10–13)',
                    wards: [
                      'മേഖല 4–6 (ഓഫ്-ഗ്രിഡ് സൂഫി വില്ലേജ്, വാണിജ്യം & ജൈവ കൃഷി)',
                      'മേഖല 7–8 (സൈബർ, റിന്യൂവബിൾ എനർജി & ഇക്കോ വ്യവസായം)',
                      'മേഖല 10–11 (ഭരണം, വഖഫ് & സ്പോർട്സ് അക്കാദമി)',
                      'മേഖല 12–13 (എമർജൻസി ഹെലിപാഡ് & സമൂഹ ശാക്തീകരണം)',
                    ],
                  },
                ],
              },
              {
                id: 'kayalnad',
                nameMl: 'കായൽനാട് ജില്ല',
                taluks: [
                  {
                    id: 'water_metro_taluk',
                    nameMl: 'വാട്ടർ മെട്രോ & മലനാട് താലൂക്ക്',
                    wards: ['വാർഡ് 1', 'വാർഡ് 2', 'വാർഡ് 3', 'വാർഡ് 4', 'വാർഡ് 5', 'വാർഡ് 6'],
                  },
                ],
              },
            ],
          },
          {
            id: 'tamizhagam',
            nameMl: 'തമിഴകം (തമിഴ്നാട്)',
            districts: [
              {
                id: 'wind_plains',
                nameMl: 'കാറ്റാടി സമതലം ജില്ല',
                taluks: [
                  {
                    id: 'coastal_highway_taluk',
                    nameMl: 'തീരദേശ ഹൈവേ താലൂക്ക്',
                    wards: ['വാർഡ് 1', 'വാർഡ് 2', 'വാർഡ് 3', 'വാർഡ് 4', 'വാർഡ് 5', 'വാർഡ് 6'],
                  },
                ],
              },
            ],
          },
          {
            id: 'karnataka',
            nameMl: 'കർണാടക',
            districts: [
              {
                id: 'coastal_karavali',
                nameMl: 'കരാവലി തീരദേശ ജില്ല',
                taluks: [
                  {
                    id: 'mangaluru_corridor_taluk',
                    nameMl: 'ഉത്തര തീരദേശ താലൂക്ക്',
                    wards: ['വാർഡ് 1', 'വാർഡ് 2', 'വാർഡ് 3', 'വാർഡ് 4', 'വാർഡ് 5', 'വാർഡ് 6'],
                  },
                ],
              },
              {
                id: 'malnad_hills',
                nameMl: 'മൽനാട് കുന്നിൻപ്രദേശ ജില്ല',
                taluks: [
                  {
                    id: 'sahya_green_taluk',
                    nameMl: 'സഹ്യഹരിത താലൂക്ക്',
                    wards: ['വാർഡ് 1', 'വാർഡ് 2', 'വാർഡ് 3', 'വാർഡ് 4', 'വാർഡ് 5', 'വാർഡ് 6'],
                  },
                ],
              },
            ],
          },
          {
            id: 'ganga_valley',
            nameMl: 'ഗംഗാവാലി',
            districts: [
              {
                id: 'north_campus_district',
                nameMl: 'ഉത്തര ഗ്രാമീണ വിദ്യാഭ്യാസ ജില്ല',
                taluks: [
                  {
                    id: 'winter_relief_taluk',
                    nameMl: 'ശൈത്യകാല സേവന താലൂക്ക്',
                    wards: ['വാർഡ് 1', 'വാർഡ് 2', 'വാർഡ് 3', 'വാർഡ് 4', 'വാർഡ് 5', 'വാർഡ് 6'],
                  },
                ],
              },
            ],
          },
          {
            id: 'deccan_plateau',
            nameMl: 'ഡെക്കാൻ പീഠഭൂമി',
            districts: [
              {
                id: 'central_uni_district',
                nameMl: 'സെൻട്രൽ യൂണിവേഴ്സിറ്റി ജില്ല',
                taluks: [
                  {
                    id: 'trend_hub_taluk',
                    nameMl: 'TREND അക്കാദമിക് താലൂക്ക്',
                    wards: ['വാർഡ് 1', 'വാർഡ് 2', 'വാർഡ് 3', 'വാർഡ് 4', 'വാർഡ് 5', 'വാർഡ് 6'],
                  },
                ],
              },
            ],
          },
        ],
      },
      {
        id: 'gcc_sic',
        nameMl: 'ഗൾഫ് SIC കേന്ദ്രങ്ങൾ',
        arabicName: 'مَرَاكِزُ الْخَلِيجْ',
        states: [
          {
            id: 'dubai_sic',
            nameMl: 'ദുബായ് (دُبَيْ)',
            districts: [
              {
                id: 'dubai_port_dist',
                nameMl: 'ദുബായ് SIC മേഖല',
                taluks: [
                  {
                    id: 'dubai_sector',
                    nameMl: 'ദുബായ് സെക്ടർ',
                    wards: ['വാർഡ് 1', 'വാർഡ് 2', 'വാർഡ് 3', 'വാർഡ് 4', 'വാർഡ് 5', 'വാർഡ് 6'],
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'africa',
    nameEn: 'Africa',
    nameMl: 'ആഫ്രിക്ക',
    arabicName: 'إِفْرِيقْيَا',
    centerLat: 4,
    centerLon: 20,
    colorHex: '#f59e0b',
    accentHex: '#fbbf24',
    summaryMl: 'നൈൽ താഴ്‌വര, സവന്ന സമുദ്ര പാതകൾ & കിഴക്കൻ ആഫ്രിക്കൻ പഠന കേന്ദ്രങ്ങൾ',
    sampleCountries: [
      {
        id: 'kenya_hub',
        nameMl: 'കിഴക്കൻ ആഫ്രിക്കൻ മേഖല',
        arabicName: 'شَرْقُ إِفْرِيقْيَا',
        states: [
          {
            id: 'coastal_east_africa',
            nameMl: 'തീരദേശ പ്രവിശ്യ',
            districts: [
              {
                id: 'harbor_dist',
                nameMl: 'ഹാർബർ ജില്ല',
                taluks: [{ id: 'port_taluk', nameMl: 'പോർട്ട് താലൂക്ക്', wards: ['വാർഡ് 1', 'വാർഡ് 2', 'വാർഡ് 3', 'വാർഡ് 4', 'വാർഡ് 5', 'വാർഡ് 6'] }],
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'europe',
    nameEn: 'Europe',
    nameMl: 'യൂറോപ്പ്',
    arabicName: 'أُورُوبَّا',
    centerLat: 49,
    centerLon: 12,
    colorHex: '#3b82f6',
    accentHex: '#60a5fa',
    summaryMl: 'യൂറോപ്യൻ പ്രവാസി പഠന കൂട്ടായ്മ & അക്കാദമിക് സെന്ററുകൾ',
    sampleCountries: [
      {
        id: 'uk_hub',
        nameMl: 'പടിഞ്ഞാറൻ യൂറോപ്പ്',
        arabicName: 'غَرْبُ أُورُوبَّا',
        states: [
          {
            id: 'london_province',
            nameMl: 'മെട്രോ പ്രവിശ്യ',
            districts: [
              {
                id: 'thames_dist',
                nameMl: 'അക്കാദമിക് ജില്ല',
                taluks: [{ id: 'edu_taluk', nameMl: 'വിദ്യാഭ്യാസ താലൂക്ക്', wards: ['വാർഡ് 1', 'വാർഡ് 2', 'വാർഡ് 3', 'വാർഡ് 4', 'വാർഡ് 5', 'വാർഡ് 6'] }],
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'north_america',
    nameEn: 'North America',
    nameMl: 'വടക്കേ അമേരിക്ക',
    arabicName: 'أَمْرِيكَا الشَّمَالِيَّة',
    centerLat: 40,
    centerLon: -98,
    colorHex: '#14b8a6',
    accentHex: '#2dd4bf',
    summaryMl: 'അറ്റ്ലാന്റിക് മുതൽ പസഫിക് വരെയുള്ള വിദ്യാർത്ഥി സാമൂഹിക കേന്ദ്രങ്ങൾ',
    sampleCountries: [
      {
        id: 'na_hub',
        nameMl: 'വടക്കേ അമേരിക്കൻ മേഖല',
        arabicName: 'شَمَالُ أَمْرِيكَا',
        states: [
          {
            id: 'great_lakes_state',
            nameMl: 'ഗ്രേറ്റ് ലേക്സ് പ്രവിശ്യ',
            districts: [
              {
                id: 'lakes_dist',
                nameMl: 'കമ്മ്യൂണിറ്റി ജില്ല',
                taluks: [{ id: 'lake_taluk', nameMl: 'ലേക്ക് താലൂക്ക്', wards: ['വാർഡ് 1', 'വാർഡ് 2', 'വാർഡ് 3', 'വാർഡ് 4', 'വാർഡ് 5', 'വാർഡ് 6'] }],
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'south_america',
    nameEn: 'South America',
    nameMl: 'തെക്കേ അമേരിക്ക',
    arabicName: 'أَمْرِيكَا الْجَنُوبِيَّة',
    centerLat: -16,
    centerLon: -58,
    colorHex: '#22c55e',
    accentHex: '#4ade80',
    summaryMl: 'ആമസോൺ മഴക്കാടുകളും ആൻഡീസ് പർവ്വത നിരകളും സമുദ്ര പാതകളും',
    sampleCountries: [
      {
        id: 'sa_hub',
        nameMl: 'തെക്കേ അമേരിക്കൻ മേഖല',
        arabicName: 'جَنُوبُ أَمْرِيكَا',
        states: [
          {
            id: 'atlantic_sa',
            nameMl: 'അറ്റ്ലാന്റിക് പ്രവിശ്യ',
            districts: [
              {
                id: 'bay_dist',
                nameMl: 'ബേ ജില്ല',
                taluks: [{ id: 'bay_taluk', nameMl: 'ബേ താലൂക്ക്', wards: ['വാർഡ് 1', 'വാർഡ് 2', 'വാർഡ് 3', 'വാർഡ് 4', 'വാർഡ് 5', 'വാർഡ് 6'] }],
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'oceania',
    nameEn: 'Oceania',
    nameMl: 'ഓഷ്യാനിയ',
    arabicName: 'أُوقْيَانُوسْيَا',
    centerLat: -25,
    centerLon: 134,
    colorHex: '#f97316',
    accentHex: '#fb923c',
    summaryMl: 'ഓസ്ട്രേലിയൻ & പസഫിക് പ്രവാസി വിദ്യാർത്ഥി സേവന കേന്ദ്രങ്ങൾ',
    sampleCountries: [
      {
        id: 'aus_hub',
        nameMl: 'ഓസ്ട്രേലിയൻ മേഖല',
        arabicName: 'أُسْتُرَالْيَا',
        states: [
          {
            id: 'southern_coast',
            nameMl: 'തെക്കൻ തീര പ്രവിശ്യ',
            districts: [
              {
                id: 'harbor_south',
                nameMl: 'ഹാർബർ ജില്ല',
                taluks: [{ id: 'south_taluk', nameMl: 'സൗത്ത് താലൂക്ക്', wards: ['വാർഡ് 1', 'വാർഡ് 2', 'വാർഡ് 3', 'വാർഡ് 4', 'വാർഡ് 5', 'വാർഡ് 6'] }],
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'antarctica',
    nameEn: 'Antarctica',
    nameMl: 'അന്റാർട്ടിക്ക',
    arabicName: 'أَنْتَارْكْتِيكَا',
    centerLat: -78,
    centerLon: 20,
    colorHex: '#e0f2fe',
    accentHex: '#bae6fd',
    summaryMl: 'ദക്ഷിണ ധ്രുവ ശാസ്ത്ര നിരീക്ഷണ മേഖല & കാലാവസ്ഥാ പഠന സ്റ്റേഷൻ',
    sampleCountries: [
      {
        id: 'polar_science',
        nameMl: 'ധ്രുവ ശാസ്ത്ര മേഖല',
        arabicName: 'اَلْقُطْبُ الْجَنُوبِيّ',
        states: [
          {
            id: 'ice_shelf',
            nameMl: 'ഐസ് ഷെൽഫ് സോൺ',
            districts: [
              {
                id: 'research_dist',
                nameMl: 'ഗവേഷണ സ്റ്റേഷൻ ജില്ല',
                taluks: [{ id: 'polar_taluk', nameMl: 'പോളാർ സെക്ടർ', wards: ['വാർഡ് 1', 'വാർഡ് 2', 'വാർഡ് 3', 'വാർഡ് 4', 'വാർഡ് 5', 'വാർഡ് 6'] }],
              },
            ],
          },
        ],
      },
    ],
  },
];

/** 8 Airports: 4 Domestic Airports + 4 International SIC Hub Airports */
export const EIGHT_AIRPORTS: readonly AirportHubSpec[] = [
  // 4 Domestic Airports
  {
    code: 'MLB',
    category: 'domestic',
    nameMl: 'മലബാർ അന്താരാഷ്ട്ര വിമാനത്താവളം',
    arabicName: 'مَطَارُ مَلَبَارْ',
    cityMl: 'മലബാർ · കൈരളി',
    countryMl: 'ഇന്ത്യ (ആഭ്യന്തരം)',
    continentId: 'asia',
    linkedRegionId: 'kairali',
    lat: 11.14,
    lon: 75.95,
    runwayLengthM: 2850,
    seaplaneDockAvailable: true,
    flightDurationLabelMl: 'ഹോം എയർപോർട്ട്',
    rewardCoins: 40,
  },
  {
    code: 'COK',
    category: 'domestic',
    nameMl: 'കായൽനാട് വാട്ടർ-എയർ ഹബ്',
    arabicName: 'مَطَارُ كَايَالْنَادْ',
    cityMl: 'കായൽനാട് · കൈരളി',
    countryMl: 'ഇന്ത്യ (ആഭ്യന്തരം)',
    continentId: 'asia',
    linkedRegionId: 'kairali',
    lat: 10.15,
    lon: 76.4,
    runwayLengthM: 3400,
    seaplaneDockAvailable: true,
    flightDurationLabelMl: '35 മിനിറ്റ് (ആഭ്യന്തരം)',
    rewardCoins: 60,
  },
  {
    code: 'MAA',
    category: 'domestic',
    nameMl: 'തമിഴകം കോസ്റ്റൽ എയർപോർട്ട്',
    arabicName: 'مَطَارُ تَامِيلْ',
    cityMl: 'തമിഴകം തീരദേശം',
    countryMl: 'ഇന്ത്യ (ആഭ്യന്തരം)',
    continentId: 'asia',
    linkedRegionId: 'tamizhagam',
    lat: 12.99,
    lon: 80.17,
    runwayLengthM: 3650,
    seaplaneDockAvailable: true,
    flightDurationLabelMl: '1 മണിക്കൂർ 10 മിനിറ്റ്',
    rewardCoins: 75,
  },
  {
    code: 'VNS',
    category: 'domestic',
    nameMl: 'ഗംഗാവാലി ഗ്രാമീണ എയർപോർട്ട്',
    arabicName: 'مَطَارُ وَادِي الْغَانْغْ',
    cityMl: 'ഗംഗാവാലി · ഉത്തരേന്ത്യ',
    countryMl: 'ഇന്ത്യ (ആഭ്യന്തരം)',
    continentId: 'asia',
    linkedRegionId: 'ganga_valley',
    lat: 25.45,
    lon: 82.86,
    runwayLengthM: 2745,
    seaplaneDockAvailable: false,
    flightDurationLabelMl: '2 മണിക്കൂർ 40 മിനിറ്റ്',
    rewardCoins: 95,
  },
  // 4 International SIC Hub Airports (Full Arabic Tashkeel, zero sacred/royal duplicates)
  {
    code: 'DXB',
    category: 'international',
    nameMl: 'ദുബായ് SIC അന്താരാഷ്ട്ര എയർപോർട്ട്',
    arabicName: 'دُبَيْ',
    cityMl: 'ദുബായ് · യു.എ.ഇ',
    countryMl: 'അന്താരാഷ്ട്ര SIC ഹബ്',
    continentId: 'asia',
    linkedRegionId: 'kairali',
    lat: 25.25,
    lon: 55.36,
    runwayLengthM: 4000,
    seaplaneDockAvailable: true,
    flightDurationLabelMl: '3 മണിക്കൂർ 55 മിനിറ്റ്',
    rewardCoins: 140,
  },
  {
    code: 'JED',
    category: 'international',
    nameMl: 'ജിദ്ദ SIC അന്താരാഷ്ട്ര എയർപോർട്ട്',
    arabicName: 'جُدَّة',
    cityMl: 'ജിദ്ദ · ചെങ്കടൽ തീരം',
    countryMl: 'അന്താരാഷ്ട്ര SIC ഹബ്',
    continentId: 'asia',
    linkedRegionId: 'kairali',
    lat: 21.67,
    lon: 39.15,
    runwayLengthM: 4000,
    seaplaneDockAvailable: true,
    flightDurationLabelMl: '5 മണിക്കൂർ 15 മിനിറ്റ്',
    rewardCoins: 165,
  },
  {
    code: 'DOH',
    category: 'international',
    nameMl: 'ദോഹ SIC അന്താരാഷ്ട്ര എയർപോർട്ട്',
    arabicName: 'اَلدَّوْحَة',
    cityMl: 'ദോഹ · ഖത്തർ',
    countryMl: 'അന്താരാഷ്ട്ര SIC ഹബ്',
    continentId: 'asia',
    linkedRegionId: 'kairali',
    lat: 25.27,
    lon: 51.61,
    runwayLengthM: 4250,
    seaplaneDockAvailable: true,
    flightDurationLabelMl: '4 മണിക്കൂർ 10 മിനിറ്റ്',
    rewardCoins: 150,
  },
  {
    code: 'RUH',
    category: 'international',
    nameMl: 'റിയാദ് SIC അന്താരാഷ്ട്ര എയർപോർട്ട്',
    arabicName: 'اَلرِّيَاض',
    cityMl: 'റിയാദ് · സെൻട്രൽ പ്ലാറ്റോ',
    countryMl: 'അന്താരാഷ്ട്ര SIC ഹബ്',
    continentId: 'asia',
    linkedRegionId: 'kairali',
    lat: 24.95,
    lon: 46.7,
    runwayLengthM: 4205,
    seaplaneDockAvailable: false,
    flightDurationLabelMl: '4 മണിക്കൂർ 30 മിനിറ്റ്',
    rewardCoins: 155,
  },
];

/** 4 Inter-State Playable Regions with Dedicated Scenery & Missions */
export const INTER_STATE_REGIONS: readonly InterStateRegionSpec[] = [
  {
    id: 'kairali',
    nameMl: 'കൈരളി (Kairali)',
    englishName: 'Kairali',
    arabicName: 'كَيْرَالِي',
    subZonesMl: ['മലബാർ', 'കായൽനാട്', 'മലനാട്'],
    climateNoteMl: 'പച്ചപ്പാർന്ന കായൽ, ഗ്രാമീണ ഓടുമേഞ്ഞ വീടുകൾ, ബഹുനില ഫ്ലാറ്റുകൾ & വാട്ടർ മെട്രോ',
    defaultSeason: 'spring',
    groundTintHex: 0x3f8f4b,
    skyTintHex: 0x67b7f7,
    fogDensityMultiplier: 1.0,
    airportCode: 'MLB',
    lat: 11.14,
    lon: 75.95,
    spawnPose: { x: 0, z: 0, headingRad: 0 },
    highlightsMl: [
      'മലബാർ, കായൽനാട്, മലനാട് ഭൂപ്രകൃതി',
      'ഗ്രാമീണ ഓടുമേഞ്ഞ വീടുകളും പ്രവേശിക്കാവുന്ന ബഹുനില ഫ്ലാറ്റുകളും',
      'വാട്ടർ മെട്രോ ഫ്ലോട്ടിംഗ് പോണ്ടൂണുകളും സീപ്ലെയിൻ ടെർമിനലും',
    ],
    missions: [
      {
        id: 'reg_kairali_water_metro',
        regionId: 'kairali',
        titleMl: 'കൈരളി വാട്ടർ മെട്രോ & ഫ്ലാറ്റ് സന്ദർശന ദൗത്യം',
        badgeMl: 'കൈരളി · വാട്ടർ മെട്രോ',
        descriptionMl: 'തോണിപ്പറമ്പ് വാട്ടർ മെട്രോ പോണ്ടൂണിൽ നിന്ന് ഇലക്ട്രിക് ഫെറിയിലൂടെ തീരനഗർ ഹാർബറിലേക്ക് സുരക്ഷിത യാത്ര നടത്തുക.',
        recommendedVehicle: 'seaplane',
        targetX: 256,
        targetZ: 452,
        rewardCoins: 95,
      },
    ],
  },
  {
    id: 'tamizhagam',
    nameMl: 'തമിഴകം (Tamizhagam)',
    englishName: 'Tamizhagam',
    arabicName: 'تَامِيلْغَامْ',
    subZonesMl: ['കാറ്റാടി സമതലം', 'വരണ്ട പീഠഭൂമി', 'തീരദേശ ഹൈവേ'],
    climateNoteMl: 'വരണ്ട സ്വർണ്ണ സമതലങ്ങൾ, വലിയ വിൻഡ് ടർബൈൻ ഫാമുകൾ & അതിവേഗ തീരദേശ ഹൈവേ',
    defaultSeason: 'summer',
    groundTintHex: 0xc29b5b,
    skyTintHex: 0x7ec8f2,
    fogDensityMultiplier: 0.9,
    airportCode: 'MAA',
    lat: 11.1,
    lon: 78.65,
    spawnPose: { x: 118, z: -24, headingRad: Math.PI * 0.5 },
    highlightsMl: [
      'ഭീമൻ കാറ്റാടി യന്ത്രങ്ങൾ (Wind Turbine Farm)',
      'വരണ്ട സമതലങ്ങളും തീരദേശ ഹൈവേ ഇടനാഴികളും',
      'തമിഴകം കോസ്റ്റൽ എയർപോർട്ട് (MAA) കണക്റ്റിവിറ്റി',
    ],
    missions: [
      {
        id: 'reg_tamizhagam_wind_farm',
        regionId: 'tamizhagam',
        titleMl: 'തമിഴകം വിൻഡ് ടർബൈൻ ഫാം പരിശോധനാ ദൗത്യം',
        badgeMl: 'തമിഴകം · വിൻഡ് ഫാം',
        descriptionMl: 'തീരദേശ ഹൈവേയിലൂടെ തമിഴകം വിൻഡ് ടർബൈൻ ഫാമിൽ എത്തി ഹരിത ഊർജ്ജ യൂണിറ്റുകൾ പരിശോധിക്കുക.',
        recommendedVehicle: 'car',
        targetX: 162,
        targetZ: -116,
        rewardCoins: 110,
      },
    ],
  },
  {
    id: 'ganga_valley',
    nameMl: 'ഗംഗാവാലി (Ganga Valley)',
    englishName: 'Ganga Valley',
    arabicName: 'وَادِي الْغَانْغْ',
    subZonesMl: ['ഉത്തര ഗ്രാമീണ കോളേജ്', 'മഞ്ഞുമൂടിയ ഹൈവേ', 'ശൈത്യകാല റിലീഫ് ക്യാമ്പ്'],
    climateNoteMl: 'കനത്ത ശൈത്യകാല മഞ്ഞ് (Dense Winter Fog), ഗ്രാമീണ കോളേജ് നിർമ്മാണം & കമ്പിളി വിതരണം',
    defaultSeason: 'winter',
    groundTintHex: 0x7c8e78,
    skyTintHex: 0x9fb5c7,
    fogDensityMultiplier: 1.85,
    airportCode: 'VNS',
    lat: 25.45,
    lon: 82.86,
    spawnPose: { x: -96, z: 86, headingRad: 0 },
    highlightsMl: [
      'JCB & മൊബൈൽ ക്രെയിൻ ഉപയോഗിച്ച് ഉത്തരേന്ത്യൻ ഗ്രാമീണ കോളേജ് നിർമ്മാണം',
      'കനത്ത ശൈത്യകാല മഞ്ഞിൽ കമ്പിളിയും ചൂടുവസ്ത്രങ്ങളും വിതരണം ചെയ്യുന്ന റിലീഫ് ദൗത്യം',
      'ഗംഗാവാലി എയർപോർട്ട് (VNS) & റെയിൽ ഇടനാഴി',
    ],
    missions: [
      {
        id: 'reg_ganga_college_build',
        regionId: 'ganga_valley',
        titleMl: 'ഗംഗാവാലി ഗ്രാമീണ കോളേജ് നിർമ്മാണം (JCB & ക്രെയിൻ)',
        badgeMl: 'ഗംഗാവാലി · കോളേജ് നിർമ്മാണം',
        descriptionMl: 'ഉത്തരേന്ത്യയിലെ ഗ്രാമീണ കോളേജ് കാമ്പസിൽ JCB/ക്രെയിൻ എത്തിച്ച് ക്ലാസ്സ്മുറി ബീമുകൾ സ്ഥാപിക്കുക.',
        recommendedVehicle: 'crane',
        targetX: -148,
        targetZ: 128,
        rewardCoins: 145,
      },
      {
        id: 'reg_ganga_winter_blanket',
        regionId: 'ganga_valley',
        titleMl: 'ശൈത്യകാല കമ്പിളി & ചൂടുവസ്ത്ര വിതരണ ദൗത്യം',
        badgeMl: 'ഗംഗാവാലി · വിന്റർ റിലീഫ്',
        descriptionMl: 'കനത്ത ശൈത്യകാല മഞ്ഞിലൂടെ സുരക്ഷിതമായി വാഹനം ഓടിച്ച് റിലീഫ് ക്യാമ്പിൽ കമ്പിളികളും ചൂടുവസ്ത്രങ്ങളും എത്തിക്കുക.',
        recommendedVehicle: 'ambulance',
        targetX: -124,
        targetZ: 162,
        rewardCoins: 135,
      },
    ],
  },
  {
    id: 'deccan_plateau',
    nameMl: 'ഡെക്കാൻ പീഠഭൂമി (Deccan Plateau)',
    englishName: 'Deccan Plateau',
    arabicName: 'هَضْبَةُ الدَّكَّنْ',
    subZonesMl: ['സെൻട്രൽ യൂണിവേഴ്സിറ്റി ഹോസ്റ്റൽ', 'TREND അക്കാദമിക് ഹബ്', 'പീഠഭൂമി എക്സ്പ്രസ് പാത'],
    climateNoteMl: 'വിശാലമായ പീഠഭൂമി, സെൻട്രൽ യൂണിവേഴ്സിറ്റി ഹോസ്റ്റലുകൾ & TREND അക്കാദമിക് ഹബുകൾ',
    defaultSeason: 'summer',
    groundTintHex: 0x9b8667,
    skyTintHex: 0x73b3e8,
    fogDensityMultiplier: 1.05,
    airportCode: 'JED',
    lat: 17.38,
    lon: 78.48,
    spawnPose: { x: 84, z: 124, headingRad: -Math.PI * 0.5 },
    highlightsMl: [
      'സെൻട്രൽ യൂണിവേഴ്സിറ്റി വിദ്യാർത്ഥി ഹോസ്റ്റലുകൾ',
      'SKSSF TREND കരിയർ ഗൈഡൻസ് & അക്കാദമിക് ഹബ്',
      'ഡെക്കാൻ പീഠഭൂമി ഇന്റർ-സ്റ്റേറ്റ് റെയിൽ & വിമാന കണക്റ്റിവിറ്റി',
    ],
    missions: [
      {
        id: 'reg_deccan_trend_hub',
        regionId: 'deccan_plateau',
        titleMl: 'ഡെക്കാൻ സെൻട്രൽ യൂണിവേഴ്സിറ്റി & TREND ഹബ് ദൗത്യം',
        badgeMl: 'ഡെക്കാൻ · TREND ഹബ്',
        descriptionMl: 'സെൻട്രൽ യൂണിവേഴ്സിറ്റി ഹോസ്റ്റലിലേക്കും TREND അക്കാദമിക് ഹബിലേക്കും പഠന സാമഗ്രികളും സ്കോളർഷിപ്പ് ഗൈഡുകളും എത്തിക്കുക.',
        recommendedVehicle: 'car',
        targetX: 138,
        targetZ: 146,
        rewardCoins: 125,
      },
    ],
  },
];

export function getInterStateRegionSpec(id: InterStateRegionId): InterStateRegionSpec {
  return INTER_STATE_REGIONS.find((r) => r.id === id) ?? INTER_STATE_REGIONS[0];
}
