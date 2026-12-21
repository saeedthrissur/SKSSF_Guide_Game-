import React, { useEffect, useMemo, useState } from 'react';
import { Check, CheckCheck, ChevronDown, Search, Send, Sparkles, X } from 'lucide-react';
import {
  CURATED_QUICK_MESSAGES,
  getPostCommentCategoriesForContext,
  getPostCommentContextLabelMl,
  getSuggestedUserRepliesForPreset,
  QUICK_MESSAGE_CATEGORIES,
  type CuratedQuickMessageItemDef,
  type PostCommentCategoryGroup,
  type PostCommentContext,
  type QuickMessageCategory,
} from '../../data/islamicChatKeyboardData';
import type { ChatThemeId, MessageDeliveryState } from './chatPreferencesStore';
import { sound } from '../../audio/ui-sfx/sound';

const QUICK_SEARCH_CHIPS: Array<{ label: string; query: string }> = [
  { label: 'സലാം', query: 'സലാം' },
  { label: 'ദുആ', query: 'ദുആ' },
  { label: 'നന്ദി', query: 'നന്ദി' },
  { label: 'പോൾ ചർച്ച', query: 'ശരി' },
  { label: 'സമ്മാനം', query: 'സമ്മാന' },
  { label: 'കോയിൻ / Diamond', query: 'Coin' },
  { label: 'മത്സരം', query: 'മത്സര' },
  { label: 'ക്വിസ്', query: 'ക്വിസ്' },
  { label: 'കൂട്ടായ്മ', query: 'കൂട്ടായ്മ' },
  { label: 'പൊരുത്തം', query: 'പൊരുത്ത' },
  { label: 'തിരക്ക്', query: 'തിരക്ക' },
  { label: 'യാത്രാമൊഴി', query: 'കാണാം' },
];

export interface SafeKeyboardMentionCandidate {
  userId: string;
  displayName: string;
  roleLabelMl?: string;
}

/**
 * Authentic Theme-Matched Delivery & Read Receipt Ticks:
 * - green (Green · ഗ്രീൻ): Single grey tick -> Double grey ticks -> Green double tick inside white circle when read
 * - pink  (Purple-Pink):   Single subtle tick -> Double subtle ticks -> Green double tick inside white circle when read
 * - blue  (Blue · നീല):   Hollow circle tick -> Double hollow circle ticks -> Green double tick inside white circle when read
 */
