/**
 * Progressive Feature Unlock & 1-Step Spotlight Tutorial Store.
 *
 * Design Rule (Never Lock What Was Given):
 * - Core Chat, Basic Greeting Stickers, Positive Likes, and SKSSF Cycle are unlocked from Day 1.
 * - Bonus 3D Kerala City Vehicles, Animated Sticker Packs, and Custom Sticker Studio unlock
 *   naturally via completed lessons, Albirr/City missions, friend gifts, OR optional Silver coin unlock.
 * - Once unlocked, a feature is permanently persisted and queued once for a joyful 1-step spotlight tutorial.
 */

export type UnlockableFeatureId =
  | 'vehicle_cycle'
  | 'vehicle_scooter'
  | 'animated_stickers'
  | 'vehicle_bike'
  | 'vehicle_car'
  | 'custom_sticker_studio'
  | 'vehicle_ambulance'
  | 'vehicle_fireforce'
  | 'vehicle_jcb'
  | 'vehicle_helicopter';

export type KeralaCityVehicleId =
  | 'cycle'
  | 'scooter'
  | 'bike'
  | 'car'
  | 'ambulance'
  | 'fireforce'
  | 'jcb'
  | 'helicopter';

export interface UnlockableFeatureSpec {
  id: UnlockableFeatureId;
  category: 'vehicle' | 'sticker';
  vehicleId?: KeralaCityVehicleId;
  emoji: string;
  titleMl: string;
  subtitleMl: string;
  howToUseMl: string;
  buttonLabelMl: string;
  unlockRequirementMl: string;
  requiredLessons: number;
  requiredCityMissions?: number;
  requiredGifts?: number;
  coinUnlockCostSilver: number;
  alwaysUnlocked?: boolean;
}

