import React, { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  HelpCircle,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { sound } from '../../audio/ui-sfx/sound';
import { useRegisterModal } from '../../utils/modalStack';

interface FaqEntry {
  id: string;
  categoryId: 'modes' | 'world' | 'morning' | 'phone' | 'chat' | 'recovery';
  categoryLabelMl: string;
  questionMl: string;
  answerMl: string;
  keywords: string;
}

const FAQ_CATEGORIES: ReadonlyArray<{ id: 'all' | FaqEntry['categoryId']; labelMl: string }> = [
  { id: 'all', labelMl: 'എല്ലാം' },
  { id: 'modes', labelMl: 'ഗെയിം & ക്വിസ്' },
  { id: 'world', labelMl: '3D ലോകം & ചാർജ്' },
  { id: 'morning', labelMl: 'സുബ്ഹി & മജ്‌ലിസ്' },
  { id: 'phone', labelMl: 'സ്മാർട്ട്‌ഫോൺ OS' },
  { id: 'chat', labelMl: 'സേഫ് ചാറ്റ് & PNG' },
  { id: 'recovery', labelMl: 'ഹാർട്ട് & ബാക്കപ്പ്' },
];

const FAQ_ENTRIES: readonly FaqEntry[] = [
  {
    id: 'faq_instant_timer',
    categoryId: 'modes',
    categoryLabelMl: 'ഗെയിം & ക്വിസ്',
    questionMl: '5-മിനിറ്റ് ഇൻസ്റ്റന്റ് പ്ലേയിലും ക്വിസ് അരീനയിലും സമയം എങ്ങനെയാണ് പ്രവർത്തിക്കുന്നത്?',
    answerMl:
      'സമ്മർദ്ദം ഒഴിവാക്കാൻ കൗണ്ട്ഡൗൺ ടൈമറിന് പകരം 00:00 മുതൽ മുന്നോട്ട് എണ്ണുന്ന അപ്പ്-കൗണ്ടിംഗ് ടൈമർ (Elapsed Timer) ആണ് ഉപയോഗിക്കുന്നത്. സമയം തീർന്നതുകൊണ്ട് കളി പെട്ടെന്ന് നിൽക്കില്ല; എന്നാൽ വേഗത്തിൽ ഉത്തരങ്ങൾ പൂർത്തിയാക്കുമ്പോൾ അധിക സ്പീഡ് ബോണസ് XP ലഭിക്കും.',
    keywords: 'instant play timer arena quiz blitz speed bonus xp മിനിറ്റ് ടൈമർ',
  },
  {
    id: 'faq_momentum_quizzes',
    categoryId: 'modes',
    categoryLabelMl: 'ഗെയിം & ക്വിസ്',
    questionMl: 'മൊമെന്റം 26 (Momentum 26) & സമസ്ത ചരിത്ര ചോദ്യങ്ങൾ എവിടെ ലഭിക്കും?',
    answerMl:
      'ക്വിക്ക് പ്ലേ ക്വിസ് ഡെക്കുകളിലും നോളജ് ക്വിസ് അരീനയിലും (10+ ചോദ്യങ്ങൾ) മൊമെന്റം 26, സമസ്ത ചരിത്രം, ക്രൈസിസ് മാനേജ്‌മെന്റ് (LPC), വിങ്സ് & 5W1H റിപ്പോർട്ടിംഗ് എന്നിവയിൽ നിന്നുള്ള ചോദ്യങ്ങൾ സ്വാഭാവികമായി ഉൾപ്പെടുത്തിയിട്ടുണ്ട്.',
    keywords: 'momentum 26 samastha quiz arena lpc wings മൊമെന്റം ക്വിസ്',
  },
  {
    id: 'faq_3d_service',
    categoryId: 'world',
    categoryLabelMl: '3D ലോകം & ചാർജ്',
    questionMl: '3D ലോകത്തിലെ സർവീസ് സ്റ്റേഷനുകളും മൊബൈൽ ഷോപ്പും എങ്ങനെ കണ്ടെത്താം?',
    answerMl:
      '3D വേൾഡ് മാപ്പിൽ വെഹിക്കിൾ വാഷ്, പെയിന്റ് ഷോപ്പ്, മെക്കാനിക് ഗാരേജ്, ഷിപ്പ് ഡ്രൈഡോക്ക് എന്നിവയ്ക്ക് നേരിട്ടുള്ള 1-ടാപ്പ് GPS പിൻ ഷോർട്ട്‌കട്ട് ഉണ്ട്. കൂടാതെ പട്ടണത്തിലെ 3D മൊബൈൽ ഷോപ്പ് & ചാർജിംഗ് ബേയിൽ എത്തിയാൽ ഫോൺ ബാറ്ററി ചാർജ് ചെയ്യാനും ആപ്പ് ഡ്രോയർ തുറക്കാനും സാധിക്കും.',
    keywords: '3d map service station wash paint mechanic drydock mobile shop charge പിൻ',
  },
  {
    id: 'faq_3d_spotting',
    categoryId: 'world',
    categoryLabelMl: '3D ലോകം & ചാർജ്',
    questionMl: 'വാഹന സ്പോട്ടിംഗും കാലാവസ്ഥയും എങ്ങനെയാണ് പ്രവർത്തിക്കുന്നത്?',
    answerMl:
      'കൈരളിയിലെ നഗരങ്ങളിലും തുറമുഖങ്ങളിലും മറ്റ് പ്ലെയിൻ/കാറുകൾ/കപ്പലുകൾ കാണുമ്പോൾ 3D സ്പോട്ടിംഗ് ബോർഡിൽ രേഖപ്പെടുത്താം; ആദ്യ സ്പോട്ടിംഗിന് ബോണസ് XP ലഭിക്കും. മഴയും ചുഴലിക്കാറ്റും ഇടിയും ഉൾപ്പെടെയുള്ള കാലാവസ്ഥാ മാറ്റങ്ങൾ സ്മാർട്ട്‌ഫോണിലെ കാലാവസ്ഥാ ആപ്പിൽ രേഖപ്പെടുത്തപ്പെടും.',
    keywords: 'spotting weather rain thunderstorm mobile app 3d സ്പോട്ടിംഗ് കാലാവസ്ഥ',
  },
  {
    id: 'faq_morning_majlis',
    categoryId: 'morning',
    categoryLabelMl: 'സുബ്ഹി & മജ്‌ലിസ്',
    questionMl: 'സുബ്ഹി പ്രഭാത പ്രോലോഗും മജ്‌ലിസുന്നൂർ വായനയും എങ്ങനെ ഉപയോഗിക്കാം?',
    answerMl:
      'കരിയർ & സ്റ്റോറി ടാബിലെ പ്രഭാത പ്രോലോഗ് തുറന്നാൽ 05:35 AM സുബ്ഹി ബാങ്ക് മുതൽ മസ്ജിദ് ഉസ്താദിന്റെ ഉപദേശവും 05:36–05:39 AM ഫോൺ ടൈംലൈനും കാണാം. തുടർന്ന് 4 ഭാഗങ്ങളുള്ള നേറ്റീവ് റിയാക്ട് മജ്‌ലിസുന്നൂർ പുസ്തകം (പൂർണ്ണ തശ്‌കീലോടെ) വായിക്കുകയോ സ്കിപ്പ് ചെയ്ത് 10:00 AM ജീപ്പ് ദൗത്യത്തിലേക്ക് പ്രവേശിക്കുകയോ ചെയ്യാം.',
    keywords: 'subahi morning prologue majlisunnoor adhan മജ്ലിസുന്നൂർ സുബ്ഹി ബാങ്ക്',
  },
  {
    id: 'faq_phone_os',
    categoryId: 'phone',
    categoryLabelMl: 'സ്മാർട്ട്‌ഫോൺ OS',
    questionMl: 'ഇൻ-ഗെയിം സ്മാർട്ട്‌ഫോൺ OS-ൽ എന്തെല്ലാം ആപ്പുകൾ ഉണ്ട്?',
    answerMl:
      'ഡയൽപാഡ്, കോൾ ലോഗ്, ചാറ്റ് & വാൾ, ഗാലറി (നേട്ട PNG കാർഡുകൾ & സ്ക്രീൻഷോട്ടുകൾ), GPS മാപ്പ്, ഹിജ്‌രി-ഗ്രിഗോറിയൻ കലണ്ടർ, കാലാവസ്ഥാ ആപ്പ്, 100% മലയാളം വോയിസ് റീഡർ, ബാറ്ററി സ്റ്റാറ്റസ് എന്നിവയെല്ലാം ഫോൺ ഹോം സ്ക്രീനിലും 3x3 ആപ്പ് ഡ്രോയറിലും ലഭ്യമാണ്. ബാറ്ററി 10%-ൽ താഴെയായാൽ പവർ സേവർ ഓണാകും.',
    keywords: 'smartphone os dialpad gallery calendar weather battery app drawer ഫോൺ ബാറ്ററി',
  },
  {
    id: 'faq_chat_png',
    categoryId: 'chat',
    categoryLabelMl: 'സേഫ് ചാറ്റ് & PNG',
    questionMl: 'ചാറ്റിലും വാളിലും സേഫ് കീബോർഡ് മാത്രം എന്തുകൊണ്ടാണ് ഉപയോഗിക്കുന്നത്?',
    answerMl:
      'പഠിതാക്കൾക്കിടയിൽ മാന്യവും സുരക്ഷിതവുമായ ആശയവിനിമയം ഉറപ്പാക്കാനാണ് 16 വിഭാഗങ്ങളിലായി 160-ലധികം തശ്‌കീലോടുകൂടിയ അറബി, മലയാളം, ഇംഗ്ലീഷ് സലാം-ആശംസ-മൊമെന്റം വാചകങ്ങളുള്ള SafeChatKeyboard സജ്ജമാക്കിയിട്ടുള്ളത്. കൂടാതെ നേട്ട കാർഡുകൾ PNG ആയി ഡൗൺലോഡ് ചെയ്യാനും ഗാലറിയിൽ സൂക്ഷിക്കാനും സാധിക്കും.',
    keywords: 'safe chat keyboard png achievement card sticker സലാം കീബോർഡ് കാർഡ്',
  },
  {
    id: 'faq_hearts_backup',
    categoryId: 'recovery',
    categoryLabelMl: 'ഹാർട്ട് & ബാക്കപ്പ്',
    questionMl: 'ഹാർട്ടുകൾ (❤️) തീർന്നാൽ എങ്ങനെ തിരികെ നേടാം? .skbkp ബാക്കപ്പ് എന്തിനാണ്?',
    answerMl:
      'ഹാർട്ടുകൾ പൂജ്യമായാലും വിഷമിക്കേണ്ട! മുകളിലെ ❤️ ഹാർട്ട് ബട്ടണിലോ റിക്കവറി മോഡലിലോ ടാപ്പ് ചെയ്ത് 2 ലളിതമായ റിവിഷൻ ചോദ്യങ്ങൾക്ക് ഉത്തരം നൽകിയാൽ 2 ഹാർട്ടുകൾ ഉടൻ തിരികെ ലഭിക്കും. സൈഡ് മെനുവിലും Settings-ലും ഉള്ള .skbkp ബാക്കപ്പ് വഴി നിങ്ങളുടെ മുഴുവൻ പുരോഗതിയും പാസ്‌വേഡ് സംരക്ഷണത്തോടെ സേവ് ചെയ്യാം.',
    keywords: 'hearts recovery lives backup skbkp restore reset ഹാർട്ട് ബാക്കപ്പ് റീസ്റ്റോർ',
  },
];

export interface HelpFaqModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const HelpFaqModal: React.FC<HelpFaqModalProps> = ({ isOpen, onClose }) => {
  useRegisterModal('help-faq', isOpen, onClose);

  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'all' | FaqEntry['categoryId']>('all');
  const [expandedId, setExpandedId] = useState<string>(FAQ_ENTRIES[0].id);

  const filteredFaqs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return FAQ_ENTRIES.filter((item) => {
      if (selectedCategory !== 'all' && item.categoryId !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      return (
        item.questionMl.toLowerCase().includes(q) ||
        item.answerMl.toLowerCase().includes(q) ||
        item.categoryLabelMl.toLowerCase().includes(q) ||
        item.keywords.toLowerCase().includes(q)
      );
    });
  }, [query, selectedCategory]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="സഹായം & FAQ"
      onClick={onClose}
      className="fixed inset-0 z-[140] bg-slate-950/85 flex items-stretch sm:items-center justify-center p-0 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full h-[100dvh] sm:h-auto sm:max-h-[88dvh] sm:max-w-2xl flex flex-col sm:rounded-3xl border-0 sm:border-2 border-amber-400/80 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-emerald-950 via-emerald-900 to-teal-900 px-4 py-3.5 text-white border-b-2 border-amber-400 shrink-0 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center shrink-0">
                <HelpCircle className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h2 className="text-base sm:text-lg font-black truncate">
                  ❓ സഹായം &amp; പതിവ് ചോദ്യങ്ങൾ (FAQ)
                </h2>
                <p className="text-[11px] font-semibold text-emerald-100 truncate">
                  ഗെയിം, 3D ലോകം, സ്മാർട്ട്‌ഫോൺ OS, മജ്‌ലിസുന്നൂർ &amp; ബാക്കപ്പ് വഴികാട്ടി
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                onClose();
              }}
              aria-label="അടയ്ക്കുക"
              className="w-9 h-9 rounded-xl bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-emerald-200 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="ചോദ്യം തിരയുക... (ഉദാ: ഹാർട്ട്, ഫോൺ, ചാർജ്, മജ്‌ലിസുന്നൂർ)"
              aria-label="FAQ തിരയുക"
              className="w-full min-h-[40px] pl-9 pr-8 rounded-xl bg-white/15 border border-white/25 text-xs sm:text-sm font-bold text-white placeholder:text-emerald-100/75 focus:outline-none focus:bg-white/20 focus:border-amber-300"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="തിരയൽ മായ്ക്കുക"
                className="absolute right-2 top-1/2 -translate-y-1/2 w-6 h-6 rounded-lg hover:bg-white/20 flex items-center justify-center text-emerald-100 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="px-3.5 py-2 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 flex items-center gap-1.5 overflow-x-auto shrink-0">
          {FAQ_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                sound.playClick();
                setSelectedCategory(cat.id);
              }}
              className={`px-2.5 py-1.5 rounded-xl text-[11px] font-black whitespace-nowrap border cursor-pointer shrink-0 ${
                selectedCategory === cat.id
                  ? 'bg-emerald-700 text-white border-emerald-800'
                  : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
              }`}
            >
              {cat.labelMl}
            </button>
          ))}
        </div>

        {/* Scrollable Accordion List */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-3.5 sm:p-4 space-y-2.5">
          {filteredFaqs.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-6 text-center space-y-1">
              <p className="text-sm font-black text-slate-700 dark:text-slate-200">
                ഈ തിരയലിൽ ചോദ്യങ്ങളൊന്നും ലഭിച്ചില്ല
              </p>
              <p className="text-xs font-semibold text-slate-500">
                മറ്റൊരു വാക്ക് നൽകി പരിശോധിക്കുക അല്ലെങ്കിൽ "എല്ലാം" തിരഞ്ഞെടുക്കുക.
              </p>
            </div>
          ) : (
            filteredFaqs.map((item) => {
              const isExpanded = expandedId === item.id || query.trim().length > 0;
              return (
                <div
                  key={item.id}
                  className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/40 overflow-hidden shadow-2xs"
                >
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setExpandedId((cur) => (cur === item.id ? '' : item.id));
                    }}
                    className="w-full px-3.5 py-3 flex items-start justify-between gap-2.5 text-left hover:bg-emerald-50/50 dark:hover:bg-slate-800/40 cursor-pointer"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <span className="inline-block px-2 py-0.5 rounded-lg bg-emerald-100 dark:bg-emerald-900/50 text-emerald-900 dark:text-emerald-200 text-[10px] font-black">
                        {item.categoryLabelMl}
                      </span>
                      <p className="text-xs sm:text-sm font-black text-slate-900 dark:text-slate-100 leading-snug">
                        {item.questionMl}
                      </p>
                    </div>
                    <span className="w-7 h-7 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0 mt-1 text-slate-600 dark:text-slate-300">
                      {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </span>
                  </button>

                  {isExpanded && (
                    <div className="px-3.5 pb-3.5 pt-1 border-t border-slate-100 dark:border-slate-800/80 text-xs sm:text-[13px] font-semibold text-slate-700 dark:text-slate-300 leading-relaxed">
                      {item.answerMl}
                    </div>
                  )}
                </div>
              );
            })
          )}

          <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 p-3 flex items-start gap-2 text-[11px] font-bold text-amber-950 dark:text-amber-100">
            <Sparkles className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <span>
              സഹായ ടിപ്പ്: Settings-ലെയും സൈഡ് മെനുവിലെയും «ആപ്പ് ഗൈഡ് റീപ്ലേ» വഴി എല്ലാ പ്രധാന ബട്ടണുകളും വീണ്ടും പരിചയപ്പെടാം.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
