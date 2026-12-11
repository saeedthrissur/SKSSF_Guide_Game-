import { LESSON_QUIZZES } from './lessonQuizzes';
import { OFFICIAL_WING_LOGOS, OfficialWingLogoId } from '../../data/officialLogos';

export type QuizQuestionKind = 'mcq' | 'emblem_match' | 'timeline_order' | 'story_context';

export interface TimelineEventItem {
  id: string;
  label: string;
  sublabel?: string;
}

export interface RichQuizQuestion {
  id: string;
  kind: QuizQuestionKind;
  badgeMl: string;
  question: string;
  options: [string, string, string, string];
  correctIdx: 0 | 1 | 2 | 3;
  explanation: string;
  /** For emblem_match questions rendered inside protected <canvas> */
  visual?: {
    visualKind: 'flag_skssf' | 'flag_samastha' | 'flag_sksbv' | 'wing_logo';
    logoId?: OfficialWingLogoId;
    imgSrc?: string;
    captionMl: string;
    accentColor?: string;
  };
  /** For interactive tap-to-order timeline questions (always 3 items in correct chronological order) */
  timelineItems?: [TimelineEventItem, TimelineEventItem, TimelineEventItem];
  /** For story_context questions */
  storyCard?: {
    titleMl: string;
    contextMl: string;
    arabicRef?: string;
  };
}

/**
 * Visual Emblem & Flag Matching Bank (rendered inside protected <canvas>)
 * Strictly peaceful, aniconic emblems/flags with zero weapon/human/animal imagery.
 */