export const UNLOCKABLE_FEATURES: UnlockableFeatureSpec[] = [
  {
    id: 'vehicle_cycle',
    category: 'vehicle',
    vehicleId: 'cycle',
    emoji: '🚲',
    titleMl: 'SKSSF സൈക്കിൾ (3D)',
    subtitleMl: 'കേരള സിറ്റിയിലൂടെ സൈക്കിൾ ഓടിച്ച് നോട്ടീസും കിതാബും വിതരണം ചെയ്യാം',
    howToUseMl: 'താഴെ "5-മിനിറ്റ് പ്ലേ" → "കേരള സിറ്റി 3D" തുറന്ന് സൈക്കിൾ ഓടിക്കാം!',
    buttonLabelMl: '🚲 സൈക്കിൾ ഓടിക്കാം',
    unlockRequirementMl: 'തുടക്കത്തിൽ തന്നെ സൗജന്യം',
    requiredLessons: 0,
    coinUnlockCostSilver: 0,
    alwaysUnlocked: true,
  },
  {
    id: 'vehicle_scooter',
    category: 'vehicle',
    vehicleId: 'scooter',
    emoji: '🛵',
    titleMl: 'മദ്രസാ സ്കൂട്ടർ (3D)',
    subtitleMl: 'അൽബിർ മദ്രസയിലേക്കും വീടുകളിലേക്കും പഠന കിറ്റ് എത്തിക്കാം',
    howToUseMl: 'കേരള സിറ്റി 3D ഗാരേജിൽ "🛵 സ്കൂട്ടർ" തിരഞ്ഞെടുത്ത് മിഷൻ തുടങ്ങാം!',
    buttonLabelMl: '🛵 സ്കൂട്ടർ ഓടിക്കാം',
    unlockRequirementMl: '1 പാഠം അല്ലെങ്കിൽ 1 സിറ്റി മിഷൻ (അല്ലെങ്കിൽ 25 വെള്ളി)',
    requiredLessons: 1,
    requiredCityMissions: 1,
    coinUnlockCostSilver: 25,
  },
  {
    id: 'animated_stickers',
    category: 'sticker',
    emoji: '✨',
    titleMl: 'ആനിമേറ്റഡ് സ്റ്റിക്കർ പാക്ക്',
    subtitleMl: 'പാറുന്ന SKSSF & സമസ്ത പതാകകൾ, വിരിയുന്ന പൂവ്, കറങ്ങുന്ന നക്ഷത്രം, മാഷാ അള്ളാ!',
    howToUseMl: 'ഏതെങ്കിലും ചാറ്റിൽ സെന്റ് ബട്ടണിന് തൊട്ടുമുമ്പുള്ള സ്റ്റിക്കർ ഐക്കണിൽ തൊടുക!',
    buttonLabelMl: '✨ ചാറ്റിൽ സ്റ്റിക്കർ നോക്കാം',
    unlockRequirementMl: '1 പാഠം അല്ലെങ്കിൽ 1 സമ്മാനം (അല്ലെങ്കിൽ 20 വെള്ളി)',
    requiredLessons: 1,
    requiredGifts: 1,
    coinUnlockCostSilver: 20,
  },
  {
    id: 'vehicle_bike',
    category: 'vehicle',
    vehicleId: 'bike',
    emoji: '🏍️',
    titleMl: 'എക്സ്പ്രസ് ബൈക്ക് (3D)',
    subtitleMl: 'അതിവേഗം പഠന സന്ദേശങ്ങൾ നഗരമെങ്ങും എത്തിക്കാം',
    howToUseMl: 'കേരള സിറ്റി 3D ഗാരേജിൽ "🏍️ ബൈക്ക്" തിരഞ്ഞെടുത്ത് ഓടിക്കാം!',
    buttonLabelMl: '🏍️ ബൈക്ക് ഓടിക്കാം',
    unlockRequirementMl: '2 പാഠങ്ങൾ അല്ലെങ്കിൽ 1 സിറ്റി മിഷൻ (അല്ലെങ്കിൽ 35 വെള്ളി)',
    requiredLessons: 2,
    requiredCityMissions: 1,
    coinUnlockCostSilver: 35,
  },
  {
    id: 'vehicle_car',
    category: 'vehicle',
    vehicleId: 'car',
    emoji: '🚙',
    titleMl: 'SKSSF കാർ / ജീപ്പ് (3D)',
    subtitleMl: 'പതാക ഉയർത്തി കേരള സൗഹൃദ സന്ദർശന റാലി നടത്താം',
    howToUseMl: 'കേരള സിറ്റി 3D ഗാരേജിൽ "🚙 കാർ/ജീപ്പ്" തിരഞ്ഞെടുത്ത് റാലി തുടങ്ങാം!',
    buttonLabelMl: '🚙 കാർ / ജീപ്പ് ഓടിക്കാം',
    unlockRequirementMl: '3 പാഠങ്ങൾ അല്ലെങ്കിൽ 2 സിറ്റി മിഷനുകൾ (അല്ലെങ്കിൽ 45 വെള്ളി)',
    requiredLessons: 3,
    requiredCityMissions: 2,
    coinUnlockCostSilver: 45,
  },
  {
    id: 'custom_sticker_studio',
    category: 'sticker',
    emoji: '🎨',
    titleMl: 'സ്വന്തം സ്റ്റിക്കർ സ്റ്റുഡിയോ',
    subtitleMl: 'ചിഹ്നവും നിറവും സന്ദേശവും ചേർത്ത് സ്വന്തം സ്റ്റിക്കറുകൾ നിർമ്മിക്കാം',
    howToUseMl: 'ചാറ്റിലെ 🙂 സ്റ്റിക്കർ ബട്ടൺ തുറന്ന് "✨ നിർമ്മിക്കാം" ടാബിൽ തൊടുക!',
    buttonLabelMl: '🎨 സ്റ്റിക്കർ നിർമ്മിക്കാം',
    unlockRequirementMl: '3 പാഠങ്ങൾ അല്ലെങ്കിൽ 2 സമ്മാനങ്ങൾ (അല്ലെങ്കിൽ 35 വെള്ളി)',
    requiredLessons: 3,
    requiredGifts: 2,
    coinUnlockCostSilver: 35,
  },
  {
    id: 'vehicle_ambulance',
    category: 'vehicle',
    vehicleId: 'ambulance',
    emoji: '🚑',
    titleMl: 'വിഖായ ആംബുലൻസ് (3D)',
    subtitleMl: 'സൈറൺ മുഴക്കി രോഗികളെ സുരക്ഷിതമായി വിഖായ ആശുപത്രിയിൽ എത്തിക്കാം!',
    howToUseMl: 'കേരള സിറ്റി 3D-യിൽ "🚑 ആംബുലൻസ്" എടുത്ത് അത്യാഹിത രക്ഷാദൗത്യം നടത്താം!',
    buttonLabelMl: '🚑 ആംബുലൻസ് ഓടിക്കാം',
    unlockRequirementMl: '4 പാഠങ്ങൾ അല്ലെങ്കിൽ 3 സിറ്റി മിഷനുകൾ (അല്ലെങ്കിൽ 55 വെള്ളി)',
    requiredLessons: 4,
    requiredCityMissions: 3,
    coinUnlockCostSilver: 55,
  },
  {
    id: 'vehicle_fireforce',
    category: 'vehicle',
    vehicleId: 'fireforce',
    emoji: '🚒',
    titleMl: 'ഫയർ ഫോഴ്സ് എൻജിൻ (3D)',
    subtitleMl: 'വെള്ളം പമ്പ് ചെയ്ത് അഗ്നിരക്ഷാ ദൗത്യം പൂർത്തിയാക്കാം!',
    howToUseMl: 'കേരള സിറ്റി 3D-യിൽ "🚒 ഫയർ ഫോഴ്സ്" എടുത്ത് തീ അണയ്ക്കാൻ ആക്ഷൻ ബട്ടൺ തൊടൂ!',
    buttonLabelMl: '🚒 ഫയർ ഫോഴ്സ് ഓടിക്കാം',
    unlockRequirementMl: '5 പാഠങ്ങൾ അല്ലെങ്കിൽ 4 സിറ്റി മിഷനുകൾ (അല്ലെങ്കിൽ 65 വെള്ളി)',
    requiredLessons: 5,
    requiredCityMissions: 4,
    coinUnlockCostSilver: 65,
  },
  {
    id: 'vehicle_jcb',
    category: 'vehicle',
    vehicleId: 'jcb',
    emoji: '🚜',
    titleMl: 'ജെസിബി / റെസ്ക്യൂ ക്രെയിൻ (3D)',
    subtitleMl: 'മഴയിൽ വീണ തടസ്സങ്ങൾ ബക്കറ്റ് ഉപയോഗിച്ച് നീക്കി റോഡ് തുറക്കാം!',
    howToUseMl: 'കേരള സിറ്റി 3D-യിൽ "🚜 ജെസിബി" എടുത്ത് റോഡിലെ തടസ്സങ്ങൾ നീക്കൂ!',
    buttonLabelMl: '🚜 ജെസിബി ഓടിക്കാം',
    unlockRequirementMl: '6 പാഠങ്ങൾ അല്ലെങ്കിൽ 5 സിറ്റി മിഷനുകൾ (അല്ലെങ്കിൽ 75 വെള്ളി)',
    requiredLessons: 6,
    requiredCityMissions: 5,
    coinUnlockCostSilver: 75,
  },
  {
    id: 'vehicle_helicopter',
    category: 'vehicle',
    vehicleId: 'helicopter',
    emoji: '🚁',
    titleMl: 'വിഖായ റെസ്ക്യൂ ഹെലികോപ്റ്റർ (3D)',
    subtitleMl: 'കേരള സിറ്റിക്ക് മുകളിലൂടെ പറന്ന് ദുരിതാശ്വാസ കിറ്റുകൾ ഇറക്കാം!',
    howToUseMl: 'കേരള സിറ്റി 3D-യിൽ "🚁 ഹെലികോപ്റ്റർ" തിരഞ്ഞെടുത്ത് ആകാശദൗത്യം തുടങ്ങൂ!',
    buttonLabelMl: '🚁 ഹെലികോപ്റ്റർ പറത്താം',
    unlockRequirementMl: '8 പാഠങ്ങൾ അല്ലെങ്കിൽ 6 സിറ്റി മിഷനുകൾ (അല്ലെങ്കിൽ 90 വെള്ളി)',
    requiredLessons: 8,
    requiredCityMissions: 6,
    coinUnlockCostSilver: 90,
  },
];

