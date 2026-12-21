/**
 * In-World GTA-Style Opening Cinematic Director for Malabar Kairali 3D World.
 *
 * Runs strictly inside the EXISTING main 3D world (AnnouncementJeep3DScene):
 *  - ZERO duplicate 3D worlds, ZERO standalone scene builders, ZERO 2D SVG mocks.
 *  - Uses real world coordinates from AIRPORT_WORLD_SPEC, MASJID_LANDMARK,
 *    MASJID_COMPOUND_ZONE, and the real SKIMVB Mahallu Madrasa ('general_madrasa').
 *  - Auto-advancing cinematic camera rail with smooth time-of-day lighting
 *    (05:35 Dawn -> 05:57 Fajr -> 18:35 Maghrib -> 10:00 AM Jeep drop-in).
 *  - Full Arabic tashkeel throughout; strictly aniconic & non-violent.
 */
import {
  AIRPORT_WORLD_SPEC,
  MAHALLU_LANDMARKS,
  MASJID_COMPOUND_ZONE,
  MASJID_LANDMARK,
} from '../../world/roads/roadNetworkSpecs';

export type InWorldPrologueShotId =
  | 'airport_dawn'
  | 'airport_taxi_road'
  | 'masjid_ustad'
  | 'maghrib_majlis'
  | 'skssf_phone_morning'
  | 'handoff_dropin';

export interface StoryPrologueCameraFrame {
  active: boolean;
  shotId: InWorldPrologueShotId;
  posX: number;
  posY: number;
  posZ: number;
  lookX: number;
  lookY: number;
  lookZ: number;
  fov: number;
  hourFloat: number;
  dampLambda: number;
  /** Focus point passed to chunkStreamer / sunLight / starField so streamed city stays crisp. */
  focusX: number;
  focusZ: number;
}

export interface InWorldPrologueShotSpec {
  id: InWorldPrologueShotId;
  startSec: number;
  endSec: number;
  timeLabel: string;
  titleMl: string;
  arabicTitle: string;
  subtitleMl: string;
  speakerMl?: string;
}

export const IN_WORLD_PROLOGUE_SHOTS: readonly InWorldPrologueShotSpec[] = [
  {
    id: 'airport_dawn',
    startSec: 0,
    endSec: 9.5,
    timeLabel: '05:35 AM',
    titleMl: 'മലബാർ എയർപോർട്ട് · സുബ്ഹി പ്രഭാതം',
    arabicTitle: 'أَذَانُ الصُّبْحِ',
    subtitleMl: 'മലബാർ അന്താരാഷ്ട്ര വിമാനത്താവളം — പുലർച്ചെ ബാങ്ക് മുഴങ്ങുന്നു, വിമാനങ്ങൾ റൺവേയിലേക്ക് ഇറങ്ങുന്നു.',
  },
  {
    id: 'airport_taxi_road',
    startSec: 9.5,
    endSec: 17.5,
    timeLabel: '05:42 AM',
    titleMl: 'എയർപോർട്ട് റോഡ് · ടാക്സി യാത്ര',
    arabicTitle: 'رِحْلَةٌ إِلَى الْمَحَلَّةِ',
    speakerMl: 'ടാക്സി സംഭാഷണം',
    subtitleMl: '"അസ്സലാമു അലൈക്കും! നാട്ടിലൊക്കെ വലിയ മാറ്റം!" — എയർപോർട്ട് കവാടം കടന്ന് മഹല്ലിലേക്ക് യാത്ര.',
  },
  {
    id: 'masjid_ustad',
    startSec: 17.5,
    endSec: 26.0,
    timeLabel: '05:55 AM',
    titleMl: 'മഹല്ല് ജുമാ മസ്ജിദ് · ഉസ്താദ്',
    arabicTitle: 'مَسْجِدُ الْمَحَلَّةِ الْجَامِعُ',
    speakerMl: 'മഹല്ല് ഉസ്താദ്',
    subtitleMl: '"വ അലൈക്കുമുസ്സലാം! സുബ്ഹി കഴിഞ്ഞ് ഇന്ന് വൈകിട്ട് മജ്‌ലിസുന്നൂറിന് മദ്രസയിൽ കാണാം."',
  },
  {
    id: 'maghrib_majlis',
    startSec: 26.0,
    endSec: 36.5,
    timeLabel: '06:35 PM',
    titleMl: 'മഗ്‌രിബിനു ശേഷം · മജ്‌ലിസുന്നൂർ',
    arabicTitle: 'بَعْدَ الْمَغْرِبِ · مَجْلِسُ النُّورِ',
    subtitleMl: 'സന്ധ്യാവെളിച്ചത്തിൽ തിളങ്ങുന്ന മഹല്ല് മദ്രസ — ഒപ്പം ചൊല്ലാം അല്ലെങ്കിൽ സ്കിപ്പ് ചെയ്ത് തുടരാം.',
  },
  {
    id: 'skssf_phone_morning',
    startSec: 36.5,
    endSec: 45.0,
    timeLabel: '05:36–05:39 AM',
    titleMl: 'SKSSF യൂണിറ്റ് സന്ദേശങ്ങൾ',
    arabicTitle: 'أَوْرَادٌ وَمَنَاقِبُ',
    subtitleMl: 'പ്രസിഡന്റ്, പൊതുഗ്രൂപ്പ്, സെക്രട്ടറി, വർക്കിംഗ് സെക്രട്ടറി എന്നിവരുടെ പ്രഭാത സന്ദേശ ക്രമം.',
  },
  {
    id: 'handoff_dropin',
    startSec: 45.0,
    endSec: 48.5,
    timeLabel: '10:00 AM',
    titleMl: 'അനൗൺസ്‌മെന്റ് ജീപ്പ് · ദൗത്യം തുടങ്ങുന്നു',
    arabicTitle: 'بِسْمِ اللّٰهِ نَبْدَأُ',
    subtitleMl: 'ഇനി നമ്മുടെ മഹല്ലിൽ 10:00 AM അനൗൺസ്‌മെന്റ് ജീപ്പ് യാത്ര ആരംഭിക്കാം!',
  },
];

