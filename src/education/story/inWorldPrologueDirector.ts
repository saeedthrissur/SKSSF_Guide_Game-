/**
 * In-World Cinematic Opening Director for Malabar Kairali 3D World.
 *
 * Runs strictly inside the EXISTING main 3D world (AnnouncementJeep3DScene):
 *  - ZERO duplicate 3D worlds, ZERO standalone scene builders, ZERO 2D SVG mocks.
 *  - Adhan phase (0 -> adhanDurationSec, ~158.2s): ZERO HUD, slow Noto Serif Malayalam
 *    credits synced 1:1 with the real Subh Adhan recording across Masjid 360°, city zoom-out,
 *    helicopter hover/landing, train & high rail bridge, Kunnummal waterfall & backwaters,
 *    KSRTC/private bus & elevated metro, and airport taxi/plane landing!
 *  - Post-Adhan phase: Airport arrival exit multi-angle + Gemini TTS «اَلسَّلَامُ عَلَيْكُمْ» ->
 *    Masjid parking -> Prayer 360° -> Ustad contact save -> Maghrib Majlisunnoor ->
 *    10:00 AM Announcement Jeep drop-in!
 */
import {
  AIRPORT_WORLD_SPEC,
  MAHALLU_LANDMARKS,
  MASJID_COMPOUND_ZONE,
  MASJID_LANDMARK,
} from '../../world/roads/roadNetworkSpecs';
import { RAILWAY_HIGH_BRIDGES } from '../../transit/rail/railwayLoopGeometry';
import { METRO_CONTROL_POINTS, METRO_DECK_Y } from '../../world/infrastructure/metro/metroSpecs';
import { TRANSPORT_STAND_SPECS } from '../../world/stands/transportStandsSpecs';

export type InWorldPrologueShotId =
  | 'masjid_360_dawn'
  | 'taxi_airport_approach'
  | 'helicopter_flight'
  | 'train_rail_bridge'
  | 'waterfall_backwaters'
  | 'bus_metro_showcase'
  | 'airport_taxi_landing'
  | 'arrival_salam'
  | 'masjid_parking'
  | 'prayer_360'
  | 'masjid_ustad'
  | 'maghrib_majlis'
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
  focusX: number;
  focusZ: number;
}

export interface InWorldPrologueShotSpec {
  id: InWorldPrologueShotId;
  phase: 'adhan_credits' | 'post_adhan';
  /** Normalized start/end within its phase, OR seconds for post-Adhan. */
  startFrac: number;
  endFrac: number;
  timeLabel: string;
  titleMl: string;
  arabicTitle: string;
  subtitleMl: string;
  speakerMl?: string;
}

export interface PrologueCreditCard {
  id: string;
  startFrac: number;
  endFrac: number;
  kickerMl: string;
  titleMl: string;
  itemsMl: readonly string[];
}

/** Real duration of public/assets/audio/adhan_full.mp3 (auto-replaced by audio.duration once loaded). */
export const DEFAULT_ADHAN_DURATION_SEC = 158.2;

/** Post-Adhan story sequence duration in seconds (8-line arrival dialogue -> parking -> prayer 360 -> ustad -> maghrib timeline & majlis -> handoff). */
export const POST_ADHAN_DURATION_SEC = 72.0;

/** Total default timeline duration used only as fallback reference. */
export const IN_WORLD_PROLOGUE_TOTAL_SEC =
  DEFAULT_ADHAN_DURATION_SEC + POST_ADHAN_DURATION_SEC;