export interface FeatureUnlockState {
  unlockedIds: UnlockableFeatureId[];
  seenTutorialIds: UnlockableFeatureId[];
  pendingSpotlightQueue: UnlockableFeatureId[];
  cityMissionsCompleted: number;
  giftsSentCount: number;
}

const STORAGE_KEY = 'skssf_feature_unlocks_v1';
export const FEATURE_UNLOCKS_UPDATED_EVENT = 'skssf-feature-unlocks-updated';

const DEFAULT_STATE: FeatureUnlockState = {
  unlockedIds: ['vehicle_cycle'],
  seenTutorialIds: ['vehicle_cycle'],
  pendingSpotlightQueue: [],
  cityMissionsCompleted: 0,
  giftsSentCount: 0,
};

function emitUpdated(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(FEATURE_UNLOCKS_UPDATED_EVENT));
  }
}

export function loadFeatureUnlockState(): FeatureUnlockState {
  if (typeof window === 'undefined') return { ...DEFAULT_STATE };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_STATE };
    const parsed = JSON.parse(raw) as Partial<FeatureUnlockState>;
    const unlockedSet = new Set<UnlockableFeatureId>(
      Array.isArray(parsed.unlockedIds) ? parsed.unlockedIds : ['vehicle_cycle']
    );
    unlockedSet.add('vehicle_cycle');
    return {
      unlockedIds: Array.from(unlockedSet),
      seenTutorialIds: Array.isArray(parsed.seenTutorialIds)
        ? parsed.seenTutorialIds
        : ['vehicle_cycle'],
      pendingSpotlightQueue: Array.isArray(parsed.pendingSpotlightQueue)
        ? parsed.pendingSpotlightQueue
        : [],
      cityMissionsCompleted:
        typeof parsed.cityMissionsCompleted === 'number' ? parsed.cityMissionsCompleted : 0,
      giftsSentCount: typeof parsed.giftsSentCount === 'number' ? parsed.giftsSentCount : 0,
    };
  } catch {
    return { ...DEFAULT_STATE };
  }
}

