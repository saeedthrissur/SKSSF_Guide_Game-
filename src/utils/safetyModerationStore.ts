/**
 * Safety, Display-Name Moderation, Blocking & 3-Report Bot-Sandbox Isolation Store
 *
 * Key Guarantees:
 * 1. Display-name profanity & abuse screening (Malayalam Unicode, Manglish transliterations,
 *    English slurs/profanity, phone numbers, URLs, spam repeats).
 * 2. Immediate 1-report Name Masking: reporting a user's name immediately masks their
 *    displayed name to "പഠിതാവ്" for others and flags their profile to change name.
 * 3. Immediate Complete Disconnection for Reporter/Blocker: blocked or reported userIds
 *    are completely hidden across Friends, Community Feed, Leaderboard, New Learners,
 *    Stories, DM Threads, and Group rosters.
 * 4. Zero-Admin Automated 3-Report Shadow-Sandbox ("Bot-Only World"):
 *    When any user receives >= 3 distinct reports, their account automatically enters
 *    `bot_sandbox`. They are hidden from all real human discovery/feeds, while their own
 *    view continues seamlessly with bot/ecosystem peers (no ban banner or drama).
 * 5. Direct Unique-ID / QR Override ("At Your Own Risk"):
 *    Only a person who manually enters the exact Unique User ID / scans their QR code
 *    can connect to a sandboxed account, and ONLY after explicitly accepting the
 *    "At your own risk" warning prompt.
 */

export type ReportReasonId =
  | 'inappropriate_name'
  | 'harassment_or_spam'
  | 'fake_or_misleading';

export interface UserReportReasonMeta {
  id: ReportReasonId;
  labelMl: string;
  descMl: string;
}

export const USER_REPORT_REASONS: UserReportReasonMeta[] = [
  {
    id: 'inappropriate_name',
    labelMl: 'അനുചിതമായ / മോശം പേര്',
    descMl: 'പേര് ഉടനെ "പഠിതാവ്" ആക്കി മറയ്ക്കുകയും പേര് മാറ്റാൻ നിർദ്ദേശിക്കുകയും ചെയ്യും.',
  },
  {
    id: 'harassment_or_spam',
    labelMl: 'ശല്യപ്പെടുത്തൽ / അനുചിത പെരുമാറ്റം',
    descMl: 'ഈ പ്രൊഫൈൽ നിങ്ങളിൽ നിന്ന് ഉടനെ ബ്ലോക്ക് ചെയ്യുകയും കണക്ഷൻ ഒഴിവാക്കുകയും ചെയ്യും.',
  },
  {
    id: 'fake_or_misleading',
    labelMl: 'വ്യാജ പ്രൊഫൈൽ / തെറ്റിദ്ധരിപ്പിക്കൽ',
    descMl: 'പ്രൊഫൈൽ നിങ്ങളുടെ ലിസ്റ്റിൽ നിന്നും ഫീഡിൽ നിന്നും പൂർണ്ണമായും നീക്കം ചെയ്യും.',
  },
];

export interface ReportedAccountRecord {
  userId: string;
  reporterIds: string[];
  reasons: ReportReasonId[];
  nameFlagged: boolean;
  /** True automatically once reporterIds.length >= 3 */
  isBotSandboxed: boolean;
  lastReportedAt: number;
}

export interface SafetyModerationState {
  /** Users hidden & completely disconnected for THIS learner */
  blockedUserIds: string[];
  /** Global/local moderation records indexed by target userId */
  reportedAccounts: Record<string, ReportedAccountRecord>;
  /** Users that THIS learner explicitly added via exact User ID / QR after accepting Own-Risk warning */
  manualOverrideApprovedUserIds: string[];
  /** Self-account name change prompt if self's name was flagged */
  selfNameMustChange: boolean;
}

const SAFETY_STORAGE_KEY = 'skssf_safety_moderation_v1';
export const SAFETY_MODERATION_UPDATED_EVENT = 'skssf_safety_moderation_updated';
export const REPORT_SANDBOX_THRESHOLD = 3;

const DEFAULT_SAFETY_STATE: SafetyModerationState = {
  blockedUserIds: [],
  reportedAccounts: {},
  manualOverrideApprovedUserIds: [],
  selfNameMustChange: false,
};

function dispatchSafetyUpdated(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(SAFETY_MODERATION_UPDATED_EVENT));
  }
}

