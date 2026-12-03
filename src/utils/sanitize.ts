/**
 * Shared text sanitization & anti-bullying / child-safety utilities for player profile fields,
 * @handles, certificates, photo badges, 2-player duel nicknames, greeting cards, and share links.
 * Prevents URL/spam injection, profanity/harassment/mockery, control characters, and layout breaking.
 */

const URL_PATTERN =
  /(?:https?:\/\/|www\.|wa\.me\/|t\.me\/|bit\.ly\/|tinyurl\.com\/)[^\s]*/gi;
const DOMAIN_LIKE_PATTERN =
  /\b[a-z0-9-]{2,}\.(?:com|in|org|net|io|co|xyz|info|me|ly|app|site|online|shop|click)\b/gi;
const PHONE_SPAM_PATTERN = /(?:\+?\d[\s-]?){10,15}/g;
// Strip invisible control/direction/BOM characters WITHOUT stripping valid Malayalam chillu ZWJ (\u200D) / ZWNJ (\u200C)
const CONTROL_CHARS_PATTERN = /[\u0000-\u001F\u007F-\u009F\u200B\u200E\u200F\u202A-\u202E\uFEFF]/g;

// Explicit allowlist of common genuine Kerala/Islamic names so blocklist tokens never trigger false positives
const PROTECTED_GENUINE_NAMES = new Set([
  'അൻസാർ',
  'അഷ്റഫ്',
  'ഷാഫി',
  'നസീർ',
  'മൻസൂർ',
  'സഈദ്',
  'ഫാത്തിമ',
  'ആയിഷ',
  'മുഹമ്മദ്',
  'അബ്ദുറഹ്മാൻ',
  'അൻവർ',
  'അർഷാദ്',
  'ഷഫീഖ്',
  'നൗഷാദ്',
  'റഷീദ്',
  'അസ്‌ലം',
  'അസ്ലം',
  'ഷമീർ',
  'അനസ്',
  'നബീൽ',
  'ansar',
  'ashraf',
  'shafi',
  'naseer',
  'mansoor',
  'saeed',
  'fathima',
  'ayisha',
  'muhammad',
  'abdurahman',
  'anwar',
  'arshad',
  'shafeeq',
  'noushad',
  'rasheed',
  'aslam',
  'shameer',
  'anas',
  'nabeel',
]);

// Respectful anti-bullying, anti-profanity & anti-spam filter (keeps genuine Malayalam/English names intact)
const BLOCKED_SPAM_AND_ABUSE_WORDS = [
  'casino',
  'betting',
  'lottery',
  'xxx',
  'porn',
  'viagra',
  'crypto giveaway',
  'free money',
  'fuck',
  'shit',
  'bitch',
  'bastard',
  'asshole',
  'idiot',
  'stupid',
  'loser',
  'moron',
  'shut up',
  'kill yourself',
  'hate you',
  'scam',
  'hacked',
  'thendi',
  'patti',
  'myre',
  'poda',
  'podi',
  'തെണ്ടി',
  'മണ്ടൻ',
  'പട്ടി',
  'നാറി',
  'കള്ളൻ',
  'വിഡ്ഢി',
];

function buildWordBoundaryRegex(word: string, global = false): RegExp {
  const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  // Strict Unicode word-boundary check across both Latin and Malayalam scripts
  return new RegExp(`(^|[^\\p{L}\\p{N}])(${escaped})(?=$|[^\\p{L}\\p{N}])`, global ? 'giu' : 'iu');
}

/**
 * Strips invisible control spam & excessive ZWJ/ZWNJ floods while preserving
 * legitimate single Malayalam chillu joiners next to Malayalam letters.
 */
export function stripInvisibleAndCollapseWhitespace(raw: string): string {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(CONTROL_CHARS_PATTERN, '')
    // Collapse repeated ZWJ/ZWNJ floods to a single char
    .replace(/([\u200C\u200D])\1+/g, '$1')
    // Remove stray ZWJ/ZWNJ that are not adjacent to a Malayalam character
    .replace(/(?<![\u0D00-\u0D7F])[\u200C\u200D]+(?![\u0D00-\u0D7F])/g, '')
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/\s{2,}/g, ' ');
}

/** Strips external URLs, bare domains, and 10+ digit phone numbers from community text */
export function stripExternalUrlsAndPhones(raw: string): string {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(URL_PATTERN, '')
    .replace(DOMAIN_LIKE_PATTERN, '')
    .replace(PHONE_SPAM_PATTERN, '');
}

export function containsAbusiveLanguage(raw: string): boolean {
  if (typeof raw !== 'string' || !raw.trim()) return false;
  const normalized = stripInvisibleAndCollapseWhitespace(raw).trim().toLowerCase();
  if (!normalized) return false;
  if (PROTECTED_GENUINE_NAMES.has(normalized)) return false;

  // Check per whitespace token so protected multi-word Kerala names never false-trigger
  const remainingTokens = normalized
    .split(/\s+/)
    .filter((tok) => tok && !PROTECTED_GENUINE_NAMES.has(tok));
  if (remainingTokens.length === 0) return false;
  const checkStr = remainingTokens.join(' ');

  return BLOCKED_SPAM_AND_ABUSE_WORDS.some((word) => buildWordBoundaryRegex(word, false).test(checkStr));
}

export function sanitizePlayerText(raw: string, maxLen = 40): string {
  if (typeof raw !== 'string') return '';
  let clean = stripExternalUrlsAndPhones(stripInvisibleAndCollapseWhitespace(raw)).replace(
    /[<>`{}|\\^~]/g,
    ''
  );

  // Protect explicitly allowlisted genuine Kerala names from accidental replacement
  const trimmedLower = clean.trim().toLowerCase();
  if (!PROTECTED_GENUINE_NAMES.has(trimmedLower)) {
    for (const word of BLOCKED_SPAM_AND_ABUSE_WORDS) {
      clean = clean.replace(buildWordBoundaryRegex(word, true), '$1');
    }
  }

  return clean.replace(/\s{2,}/g, ' ').slice(0, maxLen);
}

export function sanitizeFinalPlayerText(raw: string, maxLen = 40): string {
  return sanitizePlayerText(raw, maxLen).trim();
}
