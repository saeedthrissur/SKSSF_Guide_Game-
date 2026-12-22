/**
 * NotebookLM Samastha History Study Notes, Momentum 26 / SKSSF Class Lessons,
 * 5-Document Audit Summaries, and Library Book Entries.
 * All links reference verified official portals from src/data/officialLinks.ts.
 */

export const SAMASTHA_NOTEBOOK_LM_URL =
  'https://notebooklm.google.com/notebook/e0742e24-6369-40c8-8bd8-931ce01f9a34';

export type NotebookLessonCategory = 'history' | 'momentum' | 'skssf' | 'audit';

export interface NotebookClassLesson {
  id: string;
  category: NotebookLessonCategory;
  badgeMl: string;
  titleMl: string;
  subtitleMl: string;
  readMinutes: number;
  summaryMl: string;
  keyPointsMl: string[];
  actionTipMl: string;
  relatedLinkIds: string[];
}

export interface AuditDocumentRecord {
  id: string;
  docNumber: number;
  codeMl: string;
  titleMl: string;
  eraMl: string;
  statusMl: 'പരിശോധിച്ചു ഉറപ്പാക്കി' | 'ഔദ്യോഗിക റഫറൻസ്';
  highlightsMl: string[];
  verifiedUrls: { labelMl: string; url: string }[];
  noteMl: string;
}

export interface LibraryBookRecord {
  id: string;
  shelfMl: string;
  titleMl: string;
  authorMl: string;
  pagesLabelMl: string;
  emoji: string;
  accentClass: string;
  summaryMl: string;
  chaptersMl: { titleMl: string; contentMl: string }[];
  externalUrl?: string;
  externalLabelMl?: string;
}

