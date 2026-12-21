/**
 * 100 Collectible History Scrolls across 4 Inter-State Regions (Step 9)
 * Pure data & LocalStorage persistence module — ZERO Three.js imports.
 * Strictly family-friendly, aniconic, full Arabic tashkeel, zero sacred/royal/personal duplicates.
 */

import type { InterStateRegionId } from '../world/regions/globeHierarchy';
import { resolveSafeLandPlacement } from '../world/infrastructure/roads/spatialClearanceGuard';

export interface HistoryScrollSpec {
  id: string;
  index: number; // 1..100
  regionId: InterStateRegionId;
  titleMl: string;
  arabicHeader: string;
  factMl: string;
  x: number;
  z: number;
  rewardCoins: number;
}

const REGION_THEMES: Record<
  InterStateRegionId,
  {
    prefixMl: string;
    arabicHeader: string;
    topics: readonly { titleMl: string; factMl: string }[];
  }
> = {
  kairali: {
    prefixMl: 'കൈരളി ചരിത്ര ചുരുൾ',
    arabicHeader: 'تَارِيخُ كَيْرَالِي',
    topics: [
      { titleMl: 'മദ്രസ വിദ്യാഭ്യാസ നവോത്ഥാനം', factMl: 'കേരളത്തിലെ മദ്രസ-ദർസ് സംവിധാനങ്ങൾ തലമുറകളിൽ അറിവും വിനയവും പകർന്നുനൽകി.' },
      { titleMl: 'അറബി-മലയാളം ലിപി പൈതൃകം', factMl: 'അറബി-മലയാളം സാഹിത്യം കൈരളിയുടെ സാംസ്കാരിക ഐക്യത്തിന്റെയും വിജ്ഞാനത്തിന്റെയും പ്രതീകമാണ്.' },
      { titleMl: 'മലബാർ കായൽ വാണിജ്യ പാതകൾ', factMl: 'കായലുകളും തോണിപ്പറമ്പുകളും പുരാതന മലബാറിലെ വ്യാപാരത്തെയും സൗഹൃദത്തെയും ബന്ധിപ്പിച്ചു.' },
      { titleMl: 'ഓടുമേഞ്ഞ ഗ്രാമീണ ഭവന ശില്പകല', factMl: 'കേരളത്തിന്റെ മഴക്കാലത്തിന് അനുയോജ്യമായ ഓടുമേഞ്ഞ മേൽക്കൂരകളും വരാന്തകളും പ്രകൃതിസൗഹൃദ വാസ്തുവിദ്യയാണ്.' },
      { titleMl: 'വിഖായ സന്നദ്ധ സേവന മാതൃക', factMl: 'പ്രളയവും ദുരന്തങ്ങളും ഉണ്ടായപ്പോൾ വിഖായ പ്രവർത്തകർ നിസ്വാർത്ഥമായ സേവനത്തിന് മുന്നിൽ നിന്നു.' },
      { titleMl: 'SKJM & SKJMF അധ്യാപന മേൽനോട്ട പാരമ്പര്യം', factMl: 'മദ്രസാ അധ്യാപകരുടെയും മുഫത്തിഷുമാരുടെയും (പരിശോധകർ) ഏകോപനം വിദ്യാഭ്യാസ ഗുണനിലവാരം ഉയർത്തി.' },
      { titleMl: 'SEA & MEAEC സാമൂഹിക-സാങ്കേതിക സംഭാവനകൾ', factMl: 'ജീവനക്കാരുടെയും എഞ്ചിനീയറിംഗ് വിദ്യാഭ്യാസ സ്ഥാപനങ്ങളുടെയും കൂട്ടായ്മ സമൂഹപുരോഗതിക്ക് കരുത്തേകി.' },
      { titleMl: '5 സംഘടനാ തൂണുകൾ (Momentum 26)', factMl: 'നിയ്യത്ത് (ആത്മാർത്ഥത), റഹ്മത്ത് (കരുണ), റുബൂബിയ്യത്ത് (പരിപാലനം), ഖുവ്വത്ത് (ശേഷി), ഖിദ്മത്ത് (സേവനം) എന്നിവയാണ് നേതൃത്വത്തിന്റെ അടിത്തറ.' },
      { titleMl: 'LPC പ്രതിസന്ധി മാനേജ്മെന്റ് & 5W+1H', factMl: 'Listen (കേൾക്കുക), Process (വിശകലനം), Communicate (ആശയവിനിമയം), Who/What/Where/When/Why/How എന്നിവ മികച്ച പരിപാടി ആസൂത്രണത്തിന് സഹായിക്കുന്നു.' },
      { titleMl: 'ജിറാഫ് & ലാഡർ മോഡൽ & ഗ്രീൻ പ്രോട്ടോക്കോൾ', factMl: 'അനാവശ്യ കാര്യങ്ങൾ ഒഴിവാക്കലും (തർകുൽ മാ ലാ യഅ്നീ) 10–15% ബഫർ പ്ലാനിംഗും ഗ്രീൻ പ്രോട്ടോക്കോൾ പാലനവും നല്ല നേതാവിന്റെ അടയാളമാണ്.' },
    ],
  },
  tamizhagam: {
    prefixMl: 'തമിഴകം ചരിത്ര ചുരുൾ',
    arabicHeader: 'تَارِيخُ تَامِيلْغَامْ',
    topics: [
      { titleMl: 'തമിഴകം തീരദേശ വ്യാപാര തുറമുഖങ്ങൾ', factMl: 'പൗരാണിക തമിഴകം തുറമുഖങ്ങൾ അറബിക്കടലുമായും ബംഗാൾ ഉൾക്കടലുമായും സമുദ്രവ്യാപാരം നടത്തി.' },
      { titleMl: 'ഹരിത കാറ്റാടി ഊർജ്ജ വിപ്ലവം', factMl: 'തമിഴകത്തിലെ വിശാലമായ കാറ്റാടി ഫാമുകൾ പരിസ്ഥിതി സൗഹൃദ വൈദ്യുതി ഉൽപ്പാദനത്തിന് മാതൃകയാണ്.' },
      { titleMl: 'അറബി-തമിഴ് വിജ്ഞാന ശേഖരങ്ങൾ', factMl: 'അറബി-തമിഴ് (അർവി) കൃതികൾ ദക്ഷിണേന്ത്യൻ വൈജ്ഞാനിക പാരമ്പര്യത്തെ സമ്പന്നമാക്കി.' },
      { titleMl: 'തീരദേശ ഹൈവേ യാത്രാ സൗകര്യങ്ങൾ', factMl: 'കിഴക്കൻ-പടിഞ്ഞാറൻ തീരങ്ങളെ ബന്ധിപ്പിക്കുന്ന റോഡുകൾ സൗഹൃദവും വ്യാപാരവും വളർത്തി.' },
      { titleMl: 'ജലസംരക്ഷണ കുളങ്ങളും കനാലുകളും', factMl: 'വരണ്ട സമതലങ്ങളിൽ ജലം സൂക്ഷിക്കാനുള്ള പുരാതന ഏരികളും കനാലുകളും കൃഷിയെ താങ്ങിനിർത്തി.' },
    ],
  },
  ganga_valley: {
    prefixMl: 'ഗംഗാവാലി ചരിത്ര ചുരുൾ',
    arabicHeader: 'تَارِيخُ وَادِي الْغَانْغْ',
    topics: [
      { titleMl: 'ഉത്തരേന്ത്യൻ ഗ്രാമീണ വിദ്യാഭ്യാസ മുന്നേറ്റം', factMl: 'ഗ്രാമങ്ങളിലെ കുട്ടികൾക്ക് സ്കൂളുകളും കോളേജുകളും നിർമ്മിക്കുന്നത് സമൂഹത്തിന്റെ ശോഭനമായ ഭാവി ഉറപ്പാക്കുന്നു.' },
      { titleMl: 'ശൈത്യകാല കാരുണ്യ പ്രവർത്തനങ്ങൾ', factMl: 'കടുത്ത തണുപ്പുള്ള രാത്രികളിൽ കമ്പിളിയും ചൂടുവസ്ത്രങ്ങളും എത്തിക്കുന്നത് മഹത്തായ മാനുഷിക സേവനമാണ്.' },
      { titleMl: 'നദീതട കാർഷിക സംസ്കാരം', factMl: 'ഗംഗാവാലിയിലെ ഫലഭൂയിഷ്ഠമായ സമതലങ്ങൾ നൂറ്റാണ്ടുകളായി ഇന്ത്യയുടെ ഭക്ഷ്യസുരക്ഷയ്ക്ക് കരുത്തേകി.' },
      { titleMl: 'ബഹുഭാഷാ പഠന സൗഹൃദം', factMl: 'ഉറുദു, ഹിന്ദി, അറബി, മലയാളം ഭാഷകൾ പഠിക്കുന്നത് വിദ്യാർത്ഥികൾക്ക് വിശാലമായ കാഴ്ചപ്പാട് നൽകുന്നു.' },
      { titleMl: 'ഗ്രാമീണ ലൈബ്രറി പ്രസ്ഥാനം', factMl: 'ചെറിയ വായനശാലകൾ പോലും ഒരു ഗ്രാമത്തിലെ തലമുറയുടെ അറിവിനെ പ്രകാശിപ്പിക്കും.' },
    ],
  },
  deccan_plateau: {
    prefixMl: 'ഡെക്കാൻ ചരിത്ര ചുരുൾ',
    arabicHeader: 'تَارِيخُ الدَّكَّنْ',
    topics: [
      { titleMl: 'സെൻട്രൽ യൂണിവേഴ്സിറ്റി അക്കാദമിക് പാരമ്പര്യം', factMl: 'ഡെക്കാൻ പീഠഭൂമിയിലെ സർവ്വകലാശാലകൾ രാജ്യമെമ്പാടുമുള്ള ഗവേഷകരെയും വിദ്യാർത്ഥികളെയും ഒരുമിപ്പിക്കുന്നു.' },
      { titleMl: 'TREND കരിയർ & സ്കോളർഷിപ്പ് മാർഗ്ഗനിർദ്ദേശം', factMl: 'ശരിയായ കരിയർ ഗൈഡൻസും ഉന്നത വിദ്യാഭ്യാസ പരിശീലനവും വിദ്യാർത്ഥികളെ ലക്ഷ്യത്തിലെത്തിക്കുന്നു.' },
      { titleMl: 'പീഠഭൂമി ശിലാ വാസ്തുവിദ്യ', factMl: 'ചൂടിനെ പ്രതിരോധിക്കുന്ന കരിങ്കൽ നിർമ്മിതികളും തണൽ മുറ്റങ്ങളും ഡെക്കാൻ കാമ്പസുകളുടെ സവിശേഷതയാണ്.' },
      { titleMl: 'സഹവാസ ഹോസ്റ്റൽ സൗഹൃദം', factMl: 'വിവിധ സംസ്ഥാനങ്ങളിൽ നിന്നുള്ള വിദ്യാർത്ഥികൾ ഒന്നിച്ച് പഠിക്കുകയും സഹകരിക്കുകയും ചെയ്യുന്നു.' },
      { titleMl: 'ശാസ്ത്രീയ വാനനിരീക്ഷണ പാരമ്പര്യം', factMl: 'ഭൂമിയുടെ ഭ്രമണവും സൂര്യചന്ദ്രന്മാരുടെ ചലനവും കൃത്യമായി പഠിക്കുന്നത് ജ്യോതിശാസ്ത്രത്തിന് വഴികാട്ടിയായി.' },
    ],
  },
};