/** Zero personal names — strictly tech/engine credits and in-world facilities in Noto Serif Malayalam. */
export const PROLOGUE_CREDIT_CARDS: readonly PrologueCreditCard[] = [
  {
    id: 'cred_intro',
    startFrac: 0.02,
    endFrac: 0.16,
    kickerMl: 'പ്രഭാത ദൃശ്യാവതരണം',
    titleMl: 'SKSSF ക്വിസ് ഗെയിം',
    itemsMl: ['സ്റ്റോറി മോഡ് · മലബാർ കൈരളി 3D വേൾഡ്'],
  },
  {
    id: 'cred_tech_ai',
    startFrac: 0.18,
    endFrac: 0.36,
    kickerMl: 'നിർമ്മാണ / സാങ്കേതിക പിന്തുണ',
    titleMl: 'കൃത്രിമബുദ്ധിയും ശബ്ദ സാങ്കേതികവിദ്യയും',
    itemsMl: [
      'Google Gemini AI',
      'Google Gemini TTS',
      'GitHub',
      'Three.js / WebGL റിയൽ-ടൈം 3D എഞ്ചിൻ',
    ],
  },
  {
    id: 'cred_worship_township',
    startFrac: 0.39,
    endFrac: 0.56,
    kickerMl: 'സൗകര്യ സംവിധാനങ്ങൾ',
    titleMl: 'മഹല്ല് & ടൗൺഷിപ്പ് മേഖലകൾ',
    itemsMl: [
      'മഹല്ല് ജുമാ മസ്ജിദ്',
      'അൽ-ബയാൻ ടൗൺഷിപ്പ്',
      'സഹചാരി & സേവന കേന്ദ്രങ്ങൾ',
    ],
  },
  {
    id: 'cred_transit',
    startFrac: 0.59,
    endFrac: 0.77,
    kickerMl: 'ഗതാഗത ശൃംഖല',
    titleMl: 'കണക്റ്റഡ് ട്രാൻസ്‌പോർട്ട് സിസ്റ്റം',
    itemsMl: [
      'റെയിൽവേ & മെട്രോ ശൃംഖല',
      'KSRTC / പ്രൈവറ്റ് ബസ് & ടാക്സി സ്റ്റാൻഡുകൾ',
      'ഓട്ടോ-ഡ്രൈവ് & സേഫ്റ്റി ഗാർഡ്',
    ],
  },
  {
    id: 'cred_education',
    startFrac: 0.80,
    endFrac: 0.96,
    kickerMl: 'പഠന സംവിധാനങ്ങൾ',
    titleMl: 'അറിവും വിനയവും സേവനവും',
    itemsMl: [
      'ക്ലാസ് നോട്ട്സ് & ക്വിസ് ബാങ്ക്',
      'സമസ്ത പ്രസ്ഥാന ചരിത്രം · ഡിജിറ്റൽ ലൈബ്രറി',
    ],
  },
];