function saveFeatureUnlockState(state: FeatureUnlockState): FeatureUnlockState {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore quota error
    }
  }
  emitUpdated();
  return state;
}

export function getFeatureSpec(id: UnlockableFeatureId): UnlockableFeatureSpec {
  return UNLOCKABLE_FEATURES.find((f) => f.id === id) || UNLOCKABLE_FEATURES[0];
}

export function getFeatureIdForVehicle(vehicleId: KeralaCityVehicleId): UnlockableFeatureId {
  const found = UNLOCKABLE_FEATURES.find((f) => f.vehicleId === vehicleId);
  return found ? found.id : 'vehicle_cycle';
}

export function isFeatureUnlocked(id: UnlockableFeatureId, state?: FeatureUnlockState): boolean {
  const spec = getFeatureSpec(id);
  if (spec.alwaysUnlocked) return true;
  const st = state || loadFeatureUnlockState();
  return st.unlockedIds.includes(id);
}

/**
 * Evaluates current lessons, city missions, and gifts sent — unlocks any newly earned features
 * and enqueues their 1-step spotlight tutorial automatically (never re-locks anything!).
 */
export function syncFeatureUnlocks(params: {
  completedLessonsCount: number;
  suppressInitialSpotlight?: boolean;
}): { state: FeatureUnlockState; newlyUnlocked: UnlockableFeatureId[] } {
  const cur = loadFeatureUnlockState();
  const unlockedSet = new Set<UnlockableFeatureId>(cur.unlockedIds);
  const seenSet = new Set<UnlockableFeatureId>(cur.seenTutorialIds);
  const queue = [...cur.pendingSpotlightQueue];
  const newlyUnlocked: UnlockableFeatureId[] = [];

  for (const spec of UNLOCKABLE_FEATURES) {
    if (unlockedSet.has(spec.id)) continue;
    const byLesson =
      spec.requiredLessons > 0 && params.completedLessonsCount >= spec.requiredLessons;
    const byCity =
      typeof spec.requiredCityMissions === 'number' &&
      cur.cityMissionsCompleted >= spec.requiredCityMissions;
    const byGift =
      typeof spec.requiredGifts === 'number' && cur.giftsSentCount >= spec.requiredGifts;

    if (spec.alwaysUnlocked || byLesson || byCity || byGift) {
      unlockedSet.add(spec.id);
      newlyUnlocked.push(spec.id);
      if (params.suppressInitialSpotlight) {
        seenSet.add(spec.id);
      } else if (!seenSet.has(spec.id) && !queue.includes(spec.id)) {
        queue.push(spec.id);
      }
    }
  }

  if (newlyUnlocked.length === 0) {
    return { state: cur, newlyUnlocked: [] };
  }

  const next = saveFeatureUnlockState({
    ...cur,
    unlockedIds: Array.from(unlockedSet),
    seenTutorialIds: Array.from(seenSet),
    pendingSpotlightQueue: queue,
  });
  return { state: next, newlyUnlocked };
}