export const EMBLEM_MATCH_QUESTIONS: RichQuizQuestion[] = [
  {
    id: 'emb_flag_skssf',
    kind: 'emblem_match',
    badgeMl: 'പതാക തിരിച്ചറിയൽ',
    question: 'മുകളിൽ കാണുന്ന നീല–വെള്ള–പച്ച ത്രിവർണ്ണ പതാകയിലെ നിറങ്ങൾ യഥാക്രമം ഏതൊക്കെ ആദർശങ്ങളെയാണ് സൂചിപ്പിക്കുന്നത്?',
    options: [
      'നീല (വിജ്ഞാനം), വെള്ള (വിനയം), പച്ച (സേവനം)',
      'നീല (സേവനം), വെള്ള (വ്യാപാരം), പച്ച (വിനോദം)',
      'നീല (കല), വെള്ള (സമ്പത്ത്), പച്ച (യാത്ര)',
      'നീല (കായികം), വെള്ള (പ്രശസ്തി), പച്ച (അധികാരം)',
    ],
    correctIdx: 0,
    explanation:
      'SKSSF-ന്റെ ഔദ്യോഗിക പതാകയിലെ നീല വിജ്ഞാനത്തെയും, വെള്ള വിനയത്തെയും, പച്ച സേവനത്തെയും പ്രതിനിധീകരിക്കുന്നു.',
    visual: {
      visualKind: 'flag_skssf',
      captionMl: 'ഔദ്യോഗിക ത്രിവർണ്ണ പതാക · തിരിച്ചറിയൂ',
      accentColor: '#059669',
    },
  },
  {
    id: 'emb_flag_samastha',
    kind: 'emblem_match',
    badgeMl: 'പതാക തിരിച്ചറിയൽ',
    question: 'ഈ ഔദ്യോഗിക പതാക ഏത് മഹത്തായ പണ്ഡിത പ്രസ്ഥാനത്തിന്റേതാണ്?',
    options: [
      'സമസ്ത കേരള ജംഇയ്യത്തുൽ ഉലമ (1926)',
      'സമസ്ത കേരള സുന്നി ബാല വേദി (1993)',
      'സമസ്ത ഇ-ലേണിംഗ് ഓൺലൈൻ മദ്രസ',
      'ഇസ്‌ലാമിക് സാഹിത്യ അക്കാദമി (ISA)',
    ],
    correctIdx: 0,
    explanation:
      '1926 ജൂൺ 26-ന് കോഴിക്കോട് രൂപീകൃതമായ സമസ്ത കേരള ജംഇയ്യത്തുൽ ഉലമയുടെ ഔദ്യോഗിക പതാകയാണിത്.',
    visual: {
      visualKind: 'flag_samastha',
      imgSrc: './assets/illustrations/image_376c67eb.png',
      captionMl: 'മാതൃപ്രസ്ഥാനത്തിന്റെ ഔദ്യോഗിക പതാക',
      accentColor: '#047857',
    },
  },
  {
    id: 'emb_flag_sksbv',
    kind: 'emblem_match',
    badgeMl: 'പതാക തിരിച്ചറിയൽ',
    question: 'മദ്രസാ വിദ്യാർത്ഥികളിൽ ധാർമ്മിക മൂല്യങ്ങളും കലാ-നേതൃത്വ കഴിവുകളും വളർത്തുന്ന ഈ പതാകയുടെ ഉടമകൾ ആരാണ്?',
    options: [
      'SKSBV · സമസ്ത കേരള സുന്നി ബാല വേദി (1993)',
      'SKJMCC · സമസ്ത കേരള ജംഇയ്യത്തുൽ മുഅല്ലിമീൻ (1959)',
      'SMF · സമസ്ത കേരള സുന്നി മഹല്ല് ഫെഡറേഷൻ (1976)',
      'SLC · സമസ്ത ലീഗൽ സെൽ',
    ],
    correctIdx: 0,
    explanation:
      '1993-ൽ രൂപീകൃതമായ സമസ്ത കേരള സുന്നി ബാല വേദി (SKSBV) കുട്ടികളുടെ പ്രഥമ സംഘടനാ കളരിയാണ്.',
    visual: {
      visualKind: 'flag_sksbv',
      imgSrc: './assets/illustrations/image_6f3b1f1a.png',
      captionMl: 'ബാലവിഭാഗത്തിന്റെ ഔദ്യോഗിക പതാക',
      accentColor: '#0284C7',
    },
  },
  {
    id: 'emb_viqaya',
    kind: 'emblem_match',
    badgeMl: 'ലോഗോ തിരിച്ചറിയൽ',
    question: 'പ്രളയത്തിലും ആശുപത്രികളിലും ദുരന്തനിവാരണത്തിലും സന്നദ്ധ സേവനം നൽകുന്ന ഈ ലോഗോ ഏത് SKSSF വിംഗിന്റേതാണ്?',
    options: [
      'വിഖായ (VIQAYA) · സന്നദ്ധ സേവന വിഭാഗം',
      'ട്രെൻഡ് (TREND) · കരിയർ ഗൈഡൻസ് വിഭാഗം',
      'സർഗലയ (Sargalayam) · കലാ-സാഹിത്യ വിഭാഗം',
      'ഓർഗനെറ്റ് (Organet) · സംഘടനാ പരിശീലനം',
    ],
    correctIdx: 0,
    explanation:
      'വിഖായ (VIQAYA) ആണ് ദുരന്തനിവാരണത്തിനും സന്നദ്ധ സേവനത്തിനുമായി സദാസന്നദ്ധരായ SKSSF വളണ്ടിയർ വിഭാഗം.',
    visual: {
      visualKind: 'wing_logo',
      logoId: 'viqaya',
      imgSrc: OFFICIAL_WING_LOGOS.viqaya.src,
      captionMl: 'SKSSF സബ് വിംഗ് ചിഹ്നം · തിരിച്ചറിയൂ',
      accentColor: '#059669',
    },
  },
  {
    id: 'emb_trend',
    kind: 'emblem_match',
    badgeMl: 'ലോഗോ തിരിച്ചറിയൽ',
    question: 'കരിയർ ഗൈഡൻസ്, സിവിൽ സർവീസ് പരിശീലനം, ഉന്നത വിദ്യാഭ്യാസ വഴികാട്ടി എന്നിവ നൽകുന്ന ഈ ചിഹ്നം ഏത് വിംഗിന്റേതാണ്?',
    options: [
      'ട്രെൻഡ് (TREND)',
      'സഹചാരി റിലീഫ് സെൽ',
      'ഇബാദ് (Ibaad)',
      'മജ്‌ലിസുന്നൂർ',
    ],
    correctIdx: 0,
    explanation:
      'TREND (Team Resource for Education & National Development) വിദ്യാർത്ഥികൾക്ക് കരിയർ-ഉന്നത പഠന മാർഗ്ഗനിർദ്ദേശം നൽകുന്നു.',
    visual: {
      visualKind: 'wing_logo',
      logoId: 'trend',
      imgSrc: OFFICIAL_WING_LOGOS.trend.src,
      captionMl: 'വിദ്യാഭ്യാസ-കരിയർ വിംഗ് ചിഹ്നം',
      accentColor: '#0284C7',
    },
  },
  {
    id: 'emb_sahachari',
    kind: 'emblem_match',
    badgeMl: 'ലോഗോ തിരിച്ചറിയൽ',
    question: 'നിർധന രോഗികൾക്ക് ചികിത്സാ സഹായവും ഡയാലിസിസ്-കാൻസർ കെയർ പിന്തുണയും നൽകുന്ന ഈ ചിഹ്നം ഏതാണ്?',
    options: [
      'സഹചാരി SKSSF റിലീഫ് സെൽ',
      'സൈബർ വിംഗ് (Cyber Wing)',
      'ക്യാമ്പസ് വിംഗ് (Campus Wing)',
      'ത്വലബ വിംഗ് (Twalaba Wing)',
    ],
    correctIdx: 0,
    explanation:
      '“ആതുരസേവനത്തിന് സഹചാരി” എന്ന സന്ദേശവുമായി റമളാൻ ആദ്യ വെള്ളി ഫണ്ടിലൂടെ കാരുണ്യ സേവനം നടത്തുന്ന സെല്ലാണിത്.',
    visual: {
      visualKind: 'wing_logo',
      logoId: 'sahachari',
      imgSrc: OFFICIAL_WING_LOGOS.sahachari.src,
      captionMl: 'കാരുണ്യ-ആതുരസേവന ചിഹ്നം',
      accentColor: '#0D9488',
    },
  },
  {
    id: 'emb_skimvb',
    kind: 'emblem_match',
    badgeMl: 'ലോഗോ തിരിച്ചറിയൽ',
    question: '1951-ൽ സ്ഥാപിതമായി 11,000-ത്തിലധികം മദ്രസകൾക്ക് ഏകീകൃത സിലബസ് നൽകുന്ന ഈ ബോർഡിന്റെ ചിഹ്നം തിരിച്ചറിയൂ:',
    options: [
      'SKIMVB · സമസ്ത കേരള ഇസ്‌ലാം മത വിദ്യാഭ്യാസ ബോർഡ്',
      'SNEC · സമസ്ത നാഷണൽ എജ്യുക്കേഷൻ കൗൺസിൽ',
      'SKMMA · മദ്രസാ മാനേജ്മെന്റ് അസോസിയേഷൻ',
      'SKICR · ഓൺലൈൻ ക്ലാസ് റൂം',
    ],
    correctIdx: 0,
    explanation:
      '1951 സെപ്റ്റംബർ 17-ന് രൂപീകൃതമായ SKIMVB ലോകത്തെ ഏറ്റവും വലിയ മദ്രസാ വിദ്യാഭ്യാസ ശൃംഖലകളിലൊന്നാണ്.',
    visual: {
      visualKind: 'wing_logo',
      logoId: 'skimvb',
      imgSrc: OFFICIAL_WING_LOGOS.skimvb.src,
      captionMl: 'മദ്രസാ വിദ്യാഭ്യാസ ബോർഡ് ചിഹ്നം',
      accentColor: '#047857',
    },
  },
  {
    id: 'emb_cyber',
    kind: 'emblem_match',
    badgeMl: 'ലോഗോ തിരിച്ചറിയൽ',
    question: 'സോഷ്യൽ മീഡിയയിൽ സൈബർ മര്യാദയും ഫാക്ട് ചെക്കിംഗും ഡിജിറ്റൽ ബോധവൽക്കരണവും നയിക്കുന്ന ഈ ചിഹ്നം ഏതാണ്?',
    options: [
      'SKSSF സൈബർ വിംഗ് (Cyber Wing)',
      'MEEM മെഡിക്കൽ വിംഗ്',
      'IFC ഫാമിലി ക്ലസ്റ്റർ',
      'അൽബിർ പ്രീ-സ്കൂൾ',
    ],
    correctIdx: 0,
    explanation:
      'സൈബർ വിംഗ് ഡിജിറ്റൽ ലോകത്ത് സത്യസന്ധമായ വിവരങ്ങളും “തർക്കുൽ മാലായഅ്നി” എന്ന മാന്യമായ സൈബർ മര്യാദയും പ്രചരിപ്പിക്കുന്നു.',
    visual: {
      visualKind: 'wing_logo',
      logoId: 'cyber',
      imgSrc: OFFICIAL_WING_LOGOS.cyber.src,
      captionMl: 'ഡിജിറ്റൽ & മീഡിയ വിംഗ് ചിഹ്നം',
      accentColor: '#1D4ED8',
    },
  },
  {
    id: 'emb_sathyadhara',
    kind: 'emblem_match',
    badgeMl: 'ലോഗോ തിരിച്ചറിയൽ',
    question: '1997 മുതൽ “വെറും വായനയല്ല, നട്ടെല്ലുള്ള നിലപാടുകൾ” എന്ന മുദ്രാവാക്യവുമായി പുറത്തിറങ്ങുന്ന ഈ പ്രസിദ്ധീകരണം ഏതാണ്?',
    options: [
      'സത്യധാര ദ്വൈവാരിക',
      'സുപ്രഭാതം ദിനപത്രം',
      'കുരുന്നുകൾ മാസിക',
      'അൽ-മുഅല്ലിം മാസിക',
    ],
    correctIdx: 0,
    explanation:
      'സത്യധാര ദ്വൈവാരികയാണ് SKSSF-ന്റെ ഔദ്യോഗിക മുഖപത്രം.',
    visual: {
      visualKind: 'wing_logo',
      logoId: 'sathyadhara',
      imgSrc: OFFICIAL_WING_LOGOS.sathyadhara.src,
      captionMl: 'SKSSF ഔദ്യോഗിക പ്രസിദ്ധീകരണ ചിഹ്നം',
      accentColor: '#B45309',
    },
  },
  {
    id: 'emb_ibad',
    kind: 'emblem_match',
    badgeMl: 'ലോഗോ തിരിച്ചറിയൽ',
    question: 'ആത്മീയ പ്രബോധനം, ദഅ്‌വ പരിശീലനം, ലഹരിവിരുദ്ധ ധാർമ്മിക ക്യാമ്പുകൾ എന്നിവ നയിക്കുന്ന ഈ ചിഹ്നം ഏതാണ്?',
    options: [
      'ഇബാദ് (Ibaad)',
      'മനീഷ (Maneesha)',
      'ഓർഗനെറ്റ് (Organet)',
      'സഹചാരി',
    ],
    correctIdx: 0,
    explanation:
      'ഇബാദ് (Ibaad) വിംഗ് ആത്മീയ ശുദ്ധീകരണവും ധാർമ്മിക പ്രബോധനവും യുവതലമുറയിലേക്ക് എത്തിക്കുന്നു.',
    visual: {
      visualKind: 'wing_logo',
      logoId: 'ibad',
      imgSrc: OFFICIAL_WING_LOGOS.ibad.src,
      captionMl: 'ആത്മീയ & ദഅ്‌വ വിംഗ് ചിഹ്നം',
      accentColor: '#047857',
    },
  },
];