export const IN_WORLD_PROLOGUE_SHOTS: readonly InWorldPrologueShotSpec[] = [
  // ── PHASE 1: ADHAN & ZERO-HUD CINEMATIC CREDITS (0.0 → 1.0 of Adhan duration) ──
  {
    id: 'masjid_360_dawn',
    phase: 'adhan_credits',
    startFrac: 0.0,
    endFrac: 0.16,
    timeLabel: '05:35 AM',
    titleMl: 'മഹല്ല് ജുമാ മസ്ജിദ് · സുബഹി ബാങ്ക്',
    arabicTitle: 'أَذَانُ الصُّبْحِ',
    subtitleMl: 'മസ്ജിദ് 360° ഭ്രമണവും പ്രഭാത നഗര ദൃശ്യവും.',
  },
  {
    id: 'taxi_airport_approach',
    phase: 'adhan_credits',
    startFrac: 0.16,
    endFrac: 0.30,
    timeLabel: '05:36 AM',
    titleMl: 'എയർപോർട്ടിലേക്ക് പോകുന്ന ടാക്സി',
    arabicTitle: 'أَذَانُ الصُّبْحِ',
    subtitleMl: 'മഞ്ഞ ടാക്സി എയർപോർട്ട് പ്രവേശന പാതയിലൂടെ പിൻ-വശ ആംഗിളുകളിൽ.',
  },
  {
    id: 'helicopter_flight',
    phase: 'adhan_credits',
    startFrac: 0.30,
    endFrac: 0.44,
    timeLabel: '05:36 AM',
    titleMl: 'ഹെലികോപ്റ്റർ ഹോവർ & ലാൻഡിംഗ്',
    arabicTitle: 'أَذَانُ الصُّبْحِ',
    subtitleMl: 'ഹെലിപാഡും ആകാശ നിരീക്ഷണ യാത്രയും.',
  },
  {
    id: 'train_rail_bridge',
    phase: 'adhan_credits',
    startFrac: 0.44,
    endFrac: 0.58,
    timeLabel: '05:37 AM',
    titleMl: 'ട്രെയിൻ & ഉന്നത റെയിൽവേ പാലം',
    arabicTitle: 'أَذَانُ الصُّبْحِ',
    subtitleMl: 'പുഴയ്ക്കു കുറുകെയുള്ള റെയിൽ പാലത്തിലൂടെയുള്ള ട്രെയിൻ യാത്ര.',
  },
  {
    id: 'waterfall_backwaters',
    phase: 'adhan_credits',
    startFrac: 0.58,
    endFrac: 0.72,
    timeLabel: '05:38 AM',
    titleMl: 'വെള്ളച്ചാട്ടം & കായൽ തീരദേശം',
    arabicTitle: 'أَذَانُ الصُّبْحِ',
    subtitleMl: 'കുന്നുമ്മൽ വെള്ളച്ചാട്ടവും കായൽ തീരവും നഗര പാതകളും.',
  },
  {
    id: 'bus_metro_showcase',
    phase: 'adhan_credits',
    startFrac: 0.72,
    endFrac: 0.86,
    timeLabel: '05:39 AM',
    titleMl: 'ബസ് സ്റ്റാൻഡും എലവേറ്റഡ് മെട്രോയും',
    arabicTitle: 'أَذَانُ الصُّبْحِ',
    subtitleMl: 'KSRTC/പ്രൈവറ്റ് ബസ് സ്റ്റോപ്പും ഉയർന്ന മെട്രോ പാതയും.',
  },
  {
    id: 'airport_taxi_landing',
    phase: 'adhan_credits',
    startFrac: 0.86,
    endFrac: 1.0,
    timeLabel: '05:40 AM',
    titleMl: 'എയർപോർട്ട് ടാക്സി & വിമാന ലാൻഡിംഗ്',
    arabicTitle: 'أَذَانُ الصُّبْحِ',
    subtitleMl: 'ടാക്സി വെയ്റ്റിംഗ് പോയിന്റും റൺവേ ലാൻഡിംഗും.',
  },
  // ── PHASE 2: POST-ADHAN STORY SEQUENCE (0s → 72s) ──
  {
    id: 'arrival_salam',
    phase: 'post_adhan',
    startFrac: 0,
    endFrac: 26.0,
    timeLabel: '05:42 AM',
    titleMl: 'എയർപോർട്ട് അറൈവൽ · ടാക്സി സംഭാഷണം',
    arabicTitle: 'اَلسَّلَامُ عَلَيْكُمْ',
    speakerMl: 'ഡ്രൈവർ & ഗൾഫിൽ നിന്ന് വന്ന ആൾ',
    subtitleMl: '«اَلسَّلَامُ عَلَيْكُمْ» — എയർപോർട്ടിൽ നിന്ന് മസ്ജിദിലേക്കുള്ള പ്രഭാത യാത്രാ സംഭാഷണം.',
  },
  {
    id: 'masjid_parking',
    phase: 'post_adhan',
    startFrac: 26.0,
    endFrac: 33.0,
    timeLabel: '05:48 AM',
    titleMl: 'മഹല്ല് ജുമാ മസ്ജിദ് · ടാക്സി പാർക്കിംഗ്',
    arabicTitle: 'مَسْجِدُ الْمَحَلَّةِ الْجَامِعُ',
    subtitleMl: 'ഞാൻ വണ്ടി പള്ളിയുടെ ഉള്ളിൽ ഒതുക്കി ഇടാം — ടാക്സി സുരക്ഷിതമായി പാർക്ക് ചെയ്യുന്നു.',
  },
  {
    id: 'prayer_360',
    phase: 'post_adhan',
    startFrac: 33.0,
    endFrac: 41.0,
    timeLabel: '05:52 AM',
    titleMl: 'സുബഹി നിസ്കാരം · മസ്ജിദ് 360°',
    arabicTitle: 'صَلَاةُ الصُّبْحِ',
    subtitleMl: 'പ്രഭാത ശാന്തതയിൽ മസ്ജിദിനെ വലംവെക്കുന്ന 360° ക്യാമറ ദൃശ്യം.',
  },
  {
    id: 'masjid_ustad',
    phase: 'post_adhan',
    startFrac: 41.0,
    endFrac: 50.0,
    timeLabel: '05:58 AM',
    titleMl: 'മഹല്ല് ഉസ്താദ് · പരിചയപ്പെടലും ക്ഷണവും',
    arabicTitle: 'مَجْلِسُ الْعِلْمِ',
    speakerMl: 'ഡ്രൈവർ & മഹല്ല് ഉസ്താദ്',
    subtitleMl: '«റാഹത്താണ്, അൽഹംദുലില്ലാഹ്... ഉസ്താദിന്റെ ദുആയിൽ പ്രത്യേകം ഉൾപ്പെടുത്തണം.» — മദ്രസയിൽ നടക്കുന്ന മജ്‌ലിസുന്നൂറിലേക്ക് (مَجْلِسُ النُّورِ) ഉസ്താദ് ക്ഷണിക്കുന്നു.',
  },
  {
    id: 'maghrib_majlis',
    phase: 'post_adhan',
    startFrac: 50.0,
    endFrac: 67.0,
    timeLabel: '06:35 PM',
    titleMl: 'മഗ്രിബിന് ശേഷം · മജ്‌ലിസുന്നൂർ',
    arabicTitle: 'بَعْدَ الْمَغْرِبِ · مَجْلِسُ النُّورِ',
    subtitleMl: 'മദ്രസയിൽ മജ്‌ലിസുന്നൂർ ആരംഭിക്കുന്നു — 05:35–05:39 ഫോൺ ടൈംലൈൻ നോക്കി ഒപ്പം ചൊല്ലാം അല്ലെങ്കിൽ തുടരാം.',
  },
  {
    id: 'handoff_dropin',
    phase: 'post_adhan',
    startFrac: 67.0,
    endFrac: POST_ADHAN_DURATION_SEC,
    timeLabel: '10:00 AM',
    titleMl: 'അനൗൺസ്‌മെന്റ് ജീപ്പ് · ദൗത്യം തുടങ്ങുന്നു',
    arabicTitle: 'بِسْمِ اللّٰهِ نَبْدَأُ',
    subtitleMl: 'ഇനി നമ്മുടെ മഹല്ലിൽ 10:00 AM അനൗൺസ്‌മെന്റ് ജീപ്പ് മിഷൻ ആരംഭിക്കാം!',
  },
];

