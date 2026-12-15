/**
 * 7-Continent Spherical Globe Hierarchy & Single Unified Kerala Built District.
 *
 * Pure data & spherical math module — ZERO Three.js imports (safe for Home Screen & 2D UI).
 * Enforces:
 *  - All currently built areas, routes, and landmarks grouped cleanly as ONE district
 *    inside Kerala (മലബാർ — അൽ ബയാൻ ജില്ല · കേരളം).
 *  - All 7 continents represented cleanly with lightweight sand/ground coastal terrain
 *    for global container ship navigation without extra unneeded cities/districts.
 *  - Full Arabic tashkeel (تَشْكِيلْ), strictly aniconic family-friendly naming,
 *    and zero sacred/spiritual or real-world personal/royal place duplicates.
 */

export type ContinentId =
  | 'asia'
  | 'africa'
  | 'europe'
  | 'north_america'
  | 'south_america'
  | 'oceania'
  | 'antarctica';

/** Retained for backwards compatibility with history scrolls & world expansion hooks */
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
  /** True only for Asia where our built Kerala district resides; false = sand/ground coastline only */
  hasBuiltDistrict?: boolean;
  summaryMl: string;
  sampleCountries: readonly {
    id: string;
    nameMl: string;
    arabicName: string;
    lat?: number;
    lon?: number;
    isBuilt?: boolean;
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
  let wrapped = (((lon + 180) % 360) + 360) % 360 - 180;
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

/**
 * All 7 Continents & 21 Authentic Native Composite Entities (2026 Blueprint):
 *  - Asia -> Dakshina Bharata -> Kerala contains our ONE unified built district
 *    (മലബാർ — അൽ ബയാൻ ജില്ല · കേരളം).
 *  - Foreign country/state/district names stay strictly in their authentic local language & script
 *    (zero Malayalamization of foreign entity names), with full Arabic تَشْكِيلْ and zero personal names.
 *  - Non-Kerala regions remain lightweight plain sand/ground coastlines in 3D until built later.
 */
export const SEVEN_CONTINENTS: readonly ContinentSpec[] = [
  // 1. ASIA (3 Composite Entities)
  {
    id: 'asia',
    nameEn: 'Asia',
    nameMl: 'ഏഷ്യ · Asia',
    arabicName: 'آسْيَا',
    centerLat: 18,
    centerLon: 78,
    colorHex: '#10b981',
    accentHex: '#34d399',
    hasBuiltDistrict: true,
    summaryMl: 'ദക്ഷിണ ഭാരതം (കൈരളി നിർമ്മിത ജില്ല), അൽ-മശ്‌രിഖ്, ഈസ്റ്റ് കനാൽ ഭൂഖണ്ഡം',
    sampleCountries: [
      {
        id: 'dakshina_bharata',
        nameMl: 'ദക്ഷിണ ഭാരതം · നോർത്ത് ഭാരതം',
        arabicName: 'دَكْشِنَا بَارَتَا',
        lat: 11.14,
        lon: 75.95,
        isBuilt: true,
        states: [
          {
            id: 'kairali',
            nameMl: 'കൈരളി സംസ്ഥാനം · മലബാർ തീരദേശ പ്രവിശ്യ',
            districts: [
              {
                id: 'malabar_albayan_district',
                nameMl: 'മലബാർ — അൽ ബയാൻ ജില്ല (നിർമ്മിത ജില്ല)',
                taluks: [
                  {
                    id: 'malabar_city_taluk',
                    nameMl: 'മലബാർ താലൂക്ക് · തീരനഗർ — മലബാർ മേഖല',
                    wards: [
                      'വാർഡ് 1 (ഓഫീസ്പടി & മസ്ജിദ്)',
                      'വാർഡ് 2 (താഴത്തങ്ങാടി & ആശുപത്രി)',
                      'വാർഡ് 3 (കുന്നുമ്മൽ & മലയോര റോഡ്)',
                      'വാർഡ് 4 (തോണിപ്പറമ്പ് & വാട്ടർ മെട്രോ)',
                      'വാർഡ് 5 (വിമാനത്താവളം & റെയിൽവേ)',
                      'വാർഡ് 6 (തീരനഗർ ഷിപ്പ്‌യാർഡ് & ഹാർബർ)',
                    ],
                  },
                  {
                    id: 'albayan_township_zone',
                    nameMl: 'അൽ ബയാൻ ടൗൺഷിപ്പ് മേഖല (1–13)',
                    wards: [
                      'മേഖല 1–3 (ഗ്രാൻഡ് മസ്ജിദ്, ഷീ ക്യാമ്പസ് & ആശുപത്രി)',
                      'മേഖല 4–6 (സൂഫി വില്ലേജ്, വാണിജ്യം & ജൈവ കൃഷി)',
                      'മേഖല 7–9 (സൈബർ, ശാസ്ത്ര മ്യൂസിയം & വാനനിരീക്ഷണാലയം)',
                      'മേഖല 10–13 (ഭരണം, സ്പോർട്സ്, എമർജൻസി ഹെലിപാഡ്)',
                    ],
                  },
                ],
              },
              {
                id: 'vayalnad_ghat_district',
                nameMl: 'വയൽനാട് മലയോര ജില്ല (കൈരളി വടക്കൻ മേഖല)',
                taluks: [
                  {
                    id: 'harithachuram_taluk',
                    nameMl: 'ഹരിതചുരം താലൂക്ക്',
                    wards: ['മേഘപ്പടി ഡിവിഷണൽ ബ്ലോക്ക്', 'പച്ചമല ചുരം മേഖല'],
                  },
                ],
              },
            ],
          },
          {
            id: 'coromandel_deltaic_state',
            nameMl: 'ചോളതീര പ്രവിശ്യ · சோழத்தீரம்',
            districts: [
              {
                id: 'marutham_delta_district',
                nameMl: 'மருதம் நதிக்கரை மாவட்டம் (Marutham Delta)',
                taluks: [
                  {
                    id: 'neithal_taluk',
                    nameMl: 'நெய்தல் வட்டம்',
                    wards: ['கல்லணை நீர்ப்பாசன பகுதி', 'கழிமுகத் தீரப் பகுதி'],
                  },
                ],
              },
            ],
          },
        ],
      },
      {
        id: 'al_mashriq_al_arabi',
        nameMl: 'Al-Mashriq Al-Arabi',
        arabicName: 'اَلْمَشْرِقُ الْعَرَبِيُّ',
        lat: 23.6,
        lon: 48.2,
        isBuilt: false,
        states: [
          {
            id: 'al_hijaz_emirate',
            nameMl: 'إِمَارَةُ الْحِجَازِ (Al-Hijaz Emirate)',
            districts: [
              {
                id: 'batha_valley_district',
                nameMl: 'مِنْطَقَةُ الْبَطْحَاءِ وَالْوَادِي',
                taluks: [
                  {
                    id: 'markaz_al_batha',
                    nameMl: 'مَرْكَزُ الْبَطْحَاءِ',
                    wards: ['حَيُّ الْهِجْرَةِ', 'حَيُّ السَّاحِلِ الْغَرْبِيِّ'],
                  },
                ],
              },
              {
                id: 'aqiq_oasis_district',
                nameMl: 'مِنْطَقَةُ الْعَقِيقِ وَالنَّخِيلِ',
                taluks: [
                  {
                    id: 'markaz_al_aqiq',
                    nameMl: 'مَرْكَزُ وَادِي الْعَقِيقِ',
                    wards: ['حَيُّ الْعَوَالِي', 'حَرَّةُ وَاقِمٍ'],
                  },
                ],
              },
            ],
          },
          {
            id: 'jabal_al_akhdar_gov',
            nameMl: 'مُحَافَظَةُ الْجَبَلِ الْأَخْضَرِ',
            districts: [
              {
                id: 'nizwa_falaj_district',
                nameMl: 'وِلَايَةُ نَزْوَى الْأَثَرِيَّةِ',
                taluks: [
                  {
                    id: 'birkat_al_mawz',
                    nameMl: 'نِيَابَةُ بَرَكَةِ الْمَوْزِ',
                    wards: ['حَارَةُ الْعَقْرِ', 'فَلَجُ دَارِسٍ'],
                  },
                ],
              },
            ],
          },
          {
            id: 'khor_al_bahr_emirate',
            nameMl: 'إِمَارَةُ سَاحِلِ الْخَلِيجِ',
            districts: [
              {
                id: 'al_marsa_coast_district',
                nameMl: 'مِنْطَقَةُ مَرْسَى الْخَلِيجِ',
                taluks: [
                  {
                    id: 'al_marsa_sub',
                    nameMl: 'بَلَدِيَّةُ مَرْسَى النُّورِ',
                    wards: ['حَيُّ الشَّاطِئِ الشَّرْقِيِّ', 'خَوْرُ الْبَحْرِ'],
                  },
                ],
              },
            ],
          },
        ],
      },
      {
        id: 'zhonghua_dongya',
        nameMl: 'Zhōnghuá-Dōngyà',
        arabicName: '中华东亚 · 関西 · 강원',
        lat: 33.8,
        lon: 118.5,
        isBuilt: false,
        states: [
          {
            id: 'jiangnan_water_province',
            nameMl: '江南水乡省 (Jiāngnán Shuǐxiāng Shěng)',
            districts: [
              {
                id: 'suzhou_canal_pref',
                nameMl: '苏州市 (Sūzhōu Canal Prefecture)',
                taluks: [
                  {
                    id: 'gusu_qu',
                    nameMl: '姑苏区 (Gūsū Qū)',
                    wards: ['平江路街道 (Píngjiāng Lù)', '太湖水乡区'],
                  },
                ],
              },
              {
                id: 'huangshan_mist_pref',
                nameMl: '黄山府 (Huángshān Mist Prefecture)',
                taluks: [
                  {
                    id: 'she_xian',
                    nameMl: '歙县 (Shè Xiàn)',
                    wards: ['宏村镇 (Hóngcūn Zhèn)'],
                  },
                ],
              },
            ],
          },
          {
            id: 'kansai_historic_pref',
            nameMl: '関西古都地方 (Kansai Koto Chihō)',
            districts: [
              {
                id: 'uji_kamigamo_district',
                nameMl: '宇治山城郡 (Uji Yamashiro Gun)',
                taluks: [
                  {
                    id: 'uji_cho',
                    nameMl: '宇治町 (Uji Chō)',
                    wards: ['槇島丁目 (Makishima Chōme)'],
                  },
                ],
              },
            ],
          },
          {
            id: 'gangwon_highland_prov',
            nameMl: '강원고원도 (Gangwon Gowon-do)',
            districts: [
              {
                id: 'seoraksan_alpine_district',
                nameMl: '설악태백군 (Seoraksan Taebaek-gun)',
                taluks: [
                  {
                    id: 'sokcho_eup',
                    nameMl: '속초읍 (Sokcho-eup)',
                    wards: ['청초호동 (Cheongchoho-dong)'],
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
  },

  // 2. AFRICA (3 Composite Entities)
  {
    id: 'africa',
    nameEn: 'Africa',
    nameMl: 'ആഫ്രിക്ക · Africa',
    arabicName: 'إِفْرِيقْيَا',
    centerLat: 6,
    centerLon: 22,
    colorHex: '#d4b47c',
    accentHex: '#e3c489',
    hasBuiltDistrict: false,
    summaryMl: 'Al-Maghrib Al-Islami, Nilotic Saharan Realm, Swahili Riftland (മണൽ & ഗ്രൗണ്ട് തീരം)',
    sampleCountries: [
      {
        id: 'al_maghrib_al_islami',
        nameMl: 'Al-Maghrib Al-Islami',
        arabicName: 'اَلْمَغْرِبُ الْإِسْلَامِيُّ',
        lat: 30.8,
        lon: 2.6,
        isBuilt: false,
        states: [
          {
            id: 'fes_atlas_wilayah',
            nameMl: 'وِلَايَةُ فَاسَ وَالْأَطْلَسِ',
            districts: [
              {
                id: 'fes_medina_district',
                nameMl: 'عِمَالَةُ فَاسَ الْبَالِي',
                taluks: [
                  {
                    id: 'dairah_fes',
                    nameMl: 'دَائِرَةُ فَاسَ الْمَدِينَةِ',
                    wards: ['مُقَاطَعَةُ بَابِ الْفُتُوحِ', 'عُدْوَةُ الْقَرَوِيِّينَ'],
                  },
                ],
              },
              {
                id: 'atlas_tizi_district',
                nameMl: 'إِقْلِيمُ تِيزِي نْتِيشْكَا',
                taluks: [
                  {
                    id: 'dairah_telouet',
                    nameMl: 'دَائِرَةُ تَلْوِيتَ',
                    wards: ['جَمَاعَةُ إِيرْغِيلَ'],
                  },
                ],
              },
            ],
          },
          {
            id: 'sahel_sahara_gov',
            nameMl: 'مُحَافَظَةُ السَّاحِلِ وَالصَّحْرَاءِ',
            districts: [
              {
                id: 'hoggar_basalt_district',
                nameMl: 'مُقَاطَعَةُ جِبَالِ الْهُقَّارِ',
                taluks: [
                  {
                    id: 'dairah_tazrouk',
                    nameMl: 'دَائِرَةُ تَازْرُوكَ',
                    wards: ['بَلَدِيَّةُ إِدْلِسَ'],
                  },
                ],
              },
            ],
          },
          {
            id: 'zaytuna_coastal_wilayah',
            nameMl: 'وِلَايَةُ الزَّيْتُونَةِ السَّاحِلِيَّةِ',
            districts: [
              {
                id: 'kairouan_steppe_district',
                nameMl: 'مِنْطَقَةُ الْقَيْرَوَانِ الْأَثَرِيَّةِ',
                taluks: [
                  {
                    id: 'kairouan_north',
                    nameMl: 'مُعْتَمَدِيَّةُ الْقَيْرَوَانِ الشَّمَالِيَّةِ',
                    wards: ['عِمَادَةُ الْمَدِينَةِ الْعَتِيقَةِ'],
                  },
                ],
              },
            ],
          },
        ],
      },
      {
        id: 'nilotic_saharan_realm',
        nameMl: 'Nilotic Saharan Realm',
        arabicName: 'السُّودَانُ وَوَادِي النِّيلِ',
        lat: 18.8,
        lon: 31.2,
        isBuilt: false,
        states: [
          {
            id: 'al_muqran_nile_state',
            nameMl: 'وِلَايَةُ الْمُقْرَنِ النِّيلِيَّةِ',
            districts: [
              {
                id: 'confluence_district',
                nameMl: 'مَحَلِّيَّةُ مُلْتَقَى النِّيلَيْنِ',
                taluks: [
                  {
                    id: 'omdurman_locality',
                    nameMl: 'مَحَلِّيَّةُ أُمِّ دُرْمَانَ',
                    wards: ['وَحْدَةُ تُوتِي الْإِدَارِيَّةِ', 'شَاطِئُ النِّيلِ الْأَبْيَضِ'],
                  },
                ],
              },
            ],
          },
        ],
      },
      {
        id: 'swahili_riftland',
        nameMl: 'Swahili Riftland',
        arabicName: 'Shirikisho la Afrika Mashariki',
        lat: -3.2,
        lon: 37.8,
        isBuilt: false,
        states: [
          {
            id: 'pwani_coastal_province',
            nameMl: 'Mkoa wa Pwani na Visiwa',
            districts: [
              {
                id: 'lamu_coral_district',
                nameMl: 'Wilaya ya Kisiwa cha Lamu',
                taluks: [
                  {
                    id: 'tarafa_amu',
                    nameMl: 'Tarafa ya Amu',
                    wards: ['Wadi ya Shela', 'Mji Mkongwe wa Lamu'],
                  },
                ],
              },
              {
                id: 'stone_town_district',
                nameMl: 'Wilaya ya Mji Mkongwe Unguja',
                taluks: [
                  {
                    id: 'wilaya_mjini',
                    nameMl: 'Wilaya ya Mjini',
                    wards: ['Wadi ya Shangani', 'Bandari ya Forodhani'],
                  },
                ],
              },
            ],
          },
          {
            id: 'bonde_kuu_rift_state',
            nameMl: 'Jimbo la Bonde la Ufa',
            districts: [
              {
                id: 'naivasha_crater_district',
                nameMl: 'Wilaya ya Ziwa Naivasha',
                taluks: [
                  {
                    id: 'tarafa_naivasha',
                    nameMl: 'Tarafa ya Naivasha',
                    wards: ['Bonde la Olkaria', 'Eneo la Longonot'],
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
  },

  // 3. EUROPE (3 Composite Entities)
  {
    id: 'europe',
    nameEn: 'Europe',
    nameMl: 'യൂറോപ്പ് · Europe',
    arabicName: 'أُورُوبَّا',
    centerLat: 50,
    centerLon: 12,
    colorHex: '#c6bd92',
    accentHex: '#dcd0a8',
    hasBuiltDistrict: false,
    summaryMl: 'Nordisk Fjordland, Mitteleuropa Alpland, Al-Andalus Mediterra (മണൽ & ഗ്രൗണ്ട് തീരം)',
    sampleCountries: [
      {
        id: 'nordisk_fjordland',
        nameMl: 'Nordisk Fjordland',
        arabicName: 'Kongeriket Skandinavia',
        lat: 63.2,
        lon: 14.5,
        isBuilt: false,
        states: [
          {
            id: 'vestland_fjord_fylke',
            nameMl: 'Vestland Distriktsfylke',
            districts: [
              {
                id: 'sognefjord_district',
                nameMl: 'Sogn og Fjordane Distrikt',
                taluks: [
                  {
                    id: 'aurland_kommune',
                    nameMl: 'Aurland Kommune',
                    wards: ['Flåm Sokn', 'Nærøyfjord Sone'],
                  },
                ],
              },
              {
                id: 'hardanger_district',
                nameMl: 'Hardanger Herredsdistrikt',
                taluks: [
                  {
                    id: 'ullensvang_kommune',
                    nameMl: 'Ullensvang Kommune',
                    wards: ['Odda Bykrets', 'Folgefonna Isbrekrets'],
                  },
                ],
              },
            ],
          },
          {
            id: 'lappland_arctic_region',
            nameMl: 'Lapplands Län',
            districts: [
              {
                id: 'kiruna_tundra_district',
                nameMl: 'Kiruna Malmdistrikt',
                taluks: [
                  {
                    id: 'kiruna_kommun',
                    nameMl: 'Kiruna Kommun',
                    wards: ['Jukkasjärvi Distrikt', 'Abisko Fjälldistrikt'],
                  },
                ],
              },
            ],
          },
        ],
      },
      {
        id: 'mitteleuropa_alpland',
        nameMl: 'Mitteleuropa Alpland',
        arabicName: 'Eidgenossenschaft · Bundesrepublik',
        lat: 47.4,
        lon: 10.2,
        isBuilt: false,
        states: [
          {
            id: 'valais_alpine_canton',
            nameMl: 'Kanton Wallis / Canton du Valais',
            districts: [
              {
                id: 'matter_rhone_district',
                nameMl: 'Bezirk Visp und Mattertal',
                taluks: [
                  {
                    id: 'bezirk_visp',
                    nameMl: 'Bezirk Visp',
                    wards: ['Gemeinde Zermatt', 'Aletsch Gletscherkreis'],
                  },
                ],
              },
              {
                id: 'lauterbrunnen_district',
                nameMl: 'Verwaltungskreis Interlaken-Oberhasli',
                taluks: [
                  {
                    id: 'interlaken_oberhasli',
                    nameMl: 'Interlaken-Oberhasli',
                    wards: ['Einwohnergemeinde Lauterbrunnen'],
                  },
                ],
              },
            ],
          },
          {
            id: 'bayern_alpine_freistaat',
            nameMl: 'Freistaat Alpen-Bayern',
            districts: [
              {
                id: 'garmisch_peak_district',
                nameMl: 'Landkreis Garmisch-Partenkirchen',
                taluks: [
                  {
                    id: 'markt_garmisch',
                    nameMl: 'Markt Garmisch-Partenkirchen',
                    wards: ['Gemeindeteil Partenkirchen', 'Zugspitzland Kreis'],
                  },
                ],
              },
            ],
          },
        ],
      },
      {
        id: 'al_andalus_mediterra',
        nameMl: 'Al-Andalus Mediterra',
        arabicName: 'Reino de Iberia del Sur',
        lat: 37.9,
        lon: -4.4,
        isBuilt: false,
        states: [
          {
            id: 'granada_sierras_comunidad',
            nameMl: 'Comunidad de Granada y Nevada',
            districts: [
              {
                id: 'alhambra_plain_district',
                nameMl: 'Distrito Histórico de Granada',
                taluks: [
                  {
                    id: 'vega_de_granada',
                    nameMl: 'Comarca de la Vega de Granada',
                    wards: ['Distrito Municipal Albaicín', 'Valle del Darro'],
                  },
                ],
              },
              {
                id: 'cordoba_riverbed_district',
                nameMl: 'Distrito del Valle Califal',
                taluks: [
                  {
                    id: 'alto_guadalquivir',
                    nameMl: 'Comarca del Alto Guadalquivir',
                    wards: ['Distrito Centro-Mezquita', 'Sierra Morena Bética'],
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
  },

  // 4. NORTH AMERICA (3 Composite Entities)
  {
    id: 'north_america',
    nameEn: 'North America',
    nameMl: 'വടക്കേ അമേരിക്ക · North America',
    arabicName: 'أَمْرِيكَا الشَّمَالِيَّة',
    centerLat: 42,
    centerLon: -96,
    colorHex: '#c8b888',
    accentHex: '#ded0a2',
    hasBuiltDistrict: false,
    summaryMl: 'Laurentian Boreal, Atlantic Maritime Basin, Desierto Sierras (മണൽ & ഗ്രൗണ്ട് തീരം)',
    sampleCountries: [
      {
        id: 'laurentian_boreal',
        nameMl: 'Laurentian Boreal',
        arabicName: 'Dominion of Laurentia-Acadia',
        lat: 49.4,
        lon: -70.8,
        isBuilt: false,
        states: [
          {
            id: 'quebec_boreal_province',
            nameMl: 'Province Maritime de Québec',
            districts: [
              {
                id: 'saguenay_fjord_district',
                nameMl: 'District du Fjord-du-Saguenay',
                taluks: [
                  {
                    id: 'mrc_du_fjord',
                    nameMl: 'MRC du Fjord-du-Saguenay',
                    wards: ['Rivière-Éternité Sector', 'Vallée de la Saguenay'],
                  },
                ],
              },
              {
                id: 'gaspe_perce_district',
                nameMl: 'District de Percé et Forillon',
                taluks: [
                  {
                    id: 'mrc_rocher_perce',
                    nameMl: 'MRC du Rocher-Percé',
                    wards: ['Ville de Percé Sector', 'Pointe Forillon Littoral'],
                  },
                ],
              },
            ],
          },
        ],
      },
      {
        id: 'atlantic_maritime_basin',
        nameMl: 'Atlantic Maritime Basin',
        arabicName: 'Commonwealth of Atlantic States',
        lat: 42.4,
        lon: -76.5,
        isBuilt: false,
        states: [
          {
            id: 'hudson_river_commonwealth',
            nameMl: 'Commonwealth of Atlantic & Hudson',
            districts: [
              {
                id: 'niagara_cataract_county',
                nameMl: 'Niagara Frontier District',
                taluks: [
                  {
                    id: 'niagara_township',
                    nameMl: 'Town of Niagara',
                    wards: ['Niagara Gorge Ward 1', 'Erie-Ontario Canal Zone'],
                  },
                ],
              },
              {
                id: 'adirondack_peaks_county',
                nameMl: 'Adirondack High Peaks District',
                taluks: [
                  {
                    id: 'north_elba_town',
                    nameMl: 'Town of North Elba',
                    wards: ['Lake Placid Sector', 'Ausable Chasm Basin'],
                  },
                ],
              },
            ],
          },
        ],
      },
      {
        id: 'desierto_sierras',
        nameMl: 'Desierto Sierras',
        arabicName: 'Estados Unidos de Mesoamérica',
        lat: 27.6,
        lon: -107.2,
        isBuilt: false,
        states: [
          {
            id: 'chihuahua_sierras_estado',
            nameMl: 'Estado de las Barrancas y Sierras',
            districts: [
              {
                id: 'copper_canyon_district',
                nameMl: 'Municipio de Barrancas del Cobre',
                taluks: [
                  {
                    id: 'municipio_urique',
                    nameMl: 'Municipio de Urique',
                    wards: ['Cañón de Urique Sector', 'Valle de Creel y Basaseachi'],
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
  },

  // 5. SOUTH AMERICA (3 Composite Entities)
  {
    id: 'south_america',
    nameEn: 'South America',
    nameMl: 'തെക്കേ അമേരിക്ക · South America',
    arabicName: 'أَمْرِيكَا الْجَنُوبِيَّة',
    centerLat: -16,
    centerLon: -60,
    colorHex: '#cbb984',
    accentHex: '#dfd09e',
    hasBuiltDistrict: false,
    summaryMl: 'Amazonia Hylea, Andes Altiplano, Pampa Austral (മണൽ & ഗ്രൗണ്ട് തീരം)',
    sampleCountries: [
      {
        id: 'amazonia_hylea',
        nameMl: 'Amazonia Hylea',
        arabicName: 'República Federativa das Florestas',
        lat: -3.4,
        lon: -61.5,
        isBuilt: false,
        states: [
          {
            id: 'rio_negro_estado',
            nameMl: 'Estado das Águas Negras',
            districts: [
              {
                id: 'encontro_das_aguas_district',
                nameMl: 'Distrito Fluvial de Manaus',
                taluks: [
                  {
                    id: 'municipio_manaus',
                    nameMl: 'Município de Manaus',
                    wards: ['Centro Portuário', 'Anavilhanas Fluvial'],
                  },
                ],
              },
            ],
          },
        ],
      },
      {
        id: 'andes_altiplano',
        nameMl: 'Andes Altiplano',
        arabicName: 'Confederación Andina del Sur',
        lat: -16.8,
        lon: -69.2,
        isBuilt: false,
        states: [
          {
            id: 'cusco_valle_departamento',
            nameMl: 'Departamento del Valle Andino',
            districts: [
              {
                id: 'urubamba_canyon_district',
                nameMl: 'Provincia de Urubamba y Ollantaytambo',
                taluks: [
                  {
                    id: 'provincia_urubamba',
                    nameMl: 'Provincia de Urubamba',
                    wards: ['Distrito de Ollantaytambo', 'Cañón de Vilcanota'],
                  },
                ],
              },
            ],
          },
          {
            id: 'titicaca_salar_departamento',
            nameMl: 'Departamento del Altiplano y Salar',
            districts: [
              {
                id: 'uyuni_white_basin_district',
                nameMl: 'Distrito del Salar Blanco (Uyuni)',
                taluks: [
                  {
                    id: 'canton_colchani',
                    nameMl: 'Cantón de Colchani',
                    wards: ['Cuenca Salina de Tunupa', 'Salar de Uyuni Sector'],
                  },
                ],
              },
            ],
          },
        ],
      },
      {
        id: 'pampa_austral',
        nameMl: 'Pampa Austral',
        arabicName: 'República del Cono Sur y Patagonia',
        lat: -46.5,
        lon: -70.8,
        isBuilt: false,
        states: [
          {
            id: 'patagonia_glaciar_provincia',
            nameMl: 'Provincia de Glaciares Australes',
            districts: [
              {
                id: 'lago_argentino_district',
                nameMl: 'Departamento Lago Argentino',
                taluks: [
                  {
                    id: 'municipio_el_calafate',
                    nameMl: 'Municipio de El Calafate',
                    wards: ['Zona Centro Lago Argentino', 'Canal de los Témpanos'],
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
  },

  // 6. OCEANIA (3 Composite Entities)
  {
    id: 'oceania',
    nameEn: 'Oceania',
    nameMl: 'ഓഷ്യാനിയ · Oceania',
    arabicName: 'أُوقْيَانُوسْيَا',
    centerLat: -25,
    centerLon: 142,
    colorHex: '#d3a86b',
    accentHex: '#e4c288',
    hasBuiltDistrict: false,
    summaryMl: 'Sahul Oceanic Outback, Aotearoa Alpine Realm, Melanesian Coral Atoll (മണൽ & ഗ്രൗണ്ട് തീരം)',
    sampleCountries: [
      {
        id: 'sahul_oceanic_outback',
        nameMl: 'Sahul Oceanic Outback',
        arabicName: 'Commonwealth of Sahul & Coral Seas',
        lat: -23.2,
        lon: 136.8,
        isBuilt: false,
        states: [
          {
            id: 'red_desert_territory',
            nameMl: 'Territory of the Central Ranges',
            districts: [
              {
                id: 'uluru_kata_tjuta_district',
                nameMl: 'Uluru–Kata Tjuta Outback Shire',
                taluks: [
                  {
                    id: 'red_centre_shire',
                    nameMl: 'Red Centre Regional Shire',
                    wards: ['Yulara Township Ward', 'Sandstone Monolith Basin'],
                  },
                ],
              },
            ],
          },
          {
            id: 'coral_barrier_state',
            nameMl: 'Coral Sea & Barrier Reef State',
            districts: [
              {
                id: 'cairns_coral_district',
                nameMl: 'Cairns Regional Maritime District',
                taluks: [
                  {
                    id: 'cairns_regional_area',
                    nameMl: 'Cairns Regional Council',
                    wards: ['Outer Barrier Reef Sector', 'Barron Gorge Area'],
                  },
                ],
              },
            ],
          },
        ],
      },
      {
        id: 'aotearoa_alpine_realm',
        nameMl: 'Aotearoa Alpine Realm',
        arabicName: 'Te Waipounamu & Ika-a-Māui',
        lat: -43.6,
        lon: 170.4,
        isBuilt: false,
        states: [
          {
            id: 'te_waipounamu_region',
            nameMl: 'Te Waipounamu Southern Alpine Province',
            districts: [
              {
                id: 'fiordland_basin_district',
                nameMl: 'Piopiotahi Fiordland District Basin',
                taluks: [
                  {
                    id: 'southland_district',
                    nameMl: 'Southland District Council',
                    wards: ['Piopiotahi Marine Ward', 'Te Anau Alpine Ward'],
                  },
                ],
              },
            ],
          },
        ],
      },
      {
        id: 'melanesian_coral_atoll',
        nameMl: 'Melanesian Coral Atoll',
        arabicName: 'Wan Pasifik Ailan Nesen',
        lat: -17.6,
        lon: 177.4,
        isBuilt: false,
        states: [
          {
            id: 'viti_levu_reef_province',
            nameMl: 'Yasawa-Lomaiviti Province',
            districts: [
              {
                id: 'mamanuca_reef_district',
                nameMl: 'Ba Marine & Mamanuca District',
                taluks: [
                  {
                    id: 'tikina_o_malolo',
                    nameMl: 'Tikina o Malolo',
                    wards: ['Koro o Solevu Ward', 'Nadi Bay Lagoon'],
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
  },

  // 7. ANTARCTICA (3 Composite Entities — purely geographic polar names, zero personal names)
  {
    id: 'antarctica',
    nameEn: 'Antarctica',
    nameMl: 'അന്റാർട്ടിക്ക · Antarctica',
    arabicName: 'أَنْتَارْكْتِيكَا',
    centerLat: -74,
    centerLon: 18,
    colorHex: '#d4e2ec',
    accentHex: '#e2ebf2',
    hasBuiltDistrict: false,
    summaryMl: 'Terra Australis Glaciem, Wohlthat Nunataks, Transantarctic Ice Basin (മണൽ & ഹിമ തീരം)',
    sampleCountries: [
      {
        id: 'terra_australis_glaciem',
        nameMl: 'Terra Australis Glaciem',
        arabicName: 'Regio Glacialis Antarctica',
        lat: -65.2,
        lon: -63.5,
        isBuilt: false,
        states: [
          {
            id: 'antarctic_peninsula_zone',
            nameMl: 'Antarctic Peninsula Scientific Zone',
            districts: [
              {
                id: 'paradise_bay_channel_district',
                nameMl: 'Paradise Bay & Glacial Channel Sector',
                taluks: [
                  {
                    id: 'peninsula_base_zone',
                    nameMl: 'Sector Base Operational Zone',
                    wards: ['Research Station Grid Ward', 'Paradise Bay Ice Harbor'],
                  },
                ],
              },
              {
                id: 'deception_caldera_district',
                nameMl: 'South Shetland Volcanic Caldera District',
                taluks: [
                  {
                    id: 'volcanic_caldera_zone',
                    nameMl: 'Volcanic Caldera Maritime Zone',
                    wards: ['Geothermal Cove Sector', 'Caldera Rim Station'],
                  },
                ],
              },
            ],
          },
        ],
      },
      {
        id: 'wohlthat_nunataks',
        nameMl: 'Wohlthat Nunataks',
        arabicName: 'Fimbulisen Vidde Sektor',
        lat: -71.5,
        lon: 11.8,
        isBuilt: false,
        states: [
          {
            id: 'wohlthat_mountain_sector',
            nameMl: 'Wohlthat Massiv Fjellsektor',
            districts: [
              {
                id: 'fimbul_oasis_district',
                nameMl: 'Fimbul Ice Shelf Oasis District',
                taluks: [
                  {
                    id: 'oasis_research_sector',
                    nameMl: 'Oasis Research Sector',
                    wards: ['Maitri Freshwater Basin', 'Blue Ice Runway Sector'],
                  },
                ],
              },
              {
                id: 'jutulsessen_peaks_district',
                nameMl: 'Jutulsessen Granittdistrikt',
                taluks: [
                  {
                    id: 'jutulsessen_ops',
                    nameMl: 'Jutulsessen Operasjonssone',
                    wards: ['Troll Polar Station Enclave', 'Fimbulheimen Ridge'],
                  },
                ],
              },
            ],
          },
        ],
      },
      {
        id: 'ross_ice_shelf_basin',
        nameMl: 'Transantarctic Ice Basin',
        arabicName: 'Erebus & Dry Valleys Polar Basin',
        lat: -77.5,
        lon: 166.4,
        isBuilt: false,
        states: [
          {
            id: 'transantarctic_range_state',
            nameMl: 'Transantarctic Range Polar Sector',
            districts: [
              {
                id: 'erebus_sound_district',
                nameMl: 'Erebus Volcanic Sound Sector',
                taluks: [
                  {
                    id: 'ice_shelf_admin_sector',
                    nameMl: 'Ice Shelf Operational Sector',
                    wards: ['Hut Point Central Quad', 'Erebus Caldera Ridge'],
                  },
                ],
              },
              {
                id: 'dry_valleys_district',
                nameMl: 'Dry Valleys Ice-Free Sector',
                taluks: [
                  {
                    id: 'dry_valley_epz',
                    nameMl: 'Dry Valley Protection Zone',
                    wards: ['Onyx River Monitoring Basin', 'Lake Vanda Field Camp'],
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
  },
];

/** Kairali Home Airport + Fictional International Coastal Hubs (on the 3D Globe) */
export const EIGHT_AIRPORTS: readonly AirportHubSpec[] = [
  {
    code: 'MLB',
    category: 'domestic',
    nameMl: 'മലബാർ അന്താരാഷ്ട്ര വിമാനത്താവളം (കൈരളി)',
    arabicName: 'مَطَارُ مَلَبَارْ',
    cityMl: 'മലബാർ — അൽ ബയാൻ ജില്ല · കൈരളി',
    countryMl: 'ദക്ഷിണ ഭാരതം (ഹോം ജില്ല)',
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
    code: 'MRS',
    category: 'international',
    nameMl: 'അൽ-മർസ തീര ഹബ് (അൽ-മശ്‌രിഖ്)',
    arabicName: 'مَرْسَى الْبَحْرِ',
    cityMl: 'മശ്‌രിഖ് ഗൾഫ് തീരം',
    countryMl: 'അൽ-മശ്‌രിഖ് മേഖല',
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
    code: 'BHR',
    category: 'international',
    nameMl: 'അൽ-ബഹ്ർ തീര ഹബ് (അൽ-മശ്‌രിഖ്)',
    arabicName: 'سَاحِلُ الْبَحْرِ',
    cityMl: 'പടിഞ്ഞാറൻ തീര ഹബ്',
    countryMl: 'അൽ-മശ്‌രിഖ് മേഖല',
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
    code: 'QSR',
    category: 'international',
    nameMl: 'അൽ-ഖസ്ർ തീര ഹബ് (അൽ-മശ്‌രിഖ്)',
    arabicName: 'مِينَاءُ الْقَصْرِ',
    cityMl: 'ഖലീജ് തീര ഹബ്',
    countryMl: 'അൽ-മശ്‌രിഖ് മേഖല',
    continentId: 'asia',
    linkedRegionId: 'kairali',
    lat: 25.27,
    lon: 51.61,
    runwayLengthM: 4250,
    seaplaneDockAvailable: true,
    flightDurationLabelMl: '4 മണിക്കൂർ 10 മിനിറ്റ്',
    rewardCoins: 150,
  },
];

/**
 * Single Unified Built Region: Kairali State — Malabar — Al-Bayan District.
 * All existing roads, landmarks, Al-Bayan Township, airport, metro, railways, rivers, and
 * harbor are grouped cleanly inside this single district.
 */
export const INTER_STATE_REGIONS: readonly InterStateRegionSpec[] = [
  {
    id: 'kairali',
    nameMl: 'കൈരളി സംസ്ഥാനം · മലബാർ — അൽ ബയാൻ ജില്ല',
    englishName: 'Kairali State (Malabar — Al-Bayan District)',
    arabicName: 'كَيْرَلِي · مَلَبَارْ — اَلْبَيَانْ',
    subZonesMl: ['മലബാർ നഗരം', 'അൽ ബയാൻ ടൗൺഷിപ്പ്', 'തീരനഗർ ഹാർബർ', 'കുന്നുമ്മൽ മലയോരം'],
    climateNoteMl: 'കൈരളി സംസ്ഥാനത്തിലെ നിർമ്മിത ജില്ല — നഗരം, അൽ ബയാൻ ടൗൺഷിപ്പ്, വിമാനത്താവളം, മെട്രോ, വാട്ടർ മെട്രോ & ഷിപ്പ്‌യാർഡ്',
    defaultSeason: 'spring',
    groundTintHex: 0x3f8f4b,
    skyTintHex: 0x67b7f7,
    fogDensityMultiplier: 1.0,
    airportCode: 'MLB',
    lat: 11.14,
    lon: 75.95,
    spawnPose: { x: 0, z: 0, headingRad: 0 },
    highlightsMl: [
      'നിലവിൽ നിർമ്മിച്ച എല്ലാ റോഡുകളും കെട്ടിടങ്ങളും കൈരളി സംസ്ഥാനത്തിലെ മലബാർ ജില്ലയിൽ ഏകീകൃതമായി ക്രമീകരിച്ചിരിക്കുന്നു',
      'മലബാർ നഗരം, അൽ ബയാൻ ടൗൺഷിപ്പ് (1–13 മേഖലകൾ), എയർപോർട്ട്, റെയിൽവേ & എലിവേറ്റഡ് മെട്രോ',
      'തീരനഗർ ഷിപ്പ്‌യാർഡിൽ നിന്ന് 7 ഭൂഖണ്ഡങ്ങളിലെ 21 മേഖലകളിലേക്ക് കടൽ/വ്യോമ യാത്ര',
    ],
    missions: [
      {
        id: 'reg_kairali_water_metro',
        regionId: 'kairali',
        titleMl: 'കൈരളി ജില്ലാ വാട്ടർ മെട്രോ & ഷിപ്പ്‌യാർഡ് ദൗത്യം',
        badgeMl: 'കൈരളി · വാട്ടർ മെട്രോ',
        descriptionMl: 'തോണിപ്പറമ്പ് വാട്ടർ മെട്രോ പോണ്ടൂണിൽ നിന്ന് ഇലക്ട്രിക് ഫെറിയിലൂടെ തീരനഗർ ഹാർബറിലേക്ക് സുരക്ഷിത യാത്ര നടത്തുക.',
        recommendedVehicle: 'seaplane',
        targetX: 256,
        targetZ: 452,
        rewardCoins: 95,
      },
    ],
  },
];

export function getInterStateRegionSpec(id: InterStateRegionId): InterStateRegionSpec {
  return INTER_STATE_REGIONS.find((r) => r.id === id) ?? INTER_STATE_REGIONS[0];
}