/**
 * Interactive Timeline Ordering Bank (3 chronological milestones per question)
 * Learners tap milestones in 1 -> 2 -> 3 chronological order!
 */
export const TIMELINE_ORDER_QUESTIONS: RichQuizQuestion[] = [
  {
    id: 'tl_core_milestones',
    kind: 'timeline_order',
    badgeMl: 'കാലക്രമം അടുക്കാം',
    question: 'സമസ്തയുടെയും SKSSF-ന്റെയും പ്രധാന ചരിത്ര വർഷങ്ങൾ ആദ്യം മുതൽ അവസാനം വരെ (1 → 2 → 3) ശരിയായ കാലക്രമത്തിൽ തൊട്ടു തിരഞ്ഞെടുക്കൂ:',
    options: [
      '1926 സമസ്ത → 1951 SKIMVB → 1989 SKSSF',
      '1951 SKIMVB → 1926 സമസ്ത → 1989 SKSSF',
      '1989 SKSSF → 1951 SKIMVB → 1926 സമസ്ത',
      '1926 സമസ്ത → 1989 SKSSF → 1951 SKIMVB',
    ],
    correctIdx: 0,
    explanation:
      '1926 ജൂൺ 26-ന് സമസ്തയും, 1951 സെപ്റ്റംബർ 17-ന് വിദ്യാഭ്യാസ ബോർഡും (SKIMVB), 1989 ഫെബ്രുവരി 19-ന് SKSSF-ഉം രൂപീകൃതമായി.',
    timelineItems: [
      { id: 't1', label: 'സമസ്ത കേരള ജംഇയ്യത്തുൽ ഉലമ രൂപീകരണം', sublabel: '1926 · കോഴിക്കോട്' },
      { id: 't2', label: 'വിദ്യാഭ്യാസ ബോർഡ് (SKIMVB) സ്ഥാപനം', sublabel: '1951 · വളാഞ്ചേരി' },
      { id: 't3', label: 'SKSSF വിദ്യാർത്ഥി പ്രസ്ഥാനം പിറവി', sublabel: '1989 · സാമൂതിരി ഹൈസ്കൂൾ' },
    ],
  },
  {
    id: 'tl_sister_orgs',
    kind: 'timeline_order',
    badgeMl: 'കാലക്രമം അടുക്കാം',
    question: 'സമസ്തയുടെ പോഷക-വിദ്യാഭ്യാസ ഘടകങ്ങൾ രൂപീകൃതമായ കൃത്യമായ കാലക്രമം (1 → 2 → 3) അടുക്കൂ:',
    options: [
      '1959 SKJMCC → 1976 SMF → 1993 SKSBV',
      '1976 SMF → 1959 SKJMCC → 1993 SKSBV',
      '1993 SKSBV → 1976 SMF → 1959 SKJMCC',
      '1959 SKJMCC → 1993 SKSBV → 1976 SMF',
    ],
    correctIdx: 0,
    explanation:
      '1959-ൽ മുഅല്ലിം കൗൺസിൽ (SKJMCC), 1976-ൽ സുന്നി മഹല്ല് ഫെഡറേഷൻ (SMF), 1993-ൽ ബാലവേദി (SKSBV) എന്നിവ നിലവിൽ വന്നു.',
    timelineItems: [
      { id: 's1', label: 'SKJMCC മുഅല്ലിം കേന്ദ്ര കൗൺസിൽ', sublabel: '1959 · അധ്യാപക കൂട്ടായ്മ' },
      { id: 's2', label: 'SMF സുന്നി മഹല്ല് ഫെഡറേഷൻ', sublabel: '1976 · മഹല്ല് ശാക്തീകരണം' },
      { id: 's3', label: 'SKSBV സുന്നി ബാല വേദി', sublabel: '1993 · മദ്രസാ ബാലവിഭാഗം' },
    ],
  },
  {
    id: 'tl_knowledge_chain',
    kind: 'timeline_order',
    badgeMl: 'കാലക്രമം അടുക്കാം',
    question: 'അഹ്ലുസ്സുന്നത്തി വൽ ജമാഅത്തിന്റെ ശുദ്ധമായ അറിവ് കൈമാറ്റ പരമ്പര ശരിയായ ക്രമത്തിൽ (1 → 2 → 3) അടുക്കൂ:',
    options: [
      'മുഹമ്മദ് നബി ﷺ → സ്വഹാബികൾ رَضِيَ اللّٰهُ عَنْهُمْ → താബിഉകളും സത്യപണ്ഡിതന്മാരും',
      'താബിഉകൾ → മുഹമ്മദ് നബി ﷺ → സ്വഹാബികൾ رَضِيَ اللّٰهُ عَنْهُمْ',
      'സ്വഹാബികൾ رَضِيَ اللّٰهُ عَنْهُمْ → മുഹമ്മദ് നബി ﷺ → സത്യപണ്ഡിതന്മാർ',
      'സത്യപണ്ഡിതന്മാർ → സ്വഹാബികൾ رَضِيَ اللّٰهُ عَنْهُمْ → മുഹമ്മദ് നബി ﷺ',
    ],
    correctIdx: 0,
    explanation:
      'പ്രവാചകർ ﷺ പഠിപ്പിച്ച ഖുർആനും സുന്നത്തും സ്വഹാബികൾ رَضِيَ اللّٰهُ عَنْهُمْ വഴിയും താബിഉകളായ സത്യപണ്ഡിതന്മാരിലൂടെയും സുരക്ഷിതമായി നമ്മിലേക്കെത്തി.',
    timelineItems: [
      { id: 'k1', label: 'മുഹമ്മദ് നബി ﷺ (പ്രവാചക അധ്യാപനം)', sublabel: 'ഖുർആൻ & സുന്നത്ത്' },
      { id: 'k2', label: 'സ്വഹാബികൾ رَضِيَ اللّٰهُ عَنْهُمْ', sublabel: 'നേരിട്ടുള്ള ശിഷ്യപരമ്പര' },
      { id: 'k3', label: 'താബിഉകളും സത്യപണ്ഡിതന്മാരും', sublabel: 'ആധികാരിക വൈജ്ഞാനിക ശൃംഖല' },
    ],
  },
  {
    id: 'tl_org_hierarchy',
    kind: 'timeline_order',
    badgeMl: 'ഘടനാ ക്രമം അടുക്കാം',
    question: 'SKSSF സംഘടനാ സംവിധാനം അടിത്തട്ടിൽ നിന്ന് മുകളിലേക്ക് (1 → 2 → 3) ശരിയായ ക്രമത്തിൽ അടുക്കൂ:',
    options: [
      'യൂണിറ്റ് കമ്മിറ്റി → മേഖല / ക്ലസ്റ്റർ → ജില്ലാ & സ്റ്റേറ്റ് കമ്മിറ്റി',
      'സ്റ്റേറ്റ് കമ്മിറ്റി → യൂണിറ്റ് കമ്മിറ്റി → മേഖലാ കമ്മിറ്റി',
      'മേഖലാ കമ്മിറ്റി → യൂണിറ്റ് കമ്മിറ്റി → ജില്ലാ കമ്മിറ്റി',
      'ജില്ലാ കമ്മിറ്റി → മേഖലാ കമ്മിറ്റി → യൂണിറ്റ് കമ്മിറ്റി',
    ],
    correctIdx: 0,
    explanation:
      'മഹല്ല് തലത്തിലെ യൂണിറ്റ് കമ്മിറ്റിയാണ് അടിത്തറ; അതിന് മുകളിൽ ക്ലസ്റ്റർ/മേഖല, തുടർന്ന് ജില്ല, സ്റ്റേറ്റ് കമ്മിറ്റികൾ പ്രവർത്തിക്കുന്നു.',
    timelineItems: [
      { id: 'h1', label: 'യൂണിറ്റ് കമ്മിറ്റി (15 അംഗ സമിതി)', sublabel: 'അടിസ്ഥാന ഘടകം' },
      { id: 'h2', label: 'ക്ലസ്റ്റർ & മേഖലാ കമ്മിറ്റി', sublabel: 'പ്രാദേശിക ഏകോപനം' },
      { id: 'h3', label: 'ജില്ലാ & സ്റ്റേറ്റ് കമ്മിറ്റി', sublabel: 'ഉന്നത നേതൃത്വം' },
    ],
  },
  {
    id: 'tl_skssf_growth',
    kind: 'timeline_order',
    badgeMl: 'കാലക്രമം അടുക്കാം',
    question: 'SKSSF ചരിത്രത്തിലെ ശ്രദ്ധേയ നാഴികക്കല്ലുകൾ ശരിയായ വർഷക്രമത്തിൽ (1 → 2 → 3) അടുക്കൂ:',
    options: [
      '1989 SKSSF രൂപീകരണം → 1995 ടാഗോർ ഹാൾ പ്രഖ്യാപനം → 1997 സത്യധാര ദ്വൈവാരിക',
      '1995 ടാഗോർ ഹാൾ പ്രഖ്യാപനം → 1989 SKSSF രൂപീകരണം → 1997 സത്യധാര',
      '1997 സത്യധാര → 1995 ടാഗോർ ഹാൾ പ്രഖ്യാപനം → 1989 SKSSF',
      '1989 SKSSF → 1997 സത്യധാര → 1995 ടാഗോർ ഹാൾ പ്രഖ്യാപനം',
    ],
    correctIdx: 0,
    explanation:
      '1989-ൽ SKSSF പിറവിയെടുത്തു; 1995-ൽ കോഴിക്കോട് ടാഗോർ ഹാളിൽ സമാധാന-വിജ്ഞാന പ്രഖ്യാപനവും, 1997-ൽ സത്യധാര ദ്വൈവാരികയും ആരംഭിച്ചു.',
    timelineItems: [
      { id: 'g1', label: 'SKSSF രൂപീകരണം', sublabel: '1989 ഫെബ്രുവരി 19' },
      { id: 'g2', label: 'കോഴിക്കോട് ടാഗോർ ഹാൾ പ്രഖ്യാപനം', sublabel: '1995 · ശംസുൽ ഉലമ നَوَّرَ اللّٰهُ مَرْقَدَهُ' },
      { id: 'g3', label: 'സത്യധാര ദ്വൈവാരിക തുടക്കം', sublabel: '1997 · ഔദ്യോഗിക മുഖപത്രം' },
    ],
  },
  {
    id: 'tl_higher_ed',
    kind: 'timeline_order',
    badgeMl: 'കാലക്രമം അടുക്കാം',
    question: 'സമസ്തയുടെ വൈജ്ഞാനിക യാത്രയിലെ പ്രധാന ഘട്ടങ്ങൾ ആദ്യം മുതൽ അവസാനം വരെ (1 → 2 → 3) അടുക്കൂ:',
    options: [
      '1926 സമസ്ത സ്ഥാപനം → 1963 പട്ടിക്കാട് ജാമിഅ നൂരിയ്യ → ആധുനിക സമസ്ത ഇ-ലേണിംഗ്',
      '1963 ജാമിഅ നൂരിയ്യ → 1926 സമസ്ത സ്ഥാപനം → സമസ്ത ഇ-ലേണിംഗ്',
      'സമസ്ത ഇ-ലേണിംഗ് → 1963 ജാമിഅ നൂരിയ്യ → 1926 സമസ്ത സ്ഥാപനം',
      '1926 സമസ്ത സ്ഥാപനം → സമസ്ത ഇ-ലേണിംഗ് → 1963 ജാമിഅ നൂരിയ്യ',
    ],
    correctIdx: 0,
    explanation:
      '1926-ൽ സമസ്തയും 1963-ൽ പട്ടിക്കാട് ജാമിഅ നൂരിയ്യയും സ്ഥാപിതമായി; ഇന്ന് 26+ രാജ്യങ്ങളിലേക്ക് സമസ്ത ഇ-ലേണിംഗ് വ്യാപിച്ചിരിക്കുന്നു.',
    timelineItems: [
      { id: 'e1', label: 'സമസ്ത സ്ഥാപനം', sublabel: '1926 · വരക്കൽ തങ്ങൾ نَوَّرَ اللّٰهُ مَرْقَدَهُ' },
      { id: 'e2', label: 'പട്ടിക്കാട് ജാമിഅ നൂരിയ്യ', sublabel: '1963 · ഉന്നത മതപഠന കേന്ദ്രം' },
      { id: 'e3', label: 'സമസ്ത ഇ-ലേണിംഗ് ഗ്ലോബൽ മദ്രസ', sublabel: '26+ രാജ്യങ്ങളിൽ ഡിജിറ്റൽ പഠനം' },
    ],
  },
];

