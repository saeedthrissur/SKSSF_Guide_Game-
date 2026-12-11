import { formatMalayalamDate as formatPostLaunchMalayalamDate } from "../../utils/malayalamDate";
import type { SeasonalEventDef } from "../wallet-coins/types";

export const SEASONAL_EVENTS_CATALOG: SeasonalEventDef[] = [
  {
    id: 'republic_jan26',
    nameMl: 'റിപ്പബ്ലിക് ദിന ഭരണഘടനാ ചാലഞ്ച് (ജനുവരി 26)',
    shortTitleMl: 'റിപ്പബ്ലിക് ദിന സ്പെഷ്യൽ',
    nameEn: 'Republic Day Constitution Cup',
    themeColor: 'amber',
    calendarType: 'gregorian',
    gregorianWindow: { month: 1, startDay: 24, endDay: 28, mainDay: 26 },
    windowLabel: 'ജനുവരി 24 – 28',
    descriptionMl: 'ഇന്ത്യൻ ഭരണഘടനയും പൗരബോധവും — റിപ്പബ്ലിക് ദിന സ്പെഷ്യൽ ഗെയിമും ക്വിസും!',
    multiplierLabel: 'പ്രത്യേക ട്രോഫി + 2 വജ്രം',
    trophyTitleMl: '🏅 ഭരണഘടനാ കാവൽ ട്രോഫി',
    specialReward: { silver: 50, gold: 25, diamond: 2 },
    specialGame: {
      titleMl: '⚖️ ഭരണഘടനാ നക്ഷത്ര ശേഖരണം',
      subtitleMl: 'നീതി, സൗഹാർദ്ദം, ഭരണഘടന ചിഹ്നങ്ങൾ ശേഖരിക്കൂ! വിദ്വേഷ മേഘങ്ങൾ ഒഴിവാക്കൂ!',
      goodIcons: ['⚖️', '📜', '⭐', '🏛️'],
      badIcons: ['🌩️', '🚫'],
      targetCount: 8,
      skyFrom: '#0F172A',
      skyTo: '#1E3A5F',
      accentHex: '#F59E0B',
    },
    questions: [
      {
        q: 'ഇന്ത്യൻ ഭരണഘടന നിലവിൽ വന്ന റിപ്പബ്ലിക് ദിനം എന്നാണ്?',
        options: ['1950 ജനുവരി 26', '1947 ആഗസ്റ്റ് 15', '1949 നവംബർ 26', '1956 നവംബർ 1'],
        correctIdx: 0,
        fact: '1950 ജനുവരി 26-നാണ് ഇന്ത്യൻ ഭരണഘടന ഔദ്യോഗികമായി നിലവിൽ വന്നത്.',
      },
      {
        q: 'ഭരണഘടനാ അവകാശ സംരക്ഷണത്തിനും നിയമസഹായത്തിനും സമസ്തയ്ക്ക് കീഴിൽ പ്രവർത്തിക്കുന്ന സെൽ?',
        options: ['സമസ്ത ലീഗൽ സെൽ (SLC)', 'സർഗ്ഗലയം', 'ഓർഗാനെറ്റ്', 'ട്രെൻഡ്'],
        correctIdx: 0,
        fact: 'സമസ്ത ലീഗൽ സെൽ (SLC) നിയമബോധവൽക്കരണവും ഭരണഘടനാ സംരക്ഷണവും നൽകുന്നു.',
      },
      {
        q: 'ഇന്ത്യൻ ഭരണഘടനയുടെ ആമുഖം (Preamble) ഉറപ്പുനൽകുന്ന പ്രധാന മൂല്യങ്ങൾ ഏവ?',
        options: [
          'നീതി, സ്വാതന്ത്ര്യം, സമത്വം, സാഹോദര്യം',
          'വ്യാപാരം മാത്രം',
          'വിഭാഗീയത',
          'നിയമലംഘനം',
        ],
        correctIdx: 0,
        fact: 'നീതി, സ്വാതന്ത്ര്യം, സമത്വം, സാഹോദര്യം എന്നിവയാണ് ഇന്ത്യൻ ഭരണഘടനയുടെ അടിസ്ഥാന ശിലകൾ.',
      },
    ],
  },
  {
    id: 'skssf_foundation_feb19',
    nameMl: 'SKSSF സ്ഥാപക ദിന ചാലഞ്ച് (ഫെബ്രുവരി 19)',
    shortTitleMl: 'ഫെബ്രുവരി 19 സ്പെഷ്യൽ',
    nameEn: 'SKSSF Foundation Day',
    themeColor: 'emerald',
    calendarType: 'gregorian',
    gregorianWindow: { month: 2, startDay: 17, endDay: 21, mainDay: 19 },
    windowLabel: 'ഫെബ്രുവരി 17 – 21',
    descriptionMl: '1989 ഫെബ്രുവരി 19-ന്റെ ഓർമ്മയിൽ സ്ഥാപക ദിന സ്പെഷ്യൽ ഗെയിമും ക്വിസും പ്രത്യേക സമ്മാനവും!',
    multiplierLabel: 'പ്രത്യേക ട്രോഫി + 2 വജ്രം',
    trophyTitleMl: '🏆 ഫെബ്രുവരി 19 പൈതൃക ട്രോഫി',
    specialReward: { silver: 60, gold: 30, diamond: 2 },
    specialGame: {
      titleMl: '🏮 1989 ദീപാലങ്കാര ശേഖരണം',
      subtitleMl: 'ജ്ഞാനദീപങ്ങളും നക്ഷത്രങ്ങളും ശേഖരിക്കൂ! ഇരുണ്ട പുകമേഘം ഒഴിവാക്കൂ!',
      goodIcons: ['🏮', '⭐', '📚', '🕌'],
      badIcons: ['🌩️', '💨'],
      targetCount: 8,
      skyFrom: '#064E3B',
      skyTo: '#0F172A',
      accentHex: '#34D399',
    },
    questions: [
      {
        q: 'SKSSF രൂപീകൃതമായത് ഏത് വർഷം, ഏത് സ്ഥലത്ത് വെച്ചാണ്?',
        options: [
          '1989 ഫെബ്രുവരി 19 · കോഴിക്കോട് സാമൂതിരി ഹൈസ്കൂൾ',
          '1987 മാർച്ച് 12 · മലപ്പുറം ടൗൺ ഹാൾ',
          '1991 ജനുവരി 26 · തിരൂർ വാഗൺ ട്രാജഡി ഹാൾ',
          '1985 ജൂൺ 26 · കോഴിക്കോട് ടാഗോർ ഹാൾ',
        ],
        correctIdx: 0,
        fact: '1989 ഫെബ്രുവരി 19-ന് കോഴിക്കോട് സാമൂതിരി ഹൈസ്കൂളിൽ വെച്ചാണ് SKSSF പിറവിയെടുത്തത്.',
      },
      {
        q: 'SKSSF-ന്റെ ഔദ്യോഗിക മുദ്രാവാക്യം (Motto) ഏതാണ്?',
        options: [
          'അറിവ് · ഐക്യം · പുരോഗതി',
          'വിജ്ഞാനം · വിനയം · സേവനം',
          'സമാധാനം · സൗഹൃദം · സഹകരണം',
          'വിദ്യാഭ്യാസം · സംസ്കാരം · നേതൃത്വം',
        ],
        correctIdx: 1,
        fact: 'വിജ്ഞാനം, വിനയം, സേവനം എന്നിവയാണ് SKSSF-ന്റെ അടിസ്ഥാന മുദ്രാവാക്യം.',
      },
      {
        q: 'SKSSF-ന്റെ ഔദ്യോഗിക മുഖപത്രമായ സത്യധാര ആരംഭിച്ച വർഷം ഏതാണ്?',
        options: ['1989', '1993', '1997', '2001'],
        correctIdx: 2,
        fact: '1997 മുതൽ SKSSF-ന്റെ ദ്വൈവാരികയായി സത്യധാര പുറത്തിറങ്ങുന്നു.',
      },
    ],
  },
  {
    id: 'ramadan_special',
    nameMl: 'റമദാൻ വിജ്ഞാന-സേവന ചാലഞ്ച്',
    shortTitleMl: 'റമദാൻ സ്പെഷ്യൽ',
    nameEn: 'Ramadan Knowledge & Relief Cup',
    themeColor: 'amber',
    calendarType: 'hijri',
    hijriMonth: 9,
    windowLabel: 'വിശുദ്ധ റമദാൻ മാസം (ഹിജ്‌റ 9)',
    descriptionMl: 'റമദാൻ മാസത്തിലെ ആത്മീയ സ്പെഷ്യൽ ഗെയിമും സഹചാരി സേവന ക്വിസും!',
    multiplierLabel: 'റമദാൻ ട്രോഫി + 2 വജ്രം',
    trophyTitleMl: '🌙 റമദാൻ നൂർ ട്രോഫി',
    specialReward: { silver: 60, gold: 30, diamond: 2 },
    specialGame: {
      titleMl: '🌙 റമദാൻ റഹ്മത്ത് വിളക്ക് ശേഖരണം',
      subtitleMl: 'ചന്ദ്രക്കല, ഫാനൂസ് വിളക്ക്, സഹചാരി സഹായപ്പെട്ടി എന്നിവ ശേഖരിക്കൂ!',
      goodIcons: ['🌙', '🏮', '🎁', '✨'],
      badIcons: ['🌩️', '🪨'],
      targetCount: 8,
      skyFrom: '#1E1B4B',
      skyTo: '#064E3B',
      accentHex: '#FBBF24',
    },
    questions: [
      {
        q: 'റമദാനിലും ദുരിതകാലത്തും രോഗികൾക്ക് ആത്മാഭിമാനം കാത്ത് സഹായം എത്തിക്കുന്ന SKSSF വിഭാഗം?',
        options: ['സഹചാരി റിലീഫ് സെൽ', 'ട്രെൻഡ്', 'സർഗ്ഗലയം', 'ഓർഗാനെറ്റ്'],
        correctIdx: 0,
        fact: 'സഹചാരി റിലീഫ് സെൽ ജാതിമത ഭേദമന്യേ ചികിത്സാ-ജീവകാരുണ്യ സഹായങ്ങൾ എത്തിക്കുന്നു.',
      },
      {
        q: 'പരസ്യ പ്രദർശനമില്ലാതെ അല്ലാഹുവിന്റെ പ്രീതിക്ക് വേണ്ടി മാത്രം സേവനം ചെയ്യുന്ന ഗുണം?',
        options: ['തവാളുഅ്', 'ഇഖ്‌ലാസ് (നിഷ്കളങ്കത)', 'തവക്കുൽ', 'സ്വബ്ർ'],
        correctIdx: 1,
        fact: 'നിഷ്കളങ്കത (ഇഖ്‌ലാസ്) ആണ് ഓരോ സേവന പ്രവർത്തനത്തിന്റെയും ജീവൻ.',
      },
      {
        q: 'വിശുദ്ധ ഖുർആൻ പാരായണവും ആത്മീയ സദസ്സുകളും ഏകോപിപ്പിക്കുന്ന SKSSF ആത്മീയ വേദി?',
        options: ['ഇബാദ് (IBAD)', 'സൈബർ വിംഗ്', 'ക്യാമ്പസ് വിംഗ്', 'മനീഷ'],
        correctIdx: 0,
        fact: 'ഇബാദ് (IBAD) ആത്മീയ സദസ്സുകൾക്കും മജ്‌ലിസുന്നൂർ പോലുള്ള കൂട്ടായ്മകൾക്കും നേതൃത്വം നൽകുന്നു.',
      },
    ],
  },
  {
    id: 'environment_june5',
    nameMl: 'ലോക പരിസ്ഥിതി ദിന ഹരിത ചാലഞ്ച് (ജൂൺ 5)',
    shortTitleMl: 'പരിസ്ഥിതി ദിന സ്പെഷ്യൽ',
    nameEn: 'World Environment Day',
    themeColor: 'emerald',
    calendarType: 'gregorian',
    gregorianWindow: { month: 6, startDay: 3, endDay: 7, mainDay: 5 },
    windowLabel: 'ജൂൺ 3 – 7',
    descriptionMl: 'ഹരിത ക്യാമ്പസും മരം നടൽ സ്വദഖയും — പരിസ്ഥിതി ദിന സ്പെഷ്യൽ ഗെയിമും ക്വിസും!',
    multiplierLabel: 'ഹരിത ട്രോഫി + 2 വജ്രം',
    trophyTitleMl: '🌱 ഹരിത ഭൂമി ട്രോഫി',
    specialReward: { silver: 50, gold: 25, diamond: 2 },
    specialGame: {
      titleMl: '🌱 ഹരിത തൈ & മഴത്തുള്ളി ശേഖരണം',
      subtitleMl: 'ചെടിത്തൈകളും ശുദ്ധ മഴത്തുള്ളികളും ശേഖരിക്കൂ! പ്ലാസ്റ്റിക് മാലിന്യം ഒഴിവാക്കൂ!',
      goodIcons: ['🌱', '💧', '🌿', '🌳'],
      badIcons: ['🛢️', '💨'],
      targetCount: 8,
      skyFrom: '#065F46',
      skyTo: '#0EA5E9',
      accentHex: '#4ADE80',
    },
    questions: [
      {
        q: 'അന്ത്യദിനം അടുത്താലും കയ്യിലൊരു ചെറിയ തൈ ഉണ്ടെങ്കിൽ എന്ത് ചെയ്യാനാണ് തിരുനബി ﷺ പഠിപ്പിച്ചത്?',
        options: [
          'അത് സുരക്ഷിതമായി സൂക്ഷിച്ചു വെക്കുക',
          'അത് ഭൂമിയിൽ നടുക',
          'മറ്റൊരാൾക്ക് കൈമാറുക',
          'വെള്ളത്തിൽ ഒഴുക്കുക',
        ],
        correctIdx: 1,
        fact: 'മരം നടൽ തുടരുന്ന ദാനധർമ്മമാണെന്നും അന്ത്യദിനം അടുത്താലും തൈ നടണമെന്നും ഹദീസിൽ പഠിപ്പിക്കുന്നു.',
      },
      {
        q: 'സമ്മേളനങ്ങളിലും ക്യാമ്പസിലും പ്ലാസ്റ്റിക് ഒഴിവാക്കി ശുചിത്വം പാലിക്കുന്ന രീതി?',
        options: ['ഗ്രീൻ പ്രോട്ടോക്കോൾ', 'ഡിജിറ്റൽ പ്രോട്ടോക്കോൾ', 'ഓഫീസ് ഡെസ്ക്', 'സിൽവർ മാപ്പ്'],
        correctIdx: 0,
        fact: 'സ്റ്റീൽ ഗ്ലാസുകളും തുണി ബാനറുകളും ഉപയോഗിക്കുന്ന ഗ്രീൻ പ്രോട്ടോക്കോൾ പരിസ്ഥിതി സംരക്ഷണത്തിന് അനിവാര്യമാണ്.',
      },
      {
        q: 'ഒഴുകുന്ന പുഴയുടെ കരയിൽ നിന്നാലും വുളൂഅ് ചെയ്യുമ്പോൾ എന്താണ് ഒഴിവാക്കേണ്ടത്?',
        options: ['തണുത്ത വെള്ളം', 'വെള്ളം അമിതമായി പാഴാക്കൽ', 'രാവിലത്തെ വുളൂഅ്', 'കൈകൾ കഴുകൽ'],
        correctIdx: 1,
        fact: 'ഒഴുകുന്ന പുഴയുടെ കരയിലാണെങ്കിലും വെള്ളം പാഴാക്കരുത് എന്നതാണ് പ്രവാചക മാതൃക.',
      },
    ],
  },
  {
    id: 'reading_june19',
    nameMl: 'വായനാദിന കിതാബ് ചാലഞ്ച് (ജൂൺ 19)',
    shortTitleMl: 'വായനാദിന സ്പെഷ്യൽ',
    nameEn: 'Reading Day Challenge',
    themeColor: 'sky',
    calendarType: 'gregorian',
    gregorianWindow: { month: 6, startDay: 17, endDay: 21, mainDay: 19 },
    windowLabel: 'ജൂൺ 17 – 21',
    descriptionMl: 'ലൈബ്രറി അദബും ദർസ് കിതാബുകളും — വായനാദിന സ്പെഷ്യൽ ഗെയിമും ക്വിസും!',
    multiplierLabel: 'വിജ്ഞാന ട്രോഫി + 2 വജ്രം',
    trophyTitleMl: '📚 അറിവിന്റെ ദീപം ട്രോഫി',
    specialReward: { silver: 50, gold: 25, diamond: 2 },
    specialGame: {
      titleMl: '📚 പറക്കും കിതാബ് ലൈബ്രറി ശേഖരണം',
      subtitleMl: 'കിതാബുകളും പേനകളും ലൈബ്രറി പെട്ടിയിലേക്ക് ശേഖരിക്കൂ! പൊടിമേഘം ഒഴിവാക്കൂ!',
      goodIcons: ['📖', '📚', '✒️', '🌟'],
      badIcons: ['🌩️', '📵'],
      targetCount: 8,
      skyFrom: '#0C4A6E',
      skyTo: '#1E293B',
      accentHex: '#38BDF8',
    },
    questions: [
      {
        q: 'ഇസ്‌ലാമിക് ലൈബ്രറിയിലെ തട്ടിൽ ഏറ്റവും മുകളിൽ ആദരവോടെ വെക്കേണ്ട ഗ്രന്ഥം?',
        options: ['ചരിത്ര ഗ്രന്ഥം', 'വിശുദ്ധ ഖുർആൻ (മുസ്ഹഫ്)', 'നിഘണ്ടു', 'വാർഷിക മാസിക'],
        correctIdx: 1,
        fact: 'ഏറ്റവും മുകളിൽ മുസ്ഹഫ്, തുടർന്ന് തഫ്സീർ, ഹദീസ്, ഫിഖ്ഹ് ക്രമത്തിലാണ് കിതാബുകൾ അടുക്കേണ്ടത്.',
      },
      {
        q: 'കേരളത്തിലെ പള്ളി ദർസുകളിൽ വ്യാപകമായി പഠിപ്പിക്കുന്ന പ്രശസ്ത ഫിഖ്ഹ് ഗ്രന്ഥം?',
        options: ['ഫത്ഹുൽ മുഈൻ (فَتْحُ الْمُعِينْ)', 'അൽ-മുഅല്ലിം', 'സത്യധാര', 'കുരുന്നുകൾ'],
        correctIdx: 0,
        fact: 'ശൈഖ് സൈനുദ്ദീൻ മഖ്ദൂം (റ) രചിച്ച ഫത്ഹുൽ മുഈൻ ദർസുകളിലെ പ്രധാന ഫിഖ്ഹ് ഗ്രന്ഥമാണ്.',
      },
      {
        q: 'അറബി വ്യാകരണത്തിലെ (നഹ്‌വ്) ക്ലാസിക് പദ്യഗ്രന്ഥം ഏതാണ്?',
        options: ['അൽഫിയ്യ ഇബ്നു മാലിക് (أَلْفِيَّةُ ابْنِ مَالِكْ)', 'താരീഖുൽ ഉമം', 'രിയാളുസ്സ്വാലിഹീൻ', 'അൽ-ബയാൻ'],
        correctIdx: 0,
        fact: 'ഇമാം ഇബ്നു മാലിക് രചിച്ച 1000 വരികളുള്ള അൽഫിയ്യ നഹ്‌വിലെ ക്ലാസിക് ഗ്രന്ഥമാണ്.',
      },
    ],
  },
  {
    id: 'independence_aug15',
    nameMl: 'സ്വാതന്ത്ര്യദിന ദേശസ്നേഹ ചാലഞ്ച് (ആഗസ്റ്റ് 15)',
    shortTitleMl: 'സ്വാതന്ത്ര്യദിന സ്പെഷ്യൽ',
    nameEn: 'Independence Day Harmony Cup',
    themeColor: 'amber',
    calendarType: 'gregorian',
    gregorianWindow: { month: 8, startDay: 13, endDay: 17, mainDay: 15 },
    windowLabel: 'ആഗസ്റ്റ് 13 – 17',
    descriptionMl: 'മതസൗഹാർദ്ദവും ഭരണഘടനാ മൂല്യങ്ങളും — സ്വാതന്ത്ര്യദിന സ്പെഷ്യൽ ഗെയിമും ക്വിസും!',
    multiplierLabel: 'സൗഹാർദ്ദ ട്രോഫി + 2 വജ്രം',
    trophyTitleMl: '🇮🇳 സ്വാതന്ത്ര്യദിന സൗഹാർദ്ദ ട്രോഫി',
    specialReward: { silver: 60, gold: 30, diamond: 2 },
    specialGame: {
      titleMl: '🇮🇳 സൗഹാർദ്ദ നക്ഷത്ര ഉത്സവം',
      subtitleMl: 'സ്വാതന്ത്ര്യദിന നക്ഷത്രങ്ങളും സമാധാന ദീപങ്ങളും ശേഖരിക്കൂ! കൊടുങ്കാറ്റ് ഒഴിവാക്കൂ!',
      goodIcons: ['🇮🇳', '⭐', '🏮', '🎗️'],
      badIcons: ['🌩️', '🚫'],
      targetCount: 8,
      skyFrom: '#7C2D12',
      skyTo: '#064E3B',
      accentHex: '#FB923C',
    },
    questions: [
      {
        q: '1995 കോഴിക്കോട് ടാഗോർ ഹാൾ പ്രഖ്യാപനത്തിലൂടെ സമസ്ത യുവാക്കൾക്ക് നൽകിയ സന്ദേശം?',
        options: [
          'വൈകാരിക പ്രകോപനം ഒഴിവാക്കി ജനാധിപത്യ സമാധാനത്തിന്റെ പാത പിന്തുടരുക',
          'സാമൂഹിക കാര്യങ്ങളിൽ നിന്ന് പൂർണ്ണമായി മാറിനിൽക്കുക',
          'പഠനം നിർത്തി യാത്രകൾ നടത്തുക',
          'കായിക മത്സരങ്ങൾ മാത്രം സംഘടിപ്പിക്കുക',
        ],
        correctIdx: 0,
        fact: 'സമാധാനവും ജനാധിപത്യ മൂല്യങ്ങളും മതസൗഹാർദ്ദവും ഉയർത്തിപ്പിടിക്കാനാണ് ടാഗോർ ഹാൾ പ്രഖ്യാപനം ആഹ്വാനം ചെയ്തത്.',
      },
      {
        q: 'ഭരണഘടനാ അവകാശ സംരക്ഷണത്തിനും നിയമസഹായത്തിനുമായി സമസ്തയ്ക്ക് കീഴിൽ പ്രവർത്തിക്കുന്ന സെൽ?',
        options: ['സമസ്ത ലീഗൽ സെൽ (SLC)', 'SKJM', 'SKMMA', 'SKSBV'],
        correctIdx: 0,
        fact: 'സമസ്ത ലീഗൽ സെൽ (SLC) നിയമസഹായവും ഭരണഘടനാ ബോധവൽക്കരണവും നൽകുന്നു.',
      },
      {
        q: 'സ്വാതന്ത്ര്യദിനത്തിൽ SKSSF യൂണിറ്റുകൾ ദേശസ്നേഹവും സൗഹാർദ്ദവും ഉയർത്താൻ നടത്തുന്ന പ്രധാന സംരംഭം?',
        options: ['മനുഷ്യജാലിക & സ്വാതന്ത്ര്യദിന സദസ്സ്', 'വാണിജ്യ മേള', 'ചലച്ചിത്ര പ്രദർശനം', 'സ്വകാര്യ യാത്ര'],
        correctIdx: 0,
        fact: 'മതസൗഹാർദ്ദവും രാജ്യസ്നേഹവും ശക്തിപ്പെടുത്തുന്ന മനുഷ്യജാലിക പോലുള്ള പരിപാടികൾ SKSSF സംഘടിപ്പിക്കുന്നു.',
      },
    ],
  },
  {
    id: 'rabiul_awwal_milad',
    nameMl: 'റബീഉൽ അവ്വൽ — നബിദിന സീറത്ത് ചാലഞ്ച്',
    shortTitleMl: 'നബിദിന സ്പെഷ്യൽ',
    nameEn: 'Rabi-ul-Awwal Milad Cup',
    themeColor: 'emerald',
    calendarType: 'hijri',
    hijriMonth: 3,
    windowLabel: 'റബീഉൽ അവ്വൽ മാസം (ഹിജ്‌റ 3)',
    descriptionMl: 'തിരുനബി ﷺ-യുടെ കാരുണ്യവും സൽസ്വഭാവവും പഠിക്കുന്ന സ്പെഷ്യൽ ഗെയിമും സീറത്ത് ക്വിസും!',
    multiplierLabel: 'സീറത്ത് ട്രോഫി + 2 വജ്രം',
    trophyTitleMl: '✨ റബീഅ് സീറത്ത് ട്രോഫി',
    specialReward: { silver: 60, gold: 30, diamond: 2 },
    specialGame: {
      titleMl: '✨ മദീന ദീപ നക്ഷത്ര ശേഖരണം',
      subtitleMl: 'സ്വർണ്ണ നക്ഷത്രങ്ങളും സദ്ഗുണ ദീപങ്ങളും ശേഖരിക്കൂ! ഇരുണ്ട മേഘം ഒഴിവാക്കൂ!',
      goodIcons: ['🕌', '✨', '🏮', '🌙'],
      badIcons: ['🌩️', '🪨'],
      targetCount: 8,
      skyFrom: '#064E3B',
      skyTo: '#134E4A',
      accentHex: '#FACC15',
    },
    questions: [
      {
        q: 'ലോകത്തിന് കാരുണ്യമായി (റഹ്മത്തൻ ലിൽ ആലമീൻ) നിയോഗിക്കപ്പെട്ട പ്രവാചകരുടെ മാതൃക നാം എങ്ങനെ പിന്തുടരണം?',
        options: [
          'സൽസ്വഭാവം, കാരുണ്യം, സത്യസന്ധത എന്നിവ നിത്യജീവിതത്തിൽ പകർത്തി',
          'പ്രസംഗങ്ങളിൽ മാത്രം പരാമർശിച്ച്',
          'തർക്കങ്ങളിലൂടെ മാത്രം',
          'മറ്റുള്ളവരെ വിമർശിച്ച്',
        ],
        correctIdx: 0,
        fact: 'തിരുനബി ﷺ പഠിപ്പിച്ച സൽസ്വഭാവവും കാരുണ്യവും ജീവിതത്തിൽ പകർത്തലാണ് യഥാർത്ഥ പ്രവാചക സ്നേഹം.',
      },
      {
        q: 'പ്രവാചക പ്രകീർത്തനമായ ബുർദയും മാപ്പിളപ്പാട്ടും ധാർമ്മിക ബോധത്തോടെ വളർത്തുന്ന SKSSF വേദി?',
        options: ['സർഗ്ഗലയം', 'വിഖായ', 'സഹചാരി', 'ഓർഗാനെറ്റ്'],
        correctIdx: 0,
        fact: 'സർഗ്ഗലയം വിദ്യാർത്ഥികളുടെ ഖിറാഅത്ത്, ബുർദ, കലിഗ്രഫി, സാഹിത്യ കഴിവുകൾ പ്രോത്സാഹിപ്പിക്കുന്നു.',
      },
      {
        q: 'ഖുർആനും ഹദീസും ശരിയായി മനസ്സിലാക്കാനുള്ള വിശ്വാസ്യതയുള്ള പരമ്പര ഏതാണ്?',
        options: [
          'നബി ﷺ → സ്വഹാബികൾ → സത്യപണ്ഡിതന്മാർ',
          'സോഷ്യൽ മീഡിയ കമന്റുകൾ മാത്രം',
          'സ്വന്തം ഊഹാപോഹങ്ങൾ',
          'അജ്ഞാത ഫോർവേഡ് സന്ദേശങ്ങൾ',
        ],
        correctIdx: 0,
        fact: 'സ്വഹാബികളിലൂടെയും സത്യപണ്ഡിതന്മാരിലൂടെയും കൈമാറിവന്ന ശുദ്ധമായ അറിവാണ് നാം മുറുകെ പിടിക്കേണ്ടത്.',
      },
    ],
  },
  {
    id: 'kerala_piravi_nov1',
    nameMl: 'കേരളപ്പിറവി മാതൃഭാഷാ ചാലഞ്ച് (നവംബർ 1)',
    shortTitleMl: 'കേരളപ്പിറവി സ്പെഷ്യൽ',
    nameEn: 'Kerala Piravi Heritage Cup',
    themeColor: 'emerald',
    calendarType: 'gregorian',
    gregorianWindow: { month: 10, startDay: 30, endDay: 31, mainDay: 1 },
    windowLabel: 'ഒക്ടോബർ 30 – നവംബർ 3',
    descriptionMl: 'മലയാള ഭാഷയും കേരള മുസ്‌ലിം പൈതൃകവും — കേരളപ്പിറവി സ്പെഷ്യൽ ഗെയിമും ക്വിസും!',
    multiplierLabel: 'പൈതൃക ട്രോഫി + 2 വജ്രം',
    trophyTitleMl: '🌴 കേരളപ്പിറവി പൈതൃക ട്രോഫി',
    specialReward: { silver: 50, gold: 25, diamond: 2 },
    specialGame: {
      titleMl: '🌴 മലയാള പൈതൃക ശേഖരണം',
      subtitleMl: 'കേരളത്തിന്റെ തെങ്ങ്, ഗ്രന്ഥം, നക്ഷത്ര ചിഹ്നങ്ങൾ ശേഖരിക്കൂ! മേഘം ഒഴിവാക്കൂ!',
      goodIcons: ['🌴', '📖', '🛶', '⭐'],
      badIcons: ['🌩️', '🪨'],
      targetCount: 8,
      skyFrom: '#065F46',
      skyTo: '#0F172A',
      accentHex: '#34D399',
    },
    questions: [
      {
        q: 'ഐക്യകേരളം (കേരളപ്പിറവി) രൂപീകൃതമായ വർഷവും തീയതിയും ഏതാണ്?',
        options: ['1956 നവംബർ 1', '1947 ആഗസ്റ്റ് 15', '1950 ജനുവരി 26', '1960 ജൂൺ 19'],
        correctIdx: 0,
        fact: '1956 നവംബർ 1-നാണ് ഐക്യകേരളം പിറവിയെടുത്തത്.',
      },
      {
        q: 'കേരളത്തിലെ മതസൗഹാർദ്ദത്തിനും വൈജ്ഞാനിക നവോത്ഥാനത്തിനും 1926 മുതൽ നേതൃത്വം നൽകുന്ന പണ്ഡിതസഭ?',
        options: ['സമസ്ത കേരള ജംഇയ്യത്തുൽ ഉലമ', 'അക്കാദമി കൗൺസിൽ', 'സാഹിത്യ ക്ലബ്ബ്', 'വ്യാപാര സമിതി'],
        correctIdx: 0,
        fact: '1926 ജൂൺ 26-ന് കോഴിക്കോട് ടൗൺ ഹാളിൽ രൂപീകൃതമായ സമസ്ത കേരളത്തിന്റെ വൈജ്ഞാനിക നവോത്ഥാനത്തിന് നേതൃത്വം നൽകുന്നു.',
      },
      {
        q: 'അറബി-മലയാള സാഹിത്യത്തിലൂടെ കേരളത്തിന് അമൂല്യ സംഭാവനകൾ നൽകിയ മാപ്പിള കലാ-സാഹിത്യ വേദി?',
        options: ['സർഗ്ഗലയം', 'വിഖായ', 'സഹചാരി', 'ഇബാദ്'],
        correctIdx: 0,
        fact: 'സർഗ്ഗലയം മാതൃഭാഷാ സാഹിത്യവും മാപ്പിള കലകളും ധാർമ്മിക മൂല്യങ്ങളോടെ വളർത്തുന്നു.',
      },
    ],
  },
];