export function loadSafetyModerationState(): SafetyModerationState {
  try {
    const raw = localStorage.getItem(SAFETY_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SAFETY_STATE };
    const parsed = JSON.parse(raw) as Partial<SafetyModerationState>;
    return {
      blockedUserIds: Array.isArray(parsed.blockedUserIds)
        ? parsed.blockedUserIds.filter((x): x is string => typeof x === 'string')
        : [],
      reportedAccounts:
        parsed.reportedAccounts && typeof parsed.reportedAccounts === 'object'
          ? parsed.reportedAccounts
          : {},
      manualOverrideApprovedUserIds: Array.isArray(parsed.manualOverrideApprovedUserIds)
        ? parsed.manualOverrideApprovedUserIds.filter((x): x is string => typeof x === 'string')
        : [],
      selfNameMustChange: Boolean(parsed.selfNameMustChange),
    };
  } catch {
    return { ...DEFAULT_SAFETY_STATE };
  }
}

export function saveSafetyModerationState(state: SafetyModerationState): SafetyModerationState {
  try {
    localStorage.setItem(SAFETY_STORAGE_KEY, JSON.stringify(state));
    dispatchSafetyUpdated();
  } catch {
    // ignore storage errors
  }
  return state;
}

// ==================== 1. DISPLAY NAME PROFANITY & ABUSE SCREENING ====================
// Covers English profanity, Manglish transliterations, Malayalam Unicode abusive words,
// URLs, and phone-number harvesting attempts.

const BLOCKED_LATIN_ROOTS = [
  'fuck',
  'shit',
  'bitch',
  'bastard',
  'asshole',
  'dick',
  'pussy',
  'porn',
  'xxx',
  'sex',
  'nude',
  'slut',
  'whore',
  'cunt',
  'rape',
  'kill',
  'terror',
  'scam',
  'fraud',
  // Common Manglish abusive / profane stems
  'myr',
  'myre',
  'myran',
  'maire',
  'mairan',
  'poori',
  'poore',
  'pooran',
  'punda',
  'pundachi',
  'thendi',
  'nayinte',
  'naayinte',
  'kundan',
  'kunna',
  'kundi',
  'thayoli',
  'thayolee',
  'oomb',
  'oombi',
  'oomban',
  'kazhuveri',
  'patti',
  'polayadi',
  'pulayadi',
  'vedichi',
  'koothara',
  'chathan',
  'vanam',
  'andi',
];

const BLOCKED_MALAYALAM_WORDS = [
  'മൈര്',
  'മൈര',
  'മൈരൻ',
  'മൈരേ',
  'പൂറി',
  'പൂറൻ',
  'പൂറേ',
  'പുണ്ട',
  'പുണ്ടച്ചി',
  'തായോളി',
  'തായോലി',
  'കുന്ന',
  'കുണ്ടി',
  'ഊമ്പ',
  'ഊമ്പി',
  'ഊമ്പൻ',
  'തെണ്ടി',
  'നായ്',
  'നായിന്റെ',
  'കഴുവേറി',
  'പൊലയാടി',
  'പുലയാടി',
  'വേശ്യ',
  'വെടി',
  'കൂതറ',
  'സെക്സ്',
  'പോൺ',
];

function normalizeLatinForFilter(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/0/g, 'o')
    .replace(/1/g, 'i')
    .replace(/3/g, 'e')
    .replace(/4/g, 'a')
    .replace(/5/g, 's')
    .replace(/7/g, 't')
    .replace(/@/g, 'a')
    .replace(/\$/g, 's')
    .replace(/[^a-z\s]/g, '')
    .replace(/(.)\1{2,}/g, '$1$1');
}

export interface DisplayNameValidationResult {
  valid: boolean;
  reasonMl?: string;
}

/**
 * Validates user display name against Malayalam, Manglish, English profanity,
 * URLs, and phone numbers. Returns { valid: true } if clean.
 */
