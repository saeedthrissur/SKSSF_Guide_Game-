/**
 * In-Game Mahallu Calendar, Day/Night World Clock & City Access Permissions
 * Persists the player's living Kerala Mahallu date (with special Friday Jumu'ah detection),
 * Day/Night lighting mode, unlocked permission-gated buildings, and completed city missions.
 */

export type WorldTimeOfDay = 'day' | 'night';

export interface CityAccessPermissions {
  madrasaGardenGateUnlocked: boolean;
  skssfOfficeUnlocked: boolean;
  libraryUnlocked: boolean;
  masjidUsthadRoomUnlocked: boolean;
}

export interface GameWorldCalendarState {
  /** Number of in-game days elapsed since Day 1 (Day 0 = Thursday so Day 1 is Friday Jumu'ah!) */
  dayOffset: number;
  /** Real epoch baseline for human-readable Malayalam calendar formatting */
  baseIsoDate: string;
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

function defaultCalendarState(): GameWorldCalendarState {
  // Start on a Thursday (2026-02-19 = SKSSF Foundation Day!) so advancing 1 day lands on Friday Jumu'ah
  return {
    dayOffset: 0,
    baseIsoDate: '2026-02-19',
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
    return {
      dayOffset: typeof parsed.dayOffset === 'number' && Number.isFinite(parsed.dayOffset)
        ? Math.max(0, Math.floor(parsed.dayOffset))
        : def.dayOffset,
      baseIsoDate: typeof parsed.baseIsoDate === 'string' && parsed.baseIsoDate.length >= 10
        ? parsed.baseIsoDate
        : def.baseIsoDate,
      timeOfDay: parsed.timeOfDay === 'night' ? 'night' : 'day',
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

export function toggleWorldDayNight(): GameWorldCalendarState {
  const cur = loadGameWorldCalendar();
  const next: GameWorldCalendarState = {
    ...cur,
    timeOfDay: cur.timeOfDay === 'day' ? 'night' : 'day',
  };
  saveGameWorldCalendar(next);
  return next;
}

export function setWorldTimeOfDay(timeOfDay: WorldTimeOfDay): GameWorldCalendarState {
  const cur = loadGameWorldCalendar();
  if (cur.timeOfDay === timeOfDay) return cur;
  const next: GameWorldCalendarState = { ...cur, timeOfDay };
  saveGameWorldCalendar(next);
  return next;
}

export function advanceWorldDay(days = 1): GameWorldCalendarState {
  const cur = loadGameWorldCalendar();
  const next: GameWorldCalendarState = {
    ...cur,
    dayOffset: Math.max(0, cur.dayOffset + Math.max(1, Math.floor(days))),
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
        missionId === 'albirr_garden_watering'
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
  badgeTextMl: string;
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
  const timeLabelMl = state.timeOfDay === 'night' ? 'രാത്രി' : 'പകൽ';
  const dateMl = `${monthMl} ${dayOfMonth}`;
  const badgeTextMl = isFridayJumuah
    ? `🕌 ജുമുഅ ദിനം · വെള്ളി · ${dateMl}`
    : `📅 ദിവസം ${state.dayOffset + 1} · ${weekdayMl} · ${dateMl}`;

  return {
    dayNumber: state.dayOffset + 1,
    dateMl,
    weekdayMl,
    isFridayJumuah,
    timeOfDay: state.timeOfDay,
    timeLabelMl,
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