export const IN_WORLD_PROLOGUE_TOTAL_SEC =
  IN_WORLD_PROLOGUE_SHOTS[IN_WORLD_PROLOGUE_SHOTS.length - 1].endSec;

const GENERAL_MADRASA_LANDMARK =
  MAHALLU_LANDMARKS.find((lm) => lm.id === 'general_madrasa') ??
  MAHALLU_LANDMARKS.find((lm) => lm.id === 'madrasa')!;

function smooth01(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function getPrologueShotAt(elapsedSec: number): InWorldPrologueShotSpec {
  const clamped = Math.max(0, Math.min(IN_WORLD_PROLOGUE_TOTAL_SEC, elapsedSec));
  for (let i = 0; i < IN_WORLD_PROLOGUE_SHOTS.length; i++) {
    const s = IN_WORLD_PROLOGUE_SHOTS[i];
    if (clamped <= s.endSec) return s;
  }
  return IN_WORLD_PROLOGUE_SHOTS[IN_WORLD_PROLOGUE_SHOTS.length - 1];
}

/**
 * Evaluates smooth GTA-style camera coordinates, look target, FOV, and real-world time-of-day
 * directly over the live Malabar Kairali 3D world landmarks.
 */
export function evaluateInWorldPrologueCamera(
  elapsedSec: number,
  jeepX: number,
  jeepY: number,
  jeepZ: number,
  jeepHeadingRad: number,
  out: StoryPrologueCameraFrame
): StoryPrologueCameraFrame {
  const tSec = Math.max(0, Math.min(IN_WORLD_PROLOGUE_TOTAL_SEC, elapsedSec));
  const A = AIRPORT_WORLD_SPEC;

  out.active = true;

  // SHOT 1: 05:35 AM — Real Airport Runway, Helipad & Terminal Dawn Fly-Through
  if (tSec < 9.5) {
    const u = smooth01(tSec / 9.5);
    out.shotId = 'airport_dawn';
    out.posX = lerp(A.centerX - 155, A.helipadX + 18, u);
    out.posY = lerp(52, 26, u) + Math.sin(u * Math.PI) * 10;
    out.posZ = lerp(A.runwayZ - 76, A.terminalZ + 48, u);
    out.lookX = lerp(A.centerX - 12, A.terminalX + 10, u);
    out.lookY = lerp(6, 5, u);
    out.lookZ = lerp(A.runwayZ, A.taxiwayZ - 8, u);
    out.fov = lerp(54, 48, u);
    out.hourFloat = lerp(5.55, 5.72, u);
    out.dampLambda = 3.2;
    out.focusX = A.centerX;
    out.focusZ = A.taxiwayZ;
    return out;
  }

  // SHOT 2: 05:42 AM — Real Airport Terminal Drop-Off -> Grand Entrance Arch -> Boulevard South
  if (tSec < 17.5) {
    const u = smooth01((tSec - 9.5) / 8.0);
    out.shotId = 'airport_taxi_road';
    out.posX = lerp(A.accessRoadX + 16, A.accessRoadX - 14, u);
    out.posY = lerp(11.5, 8.2, u) + Math.sin(u * Math.PI) * 3.0;
    out.posZ = lerp(A.accessRoadEndZ + 12, A.accessRoadStartZ - 18, u);
    out.lookX = A.accessRoadX;
    out.lookY = 2.4;
    out.lookZ = lerp(A.entranceArchZ, A.accessRoadStartZ + 16, u);
    out.fov = 52;
    out.hourFloat = lerp(5.72, 5.95, u);
    out.dampLambda = 3.4;
    out.focusX = A.accessRoadX;
    out.focusZ = lerp(A.entranceArchZ, A.accessRoadStartZ, u);
    return out;
  }

  // SHOT 3: 05:55 AM — Real Mahallu Juma Masjid Approach & Slow Golden Orbit
  if (tSec < 26.0) {
    const u = smooth01((tSec - 17.5) / 8.5);
    out.shotId = 'masjid_ustad';
    const mx = MASJID_LANDMARK.x;
    const mz = MASJID_LANDMARK.z;
    const baseAng = Math.atan2(MASJID_COMPOUND_ZONE.roadZ - mz, MASJID_COMPOUND_ZONE.roadX - mx);
    const orbitAng = baseAng - 0.75 + u * 1.95;
    const rad = lerp(42, 29, u);
    out.posX = mx + Math.cos(orbitAng) * rad;
    out.posY = lerp(18.5, 11.2, u) + Math.sin(u * Math.PI) * 2.5;
    out.posZ = mz + Math.sin(orbitAng) * rad;
    out.lookX = mx;
    out.lookY = 6.2;
    out.lookZ = mz;
    out.fov = 48;
    out.hourFloat = lerp(5.95, 6.28, u);
    out.dampLambda = 3.0;
    out.focusX = mx;
    out.focusZ = mz;
    return out;
  }

  // SHOT 4: Maghrib Twilight — Real Mahallu SKIMVB Madrasa / Majlisunnoor Courtyard Orbit
  if (tSec < 36.5) {
    const u = (tSec - 26.0) / 10.5;
    const se = smooth01(u);
    out.shotId = 'maghrib_majlis';
    const gx = GENERAL_MADRASA_LANDMARK.x;
    const gz = GENERAL_MADRASA_LANDMARK.z;
    const orbitAng = GENERAL_MADRASA_LANDMARK.headingRad - 0.9 + u * Math.PI * 1.15;
    const rad = lerp(34, 24, se);
    out.posX = gx + Math.sin(orbitAng) * rad;
    out.posY = lerp(13.5, 9.2, se) + Math.sin(u * Math.PI) * 2.2;
    out.posZ = gz + Math.cos(orbitAng) * rad;
    out.lookX = gx;
    out.lookY = 4.6;
    out.lookZ = gz;
    out.fov = 48;
    // Deep warm sunset / early Maghrib twilight lighting so glowing windows & streetlamps shine
    out.hourFloat = lerp(18.42, 18.88, se);
    out.dampLambda = 3.6;
    out.focusX = gx;
    out.focusZ = gz;
    return out;
  }

  // SHOT 5: 05:36-05:39 AM Phone Timeline Flash over Rising Morning Malabar Town
  if (tSec < 45.0) {
    const u = smooth01((tSec - 36.5) / 8.5);
    out.shotId = 'skssf_phone_morning';
    const gx = GENERAL_MADRASA_LANDMARK.x;
    const gz = GENERAL_MADRASA_LANDMARK.z;
    out.posX = lerp(gx + 34, jeepX + 46, u);
    out.posY = lerp(38, 28, u) + Math.sin(u * Math.PI) * 14;
    out.posZ = lerp(gz + 30, jeepZ + 44, u);
    out.lookX = lerp(gx * 0.4 + jeepX * 0.6, jeepX, u);
    out.lookY = lerp(6, jeepY + 2.2, u);
    out.lookZ = lerp(gz * 0.4 + jeepZ * 0.6, jeepZ, u);
    out.fov = lerp(52, 50, u);
    out.hourFloat = lerp(6.8, 10.0, u);
    out.dampLambda = 3.4;
    out.focusX = out.lookX;
    out.focusZ = out.lookZ;
    return out;
  }

  // SHOT 6: Classic GTA Vice City / San Andreas Swoop Drop-In Behind the Announcement Jeep!
  const u = smooth01((tSec - 45.0) / 3.5);
  out.shotId = 'handoff_dropin';
  const fwdX = -Math.sin(jeepHeadingRad);
  const fwdZ = -Math.cos(jeepHeadingRad);
  const rightX = Math.cos(jeepHeadingRad);
  const rightZ = -Math.sin(jeepHeadingRad);
  const chaseX = jeepX - fwdX * 7.2;
  const chaseY = jeepY + 3.6;
  const chaseZ = jeepZ - fwdZ * 7.2;
  const startX = jeepX - fwdX * 26 + rightX * 18;
  const startY = jeepY + 18.5;
  const startZ = jeepZ - fwdZ * 26 + rightZ * 18;

  out.posX = lerp(startX, chaseX, u);
  out.posY = lerp(startY, chaseY, u);
  out.posZ = lerp(startZ, chaseZ, u);
  out.lookX = lerp(jeepX, jeepX + fwdX * 12, u);
  out.lookY = jeepY + 1.4;
  out.lookZ = lerp(jeepZ, jeepZ + fwdZ * 12, u);
  out.fov = lerp(48, 54, u);
  out.hourFloat = 10.0;
  out.dampLambda = lerp(4.5, 9.5, u);
  out.focusX = jeepX;
  out.focusZ = jeepZ;
  return out;
}

export interface MajlisPageItem {
  id: string;
  titleMl: string;
  lines: ReadonlyArray<{
    arabic: string;
    translitMl: string;
    meaningMl: string;
  }>;
}

export const MAJLISUNNOOR_PAGES: readonly MajlisPageItem[] = [
  {
    id: 'page_1',
    titleMl: 'ഭാഗം 1: أَلْفَاتِحَة (7), ഇഖ്‌ലാസ്-ഫലഖ്-നാസ് & ഫാതിഹ ദുആ',
    lines: [
      {
        arabic:
          'بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيمِ ﴿١﴾ اَلْحَمْدُ لِلّٰهِ رَبِّ الْعَالَمِينَ ﴿٢﴾ الرَّحْمٰنِ الرَّحِيمِ ﴿٣﴾ مَالِكِ يَوْمِ الدِّينِ ﴿٤﴾',
        translitMl: 'സൂറത്തുൽ ഫാതിഹ (7 തവണ) — അൽഹംദു ലില്ലാഹി റബ്ബിൽ ആലമീൻ...',
        meaningMl: 'സർവ്വലോക രക്ഷിതാവായ അല്ലാഹുവിന് സ്തുതി. നേർമാർഗ്ഗത്തിലേക്ക് ഞങ്ങളെ നയിക്കേണമേ.',
      },
      {
        arabic:
          'لَكَ الْحَمْدُ يَا رَبِّ يَا اَللّٰهُ يَا مَعْبُودُ ○ اَللّٰهُمَّ صَلِّ وَسَلِّمْ عَلَىٰ رَسُولِكَ سَيِّدِنَا مُحَمَّدٍ وَعَلَىٰ آلِ سَيِّدِنَا مُحَمَّدٍ',
        translitMl: 'ലക്കൽ ഹംദു യാ റബ്ബി യാ അല്ലാഹു യാ മഅ്ബൂദ്...',
        meaningMl:
          'ആരാധ്യനായ അല്ലാഹുവേ, സർവ്വ സ്തുതിയും നിനക്കാണ്. തിരുനബി ﷺ-യുടെയും കുടുംബത്തിന്റെയും മേൽ സ്വലാത്തും സലാമും വർഷിക്കേണമേ.',
      },
      {
        arabic:
          'اَللّٰهُمَّ شَفِّعْهُمْ فِينَا يَا أَرْحَمَ الرَّاحِمِينَ ○ اَللّٰهُمَّ بَلِّغْهُمْ مِنَّا السَّلَامَ',
        translitMl: 'അല്ലാഹുമ്മ ശഫ്ഫിഅ്ഹും ഫീനാ യാ അർഹമ റാഹിമീൻ...',
        meaningMl:
          'ബദ്രീങ്ങളായ മഹാന്മാരുടെ ശുപാർശയും അനുഗ്രഹവും ഞങ്ങൾക്ക് നൽകേണമേ, ഞങ്ങളുടെ സലാം അവരിലേക്ക് എത്തിക്കേണമേ.',
      },
    ],
  },
  {
    id: 'page_2',
    titleMl: 'ഭാഗം 2: ബൈത്തുൽ ബദ്‌രിയ്യീൻ (أَبْدَأُ بِسْمِ الْوَاحِدِ)',
    lines: [
      {
        arabic:
          'لَا إِلٰهَ إِلَّا اللّٰهُ لَا إِلٰهَ إِلَّا اللّٰهُ ○ لَا إِلٰهَ إِلَّا اللّٰهُ مُحَمَّدٌ رَّسُولُ اللّٰهِ',
        translitMl: 'ലാ ഇലാഹ ഇല്ലല്ലാഹ് — മുഹമ്മദുർ റസൂലുല്ലാഹ് ﷺ',
        meaningMl: 'അല്ലാഹു അല്ലാതെ ആരാധ്യനില്ല; മുഹമ്മദ് നബി ﷺ അല്ലാഹുവിന്റെ ദൂതനാണ്.',
      },
      {
        arabic:
          'أَبْدَأُ بِسْمِ الْوَاحِدِ حَمْدًا لَهُ بِالْآبِدِ ○ صَلِّ عَلَىٰ مُحَمَّدٍ وَالْآلِ وَسَلَامُ اللّٰهِ',
        translitMl: 'അബ്ദഉ ബിസ്മിൽ വാഹിദി ഹംദൻ ലഹു ബിൽ ആബിദി...',
        meaningMl:
          'ഏകനായ അല്ലാഹുവിന്റെ നാമത്തിൽ സ്തുതിച്ചുകൊണ്ട് തുടങ്ങുന്നു; തിരുനബി ﷺ-യിലും കുടുംബത്തിലും സ്വലാത്തും സലാമും.',
      },
      {
        arabic:
          'أَدْعُوكَ يَا مَوْلَىٰ لَنَا بِأَهْلِ بَدْرٍ بَدْرُنَا ○ مُحَمَّدٌ نَّبِيُّنَا صَلِّ عَلَيْهِ يَا اَللّٰهُ',
        translitMl: 'അദ്ഊക്ക യാ മൗലാ ലനാ ബി അഹ്‌ലി ബദ്‌രിൻ ബദ്റുനാ...',
        meaningMl:
          'നാഥാ, ബദ്ര്‍ അഹ്‌ലുകാരുടെ ബറക്കത്ത് കൊണ്ട് ഞങ്ങൾ നിന്നോട് പ്രാർത്ഥിക്കുന്നു; തിരുനബി ﷺ-ക്ക് മേൽ അനുഗ്രഹം ചൊരിയേണമേ.',
      },
    ],
  },
  {
    id: 'page_3',
    titleMl: 'ഭാഗം 3: സൂറത്തു യാസീൻ (يس) & 3 ഖുൽ',
    lines: [
      {
        arabic:
          'يس ﴿١﴾ وَالْقُرْآنِ الْحَكِيمِ ﴿٢﴾ إِنَّكَ لَمِنَ الْمُرْسَلِينَ ﴿٣﴾ عَلَىٰ صِرَاطٍ مُّسْتَقِيمٍ ﴿٤﴾',
        translitMl: 'യാസീൻ, വൽ ഖുർആനിൽ ഹകീം, ഇന്നക്ക ലമിനൽ മുർസലീൻ...',
        meaningMl: 'തത്വജ്ഞാനപൂർണ്ണമായ ഖുർആൻ തന്നെ സത്യം! അങ്ങ് നേരായ പാതയിലുള്ള പ്രവാചകന്മാരിൽ പെട്ടവനാണ്.',
      },
      {
        arabic:
          'سَلَامٌ قَوْلًا مِّن رَّبٍّ رَّحِيمٍ ﴿٥٨﴾ إِنَّمَا أَمْرُهُ إِذَا أَرَادَ شَيْئًا أَن يَقُولَ لَهُ كُن فَيَكُونُ ﴿٨٢﴾',
        translitMl: 'സലാമുൻ ഖൗലൻ മിൻ റബ്ബിൻ റഹീം... കുൻ ഫയകൂൻ.',
        meaningMl:
          'കരുണാനിധിയായ രക്ഷിതാവിങ്കൽ നിന്നുള്ള സമാധാന ആശംസ; അവൻ ഉദ്ദേശിക്കുമ്പോൾ "ഉണ്ടാകൂ" എന്ന് പറയുകയേ വേണ്ടൂ.',
      },
      {
        arabic:
          'قُلْ هُوَ اللّٰهُ أَحَدٌ ﴿١﴾ اَللّٰهُ الصَّمَدُ ﴿٢﴾ لَمْ يَلِدْ وَلَمْ يُولَدْ ﴿٣﴾ وَلَمْ يَكُن لَّهُ كُفُوًا أَحَدٌ ﴿٤﴾',
        translitMl: 'ഖുൽ ഹുവല്ലാഹു അഹദ്... (3 തവണ) തുടർന്ന് സൂറത്തുൽ ഫലഖ് & അന്നാസ്.',
        meaningMl: 'അല്ലാഹു ഏകനും സർവ്വാശ്രയനുമാകുന്നു; അവന് തുല്യനായി ആരുമില്ല.',
      },
    ],
  },
  {
    id: 'page_4',
    titleMl: 'ഭാഗം 4: സ്വലാത്തു തുൻജീന & മജ്‌ലിസ് സമാപന ദുആ',
    lines: [
      {
        arabic:
          'اَللّٰهُمَّ صَلِّ عَلَىٰ سَيِّدِنَا مُحَمَّدٍ صَلَاةً تُنْجِينَا بِهَا مِنْ جَمِيعِ الْأَهْوَالِ وَالْبَلِيَّاتِ',
        translitMl: 'അല്ലാഹുമ്മ സ്വല്ലി അലാ സയ്യിദിനാ മുഹമ്മദിൻ സ്വലാത്തൻ തുൻജീനാ ബിഹാ...',
        meaningMl:
          'അല്ലാഹുവേ, സർവ്വ വിപത്തുകളിൽ നിന്നും പ്രയാസങ്ങളിൽ നിന്നും ഞങ്ങളെ രക്ഷിക്കുന്ന സ്വലാത്ത് തിരുനബി ﷺ-യിൽ വർഷിക്കേണമേ.',
      },
      {
        arabic:
          'اَللّٰهُمَّ نَوِّرْ بِالْعِلْمِ قُلُوبَنَا وَاسْتَعْمِلْ بِطَاعَتِكَ أَبْدَانَنَا وَخَلِّصْ مِنَ الْفِتَنِ أَسْرَارَنَا',
        translitMl: 'അല്ലാഹുമ്മ നവ്വിർ ബിൽ ഇൽമി ഖുലൂബനാ വസ്തഅ്മിൽ ബിത്വാഅത്തിക്ക അബ്ദാനനാ...',
        meaningMl:
          'നാഥാ, വിജ്ഞാനം കൊണ്ട് ഞങ്ങളുടെ ഹൃദയങ്ങളെ പ്രകാശിപ്പിക്കുകയും നിന്റെ അനുസരണത്തിൽ ശരീരങ്ങളെ ഉപയോഗപ്പെടുത്തുകയും ചെയ്യേണമേ.',
      },
      {
        arabic:
          'رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ ○ آمِينَ',
        translitMl: 'റബ്ബനാ ആതിനാ ഫിദ്ദുൻയാ ഹസനതൻ വഫിൽ ആഖിറതി ഹസനതൻ... ആമീൻ.',
        meaningMl:
          'നാഥാ, ഇഹലോകത്തും പരലോകത്തും ഞങ്ങൾക്ക് നന്മ നൽകുകയും നരകശിക്ഷയിൽ നിന്ന് കാക്കുകയും ചെയ്യേണമേ. ആമീൻ.',
      },
    ],
  },
];