/**
 * Story Context Application Questions (with Arabic tashkeel & honorifics)
 */
export const STORY_CONTEXT_QUESTIONS: RichQuizQuestion[] = [
  {
    id: 'st_ikhlas_umar',
    kind: 'story_context',
    badgeMl: 'കഥാ സന്ദർഭ ചോദ്യം',
    storyCard: {
      titleMl: 'നിശ്ശബ്ദ സേവനത്തിന്റെ മാതൃക',
      contextMl:
        'മദീനയിലെ രാത്രിയിൽ യാത്രക്കാർക്ക് ആരും കാണാതെ വെള്ളവും ഭക്ഷണവും എത്തിച്ചുകൊടുത്ത ഉമർ رَضِيَ اللّٰهُ عَنْهُ വിന്റെ മാതൃകയാണ് നമ്മുടെ യൂണിറ്റ് പ്രവർത്തകർക്ക് പ്രചോദനം. നാട്ടിൽ നിർധന രോഗിക്കായി സഹായം എത്തിക്കുമ്പോൾ എങ്ങനെയാണ് പെരുമാറേണ്ടത്?',
      arabicRef: 'الْإِخْلَاصُ لِلّٰهِ تَعَالَى',
    },
    question: 'ഈ കഥാ സന്ദർഭത്തിൽ ഒരു SKSSF പ്രവർത്തകൻ സ്വീകരിക്കേണ്ട ഏറ്റവും ഉത്തമമായ സമീപനം ഏതാണ്?',
    options: [
      'രോഗിയുടെ ആത്മാഭിമാനം കാത്ത്, പരസ്യ-പ്രദർശനങ്ങളില്ലാതെ അല്ലാഹുവിന്റെ പ്രീതി മാത്രം കരുതി സഹായിക്കുക',
      'സഹായം നൽകുന്നതിന് മുമ്പ് സോഷ്യൽ മീഡിയയിൽ ഫോട്ടോ എടുത്ത് പ്രചരിപ്പിക്കുക',
      'അംഗീകാരം ഉറപ്പുള്ള വേദികളിൽ മാത്രം സഹായം വിതരണം ചെയ്യുക',
      'സഹായത്തിന് പകരമായി വ്യക്തിപരമായ പ്രശംസ ആവശ്യപ്പെടുക',
    ],
    correctIdx: 0,
    explanation:
      'ഇഖ്‌ലാസ് (നിഷ്കളങ്കത) ആണ് കാരുണ്യ സേവനത്തിന്റെ ജീവൻ. സഹചാരി റിലീഫ് സെൽ ഉൾപ്പെടെയുള്ള പ്രവർത്തനങ്ങൾ ആത്മാഭിമാനം സംരക്ഷിച്ചാണ് നടക്കേണ്ടത്.',
  },
  {
    id: 'st_cyber_adab',
    kind: 'story_context',
    badgeMl: 'കഥാ സന്ദർഭ ചോദ്യം',
    storyCard: {
      titleMl: 'ഡിജിറ്റൽ ലോകത്തെ സമാധാന മര്യാദ',
      contextMl:
        'നാട്ടിലെ ഒരു വിദ്യാർത്ഥി ഗ്രൂപ്പിൽ പ്രകോപനപരമായ വ്യാജവാർത്ത പ്രചരിക്കുന്നത് നിങ്ങൾ കാണുന്നു. മുഹമ്മദ് നബി ﷺ പഠിപ്പിച്ച അനാവശ്യ കാര്യങ്ങൾ ഒഴിവാക്കാനുള്ള (تَرْكُ مَا لَا يَعْنِيهِ) മര്യാദ ഓർമ്മിച്ചുകൊണ്ട് നിങ്ങൾ എന്ത് ചെയ്യും?',
      arabicRef: 'مِنْ حُسْنِ إِسْلَامِ الْمَرْءِ تَرْكُهُ مَا لَا يَعْنِيهِ',
    },
    question: 'ഈ സാഹചര്യത്തിൽ ശരിയായ സൈബർ മര്യാദ ഏതാണ്?',
    options: [
      'പ്രകോപന തർക്കങ്ങളിൽ വീഴാതെ വ്യാജവാർത്ത പ്രചരിപ്പിക്കുന്നത് നിർത്തി, സത്യസന്ധമായ അറിവ് ശാന്തമായി പങ്കുവെക്കുക',
      'കടുത്ത വാക്കുകൾ ഉപയോഗിച്ച് കമന്റ് ബോക്സിൽ നീണ്ട തർക്കത്തിൽ ഏർപ്പെടുക',
      'സ്ഥിരീകരിക്കാതെ തന്നെ കൂടുതൽ ഗ്രൂപ്പുകളിലേക്ക് ഫോർവേഡ് ചെയ്യുക',
      'അനാവശ്യ വിമർശന പോസ്റ്റുകൾക്ക് താഴെ പരിഹാസ കമന്റുകൾ ഇടുക',
    ],
    correctIdx: 0,
    explanation:
      'വേണ്ടാത്ത തർക്കങ്ങളിൽ നിന്ന് അകന്നുനിൽക്കുന്ന “തർക്കുൽ മാലായഅ്നി” ആണ് ഉത്തമ സൈബർ മര്യാദ.',
  },
  {
    id: 'st_unit_harmony',
    kind: 'story_context',
    badgeMl: 'കഥാ സന്ദർഭ ചോദ്യം',
    storyCard: {
      titleMl: 'മഹല്ലിലെ യൂണിറ്റ് രൂപീകരണം',
      contextMl:
        'നിങ്ങളുടെ പ്രദേശത്ത് പുതിയൊരു SKSSF യൂണിറ്റ് തുടങ്ങാൻ വിദ്യാർത്ഥികൾ ആഗ്രഹിക്കുന്നു. ചില പ്രാദേശിക സംശയങ്ങളും തെറ്റിദ്ധാരണകളും ഉണ്ടായപ്പോൾ ശംസുൽ ഉലമ نَوَّرَ اللّٰهُ مَرْقَدَهُ പഠിപ്പിച്ച വിനയത്തിന്റെ പാത നിങ്ങൾ ഓർക്കുന്നു.',
      arabicRef: 'الْعِلْمُ وَالتَّوَاضُعُ وَالْخِدْمَةُ',
    },
    question: 'യൂണിറ്റ് പ്രവർത്തനം മനോഹരമായി ആരംഭിക്കാൻ ഏറ്റവും ശരിയായ നടപടി ഏതാണ്?',
    options: [
      'മഹല്ല് ഖത്തീബ് ഉസ്താദുമാരോടും മേഖലാ/ക്ലസ്റ്റർ നേതൃത്വത്തോടും വിനയത്തോടെ ആലോചിച്ച് 15 അംഗ കമ്മിറ്റി രൂപീകരിക്കുക',
      'ആരോടും ആലോചിക്കാതെ സ്വന്തം നിലയിൽ പോസ്റ്റർ ഒട്ടിച്ച് തർക്കിക്കുക',
      'സംശയങ്ങൾ കേട്ടയുടൻ പഠന-സേവന ശ്രമങ്ങൾ പൂർണ്ണമായി ഉപേക്ഷിക്കുക',
      'ഔദ്യോഗിക ഓർഗാനെറ്റ് രജിസ്ട്രേഷൻ ഇല്ലാതെ അനൗദ്യോഗികമായി മാത്രം പ്രവർത്തിക്കുക',
    ],
    correctIdx: 0,
    explanation:
      'ഉസ്താദുമാരുടെയും മേഖലാ-ജില്ലാ നേതൃത്വത്തിന്റെയും മാർഗ്ഗനിർദ്ദേശത്തോടെ 15 അംഗ സമിതിയും ഓർഗാനെറ്റ് രജിസ്ട്രേഷനുമാണ് ശരിയായ മാർഗ്ഗം.',
  },
  {
    id: 'st_transparency',
    kind: 'story_context',
    badgeMl: 'കഥാ സന്ദർഭ ചോദ്യം',
    storyCard: {
      titleMl: 'മജ്‌ലിസുന്നൂർ & സുതാര്യമായ കണക്ക്',
      contextMl:
        'പാണക്കാട് സയ്യിദ് ഹൈദരലി ശിഹാബ് തങ്ങൾ نَوَّرَ اللّٰهُ مَرْقَدَهُ തുടക്കമിട്ട മജ്‌ലിസുന്നൂർ സദസ്സ് യൂണിറ്റിൽ വിജയകരമായി പൂർത്തിയായി. ചീരണി വിതരണവും മൈക്ക്-പന്തൽ ചെലവുകളും കഴിഞ്ഞു.',
      arabicRef: 'الْأَمَانَةُ وَالشَّفَافِيَّةُ',
    },
    question: 'പരിപാടിക്ക് ശേഷം ട്രഷററും കമ്മിറ്റിയും നിർബന്ധമായും ചെയ്യേണ്ട ഉത്തരവാദിത്തം എന്താണ്?',
    options: [
      'ഹദിയ-സംഭാവന വരവുകളും ചീരണി ഉൾപ്പെടെയുള്ള ചെലവുകളും നീക്കിയിരിപ്പും കൃത്യമായി എഴുതി യോഗത്തിൽ അവതരിപ്പിക്കുക',
      'കണക്കുകൾ ഓർമ്മയിൽ മാത്രം സൂക്ഷിച്ച് അടുത്ത പരിപാടിയിലേക്ക് കടക്കുക',
      'ചെലവുകളുടെ രസീതുകൾ സൂക്ഷിക്കാതെ ഏകദേശ തുക മാത്രം പറയുക',
      'വരവ് കണക്ക് മാത്രം എഴുതി ചെലവ് വിവരങ്ങൾ ഒഴിവാക്കുക',
    ],
    correctIdx: 0,
    explanation:
      'അമാനത്തും സുതാര്യതയുമാണ് പൊതുപ്രവർത്തനത്തിന്റെ വിശ്വാസ്യത; എല്ലാ വരവ്-ചെലവ് കണക്കുകളും വ്യക്തമായി അവതരിപ്പിക്കണം.',
  },
  {
    id: 'st_library_adab',
    kind: 'story_context',
    badgeMl: 'കഥാ സന്ദർഭ ചോദ്യം',
    storyCard: {
      titleMl: 'കിതാബുകളോടുള്ള ആദരവ് (അദബ്)',
      contextMl:
        'യൂണിറ്റ് വായനശാലയിലേക്ക് പുതിയ വിശുദ്ധ ഖുർആൻ (മുസ്ഹഫ്), തഫ്സീർ, ഹദീസ് കിതാബുകൾ, ചരിത്ര പുസ്തകങ്ങൾ എന്നിവ എത്തി. അവ അലമാരയിൽ അടുക്കാനുള്ള ചുമതല നിങ്ങൾക്കാണ്.',
      arabicRef: 'أَدَبُ الْعِلْمِ وَالْكُتُبِ',
    },
    question: 'ഇസ്‌ലാമിക ഗ്രന്ഥ അദബ് പ്രകാരം കിതാബുകൾ എങ്ങനെ അടുക്കണം?',
    options: [
      'ഏറ്റവും മുകളിൽ വിശുദ്ധ ഖുർആൻ (മുസ്ഹഫ്), തുടർന്ന് തഫ്സീർ, ഹദീസ്, ഫിഖ്ഹ്, ചരിത്രം എന്ന ആദരവുള്ള ക്രമത്തിൽ',
      'പുസ്തകങ്ങളുടെ വലുപ്പവും കവർ നിറവും മാത്രം നോക്കി ഏത് തട്ടിലും വെക്കാം',
      'മാസികകൾക്ക് താഴെയായി മതഗ്രന്ഥങ്ങൾ അടുക്കി വെക്കാം',
      'ഏറ്റവും താഴത്തെ തട്ടിൽ ഖുർആനും മുകളിൽ പത്രങ്ങളും വെക്കാം',
    ],
    correctIdx: 0,
    explanation:
      'അറിവിനോടും വിശുദ്ധ ഗ്രന്ഥങ്ങളോടുമുള്ള ആദരവ് (അദബ്) വിശ്വാസിയുടെ സവിശേഷ ഗുണമാണ്.',
  },
  {
    id: 'st_quiet_zone',
    kind: 'story_context',
    badgeMl: 'കഥാ സന്ദർഭ ചോദ്യം',
    storyCard: {
      titleMl: 'പൊതുസേവനത്തിലെ സാമൂഹിക മര്യാദ',
      contextMl:
        'സമ്മേളനത്തിന്റെ അനൗൺസ്‌മെന്റ് വാഹനം ഒരു സ്കൂളിന്റെയും ആശുപത്രിയുടെയും മുന്നിലൂടെ കടന്നുപോകുകയാണ്. റോഡിലെ യാത്രക്കാർക്കും രോഗികൾക്കും വിദ്യാർത്ഥികൾക്കും ശല്യമുണ്ടാകരുതെന്നതാണ് SKSSF-ന്റെ കർശന നിർദ്ദേശം.',
      arabicRef: 'لَا ضَرَرَ وَلَا ضِرَارَ',
    },
    question: 'സ്കൂൾ/ആശുപത്രി നിശ്ശബ്ദ മേഖലയിൽ എത്തുമ്പോൾ പ്രവർത്തകർ എന്ത് ചെയ്യണം?',
    options: [
      'ലൗഡ്‌സ്പീക്കർ താൽക്കാലികമായി ഓഫ് ചെയ്ത് വേഗത കുറച്ച് ശാന്തമായി കടന്നുപോകുക',
      'കൂടുതൽ ഉച്ചത്തിൽ മൈക്ക് വെച്ച് വേഗത്തിൽ ഓടിച്ചുപോകുക',
      'വാഹനം ആശുപത്രി ഗേറ്റിന് മുന്നിൽ നിർത്തി പ്രസംഗം നടത്തുക',
      'നിശ്ശബ്ദ മേഖല ബോർഡ് അവഗണിച്ച് സാധാരണ പോലെ തുടരുക',
    ],
    correctIdx: 0,
    explanation:
      'മറ്റുള്ളവർക്ക് ഒരു ബുദ്ധിമുട്ടും ഉണ്ടാക്കാത്ത (لَا ضَرَرَ وَلَا ضِرَارَ) സാമൂഹിക മര്യാദയാണ് യഥാർത്ഥ സേവന സംസ്കാരം.',
  },
];