function getCurrentHijriMonth(now: Date): number | null {
  try {
    const val = parseInt(
      new Intl.DateTimeFormat('en-u-ca-islamic', { month: 'numeric' }).format(now),
      10
    );
    return Number.isFinite(val) ? val : null;
  } catch {
    return null;
  }
}

/** Strict Real-Device-Date check: returns TRUE ONLY when today falls inside the event's actual window! */
export function isSeasonalEventLiveToday(event: SeasonalEventDef, now = new Date()): boolean {
  const m = now.getMonth() + 1;
  const d = now.getDate();

  if (event.id === 'kerala_piravi_nov1') {
    return (m === 10 && d >= 30) || (m === 11 && d <= 3);
  }
  if (event.calendarType === 'gregorian' && event.gregorianWindow) {
    return (
      m === event.gregorianWindow.month &&
      d >= event.gregorianWindow.startDay &&
      d <= event.gregorianWindow.endDay
    );
  }
  if (event.calendarType === 'hijri' && typeof event.hijriMonth === 'number') {
    const hm = getCurrentHijriMonth(now);
    return hm === event.hijriMonth;
  }
  return false;
}

/** Exact calendar days remaining until a Gregorian seasonal event opens next */
export function getDaysUntilSeasonalEvent(event: SeasonalEventDef, now = new Date()): number | null {
  if (isSeasonalEventLiveToday(event, now)) return 0;
  if (event.calendarType !== 'gregorian' || !event.gregorianWindow) return null;

  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const targetMonth = event.id === 'kerala_piravi_nov1' ? 10 : event.gregorianWindow.month;
  const targetDay = event.id === 'kerala_piravi_nov1' ? 30 : event.gregorianWindow.startDay;

  let nextStart = new Date(now.getFullYear(), targetMonth - 1, targetDay).getTime();
  if (nextStart < todayStart) {
    nextStart = new Date(now.getFullYear() + 1, targetMonth - 1, targetDay).getTime();
  }
  return Math.max(1, Math.ceil((nextStart - todayStart) / 86400000));
}