export const ChatTickReceipt: React.FC<{
  theme: ChatThemeId;
  state: MessageDeliveryState;
  onDarkBubble?: boolean;
}> = ({ theme, state, onDarkBubble = false }) => {
  if (state === 'read') {
    return (
      <span
        className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-white text-emerald-600 ring-1 ring-emerald-500/75 shadow-2xs shrink-0"
        title="വായിച്ചു"
      >
        <CheckCheck className="w-3 h-3 stroke-[2.8]" />
      </span>
    );
  }

  if (theme === 'green') {
    if (state === 'sent') {
      return (
        <span className="inline-flex items-center text-slate-500" title="അയച്ചു">
          <Check className="w-3.5 h-3.5" />
        </span>
      );
    }
    return (
      <span className="inline-flex items-center text-slate-500" title="എത്തി">
        <CheckCheck className="w-3.5 h-3.5" />
      </span>
    );
  }

  if (theme === 'pink') {
    if (state === 'sent') {
      return (
        <span className="inline-flex items-center gap-0.5 text-pink-100/85" title="അയച്ചു">
          <Check className="w-3 h-3" />
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-0.5 text-pink-100" title="എത്തി">
        <CheckCheck className="w-3.5 h-3.5" />
      </span>
    );
  }

  // 'blue' (Blue · നീല) — Crisp Circled Ticks (1 hollow circle -> 2 hollow circles)
  const ringBorder = onDarkBubble ? 'border-blue-100/85 text-blue-50' : 'border-blue-600 text-blue-700';

  if (state === 'sent') {
    return (
      <span
        className={`inline-flex items-center justify-center w-3.5 h-3.5 rounded-full border ${ringBorder}`}
        title="അയച്ചു"
      >
        <Check className="w-2.5 h-2.5 stroke-[2.8]" />
      </span>
    );
  }
  return (
    <span className="inline-flex items-center -space-x-1" title="എത്തി">
      <span className={`inline-flex items-center justify-center w-3.5 h-3.5 rounded-full border ${ringBorder}`}>
        <Check className="w-2.5 h-2.5 stroke-[2.6]" />
      </span>
      <span className={`inline-flex items-center justify-center w-3.5 h-3.5 rounded-full border ${ringBorder}`}>
        <Check className="w-2.5 h-2.5 stroke-[2.6]" />
      </span>
    </span>
  );
};

interface SafeChatPhraseKeyboardProps {
  /** 'dm' shows all categories; 'study_group' filters to study-group-appropriate items; 'quick_greeting' shows openers only */
  mode?: 'dm' | 'study_group' | 'quick_greeting';
  /** Optional presetId of the tagged or latest incoming peer message so we can highlight exact contextual reply suggestions */
  lastIncomingPresetId?: string;
  /** Optional active swipe-tagged message banner shown above smart replies */
  replyToBanner?: {
    senderName: string;
    previewMl: string;
    onCancel: () => void;
  };
  /** Optional @Mention 1-tap tag candidates (peers in DM/group) */
  mentionCandidates?: SafeKeyboardMentionCandidate[];
  /** Disables tapping keys (e.g. when not yet a member of a study group) */
  disabled?: boolean;
  /** Optional header caption on the left */
  headerLabelMl?: string;
  /** Optional right-side subcaption */
  headerHintMl?: string;
  /** Optional collapse callback when rendered as a slide-up custom keyboard */
  onClose?: () => void;
  onSelectPhrase: (item: CuratedQuickMessageItemDef) => void;
}

const ROLE_TAG_ML: Record<CuratedQuickMessageItemDef['role'], string> = {
  opener: 'ചോദ്യം / തുടക്കം',
  reply: 'മറുപടി',
  phrase: 'വാചകം',
};

export const SafeChatPhraseKeyboard: React.FC<SafeChatPhraseKeyboardProps> = ({
  mode = 'dm',
  lastIncomingPresetId,
  replyToBanner,
  mentionCandidates = [],
  disabled = false,
  headerLabelMl = '1-ടാപ്പ് സുരക്ഷിത കീബോർഡ്',
  headerHintMl,
  onClose,
  onSelectPhrase,
}) => {
  const [activeCategory, setActiveCategory] = useState<'all' | QuickMessageCategory>(
    mode === 'study_group' ? 'group_chat' : 'greetings'
  );
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMention, setSelectedMention] = useState<SafeKeyboardMentionCandidate | null>(null);

  const uniqueMentions = useMemo(() => {
    const seen = new Set<string>();
    return mentionCandidates.filter((c) => {
      if (!c.displayName || seen.has(c.userId)) return false;
      seen.add(c.userId);
      return true;
    }).slice(0, 10);
  }, [mentionCandidates]);

  const availableItems = useMemo(() => {
    if (mode === 'study_group') {
      return CURATED_QUICK_MESSAGES.filter((m) => m.showInStudyGroup);
    }
    if (mode === 'quick_greeting') {
      return CURATED_QUICK_MESSAGES.filter(
        (m) => m.role === 'opener' || m.category === 'duas'
      );
    }
    return CURATED_QUICK_MESSAGES;
  }, [mode]);

  const availableCategories = useMemo(() => {
    const present = new Set(availableItems.map((i) => i.category));
    return QUICK_MESSAGE_CATEGORIES.filter((c) => present.has(c.id));
  }, [availableItems]);

  const suggestedReplies = useMemo(() => {
    if (!lastIncomingPresetId || mode === 'quick_greeting') return [];
    const list = getSuggestedUserRepliesForPreset(lastIncomingPresetId);
    if (mode === 'study_group') {
      return list.filter((i) => i.showInStudyGroup);
    }
    return list;
  }, [lastIncomingPresetId, mode]);

  const visibleItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const base =
      q || activeCategory === 'all'
        ? availableItems
        : availableItems.filter((item) => item.category === activeCategory);

    if (!q) return base;
    return base.filter((item) => {
      const catMeta = QUICK_MESSAGE_CATEGORIES.find((c) => c.id === item.category);
      const haystack = `${item.labelMl} ${item.arabicScript} ${item.meaningMl || ''} ${catMeta?.labelMl || ''} ${catMeta?.shortMl || ''}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [activeCategory, availableItems, searchQuery]);

  const [recentlySentId, setRecentlySentId] = useState<string | null>(null);

  const handlePick = (item: CuratedQuickMessageItemDef) => {
    if (disabled) return;
    sound.unlockAudio();
    sound.playPop();
    setRecentlySentId(item.id);
    window.setTimeout(() => {
      setRecentlySentId((prev) => (prev === item.id ? null : prev));
    }, 450);
    if (selectedMention) {
      const taggedItem: CuratedQuickMessageItemDef = {
        ...item,
        id: `${item.id}_mention_${Date.now()}`,
        labelMl: `@${selectedMention.displayName} — ${item.labelMl}`,
      };
      setSelectedMention(null);
      onSelectPhrase(taggedItem);
      return;
    }
    onSelectPhrase(item);
  };

  return (
    <div className="bg-slate-100 dark:bg-slate-900 border-t-2 border-slate-300 dark:border-slate-700 p-2.5 space-y-2 shrink-0 select-none max-h-[45dvh] sm:max-h-[340px] flex flex-col overflow-hidden">
      {/* Keyboard Header + Search Toggle + Collapse Button */}
      {replyToBanner && (
        <div className="rounded-xl bg-emerald-50 border-l-4 border-emerald-600 px-2.5 py-1.5 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[10px] font-black text-emerald-900 truncate">
              ↩️ {replyToBanner.senderName}-ന് ടാഗ് ചെയ്ത് മറുപടി
            </p>
            <p className="text-[10px] font-semibold text-slate-600 truncate">
              {replyToBanner.previewMl}
            </p>
          </div>
          <button
            type="button"
            onClick={replyToBanner.onCancel}
            aria-label="ടാഗ് നീക്കാം"
            className="w-6 h-6 rounded-lg bg-white border border-slate-200 text-slate-600 inline-flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
      <div className="flex items-center justify-between gap-2 px-1">
        <span className="text-[11px] font-black text-slate-800 dark:text-slate-100 inline-flex items-center gap-1.5 truncate">
          <Send className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 shrink-0" />
          <span className="truncate">{headerLabelMl}</span>
        </span>
        <div className="flex items-center gap-1.5 shrink-0">
          {headerHintMl && (
            <span className="hidden sm:inline text-[10px] font-bold text-emerald-800 dark:text-emerald-300">
              {headerHintMl}
            </span>
          )}
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              setSearchOpen((prev) => {
                if (prev) setSearchQuery('');
                return !prev;
              });
            }}
            className={`min-h-[28px] px-2 rounded-lg text-[10px] font-black inline-flex items-center gap-1 cursor-pointer transition-colors ${
              searchOpen || searchQuery
                ? 'bg-emerald-700 text-white'
                : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 hover:bg-emerald-50'
            }`}
          >
            <Search className="w-3 h-3 shrink-0" />
            <span>തിരയാം</span>
          </button>
          {onClose && (
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                onClose();
              }}
              aria-label="കീബോർഡ് അടയ്ക്കാം"
              className="min-h-[28px] w-7 rounded-lg bg-white dark:bg-slate-800 hover:bg-slate-200 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 inline-flex items-center justify-center cursor-pointer"
            >
              <ChevronDown className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Expandable 1-Tap Keyword Filter Panel (STRICTLY ZERO OS keyboard!) */}
      {searchOpen && (
        <div className="rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 p-2 space-y-1.5">
          <div className="flex items-center justify-between gap-1.5 px-1">
            <div className="flex items-center gap-1.5 min-w-0">
              <Search className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200 truncate">
                {searchQuery ? `തിരഞ്ഞെടുത്ത വാക്ക്: "${searchQuery}"` : 'താഴെയുള്ള 1-ടാപ്പ് കീവേഡ് തൊട്ട് തിരയാം:'}
              </span>
            </div>
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setSearchQuery('');
                }}
                className="p-0.5 rounded-full text-slate-500 hover:bg-slate-100 cursor-pointer shrink-0"
                aria-label="തിരച്ചിൽ മായ്ക്കാം"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
            {QUICK_SEARCH_CHIPS.map((chip) => {
              const active = searchQuery.toLowerCase() === chip.query.toLowerCase();
              return (
                <button
                  key={chip.label}
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setSearchQuery(active ? '' : chip.query);
                  }}
                  className={`px-2 py-0.5 rounded-md text-[10px] font-black shrink-0 cursor-pointer transition-colors ${
                    active
                      ? 'bg-emerald-700 text-white'
                      : 'bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 hover:bg-emerald-50'
                  }`}
                >
                  {chip.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Contextual Smart Reply Suggestions when a Peer just asked a Question / sent Salam */}
      {suggestedReplies.length > 0 && !disabled && !searchQuery && (
        <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-300 dark:border-emerald-700 p-2 space-y-1.5 shrink-0 max-h-28 overflow-y-auto">
          <p className="text-[10px] font-black text-emerald-900 dark:text-emerald-200 inline-flex items-center gap-1">
            <Sparkles className="w-3 h-3 text-amber-500 shrink-0" />
            <span>നിർദ്ദേശിക്കുന്ന മറുപടി (1-ടാപ്പ്):</span>
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            {suggestedReplies.map((item) => {
              const justSent = recentlySentId === item.id;
              return (
                <button
                  key={`sug_${item.id}`}
                  type="button"
                  onClick={() => handlePick(item)}
                  className={`rounded-xl active:scale-[0.98] border px-2.5 py-1.5 text-left shadow-2xs transition-all cursor-pointer space-y-0.5 ${
                    justSent
                      ? 'bg-emerald-600 text-white border-emerald-700'
                      : 'bg-white dark:bg-slate-900 hover:bg-emerald-100/70 dark:hover:bg-emerald-900/50 border-emerald-400 dark:border-emerald-600'
                  }`}
                >
                  {item.arabicScript && (
                    <p
                      className={`text-xs font-black text-right leading-relaxed ${
                        justSent ? 'text-white' : 'text-emerald-950 dark:text-amber-100'
                      }`}
                    >
                      <bdi dir="rtl" lang="ar">{item.arabicScript}</bdi>
                    </p>
                  )}
                  <p
                    className={`text-[11px] font-bold leading-snug ${
                      justSent ? 'text-emerald-50' : 'text-slate-800 dark:text-slate-100'
                    }`}
                  >
                    {justSent
                      ? '✓ അയച്ചു!'
                      : item.arabicScript && item.meaningMl
                      ? `അർത്ഥം: ${item.meaningMl}`
                      : item.labelMl}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 1-Tap @ Mention / Tag Strip */}
      {uniqueMentions.length > 0 && !disabled && (
        <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
          <span className="text-[10px] font-black text-emerald-800 dark:text-emerald-300 shrink-0 px-1">
            @ ടാഗ്:
          </span>
          {uniqueMentions.map((cand) => {
            const active = selectedMention?.userId === cand.userId;
            return (
              <button
                key={`m_${cand.userId}`}
                type="button"
                onClick={() => {
                  sound.playClick();
                  setSelectedMention(active ? null : cand);
                }}
                className={`min-h-[26px] px-2 rounded-md text-[10px] font-black shrink-0 cursor-pointer transition-colors ${
                  active
                    ? 'bg-amber-400 text-slate-950 border border-amber-500'
                    : 'bg-white dark:bg-slate-800 text-emerald-900 dark:text-emerald-200 border border-emerald-200 dark:border-slate-700 hover:bg-emerald-50'
                }`}
              >
                @{cand.displayName}
                {active ? ' ×' : ''}
              </button>
            );
          })}
        </div>
      )}

      {/* Horizontal Category Filter Strip */}
      <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
        {availableCategories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => {
              sound.playClick();
              setSearchQuery('');
              setActiveCategory(cat.id);
            }}
            className={`min-h-[30px] px-2.5 rounded-lg text-[10px] font-black shrink-0 cursor-pointer transition-colors ${
              !searchQuery && activeCategory === cat.id
                ? 'bg-emerald-700 text-white shadow-2xs'
                : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-emerald-50 border border-slate-300 dark:border-slate-700'
            }`}
          >
            {cat.shortMl}
          </button>
        ))}
        <button
          type="button"
          onClick={() => {
            sound.playClick();
            setSearchQuery('');
            setActiveCategory('all');
          }}
          className={`min-h-[30px] px-2.5 rounded-lg text-[10px] font-black shrink-0 cursor-pointer transition-colors ${
            !searchQuery && activeCategory === 'all'
              ? 'bg-emerald-700 text-white shadow-2xs'
              : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-emerald-50 border border-slate-300 dark:border-slate-700'
          }`}
        >
          എല്ലാം ({availableItems.length})
        </button>
      </div>

      {/* Phrase Keys Grid — Full Arabic Tashkeel + Malayalam Meaning + Role Indicator */}
      {visibleItems.length === 0 ? (
        <div className="rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-4 text-center text-xs font-bold text-slate-500">
          "{searchQuery}" എന്നതിന് യോജിച്ച വാചകങ്ങൾ കണ്ടെത്തിയില്ല.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 flex-1 min-h-0 overflow-y-auto pr-0.5">
          {visibleItems.map((item) => {
            const isReply = item.role === 'reply';
            const justSent = recentlySentId === item.id;
            return (
              <button
                key={item.id}
                type="button"
                disabled={disabled}
                onClick={() => handlePick(item)}
                className={`rounded-xl px-2.5 py-2 text-left border-b-2 shadow-2xs transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed active:scale-[0.98] space-y-0.5 ${
                  justSent
                    ? 'bg-emerald-600 text-white border-emerald-800'
                    : isReply
                    ? 'bg-emerald-50/90 dark:bg-emerald-950/40 hover:bg-emerald-100/80 border-emerald-300 dark:border-emerald-700'
                    : 'bg-white dark:bg-slate-800 hover:bg-amber-50/70 dark:hover:bg-slate-700 border-slate-300 dark:border-slate-600'
                }`}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span
                    className={`text-[9px] font-black px-1.5 py-0.5 rounded-md ${
                      isReply
                        ? 'bg-emerald-200/80 text-emerald-950 dark:bg-emerald-800 dark:text-emerald-100'
                        : item.role === 'opener'
                        ? 'bg-sky-100 text-sky-900 dark:bg-sky-900/60 dark:text-sky-100'
                        : 'bg-amber-100 text-amber-950 dark:bg-amber-900/50 dark:text-amber-100'
                    }`}
                  >
                    {ROLE_TAG_ML[item.role]}
                  </span>
                </div>

                {item.arabicScript && (
                  <p className="text-xs font-black text-emerald-950 dark:text-amber-100 text-right leading-relaxed pt-0.5">
                    <bdi dir="rtl" lang="ar">{item.arabicScript}</bdi>
                  </p>
                )}

                <p className="text-[11px] font-bold text-slate-900 dark:text-slate-100 leading-snug">
                  {item.arabicScript && item.meaningMl && !item.labelMl.includes('?') && !item.labelMl.includes('!')
                    ? `അർത്ഥം: ${item.meaningMl}`
                    : item.labelMl}
                </p>

                {item.meaningMl && (!item.arabicScript || item.labelMl.includes('!') || item.labelMl.includes(',')) && (
                  <p className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 leading-snug">
                    അർത്ഥം: {item.meaningMl}
                  </p>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

interface SafePostCommentKeyboardProps {
  onSelectComment: (commentText: string) => void;
  compact?: boolean;
  /** When true, displays a clean tap-to-open composer bar first (ZERO OS keyboard!) and slides up the categorized keyboard on click */
  collapsible?: boolean;
  /** Strict post context so Gift posts never show practice/quiz comments and Quiz posts surface quiz replies */
  postContext?: PostCommentContext;
  /** Optional 1-tap @Mention / Tag candidates for comments */
  mentionCandidates?: SafeKeyboardMentionCandidate[];
}

export const SafePostCommentKeyboard: React.FC<SafePostCommentKeyboardProps> = ({
  onSelectComment,
  compact = false,
  collapsible = false,
  postContext = 'general',
  mentionCandidates = [],
}) => {
  const categories = useMemo(
    () => getPostCommentCategoriesForContext(postContext),
    [postContext]
  );
  const defaultTabId = categories[0]?.id ?? 'quick_comments';

  const [expanded, setExpanded] = useState(!collapsible);
  const [tab, setTab] = useState<'all' | PostCommentCategoryGroup['id']>(defaultTabId);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMention, setSelectedMention] = useState<SafeKeyboardMentionCandidate | null>(null);

  const uniqueMentions = useMemo(() => {
    const seen = new Set<string>();
    return mentionCandidates.filter((c) => {
      if (!c.displayName || seen.has(c.userId)) return false;
      seen.add(c.userId);
      return true;
    }).slice(0, 8);
  }, [mentionCandidates]);

  useEffect(() => {
    setTab(defaultTabId);
    setSearchQuery('');
    setSelectedMention(null);
  }, [defaultTabId, postContext]);

  const allItems = useMemo(
    () => categories.flatMap((g) => g.items),
    [categories]
  );

  const visibleItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const base =
      q || tab === 'all'
        ? allItems
        : (categories.find((g) => g.id === tab)?.items ?? allItems);
    if (!q) return base;
    return base.filter((it) =>
      `${it.text} ${it.arabicScript || ''} ${it.meaningMl || ''}`.toLowerCase().includes(q)
    );
  }, [allItems, categories, searchQuery, tab]);

  if (collapsible && !expanded) {
    return (
      <button
        type="button"
        onClick={() => {
          sound.playClick();
          setExpanded(true);
        }}
        className="w-full min-h-[42px] px-3.5 rounded-2xl bg-white dark:bg-slate-800 hover:bg-emerald-50 border border-emerald-300 dark:border-emerald-700 text-left flex items-center justify-between gap-2 cursor-pointer transition-colors"
      >
        <span className="text-xs font-bold text-slate-500 dark:text-slate-300">
          {postContext === 'gift'
            ? 'സമ്മാന ആശംസ / ദുആ തിരഞ്ഞെടുക്കാൻ തൊടുക...'
            : postContext === 'quiz'
            ? 'ക്വിസ് മറുപടി / കമന്റ് / ദുആ തിരഞ്ഞെടുക്കാൻ തൊടുക...'
            : 'കമന്റ് / അഭിനന്ദനം / ദുആ തിരഞ്ഞെടുക്കാൻ തൊടുക...'}
        </span>
        <span className="px-2.5 py-1 rounded-xl bg-emerald-700 text-white text-[10px] font-black shrink-0">
          കീബോർഡ്
        </span>
      </button>
    );
  }

  return (
    <div className="space-y-2 select-none">
      <p className="text-[10px] font-extrabold text-emerald-800 dark:text-emerald-300">
        {getPostCommentContextLabelMl(postContext)}
      </p>
      <div className="flex items-center justify-between gap-1.5">
        <div className="flex items-center gap-1 overflow-x-auto pb-0.5 flex-1">
          {categories.map((group) => (
            <button
              key={group.id}
              type="button"
              onClick={() => {
                sound.playClick();
                setSearchQuery('');
                setTab(group.id);
              }}
              className={`min-h-[30px] px-2.5 rounded-lg text-[10px] font-black shrink-0 cursor-pointer transition-colors ${
                !searchQuery && tab === group.id
                  ? 'bg-emerald-700 text-white'
                  : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-emerald-50 border border-slate-300 dark:border-slate-700'
              }`}
            >
              {group.labelMl}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              setSearchQuery('');
              setTab('all');
            }}
            className={`min-h-[30px] px-2.5 rounded-lg text-[10px] font-black shrink-0 cursor-pointer transition-colors ${
              !searchQuery && tab === 'all'
                ? 'bg-emerald-700 text-white'
                : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-emerald-50 border border-slate-300 dark:border-slate-700'
            }`}
          >
            എല്ലാം
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            sound.playClick();
            setSearchOpen((prev) => {
              if (prev) setSearchQuery('');
              return !prev;
            });
          }}
          className={`min-h-[28px] px-2 rounded-lg text-[10px] font-black inline-flex items-center gap-1 shrink-0 cursor-pointer ${
            searchOpen || searchQuery
              ? 'bg-emerald-700 text-white'
              : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700'
          }`}
        >
          <Search className="w-3 h-3" />
          <span className="hidden sm:inline">തിരയാം</span>
        </button>

        {collapsible && (
          <button
            type="button"
            onClick={() => {
              sound.playWhoosh('out');
              setExpanded(false);
            }}
            aria-label="കീബോർഡ് അടയ്ക്കാം"
            className="min-h-[28px] w-7 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 inline-flex items-center justify-center shrink-0 cursor-pointer"
          >
            <ChevronDown className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {searchOpen && (
        <div className="rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 p-2 space-y-1.5">
          <div className="flex items-center justify-between gap-1.5 px-1">
            <div className="flex items-center gap-1.5 min-w-0">
              <Search className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200 truncate">
                {searchQuery ? `കമന്റ് ഫിൽട്ടർ: "${searchQuery}"` : '1-ടാപ്പ് കമന്റ് കീവേഡ് തിരഞ്ഞെടുക്കാം:'}
              </span>
            </div>
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setSearchQuery('');
                }}
                className="text-slate-400 hover:text-slate-600 cursor-pointer shrink-0"
                aria-label="ഫിൽട്ടർ നീക്കാം"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
            {QUICK_SEARCH_CHIPS.slice(0, 7).map((chip) => {
              const active = searchQuery.toLowerCase() === chip.query.toLowerCase();
              return (
                <button
                  key={`cmt_${chip.label}`}
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setSearchQuery(active ? '' : chip.query);
                  }}
                  className={`px-2 py-0.5 rounded-md text-[10px] font-black shrink-0 cursor-pointer transition-colors ${
                    active
                      ? 'bg-emerald-700 text-white'
                      : 'bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 hover:bg-emerald-50'
                  }`}
                >
                  {chip.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {uniqueMentions.length > 0 && (
        <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
          <span className="text-[10px] font-black text-emerald-800 dark:text-emerald-300 shrink-0 px-0.5">
            @ മെൻഷൻ:
          </span>
          {uniqueMentions.map((cand) => {
            const active = selectedMention?.userId === cand.userId;
            return (
              <button
                key={`pcm_${cand.userId}`}
                type="button"
                onClick={() => {
                  sound.playClick();
                  setSelectedMention(active ? null : cand);
                }}
                className={`min-h-[26px] px-2 rounded-md text-[10px] font-black shrink-0 cursor-pointer transition-colors ${
                  active
                    ? 'bg-amber-400 text-slate-950 border border-amber-500'
                    : 'bg-white dark:bg-slate-800 text-emerald-900 dark:text-emerald-200 border border-emerald-200 dark:border-slate-700 hover:bg-emerald-50'
                }`}
              >
                @{cand.displayName}
                {active ? ' ×' : ''}
              </button>
            );
          })}
        </div>
      )}

      <div
        className={`flex flex-wrap gap-1.5 ${
          compact ? 'max-h-36 overflow-y-auto' : 'max-h-44 overflow-y-auto'
        }`}
      >
        {visibleItems.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              sound.playPop();
              const finalComment = selectedMention
                ? `@${selectedMention.displayName} ${item.text}`
                : item.text;
              setSelectedMention(null);
              onSelectComment(finalComment);
              if (collapsible) setExpanded(false);
            }}
            className="px-2.5 py-1.5 rounded-xl bg-white dark:bg-slate-800 hover:bg-emerald-100/80 dark:hover:bg-slate-700 border border-emerald-200 dark:border-slate-700 text-left cursor-pointer active:scale-[0.98] transition-all"
          >
            {item.arabicScript ? (
              <div className="space-y-0.5">
                <p className="text-xs font-black text-emerald-950 dark:text-amber-100 text-right">
                  <bdi dir="rtl" lang="ar">{item.arabicScript}</bdi>
                </p>
                <p className="text-[10px] font-semibold text-slate-600 dark:text-slate-300">
                  അർത്ഥം: {item.meaningMl}
                </p>
              </div>
            ) : (
              <span className="text-[11px] font-bold text-slate-900 dark:text-slate-100">
                {item.text}
              </span>
            )}
          </button>
        ))}
      </div>
    </div>
  );
};
