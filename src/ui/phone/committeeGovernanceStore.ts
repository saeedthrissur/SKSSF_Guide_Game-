/**
 * Consistent 6-Tier Committee Governance Registry (Step 6)
 *
 * Enforces strictly consistent office-bearer names across all 6 tiers:
 *   1. Unit (യൂണിറ്റ്)
 *   2. Mekhala (മേഖല)
 *   3. District (ജില്ല)
 *   4. State (സംസ്ഥാനം)
 *   5. National (ദേശീയം)
 *   6. Global / SIC (ഗ്ലോബൽ / SIC)
 *
 * Titles use full Arabic tashkeel:
 *   - അമീർ (أَمِيرْ) — President / Leader
 *   - അമീൻ (أَمِينْ) — General Secretary
 *   - ഹഫീള് (حَفِيظْ) — Treasurer
 *
 * Supports official resignation/handover audit logging, 360° meeting-hall session minutes
 * (Attendance, Discussions, Activity/Annual Report, Income & Expenditure വരവ്-ചെലവ് കണക്ക്),
 * guided 1-tap etiquette replies, and Player promotions across the 6 tiers.
 */

import type {
  CommitteeHandoverLog,
  CommitteeMeetingMinutes,
  CommitteeOfficeBearers,
  CommitteeTierId,
  PhoneChatMessage,
  PhoneChatThread,
} from './phoneTypes';

const GOV_STORAGE_KEY = 'skssf_committee_governance_v1';

export interface CommitteeTierMeta {
  id: CommitteeTierId;
  order: number;
  titleMl: string;
  shortMl: string;
  badgeColor: string;
  hallLocationMl: string;
  meetingTopicsMl: string[];
  activityTemplatesMl: string[];
  membersPoolMl: string[];
}