const REGION_ORDER: readonly InterStateRegionId[] = [
  'kairali',
  'tamizhagam',
  'ganga_valley',
  'deccan_plateau',
];

/** Deterministically generate all 100 Collectible History Scrolls (25 per region), road/water cleared! */
export const HUNDRED_HISTORY_SCROLLS: readonly HistoryScrollSpec[] = (() => {
  const list: HistoryScrollSpec[] = [];
  let globalIdx = 1;

  for (let rIdx = 0; rIdx < REGION_ORDER.length; rIdx++) {
    const regionId = REGION_ORDER[rIdx];
    const theme = REGION_THEMES[regionId];

    for (let i = 0; i < 25; i++) {
      const topic = theme.topics[i % theme.topics.length];
      const ring = 48 + (i % 5) * 44;
      const angle = ((i * 137.508 + rIdx * 23) * Math.PI) / 180;
      const rawX = Math.cos(angle) * ring;
      const rawZ = Math.sin(angle) * ring;
      const safe = resolveSafeLandPlacement(rawX, rawZ, 1.5, 'history_scroll');

      list.push({
        id: `scroll_${regionId}_${String(i + 1).padStart(2, '0')}`,
        index: globalIdx,
        regionId,
        titleMl: `${theme.prefixMl} #${globalIdx}: ${topic.titleMl}`,
        arabicHeader: theme.arabicHeader,
        factMl: topic.factMl,
        x: Math.round(safe.x * 10) / 10,
        z: Math.round(safe.z * 10) / 10,
        rewardCoins: 15,
      });
      globalIdx++;
    }
  }
  return list;
})();

const SCROLLS_STORAGE_KEY = 'skssf_collected_history_scrolls_v1';

export function loadCollectedHistoryScrollIds(): string[] {
  try {
    const raw = window.localStorage.getItem(SCROLLS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function saveCollectedHistoryScrollIds(ids: readonly string[]): void {
  try {
    window.localStorage.setItem(SCROLLS_STORAGE_KEY, JSON.stringify(Array.from(new Set(ids))));
  } catch {
    // ignore storage quota errors
  }
}