export const NOTEBOOK_CLASS_LESSONS: readonly NotebookClassLesson[] = [
  {
    id: 'nb_samastha_history_guide',
    category: 'history',
    badgeMl: 'നോട്ട്ബുക്ക് ഗൈഡ്',
    titleMl: 'സമസ്ത പ്രസ്ഥാന ചരിത്രം (1926 – 2026)',
    subtitleMl: 'വരക്കൽ മുല്ലക്കോയ തങ്ങൾ മുതൽ ശതാബ്ദി യാത്ര വരെ',
    readMinutes: 5,
    summaryMl:
      '1926 ജൂൺ 26-ന് കോഴിക്കോട് ടൗൺഹാളിൽ വരക്കൽ മുല്ലക്കോയ തങ്ങളുടെ നേതൃത്വത്തിൽ രൂപംകൊണ്ട സമസ്ത കേരള ജംഇയ്യത്തുൽ ഉലമയുടെ പൂർണ്ണ ചരിത്രരേഖകളും, 1934 സൊസൈറ്റീസ് രജിസ്ട്രേഷനും, 1951-ലെ വിദ്യാഭ്യാസ മുന്നേറ്റവും അടങ്ങിയ ഡിജിറ്റൽ പഠന നോട്ട്ബുക്ക്.',
    keyPointsMl: [
      '1926 ജൂൺ 26: കോഴിക്കോട് ടൗൺഹാളിൽ SKJU ഔദ്യോഗിക രൂപീകരണം — പ്രഥമ പ്രസിഡന്റ് വരക്കൽ മുല്ലക്കോയ തങ്ങൾ.',
      '1934 നവംബർ 14: സൊസൈറ്റീസ് ആക്ട് പ്രകാരം ഔദ്യോഗിക രജിസ്ട്രേഷൻ പൂർത്തിയായി.',
      '1951 സെപ്റ്റംബർ 17: വടകരയിൽ SKIMVB (മദ്രസാ വിദ്യാഭ്യാസ ബോർഡ്) സ്ഥാപനം — ലോകോത്തര വിദ്യാഭ്യാസ വിപ്ലവം.',
      '1963: ജാമിഅ നൂരിയ്യ അറബിക് കോളേജ് (പട്ടിക്കാട്) — ഉന്നത മതപഠന കേന്ദ്രം.',
      '1989 ഫെബ്രുവരി 19: കോഴിക്കോട് സാമൂതിരി ഹൈസ്കൂളിൽ SKSSF രൂപീകരണം.',
    ],
    actionTipMl: 'സമസ്ത പ്രസ്ഥാന ചരിത്രം NotebookLM ലിങ്ക് തുറന്ന് ഓഡിയോ/കുറിപ്പ് സമ്മറിയും വായിക്കൂ.',
    relatedLinkIds: ['samastha_history_notebooklm', 'skju_web', 'skimvb_portal'],
  },
  {
    id: 'nb_mom_pillars',
    category: 'momentum',
    badgeMl: 'Momentum 26 · പാഠം 1',
    titleMl: 'വികസനോന്മുഖ സംഘാടകനും 5 അടിസ്ഥാന തൂണുകളും',
    subtitleMl: 'Maintenance-ൽ നിന്ന് Developmental വളർച്ചയിലേക്ക്',
    readMinutes: 4,
    summaryMl:
      'പതിവ് ചടങ്ങുകൾ മാത്രം നടത്തുന്ന ‘പരിപാലന’ (Maintenance) ശൈലിയിൽ നിന്ന് മാറി, നാട്ടിലും ക്യാമ്പസിലും വിദ്യാർത്ഥികളുടെ വിദ്യാഭ്യാസ-ധാർമ്മിക വളർച്ച ലക്ഷ്യമിടുന്ന ‘വികസനോന്മുഖ’ (Developmental) പ്രവർത്തന ശൈലിയാണ് Momentum 26 മുന്നോട്ട് വെക്കുന്നത്.',
    keyPointsMl: [
      'ആദർശ വ്യക്തതയും കൃത്യനിഷ്ഠയും: അറിവ്, വിനയം, സേവനം എന്നീ മുദ്രാവാക്യങ്ങൾ പ്രായോഗികമാക്കുക.',
      'വളർച്ചാ ശൃംഖല: ജിജ്ഞാസ (Curiosity) → പഠനം (Learning) → മാറ്റം (Change) → നിലനിൽപ്പ് (Existence).',
      'ടീം ബിൽഡിംഗ്: ഓരോ അംഗത്തിനും വ്യക്തമായ ചുമതല നൽകുക, ചെറിയ നേട്ടങ്ങളെ പോലും അഭിനന്ദിക്കുക.',
      'സൂത്രധാരത്വം & ഷൂറ: ഒറ്റയ്ക്ക് തീരുമാനമെടുക്കാതെ കൂടിയാലോചനയിലൂടെ (ശൂറ) കൂട്ടായ തീരുമാനം കൈക്കൊള്ളുക.',
    ],
    actionTipMl: 'യൂണിറ്റ് യോഗത്തിൽ ഓരോ അംഗത്തിനും കുറഞ്ഞത് ഒരു ചെറിയ ഉത്തരവാദിത്വം നൽകാൻ ശ്രമിക്കൂ.',
    relatedLinkIds: ['skssf_web', 'organet_web'],
  },
  {
    id: 'nb_mom_lpc_crisis',
    category: 'momentum',
    badgeMl: 'Momentum 26 · പാഠം 2',
    titleMl: 'L-P-C പ്രതിസന്ധി പരിഹാരവും ജിറാഫ് & ലാഡർ മാതൃകയും',
    subtitleMl: 'പ്രായോഗിക നേതൃത്വവും ശാന്തമായ സംവാദവും',
    readMinutes: 4,
    summaryMl:
      'അഭിപ്രായ വ്യത്യാസങ്ങളോ അപ്രതീക്ഷിത പ്രതിസന്ധികളോ ഉണ്ടാകുമ്പോൾ തിടുക്കപ്പെട്ട് പ്രതികരിക്കുന്നതിന് പകരം L-P-C (Listen · Process · Communicate) മാതൃകയും ‘ജിറാഫ് & ലാഡർ’ കാഴ്ചപ്പാടും പാലിക്കണം.',
    keyPointsMl: [
      'L (Listen): എതിർപക്ഷം പറയുന്നത് ഇടയ്ക്ക് തടസ്സപ്പെടുത്താതെ ശാന്തമായി കേൾക്കുക.',
      'P (Process): വികാരങ്ങൾക്ക് അടിമപ്പെടാതെ വസ്തുതകൾ സമചിത്തതയോടെ വിലയിരുത്തുക.',
      'C (Communicate): മാന്യവും വ്യക്തവും പരിഹാരോന്മുഖവുമായ ഭാഷയിൽ പ്രതികരിക്കുക.',
      'ജിറാഫ് (ദീർഘവീക്ഷണം): ഉയരത്തിൽ നിന്ന് ഭാവിയെ കാണാനുള്ള കാഴ്ചപ്പാടും തുറന്ന ഹൃദയവും.',
      'ലാഡർ (ഏണി): മറ്റുള്ളവരുടെ വളർച്ചയ്ക്ക് താങ്ങും സഹായവുമായി മാറുന്ന വിനീത നേതൃത്വം.',
    ],
    actionTipMl: 'സന്ദേശം അയക്കും മുമ്പ് “ഇത് സത്യമോ, ആവശ്യമോ, സൗമ്യമോ?” എന്ന് 3 തവണ ചിന്തിക്കൂ.',
    relatedLinkIds: ['skssf_web', 'cyber_web'],
  },
  {
    id: 'nb_mom_5w1h_green',
    category: 'momentum',
    badgeMl: 'Momentum 26 · പാഠം 3',
    titleMl: '5W+1H റിപ്പോർട്ടിംഗും ഗ്രീൻ പ്രോട്ടോക്കോളും',
    subtitleMl: 'കൃത്യമായ രേഖപ്പെടുത്തലും പരിസ്ഥിതി സൗഹൃദ ക്യാമ്പസും',
    readMinutes: 3,
    summaryMl:
      'ഒരു യൂണിറ്റ് അല്ലെങ്കിൽ മേഖലാ പരിപാടി പൂർത്തിയായാൽ 5W+1H ഫോർമുലയിൽ റിപ്പോർട്ട് തയ്യാറാക്കലും, 10–15% ബഫർ സമയ-ധന ആസൂത്രണവും, പരിസ്ഥിതി സൗഹൃദ ഗ്രീൻ പ്രോട്ടോക്കോളും നിർബന്ധമാണ്.',
    keyPointsMl: [
      '5W + 1H: What (എന്ത്), Why (എന്തിന്), Who (ആര്), When (എപ്പോൾ), Where (എവിടെ), How (എങ്ങനെ).',
      'ബഫർ ആസൂത്രണം: ബജറ്റിലും സമയക്രമത്തിലും 10–15% അധിക കരുതൽ സൂക്ഷിക്കുക.',
      'ഗ്രീൻ പ്രോട്ടോക്കോൾ: ഒറ്റത്തവണ ഉപയോഗ പ്ലാസ്റ്റിക് ഒഴിവാക്കുക, വേദി വൃത്തിയായി വിട്ടുപോരുക.',
      'മിനിറ്റ്സ് & ഓഡിറ്റ്: തീരുമാനങ്ങളും വരവുചെലവ് കണക്കുകളും സുതാര്യമായി സൂക്ഷിക്കുക.',
    ],
    actionTipMl: 'എല്ലാ പരിപാടിക്കും ശേഷം ഫോട്ടോയും ചുരുക്കിയ 5W+1H റിപ്പോർട്ടും ഓർഗനെറ്റിൽ രേഖപ്പെടുത്തൂ.',
    relatedLinkIds: ['organet_web', 'campus_web'],
  },
  {
    id: 'nb_skssf_digital_adab',
    category: 'skssf',
    badgeMl: 'SKSSF ക്ലാസ് · പാഠം 4',
    titleMl: 'ഡിജിറ്റൽ മര്യാദകളും അനാവശ്യ തർക്കം ഒഴിവാക്കലും',
    subtitleMl: 'സൈബർ ജാഗ്രതയും സത്യസന്ധമായ മാധ്യമ പ്രവർത്തനവും',
    readMinutes: 3,
    summaryMl:
      'സോഷ്യൽ മീഡിയയിലെ പ്രകോപനങ്ങളിലും വ്യാജവാർത്തകളിലും കുടുങ്ങാതെ, അനാവശ്യ കാര്യങ്ങൾ ഒഴിവാക്കുന്ന ഉത്തമ മാതൃകയും വസ്തുതാ പരിശോധനയും (Fact-Checking) ഓരോ വിദ്യാർത്ഥിയും ശീലിക്കണം.',
    keyPointsMl: [
      'അനാവശ്യം ഒഴിവാക്കൽ: പ്രയോജനമില്ലാത്ത തർക്കങ്ങളും അപവാദ പ്രചാരണങ്ങളും പൂർണ്ണമായും വർജ്ജിക്കുക.',
      'വസ്തുതാ പരിശോധന: വാർത്ത ഫോർവേഡ് ചെയ്യും മുമ്പ് ഔദ്യോഗിക ഉറവിടം (samastha.info / skssf.in) ഉറപ്പാക്കുക.',
      'ഔദ്യോഗിക മാധ്യമങ്ങൾ: സുപ്രഭാതം ദിനപത്രം, സത്യധാര ദ്വൈവാരിക, SKICR ടിവി എന്നിവ പിന്തുടരുക.',
      'മാന്യമായ ഭാഷ: ഓൺലൈൻ ഇടപെടലുകളിലും സ്നേഹവും ആദരവും നിലനിർത്തുക.',
    ],
    actionTipMl: 'സംശയാസ്പദമായ ലിങ്കുകൾ പങ്കുവെക്കരുത്; ഔദ്യോഗിക വെബ്സൈറ്റുകളിൽ നിന്ന് മാത്രം വിവരമെടുക്കൂ.',
    relatedLinkIds: ['skicr_portal', 'cyber_web', 'suprabhaatham_web', 'sathyadhara_site'],
  },
  {
    id: 'nb_skssf_service_wings',
    category: 'skssf',
    badgeMl: 'SKSSF ക്ലാസ് · പാഠം 5',
    titleMl: 'വിഖായ, സഹചാരി, ട്രെൻഡ് & ഉപവിങ്ങുകളുടെ സേവന ശൃംഖല',
    subtitleMl: 'സാമൂഹ്യസേവനവും കരിയർ-ആത്മീയ മുന്നേറ്റവും',
    readMinutes: 4,
    summaryMl:
      'SKSSF-ന്റെ 17 ഉപവിങ്ങുകൾ ദുരന്തനിവാരണം (വിഖായ), ചികിത്സാ സഹായം (സഹചാരി), കരിയർ ഗൈഡൻസ് (ട്രെൻഡ്), പള്ളി ദർസ് വിദ്യാർത്ഥികൾ (ത്വലബ), ധാർമ്മിക പ്രബോധനം (ഇബാദ്) തുടങ്ങിയ മേഖലകളിൽ പ്രവർത്തിക്കുന്നു.',
    keyPointsMl: [
      'വിഖായ (Viqaya): ദുരന്തനിവാരണവും ഹജ്ജ്/ഉംറ-പൊതുജന സന്നദ്ധ സേവനവും.',
      'സഹചാരി റിലീഫ് സെൽ: നിർധന രോഗികൾക്ക് മരുന്നിനും ചികിത്സയ്ക്കുമുള്ള കാരുണ്യ പദ്ധതി.',
      'ട്രെൻഡ് (TREND): വിദ്യാർത്ഥികൾക്ക് കരിയർ, PSC, സിവിൽ സർവീസ്, ഉന്നത പഠന മാർഗ്ഗനിർദ്ദേശം.',
      'ത്വലബ & ക്യാമ്പസ്: ദർസ്, അറബിക് കോളേജ്, കോളേജ് ക്യാമ്പസ് വിദ്യാർത്ഥികളുടെ ഏകോപനം.',
      'സൈബർ, സർഗ്ഗലയം, ഓർഗനെറ്റ്, മീം, IFC: ആധുനിക കാലഘട്ടത്തിലെ ബഹുമുഖ സേവന മുഖങ്ങൾ.',
    ],
    actionTipMl: 'നിങ്ങളുടെ അഭിരുചിക്കനുസരിച്ച് കുറഞ്ഞത് ഒരു SKSSF ഉപവിങ്ങിൽ സജീവമാകൂ.',
    relatedLinkIds: ['viqaya_web', 'sahachari_web', 'trend_web', 'twalaba_web', 'sargalayam_web'],
  },
  {
    id: 'nb_audit_overview',
    category: 'audit',
    badgeMl: 'ഓഡിറ്റ് സംഗ്രഹം',
    titleMl: '5 ഔദ്യോഗിക രേഖകളുടെ ഓഡിറ്റ് സംഗ്രഹം',
    subtitleMl: 'ചരിത്രം, വിദ്യാഭ്യാസം, പോഷക സംഘടനകൾ, വിങ്ങുകൾ, പോർട്ടലുകൾ',
    readMinutes: 5,
    summaryMl:
      'സമസ്തയും SKSSF-ഉം സംബന്ധിച്ച 5 പ്രധാന ഔദ്യോഗിക രേഖകൾ പരിശോധിച്ച് തീയതികൾ, പേരുകൾ, വെബ് വിലാസങ്ങൾ, ഉപവിംഗ് വിവരങ്ങൾ എന്നിവ തെറ്റുകൂടാതെ ഈ ആപ്പിലും 52 ചോദ്യങ്ങളുടെ ക്വിസ് ബാങ്കിലും ഉൾപ്പെടുത്തിയിരിക്കുന്നു.',
    keyPointsMl: [
      'രേഖ 1: SKJU 1926 രൂപീകരണവും 1934 സൊസൈറ്റീസ് രജിസ്ട്രേഷൻ ഭരണഘടനാ ചരിത്രവും.',
      'രേഖ 2: 1951 SKIMVB, SNEC, CSWC, Al-Birr, ASMI, E-Learning, ജാമിഅ നൂരിയ്യ വിദ്യാഭ്യാസ ശൃംഖല.',
      'രേഖ 3: SYS (1954), SMF (1976), SKSBV (1993) പോഷക സംഘടനാ ചരിത്രവും മേഖലകളും.',
      'രേഖ 4: SKSSF 17 ഉപവിങ്ങുകളും യൂണിറ്റ്-ക്ലസ്റ്റർ-മേഖലാ-ജില്ലാ-സംസ്ഥാന സംഘടനാ ഘടനയും.',
      'രേഖ 5: ഔദ്യോഗിക വെബ്സൈറ്റുകൾ, ഇ-പേപ്പർ, മാസികകൾ, YouTube ചാനലുകൾ, NotebookLM റഫറൻസ്.',
    ],
    actionTipMl: '‘5 രേഖ ഓഡിറ്റ്’ ടാബിൽ ഓരോ രേഖയുടെയും മുഴുവൻ പരിശോധനാ വിവരങ്ങളും കാണാം.',
    relatedLinkIds: ['samastha_history_notebooklm', 'skju_org_list', 'skssf_web'],
  },
];