export const COMMITTEE_TIERS: readonly CommitteeTierMeta[] = [
  {
    id: 'unit',
    order: 1,
    titleMl: 'യൂണിറ്റ് കമ്മിറ്റി — മലബാർ മഹല്ല്',
    shortMl: 'യൂണിറ്റ്',
    badgeColor: '#10b981',
    hallLocationMl: 'മഹല്ല് യൂണിറ്റ് ഓഫീസ് ഹാൾ',
    meetingTopicsMl: [
      'മഹല്ല് വായനശാല പുസ്തക വിതരണവും വാരാന്ത്യ പഠന കൂട്ടായ്മയും',
      'അൽബിർ പ്രീ-സ്കൂൾ പൂന്തോട്ട പരിപാലനവും ശുചീകരണ ഡ്രൈവും',
      'സഹചാരി പല്ലിയേറ്റീവ് ഹോം കെയർ സേവന ഏകോപനം',
    ],
    activityTemplatesMl: [
      'കഴിഞ്ഞ മാസം 4 വാരാന്ത്യ പഠന കൂട്ടായ്മകളും 12 ഭവന സന്ദർശനങ്ങളും മഹല്ല് ശുചീകരണവും വിജയകരമായി പൂർത്തിയാക്കി.',
      'യൂണിറ്റ് പരിധിയിലെ മുഴുവൻ പഠിതാക്കൾക്കും സൗജന്യ പുസ്തകങ്ങളും മെഡിക്കൽ സഹായ കിറ്റുകളും എത്തിച്ചു.',
    ],
    membersPoolMl: ['സൽമാൻ മലബാർ', 'റാഷിദ് പൊന്മല', 'ഇർഫാൻ കുന്നുമ്മൽ', 'അനസ് താഴത്തങ്ങാടി', 'നിസാം മഹല്ല്'],
  },
  {
    id: 'mekhala',
    order: 2,
    titleMl: 'മേഖലാ കമ്മിറ്റി — മലബാർ മേഖല',
    shortMl: 'മേഖല',
    badgeColor: '#0ea5e9',
    hallLocationMl: 'മേഖലാ കമ്മിറ്റി ഹാൾ',
    meetingTopicsMl: [
      '12 യൂണിറ്റുകളുടെ പ്രവർത്തന അവലോകനവും സംയുക്ത പഠന ക്യാമ്പും',
      'വിഖായ സന്നദ്ധസേവന ടീം ദുരന്തനിവാരണ പരിശീലനം',
      'റിലീഫ് ആൻഡ് സഹചാരി ഫണ്ട് സമാഹരണ വിതരണ ക്രമീകരണം',
    ],
    activityTemplatesMl: [
      'മേഖലയ്ക്ക് കീഴിലെ 12 യൂണിറ്റുകളിലും വാർഷിക പ്രവർത്തന വിലയിരുത്തലും വിഖായ സേവന ക്യാമ്പും സംഘടിപ്പിച്ചു.',
      'മേഖലാ പഠന കൂട്ടായ്മ സംഗമത്തിൽ 240 പഠിതാക്കൾ പങ്കെടുത്തു, മികച്ച യൂണിറ്റുകൾക്ക് പ്രശംസാപത്രം നൽകി.',
    ],
    membersPoolMl: ['ഹക്കീം മേലങ്ങാടി', 'ഫൈസൽ വടക്കേ അങ്ങാടി', 'ഷഫീഖ് പുഴക്കര', 'മുബഷിർ സെൻട്രൽ'],
  },
  {
    id: 'district',
    order: 3,
    titleMl: 'ജില്ലാ കമ്മിറ്റി — മലബാർ ജില്ല',
    shortMl: 'ജില്ല',
    badgeColor: '#6366f1',
    hallLocationMl: 'SKSSF ജില്ലാ ഓഫീസ് ഹാൾ',
    meetingTopicsMl: [
      'ജില്ലാ തല ഇസ്‌ലാമിക ചരിത്ര സെമിനാറും കൈരളി സാംസ്കാരിക യാത്രയും',
      'സഹചാരി ആംബുലൻസ് & മെഡിക്കൽ എയ്ഡ് സെന്റർ നവീകരണം',
      'വിദ്യാഭ്യാസ സ്കോളർഷിപ്പ് വിതരണവും കരിയർ ഗൈഡൻസും',
    ],
    activityTemplatesMl: [
      'ജില്ലാ കമ്മിറ്റിയുടെ കീഴിൽ 48 വിദ്യാർത്ഥികൾക്ക് ഉന്നതവിദ്യാഭ്യാസ സ്കോളർഷിപ്പും 3 സഹചാരി സേവന കേന്ദ്രങ്ങളും പ്രവർത്തിച്ചു.',
      'മലബാർ ജില്ലാ വാർഷിക റിപ്പോർട്ട് അവതരിപ്പിച്ച് സമ്പൂർണ്ണ ഡിജിറ്റൽ കണക്ക് രജിസ്റ്റർ അംഗീകരിച്ചു.',
    ],
    membersPoolMl: ['അബ്ദുറഹ്മാൻ ഹുദവി', 'ജാഫർ മലബാർ', 'നൗഷാദ് ടൗൺ', 'ശരീഫ് ഇൻഡസ്ട്രിയൽ'],
  },
  {
    id: 'state',
    order: 4,
    titleMl: 'സംസ്ഥാന കമ്മിറ്റി — കൈരളി സംസ്ഥാനം',
    shortMl: 'സംസ്ഥാനം',
    badgeColor: '#8b5cf6',
    hallLocationMl: 'സംസ്ഥാന കമ്മിറ്റി ഓഡിറ്റോറിയം',
    meetingTopicsMl: [
      'സംസ്ഥാന തല വാർഷിക സമ്മേളനവും പ്രമേയ അവതരണവും',
      'സഹചാരി മെഗാ റിലീഫ് പദ്ധതി — 14 ജില്ലാ ഏകോപനം',
      'ട്രെൻഡ് കരിയർ & സിവിൽ സർവീസ് പരിശീലന വിപുലീകരണം',
    ],
    activityTemplatesMl: [
      'കൈരളി സംസ്ഥാനത്തുടനീളം സഹചാരി റിലീഫ് പദ്ധതിയിലൂടെ ആയിരത്തിലേറെ കുടുംബങ്ങൾക്ക് ചികിത്സാ സഹായം എത്തിച്ചു.',
      'വാർഷിക പ്രവർത്തന റിപ്പോർട്ടും ഓഡിറ്റ് ചെയ്ത വരവ്-ചെലവ് കണക്കും ഏകകണ്ഠമായി പാസാക്കി.',
    ],
    membersPoolMl: ['സയ്യിദ് ഹമീദലി ശിഹാബ്', 'ഉമർ ഫൈസി', 'അബ്ദുൽ ഖാദർ ദാരിമി', 'റഫീഖ് കൈരളി'],
  },
  {
    id: 'national',
    order: 5,
    titleMl: 'ദേശീയ കമ്മിറ്റി — ഇന്ത്യൻ നാഷണൽ',
    shortMl: 'ദേശീയം',
    badgeColor: '#d97706',
    hallLocationMl: 'നാഷണൽ കമ്മിറ്റി കോൺഫറൻസ് ഹാൾ',
    meetingTopicsMl: [
      'ഇതര സംസ്ഥാനങ്ങളിലെ മദ്രസ-വിദ്യാഭ്യാസ വികസന പദ്ധതികൾ',
      'ദേശീയ യുവജന സൗഹൃദ സംഗമവും സമാധാന സന്ദേശ യാത്രയും',
      'ദേശീയ ദുരന്തനിവാരണ വിഖായ ശൃംഖല ശക്തിപ്പെടുത്തൽ',
    ],
    activityTemplatesMl: [
      'ദേശീയ തലത്തിൽ 9 സംസ്ഥാനങ്ങളിൽ വിദ്യാഭ്യാസ സഹായ കേന്ദ്രങ്ങളും സൗജന്യ ലൈബ്രറികളും ആരംഭിച്ചു.',
      'നാഷണൽ വാർഷിക സംഗമ റിപ്പോർട്ടും ബജറ്റ് അവലോകനവും വിജയകരമായി പൂർത്തിയായി.',
    ],
    membersPoolMl: ['മുഹമ്മദ് സാദിഖ് നദ്‌വി', 'അഷ്റഫ് ഡെക്കാൻ', 'താരിഖ് ഗംഗാവാലി', 'നജീബ് തമിഴകം'],
  },
  {
    id: 'global_sic',
    order: 6,
    titleMl: 'ഗ്ലോബൽ / SIC കമ്മിറ്റി',
    shortMl: 'ഗ്ലോബൽ / SIC',
    badgeColor: '#059669',
    hallLocationMl: 'ഗ്ലോബൽ SIC കോൺഫറൻസ് സെന്റർ (دُبَيْ)',
    meetingTopicsMl: [
      'പ്രവാസി സഹോദരങ്ങൾക്കുള്ള ക്ഷേമ പദ്ധതികളും നിയമ-ആരോഗ്യ സഹായവും',
      'അന്താരാഷ്ട്ര പഠന കൂട്ടായ്മയും ഭാഷാ-വിജ്ഞാന പ്രചാരണവും',
      'നാട്ടിലെ സഹചാരി-വിദ്യാഭ്യാസ പദ്ധതികളിലേക്കുള്ള ഗ്ലോബൽ സഹകരണം',
    ],
    activityTemplatesMl: [
      'ദുബായ് (دُبَيْ) ഉൾപ്പെടെയുള്ള പ്രവാസി കേന്ദ്രങ്ങളിൽ ക്ഷേമ സഹായ ഡെസ്കുകളും വാർഷിക കുടുംബ സംഗമവും നടത്തി.',
      'ഗ്ലോബൽ SIC വാർഷിക പ്രവർത്തന-സാമ്പത്തിക റിപ്പോർട്ട് സുതാര്യമായി അവതരിപ്പിച്ച് അംഗീകരിച്ചു.',
    ],
    membersPoolMl: ['ഇബ്രാഹിം അൽ-മലബാരി', 'സൈനുദ്ദീൻ പ്രവാസി', 'കബീർ ദുബായ്', 'മുസ്തഫ ഗൾഫ്'],
  },
];

