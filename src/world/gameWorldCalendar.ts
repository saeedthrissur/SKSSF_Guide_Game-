/**
 * In-Game Mahallu Calendar, Continuous 24-Hour World Clock & City Access Permissions
 *
 * Exact Time Scale:
 *   - 6 real minutes (360 real seconds) = 1 in-game hour (60 game minutes)
 *   - 24 in-game hours (144 real minutes) = 1 full in-game day
 *   - Dates advance strictly when the 24-hour clock crosses midnight (00:00), never on accidental taps!
 */

export type WorldTimeOfDay = 'day' | 'night';

/** 1 game hour = 6 real minutes = 360 real seconds => 1/6 game minute per real second */
export const REAL_SECONDS_PER_GAME_HOUR = 360;
export const GAME_MINUTES_PER_REAL_SECOND = 60 / REAL_SECONDS_PER_GAME_HOUR; // 0.1666667

export interface CityAccessPermissions {
  madrasaGardenGateUnlocked: boolean;
  skssfOfficeUnlocked: boolean;
  libraryUnlocked: boolean;
  masjidUsthadRoomUnlocked: boolean;
}

export interface GameWorldCalendarState {
  /** Number of in-game days elapsed since Day 1 (advances ONLY when 24h clock wraps midnight!) */
  dayOffset: number;
  /** Real epoch baseline for human-readable Malayalam calendar formatting */
  baseIsoDate: string;
  /** Continuous minutes elapsed in current day [0, 1440). Default 540 = 09:00 AM */
  gameMinutesOfDay: number;
  /** Derived daylight state ('day' when 05:45 <= hour < 18:30, else 'night') */
  timeOfDay: WorldTimeOfDay;
  permissions: CityAccessPermissions;
  completedMissions: string[];
}

export const GAME_CALENDAR_STORAGE_KEY = 'skssf_mahallu_world_calendar_v1';
export const GAME_CALENDAR_UPDATED_EVENT = 'skssf:world_calendar_updated';

const MALAYALAM_WEEKDAYS = [
  'ഞായർ',
  'തിങ്കൾ',
  'ചൊവ്വ',
  'ബുധൻ',
  'വ്യാഴം',
  'വെള്ളി',
  'ശനി',
] as const;

const MALAYALAM_MONTHS = [
  'ജനുവരി',
  'ഫെബ്രുവരി',
  'മാർച്ച്',
  'ഏപ്രിൽ',
  'മെയ്',
  'ജൂൺ',
  'ജൂലൈ',
  'ഓഗസ്റ്റ്',
  'സെപ്റ്റംബർ',
  'ഒക്ടോബർ',
  'നവംബർ',
  'ഡിസംബർ',
] as const;

export type PrayerSlotId = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';

export interface AdhanScheduleEntry {
  id: PrayerSlotId;
  nameMl: string;
  nameEn: string;
  /** Minute of day in [0, 1440) on the 10x Game Clock */
  minuteOfDay: number;
  timeText: string;
}

/**
 * Exact 5 Daily Adhan Times on the 10x Game Clock (6 real mins = 1 game hour):
 *  - Fajr / Subhi: 05:00 AM (300)
 *  - Dhuhr / Luhar: 12:30 PM (750)
 *  - Asr: 04:00 PM (960)
 *  - Maghrib: 06:30 PM (1110) — exact sunset horizon crossing!
 *  - Isha: 08:00 PM (1200)
 */
export const DAILY_ADHAN_SCHEDULE: readonly AdhanScheduleEntry[] = [
  { id: 'fajr', nameMl: 'സുബ്ഹി ബാങ്ക്', nameEn: 'Fajr', minuteOfDay: 5 * 60, timeText: '5:00 AM' },
  { id: 'dhuhr', nameMl: 'ളുഹ്ർ ബാങ്ക്', nameEn: 'Dhuhr', minuteOfDay: 12 * 60 + 30, timeText: '12:30 PM' },
  { id: 'asr', nameMl: 'അസർ ബാങ്ക്', nameEn: 'Asr', minuteOfDay: 16 * 60, timeText: '4:00 PM' },
  { id: 'maghrib', nameMl: 'മഗ്‌രിബ് ബാങ്ക്', nameEn: 'Maghrib', minuteOfDay: 18 * 60 + 30, timeText: '6:30 PM' },
  { id: 'isha', nameMl: 'ഇശാഅ് ബാങ്ക്', nameEn: 'Isha', minuteOfDay: 20 * 60, timeText: '8:00 PM' },
] as const;

