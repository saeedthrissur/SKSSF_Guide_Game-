/**
 * New Learners & Newly Registered Learners Store
 *
 * Tracks two distinct learner lists requested by the community:
 * 1. പുതിയ പഠിതാക്കൾ (newly started learners — mostly default "പഠിതാവ്" names)
 * 2. പുതിയതായി രജിസ്റ്റർ ചെയ്തവർ (learners who registered their real name & unit/district)
 *
 * Shared by Community Wall, Friends Hub, and Live Community Pulse notifications.
 */

import {
  buildDeterministicPeerFromSummary,
  type CommunityPeerProfile,
} from '../../utils/communityPeersEngine';
import type { AvatarEmblemId } from '../../utils/profileAvatar';

export type NewLearnerKind = 'new_learner' | 'registered';

export interface NewLearnerEntry {
  id: string;
  kind: NewLearnerKind;
  peer: CommunityPeerProfile;
  joinedAt: number;
  noteMl: string;
  welcomed?: boolean;
  gifted?: boolean;
  friendRequested?: boolean;
}

const STORAGE_KEY = 'skssf_new_learners_registry_v1';
export const NEW_LEARNERS_UPDATED_EVENT = 'skssf:new-learners-updated';

function emitUpdated(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(NEW_LEARNERS_UPDATED_EVENT));
  }
}

function buildSeededNewLearners(): NewLearnerEntry[] {
  const now = Date.now();
  const seededSpecs: Array<{
    id: string;
    kind: NewLearnerKind;
    userId: string;
    displayName: string;
    regionLabel: string;
    avatarEmblemId: AvatarEmblemId;
    noteMl: string;
    minsAgo: number;
  }> = [
    // 1. പുതിയ പഠിതാക്കൾ (Default "പഠിതാവ്" learners just starting!)
    {
      id: 'nl_1',
      kind: 'new_learner',
      userId: 'new_learner_mlpm_101',
      displayName: 'പഠിതാവ് (മലപ്പുറം)',
      regionLabel: 'മലപ്പുറം · തിരൂർ',
      avatarEmblemId: 'crescent_star',
      noteMl: 'ഇപ്പോൾ പഠനം ആരംഭിച്ചു · പാഠം 1 തുറന്നു',
      minsAgo: 8,
    },
    {
      id: 'nl_2',
      kind: 'new_learner',
      userId: 'new_learner_tsr_102',
      displayName: 'പഠിതാവ് (തൃശ്ശൂർ)',
      regionLabel: 'തൃശ്ശൂർ · ചാവക്കാട്',
      avatarEmblemId: 'lantern_noor',
      noteMl: 'പുതിയതായി ഇൽമ് യാത്രയിൽ ചേർന്നു',
      minsAgo: 21,
    },
    {
      id: 'nl_3',
      kind: 'new_learner',
      userId: 'new_learner_kkd_103',
      displayName: 'പഠിതാവ് (കോഴിക്കോട്)',
      regionLabel: 'കോഴിക്കോട് · വടകര',
      avatarEmblemId: 'kitab_scroll',
      noteMl: 'ആദ്യ പാഠം പഠിക്കുന്നു',
      minsAgo: 37,
    },
    {
      id: 'nl_4',
      kind: 'new_learner',
      userId: 'new_learner_knr_104',
      displayName: 'പഠിതാവ് (കണ്ണൂർ)',
      regionLabel: 'കണ്ണൂർ · തലശ്ശേരി',
      avatarEmblemId: 'wing:viqaya',
      noteMl: 'പുതിയ പഠിതാവായി പ്രവേശിച്ചു',
      minsAgo: 54,
    },

    // 2. പുതിയതായി രജിസ്റ്റർ ചെയ്തവർ (Registered learners with real names!)
    {
      id: 'nr_1',
      kind: 'registered',
      userId: 'reg_learner_201',
      displayName: 'മുഹമ്മദ് റാഷിദ് കെ.',
      regionLabel: 'മലപ്പുറം · കോട്ടക്കൽ',
      avatarEmblemId: 'wing:sahachari',
      noteMl: 'പേര് & പ്രൊഫൈൽ രജിസ്റ്റർ ചെയ്തു ✓',
      minsAgo: 12,
    },
    {
      id: 'nr_2',
      kind: 'registered',
      userId: 'reg_learner_202',
      displayName: 'അബ്ദുൽ ബാസിത് പി.',
      regionLabel: 'കോഴിക്കോട് · കൊടുവള്ളി',
      avatarEmblemId: 'wing:ibad',
      noteMl: 'പുതിയതായി പ്രൊഫൈൽ രജിസ്റ്റർ ചെയ്തു ✓',
      minsAgo: 29,
    },
    {
      id: 'nr_3',
      kind: 'registered',
      userId: 'reg_learner_203',
      displayName: 'സൽമാൻ ഫാരിസ് എം.',
      regionLabel: 'തൃശ്ശൂർ · കൊടുങ്ങല്ലൂർ',
      avatarEmblemId: 'wing:trend',
      noteMl: 'പേര് രജിസ്റ്റർ ചെയ്ത് പഠനം തുടരുന്നു ✓',
      minsAgo: 46,
    },
    {
      id: 'nr_4',
      kind: 'registered',
      userId: 'reg_learner_204',
      displayName: 'അനസ് മുഹമ്മദ് വി.',
      regionLabel: 'പാലക്കാട് · പട്ടാമ്പി',
      avatarEmblemId: 'wing:campus_wing',
      noteMl: 'രജിസ്റ്റേർഡ് പഠിതാവായി ചേർന്നു ✓',
      minsAgo: 68,
    },
  ];

  return seededSpecs.map((s) => ({
    id: s.id,
    kind: s.kind,
    peer: buildDeterministicPeerFromSummary({
      userId: s.userId,
      displayName: s.displayName,
      avatarEmblemId: s.avatarEmblemId,
      regionLabel: s.regionLabel,
      xp: s.kind === 'registered' ? 120 : 25,
      completedLessons: s.kind === 'registered' ? 2 : 0,
    }),
    joinedAt: now - s.minsAgo * 60_000,
    noteMl: s.noteMl,
  }));
}