export interface CommitteeGovernanceState {
  bearersByTier: Record<CommitteeTierId, CommitteeOfficeBearers>;
  meetingCountByTier: Record<CommitteeTierId, number>;
  playerTierIndex: number; // 0 = Unit .. 5 = Global/SIC
  playerRoleTitleMl: string;
  handoverHistory: CommitteeHandoverLog[];
  completedMeetingsTotal: number;
}

const DEFAULT_BEARERS: Record<CommitteeTierId, CommitteeOfficeBearers> = {
  unit: {
    ameerMl: 'മുഹമ്മദ് അമീൻ ഫൈസി',
    ameenMl: 'അബ്ദുൽ ബാസിത് മലബാർ',
    hafeezMl: 'യൂനുസ് കുന്നുമ്മൽ',
    appointedAtIso: '2026-01-01',
  },
  mekhala: {
    ameerMl: 'അബ്ദുൽ റസാഖ് ദാരിമി',
    ameenMl: 'ഷബീർ മേലങ്ങാടി',
    hafeezMl: 'ലത്തീഫ് താഴത്തങ്ങാടി',
    appointedAtIso: '2026-01-01',
  },
  district: {
    ameerMl: 'ഹംസ ബാഖവി',
    ameenMl: 'മുസ്തഫ ഹുദവി',
    hafeezMl: 'അബ്ദുൽ സലാം മലബാർ',
    appointedAtIso: '2026-01-01',
  },
  state: {
    ameerMl: 'സയ്യിദ് അബ്ദുൽ ഹമീദ് തങ്ങൾ',
    ameenMl: 'മുഹമ്മദ് കുട്ടി ഫൈസി',
    hafeezMl: 'അബൂബക്കർ സിദ്ദീഖ് കൈരളി',
    appointedAtIso: '2026-01-01',
  },
  national: {
    ameerMl: 'മൗലാനാ അബ്ദുൽ വാഹിദ് ഖാസ്മി',
    ameenMl: 'അൻവർ സാദിഖ് നാഷണൽ',
    hafeezMl: 'സൈഫുദ്ദീൻ ഡെക്കാൻ',
    appointedAtIso: '2026-01-01',
  },
  global_sic: {
    ameerMl: 'സയ്യിദ് മുഹമ്മദ് ഷഫീഖ് തങ്ങൾ',
    ameenMl: 'അബ്ദുൽ ഗഫൂർ അൽ-മലബാരി',
    hafeezMl: 'നൗഫൽ അൽ-അമീൻ (دُبَيْ)',
    appointedAtIso: '2026-01-01',
  },
};