const GENERAL_MADRASA_LANDMARK =
  MAHALLU_LANDMARKS.find((lm) => lm.id === 'general_madrasa') ??
  MAHALLU_LANDMARKS.find((lm) => lm.id === 'madrasa')!;

const KSRTC_STAND =
  TRANSPORT_STAND_SPECS.find((s) => s.id === 'stand_ksrtc_terminal') ?? TRANSPORT_STAND_SPECS[0];
const PRIVATE_BUS_STAND =
  TRANSPORT_STAND_SPECS.find((s) => s.id === 'stand_private_bus') ?? TRANSPORT_STAND_SPECS[1];
const TAXI_STAND =
  TRANSPORT_STAND_SPECS.find((s) => s.id === 'stand_taxi_airport') ?? TRANSPORT_STAND_SPECS[3];

const WEST_RAIL_BRIDGE = RAILWAY_HIGH_BRIDGES[0];
const EAST_RAIL_BRIDGE = RAILWAY_HIGH_BRIDGES[1];

const WATERFALL_POS = { x: -290, z: 210 };
const ALBAYAN_HELIPAD = { x: 490.6, z: 157.4 };

function smooth01(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function getActiveCreditCard(adhanFrac: number): PrologueCreditCard | null {
  const f = Math.max(0, Math.min(1, adhanFrac));
  for (let i = 0; i < PROLOGUE_CREDIT_CARDS.length; i++) {
    const c = PROLOGUE_CREDIT_CARDS[i];
    if (f >= c.startFrac && f <= c.endFrac) return c;
  }
  return null;
}

export function getPrologueShotByTimeline(
  elapsedSec: number,
  adhanDurationSec: number = DEFAULT_ADHAN_DURATION_SEC
): InWorldPrologueShotSpec {
  const safeAdhan = Math.max(12, adhanDurationSec);
  if (elapsedSec < safeAdhan) {
    const frac = Math.max(0, Math.min(0.9999, elapsedSec / safeAdhan));
    for (const s of IN_WORLD_PROLOGUE_SHOTS) {
      if (s.phase === 'adhan_credits' && frac >= s.startFrac && frac < s.endFrac) return s;
    }
    return IN_WORLD_PROLOGUE_SHOTS[6];
  }
  const postSec = Math.max(0, Math.min(POST_ADHAN_DURATION_SEC, elapsedSec - safeAdhan));
  for (const s of IN_WORLD_PROLOGUE_SHOTS) {
    if (s.phase === 'post_adhan' && postSec >= s.startFrac && postSec <= s.endFrac) return s;
  }
  return IN_WORLD_PROLOGUE_SHOTS[IN_WORLD_PROLOGUE_SHOTS.length - 1];
}

export function getPrologueShotAt(elapsedSec: number): InWorldPrologueShotSpec {
  return getPrologueShotByTimeline(elapsedSec, DEFAULT_ADHAN_DURATION_SEC);
}

/**
 * Evaluates smooth cinematic camera coordinates synced 1:1 to real Adhan playback
 * (`adhanDurationSec`) followed by the post-Adhan story sequence.
 */
export function evaluateInWorldPrologueCamera(
  elapsedSec: number,
  jeepX: number,
  jeepY: number,
  jeepZ: number,
  jeepHeadingRad: number,
  out: StoryPrologueCameraFrame,
  adhanDurationSec: number = DEFAULT_ADHAN_DURATION_SEC
): StoryPrologueCameraFrame {
  const safeAdhan = Math.max(12, adhanDurationSec);
  const A = AIRPORT_WORLD_SPEC;
  const mx = MASJID_LANDMARK.x;
  const mz = MASJID_LANDMARK.z;

  out.active = true;

  // ── PHASE 1: ADHAN & ZERO-HUD CREDITS ──────────────────────────────────────
  if (elapsedSec < safeAdhan) {
    const f = Math.max(0, Math.min(0.9999, elapsedSec / safeAdhan));

    // 1) Masjid 360° -> Zoom Out -> City Overview (begins directly facing Masjid front entrance)
    if (f < 0.16) {
      const u = f / 0.16;
      const frontBaseAng = Math.atan2(
        MASJID_COMPOUND_ZONE.roadZ - mz,
        MASJID_COMPOUND_ZONE.roadX - mx
      );
      if (u < 0.56) {
        const orbitU = u / 0.56;
        const ang = frontBaseAng + orbitU * Math.PI * 2.0;
        const rad = lerp(24, 34, smooth01(orbitU));
        out.posX = mx + Math.cos(ang) * rad;
        out.posY = lerp(11.5, 19, smooth01(orbitU));
        out.posZ = mz + Math.sin(ang) * rad;
        out.lookX = mx;
        out.lookY = 6.2;
        out.lookZ = mz;
        out.fov = 48;
      } else {
        const zU = smooth01((u - 0.56) / 0.44);
        const exitX = mx + Math.cos(frontBaseAng) * 34;
        const exitZ = mz + Math.sin(frontBaseAng) * 34;
        out.posX = lerp(exitX, 155, zU);
        out.posY = lerp(19, 108, zU);
        out.posZ = lerp(exitZ, 178, zU);
        out.lookX = lerp(mx, 28, zU);
        out.lookY = lerp(6.2, 4.0, zU);
        out.lookZ = lerp(mz, -18, zU);
        out.fov = lerp(48, 56, zU);
      }
      out.shotId = 'masjid_360_dawn';
      out.hourFloat = lerp(5.42, 5.56, u);
      out.dampLambda = 2.8;
      out.focusX = mx;
      out.focusZ = mz;
      return out;
    }

    // 2) Yellow Taxi Entering Airport — Rear & Side Tracking Angles -> Waiting Point
    if (f < 0.30) {
      const u = (f - 0.16) / 0.14;
      out.shotId = 'taxi_airport_approach';
      const taxiTrackZ = lerp(A.accessRoadStartZ + 8, A.terminalZ + 12, smooth01(u));
      if (u < 0.5) {
        // Rear 3/4 chase follow behind yellow taxi on approach boulevard
        const rU = smooth01(u / 0.5);
        out.posX = A.accessRoadX + lerp(-8.5, 6.5, rU);
        out.posY = lerp(5.6, 4.8, rU);
        out.posZ = taxiTrackZ + lerp(-18, -14, rU);
        out.lookX = A.accessRoadX;
        out.lookY = 1.9;
        out.lookZ = taxiTrackZ + 16;
      } else {
        // Side sweeping tracking shot past entrance arch into taxi waiting point
        const sU = smooth01((u - 0.5) / 0.5);
        out.posX = A.accessRoadX + lerp(16, 12, sU);
        out.posY = lerp(4.6, 6.8, sU);
        out.posZ = lerp(taxiTrackZ - 4, A.terminalZ + 28, sU);
        out.lookX = lerp(A.accessRoadX, A.terminalX, sU);
        out.lookY = 2.2;
        out.lookZ = lerp(A.entranceArchZ, A.terminalZ, sU);
      }
      out.fov = 50;
      out.hourFloat = lerp(5.56, 5.66, u);
      out.dampLambda = 3.2;
      out.focusX = A.accessRoadX;
      out.focusZ = taxiTrackZ;
      return out;
    }

    // 3) Helicopter — Hover / Flight over Al-Bayan & Airport Helipad Landing Angle
    if (f < 0.44) {
      const u = (f - 0.30) / 0.14;
      out.shotId = 'helicopter_flight';
      if (u < 0.5) {
        const hU = smooth01(u / 0.5);
        out.posX = lerp(A.helipadX + 44, A.helipadX + 18, hU);
        out.posY = lerp(28, 12, hU) + Math.sin(hU * Math.PI) * 5;
        out.posZ = lerp(A.helipadZ + 48, A.helipadZ + 22, hU);
        out.lookX = A.helipadX;
        out.lookY = lerp(9.0, 2.5, hU);
        out.lookZ = A.helipadZ;
        out.focusX = A.helipadX;
        out.focusZ = A.helipadZ;
      } else {
        const aU = smooth01((u - 0.5) / 0.5);
        const ang = -0.6 + aU * 2.1;
        out.posX = ALBAYAN_HELIPAD.x + Math.cos(ang) * lerp(48, 28, aU);
        out.posY = lerp(34, 15, aU);
        out.posZ = ALBAYAN_HELIPAD.z + Math.sin(ang) * lerp(48, 28, aU);
        out.lookX = ALBAYAN_HELIPAD.x;
        out.lookY = 3.5;
        out.lookZ = ALBAYAN_HELIPAD.z;
        out.focusX = ALBAYAN_HELIPAD.x;
        out.focusZ = ALBAYAN_HELIPAD.z;
      }
      out.fov = 50;
      out.hourFloat = lerp(5.66, 5.76, u);
      out.dampLambda = 3.0;
      return out;
    }

    // 4) Train & High Railway Bridge Crossing (West River Bridge -> East Canal Bridge)
    if (f < 0.58) {
      const u = (f - 0.44) / 0.14;
      out.shotId = 'train_rail_bridge';
      if (u < 0.52) {
        const bU = smooth01(u / 0.52);
        out.posX = lerp(WEST_RAIL_BRIDGE.centerX - 66, WEST_RAIL_BRIDGE.centerX + 54, bU);
        out.posY = lerp(22, 16, bU) + Math.sin(bU * Math.PI) * 6;
        out.posZ = lerp(WEST_RAIL_BRIDGE.centerZ + 44, WEST_RAIL_BRIDGE.centerZ - 32, bU);
        out.lookX = WEST_RAIL_BRIDGE.centerX;
        out.lookY = WEST_RAIL_BRIDGE.deckY + 1.8;
        out.lookZ = WEST_RAIL_BRIDGE.centerZ;
        out.focusX = WEST_RAIL_BRIDGE.centerX;
        out.focusZ = WEST_RAIL_BRIDGE.centerZ;
      } else {
        const eU = smooth01((u - 0.52) / 0.48);
        out.posX = lerp(EAST_RAIL_BRIDGE.centerX - 58, EAST_RAIL_BRIDGE.centerX + 62, eU);
        out.posY = lerp(19, 26, eU);
        out.posZ = lerp(EAST_RAIL_BRIDGE.centerZ + 48, EAST_RAIL_BRIDGE.centerZ - 30, eU);
        out.lookX = EAST_RAIL_BRIDGE.centerX;
        out.lookY = EAST_RAIL_BRIDGE.deckY + 1.5;
        out.lookZ = EAST_RAIL_BRIDGE.centerZ;
        out.focusX = EAST_RAIL_BRIDGE.centerX;
        out.focusZ = EAST_RAIL_BRIDGE.centerZ;
      }
      out.fov = 52;
      out.hourFloat = lerp(5.76, 5.90, u);
      out.dampLambda = 3.0;
      return out;
    }

    // 5) Kunnummal Waterfall, Backwaters & City Main Boulevards
    if (f < 0.72) {
      const u = (f - 0.58) / 0.14;
      out.shotId = 'waterfall_backwaters';
      if (u < 0.52) {
        const wU = smooth01(u / 0.52);
        const ang = 0.25 + wU * 1.45;
        out.posX = WATERFALL_POS.x + Math.cos(ang) * lerp(48, 30, wU);
        out.posY = lerp(24, 13, wU);
        out.posZ = WATERFALL_POS.z + Math.sin(ang) * lerp(48, 30, wU);
        out.lookX = WATERFALL_POS.x;
        out.lookY = 7.5;
        out.lookZ = WATERFALL_POS.z;
        out.focusX = WATERFALL_POS.x;
        out.focusZ = WATERFALL_POS.z;
      } else {
        const cU = smooth01((u - 0.52) / 0.48);
        out.posX = lerp(-150, 95, cU);
        out.posY = lerp(42, 34, cU) + Math.sin(cU * Math.PI) * 8;
        out.posZ = lerp(395, 190, cU);
        out.lookX = lerp(-10, 42, cU);
        out.lookY = 3.5;
        out.lookZ = lerp(285, 80, cU);
        out.focusX = out.lookX;
        out.focusZ = out.lookZ;
      }
      out.fov = 52;
      out.hourFloat = lerp(5.90, 6.08, u);
      out.dampLambda = 2.9;
      return out;
    }

    // 6) KSRTC & Private Bus Stop (Stop -> Departure) + Elevated Metro Viaduct
    if (f < 0.86) {
      const u = (f - 0.72) / 0.14;
      out.shotId = 'bus_metro_showcase';
      if (u < 0.5) {
        const sU = smooth01(u / 0.5);
        out.posX = lerp(KSRTC_STAND.x + 28, PRIVATE_BUS_STAND.x + 32, sU);
        out.posY = lerp(14, 18, sU) + Math.sin(sU * Math.PI) * 14;
        out.posZ = lerp(KSRTC_STAND.z + 24, PRIVATE_BUS_STAND.z + 28, sU);
        out.lookX = lerp(KSRTC_STAND.x, PRIVATE_BUS_STAND.x, sU);
        out.lookY = 3.2;
        out.lookZ = lerp(KSRTC_STAND.z, PRIVATE_BUS_STAND.z, sU);
        out.focusX = out.lookX;
        out.focusZ = out.lookZ;
      } else {
        const mU = smooth01((u - 0.5) / 0.5);
        const p0 = METRO_CONTROL_POINTS[1];
        const p1 = METRO_CONTROL_POINTS[3];
        out.posX = lerp(p0[0] - 28, p1[0] + 22, mU);
        out.posY = METRO_DECK_Y + lerp(11.5, 8.0, mU);
        out.posZ = lerp(p0[1] + 34, p1[1] + 36, mU);
        out.lookX = lerp(p0[0], p1[0], mU);
        out.lookY = METRO_DECK_Y + 1.8;
        out.lookZ = lerp(p0[1], p1[1], mU);
        out.focusX = out.lookX;
        out.focusZ = out.lookZ;
      }
      out.fov = 50;
      out.hourFloat = lerp(6.08, 6.28, u);
      out.dampLambda = 3.0;
      return out;
    }

    // 7) Taxi Waiting Point + Airplane Landing & Taxiing
    const u = (f - 0.86) / 0.14;
    out.shotId = 'airport_taxi_landing';
    if (u < 0.42) {
      const tU = smooth01(u / 0.42);
      out.posX = lerp(TAXI_STAND.x + 18, A.accessRoadX + 16, tU);
      out.posY = lerp(11, 14, tU);
      out.posZ = lerp(TAXI_STAND.z + 24, A.terminalZ + 44, tU);
      out.lookX = lerp(TAXI_STAND.x, A.terminalX, tU);
      out.lookY = 2.6;
      out.lookZ = lerp(TAXI_STAND.z, A.terminalZ, tU);
      out.focusX = A.terminalX;
      out.focusZ = A.terminalZ;
    } else {
      const pU = smooth01((u - 0.42) / 0.58);
      out.posX = lerp(A.centerX - 150, A.centerX + 95, pU);
      out.posY = lerp(32, 16, pU) + Math.sin(pU * Math.PI) * 6;
      out.posZ = lerp(A.runwayZ - 64, A.taxiwayZ + 38, pU);
      out.lookX = lerp(A.centerX - 24, A.terminalX + 16, pU);
      out.lookY = lerp(5.5, 4.0, pU);
      out.lookZ = lerp(A.runwayZ, A.taxiwayZ, pU);
      out.focusX = A.centerX;
      out.focusZ = A.taxiwayZ;
    }
    out.fov = 52;
    out.hourFloat = lerp(6.28, 6.45, u);
    out.dampLambda = 3.2;
    return out;
  }

  // ── PHASE 2: POST-ADHAN STORY SEQUENCE (0 -> 72s) ──────────────────────────
  const postSec = Math.max(0, Math.min(POST_ADHAN_DURATION_SEC, elapsedSec - safeAdhan));

  // 8) Airport Arrival Exit — 3+ Exterior Multi-Angles + Exact 8-Line Two-Voice TTS Dialogue
  if (postSec < 26.0) {
    const u = postSec / 26.0;
    out.shotId = 'arrival_salam';
    if (u < 0.34) {
      // Angle A: Terminal kerbside exterior exit
      const aU = smooth01(u / 0.34);
      out.posX = lerp(A.terminalX + 24, A.accessRoadX - 16, aU);
      out.posY = lerp(9.2, 6.4, aU);
      out.posZ = lerp(A.terminalZ + 28, A.entranceArchZ + 18, aU);
      out.lookX = A.accessRoadX;
      out.lookY = 2.2;
      out.lookZ = lerp(A.terminalZ + 4, A.entranceArchZ, aU);
    } else if (u < 0.68) {
      // Angle B: Low side sweeping angle past airport arch gate
      const bU = smooth01((u - 0.34) / 0.34);
      out.posX = lerp(A.accessRoadX + 18, A.accessRoadX + 14, bU);
      out.posY = lerp(6.2, 8.6, bU);
      out.posZ = lerp(A.entranceArchZ + 12, A.accessRoadStartZ + 10, bU);
      out.lookX = A.accessRoadX;
      out.lookY = 2.3;
      out.lookZ = lerp(A.entranceArchZ, A.accessRoadStartZ, bU);
    } else {
      // Angle C: Rear/3-quarter wide tracking toward town mosque boulevard
      const cU = smooth01((u - 0.68) / 0.32);
      out.posX = lerp(A.accessRoadX - 14, MASJID_COMPOUND_ZONE.roadX + 34, cU);
      out.posY = lerp(8.8, 16.5, cU);
      out.posZ = lerp(A.accessRoadStartZ - 14, MASJID_COMPOUND_ZONE.roadZ + 38, cU);
      out.lookX = lerp(A.accessRoadX, mx, cU);
      out.lookY = lerp(2.6, 4.2, cU);
      out.lookZ = lerp(A.accessRoadStartZ, mz, cU);
    }
    out.fov = 50;
    out.hourFloat = lerp(6.45, 6.62, u);
    out.dampLambda = 3.2;
    out.focusX = out.lookX;
    out.focusZ = out.lookZ;
    return out;
  }

  // 9) Taxi Parks Safely Inside Mahallu Juma Masjid Forecourt
  if (postSec < 33.0) {
    const u = smooth01((postSec - 26.0) / 7.0);
    out.shotId = 'masjid_parking';
    out.posX = lerp(MASJID_COMPOUND_ZONE.roadX + 26, mx + 22, u);
    out.posY = lerp(11.5, 7.6, u);
    out.posZ = lerp(MASJID_COMPOUND_ZONE.roadZ + 22, mz + 24, u);
    out.lookX = mx;
    out.lookY = 3.8;
    out.lookZ = mz;
    out.fov = 48;
    out.hourFloat = lerp(6.62, 6.72, u);
    out.dampLambda = 3.2;
    out.focusX = mx;
    out.focusZ = mz;
    return out;
  }

  // 10) Prayer — Smooth 360° Masjid Orbit
  if (postSec < 41.0) {
    const u = (postSec - 33.0) / 8.0;
    const ang = u * Math.PI * 2.0;
    const rad = lerp(26, 32, Math.sin(u * Math.PI));
    out.shotId = 'prayer_360';
    out.posX = mx + Math.cos(ang) * rad;
    out.posY = 12.5 + Math.sin(u * Math.PI) * 5.0;
    out.posZ = mz + Math.sin(ang) * rad;
    out.lookX = mx;
    out.lookY = 6.0;
    out.lookZ = mz;
    out.fov = 48;
    out.hourFloat = lerp(6.72, 6.9, u);
    out.dampLambda = 3.0;
    out.focusX = mx;
    out.focusZ = mz;
    return out;
  }

  // 11) Ustad Introduction & Contact Save Shot
  if (postSec < 50.0) {
    const u = smooth01((postSec - 41.0) / 9.0);
    out.shotId = 'masjid_ustad';
    const baseAng = Math.atan2(MASJID_COMPOUND_ZONE.roadZ - mz, MASJID_COMPOUND_ZONE.roadX - mx);
    const orbitAng = baseAng - 0.55 + u * 1.15;
    const rad = lerp(30, 24, u);
    out.posX = mx + Math.cos(orbitAng) * rad;
    out.posY = lerp(12.2, 8.8, u);
    out.posZ = mz + Math.sin(orbitAng) * rad;
    out.lookX = mx;
    out.lookY = 5.2;
    out.lookZ = mz;
    out.fov = 46;
    out.hourFloat = lerp(6.9, 7.2, u);
    out.dampLambda = 3.2;
    out.focusX = mx;
    out.focusZ = mz;
    return out;
  }

  // 12) Maghrib Majlisunnoor Courtyard Orbit + 05:35–05:39 Phone Timeline
  if (postSec < 67.0) {
    const u = (postSec - 50.0) / 17.0;
    const se = smooth01(u);
    out.shotId = 'maghrib_majlis';
    const gx = GENERAL_MADRASA_LANDMARK.x;
    const gz = GENERAL_MADRASA_LANDMARK.z;
    const orbitAng = GENERAL_MADRASA_LANDMARK.headingRad - 0.9 + u * Math.PI * 1.35;
    const rad = lerp(32, 22, se);
    out.posX = gx + Math.sin(orbitAng) * rad;
    out.posY = lerp(13.0, 9.0, se) + Math.sin(u * Math.PI) * 2.2;
    out.posZ = gz + Math.cos(orbitAng) * rad;
    out.lookX = gx;
    out.lookY = 4.6;
    out.lookZ = gz;
    out.fov = 48;
    out.hourFloat = lerp(18.42, 18.92, se);
    out.dampLambda = 3.6;
    out.focusX = gx;
    out.focusZ = gz;
    return out;
  }

  // 13) Classic Swoop Drop-In Behind the 10:00 AM Announcement Jeep!
  const u = smooth01((postSec - 67.0) / (POST_ADHAN_DURATION_SEC - 67.0));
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