/**
 * Detect if advancing the continuous 10x Game Clock from (prevDayOffset, prevMins)
 * to (nextDayOffset, nextMins) crossed one of the 5 scheduled daily Adhan times.
 */
export function getTriggeredAdhanBetween(
  prevDayOffset: number,
  prevMins: number,
  nextDayOffset: number,
  nextMins: number
): AdhanScheduleEntry | null {
  const prevAbs = prevDayOffset * 1440 + prevMins;
  const nextAbs = nextDayOffset * 1440 + nextMins;
  if (nextAbs <= prevAbs) return null;
  for (let d = prevDayOffset; d <= nextDayOffset; d++) {
    for (const entry of DAILY_ADHAN_SCHEDULE) {
      const targetAbs = d * 1440 + entry.minuteOfDay;
      if (targetAbs > prevAbs && targetAbs <= nextAbs) {
        return entry;
      }
    }
  }
  return null;
}

export function getNextUpcomingAdhan(gameMinutesOfDay: number): AdhanScheduleEntry {
  const mins = ((gameMinutesOfDay % 1440) + 1440) % 1440;
  for (const entry of DAILY_ADHAN_SCHEDULE) {
    if (entry.minuteOfDay > mins) return entry;
  }
  return DAILY_ADHAN_SCHEDULE[0];
}

/**
 * Compute smooth East->West solar elevation aligned directly with the 5 prayer times:
 *  - Fajr (05:00): pre-dawn horizon twilight (~ -0.14)
 *  - Sunrise (~06:00): crosses horizon (0.0)
 *  - Dhuhr (12:30): solar zenith (+1.0)
 *  - Asr (16:00): golden afternoon descent (~ +0.62)
 *  - Maghrib (18:30): exact sunset horizon crossing (0.0)
 *  - Isha (20:00): full night twilight complete (~ -0.38)
 */
export function computeAlignedSolarArc(hourFloat: number): {
  sunSin: number;
  sunCos: number;
  goldenFactor: number;
  targetNight: number;
} {
  const h = ((hourFloat % 24) + 24) % 24;
  let arcAngle: number;
  if (h >= 6.0 && h <= 18.5) {
    arcAngle = ((h - 6.0) / 12.5) * Math.PI;
  } else {
    const nightElapsed = h > 18.5 ? h - 18.5 : h + (24 - 18.5);
    arcAngle = Math.PI + (nightElapsed / 11.5) * Math.PI;
  }
  const sunSin = Math.sin(arcAngle);
  const sunCos = Math.cos(arcAngle);
  const targetNight = Math.max(0, Math.min(1, (0.08 - sunSin) / 0.36));
  const goldenFactor = Math.max(0, 1 - Math.abs(sunSin - 0.04) / 0.34) * (1 - targetNight * 0.55);
  return { sunSin, sunCos, goldenFactor, targetNight };
}

export function deriveTimeOfDayFromMinutes(gameMinutesOfDay: number): WorldTimeOfDay {
  const mins = ((gameMinutesOfDay % 1440) + 1440) % 1440;
  return mins >= 345 && mins < 1110 ? 'day' : 'night';
}

function defaultCalendarState(): GameWorldCalendarState {
  return {
    dayOffset: 0,
    baseIsoDate: '2026-02-19',
    gameMinutesOfDay: 9 * 60,
    timeOfDay: 'day',
    permissions: {
      madrasaGardenGateUnlocked: false,
      skssfOfficeUnlocked: false,
      libraryUnlocked: false,
      masjidUsthadRoomUnlocked: true,
    },
    completedMissions: [],
  };
}

export function loadGameWorldCalendar(): GameWorldCalendarState {
  if (typeof window === 'undefined') return defaultCalendarState();
  try {
    const raw = window.localStorage.getItem(GAME_CALENDAR_STORAGE_KEY);
    if (!raw) return defaultCalendarState();
    const parsed = JSON.parse(raw) as Partial<GameWorldCalendarState>;
    const def = defaultCalendarState();
    const savedMins =
      typeof parsed.gameMinutesOfDay === 'number' && Number.isFinite(parsed.gameMinutesOfDay)
        ? ((parsed.gameMinutesOfDay % 1440) + 1440) % 1440
        : parsed.timeOfDay === 'night'
        ? 20 * 60 + 30
        : def.gameMinutesOfDay;
    return {
      dayOffset:
        typeof parsed.dayOffset === 'number' && Number.isFinite(parsed.dayOffset)
          ? Math.max(0, Math.floor(parsed.dayOffset))
          : def.dayOffset,
      baseIsoDate:
        typeof parsed.baseIsoDate === 'string' && parsed.baseIsoDate.length >= 10
          ? parsed.baseIsoDate
          : def.baseIsoDate,
      gameMinutesOfDay: savedMins,
      timeOfDay: deriveTimeOfDayFromMinutes(savedMins),
      permissions: {
        ...def.permissions,
        ...(parsed.permissions || {}),
      },
      completedMissions: Array.isArray(parsed.completedMissions)
        ? parsed.completedMissions.filter((x): x is string => typeof x === 'string')
        : [],
    };
  } catch {
    return defaultCalendarState();
  }
}