const INITIAL_GOV_STATE: CommitteeGovernanceState = {
  bearersByTier: DEFAULT_BEARERS,
  meetingCountByTier: {
    unit: 1,
    mekhala: 1,
    district: 0,
    state: 0,
    national: 0,
    global_sic: 0,
  },
  playerTierIndex: 0,
  playerRoleTitleMl: 'യൂണിറ്റ് പ്രവർത്തകൻ',
  handoverHistory: [],
  completedMeetingsTotal: 1,
};

export function loadCommitteeGovernance(): CommitteeGovernanceState {
  try {
    const raw = window.localStorage.getItem(GOV_STORAGE_KEY);
    if (!raw) {
      window.localStorage.setItem(GOV_STORAGE_KEY, JSON.stringify(INITIAL_GOV_STATE));
      return INITIAL_GOV_STATE;
    }
    const parsed = JSON.parse(raw) as Partial<CommitteeGovernanceState>;
    return {
      ...INITIAL_GOV_STATE,
      ...parsed,
      bearersByTier: { ...DEFAULT_BEARERS, ...(parsed.bearersByTier ?? {}) },
      meetingCountByTier: { ...INITIAL_GOV_STATE.meetingCountByTier, ...(parsed.meetingCountByTier ?? {}) },
      handoverHistory: Array.isArray(parsed.handoverHistory) ? parsed.handoverHistory : [],
    };
  } catch {
    return INITIAL_GOV_STATE;
  }
}