const ML_MONTHS = [
  'ജനുവരി',
  'ഫെബ്രുവരി',
  'മാർച്ച്',
  'ഏപ്രിൽ',
  'മെയ്',
  'ജൂൺ',
  'ജൂലൈ',
  'ആഗസ്റ്റ്',
  'സെപ്റ്റംബർ',
  'ഒക്ടോബർ',
  'നവംബർ',
  'ഡിസംബർ',
];

export function formatMalayalamDate(now = new Date()): string {
  return `${now.getDate()} ${ML_MONTHS[now.getMonth()] ?? ''} ${now.getFullYear()}`;
}

export interface SeasonalCalendarItem {
  event: SeasonalEventDef;
  isLiveToday: boolean;
  daysUntil: number | null;
}

export function getSeasonalCalendarSnapshot(now = new Date()): {
  todayLabelMl: string;
  year: number;
  liveEvent: SeasonalEventDef | null;
  items: SeasonalCalendarItem[];
} {
  const items: SeasonalCalendarItem[] = SEASONAL_EVENTS_CATALOG.map((event) => ({
    event,
    isLiveToday: isSeasonalEventLiveToday(event, now),
    daysUntil: getDaysUntilSeasonalEvent(event, now),
  })).sort((a, b) => {
    if (a.isLiveToday && !b.isLiveToday) return -1;
    if (!a.isLiveToday && b.isLiveToday) return 1;
    const da = a.daysUntil ?? 999;
    const db = b.daysUntil ?? 999;
    return da - db;
  });

  const live = items.find((i) => i.isLiveToday)?.event ?? null;
  return {
    todayLabelMl: formatMalayalamDate(now),
    year: now.getFullYear(),
    liveEvent: live,
    items,
  };
}

export function getActiveSeasonalEvent(now = new Date()): {
  event: SeasonalEventDef;
  isLiveWindow: boolean;
  year: number;
} {
  const snap = getSeasonalCalendarSnapshot(now);
  if (snap.liveEvent) {
    return { event: snap.liveEvent, isLiveWindow: true, year: snap.year };
  }
  return {
    event: snap.items[0]?.event ?? SEASONAL_EVENTS_CATALOG[0],
    isLiveWindow: false,
    year: snap.year,
  };
}