/** Manually unlock a feature (e.g., via Silver coins or special reward) and trigger its 1-step tutorial */
export function unlockFeatureNow(
  id: UnlockableFeatureId,
  showSpotlight = true
): FeatureUnlockState {
  const cur = loadFeatureUnlockState();
  const unlockedSet = new Set<UnlockableFeatureId>(cur.unlockedIds);
  unlockedSet.add(id);
  const seenSet = new Set<UnlockableFeatureId>(cur.seenTutorialIds);
  const queue = [...cur.pendingSpotlightQueue];
  if (showSpotlight && !seenSet.has(id) && !queue.includes(id)) {
    queue.push(id);
  }
  return saveFeatureUnlockState({
    ...cur,
    unlockedIds: Array.from(unlockedSet),
    pendingSpotlightQueue: queue,
  });
}

export function recordCityMissionCompleted(completedLessonsCount = 0): FeatureUnlockState {
  const cur = loadFeatureUnlockState();
  saveFeatureUnlockState({
    ...cur,
    cityMissionsCompleted: cur.cityMissionsCompleted + 1,
  });
  return syncFeatureUnlocks({ completedLessonsCount }).state;
}

export function recordFriendGiftSent(completedLessonsCount = 0): FeatureUnlockState {
  const cur = loadFeatureUnlockState();
  saveFeatureUnlockState({
    ...cur,
    giftsSentCount: cur.giftsSentCount + 1,
  });
  return syncFeatureUnlocks({ completedLessonsCount }).state;
}

export function dismissSpotlightTutorial(id: UnlockableFeatureId): FeatureUnlockState {
  const cur = loadFeatureUnlockState();
  const seenSet = new Set<UnlockableFeatureId>(cur.seenTutorialIds);
  seenSet.add(id);
  return saveFeatureUnlockState({
    ...cur,
    seenTutorialIds: Array.from(seenSet),
    pendingSpotlightQueue: cur.pendingSpotlightQueue.filter((q) => q !== id),
  });
}