export function saveCommitteeGovernance(state: CommitteeGovernanceState): void {
  try {
    window.localStorage.setItem(GOV_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage errors
  }
}

export function getCommitteeThreadId(tierId: CommitteeTierId): string {
  return `committee_${tierId}`;
}

export function buildCommitteeChatThreads(gov: CommitteeGovernanceState): PhoneChatThread[] {
  return COMMITTEE_TIERS.map((tier) => {
    const b = gov.bearersByTier[tier.id];
    const unlocked = tier.order - 1 <= gov.playerTierIndex + 1;
    return {
      id: getCommitteeThreadId(tier.id),
      kind: 'committee',
      committeeTierId: tier.id,
      titleMl: tier.titleMl,
      subtitleMl: unlocked
        ? `أَمِيرْ: ${b.ameerMl} · أَمِينْ: ${b.ameenMl}`
        : `യോഗങ്ങളിൽ പങ്കെടുത്ത് അൺലോക്ക് ചെയ്യൂ (${tier.shortMl})`,
      unreadCount: tier.order - 1 === gov.playerTierIndex ? 1 : 0,
    };
  });
}

export const GUIDED_ETIQUETTE_REPLIES_ML: readonly string[] = [
  'اَلسَّلَامُ عَلَيْكُمْ — റിപ്പോർട്ടും വരവ്-ചെലവ് കണക്കും വ്യക്തമായി വായിച്ചു.',
  'جَزَاكُمُ اللّٰهُ خَيْرًا — കമ്മിറ്റി തീരുമാനങ്ങൾക്ക് പൂർണ്ണ പിന്തുണ!',
  'الْحَمْدُ لِلّٰهِ — അടുത്ത സേവന പ്രവർത്തനങ്ങളിൽ ഞാനും പങ്കെടുക്കാം.',
  'بَارَكَ اللّٰهُ فِيكُمْ — ഭാരവാഹികൾക്ക് അഭിനന്ദനങ്ങൾ.',
];

/**
 * Generates a complete, consistent committee meeting report & minutes entry,
 * increments meeting counter, and optionally logs an official handover or promotes the player.
 */
export function runCommitteeMeetingSession(
  gov: CommitteeGovernanceState,
  tierId: CommitteeTierId,
  playerNameMl: string,
  options?: { recordOfficialHandover?: { role: 'ameer' | 'ameen' | 'hafeez'; incomingNameMl: string; reasonMl: string } }
): {
  nextGov: CommitteeGovernanceState;
  minutes: CommitteeMeetingMinutes;
  chatMessage: PhoneChatMessage;
  promotedToTierMl?: string;
} {
  const tier = COMMITTEE_TIERS.find((t) => t.id === tierId) ?? COMMITTEE_TIERS[0];
  const prevBearers = gov.bearersByTier[tierId];
  let activeBearers = { ...prevBearers };
  let handoverNoteMl: string | undefined;
  const nextHandovers = [...gov.handoverHistory];

  if (options?.recordOfficialHandover) {
    const { role, incomingNameMl, reasonMl } = options.recordOfficialHandover;
    const roleTitleMl =
      role === 'ameer' ? 'അമീർ (أَمِيرْ)' : role === 'ameen' ? 'അമീൻ (أَمِينْ)' : 'ഹഫീള് (حَفِيظْ)';
    const outgoingNameMl =
      role === 'ameer' ? prevBearers.ameerMl : role === 'ameen' ? prevBearers.ameenMl : prevBearers.hafeezMl;
    if (role === 'ameer') activeBearers.ameerMl = incomingNameMl;
    if (role === 'ameen') activeBearers.ameenMl = incomingNameMl;
    if (role === 'hafeez') activeBearers.hafeezMl = incomingNameMl;
    activeBearers.appointedAtIso = new Date().toISOString().slice(0, 10);

    const logEntry: CommitteeHandoverLog = {
      id: `ho_${Date.now()}`,
      tierId,
      roleTitleMl,
      outgoingNameMl,
      incomingNameMl,
      reasonMl,
      recordedAtIso: new Date().toISOString().slice(0, 10),
    };
    nextHandovers.unshift(logEntry);
    handoverNoteMl = `ഔദ്യോഗിക ചുമതല കൈമാറ്റം: ${roleTitleMl} സ്ഥാനത്തുനിന്ന് ${outgoingNameMl} ഒഴിഞ്ഞതിനെ തുടർന്ന് ${incomingNameMl} പുതിയ ചുമതല ഏറ്റെടുത്തു (${reasonMl}).`;
  }

  const nextMeetingNo = (gov.meetingCountByTier[tierId] ?? 0) + 1;
  const scale = tier.order * 12500;
  const incomeTotalInr = scale + nextMeetingNo * 3400;
  const expenseTotalInr = Math.round(incomeTotalInr * 0.72);
  const balanceInr = incomeTotalInr - expenseTotalInr;

  const minutes: CommitteeMeetingMinutes = {
    meetingNo: nextMeetingNo,
    tierId,
    tierTitleMl: tier.titleMl,
    dateLabelMl: `യോഗം #${nextMeetingNo} · ${tier.hallLocationMl}`,
    ameerMl: activeBearers.ameerMl,
    ameenMl: activeBearers.ameenMl,
    hafeezMl: activeBearers.hafeezMl,
    attendanceListMl: [
      `${activeBearers.ameerMl} (أَمِيرْ)`,
      `${activeBearers.ameenMl} (أَمِينْ)`,
      `${activeBearers.hafeezMl} (حَفِيظْ)`,
      `${playerNameMl} (അംഗം)`,
      ...tier.membersPoolMl.slice(0, 3),
    ],
    discussionsMl: tier.meetingTopicsMl,
    activityReportMl: tier.activityTemplatesMl[nextMeetingNo % tier.activityTemplatesMl.length],
    incomeTotalInr,
    expenseTotalInr,
    balanceInr,
    ledgerBreakdownMl: [
      `സഹചാരി & വിദ്യാഭ്യാസ സഹായ ഫണ്ട് വരവ്: ₹${incomeTotalInr.toLocaleString('en-IN')}`,
      `ചികിത്സാ-പഠന കിറ്റ് & സേവന ചെലവ്: ₹${expenseTotalInr.toLocaleString('en-IN')}`,
      `നിലവിലെ നീക്കിയിരിപ്പ് (ബാലൻസ്): ₹${balanceInr.toLocaleString('en-IN')}`,
    ],
    handoverNoteMl,
  };

  // Player promotion across the 6 tiers as meetings are attended!
  let nextPlayerTierIndex = gov.playerTierIndex;
  let promotedToTierMl: string | undefined;
  const nextCompletedTotal = gov.completedMeetingsTotal + 1;
  if (tier.order - 1 === gov.playerTierIndex && gov.playerTierIndex < COMMITTEE_TIERS.length - 1) {
    nextPlayerTierIndex = gov.playerTierIndex + 1;
    promotedToTierMl = COMMITTEE_TIERS[nextPlayerTierIndex].shortMl;
  }

  const ROLE_TITLES_BY_TIER = [
    'യൂണിറ്റ് പ്രവർത്തകൻ',
    'മേഖലാ കൗൺസിലർ',
    'ജില്ലാ പ്രതിനിധി',
    'സംസ്ഥാന സമിതി അംഗം',
    'ദേശീയ കോർഡിനേറ്റർ',
    'ഗ്ലോബൽ SIC പ്രതിനിധി',
  ];

  const nextGov: CommitteeGovernanceState = {
    bearersByTier: {
      ...gov.bearersByTier,
      [tierId]: activeBearers,
    },
    meetingCountByTier: {
      ...gov.meetingCountByTier,
      [tierId]: nextMeetingNo,
    },
    playerTierIndex: nextPlayerTierIndex,
    playerRoleTitleMl: ROLE_TITLES_BY_TIER[nextPlayerTierIndex] ?? ROLE_TITLES_BY_TIER[0],
    handoverHistory: nextHandovers.slice(0, 20),
    completedMeetingsTotal: nextCompletedTotal,
  };

  saveCommitteeGovernance(nextGov);

  const chatMessage: PhoneChatMessage = {
    id: `mtg_${tierId}_${Date.now()}`,
    threadId: getCommitteeThreadId(tierId),
    senderId: `ameen_${tierId}`,
    senderNameMl: activeBearers.ameenMl,
    senderRoleMl: 'അമീൻ (أَمِينْ)',
    isMe: false,
    textMl: `اَلسَّلَامُ عَلَيْكُمْ — ${tier.shortMl} കമ്മിറ്റി യോഗം #${nextMeetingNo} മിനിറ്റ്സും വാർഷിക പ്രവർത്തന / വരവ്-ചെലവ് റിപ്പോർട്ടും സമർപ്പിക്കുന്നു.`,
    timestampMs: Date.now(),
    meetingReport: minutes,
  };

  return { nextGov, minutes, chatMessage, promotedToTierMl };
}