export const AUDIT_DOCUMENTS_SUMMARY: readonly AuditDocumentRecord[] = [
  {
    id: 'audit_doc_1',
    docNumber: 1,
    codeMl: 'രേഖ 01',
    titleMl: 'SKJU 1926 രൂപീകരണവും 1934 ഭരണഘടനാ രജിസ്ട്രേഷനും',
    eraMl: '1926 – 1934',
    statusMl: 'പരിശോധിച്ചു ഉറപ്പാക്കി',
    highlightsMl: [
      '1926 ജൂൺ 26-ന് കോഴിക്കോട് ടൗൺഹാളിൽ വരക്കൽ മുല്ലക്കോയ തങ്ങളുടെ നേതൃത്വത്തിൽ SKJU രൂപീകരിച്ചു.',
      '1934 നവംബർ 14-ന് സൊസൈറ്റീസ് രജിസ്ട്രേഷൻ ആക്ട് പ്രകാരം ഔദ്യോഗികമായി രജിസ്റ്റർ ചെയ്തു.',
      '40 അംഗ കേന്ദ്ര മുശാവറയാണ് ഉന്നത പണ്ഡിത തീരുമാന സമിതി.',
    ],
    verifiedUrls: [
      { labelMl: 'samastha.info', url: 'https://samastha.info/' },
      { labelMl: 'NotebookLM സമസ്ത ചരിത്രം', url: SAMASTHA_NOTEBOOK_LM_URL },
    ],
    noteMl: 'എല്ലാ തീയതികളും ഔദ്യോഗിക വെബ്സൈറ്റുമായും പഠന നോട്ട്ബുക്കുമായും ഒത്തുനോക്കി ഉറപ്പാക്കിയിട്ടുണ്ട്.',
  },
  {
    id: 'audit_doc_2',
    docNumber: 2,
    codeMl: 'രേഖ 02',
    titleMl: '1951 SKIMVB & ഉന്നത വിദ്യാഭ്യാസ ശൃംഖല ഓഡിറ്റ്',
    eraMl: '1951 – 2025',
    statusMl: 'പരിശോധിച്ചു ഉറപ്പാക്കി',
    highlightsMl: [
      '1951 സെപ്റ്റംബർ 17-ന് വടകരയിൽ SKIMVB (മദ്രസാ വിദ്യാഭ്യാസ ബോർഡ്) സ്ഥാപിതമായി.',
      'ജാമിഅ നൂരിയ്യ (1963), SNEC (ശരീഅഃ/ഷീ/ലൈഫ്), CSWC, അൽ-ബിർർ, ASMI, ഇ-ലേണിംഗ് മദ്രസ.',
      'മദ്രസാ അധ്യാപകരുടെയും മാനേജ്മെന്റിന്റെയും കൂട്ടായ്മകളായി SKJMCC, SKJM, SKJMF, SKMMA.',
    ],
    verifiedUrls: [
      { labelMl: 'skimvb.in / samastha.info', url: 'https://samastha.info/org-details/1' },
      { labelMl: 'snec.in', url: 'https://snec.in/' },
      { labelMl: 'albirrschools.org', url: 'https://albirrschools.org/' },
    ],
    noteMl: 'മലയാള പദപ്രയോഗങ്ങളിൽ ഏകീകൃത ലിപിക്രമം (മദ്രസ, വിദ്യാഭ്യാസം, ജാമിഅ നൂരിയ്യ) പാലിച്ചു.',
  },
  {
    id: 'audit_doc_3',
    docNumber: 3,
    codeMl: 'രേഖ 03',
    titleMl: 'SMF · SYS · SKSBV പോഷക സംഘടനാ ഓഡിറ്റ്',
    eraMl: '1954 – 1993',
    statusMl: 'പരിശോധിച്ചു ഉറപ്പാക്കി',
    highlightsMl: [
      'SYS (സമസ്ത കേരള സുന്നി യുവജന സംഘം): 1954 — യുവാക്കളുടെ ആത്മീയ-സാമൂഹ്യ പ്രസ്ഥാനം.',
      'SMF (സുന്നി മഹല്ല് ഫെഡറേഷൻ): 1976 — മഹല്ല്-മസ്ജിദ്-സാമൂഹ്യ ശാക്തീകരണം.',
      'SKSBV (ബാലവേദി): 1993 — മദ്രസാ-സ്കൂൾ വിദ്യാർത്ഥികളുടെ ധാർമ്മിക-സർഗ്ഗാത്മക വേദി.',
    ],
    verifiedUrls: [
      { labelMl: 'smfkerala.com', url: 'https://smfkerala.com/' },
      { labelMl: 'sksbv.in', url: 'https://sksbv.in/' },
    ],
    noteMl: 'മൂന്ന് പോഷക സംഘടനകളുടെയും സ്ഥാപക വർഷങ്ങളും പ്രവർത്തന മേഖലകളും ക്വിസ് ബാങ്കിൽ ചേർത്തു.',
  },
  {
    id: 'audit_doc_4',
    docNumber: 4,
    codeMl: 'രേഖ 04',
    titleMl: 'SKSSF 17 ഉപവിങ്ങുകളും സംഘടനാ ഘടനയും',
    eraMl: '1989 – 2026',
    statusMl: 'പരിശോധിച്ചു ഉറപ്പാക്കി',
    highlightsMl: [
      '1989 ഫെബ്രുവരി 19-ന് കോഴിക്കോട് സാമൂതിരി ഹൈസ്കൂളിൽ SKSSF രൂപീകൃതമായി.',
      'മുദ്രാവാക്യം: വിജ്ഞാനം, വിനയം, സേവനം · പതാക നിറങ്ങൾ: നീല, വെള്ള, പച്ച.',
      'പ്രധാന ഉപവിങ്ങുകൾ: വിഖായ, സഹചാരി, ട്രെൻഡ്, ത്വലബ, ഇബാദ്, ഇസ്തിഖാമ, മനീഷ, സർഗ്ഗലയം, സൈബർ, ക്യാമ്പസ്, ഓർഗനെറ്റ്, മീം, IFC, സത്യധാര.',
    ],
    verifiedUrls: [
      { labelMl: 'skssf.in', url: 'https://skssf.in/' },
      { labelMl: 'viqaya.skssf.in', url: 'https://viqaya.skssf.in/' },
      { labelMl: 'skssfsahachari.com', url: 'https://skssfsahachari.com/' },
    ],
    noteMl: 'ആവർത്തിച്ച ഉപവിംഗ് ചോദ്യങ്ങൾ ഒഴിവാക്കി ഓരോ വിങ്ങിനും വ്യക്തമായ അതുല്യ ചോദ്യങ്ങൾ നൽകി.',
  },
  {
    id: 'audit_doc_5',
    docNumber: 5,
    codeMl: 'രേഖ 05',
    titleMl: 'ഔദ്യോഗിക ഡിജിറ്റൽ പോർട്ടലുകൾ & മീഡിയ ഓഡിറ്റ്',
    eraMl: '2025 – 2026',
    statusMl: 'ഔദ്യോഗിക റഫറൻസ്',
    highlightsMl: [
      'ദിനപത്രം: സുപ്രഭാതം (suprabhaatham.com) · ദ്വൈവാരിക: സത്യധാര (sathyadhara.com).',
      'ബാലമാസിക: കുരുന്നുകൾ · അധ്യാപക മാസിക: അൽ-മുഅല്ലിം · മീഡിയ: SKICR (skicr.skssf.in).',
      'പഠന നോട്ട്ബുക്ക്: സമസ്ത പ്രസ്ഥാന ചരിത്രം (NotebookLM ഔദ്യോഗിക റഫറൻസ് ലിങ്ക്).',
    ],
    verifiedUrls: [
      { labelMl: 'suprabhaatham.com', url: 'https://suprabhaatham.com/' },
      { labelMl: 'sathyadhara.com', url: 'https://sathyadhara.com/' },
      { labelMl: 'NotebookLM', url: SAMASTHA_NOTEBOOK_LM_URL },
    ],
    noteMl: 'ഔദ്യോഗിക ലിങ്കുകൾ അടിസ്ഥാനമാക്കിയുള്ള പ്രത്യേക ചോദ്യങ്ങൾ പുതിയ 52 ക്വിസ് ബാങ്കിൽ ഉൾപ്പെടുത്തി.',
  },
];