/** Deterministic hash helper */
function seedHash(input: string): number {
  let h = 0;
  for (let i = 0; i < input.length; i++) {
    h = (h * 31 + input.charCodeAt(i)) >>> 0;
  }
  return h;
}

const FOURTH_DISTRACTORS = [
  'ഇത് ജില്ലാ കമ്മിറ്റിയുടെ വാർഷിക യോഗത്തിൽ മാത്രം തീരുമാനിക്കുന്ന വിഷയമാണ്',
  'ഇതിന് ഔദ്യോഗിക സംഘടനാ മാർഗ്ഗരേഖയോ രേഖാമൂലമുള്ള നടപടിക്രമമോ ആവശ്യമില്ല',
  'പ്രാദേശിക ക്ലബ്ബ് തലത്തിൽ മാത്രം ഒതുങ്ങുന്ന താൽക്കാലിക സംവിധാനമാണിത്',
  'യൂണിറ്റ് സെക്രട്ടറിയുടെ മാത്രം അനുമതിയോടെ പൂർത്തിയാക്കാവുന്ന കാര്യമാണിത്',
  'സോഷ്യൽ മീഡിയ പോസ്റ്റിലൂടെ മാത്രം പ്രഖ്യാപിക്കുന്ന അനൗപചാരിക രീതിയാണിത്',
  'ഈ വിഷയം സംസ്ഥാന സമ്മേളന കാലയളവിൽ മാത്രം ബാധകമാകുന്നതാണ്',
  'സാധാരണ അംഗത്വം എടുക്കാതെ തന്നെ ആർക്കും സ്വമേധയാ നടപ്പാക്കാവുന്നതാണ്',
  'മുകളിലെ വിവരങ്ങളിൽ നിന്ന് വ്യത്യസ്തമായ അനൗദ്യോഗിക കീഴ്വഴക്കമാണിത്',
];

