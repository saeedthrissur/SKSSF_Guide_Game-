/**
 * Canonical IST (Asia/Kolkata, UTC+05:30) Malayalam Date & Time Formatter
 * + Post-Launch Epoch Guard (2026-12-01).
 *
 * Guarantees:
 * - Midnight streak & daily check-in keys always align to Kerala IST (UTC+05:30),
 *   never drifting across UTC boundaries or device timezone edge cases.
 * - No feed post, peer join date, or study group date ever shows pre-2026-12-01 dates.
 * - Single clean Facebook-style Malayalam relative timestamp per post/comment.
 */

export const APP_LAUNCH_EPOCH_ISO = '2026-12-01';
export const APP_LAUNCH_EPOCH_MS = Date.parse('2026-12-01T00:00:00+05:30');
const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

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

const MALAYALAM_MONTHS_SHORT = [
  'ജനു',
  'ഫെബ്രു',
  'മാർച്ച്',
  'ഏപ്രിൽ',
  'മെയ്',
  'ജൂൺ',
  'ജൂലൈ',
  'ഓഗ',
  'സെപ്റ്റം',
  'ഒക്ടോ',
  'നവം',
  'ഡിസം',
] as const;

interface IstDateParts {
  year: number;
  month: number; // 1..12
  day: number; // 1..31
  hour: number; // 0..23
  minute: number; // 0..59
}

function getIstParts(ts: number): IstDateParts {
  const safeTs = Number.isFinite(ts) ? ts : Date.now();
  // Shift by fixed +05:30 (India has no DST) and read UTC components for 100% deterministic IST everywhere
  const shifted = new Date(safeTs + IST_OFFSET_MS);
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth() + 1,
    day: shifted.getUTCDate(),
    hour: shifted.getUTCHours(),
    minute: shifted.getUTCMinutes(),
  };
}

/** Clamps any timestamp strictly into [2026-12-01 00:00 IST, max(now, epoch)] */
export function clampToPostLaunchTimestamp(ts: number, now = Date.now()): number {
  const floor = APP_LAUNCH_EPOCH_MS;
  const ceiling = Math.max(floor, Number.isFinite(now) ? now : floor);
  if (!Number.isFinite(ts) || ts < floor) {
    const span = Math.max(60_000, ceiling - floor);
    const seed = Math.abs(Math.trunc(ts || 1)) % span;
    return Math.min(ceiling, floor + seed);
  }
  return Math.min(ceiling, ts);
}

/** Returns canonical IST YYYY-MM-DD key (used for streaks, daily check-ins, and backup filenames) */
export function getIstDateKey(ts: number = Date.now()): string {
  const { year, month, day } = getIstParts(ts);
  const mm = String(month).padStart(2, '0');
  const dd = String(day).padStart(2, '0');
  return `${year}-${mm}-${dd}`;
}

/** Returns canonical IST YYYY-MM-DD key for yesterday */
export function getIstYesterdayDateKey(ts: number = Date.now()): string {
  return getIstDateKey(ts - DAY_MS);
}

/** Returns whole calendar days between two YYYY-MM-DD keys (positive if dateKeyB > dateKeyA) */
export function getIstDaysBetween(dateKeyA: string, dateKeyB: string): number {
  const matchA = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKeyA.trim());
  const matchB = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKeyB.trim());
  if (!matchA || !matchB) return 0;
  const utcA = Date.UTC(Number(matchA[1]), Number(matchA[2]) - 1, Number(matchA[3]));
  const utcB = Date.UTC(Number(matchB[1]), Number(matchB[2]) - 1, Number(matchB[3]));
  return Math.round((utcB - utcA) / DAY_MS);
}

