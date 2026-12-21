/**
 * Section 23: Morning Timeline Prologue (05:35–05:39 AM -> 10:00 AM Announcement Handoff)
 * & Native React Majlisunnoor Reader
 *
 * Strictly adheres to SKSSF Quiz Game rules:
 *  - ZERO human faces/figures or living creatures in any scene
 *  - Exterior-only Taxi -> Airport -> Helipad/Runway -> Masjid architecture
 *  - ZERO backdrop-blur (opacity fades only)
 *  - ZERO <iframe> (native React Majlisunnoor reader)
 *  - Full Arabic tashkeel throughout
 */
import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  ExternalLink,
  Moon,
  PhoneIncoming,
  Play,
  SkipForward,
  Sparkles,
  Sun,
  Volume2,
} from 'lucide-react';
import { sound } from '../../audio/ui-sfx/sound';
import { narrator } from '../../audio/malayalam-narrator/narrator';

type PrologueStageId = 'cold_open' | 'ustad_advice' | 'phone_timeline' | 'majlis_reader' | 'mission_handoff';

interface MajlisPageItem {
  id: string;
  titleMl: string;
  lines: ReadonlyArray<{
    arabic: string;
    translitMl: string;
    meaningMl: string;
  }>;
}

const MAJLISUNNOOR_PAGES: readonly MajlisPageItem[] = [
  {
    id: 'page_1',
    titleMl: 'ഭാഗം 1: അൽ-ഫാതിഹ (7), ഇഖ്‌ലാസ്-ഫലഖ്-നാസ് & ഫാതിഹ ദുആ',
    lines: [
      {
        arabic: 'بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيمِ ﴿١﴾ اَلْحَمْدُ لِلّٰهِ رَبِّ الْعَالَمِينَ ﴿٢﴾ الرَّحْمٰنِ الرَّحِيمِ ﴿٣﴾ مَالِكِ يَوْمِ الدِّينِ ﴿٤﴾',
        translitMl: 'സൂറത്തുൽ ഫാതിഹ (7 തവണ) — അൽഹംദു ലില്ലാഹി റബ്ബിൽ ആലമീൻ...',
        meaningMl: 'സർവ്വലോക രക്ഷിതാവായ അല്ലാഹുവിന് സ്തുതി. നേർമാർഗ്ഗത്തിലേക്ക് ഞങ്ങളെ നയിക്കേണമേ.',
      },
      {
        arabic: 'لَكَ الْحَمْدُ يَا رَبِّ يَا اَللّٰهُ يَا مَعْبُودُ ○ اَللّٰهُمَّ صَلِّ وَسَلِّمْ عَلَىٰ رَسُولِكَ سَيِّدِنَا مُحَمَّدٍ وَعَلَىٰ آلِ سَيِّدِنَا مُحَمَّدٍ',
        translitMl: 'ലക്കൽ ഹംദു യാ റബ്ബി യാ അല്ലാഹു യാ മഅ്ബൂദ്...',
        meaningMl: 'ആരാധ്യനായ അല്ലാഹുവേ, സർവ്വ സ്തുതിയും നിനക്കാണ്. തിരുനബി ﷺ-യുടെയും കുടുംബത്തിന്റെയും മേൽ സ്വലാത്തും സലാമും വർഷിക്കേണമേ.',
      },
      {
        arabic: 'اَللّٰهُمَّ شَفِّعْهُمْ فِينَا يَا أَرْحَمَ الرَّاحِمِينَ ○ اَللّٰهُمَّ بَلِّغْهُمْ مِنَّا السَّلَامَ',
        translitMl: 'അല്ലാഹുമ്മ ശഫ്ഫിഅ്ഹും ഫീനാ യാ അർഹമ റാഹിമീൻ...',
        meaningMl: 'ബദ്രീങ്ങളായ മഹാന്മാരുടെ ശുപാർശയും അനുഗ്രഹവും ഞങ്ങൾക്ക് നൽകേണമേ, ഞങ്ങളുടെ സലാം അവരിലേക്ക് എത്തിക്കേണമേ.',
      },
    ],
  },
  {
    id: 'page_2',
    titleMl: 'ഭാഗം 2: ബൈത്തുൽ ബദ്‌രിയ്യീൻ (أَبْدَأُ بِسْمِ الْوَاحِدِ)',
    lines: [
      {
        arabic: 'لَا إِلٰهَ إِلَّا اللّٰهُ لَا إِلٰهَ إِلَّا اللّٰهُ ○ لَا إِلٰهَ إِلَّا اللّٰهُ مُحَمَّدٌ رَّسُولُ اللّٰهِ',
        translitMl: 'ലാ ഇലാഹ ഇല്ലല്ലാഹ് — മുഹമ്മദുർ റസൂലുല്ലാഹ് ﷺ',
        meaningMl: 'അല്ലാഹു അല്ലാതെ ആരാധ്യനില്ല; മുഹമ്മദ് നബി ﷺ അല്ലാഹുവിന്റെ ദൂതനാണ്.',
      },
      {
        arabic: 'أَبْدَأُ بِسْمِ الْوَاحِدِ حَمْدًا لَهُ بِالْآبِدِ ○ صَلِّ عَلَىٰ مُحَمَّدٍ وَالْآلِ وَسَلَامُ اللّٰهِ',
        translitMl: 'അബ്ദഉ ബിസ്മിൽ വാഹിദി ഹംദൻ ലഹു ബിൽ ആബിദി...',
        meaningMl: 'ഏകനായ അല്ലാഹുവിന്റെ നാമത്തിൽ സ്തുതിച്ചുകൊണ്ട് തുടങ്ങുന്നു; തിരുനബി ﷺ-യിലും കുടുംബത്തിലും സ്വലാത്തും സലാമും.',
      },
      {
        arabic: 'أَدْعُوكَ يَا مَوْلَىٰ لَنَا بِأَهْلِ بَدْرٍ بَدْرُنَا ○ مُحَمَّدٌ نَّبِيُّنَا صَلِّ عَلَيْهِ يَا اَللّٰهُ',
        translitMl: 'അദ്ഊക്ക യാ മൗലാ ലനാ ബി അഹ്‌ലി ബദ്‌രിൻ ബദ്റുനാ...',
        meaningMl: 'നാഥാ, ബദ്ര്‍ അഹ്‌ലുകാരുടെ ബറക്കത്ത് കൊണ്ട് ഞങ്ങൾ നിന്നോട് പ്രാർത്ഥിക്കുന്നു; തിരുനബി ﷺ-ക്ക് മേൽ അനുഗ്രഹം ചൊരിയേണമേ.',
      },
    ],
  },
  {
    id: 'page_3',
    titleMl: 'ഭാഗം 3: സൂറത്തു യാസീൻ & 3 ഖുൽ',
    lines: [
      {
        arabic: 'يس ﴿١﴾ وَالْقُرْآنِ الْحَكِيمِ ﴿٢﴾ إِنَّكَ لَمِنَ الْمُرْسَلِينَ ﴿٣﴾ عَلَىٰ صِرَاطٍ مُّسْتَقِيمٍ ﴿٤﴾',
        translitMl: 'യാസീൻ, വൽ ഖുർആനിൽ ഹകീം, ഇന്നക്ക ലമിനൽ മുർസലീൻ...',
        meaningMl: 'തത്വജ്ഞാനപൂർണ്ണമായ ഖുർആൻ തന്നെ സത്യം! അങ്ങ് നേരായ പാതയിലുള്ള പ്രവാചകന്മാരിൽ പെട്ടവനാണ്.',
      },
      {
        arabic: 'سَلَامٌ قَوْلًا مِّن رَّبٍّ رَّحِيمٍ ﴿٥٨﴾ إِنَّمَا أَمْرُهُ إِذَا أَرَادَ شَيْئًا أَن يَقُولَ لَهُ كُن فَيَكُونُ ﴿٨٢﴾',
        translitMl: 'സലാമുൻ ഖൗലൻ മിൻ റബ്ബിൻ റഹീം... കുൻ ഫയകൂൻ.',
        meaningMl: 'കരുണാനിധിയായ രക്ഷിതാവിങ്കൽ നിന്നുള്ള സമാധാന ആശംസ; അവൻ ഉദ്ദേശിക്കുമ്പോൾ "ഉണ്ടാകൂ" എന്ന് പറയുകയേ വേണ്ടൂ.',
      },
      {
        arabic: 'قُلْ هُوَ اللّٰهُ أَحَدٌ ﴿١﴾ اَللّٰهُ الصَّمَدُ ﴿٢﴾ لَمْ يَلِدْ وَلَمْ يُولَدْ ﴿٣﴾ وَلَمْ يَكُن لَّهُ كُفُوًا أَحَدٌ ﴿٤﴾',
        translitMl: 'ഖുൽ ഹുവല്ലാഹു അഹദ്... (3 തവണ) തുടർന്ന് സൂറത്തുൽ ഫലഖ് & അന്നാസ്.',
        meaningMl: 'അല്ലാഹു ഏകനും സർവ്വാശ്രയനുമാകുന്നു; അവന് തുല്യനായി ആരുമില്ല.',
      },
    ],
  },
  {
    id: 'page_4',
    titleMl: 'ഭാഗം 4: സ്വലാത്തു തുൻജീന & മജ്‌ലിസ് സമാപന ദുആ',
    lines: [
      {
        arabic: 'اَللّٰهُمَّ صَلِّ عَلَىٰ سَيِّدِنَا مُحَمَّدٍ صَلَاةً تُنْجِينَا بِهَا مِنْ جَمِيعِ الْأَهْوَالِ وَالْبَلِيَّاتِ',
        translitMl: 'അല്ലാഹുമ്മ സ്വല്ലി അലാ സയ്യിദിനാ മുഹമ്മദിൻ സ്വലാത്തൻ തുൻജീനാ ബിഹാ...',
        meaningMl: 'അല്ലാഹുവേ, സർവ്വ വിപത്തുകളിൽ നിന്നും പ്രയാസങ്ങളിൽ നിന്നും ഞങ്ങളെ രക്ഷിക്കുന്ന സ്വലാത്ത് തിരുനബി ﷺ-യിൽ വർഷിക്കേണമേ.',
      },
      {
        arabic: 'اَللّٰهُمَّ نَوِّرْ بِالْعِلْمِ قُلُوبَنَا وَاسْتَعْمِلْ بِطَاعَتِكَ أَبْدَانَنَا وَخَلِّصْ مِنَ الْفِتَنِ أَسْرَارَنَا',
        translitMl: 'അല്ലാഹുമ്മ നവ്വിർ ബിൽ ഇൽമി ഖുലൂബനാ വസ്തഅ്മിൽ ബിത്വാഅത്തിക്ക അബ്ദാനനാ...',
        meaningMl: 'നാഥാ, വിജ്ഞാനം കൊണ്ട് ഞങ്ങളുടെ ഹൃദയങ്ങളെ പ്രകാശിപ്പിക്കുകയും നിന്റെ അനുസരണത്തിൽ ശരീരങ്ങളെ ഉപയോഗപ്പെടുത്തുകയും ചെയ്യേണമേ.',
      },
      {
        arabic: 'رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ ○ آمِينَ',
        translitMl: 'റബ്ബനാ ആതിനാ ഫിദ്ദുൻയാ ഹസനതൻ വഫിൽ ആഖിറതി ഹസനതൻ... ആമീൻ.',
        meaningMl: 'നാഥാ, ഇഹലോകത്തും പരലോകത്തും ഞങ്ങൾക്ക് നന്മ നൽകുകയും നരകശിക്ഷയിൽ നിന്ന് കാക്കുകയും ചെയ്യേണമേ. ആമീൻ.',
      },
    ],
  },
];