export const LIBRARY_NOTEBOOK_BOOKS: readonly LibraryBookRecord[] = [
  {
    id: 'book_samastha_notebook',
    shelfMl: 'തട്ട് 1 · ചരിത്രം',
    titleMl: 'സമസ്ത പ്രസ്ഥാന ചരിത്രം (നോട്ട്ബുക്ക് പതിപ്പ്)',
    authorMl: 'സമസ്ത റഫറൻസ് ലൈബ്രറി · NotebookLM',
    pagesLabelMl: 'ഡിജിറ്റൽ നോട്ട്ബുക്ക്',
    emoji: '📘',
    accentClass: 'border-emerald-300 bg-emerald-50/70',
    summaryMl:
      '1926 മുതൽ ശതാബ്ദി കാലഘട്ടം വരെയുള്ള സമസ്തയുടെ ചരിത്രപരമായ നാഴികക്കല്ലുകളും, പ്രമുഖ പണ്ഡിത നേതൃത്വവും, വിദ്യാഭ്യാസ-സാമൂഹിക വിപ്ലവങ്ങളും ഒരുമിപ്പിച്ച പ്രധാന പഠന ഗ്രന്ഥം.',
    chaptersMl: [
      {
        titleMl: 'അധ്യായം 1: 1926 രൂപീകരണവും ലക്ഷ്യങ്ങളും',
        contentMl:
          'പാരമ്പര്യ അഹ്‌ലുസ്സുന്നത്തി വൽ ജമാഅത്തിന്റെ ആദർശ വിശുദ്ധിയും ഐക്യവും സംരക്ഷിക്കുന്നതിനായി 1926 ജൂൺ 26-ന് കോഴിക്കോട് ടൗൺഹാളിൽ വരക്കൽ മുല്ലക്കോയ തങ്ങളുടെ നേതൃത്വത്തിൽ സമസ്ത നിലവിൽ വന്നു.',
      },
      {
        titleMl: 'അധ്യായം 2: 1934 രജിസ്ട്രേഷനും 1951 SKIMVB-യും',
        contentMl:
          '1934-ൽ സൊസൈറ്റീസ് ആക്ട് പ്രകാരം രജിസ്റ്റർ ചെയ്ത ശേഷം, 1951-ൽ വടകരയിൽ വെച്ച് SKIMVB രൂപീകരിച്ചത് പ്രാഥമിക മതവിദ്യാഭ്യാസത്തിൽ ചരിത്രമാറ്റം സൃഷ്ടിച്ചു.',
      },
      {
        titleMl: 'അധ്യായം 3: ശതാബ്ദിയിലേക്കുള്ള പ്രസ്ഥാന കുടുംബം',
        contentMl:
          'SYS, SMF, SKSSF, SKSBV, ജാമിഅ നൂരിയ്യ, SNEC, അൽ-ബിർർ, സുപ്രഭാതം എന്നിവയിലൂടെ സമസ്ത കേരളത്തിലും ലോകമെങ്ങും സേവനത്തിന്റെ പ്രകാശം പരത്തുന്നു.',
      },
    ],
    externalUrl: SAMASTHA_NOTEBOOK_LM_URL,
    externalLabelMl: 'NotebookLM നോട്ട്ബുക്ക് തുറക്കാം',
  },
  {
    id: 'book_momentum_26',
    shelfMl: 'തട്ട് 2 · നേതൃത്വം',
    titleMl: 'Momentum 26 & SKSSF ക്ലാസ് നോട്ട്സ്',
    authorMl: 'SKSSF പരിശീലന സമിതി',
    pagesLabelMl: '4 അധ്യായങ്ങൾ',
    emoji: '📙',
    accentClass: 'border-amber-300 bg-amber-50/70',
    summaryMl:
      'യുവസംഘാടകർക്കായുള്ള Momentum 26 ക്ലാസ് നോട്ട്സുകൾ: വികസനോന്മുഖ സംഘാടനം, L-P-C പ്രതിസന്ധി പരിഹാരം, ജിറാഫ് & ലാഡർ മാതൃക, 5W+1H റിപ്പോർട്ടിംഗ്, ഗ്രീൻ പ്രോട്ടോക്കോൾ.',
    chaptersMl: [
      {
        titleMl: 'അധ്യായം 1: വളർച്ചാ ശൃംഖല & ടീം ബിൽഡിംഗ്',
        contentMl:
          'ജിജ്ഞാസ → പഠനം → മാറ്റം → നിലനിൽപ്പ് എന്ന ക്രമത്തിൽ വളരണം. എല്ലാവർക്കും ചുമതല നൽകുകയും ചെറിയ നേട്ടങ്ങളെ പോലും ആഘോഷിക്കുകയും ചെയ്യുന്നത് ടീം ഐക്യം വർധിപ്പിക്കും.',
      },
      {
        titleMl: 'അധ്യായം 2: L-P-C & ജിറാഫ്-ലാഡർ നേതൃത്വം',
        contentMl:
          'പ്രതിസന്ധിയിൽ ആദ്യം കേൾക്കുക (Listen), പിന്നെ വിശകലനം ചെയ്യുക (Process), ശേഷം സൗമ്യമായി സംസാരിക്കുക (Communicate). ഉയരത്തിലുള്ള കാഴ്ചപ്പാടും താഴ്മയുള്ള സഹായമനസ്സും ചേർന്നതാണ് മാതൃകാ നേതൃത്വം.',
      },
      {
        titleMl: 'അധ്യായം 3: 5W+1H & ഗ്രീൻ പ്രോട്ടോക്കോൾ',
        contentMl:
          'എല്ലാ പരിപാടികളും കൃത്യമായി രേഖപ്പെടുത്താൻ What, Why, Who, When, Where, How ഫോർമുല ഉപയോഗിക്കണം. 10–15% ബഫർ സൂക്ഷിച്ച് പരിസ്ഥിതി സൗഹൃദമായി വേദി സജ്ജമാക്കണം.',
      },
      {
        titleMl: 'അധ്യായം 4: ഡിജിറ്റൽ അദബ് & വസ്തുതാ പരിശോധന',
        contentMl:
          'അനാവശ്യ തർക്കങ്ങൾ ഒഴിവാക്കുകയും വാർത്തകൾ ഫോർവേഡ് ചെയ്യുന്നതിന് മുമ്പ് ഔദ്യോഗിക സൈറ്റുകളിൽ പരിശോധിച്ച് ഉറപ്പാക്കുകയും ചെയ്യുക.',
      },
    ],
  },
  {
    id: 'book_audit_compendium',
    shelfMl: 'തട്ട് 3 · ഓഡിറ്റ്',
    titleMl: '5 ഔദ്യോഗിക രേഖ ഓഡിറ്റ് സംഗ്രഹ പുസ്തകം',
    authorMl: 'മഹല്ല് പൊതുവായനശാല ഓഡിറ്റ് ഡെസ്ക്',
    pagesLabelMl: '5 രേഖ സംഗ്രഹം',
    emoji: '📗',
    accentClass: 'border-sky-300 bg-sky-50/70',
    summaryMl:
      'ചരിത്രരേഖകൾ, വിദ്യാഭ്യാസ ബോർഡ്, പോഷക സംഘടനകൾ, SKSSF 17 വിങ്ങുകൾ, ഔദ്യോഗിക പോർട്ടലുകൾ എന്നിവയുടെ പരിശോധിച്ചു ഉറപ്പിച്ച റഫറൻസ് കൈപ്പുസ്തകം.',
    chaptersMl: [
      {
        titleMl: 'രേഖ 1 & 2: ചരിത്രവും വിദ്യാഭ്യാസ ശൃംഖലയും',
        contentMl:
          '1926 SKJU രൂപീകരണം, 1934 രജിസ്ട്രേഷൻ, 1951 SKIMVB, 1963 ജാമിഅ നൂരിയ്യ, SNEC, CSWC, അൽ-ബിർർ, ASMI, ഇ-ലേണിംഗ് പോർട്ടലുകൾ എന്നിവയുടെ സ്ഥിരീകരണം.',
      },
      {
        titleMl: 'രേഖ 3 & 4: പോഷക സംഘടനകളും 17 വിങ്ങുകളും',
        contentMl:
          'SYS (1954), SMF (1976), SKSBV (1993), SKSSF (1989) എന്നിവയുടെ പ്രവർത്തന മേഖലകളും 4-തല സംഘടനാ ശൃംഖലയും.',
      },
      {
        titleMl: 'രേഖ 5: ഔദ്യോഗിക പോർട്ടൽ ലിസ്റ്റ്',
        contentMl:
          'samastha.info, skssf.in, viqaya.skssf.in, skssfsahachari.com, trendinfo.in, sathyadhara.com, suprabhaatham.com, skicr.skssf.in, NotebookLM റഫറൻസ് ലിങ്ക്.',
      },
    ],
  },
  {
    id: 'book_subwings_handbook',
    shelfMl: 'തട്ട് 4 · സേവനം',
    titleMl: 'SKSSF ഉപവിങ്ങുകൾ: സേവന കൈപ്പുസ്തകം',
    authorMl: 'വിഖായ · സഹചാരി · ട്രെൻഡ് · ത്വലബ',
    pagesLabelMl: '3 അധ്യായങ്ങൾ',
    emoji: '📕',
    accentClass: 'border-teal-300 bg-teal-50/70',
    summaryMl:
      'സാമൂഹ്യസേവനവും വിദ്യാഭ്യാസ സഹായവും ആത്മീയ മുന്നേറ്റവും നടത്തുന്ന SKSSF ഉപവിങ്ങുകളെ പരിചയപ്പെടുത്തുന്ന സംക്ഷിപ്ത കൈപ്പുസ്തകം.',
    chaptersMl: [
      {
        titleMl: 'സേവന വിഭാഗങ്ങൾ: വിഖായ, സഹചാരി, മീം',
        contentMl:
          'ദുരന്തനിവാരണം (വിഖായ), ചികിത്സാ സഹായം (സഹചാരി), മെഡിക്കൽ-ആരോഗ്യ രംഗത്തെ ധാർമ്മിക മുന്നേറ്റം (മീം) എന്നിവ സമൂഹത്തിന് താങ്ങാകുന്നു.',
      },
      {
        titleMl: 'വിദ്യാഭ്യാസ-കരിയർ വിഭാഗങ്ങൾ: ട്രെൻഡ്, ത്വലബ, ക്യാമ്പസ്',
        contentMl:
          'കരിയർ ഗൈഡൻസ് (ട്രെൻഡ്), പള്ളി ദർസ്-അറബിക് കോളേജ് ഏകോപനം (ത്വലബ), കോളേജ് വിദ്യാർത്ഥി കൂട്ടായ്മ (ക്യാമ്പസ് വിംഗ്).',
      },
      {
        titleMl: 'പ്രബോധന-മാധ്യമ വിഭാഗങ്ങൾ: ഇബാദ്, ഇസ്തിഖാമ, സൈബർ, സത്യധാര',
        contentMl:
          'ലഹരിവിരുദ്ധ ബോധവൽക്കരണം (ഇബാദ്), ആദർശ പ്രതിരോധം (ഇസ്തിഖാമ), ഡിജിറ്റൽ സംരക്ഷണം (സൈബർ), മുഖപത്രം (സത്യധാര).',
      },
    ],
  },
];

const READ_STORAGE_KEY = 'skssf_notebook_read_ids_v1';

export function loadReadNotebookIds(): Set<string> {
  try {
    const raw = localStorage.getItem(READ_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed.filter((x) => typeof x === 'string')) : new Set();
  } catch {
    return new Set();
  }
}

export function saveReadNotebookIds(ids: Set<string>): void {
  try {
    localStorage.setItem(READ_STORAGE_KEY, JSON.stringify([...ids]));
  } catch {
    // Ignore storage error
  }
}