/** Formats an IST date in pure Malayalam (e.g., "2026 ഡിസംബർ 2" or "ഡിസം 2") */
export function formatMalayalamDate(
  ts: number,
  options?: { shortMonth?: boolean; includeYear?: boolean; enforcePostLaunch?: boolean }
): string {
  const safeTs = options?.enforcePostLaunch === false ? ts : clampToPostLaunchTimestamp(ts);
  const { year, month, day } = getIstParts(safeTs);
  const monthLabel = options?.shortMonth
    ? MALAYALAM_MONTHS_SHORT[month - 1]
    : MALAYALAM_MONTHS[month - 1];
  if (options?.includeYear === false) {
    return `${monthLabel} ${day}`;
  }
  return `${year} ${monthLabel} ${day}`;
}

/** Formats an IST clock time in pure Malayalam (e.g., "രാവിലെ 9:30", "രാത്രി 8:15") */
export function formatMalayalamTime(ts: number): string {
  const { hour, minute } = getIstParts(ts);
  const period =
    hour < 5
      ? 'പുലർച്ചെ'
      : hour < 12
        ? 'രാവിലെ'
        : hour < 16
          ? 'ഉച്ചയ്ക്ക്'
          : hour < 19
            ? 'വൈകുന്നേരം'
            : 'രാത്രി';
  const hour12 = hour % 12 === 0 ? 12 : hour % 12;
  const mm = String(minute).padStart(2, '0');
  return `${period} ${hour12}:${mm}`;
}

/**
 * Returns deterministic ISO Monday-start IST week key (e.g., "2026-W49")
 * using ISO-8601 week-year rules so year boundaries (e.g., Dec 28 -> Jan 3)
 * never split a single Monday-Sunday cooperative Study Group week in two.
 */
export function getIstMondayWeekKey(ts: number = Date.now()): string {
  const safeTs = clampToPostLaunchTimestamp(ts);
  const { year, month, day } = getIstParts(safeTs);
  const d = new Date(Date.UTC(year, month - 1, day));
  // Shift to nearest Thursday (ISO week-date algorithm)
  const dayNum = d.getUTCDay() || 7; // Mon=1 .. Sun=7
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const isoYear = d.getUTCFullYear();
  const yearStart = new Date(Date.UTC(isoYear, 0, 1));
  const weekNo = Math.ceil(((d.getTime() - yearStart.getTime()) / DAY_MS + 1) / 7);
  return `${isoYear}-W${String(weekNo).padStart(2, '0')}`;
}

/**
 * Single clean Facebook-style relative Malayalam timestamp for Community Feed posts & comments.
 * Examples: "ഇപ്പോൾ", "5 മിനിറ്റ് മുൻപ്", "2 മണിക്കൂർ മുൻപ്", "ഇന്നലെ", "3 ദിവസം മുൻപ്", "ഡിസം 2".
 */
export function formatMalayalamRelativeTime(
  ts: number,
  now: number = Date.now(),
  enforcePostLaunch = true
): string {
  const safeNow = Math.max(APP_LAUNCH_EPOCH_MS, Number.isFinite(now) ? now : Date.now());
  const safeTs = enforcePostLaunch ? clampToPostLaunchTimestamp(ts, safeNow) : ts;
  const diffMs = Math.max(0, safeNow - safeTs);
  const diffSec = Math.floor(diffMs / 1000);

  if (diffSec < 60) return 'ഇപ്പോൾ';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} മിനിറ്റ് മുൻപ്`;

  const dayDiff = getIstDaysBetween(getIstDateKey(safeTs), getIstDateKey(safeNow));
  const diffHr = Math.floor(diffMin / 60);
  if (dayDiff === 0 && diffHr < 24) return `${diffHr} മണിക്കൂർ മുൻപ്`;
  if (dayDiff <= 1) return 'ഇന്നലെ';
  if (dayDiff < 7) return `${dayDiff} ദിവസം മുൻപ്`;

  const nowParts = getIstParts(safeNow);
  const tsParts = getIstParts(safeTs);
  return formatMalayalamDate(safeTs, {
    shortMonth: true,
    includeYear: nowParts.year !== tsParts.year,
    enforcePostLaunch,
  });
}

/** Alias explicitly intended for single-timestamp feed post headers */
export function formatSingleFeedTimestamp(ts: number, now: number = Date.now()): string {
  return formatMalayalamRelativeTime(ts, now, true);
}