export function loadNewLearners(): NewLearnerEntry[] {
  if (typeof window === 'undefined') return buildSeededNewLearners();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seeded = buildSeededNewLearners();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed as NewLearnerEntry[];
    }
  } catch {
    // fallback
  }
  return buildSeededNewLearners();
}

function saveNewLearners(items: NewLearnerEntry[]): NewLearnerEntry[] {
  const trimmed = items.slice(0, 30);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
    } catch {
      // ignore
    }
  }
  emitUpdated();
  return trimmed;
}

export function addLiveNewLearnerEntry(entry: {
  kind: NewLearnerKind;
  peer: CommunityPeerProfile;
  noteMl: string;
}): NewLearnerEntry {
  const existing = loadNewLearners();
  const created: NewLearnerEntry = {
    id: `${entry.kind === 'registered' ? 'nr' : 'nl'}_${Date.now()}_${Math.floor(Math.random() * 999)}`,
    kind: entry.kind,
    peer: entry.peer,
    joinedAt: Date.now(),
    noteMl: entry.noteMl,
  };
  saveNewLearners([created, ...existing.filter((x) => x.peer.userId !== entry.peer.userId)]);
  return created;
}

export function updateNewLearnerAction(
  entryId: string,
  patch: Partial<Pick<NewLearnerEntry, 'welcomed' | 'gifted' | 'friendRequested'>>
): NewLearnerEntry[] {
  const next = loadNewLearners().map((item) =>
    item.id === entryId ? { ...item, ...patch } : item
  );
  return saveNewLearners(next);
}

const LIVE_DEFAULT_DISTRICTS = [
  { dist: 'മലപ്പുറം', place: 'മഞ്ചേരി' },
  { dist: 'കോഴിക്കോട്', place: 'താമരശ്ശേരി' },
  { dist: 'തൃശ്ശൂർ', place: 'ഗുരുവായൂർ' },
  { dist: 'കണ്ണൂർ', place: 'പയ്യന്നൂർ' },
  { dist: 'കാസർഗോഡ്', place: 'കാഞ്ഞങ്ങാട്' },
  { dist: 'പാലക്കാട്', place: 'ഒറ്റപ്പാലം' },
  { dist: 'വയനാട്', place: 'കൽപ്പറ്റ' },
  { dist: 'എറണാകുളം', place: 'ആലുവ' },
];

const LIVE_REGISTERED_NAMES = [
  'ഫഹദ് അഹമ്മദ് കെ.',
  'നിസാർ അലി പി.',
  'ജംഷീർ റഹ്മാൻ എം.',
  'ഹംസക്കുട്ടി ടി.',
  'ഇർഫാൻ മുഹമ്മദ് സി.',
  'ശഹീൻ അബ്ദുള്ള വി.',
];

export function generateLiveNewLearnerEvent(
  kind: NewLearnerKind,
  seed: number
): NewLearnerEntry {
  const loc = LIVE_DEFAULT_DISTRICTS[seed % LIVE_DEFAULT_DISTRICTS.length];
  const isReg = kind === 'registered';
  const displayName = isReg
    ? LIVE_REGISTERED_NAMES[seed % LIVE_REGISTERED_NAMES.length]
    : `പഠിതാവ് (${loc.dist})`;
  const userId = `${isReg ? 'reg' : 'new'}_live_${Date.now()}_${seed % 97}`;
  const avatarChoices: AvatarEmblemId[] = [
    'crescent_star',
    'kitab_scroll',
    'lantern_noor',
    'wing:viqaya',
    'wing:sahachari',
    'wing:ibad',
    'wing:trend',
  ];
  const peer = buildDeterministicPeerFromSummary({
    userId,
    displayName,
    regionLabel: `${loc.dist} · ${loc.place}`,
    avatarEmblemId: avatarChoices[seed % avatarChoices.length],
    xp: isReg ? 95 : 15,
    completedLessons: isReg ? 1 : 0,
  });

  return addLiveNewLearnerEntry({
    kind,
    peer,
    noteMl: isReg
      ? `${loc.dist} · പേര് രജിസ്റ്റർ ചെയ്തു ✓`
      : `${loc.dist} · പുതിയതായി പഠനം ആരംഭിച്ചു`,
  });
}