export interface MorningTimelinePrologueProps {
  onAwardXp: (amount: number, actionId: string) => void;
  onLaunchAnnouncementMission: () => void;
}

export const MorningTimelinePrologue: React.FC<MorningTimelinePrologueProps> = ({
  onAwardXp,
  onLaunchAnnouncementMission,
}) => {
  const [expanded, setExpanded] = useState(false);
  const [stage, setStage] = useState<PrologueStageId>('cold_open');
  const [exteriorSceneIdx, setExteriorSceneIdx] = useState<0 | 1 | 2>(0);
  const [duskFadeOn, setDuskFadeOn] = useState(false);
  const [selectedMsgIdx, setSelectedMsgIdx] = useState<0 | 1 | 2 | 3>(0);
  const [repliedSteps, setRepliedSteps] = useState<Record<string, boolean>>({});
  const [majlisPageIdx, setMajlisPageIdx] = useState(0);
  const [recitingLineIdx, setRecitingLineIdx] = useState<number | null>(null);

  useEffect(() => {
    if (recitingLineIdx === null) return;
    const total = MAJLISUNNOOR_PAGES[majlisPageIdx].lines.length;
    const timer = window.setTimeout(() => {
      if (recitingLineIdx + 1 < total) {
        setRecitingLineIdx(recitingLineIdx + 1);
      } else {
        setRecitingLineIdx(null);
        sound.playSuccess(2);
        onAwardXp(10, 'prologue_majlis_recite');
      }
    }, 1800);
    return () => window.clearTimeout(timer);
  }, [recitingLineIdx, majlisPageIdx, onAwardXp]);

  const activeMajlisPage = MAJLISUNNOOR_PAGES[majlisPageIdx];

  const handleToggleReply = (key: string) => {
    sound.unlockAudio();
    sound.playSuccess(1);
    setRepliedSteps((prev) => ({ ...prev, [key]: true }));
    onAwardXp(5, `prologue_salam_${key}`);
  };

  return (
    <div className="rounded-2xl border-2 border-amber-400/60 bg-slate-950 text-white overflow-hidden shadow-xl">
      {/* Compact Collapsible Header */}
      <button
        type="button"
        onClick={() => {
          sound.unlockAudio();
          sound.playClick();
          setExpanded((v) => !v);
        }}
        className="w-full px-4 py-3 bg-gradient-to-r from-emerald-950 via-slate-900 to-amber-950 flex items-center justify-between gap-2 text-left cursor-pointer"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-amber-400/20 border border-amber-400/60 flex items-center justify-center shrink-0">
            <Clock className="w-4 h-4 text-amber-300" />
          </div>
          <div className="min-w-0">
            <div className="text-[10px] font-black text-amber-300 tracking-wide">
              05:35 AM – 05:39 AM · صَلَاةُ الصُّبْحِ → 10:00 AM ദൗത്യം
            </div>
            <h3 className="text-xs sm:text-sm font-black text-white truncate">
              പ്രഭാത യാത്ര, മൊബൈൽ ടൈംലൈൻ &amp; മജ്‌ലിസുന്നൂർ വായന
            </h3>
          </div>
        </div>
        <span className="px-2.5 py-1 rounded-xl bg-amber-400 text-slate-950 text-[10.5px] font-black shrink-0">
          {expanded ? 'ചുരുക്കാം ▲' : 'തുറക്കാം ▼'}
        </span>
      </button>

      {expanded && (
        <div className="p-3.5 sm:p-4 space-y-3 border-t border-slate-800">
          {/* Top 5-Step Story Stepper */}
          <div className="flex items-center gap-1 overflow-x-auto pb-1">
            {(
              [
                { id: 'cold_open', label: '05:35 സുബ്ഹി യാത്ര' },
                { id: 'ustad_advice', label: 'മസ്ജിദ് ഉപദേശം' },
                { id: 'phone_timeline', label: '05:36–39 ഫോൺ' },
                { id: 'majlis_reader', label: 'മജ്‌ലിസുന്നൂർ' },
                { id: 'mission_handoff', label: '10:00 AM ദൗത്യം' },
              ] as const
            ).map((step, idx) => (
              <button
                key={step.id}
                type="button"
                onClick={() => setStage(step.id)}
                className={`px-2.5 py-1.5 rounded-xl text-[10px] font-black whitespace-nowrap border cursor-pointer shrink-0 ${
                  stage === step.id
                    ? 'bg-emerald-400 text-slate-950 border-white'
                    : 'bg-slate-900 text-slate-300 border-slate-700 hover:bg-slate-800'
                }`}
              >
                {idx + 1}. {step.label}
              </button>
            ))}
          </div>

          {/* STAGE 1: 05:35 AM COLD OPEN */}
          {stage === 'cold_open' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-900 border border-slate-800 px-3 py-2">
                <div className="flex items-center gap-2 text-xs font-black text-amber-300">
                  <PhoneIncoming className="w-4 h-4 animate-pulse" />
                  <span>05:35 AM · ഫോൺ റിംഗ് + أَذَانُ الصُّبْحِ</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      sound.unlockAudio();
                      sound.playAdhanFull();
                    }}
                    className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-black inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>ബാങ്ക് കേൾക്കാം</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      narrator.speak(
                        'അസ്സലാമു അലൈക്കും വറഹ്മത്തുല്ലാഹ്! ഞാൻ വണ്ടി പള്ളിയുടെ ഉള്ളിൽ ഒതുക്കി ഇടാം. ഞാനും വരുന്നുണ്ട്.',
                        '05:35 AM സുബ്ഹി യാത്ര'
                      )
                    }
                    className="px-2.5 py-1 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-[10px] font-black inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>സംഭാഷണം</span>
                  </button>
                </div>
              </div>

              {/* 3 Exterior-Only Architectural Scenes (NO human faces, NO empty interiors) */}
              <div className="flex items-center gap-1.5">
                {[
                  '1. ടാക്സി → എയർപോർട്ട് (പുറംഭാഗം)',
                  '2. ഹെലിപാഡ് & റൺവേ',
                  '3. മഹല്ല് മസ്ജിദ് അങ്കണം',
                ].map((label, idx) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => setExteriorSceneIdx(idx as 0 | 1 | 2)}
                    className={`flex-1 py-1.5 px-2 rounded-xl text-[9.5px] font-black border cursor-pointer truncate ${
                      exteriorSceneIdx === idx
                        ? 'bg-sky-400 text-slate-950 border-white'
                        : 'bg-slate-900 text-slate-300 border-slate-700'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="rounded-2xl overflow-hidden border border-slate-700 bg-gradient-to-b from-indigo-950 via-slate-900 to-emerald-950 h-44 relative">
                {exteriorSceneIdx === 0 && (
                  <svg viewBox="0 0 600 180" className="w-full h-full" aria-hidden="true">
                    <rect width="600" height="180" fill="#0f172a" />
                    <circle cx="520" cy="36" r="14" fill="#fef08a" opacity="0.85" />
                    <rect x="60" y="55" width="320" height="75" rx="8" fill="#1e293b" stroke="#38bdf8" strokeWidth="2" />
                    <rect x="85" y="75" width="90" height="34" rx="4" fill="#0284c7" opacity="0.7" />
                    <rect x="195" y="75" width="90" height="34" rx="4" fill="#0284c7" opacity="0.7" />
                    <rect x="0" y="130" width="600" height="50" fill="#334155" />
                    <path d="M405 128 L422 104 H490 L512 128 Z" fill="#facc15" />
                    <circle cx="430" cy="132" r="10" fill="#0f172a" stroke="#e2e8f0" strokeWidth="2" />
                    <circle cx="488" cy="132" r="10" fill="#0f172a" stroke="#e2e8f0" strokeWidth="2" />
                    <text x="220" y="42" textAnchor="middle" fill="#bae6fd" fontSize="13" fontWeight="bold">
                      مَطَارُ مَلَبَار · മലബാർ എയർപോർട്ട് ടെർമിനൽ (പുറം കാഴ്ച)
                    </text>
                  </svg>
                )}
                {exteriorSceneIdx === 1 && (
                  <svg viewBox="0 0 600 180" className="w-full h-full" aria-hidden="true">
                    <rect width="600" height="180" fill="#020617" />
                    <rect x="0" y="120" width="600" height="60" fill="#1e293b" />
                    <line x1="20" y1="150" x2="580" y2="150" stroke="#facc15" strokeDasharray="16 10" strokeWidth="3" />
                    <ellipse cx="180" cy="145" rx="52" ry="12" fill="none" stroke="#34d399" strokeWidth="2.5" />
                    <text x="180" y="149" textAnchor="middle" fill="#34d399" fontSize="14" fontWeight="bold">
                      H
                    </text>
                    <path d="M320 68 L430 62 L462 72 L430 82 L320 76 Z" fill="#f8fafc" />
                    <path d="M365 65 L395 42 L408 42 L390 65 Z" fill="#38bdf8" />
                    <text x="300" y="30" textAnchor="middle" fill="#fde047" fontSize="13" fontWeight="bold">
                      تَحْلِيقٌ آمِنٌ · പ്രഭാത റൺവേ &amp; ഹെലിപാഡ് ലാൻഡിംഗ്
                    </text>
                  </svg>
                )}
                {exteriorSceneIdx === 2 && (
                  <svg viewBox="0 0 600 180" className="w-full h-full" aria-hidden="true">
                    <rect width="600" height="180" fill="#064e3b" />
                    <rect x="0" y="135" width="600" height="45" fill="#0f172a" />
                    <rect x="185" y="75" width="230" height="60" rx="6" fill="#ecfdf5" stroke="#10b981" strokeWidth="2.5" />
                    <path d="M240 75 Q300 22 360 75 Z" fill="#059669" stroke="#fde047" strokeWidth="2" />
                    <rect x="145" y="45" width="18" height="90" fill="#d1fae5" />
                    <rect x="437" y="45" width="18" height="90" fill="#d1fae5" />
                    <path d="M480 132 L492 114 H542 L556 132 Z" fill="#10b981" stroke="#ffffff" strokeWidth="1.5" />
                    <text x="300" y="24" textAnchor="middle" fill="#fde68a" fontSize="13" fontWeight="bold">
                      مَسْجِدُ الْمَحَلَّةِ · പ്രഭാത നിസ്കാരത്തിന് മഹല്ല് മസ്ജിദിലേക്ക്
                    </text>
                  </svg>
                )}
              </div>

              {/* Two-Voice Malabar Dialogue */}
              <div className="rounded-xl bg-slate-900 border border-emerald-500/35 p-3 space-y-2">
                <div className="flex items-start gap-2 text-xs">
                  <span className="px-2 py-0.5 rounded bg-sky-500/20 text-sky-200 font-black shrink-0">
                    സഹയാത്രികൻ
                  </span>
                  <p className="text-slate-200">
                    <span className="text-amber-300 font-black" dir="rtl" lang="ar">
                      اَلسَّلَامُ عَلَيْكُمْ وَرَحْمَةُ اللّٰهِ
                    </span>{' '}
                    — സുബ്ഹി ബാങ്ക് വിളിച്ചു! നമ്മുടെ വാഹനം പള്ളിക്ക് മുന്നിൽ പാർക്ക് ചെയ്യാമല്ലോ.
                  </p>
                </div>
                <div className="flex items-start gap-2 text-xs">
                  <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-200 font-black shrink-0">
                    നിങ്ങൾ
                  </span>
                  <p className="text-emerald-100 font-bold">
                    <span className="text-amber-300 font-black" dir="rtl" lang="ar">
                      وَعَلَيْكُمُ السَّلَامُ وَرَحْمَةُ اللّٰهِ
                    </span>{' '}
                    — “ഞാൻ വണ്ടി പള്ളിയുടെ ഉള്ളിൽ ഒതുക്കി ഇടാം. ഞാനും വരുന്നുണ്ട്.”
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setStage('ustad_advice')}
                className="w-full py-2.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span>അടുത്തത്: മസ്ജിദ് ഉസ്താദിന്റെ പ്രഭാത ഉപദേശം</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* STAGE 2: MASJID USTAD MENTORSHIP & POST-MAGHRIB OPACITY FADE */}
          {stage === 'ustad_advice' && (
            <div className="space-y-3">
              <div
                className={`rounded-2xl border p-4 space-y-2.5 transition-opacity duration-500 ${
                  duskFadeOn
                    ? 'bg-indigo-950 border-amber-400/55 opacity-95'
                    : 'bg-emerald-950 border-emerald-400/55 opacity-100'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-black text-amber-300">
                    {duskFadeOn
                      ? '🌙 بَعْدَ الْمَغْرِبِ · മഗ്‌രിബിന് ശേഷമുള്ള സമാധാന സദസ്സ്'
                      : '🌅 صَلَاةُ الصُّبْحِ · സുബ്ഹിക്ക് ശേഷമുള്ള ഉസ്താദിന്റെ മാർഗ്ഗനിർദ്ദേശം'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setDuskFadeOn((v) => !v)}
                    className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-[10px] font-black text-amber-200 inline-flex items-center gap-1 cursor-pointer"
                  >
                    {duskFadeOn ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                    <span>{duskFadeOn ? 'പ്രഭാതം' : 'بَعْدَ الْمَغْرِبِ ഫേഡ്'}</span>
                  </button>
                </div>

                <p className="text-xs sm:text-sm text-emerald-50 leading-relaxed font-medium">
                  <strong>മഹല്ല് ഉസ്താദ് (اَلْأُسْتَاذُ):</strong> “മക്കളേ, സത്യസന്ധതയും സമൂഹത്തോടുള്ള സേവനവുമാണ് ഒരു വിദ്യാർത്ഥി നേതാവിന്റെ ഏറ്റവും വലിയ അലങ്കാരം. യാത്രകളിലും സംഘടനാ പ്രവർത്തനങ്ങളിലും സലാം ചൊല്ലാനും പരസ്പര ബഹുമാനം പുലർത്താനും ഒരിക്കലും മറക്കരുത്. വൈകുന്നേരം മജ്‌ലിസുന്നൂറിൽ നമുക്കെല്ലാവർക്കും ഒരുമിക്കാം!”
                </p>

                <button
                  type="button"
                  onClick={() =>
                    narrator.speak(
                      'മക്കളേ, സത്യസന്ധതയും സമൂഹത്തോടുള്ള സേവനവുമാണ് ഒരു വിദ്യാർത്ഥി നേതാവിന്റെ ഏറ്റവും വലിയ അലങ്കാരം. വൈകുന്നേരം മജ്‌ലിസുന്നൂറിൽ നമുക്ക് ഒരുമിക്കാം.',
                      'ഉസ്താദിന്റെ ഉപദേശം'
                    )
                  }
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[10.5px] font-black inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>ഉസ്താദിന്റെ വാക്കുകൾ കേൾക്കാം</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => setStage('phone_timeline')}
                className="w-full py-2.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span>അടുത്തത്: 05:36–05:39 AM ഫോൺ ടൈംലൈൻ</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* STAGE 3: INTERACTIVE 05:36-05:39 AM PHONE TIMELINE */}
          {stage === 'phone_timeline' && (
            <div className="space-y-2.5">
              <div className="grid grid-cols-4 gap-1.5">
                {[
                  { idx: 0, time: '05:36 AM', title: 'പ്രസിഡന്റ്' },
                  { idx: 1, time: '05:37 AM', title: 'SKSSF ഗ്രൂപ്പ്' },
                  { idx: 2, time: '05:38 AM', title: 'സെക്രട്ടറി !' },
                  { idx: 3, time: '05:39 AM', title: 'വർക്കിംഗ് സെക്.' },
                ].map((item) => (
                  <button
                    key={item.time}
                    type="button"
                    onClick={() => setSelectedMsgIdx(item.idx as 0 | 1 | 2 | 3)}
                    className={`p-2 rounded-xl border text-left cursor-pointer ${
                      selectedMsgIdx === item.idx
                        ? 'bg-sky-500/25 border-sky-400 text-white'
                        : 'bg-slate-900 border-slate-700 text-slate-300'
                    }`}
                  >
                    <div className="text-[9.5px] font-black text-amber-300 tabular-nums">{item.time}</div>
                    <div className="text-[10px] font-black truncate">{item.title}</div>
                  </button>
                ))}
              </div>

              <div className="rounded-2xl bg-slate-900 border-2 border-slate-700 p-3.5 space-y-2.5">
                {selectedMsgIdx === 0 && (
                  <>
                    <div className="flex items-center justify-between text-[10.5px] font-black text-emerald-300">
                      <span>05:36 AM · യൂണിറ്റ് പ്രസിഡന്റ് (പ്രൈവറ്റ് ചാറ്റ്)</span>
                      <span className="px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/40">1-ന്-1</span>
                    </div>
                    <p className="text-xs text-slate-100 leading-relaxed">
                      <span className="text-amber-300 font-black" dir="rtl" lang="ar">
                        اَلسَّلَامُ عَلَيْكُمْ وَرَحْمَةُ اللّٰهِ وَبَرَكَاتُهُ
                      </span>
                      <br />
                      സുബ്ഹി നമസ്കാരം കഴിഞ്ഞ് നമ്മുടെ യൂണിറ്റ് പ്രവർത്തനങ്ങൾ ചിട്ടപ്പെടുത്തണം. ഇന്ന് 10:00 AM-ന് അനൗൺസ്‌മെന്റ് ജീപ്പ് സജ്ജമാണല്ലോ?
                    </p>
                    <button
                      type="button"
                      onClick={() => handleToggleReply('0536_pres')}
                      className={`px-3 py-1.5 rounded-xl text-[11px] font-black inline-flex items-center gap-1.5 cursor-pointer ${
                        repliedSteps['0536_pres']
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400'
                          : 'bg-emerald-400 text-slate-950'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>
                        {repliedSteps['0536_pres']
                          ? 'മറുപടി അയച്ചു: وَعَلَيْكُمُ السَّلَامُ ✓'
                          : 'സലാം മറുപടി: وَعَلَيْكُمُ السَّلَامُ'}
                      </span>
                    </button>
                  </>
                )}

                {selectedMsgIdx === 1 && (
                  <>
                    <div className="flex items-center justify-between text-[10.5px] font-black text-sky-300">
                      <span>05:37 AM · SKSSF പൊതുഗ്രൂപ്പ്</span>
                      <span className="px-2 py-0.5 rounded bg-sky-500/20 border border-sky-400/40">ഗ്രൂപ്പ്</span>
                    </div>
                    <p className="text-xs text-slate-100 leading-relaxed">
                      <strong>SKSSF പൊതുഗ്രൂപ്പ്:</strong> ഇന്നത്തെ യൂണിറ്റ് ദിനചര്യ: പ്രഭാത പഠന വായന കഴിഞ്ഞ് കൃത്യം 10:00 AM-ന് അനൗൺസ്‌മെന്റ് ദൗത്യവും വൈകുന്നേരം മജ്‌ലിസുന്നൂർ പ്രാർത്ഥനാ സംഗമവും നടക്കും.
                    </p>
                  </>
                )}

                {selectedMsgIdx === 2 && (
                  <>
                    <div className="flex items-center justify-between text-[10.5px] font-black text-rose-300">
                      <span>05:38 AM · സെക്രട്ടറി · പ്രധാന അറിയിപ്പ് !</span>
                      <span className="px-2 py-0.5 rounded bg-rose-500/25 border border-rose-400 text-rose-200">
                        ! അടിയന്തരം
                      </span>
                    </div>
                    <p className="text-xs text-slate-100 leading-relaxed">
                      <span className="text-amber-300 font-black" dir="rtl" lang="ar">
                        اَلسَّلَامُ عَلَيْكُمْ — مَجْلِسُ النُّورِ
                      </span>
                      <br />
                      എല്ലാ അംഗങ്ങളും നിർബന്ധമായും മജ്‌ലിസുന്നൂറിൽ പങ്കെടുക്കണമെന്ന് ഓർമ്മിപ്പിക്കുന്നു!
                    </p>
                    <button
                      type="button"
                      onClick={() => handleToggleReply('0538_sec')}
                      className={`px-3 py-1.5 rounded-xl text-[11px] font-black inline-flex items-center gap-1.5 cursor-pointer ${
                        repliedSteps['0538_sec']
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400'
                          : 'bg-amber-400 text-slate-950'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>
                        {repliedSteps['0538_sec']
                          ? 'മറുപടി അയച്ചു: وَعَلَيْكُمُ السَّلَامُ ✓'
                          : '1-ടാപ്പ് സലാം മറുപടി അയക്കാം'}
                      </span>
                    </button>
                  </>
                )}

                {selectedMsgIdx === 3 && (
                  <>
                    <div className="flex items-center justify-between text-[10.5px] font-black text-amber-300">
                      <span>05:39 AM · വർക്കിംഗ് സെക്രട്ടറി</span>
                      <span className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/40" dir="rtl" lang="ar">
                        أَوْرَادٌ وَمَنَاقِبُ
                      </span>
                    </div>
                    <p className="text-xs text-slate-100 leading-relaxed">
                      <span className="text-amber-300 font-black" dir="rtl" lang="ar">
                        اَلسَّلَامُ عَلَيْكُمْ — أَوْرَادٌ وَمَنَاقِبُ
                      </span>
                      <br />
                      മജ്‌ലിസുന്നൂർ പാരായണത്തിനായി ഔദ്യോഗിക <strong>«ഔറാദ് വൽ മനാഖിബ്»</strong> ആപ്പ് താഴെയുള്ള സ്റ്റോറുകളിൽ ലഭ്യമാണ്:
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      <a
                        href="https://play.google.com/store"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-xl bg-emerald-950/70 hover:bg-emerald-900 border border-emerald-500/50 p-2 flex items-center justify-between gap-2 text-[10.5px] font-black text-emerald-200"
                      >
                        <span>▶ Google Play · ഔറാദ്</span>
                        <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                      </a>
                      <a
                        href="https://www.apple.com/app-store/"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-xl bg-sky-950/70 hover:bg-sky-900 border border-sky-500/50 p-2 flex items-center justify-between gap-2 text-[10.5px] font-black text-sky-200"
                      >
                        <span> App Store · ഔറാദ്</span>
                        <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                      </a>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleToggleReply('0539_work')}
                      className={`px-3 py-1.5 rounded-xl text-[11px] font-black inline-flex items-center gap-1.5 cursor-pointer ${
                        repliedSteps['0539_work']
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400'
                          : 'bg-emerald-400 text-slate-950'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>
                        {repliedSteps['0539_work']
                          ? 'സലാം മറുപടി: وَعَلَيْكُمُ السَّلَامُ ✓'
                          : '1-ടാപ്പ് സലാം മറുപടി അയക്കാം'}
                      </span>
                    </button>
                  </>
                )}
              </div>

              <button
                type="button"
                onClick={() => setStage('majlis_reader')}
                className="w-full py-2.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span>അടുത്തത്: നേറ്റീവ് മജ്‌ലിസുന്നൂർ പുസ്തകം വായിക്കാം</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* STAGE 4: NATIVE REACT MAJLISUNNOOR READER (ZERO <iframe>!) */}
          {stage === 'majlis_reader' && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-[180px_1fr] gap-3">
                {/* Stylized Madrasa Archway Backdrop */}
                <div className="rounded-2xl bg-gradient-to-b from-emerald-950 via-teal-950 to-slate-900 border border-emerald-400/50 p-3 flex flex-col justify-between">
                  <svg viewBox="0 0 180 140" className="w-full h-28" aria-hidden="true">
                    <rect x="18" y="42" width="144" height="86" rx="10" fill="#064e3b" stroke="#fbbf24" strokeWidth="2" />
                    <path d="M52 42 Q90 8 128 42 Z" fill="#047857" stroke="#fde047" strokeWidth="2" />
                    <path d="M72 128 V76 Q90 58 108 76 V128 Z" fill="#022c22" stroke="#34d399" strokeWidth="1.5" />
                    <circle cx="90" cy="22" r="5" fill="#fde047" />
                  </svg>
                  <div className="text-center space-y-0.5">
                    <div className="text-xs font-black text-amber-300" dir="rtl" lang="ar">
                      مَجْلِسُ النُّورِ
                    </div>
                    <div className="text-[10px] font-bold text-emerald-200">
                      മദ്രസ പ്രാർത്ഥനാ വേദി
                    </div>
                  </div>
                </div>

                {/* Native React Lyrics & Booklet Reader */}
                <div className="rounded-2xl bg-amber-50 text-slate-900 border-2 border-amber-400 p-3.5 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-200 pb-2">
                    <div className="flex items-center gap-1.5 font-black text-xs text-emerald-900">
                      <BookOpen className="w-4 h-4 text-emerald-700" />
                      <span>{activeMajlisPage.titleMl}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      {MAJLISUNNOOR_PAGES.map((p, idx) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            setRecitingLineIdx(null);
                            setMajlisPageIdx(idx);
                          }}
                          className={`px-2 py-0.5 rounded-lg text-[10px] font-black cursor-pointer ${
                            majlisPageIdx === idx
                              ? 'bg-emerald-700 text-white'
                              : 'bg-amber-200/70 text-emerald-950'
                          }`}
                        >
                          {idx + 1}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    {activeMajlisPage.lines.map((line, lIdx) => {
                      const highlighted = recitingLineIdx === lIdx;
                      return (
                        <div
                          key={line.arabic}
                          className={`rounded-xl p-2.5 border transition-colors ${
                            highlighted
                              ? 'bg-emerald-100 border-emerald-600 shadow-sm'
                              : 'bg-white border-amber-200/80'
                          }`}
                        >
                          <p
                            dir="rtl"
                            lang="ar"
                            className="text-base sm:text-lg font-extrabold text-emerald-950 leading-loose text-right"
                          >
                            {line.arabic}
                          </p>
                          <p className="text-[10.5px] font-bold text-amber-800 mt-0.5">
                            {line.translitMl}
                          </p>
                          <p className="text-[10.5px] text-slate-700">{line.meaningMl}</p>
                        </div>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        sound.unlockAudio();
                        sound.playSuccess(1);
                        setRecitingLineIdx(0);
                      }}
                      className="flex-1 min-h-[38px] px-3 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Sparkles className="w-4 h-4 text-amber-300" />
                      <span>ഒപ്പം ചൊല്ലാം (أُرَدِّدُ مَعَكُمْ)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setRecitingLineIdx(null);
                        setStage('mission_handoff');
                      }}
                      className="min-h-[38px] px-3 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-black flex items-center gap-1 cursor-pointer"
                    >
                      <SkipForward className="w-3.5 h-3.5" />
                      <span>സ്കിപ്പ് ചെയ്യാം (تَخَطِّي)</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STAGE 5: HANDOFF TO 10:00 AM ANNOUNCEMENT MISSION */}
          {stage === 'mission_handoff' && (
            <div className="rounded-2xl bg-gradient-to-br from-emerald-900 via-teal-900 to-slate-900 border border-emerald-400/60 p-4 text-center space-y-3">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-amber-400/20 border border-amber-300 text-amber-200 text-xs font-black">
                <CheckCircle2 className="w-4 h-4" />
                <span>05:39 AM പ്രഭാത തയ്യാറെടുപ്പ് പൂർത്തിയായി!</span>
              </div>
              <h4 className="text-base font-black text-white">
                ഇനി 10:00 AM അനൗൺസ്‌മെന്റ് ദൗത്യത്തിലേക്ക്!
              </h4>
              <p className="text-xs text-emerald-100 max-w-xl mx-auto">
                യൂണിറ്റ് സെക്രട്ടറിയും സഹപ്രവർത്തകരും സജ്ജമാക്കി വെച്ചിട്ടുള്ള SKSSF അനൗൺസ്‌മെന്റ് ജീപ്പിൽ കയറി മഹല്ലിന്റെ വിവിധ ബേകളിലേക്ക് സന്ദേശം എത്തിക്കാം!
              </p>
              <button
                type="button"
                onClick={() => {
                  onAwardXp(10, 'prologue_morning_handoff');
                  onLaunchAnnouncementMission();
                }}
                className="px-5 py-2.5 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs sm:text-sm font-black inline-flex items-center gap-2 cursor-pointer shadow-lg"
              >
                <span>🚐 10:00 AM അനൗൺസ്‌മെന്റ് തുടങ്ങാം</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