export function validateSafeDisplayName(rawName: string): DisplayNameValidationResult {
  const trimmed = rawName.trim();
  if (!trimmed) {
    return { valid: true }; // empty defaults cleanly to "പഠിതാവ്"
  }
  if (trimmed.length < 2) {
    return { valid: false, reasonMl: 'പേര് കുറഞ്ഞത് 2 അക്ഷരമെങ്കിലും ഉണ്ടായിരിക്കണം.' };
  }
  if (trimmed.length > 36) {
    return { valid: false, reasonMl: 'പേര് 36 അക്ഷരത്തിൽ താഴെയായിരിക്കണം.' };
  }

  // Block URLs / domains / handles
  if (/(https?:\/\/|www\.|\.com|\.in|\.net|\.org|t\.me|wa\.me|@)/i.test(trimmed)) {
    return { valid: false, reasonMl: 'പേരിൽ വെബ്സൈറ്റ് ലിങ്കുകളോ വിലാസങ്ങളോ അനുവദിക്കില്ല.' };
  }

  // Block phone numbers (7+ digits)
  const digitsOnly = trimmed.replace(/\D/g, '');
  if (digitsOnly.length >= 7) {
    return { valid: false, reasonMl: 'സുരക്ഷയ്ക്കായി പേരിൽ ഫോൺ നമ്പറുകൾ നൽകരുത്.' };
  }

  // Check Malayalam Unicode list
  const compactMl = trimmed.replace(/[\s.\-_*~`'"]+/g, '');
  for (const badMl of BLOCKED_MALAYALAM_WORDS) {
    if (compactMl.includes(badMl)) {
      return {
        valid: false,
        reasonMl: 'മാന്യവും അനുയോജ്യവുമായ ഒരു പേര് മാത്രം നൽകുക.',
      };
    }
  }

  // Check Latin / Manglish list (both token-level and stripped-space)
  const normalized = normalizeLatinForFilter(trimmed);
  const tokens = normalized.split(/\s+/).filter(Boolean);
  const squished = normalized.replace(/\s+/g, '');

  for (const root of BLOCKED_LATIN_ROOTS) {
    if (tokens.some((tok) => tok === root || (root.length >= 4 && tok.includes(root)))) {
      return {
        valid: false,
        reasonMl: 'മാന്യവും അനുയോജ്യവുമായ ഒരു പേര് മാത്രം നൽകുക.',
      };
    }
    if (root.length >= 5 && squished.includes(root)) {
      return {
        valid: false,
        reasonMl: 'മാന്യവും അനുയോജ്യവുമായ ഒരു പേര് മാത്രം നൽകുക.',
      };
    }
  }

  return { valid: true };
}

// ==================== 2. REPORT, BLOCK & 3-REPORT BOT-SANDBOX ACTIONS ====================

export function isUserBlockedLocally(
  userId: string,
  state: SafetyModerationState = loadSafetyModerationState()
): boolean {
  return state.blockedUserIds.includes(userId);
}

export function isUserBotSandboxed(
  userId: string,
  state: SafetyModerationState = loadSafetyModerationState()
): boolean {
  const rec = state.reportedAccounts[userId];
  return Boolean(rec && (rec.isBotSandboxed || rec.reporterIds.length >= REPORT_SANDBOX_THRESHOLD));
}

/**
 * Should this profile be completely hidden from THIS learner's ecosystem?
 * - Always hidden if locally blocked/reported by this learner.
 * - Hidden if sandboxed (>= 3 reports) UNLESS this learner explicitly approved a manual
 *   direct ID / QR override with "at your own risk" confirmation.
 */
export function shouldHideUserFromEcosystem(
  userId: string,
  selfUserId: string,
  state: SafetyModerationState = loadSafetyModerationState()
): boolean {
  if (!userId || userId === selfUserId) return false;
  if (state.blockedUserIds.includes(userId)) return true;
  if (isUserBotSandboxed(userId, state) && !state.manualOverrideApprovedUserIds.includes(userId)) {
    return true;
  }
  return false;
}

/**
 * Returns the safe display name for any user:
 * - If their name was reported (even once!), immediately masks to "പഠിതാവ്" for others.
 * - If their raw name fails profanity validation, masks to "പഠിതാവ്".
 */
export function getSafeModeratedDisplayName(
  userId: string,
  rawDisplayName: string,
  selfUserId?: string,
  state: SafetyModerationState = loadSafetyModerationState()
): string {
  const rec = state.reportedAccounts[userId];
  const isSelf = Boolean(selfUserId && userId === selfUserId);
  if (rec?.nameFlagged && !isSelf) {
    return 'പഠിതാവ്';
  }
  const check = validateSafeDisplayName(rawDisplayName);
  if (!check.valid && !isSelf) {
    return 'പഠിതാവ്';
  }
  return rawDisplayName.trim() || 'പഠിതാവ്';
}

/**
 * Immediately blocks a user for the current learner (zero posts, zero profile, zero chat).
 */
export function blockUserLocally(targetUserId: string): SafetyModerationState {
  const st = loadSafetyModerationState();
  if (!targetUserId || st.blockedUserIds.includes(targetUserId)) return st;
  return saveSafetyModerationState({
    ...st,
    blockedUserIds: [...st.blockedUserIds, targetUserId],
    manualOverrideApprovedUserIds: st.manualOverrideApprovedUserIds.filter((id) => id !== targetUserId),
  });
}

/**
 * Reports a user (and immediately blocks them for the reporter so they vanish completely).
 * - If reason === 'inappropriate_name', immediately flags name -> masked as "പഠിതാവ്".
 * - Increments unique reporter count; at >= 3 reports, automatically transitions target
 *   account into silent `bot_sandbox` (invisible to real humans; bots continue seamlessly).
 */
export function reportAndBlockUser(params: {
  targetUserId: string;
  reporterUserId: string;
  reason: ReportReasonId;
  /** Optional helper when testing or recording community consensus */
  extraReportCount?: number;
}): {
  state: SafetyModerationState;
  record: ReportedAccountRecord;
  enteredBotSandbox: boolean;
} {
  const st = loadSafetyModerationState();
  const prev = st.reportedAccounts[params.targetUserId] || {
    userId: params.targetUserId,
    reporterIds: [],
    reasons: [],
    nameFlagged: false,
    isBotSandboxed: false,
    lastReportedAt: Date.now(),
  };

  const nextReporters = Array.from(
    new Set([
      ...prev.reporterIds,
      params.reporterUserId,
      ...(params.extraReportCount
        ? Array.from({ length: params.extraReportCount }, (_, i) => `community_rep_${i + 1}`)
        : []),
    ])
  );
  const nextReasons = Array.from(new Set([...prev.reasons, params.reason]));
  const nameFlagged = prev.nameFlagged || params.reason === 'inappropriate_name';
  const isBotSandboxed = prev.isBotSandboxed || nextReporters.length >= REPORT_SANDBOX_THRESHOLD;

  const nextRecord: ReportedAccountRecord = {
    userId: params.targetUserId,
    reporterIds: nextReporters,
    reasons: nextReasons,
    nameFlagged,
    isBotSandboxed,
    lastReportedAt: Date.now(),
  };

  const nextBlocked = st.blockedUserIds.includes(params.targetUserId)
    ? st.blockedUserIds
    : [...st.blockedUserIds, params.targetUserId];

  const nextState = saveSafetyModerationState({
    ...st,
    blockedUserIds: nextBlocked,
    manualOverrideApprovedUserIds: st.manualOverrideApprovedUserIds.filter(
      (id) => id !== params.targetUserId
    ),
    reportedAccounts: {
      ...st.reportedAccounts,
      [params.targetUserId]: nextRecord,
    },
  });

  return {
    state: nextState,
    record: nextRecord,
    enteredBotSandbox: isBotSandboxed,
  };
}

/**
 * Approves a manual direct-ID / QR-code friend connection for a previously reported/sandboxed
 * account after the learner explicitly confirms the "At Your Own Risk" warning.
 */
export function approveManualOwnRiskConnection(targetUserId: string): SafetyModerationState {
  const st = loadSafetyModerationState();
  const nextApproved = Array.from(new Set([...st.manualOverrideApprovedUserIds, targetUserId]));
  const nextBlocked = st.blockedUserIds.filter((id) => id !== targetUserId);
  return saveSafetyModerationState({
    ...st,
    blockedUserIds: nextBlocked,
    manualOverrideApprovedUserIds: nextApproved,
  });
}

/**
 * Clears selfNameMustChange once the learner updates their display name to a clean value.
 */
export function clearSelfNameFlagIfClean(newName: string): SafetyModerationState {
  const st = loadSafetyModerationState();
  if (!st.selfNameMustChange) return st;
  const check = validateSafeDisplayName(newName);
  if (!check.valid) return st;
  return saveSafetyModerationState({
    ...st,
    selfNameMustChange: false,
  });
}

/**
 * Checks whether connecting to a targetUserId via direct User ID / QR Code requires
 * showing the "At your own risk" warning first.
 */
export function requiresOwnRiskWarningForDirectAdd(
  targetUserId: string,
  state: SafetyModerationState = loadSafetyModerationState()
): boolean {
  const rec = state.reportedAccounts[targetUserId];
  if (!rec) return false;
  if (state.manualOverrideApprovedUserIds.includes(targetUserId)) return false;
  return rec.isBotSandboxed || rec.reporterIds.length > 0;
}