export function saveGameWorldCalendar(state: GameWorldCalendarState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(GAME_CALENDAR_STORAGE_KEY, JSON.stringify(state));
    window.dispatchEvent(new CustomEvent(GAME_CALENDAR_UPDATED_EVENT, { detail: state }));
  } catch {
    // Ignore storage quota errors
  }
}

export function advanceWorldClockByRealSeconds(
  cur: GameWorldCalendarState,
  realDtSec: number,
  persist = true
): GameWorldCalendarState {
  if (!Number.isFinite(realDtSec) || realDtSec <= 0) return cur;
  const deltaGameMins = realDtSec * GAME_MINUTES_PER_REAL_SECOND;
  let totalMins = cur.gameMinutesOfDay + deltaGameMins;
  let nextDayOffset = cur.dayOffset;
  while (totalMins >= 1440) {
    totalMins -= 1440;
    nextDayOffset += 1;
  }
  const next: GameWorldCalendarState = {
    ...cur,
    dayOffset: nextDayOffset,
    gameMinutesOfDay: totalMins,
    timeOfDay: deriveTimeOfDayFromMinutes(totalMins),
  };
  if (persist) {
    saveGameWorldCalendar(next);
  }
  return next;
}

export function getActiveWorldDateObject(
  state: GameWorldCalendarState = loadGameWorldCalendar()
): Date {
  const [y, m, d] = state.baseIsoDate.split('-').map((n) => parseInt(n, 10));
  return new Date(Date.UTC(y || 2026, (m || 2) - 1, (d || 19) + state.dayOffset));
}

export function getActiveWorldIsoDate(
  state: GameWorldCalendarState = loadGameWorldCalendar()
): string {
  const dt = getActiveWorldDateObject(state);
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dt.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function setWorldClockMinutes(totalMinutes: number): GameWorldCalendarState {
  const cur = loadGameWorldCalendar();
  const clampedMins = ((Math.round(totalMinutes) % 1440) + 1440) % 1440;
  const next: GameWorldCalendarState = {
    ...cur,
    gameMinutesOfDay: clampedMins,
    timeOfDay: deriveTimeOfDayFromMinutes(clampedMins),
  };
  saveGameWorldCalendar(next);
  return next;
}

export function setWorldCalendarDate(isoDateYYYYMMDD: string): GameWorldCalendarState {
  const cur = loadGameWorldCalendar();
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDateYYYYMMDD.trim());
  if (!match) return cur;
  const year = Math.max(1970, Math.min(2099, parseInt(match[1], 10)));
  const month = Math.max(1, Math.min(12, parseInt(match[2], 10)));
  const day = Math.max(1, Math.min(31, parseInt(match[3], 10)));
  const targetUtc = new Date(Date.UTC(year, month - 1, day));
  if (Number.isNaN(targetUtc.getTime())) return cur;
  const normalizedIso = `${targetUtc.getUTCFullYear()}-${String(targetUtc.getUTCMonth() + 1).padStart(2, '0')}-${String(targetUtc.getUTCDate()).padStart(2, '0')}`;
  const next: GameWorldCalendarState = {
    ...cur,
    baseIsoDate: normalizedIso,
    dayOffset: 0,
  };
  saveGameWorldCalendar(next);
  return next;
}

export function setWorldTimeOfDay(timeOfDay: WorldTimeOfDay): GameWorldCalendarState {
  const cur = loadGameWorldCalendar();
  const nextMins = timeOfDay === 'night' ? 20 * 60 + 30 : 9 * 60;
  if (cur.timeOfDay === timeOfDay) return cur;
  const next: GameWorldCalendarState = {
    ...cur,
    gameMinutesOfDay: nextMins,
    timeOfDay,
  };
  saveGameWorldCalendar(next);
  return next;
}

export function toggleWorldDayNight(): GameWorldCalendarState {
  const cur = loadGameWorldCalendar();
  return setWorldTimeOfDay(cur.timeOfDay === 'night' ? 'day' : 'night');
}