function upgradeLessonMcqToFourOptions(
  lessonId: string,
  salt = 0
): RichQuizQuestion | null {
  const base = LESSON_QUIZZES[lessonId];
  if (!base) return null;
  const opts = [...base.options];
  const seed = seedHash(`${lessonId}_${salt}`);
  let fourth = FOURTH_DISTRACTORS[seed % FOURTH_DISTRACTORS.length];
  if (opts.includes(fourth)) {
    fourth = FOURTH_DISTRACTORS[(seed + 3) % FOURTH_DISTRACTORS.length];
  }
  opts.push(fourth);
  return {
    id: `mcq_${lessonId}`,
    kind: 'mcq',
    badgeMl: 'പാഠ പരിശോധന (A/B/C/D)',
    question: base.question,
    options: [opts[0], opts[1], opts[2], opts[3]],
    correctIdx: base.correctIdx,
    explanation: base.explanation,
  };
}

/**
 * Builds a complete, deterministic 5-Question Quiz Set for EVERY ONE of the 62 lessons:
 *  - Q1: Primary Lesson MCQ (exact lesson question from LESSON_QUIZZES[lessonId])
 *  - Q2: Visual Emblem / Flag Matching (rendered in protected <canvas>)
 *  - Q3: Interactive Timeline / Hierarchy Ordering (tap 1 -> 2 -> 3)
 *  - Q4: Story Context Application Question (with Arabic tashkeel & honorifics)
 *  - Q5: Related Lesson Reinforcement MCQ from the same level track (never duplicates Q1)
 */
