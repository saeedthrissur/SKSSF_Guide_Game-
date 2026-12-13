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
  | 'animated_stickers'
  | 'vehicle_car'
  | 'custom_sticker_studio'
  | 'vehicle_ambulance'
  | 'vehicle_fireforce'
  | 'vehicle_jcb'
  | 'vehicle_crane'
  | 'vehicle_helicopter'
  | 'vehicle_boat';

export type KeralaCityVehicleId =
  | 'car'
  | 'ambulance'
  | 'fireforce'
  | 'jcb'
  | 'crane'
  | 'helicopter'
  | 'boat';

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
    id: 'vehicle_car',
    category: 'vehicle',
    vehicleId: 'car',
    emoji: '🚙',
    titleMl: 'SKSSF കാർ / ജീപ്പ് (3D)',
    subtitleMl: 'പതാക ഉയർത്തി കേരള സൗഹൃദ സന്ദർശനവും അനൗൺസ്‌മെന്റും നടത്താം',
    howToUseMl: 'കേരള സിറ്റി 3D ഗാരേജിൽ "🚙 കാർ/ജീപ്പ്" തിരഞ്ഞെടുത്ത് യാത്ര തുടങ്ങാം!',
    buttonLabelMl: '🚙 കാർ / ജീപ്പ് ഓടിക്കാം',
    unlockRequirementMl: 'തുടക്കത്തിൽ തന്നെ സൗജന്യം',
    requiredLessons: 0,
    coinUnlockCostSilver: 0,
    alwaysUnlocked: true,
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
    subtitleMl: 'സൈറൺ മുഴക്കി മരുന്നുകളും മെഡിക്കൽ കിറ്റുകളും ആശുപത്രിയിൽ നിന്ന് എത്തിക്കാം!',
    howToUseMl: 'കേരള സിറ്റി 3D-യിൽ "🚑 ആംബുലൻസ്" എടുത്ത് അത്യാഹിത രക്ഷാദൗത്യം നടത്താം!',
    buttonLabelMl: '🚑 ആംബുലൻസ് ഓടിക്കാം',
    unlockRequirementMl: '2 പാഠങ്ങൾ അല്ലെങ്കിൽ 1 സിറ്റി മിഷൻ (അല്ലെങ്കിൽ 45 വെള്ളി)',
    requiredLessons: 2,
    requiredCityMissions: 1,
    coinUnlockCostSilver: 45,
  },
  {
    id: 'vehicle_fireforce',
    category: 'vehicle',
    vehicleId: 'fireforce',
    emoji: '🚒',
    titleMl: 'ഫയർ ഫോഴ്സ് എൻജിൻ (3D)',
    subtitleMl: 'ലാഡറും വെള്ളവും ഉപയോഗിച്ച് അഗ്നിരക്ഷാ ദൗത്യം പൂർത്തിയാക്കാം!',
    howToUseMl: 'കേരള സിറ്റി 3D-യിൽ "🚒 ഫയർ ഫോഴ്സ്" എടുത്ത് തീ അണയ്ക്കാൻ ആക്ഷൻ ബട്ടൺ തൊടൂ!',
    buttonLabelMl: '🚒 ഫയർ ഫോഴ്സ് ഓടിക്കാം',
    unlockRequirementMl: '3 പാഠങ്ങൾ അല്ലെങ്കിൽ 2 സിറ്റി മിഷനുകൾ (അല്ലെങ്കിൽ 55 വെള്ളി)',
    requiredLessons: 3,
    requiredCityMissions: 2,
    coinUnlockCostSilver: 55,
  },
  {
    id: 'vehicle_jcb',
    category: 'vehicle',
    vehicleId: 'jcb',
    emoji: '🚜',
    titleMl: 'ജെസിബി / ബാക്ക്ഹോ എക്സ്കവേറ്റർ (3D)',
    subtitleMl: 'മുന്നിലെ ലോഡറും പിന്നിലെ എക്സ്കവേറ്ററും ഉപയോഗിച്ച് റോഡ് തടസ്സങ്ങൾ നീക്കാം!',
    howToUseMl: 'കേരള സിറ്റി 3D-യിൽ "🚜 ജെസിബി" എടുത്ത് റോഡിലെ തടസ്സങ്ങൾ നീക്കൂ!',
    buttonLabelMl: '🚜 ജെസിബി ഓടിക്കാം',
    unlockRequirementMl: '4 പാഠങ്ങൾ അല്ലെങ്കിൽ 3 സിറ്റി മിഷനുകൾ (അല്ലെങ്കിൽ 65 വെള്ളി)',
    requiredLessons: 4,
    requiredCityMissions: 3,
    coinUnlockCostSilver: 65,
  },
  {
    id: 'vehicle_crane',
    category: 'vehicle',
    vehicleId: 'crane',
    emoji: '🏗️',
    titleMl: 'മൊബൈൽ ഹൈഡ്രോളിക് ക്രെയിൻ (3D)',
    subtitleMl: 'ബൂമും ഹുക്കും ഉപയോഗിച്ച് നിർമ്മാണ ബീമുകളും തുറമുഖ/എയർപോർട്ട് കണ്ടെയ്നറുകളും ഉയർത്താം!',
    howToUseMl: 'നിർമ്മാണ യാർഡിലോ തുറമുഖത്തോ ഉള്ള മൊബൈൽ ക്രെയിനിൽ കയറി 3 ക്രെയിൻ മിഷനുകൾ പൂർത്തിയാക്കാം!',
    buttonLabelMl: '🏗️ മൊബൈൽ ക്രെയിൻ ഓടിക്കാം',
    unlockRequirementMl: 'തുടക്കത്തിൽ തന്നെ സൗജന്യം',
    requiredLessons: 0,
    coinUnlockCostSilver: 0,
    alwaysUnlocked: true,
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
    unlockRequirementMl: '5 പാഠങ്ങൾ അല്ലെങ്കിൽ 4 സിറ്റി മിഷനുകൾ (അല്ലെങ്കിൽ 80 വെള്ളി)',
    requiredLessons: 5,
    requiredCityMissions: 4,
    coinUnlockCostSilver: 80,
  },
  {
    id: 'vehicle_boat',
    category: 'vehicle',
    vehicleId: 'boat',
    emoji: '🚤',
    titleMl: 'വിഖായ റെസ്ക്യൂ ബോട്ട് (3D)',
    subtitleMl: 'നദിയിലൂടെയും കനാലുകളിലൂടെയും ഗ്രാമീണ പ്രളയ വീടുകളിലേക്ക് റിലീഫ് എത്തിക്കാം!',
    howToUseMl: 'ബോട്ട് ജെട്ടിയിൽ (കടവ്) എത്തി റെസ്ക്യൂ ബോട്ടിൽ കയറി ജലയാത്ര തുടങ്ങൂ!',
    buttonLabelMl: '🚤 ബോട്ട് ഓടിക്കാം',
    unlockRequirementMl: 'തുടക്കത്തിൽ തന്നെ സൗജന്യം',
    requiredLessons: 0,
    coinUnlockCostSilver: 0,
    alwaysUnlocked: true,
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

const VALID_UNLOCK_IDS = new Set<string>(UNLOCKABLE_FEATURES.map((f) => f.id));

const DEFAULT_STATE: FeatureUnlockState = {
  unlockedIds: ['vehicle_car'],
  seenTutorialIds: ['vehicle_car'],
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
    const rawUnlocked: UnlockableFeatureId[] = Array.isArray(parsed.unlockedIds)
      ? parsed.unlockedIds.filter((id): id is UnlockableFeatureId => VALID_UNLOCK_IDS.has(id))
      : ['vehicle_car'];
    const unlockedSet = new Set<UnlockableFeatureId>(rawUnlocked);
    unlockedSet.add('vehicle_car');
    return {
      unlockedIds: Array.from(unlockedSet),
      seenTutorialIds: Array.isArray(parsed.seenTutorialIds)
        ? parsed.seenTutorialIds.filter((id): id is UnlockableFeatureId => VALID_UNLOCK_IDS.has(id))
        : (['vehicle_car'] as UnlockableFeatureId[]),
      pendingSpotlightQueue: Array.isArray(parsed.pendingSpotlightQueue)
        ? parsed.pendingSpotlightQueue.filter((id): id is UnlockableFeatureId => VALID_UNLOCK_IDS.has(id))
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
  return found ? found.id : 'vehicle_car';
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