export function advanceWorldDay(days = 1): GameWorldCalendarState {
  const cur = loadGameWorldCalendar();
  const next: GameWorldCalendarState = {
    ...cur,
    dayOffset: Math.max(0, cur.dayOffset + Math.max(1, Math.floor(days))),
    gameMinutesOfDay: 8 * 60,
    timeOfDay: 'day',
  };
  saveGameWorldCalendar(next);
  return next;
}

export function unlockCityPermission(
  key: keyof CityAccessPermissions
): GameWorldCalendarState {
  const cur = loadGameWorldCalendar();
  if (cur.permissions[key]) return cur;
  const next: GameWorldCalendarState = {
    ...cur,
    permissions: {
      ...cur.permissions,
      [key]: true,
    },
  };
  saveGameWorldCalendar(next);
  return next;
}

export function markWorldMissionCompleted(missionId: string): GameWorldCalendarState {
  const cur = loadGameWorldCalendar();
  const has = cur.completedMissions.includes(missionId);
  const next: GameWorldCalendarState = {
    ...cur,
    completedMissions: has ? cur.completedMissions : [...cur.completedMissions, missionId],
    permissions: {
      ...cur.permissions,
      madrasaGardenGateUnlocked:
        missionId === 'albirr_garden_watering' || missionId === 'announcement_mission_1'
          ? true
          : cur.permissions.madrasaGardenGateUnlocked,
      skssfOfficeUnlocked:
        missionId === 'skssf_office_build'
          ? true
          : cur.permissions.skssfOfficeUnlocked,
    },
  };
  saveGameWorldCalendar(next);
  return next;
}

export interface FormattedGameDate {
  dayNumber: number;
  dateMl: string;
  weekdayMl: string;
  isFridayJumuah: boolean;
  timeOfDay: WorldTimeOfDay;
  timeLabelMl: string;
  clockText: string;
  hourFloat: number;
  badgeTextMl: string;
}

export function formatGameClock12h(gameMinutesOfDay: number): string {
  const mins = Math.floor(((gameMinutesOfDay % 1440) + 1440) % 1440);
  const h24 = Math.floor(mins / 60);
  const m = mins % 60;
  const period = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${period}`;
}

export function getFormattedGameDate(
  state: GameWorldCalendarState = loadGameWorldCalendar()
): FormattedGameDate {
  const [y, m, d] = state.baseIsoDate.split('-').map((n) => parseInt(n, 10));
  const dateObj = new Date(Date.UTC(y || 2026, (m || 2) - 1, (d || 19) + state.dayOffset));
  const weekdayIdx = dateObj.getUTCDay();
  const monthIdx = dateObj.getUTCMonth();
  const dayOfMonth = dateObj.getUTCDate();
  const weekdayMl = MALAYALAM_WEEKDAYS[weekdayIdx] || 'വ്യാഴം';
  const monthMl = MALAYALAM_MONTHS[monthIdx] || 'ഫെബ്രുവരി';
  const isFridayJumuah = weekdayIdx === 5;
  const mins = ((state.gameMinutesOfDay % 1440) + 1440) % 1440;
  const hourFloat = mins / 60;
  const clockText = formatGameClock12h(mins);
  const timeOfDay = deriveTimeOfDayFromMinutes(mins);
  const timeLabelMl =
    hourFloat >= 5.5 && hourFloat < 11.5
      ? 'രാവിലെ'
      : hourFloat >= 11.5 && hourFloat < 16.5
      ? 'ഉച്ച'
      : hourFloat >= 16.5 && hourFloat < 18.75
      ? 'വൈകുന്നേരം'
      : 'രാത്രി';
  const dateMl = `${monthMl} ${dayOfMonth}`;
  const badgeTextMl = isFridayJumuah
    ? `🕌 ജുമുഅ · ${dateMl} · ${clockText}`
    : `📅 ദിനം ${state.dayOffset + 1} · ${weekdayMl} · ${dateMl} · ${clockText}`;

  return {
    dayNumber: state.dayOffset + 1,
    dateMl,
    weekdayMl,
    isFridayJumuah,
    timeOfDay,
    timeLabelMl,
    clockText,
    hourFloat,
    badgeTextMl,
  };
}

export function subscribeGameWorldCalendar(
  cb: (state: GameWorldCalendarState) => void
): () => void {
  if (typeof window === 'undefined') return () => {};
  const handler = () => cb(loadGameWorldCalendar());
  window.addEventListener(GAME_CALENDAR_UPDATED_EVENT, handler);
  window.addEventListener('storage', handler);
  return () => {
    window.removeEventListener(GAME_CALENDAR_UPDATED_EVENT, handler);
    window.removeEventListener('storage', handler);
  };
}