export function buildFiveQuestionLessonQuiz(lessonId: string): RichQuizQuestion[] {
  const q1 = upgradeLessonMcqToFourOptions(lessonId, 0);
  if (!q1) return [];

  const h = seedHash(lessonId);

  // Pick a lesson-relevant Emblem Match (Q2)
  let emblemIdx = (h >>> 0) % EMBLEM_MATCH_QUESTIONS.length;
  const idLower = lessonId.toLowerCase();
  if (idLower.includes('viqaya') || idLower.includes('crisis')) emblemIdx = 3;
  else if (idLower.includes('trend')) emblemIdx = 4;
  else if (idLower.includes('sahachari')) emblemIdx = 5;
  else if (idLower.includes('madrasa') || idLower.includes('skimvb') || idLower.includes('era_3')) emblemIdx = 6;
  else if (idLower.includes('cyber') || idLower.includes('storyboard')) emblemIdx = 7;
  else if (idLower.includes('newsroom') || idLower.includes('sathyadhara')) emblemIdx = 8;
  else if (idLower.includes('dawa') || idLower.includes('ibad') || idLower.includes('pov_2')) emblemIdx = 9;
  else if (idLower.includes('prologue_ch3')) emblemIdx = 1;
  else if (idLower.includes('prologue_ch4')) emblemIdx = 2;
  else if (idLower.includes('prologue_curiosity')) emblemIdx = 0;
  const emblemBase = EMBLEM_MATCH_QUESTIONS[emblemIdx] ?? EMBLEM_MATCH_QUESTIONS[0];
  const q2: RichQuizQuestion = {
    ...emblemBase,
    id: `${lessonId}_q2_emblem`,
  };

  // Pick a Timeline Ordering question (Q3) — MUST use unsigned >>> so bit-31 hashes never go negative!
  let tlIdx = (h >>> 2) % TIMELINE_ORDER_QUESTIONS.length;
  if (idLower.includes('prologue') || idLower.includes('l1_era')) tlIdx = 0;
  else if (idLower.includes('storyboard_ch1')) tlIdx = 2;
  else if (idLower.includes('pov_5') || idLower.includes('l2_tiers') || idLower.includes('l3_')) tlIdx = 3;
  else if (idLower.includes('storyboard_ch2')) tlIdx = 4;
  const timelineBase = TIMELINE_ORDER_QUESTIONS[tlIdx] ?? TIMELINE_ORDER_QUESTIONS[0];
  const q3: RichQuizQuestion = {
    ...timelineBase,
    id: `${lessonId}_q3_timeline`,
  };

  // Pick a Story Context question (Q4) — MUST use unsigned >>> so bit-31 hashes never go negative!
  let stIdx = (h >>> 4) % STORY_CONTEXT_QUESTIONS.length;
  if (idLower.includes('storyboard_ch3') || idLower.includes('sahachari')) stIdx = 0;
  else if (idLower.includes('cyber') || idLower === 'storyboard') stIdx = 1;
  else if (idLower.includes('pov_4') || idLower.includes('pov_5')) stIdx = 2;
  else if (idLower.includes('pov_6') || idLower.includes('pov_2')) stIdx = 3;
  else if (idLower.includes('pov_1')) stIdx = 4;
  const storyBase = STORY_CONTEXT_QUESTIONS[stIdx] ?? STORY_CONTEXT_QUESTIONS[0];
  const q4: RichQuizQuestion = {
    ...storyBase,
    id: `${lessonId}_q4_story`,
  };

  // Pick a related non-duplicate reinforcement MCQ from the same level prefix (Q5)
  const allKeys = Object.keys(LESSON_QUIZZES);
  const prefix = lessonId.split('_')[0];
  const sameTrackKeys = allKeys.filter((k) => k !== lessonId && k.startsWith(prefix));
  const poolKeys = sameTrackKeys.length > 0 ? sameTrackKeys : allKeys.filter((k) => k !== lessonId);
  const relatedKey = poolKeys[((h + 7) >>> 0) % poolKeys.length];
  const relatedQ = upgradeLessonMcqToFourOptions(relatedKey, 5);
  const fallbackStory =
    STORY_CONTEXT_QUESTIONS[(Math.abs(stIdx) + 1) % STORY_CONTEXT_QUESTIONS.length] ??
    STORY_CONTEXT_QUESTIONS[0];
  const q5: RichQuizQuestion = relatedQ
    ? {
        ...relatedQ,
        id: `${lessonId}_q5_review`,
        badgeMl: 'തുടർ വിജ്ഞാന ചോദ്യം (5/5)',
      }
    : {
        ...fallbackStory,
        id: `${lessonId}_q5_review`,
      };

  return [q1, q2, q3, q4, q5];
}
