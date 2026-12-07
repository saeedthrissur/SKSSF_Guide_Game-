import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  BookOpen,
  Check,
  ChevronDown,
  ChevronRight,
  Coins,
  Gem,
  Keyboard,
  MapPin,
  Megaphone,
  Palette,
  Pause,
  Play,
  Plus,
  Send,
  Settings,
  Shield,
  SmilePlus,
  Sparkles,
  Trash2,
  User,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  CHAT_POLL_TEMPLATES,
  createCustomChatGroup,
  createMessengerChannel,
  deleteCustomUserSticker,
  findGameStickerById,
  GAME_STICKER_PACKS,
  joinOrOpenCommunityGroup,
  KERALA_DISTRICT_COMMUNITIES,
  leaveCustomChatGroup,
  loadCustomUserStickers,
  markStoryViewed,
  postPresetStory,
  PRESET_EMOJI_STORIES,
  publishPresetChannelPost,
  reactToStory,
  saveCustomUserSticker,
  sendCustomGroupMessage,
  toggleFollowChannel,
  updateChannelSettings,
  updateCustomChatGroupSettings,
  voteChannelPoll,
  voteOnCustomGroupPoll,
  clearCustomGroupMessages,
  type CustomChatGroup,
  type GameStickerItem,
  type MessengerChannel,
  type MessengerStory,
  type StickerSilhouetteShape,
} from '../utils/messengerEcosystemStore';
import {
  getChatWallpaperStyle,
  INSTAGRAM_GRADIENTS,
  SIGNAL_SOLID_COLORS,
  type ChatPreferences,
  type ChatWallpaperMode,
} from '../utils/chatPreferencesStore';
import { CURATED_QUICK_MESSAGES } from '../data/islamicChatKeyboardData';
import type {
  ChatChannelCardPayload,
  ChatContactCardPayload,
  ChatDoubtCardPayload,
  ChatGroupLinkCardPayload,
  ChatLessonCardPayload,
  ChatPaymentCardPayload,
  ChatPollCardPayload,
  ChatProfileActionCardPayload,
  ChatReplyQuotePayload,
} from '../utils/ilmAndIbadahStore';
import {
  getUserActiveStudyCircle,
  loadStudyCirclesState,
} from '../utils/studyCirclesStore';
import {
  buildDeterministicPeerFromSummary,
  type CommunityPeerProfile,
} from '../utils/communityPeersEngine';
import {
  ProfileAvatarBadge,
  type AvatarEmblemId,
} from '../utils/profileAvatar';
import {
  AnimatedBloomingFlowerSvg,
  AnimatedMashaAllahSvg,
  AnimatedSamasthaFlagSvg,
  AnimatedSkssfFlagSvg,
  AnimatedSpinningStarSvg,
  FlexibleIconBadge,
  SKSSF_SUB_WINGS,
  SkssfSubWingEmblemSvg,
  type SkssfSubWingId,
} from '../utils/skssfSubWings';
import { formatSingleFeedTimestamp } from '../utils/malayalamDate';
import { sound } from '../utils/sound';
import { SafeChatPhraseKeyboard } from './SafeChatKeyboard';
import { GoldCoinSvg, SilverCoinSvg } from './CurrencyIcons';

// ==================== 1. ORGANIC & ANIMATED ANICONIC GAME STICKER RENDERER ====================

export const GameStickerGraphic: React.FC<{
  sticker: GameStickerItem;
  compact?: boolean;
}> = ({ sticker, compact = false }) => {
  const sizePx = compact ? 52 : 84;

  // 1) Animated SVG Stickers (SKSSF Flag, Samastha Flag, Blooming Flower, Spinning Star, Masha Allah)
  if (sticker.shape === 'animated_svg' && sticker.animatedKind) {
    return (
      <div
        className={`relative inline-flex flex-col items-center justify-center select-none ${
          compact ? 'px-1.5 py-1 min-w-[78px]' : 'px-2 py-1 min-w-[118px]'
        }`}
      >
        <div className="drop-shadow-md">
          {sticker.animatedKind === 'skssf_flag' && <AnimatedSkssfFlagSvg size={sizePx} />}
          {sticker.animatedKind === 'samastha_flag' && <AnimatedSamasthaFlagSvg size={sizePx} />}
          {sticker.animatedKind === 'blooming_flower' && <AnimatedBloomingFlowerSvg size={sizePx} />}
          {sticker.animatedKind === 'spinning_star' && <AnimatedSpinningStarSvg size={sizePx} />}
          {sticker.animatedKind === 'masha_allah' && <AnimatedMashaAllahSvg size={sizePx} />}
        </div>
        <span
          className={`mt-1 px-2.5 py-0.5 rounded-full bg-white/95 text-slate-900 border border-slate-200/90 shadow-xs font-black text-center leading-tight ${
            compact ? 'text-[9px] max-w-[84px] truncate' : 'text-[11px]'
          }`}
        >
          {sticker.titleMl}
        </span>
      </div>
    );
  }

  // 2) Big Floating Positive Emoji Sticker (no boxy card!)
  if (sticker.shape === 'floating_emoji') {
    return (
      <div
        className={`relative inline-flex flex-col items-center justify-center select-none ${
          compact ? 'px-1.5 py-1 min-w-[72px]' : 'px-2 py-1 min-w-[104px]'
        }`}
      >
        <span
          className={`leading-none drop-shadow-md transition-transform hover:scale-110 ${
            compact ? 'text-4xl' : 'text-6xl'
          }`}
        >
          {sticker.badgeEmoji}
        </span>
        <span
          className={`mt-1 px-2.5 py-0.5 rounded-full text-white shadow-xs font-black text-center leading-tight ${
            compact ? 'text-[9px] max-w-[82px] truncate' : 'text-[11px]'
          }`}
          style={{ backgroundImage: sticker.bgGradient }}
        >
          {sticker.titleMl}
        </span>
      </div>
    );
  }

  // 3) SKSSF Sub-Wing Emblem Medallion Sticker
  if (sticker.shape === 'wing_badge' && sticker.wingId) {
    return (
      <div
        className={`relative inline-flex flex-col items-center justify-center select-none ${
          compact ? 'px-1 py-1 min-w-[76px]' : 'px-2 py-1.5 min-w-[116px]'
        }`}
      >
        <div
          className="rounded-full p-1 shadow-md border-2 bg-white"
          style={{ borderColor: sticker.borderHex }}
        >
          <SkssfSubWingEmblemSvg wingId={sticker.wingId} size={compact ? 48 : 78} />
        </div>
        <span
          className={`-mt-2 relative z-10 px-2.5 py-0.5 rounded-full text-white shadow-sm font-black text-center leading-tight border border-white/60 ${
            compact ? 'text-[9px] max-w-[84px] truncate' : 'text-[11px]'
          }`}
          style={{ backgroundImage: sticker.bgGradient }}
        >
          {sticker.titleMl}
        </span>
      </div>
    );
  }

  // 4) Organic Non-Square Silhouettes (pill / circle / shield / scallop / starburst)
  const shapeCls =
    sticker.shape === 'circle'
      ? compact
        ? 'rounded-full w-[86px] h-[86px] p-2 justify-center'
        : 'rounded-full w-[132px] h-[132px] p-3 justify-center'
      : sticker.shape === 'shield'
      ? compact
        ? 'rounded-t-[16px] rounded-b-[42px] px-2.5 py-2 min-w-[88px]'
        : 'rounded-t-[20px] rounded-b-[56px] px-4 py-3 min-w-[144px] max-w-[195px]'
      : sticker.shape === 'scallop'
      ? compact
        ? 'rounded-[28px] px-2.5 py-2 min-w-[88px]'
        : 'rounded-[36px] px-4 py-3 min-w-[148px] max-w-[200px]'
      : sticker.shape === 'starburst'
      ? compact
        ? 'rounded-[24px] px-2.5 py-2 min-w-[88px] ring-2 ring-amber-300/80'
        : 'rounded-[32px] px-4 py-3 min-w-[148px] max-w-[200px] ring-2 ring-amber-300/80'
      : compact
      ? 'rounded-full px-3 py-2 min-w-[92px]'
      : 'rounded-full px-4 py-2.5 min-w-[152px] max-w-[215px]';

  return (
    <div
      className={`relative overflow-hidden border-2 text-white shadow-md select-none inline-flex flex-col items-center text-center gap-0.5 ${shapeCls}`}
      style={{
        backgroundImage: sticker.bgGradient,
        borderColor: sticker.borderHex,
      }}
    >
      <div className="pointer-events-none absolute -top-4 -right-4 w-12 h-12 rounded-full bg-white/15" />
      <span className={compact ? 'text-xl leading-none' : 'text-3xl leading-none drop-shadow'}>
        {sticker.wingId ? (
          <SkssfSubWingEmblemSvg wingId={sticker.wingId} size={compact ? 26 : 38} />
        ) : (
          sticker.badgeEmoji
        )}
      </span>
      {sticker.arabic && (
        <p className={`${compact ? 'text-[10px]' : 'text-sm'} font-black leading-snug text-amber-100`}>
          <bdi dir="rtl" lang="ar">{sticker.arabic}</bdi>
        </p>
      )}
      <p className={`${compact ? 'text-[9px]' : 'text-[11px]'} font-black leading-tight ${sticker.accentTextCls}`}>
        {sticker.titleMl}
      </p>
    </div>
  );
};

// ==================== 1B. QUICK STICKER PICKER DRAWER + CUSTOM STICKER CREATOR ====================

const CUSTOM_STICKER_GRADIENTS = [
  { id: 'emerald', label: 'പച്ച', css: 'linear-gradient(135deg, #065F46 0%, #0D9488 100%)', border: '#6EE7B7' },
  { id: 'royal', label: 'നീല', css: 'linear-gradient(135deg, #1E3A8A 0%, #2563EB 100%)', border: '#93C5FD' },
  { id: 'amber', label: 'സ്വർണ്ണം', css: 'linear-gradient(135deg, #B45309 0%, #F59E0B 100%)', border: '#FDE68A' },
  { id: 'purple', label: 'വയലറ്റ്', css: 'linear-gradient(135deg, #581C87 0%, #9333EA 100%)', border: '#E9D5FF' },
  { id: 'rose', label: 'റോസ്', css: 'linear-gradient(135deg, #BE123C 0%, #F43F5E 100%)', border: '#FECDD3' },
];

const CUSTOM_STICKER_EMOJIS = ['🌙', '🤲', '✨', '🌺', '🏆', '🕌', '💚', '⭐', '📚', '🎁', '👍', '🌟'];

const CUSTOM_STICKER_SHAPES: Array<{ id: StickerSilhouetteShape; labelMl: string }> = [
  { id: 'pill', labelMl: 'ക്യാപ്സ്യൂൾ' },
  { id: 'circle', labelMl: 'വട്ടം' },
  { id: 'shield', labelMl: 'ഷീൽഡ്' },
  { id: 'scallop', labelMl: 'പൂവിതൾ' },
];

export const QuickStickerPickerDrawer: React.FC<{
  onSelectSticker: (sticker: GameStickerItem) => void;
  onClose?: () => void;
  embedded?: boolean;
}> = ({ onSelectSticker, onClose, embedded = false }) => {
  const [activePackId, setActivePackId] = useState<string>(GAME_STICKER_PACKS[0].id);
  const [customStickers, setCustomStickers] = useState<GameStickerItem[]>(() => loadCustomUserStickers());

  // Custom Sticker Creator state (strictly zero OS keyboard!)
  const creatorPhrases = useMemo(
    () =>
      CURATED_QUICK_MESSAGES.filter((m) =>
        ['greetings', 'duas', 'gifts', 'challenge', 'community'].includes(m.category)
      ).slice(0, 18),
    []
  );
  const [pickedPhraseId, setPickedPhraseId] = useState<string>(creatorPhrases[0]?.id || 'greet_salam_q');
  const [pickedEmoji, setPickedEmoji] = useState<string>('🌙');
  const [pickedWingId, setPickedWingId] = useState<SkssfSubWingId | null>(null);
  const [pickedShape, setPickedShape] = useState<StickerSilhouetteShape>('pill');
  const [pickedGradId, setPickedGradId] = useState<string>('emerald');

  const pickedPhrase = useMemo(
    () => creatorPhrases.find((p) => p.id === pickedPhraseId) || creatorPhrases[0],
    [creatorPhrases, pickedPhraseId]
  );
  const pickedGrad =
    CUSTOM_STICKER_GRADIENTS.find((g) => g.id === pickedGradId) || CUSTOM_STICKER_GRADIENTS[0];

  const previewSticker: GameStickerItem = useMemo(
    () => ({
      id: 'preview_custom',
      packId: 'custom_mine',
      titleMl: pickedPhrase?.labelMl.slice(0, 32) || 'അസ്സലാമു അലൈക്കും',
      arabic: pickedPhrase?.arabicScript || undefined,
      badgeEmoji: pickedEmoji,
      wingId: pickedWingId || undefined,
      bgGradient: pickedGrad.css,
      borderHex: pickedGrad.border,
      accentTextCls: 'text-white',
      shape: pickedWingId ? 'wing_badge' : pickedShape,
      isCustom: true,
    }),
    [pickedPhrase, pickedEmoji, pickedWingId, pickedShape, pickedGrad]
  );

  const activePack = GAME_STICKER_PACKS.find((p) => p.id === activePackId);

  return (
    <div
      className={
        embedded
          ? 'space-y-2.5'
          : 'bg-white border-t-2 border-slate-200 flex flex-col max-h-[54vh] shrink-0 overflow-hidden'
      }
    >
      {/* Top Pack Tabs */}
      <div className="px-2.5 py-2 bg-slate-50 border-b border-slate-200 flex items-center gap-1.5 overflow-x-auto shrink-0">
        {GAME_STICKER_PACKS.map((pack) => (
          <button
            key={pack.id}
            type="button"
            onClick={() => {
              sound.playClick();
              setActivePackId(pack.id);
            }}
            className={`px-2.5 py-1.5 rounded-full text-[11px] font-black whitespace-nowrap inline-flex items-center gap-1 cursor-pointer transition-colors ${
              activePackId === pack.id
                ? 'bg-emerald-700 text-white shadow-xs'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-emerald-50'
            }`}
          >
            <span>{pack.coverEmoji}</span>
            <span>{pack.nameMl.split(' ')[0]}</span>
          </button>
        ))}
        <button
          type="button"
          onClick={() => {
            sound.playClick();
            setActivePackId('custom_mine');
            setCustomStickers(loadCustomUserStickers());
          }}
          className={`px-2.5 py-1.5 rounded-full text-[11px] font-black whitespace-nowrap inline-flex items-center gap-1 cursor-pointer ${
            activePackId === 'custom_mine'
              ? 'bg-indigo-700 text-white shadow-xs'
              : 'bg-white border border-slate-200 text-indigo-800 hover:bg-indigo-50'
          }`}
        >
          <span>✨ എന്റേത് ({customStickers.length})</span>
        </button>
        <button
          type="button"
          onClick={() => {
            sound.playClick();
            setActivePackId('creator');
          }}
          className={`px-2.5 py-1.5 rounded-full text-[11px] font-black whitespace-nowrap inline-flex items-center gap-1 cursor-pointer ${
            activePackId === 'creator'
              ? 'bg-amber-600 text-white shadow-xs'
              : 'bg-amber-50 border border-amber-300 text-amber-900 hover:bg-amber-100'
          }`}
        >
          <Plus className="w-3 h-3" />
          <span>ഉണ്ടാക്കാം</span>
        </button>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="സ്റ്റിക്കർ ബോക്സ് അടയ്ക്കുക"
            className="ml-auto w-7 h-7 rounded-full bg-slate-200 text-slate-700 inline-flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Content Area */}
      <div className={embedded ? 'space-y-2.5' : 'p-3 overflow-y-auto flex-1 space-y-2.5'}>
        {activePackId === 'creator' ? (
          <div className="space-y-3">
            <div className="flex flex-col items-center justify-center rounded-2xl bg-slate-50 border border-slate-200 p-3">
              <p className="text-[10px] font-black text-slate-500 mb-1.5">
                🎨 സ്റ്റിക്കർ പ്രിവ്യൂ (ടൈപ്പിംഗ് ഇല്ലാതെ സ്വന്തം സ്റ്റിക്കർ!)
              </p>
              <GameStickerGraphic sticker={previewSticker} />
            </div>

            {/* 1. Pick Safe Phrase */}
            <div className="space-y-1">
              <p className="text-[10px] font-black text-slate-700">1. സന്ദേശം തിരഞ്ഞെടുക്കുക:</p>
              <div className="flex gap-1.5 overflow-x-auto pb-1">
                {creatorPhrases.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setPickedPhraseId(p.id);
                    }}
                    className={`px-2.5 py-1.5 rounded-xl text-[10px] font-black whitespace-nowrap border cursor-pointer ${
                      pickedPhraseId === p.id
                        ? 'bg-emerald-700 text-white border-emerald-700'
                        : 'bg-white text-slate-700 border-slate-200'
                    }`}
                  >
                    {p.labelMl.slice(0, 22)}
                  </button>
                ))}
              </div>
            </div>

            {/* 2. Pick Emoji OR SKSSF Sub-Wing Emblem */}
            <div className="space-y-1">
              <p className="text-[10px] font-black text-slate-700">2. ഇമോജി / SKSSF സബ്‌വിംഗ് ചിഹ്നം:</p>
              <div className="flex flex-wrap gap-1.5">
                {CUSTOM_STICKER_EMOJIS.map((em) => (
                  <button
                    key={em}
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setPickedWingId(null);
                      setPickedEmoji(em);
                    }}
                    className={`w-8 h-8 rounded-full text-base border-2 inline-flex items-center justify-center cursor-pointer ${
                      !pickedWingId && pickedEmoji === em
                        ? 'border-emerald-600 bg-emerald-50'
                        : 'border-slate-200 bg-white'
                    }`}
                  >
                    {em}
                  </button>
                ))}
                {SKSSF_SUB_WINGS.map((w) => (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setPickedWingId(w.id);
                    }}
                    title={w.nameMl}
                    className={`w-8 h-8 rounded-full border-2 inline-flex items-center justify-center cursor-pointer p-0.5 ${
                      pickedWingId === w.id
                        ? 'border-emerald-600 bg-emerald-50'
                        : 'border-slate-200 bg-white'
                    }`}
                  >
                    <SkssfSubWingEmblemSvg wingId={w.id} size={24} />
                  </button>
                ))}
              </div>
            </div>

            {/* 3. Shape & Color */}
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <p className="text-[10px] font-black text-slate-700">3. ആകൃതി:</p>
                <div className="flex flex-wrap gap-1">
                  {CUSTOM_STICKER_SHAPES.map((sh) => (
                    <button
                      key={sh.id}
                      type="button"
                      disabled={Boolean(pickedWingId)}
                      onClick={() => {
                        sound.playClick();
                        setPickedShape(sh.id);
                      }}
                      className={`px-2 py-1 rounded-lg text-[10px] font-black border cursor-pointer ${
                        !pickedWingId && pickedShape === sh.id
                          ? 'bg-emerald-700 text-white border-emerald-700'
                          : 'bg-white text-slate-700 border-slate-200 disabled:opacity-40'
                      }`}
                    >
                      {sh.labelMl}
                    </button>
                  ))}
                </div>
              </div>
              <div className="space-y-1">
                <p className="text-[10px] font-black text-slate-700">4. നിറം:</p>
                <div className="flex flex-wrap gap-1.5">
                  {CUSTOM_STICKER_GRADIENTS.map((gr) => (
                    <button
                      key={gr.id}
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        setPickedGradId(gr.id);
                      }}
                      className={`w-7 h-7 rounded-full border-2 cursor-pointer ${
                        pickedGradId === gr.id ? 'border-slate-900 scale-110' : 'border-white shadow-xs'
                      }`}
                      style={{ backgroundImage: gr.css }}
                      title={gr.label}
                    />
                  ))}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                sound.playSuccess();
                const { list, created } = saveCustomUserSticker({
                  titleMl: previewSticker.titleMl,
                  arabic: previewSticker.arabic,
                  badgeEmoji: previewSticker.badgeEmoji,
                  wingId: previewSticker.wingId,
                  bgGradient: previewSticker.bgGradient,
                  borderHex: previewSticker.borderHex,
                  accentTextCls: previewSticker.accentTextCls,
                  shape: previewSticker.shape,
                });
                setCustomStickers(list);
                onSelectSticker(created);
              }}
              className="w-full min-h-[40px] rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>സേവ് ചെയ്ത് ചാറ്റിൽ അയക്കാം</span>
            </button>
          </div>
        ) : activePackId === 'custom_mine' ? (
          customStickers.length === 0 ? (
            <div className="rounded-2xl bg-slate-50 border border-dashed border-slate-300 p-5 text-center space-y-2">
              <p className="text-xs font-black text-slate-800">
                നിങ്ങൾ ഇതുവരെ സ്വന്തം സ്റ്റിക്കറുകൾ ഉണ്ടാക്കിയിട്ടില്ല
              </p>
              <button
                type="button"
                onClick={() => setActivePackId('creator')}
                className="px-3.5 py-2 rounded-xl bg-amber-600 text-white text-xs font-black cursor-pointer"
              >
                + പുതിയ സ്റ്റിക്കർ ഉണ്ടാക്കാം
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-2">
              {customStickers.map((stk) => (
                <div key={stk.id} className="relative flex flex-col items-center">
                  <button
                    type="button"
                    onClick={() => onSelectSticker(stk)}
                    className="p-1 cursor-pointer active:scale-95 transition-transform"
                  >
                    <GameStickerGraphic sticker={stk} compact />
                  </button>
                  <button
                    type="button"
                    onClick={() => setCustomStickers(deleteCustomUserSticker(stk.id))}
                    aria-label="സ്റ്റിക്കർ നീക്കം ചെയ്യുക"
                    className="absolute top-0 right-0 w-5 h-5 rounded-full bg-rose-600 text-white text-[10px] font-black inline-flex items-center justify-center cursor-pointer"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          )
        ) : activePack ? (
          <div className="space-y-2">
            <p className="text-[11px] font-black text-slate-700 flex items-center justify-between">
              <span>{activePack.coverEmoji} {activePack.nameMl}</span>
              <span className="text-[10px] font-semibold text-slate-500">{activePack.stickers.length} എണ്ണം</span>
            </p>
            <div className="grid grid-cols-3 gap-2.5 place-items-center">
              {activePack.stickers.map((stk) => (
                <button
                  key={stk.id}
                  type="button"
                  onClick={() => onSelectSticker(stk)}
                  className="p-1 cursor-pointer hover:scale-105 active:scale-95 transition-transform"
                >
                  <GameStickerGraphic sticker={stk} compact />
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
};

// ==================== 1C. COLLAPSIBLE STICKER PACKS ACCORDION (FOR SETTINGS) ====================

export const StickerPacksAccordionList: React.FC = () => {
  const [expandedPackId, setExpandedPackId] = useState<string | null>(null);

  return (
    <div className="space-y-1.5">
      {GAME_STICKER_PACKS.map((pack) => {
        const cover = pack.stickers.find((s) => s.id === pack.coverStickerId) || pack.stickers[0];
        const expanded = expandedPackId === pack.id;
        return (
          <div key={pack.id} className="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setExpandedPackId(expanded ? null : pack.id);
              }}
              className="w-full px-3 py-2 flex items-center justify-between gap-2.5 text-left hover:bg-slate-50 cursor-pointer"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-lg shrink-0 overflow-hidden">
                  {cover?.wingId ? (
                    <SkssfSubWingEmblemSvg wingId={cover.wingId} size={28} />
                  ) : cover?.animatedKind === 'skssf_flag' ? (
                    <AnimatedSkssfFlagSvg size={28} />
                  ) : (
                    <span>{pack.coverEmoji}</span>
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-black text-slate-900 truncate">{pack.nameMl}</p>
                  <p className="text-[10px] font-semibold text-slate-500 truncate">
                    {pack.stickers.length} സ്റ്റിക്കറുകൾ · {pack.descMl}
                  </p>
                </div>
              </div>
              <ChevronDown
                className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${
                  expanded ? 'rotate-180' : ''
                }`}
              />
            </button>
            {expanded && (
              <div className="px-2.5 pb-3 pt-1 border-t border-slate-100 bg-slate-50 grid grid-cols-3 gap-2 place-items-center">
                {pack.stickers.map((stk) => (
                  <GameStickerGraphic key={stk.id} sticker={stk} compact />
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

// ==================== 2. RICH CHAT CARD RENDERER (CONTACT / GROUP LINK / PAYMENT / LESSON / POLL / STICKER) ====================

export interface RichChatCardRendererProps {
  contactCard?: ChatContactCardPayload;
  groupLinkCard?: ChatGroupLinkCardPayload;
  channelCard?: ChatChannelCardPayload;
  profileActionCard?: ChatProfileActionCardPayload;
  doubtCard?: ChatDoubtCardPayload;
  lessonCard?: ChatLessonCardPayload;
  pollCard?: ChatPollCardPayload;
  paymentCard?: ChatPaymentCardPayload;
  stickerId?: string;
  onInspectContact?: (card: ChatContactCardPayload) => void;
  onOpenGroupLink?: (card: ChatGroupLinkCardPayload) => void;
  onOpenChannelCard?: (card: ChatChannelCardPayload) => void;
  onLikeProfileCard?: (card: ChatProfileActionCardPayload) => void;
  onVotePoll?: (optionId: string) => void;
  onClaimPayment?: (card: ChatPaymentCardPayload) => void;
}

export const RichChatCardRenderer: React.FC<RichChatCardRendererProps> = ({
  contactCard,
  groupLinkCard,
  channelCard,
  profileActionCard,
  doubtCard,
  lessonCard,
  pollCard,
  paymentCard,
  stickerId,
  onInspectContact,
  onOpenGroupLink,
  onOpenChannelCard,
  onLikeProfileCard,
  onVotePoll,
  onClaimPayment,
}) => {
  const sticker = stickerId ? findGameStickerById(stickerId) : undefined;

  return (
    <div className="space-y-1.5" onClick={(e) => e.stopPropagation()}>
      {/* STICKER CARD */}
      {sticker && (
        <div className="py-0.5">
          <GameStickerGraphic sticker={sticker} />
        </div>
      )}

      {/* GROUNDED LESSON DOUBT QUESTION CARD */}
      {doubtCard && (
        <div className="rounded-2xl bg-white text-slate-900 border-2 border-teal-300 shadow-xs p-2.5 space-y-1.5 min-w-[215px]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[9px] font-black text-teal-800 uppercase">
              💡 ടാഗ് ചെയ്ത സംശയം
            </span>
            <span className="px-1.5 py-0.5 rounded-md bg-teal-100 text-teal-900 text-[9px] font-black">
              {doubtCard.isPendingQuestion ? 'പെൻഡിംഗ് ചോദ്യം' : doubtCard.lessonTitleMl}
            </span>
          </div>
          <p className="text-xs font-black text-slate-900 leading-snug">
            {doubtCard.questionTextMl}
          </p>
          {doubtCard.optionsMl.length > 0 && (
            <div className="space-y-1 pt-0.5">
              {doubtCard.optionsMl.map((opt, idx) => (
                <div
                  key={idx}
                  className="rounded-lg bg-slate-50 border border-slate-200 px-2 py-1 text-[10px] font-bold text-slate-700"
                >
                  {['A', 'B', 'C', 'D'][idx] || idx + 1}. {opt}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* CHANNEL / PAGE FOLLOW INVITE CARD */}
      {channelCard && (
        <div className="rounded-2xl bg-white text-slate-900 border border-indigo-200 shadow-xs p-2.5 space-y-2 min-w-[210px]">
          <div className="flex items-start gap-2">
            <div className="w-9 h-9 rounded-xl bg-indigo-100 text-indigo-800 flex items-center justify-center text-lg shrink-0 overflow-hidden">
              <FlexibleIconBadge icon={channelCard.iconEmoji} size={28} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[9px] font-black text-indigo-700">
                {channelCard.kind === 'page' ? '📄 പേജ് ഫോളോ ക്ഷണം' : '📢 ചാനൽ ഫോളോ ക്ഷണം'}
              </p>
              <p className="text-xs font-black text-slate-900 truncate">{channelCard.name}</p>
              <p className="text-[10px] font-semibold text-slate-500 line-clamp-2">
                {channelCard.descriptionMl} · {channelCard.followersCount} ഫോളോവേഴ്സ്
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              sound.playSuccess();
              onOpenChannelCard?.(channelCard);
            }}
            className="w-full min-h-[34px] rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-black inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <span>{channelCard.kind === 'page' ? 'പേജ് ഫോളോ ചെയ്യുക' : 'ചാനൽ ഫോളോ ചെയ്യുക'}</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* PROFILE LIKE / SHARE CARD */}
      {profileActionCard && (
        <div className="rounded-2xl bg-white text-slate-900 border border-pink-200 shadow-xs p-2.5 space-y-2 min-w-[205px]">
          <div className="flex items-center gap-2.5">
            <ProfileAvatarBadge
              avatarEmblemId={profileActionCard.avatarEmblemId}
              displayName={profileActionCard.displayName}
              rankTier={Math.min(6, Math.max(1, profileActionCard.rankTier)) as 1 | 2 | 3 | 4 | 5 | 6}
              size="sm"
            />
            <div className="min-w-0 flex-1">
              <p className="text-[9px] font-black text-pink-700">
                {profileActionCard.mode === 'like' ? '👍 പ്രൊഫൈൽ ലൈക്ക് ക്ഷണം' : '🔗 പ്രൊഫൈൽ പേജ്'}
              </p>
              <p className="text-xs font-black text-slate-900 truncate">
                {profileActionCard.displayName}
              </p>
              <p className="text-[10px] font-semibold text-slate-500 truncate">
                {profileActionCard.regionLabel}
              </p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => {
                sound.playPop();
                onLikeProfileCard?.(profileActionCard);
              }}
              className={`min-h-[32px] rounded-xl text-[10px] font-black cursor-pointer ${
                profileActionCard.liked
                  ? 'bg-pink-100 text-pink-800 border border-pink-300'
                  : 'bg-pink-600 hover:bg-pink-700 text-white'
              }`}
            >
              {profileActionCard.liked ? '👍 ലൈക്ക് ചെയ്തു ✓' : '👍 ലൈക്ക് ചെയ്യുക'}
            </button>
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                onInspectContact?.({
                  userId: profileActionCard.userId,
                  displayName: profileActionCard.displayName,
                  regionLabel: profileActionCard.regionLabel,
                  avatarEmblemId: profileActionCard.avatarEmblemId,
                  rankTier: profileActionCard.rankTier,
                });
              }}
              className="min-h-[32px] rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-[10px] font-black cursor-pointer"
            >
              പ്രൊഫൈൽ കാണുക
            </button>
          </div>
        </div>
      )}

      {/* CONTACT PROFILE CARD (WhatsApp-style Shareable Friend Contact Card) */}
      {contactCard && (
        <div className="rounded-2xl bg-white text-slate-900 border border-slate-200/90 shadow-xs p-2.5 space-y-2 min-w-[205px]">
          <div className="flex items-center gap-2.5">
            <ProfileAvatarBadge
              avatarEmblemId={contactCard.avatarEmblemId}
              displayName={contactCard.displayName}
              rankTier={Math.min(6, Math.max(1, contactCard.rankTier)) as 1 | 2 | 3 | 4 | 5 | 6}
              size="sm"
            />
            <div className="min-w-0 flex-1">
              <p className="text-[9px] font-black text-emerald-700 uppercase tracking-wide">
                👤 കോൺടാക്ട് കാർഡ്
              </p>
              <p className="text-xs font-black text-slate-900 truncate">
                {contactCard.displayName}
              </p>
              <p className="text-[10px] font-semibold text-slate-500 truncate">
                {contactCard.regionLabel}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onInspectContact?.(contactCard);
            }}
            className="w-full min-h-[34px] rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-black inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
          >
            <User className="w-3.5 h-3.5" />
            <span>പ്രൊഫൈൽ തുറക്കുക</span>
          </button>
        </div>
      )}

      {/* GROUP / GUILD LINK CARD */}
      {groupLinkCard && (
        <div className="rounded-2xl bg-white text-slate-900 border border-emerald-200 shadow-xs p-2.5 space-y-2 min-w-[210px]">
          <div className="flex items-start gap-2">
            <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
              {groupLinkCard.kind === 'guild' ? (
                <Shield className="w-4 h-4" />
              ) : (
                <Users className="w-4 h-4" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[9px] font-black text-emerald-700">
                {groupLinkCard.kind === 'guild'
                  ? '🛡️ ഗിൽഡ് / ക്ലാൻ ലിങ്ക്'
                  : groupLinkCard.kind === 'community'
                  ? '📍 കമ്മ്യൂണിറ്റി ലിങ്ക്'
                  : '👥 ഗ്രൂപ്പ് ക്ഷണ കാർഡ്'}
              </p>
              <p className="text-xs font-black text-slate-900 truncate">{groupLinkCard.name}</p>
              <p className="text-[10px] font-semibold text-slate-500 line-clamp-2">
                {groupLinkCard.descriptionMl} · {groupLinkCard.memberCount} അംഗങ്ങൾ
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onOpenGroupLink?.(groupLinkCard);
            }}
            className="w-full min-h-[34px] rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-[11px] font-black inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <span>ഗ്രൂപ്പിൽ ചേരുക / തുറക്കുക</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* PAYMENT CARD (Silver / Gold / Diamond Send & Claim) */}
      {paymentCard && (
        <div
          className={`rounded-2xl border p-2.5 space-y-2 min-w-[200px] shadow-xs ${
            paymentCard.currency === 'diamond'
              ? 'bg-sky-50 border-sky-300 text-sky-950'
              : paymentCard.currency === 'gold'
              ? 'bg-amber-50 border-amber-300 text-amber-950'
              : 'bg-slate-50 border-slate-300 text-slate-900'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-black inline-flex items-center gap-1">
              {paymentCard.currency === 'diamond' ? (
                <Gem className="w-3.5 h-3.5 text-sky-600" />
              ) : paymentCard.currency === 'gold' ? (
                <GoldCoinSvg className="w-4 h-4" />
              ) : (
                <SilverCoinSvg className="w-4 h-4" />
              )}
              <span>പേയ്‌മെന്റ് കാർഡ്</span>
            </span>
            <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-white/80 border border-black/10">
              {paymentCard.direction === 'sent'
                ? 'അയച്ചു ✓'
                : paymentCard.claimed
                ? 'സ്വീകരിച്ചു ✓'
                : 'ലഭിച്ചു'}
            </span>
          </div>
          <p className="text-lg font-black tabular-nums leading-none">
            +{paymentCard.amount}{' '}
            <span className="text-xs font-extrabold">
              {paymentCard.currency === 'diamond'
                ? 'ഡയമണ്ട്'
                : paymentCard.currency === 'gold'
                ? 'സ്വർണ്ണം'
                : 'വെള്ളി'}
            </span>
          </p>
          {paymentCard.direction === 'received' && !paymentCard.claimed && onClaimPayment && (
            <button
              type="button"
              onClick={() => {
                sound.playSuccess();
                onClaimPayment(paymentCard);
              }}
              className="w-full min-h-[34px] rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-black cursor-pointer"
            >
              വാലറ്റിലേക്ക് സ്വീകരിക്കുക
            </button>
          )}
        </div>
      )}

      {/* LESSON SHARE CARD */}
      {lessonCard && (
        <div className="rounded-2xl bg-white text-slate-900 border border-indigo-200 shadow-xs p-2.5 flex items-center gap-2.5 min-w-[200px]">
          <div className="w-9 h-9 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0">
            <BookOpen className="w-4 h-4" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[9px] font-black text-indigo-700">📚 പാഠം ഷെയർ · {lessonCard.levelLabelMl}</p>
            <p className="text-xs font-black text-slate-900 line-clamp-2">{lessonCard.titleMl}</p>
          </div>
        </div>
      )}

      {/* INTERACTIVE POLL CARD */}
      {pollCard && (
        <div className="rounded-2xl bg-white text-slate-900 border border-slate-200 shadow-xs p-2.5 space-y-2 min-w-[215px]">
          <div className="flex items-start gap-1.5">
            <BarChart3 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
            <p className="text-xs font-black text-slate-900 leading-snug">{pollCard.questionMl}</p>
          </div>
          {(() => {
            const totalVotes = pollCard.options.reduce((sum, o) => sum + o.votes, 0);
            return (
              <div className="space-y-1.5">
                {pollCard.options.map((opt) => {
                  const selected = pollCard.myVoteOptionId === opt.id;
                  const pct = totalVotes > 0 ? Math.round((opt.votes / totalVotes) * 100) : 0;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        sound.playPop();
                        onVotePoll?.(opt.id);
                      }}
                      className={`relative w-full rounded-xl border px-2.5 py-1.5 text-left overflow-hidden cursor-pointer transition-colors ${
                        selected
                          ? 'border-emerald-600 bg-emerald-50/70'
                          : 'border-slate-200 bg-slate-50 hover:bg-emerald-50/40'
                      }`}
                    >
                      <div
                        className={`absolute inset-y-0 left-0 transition-all ${
                          selected ? 'bg-emerald-200/60' : 'bg-slate-200/60'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                      <div className="relative z-10 flex items-center justify-between gap-2 text-[11px] font-bold">
                        <span className="truncate flex items-center gap-1">
                          {selected && <Check className="w-3 h-3 text-emerald-700 shrink-0 stroke-[3]" />}
                          <span>{opt.labelMl}</span>
                        </span>
                        <span className="text-[10px] font-black text-slate-600 tabular-nums shrink-0">
                          {opt.votes} ({pct}%)
                        </span>
                      </div>
                    </button>
                  );
                })}
                <p className="text-[9px] font-bold text-slate-400 text-right tabular-nums">
                  ആകെ വോട്ടുകൾ: {totalVotes}
                </p>
              </div>
            );
          })()}
        </div>
      )}
    </div>
  );
};

// ==================== 3. WALLPAPER STUDIO & STICKER SHOWCASE (FOR SETTINGS) ====================

export const WallpaperPickerSection: React.FC<{
  prefs: ChatPreferences;
  onChangePrefs: (next: ChatPreferences) => void;
}> = ({ prefs, onChangePrefs }) => {
  const setMode = (wallpaperMode: ChatWallpaperMode) => {
    sound.playClick();
    onChangePrefs({ ...prefs, wallpaperMode });
  };

  return (
    <div className="space-y-2.5">
      {/* Live Wallpaper Preview Strip */}
      <div
        className="h-20 rounded-2xl border-2 border-slate-200 p-2.5 flex flex-col justify-between overflow-hidden shadow-inner"
        style={getChatWallpaperStyle(prefs)}
      >
        <div className="self-start rounded-xl bg-white/95 px-2.5 py-1 text-[10px] font-bold text-slate-800 shadow-2xs">
          അസ്സലാമു അലൈക്കും!
        </div>
        <div className="self-end rounded-xl bg-emerald-600 px-2.5 py-1 text-[10px] font-bold text-white shadow-2xs">
          വ അലൈക്കും അസ്സലാം ✓✓
        </div>
      </div>

      {/* 3 Mode Switcher: Game Doodle (Default) / Solid Color / Gradient */}
      <div className="grid grid-cols-3 gap-1.5">
        {(
          [
            { id: 'doodle' as const, labelMl: '🎨 ഗെയിം ഡൂഡിൽ' },
            { id: 'solid' as const, labelMl: '🟦 സോളിഡ് നിറം' },
            { id: 'gradient' as const, labelMl: '🌈 ഗ്രേഡിയന്റ്' },
          ] as const
        ).map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => setMode(m.id)}
            className={`min-h-[38px] px-2 rounded-xl border-2 text-[11px] font-black cursor-pointer transition-all ${
              prefs.wallpaperMode === m.id
                ? 'border-emerald-600 bg-emerald-600 text-white'
                : 'border-slate-200 bg-slate-50 text-slate-800 hover:bg-emerald-50'
            }`}
          >
            {m.labelMl}
          </button>
        ))}
      </div>

      {/* Solid Color Swatches + Custom Color Picker */}
      {prefs.wallpaperMode === 'solid' && (
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-2.5 space-y-2">
          <div className="grid grid-cols-5 gap-2">
            {SIGNAL_SOLID_COLORS.map((sw) => {
              const active = prefs.wallpaperColor.toLowerCase() === sw.hex.toLowerCase();
              return (
                <button
                  key={sw.id}
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    onChangePrefs({ ...prefs, wallpaperMode: 'solid', wallpaperColor: sw.hex });
                  }}
                  className={`rounded-xl p-1 border-2 flex flex-col items-center gap-1 cursor-pointer ${
                    active ? 'border-emerald-600 bg-white shadow-xs' : 'border-transparent hover:border-slate-300'
                  }`}
                >
                  <span
                    className="w-7 h-7 rounded-full border border-black/15"
                    style={{ backgroundColor: sw.hex }}
                  />
                  <span className="text-[9px] font-bold text-slate-700 truncate max-w-full">
                    {sw.labelMl}
                  </span>
                </button>
              );
            })}
          </div>
          <label className="flex items-center justify-between gap-2 pt-1.5 border-t border-slate-200 text-[11px] font-bold text-slate-700 cursor-pointer">
            <span>ഇഷ്ടമുള്ള നിറം തിരഞ്ഞെടുക്കാം:</span>
            <input
              type="color"
              value={prefs.wallpaperColor}
              onChange={(e) =>
                onChangePrefs({
                  ...prefs,
                  wallpaperMode: 'solid',
                  wallpaperColor: e.target.value,
                })
              }
              className="w-9 h-7 rounded-lg border border-slate-300 cursor-pointer"
            />
          </label>
        </div>
      )}

      {/* Instagram-style Gradients */}
      {prefs.wallpaperMode === 'gradient' && (
        <div className="grid grid-cols-3 gap-2">
          {INSTAGRAM_GRADIENTS.map((gr) => {
            const active = prefs.wallpaperGradientId === gr.id;
            return (
              <button
                key={gr.id}
                type="button"
                onClick={() => {
                  sound.playClick();
                  onChangePrefs({
                    ...prefs,
                    wallpaperMode: 'gradient',
                    wallpaperGradientId: gr.id,
                  });
                }}
                className={`rounded-xl p-1.5 border-2 text-center space-y-1 cursor-pointer ${
                  active ? 'border-emerald-600 bg-emerald-50' : 'border-slate-200 bg-white'
                }`}
              >
                <div
                  className="h-9 rounded-lg border border-black/10"
                  style={{ backgroundImage: gr.css }}
                />
                <span className="block text-[10px] font-black text-slate-800 truncate">
                  {gr.labelMl}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

// ==================== 4. STORIES & CHANNELS PANEL (📢 അപ്ഡേറ്റ്സ് TAB) ====================

const CHANNEL_ICON_CHOICES: string[] = [
  ...SKSSF_SUB_WINGS.map((w) => `wing:${w.id}`),
  '📢',
  '🏛️',
  '📚',
  '🛡️',
  '🌙',
  '🌺',
  '🏆',
  '🎓',
  '💚',
];

export interface StoriesAndChannelsPanelProps {
  selfUserId: string;
  selfDisplayName: string;
  selfAvatarId: AvatarEmblemId;
  xp: number;
  rank: string;
  completedLessonsCount: number;
  stories: MessengerStory[];
  onStoriesChange: (next: MessengerStory[]) => void;
  channels: MessengerChannel[];
  onChannelsChange: (next: MessengerChannel[]) => void;
  friendsList: CommunityPeerProfile[];
}

export const StoriesAndChannelsPanel: React.FC<StoriesAndChannelsPanelProps> = ({
  selfUserId,
  selfDisplayName,
  selfAvatarId,
  xp,
  rank,
  completedLessonsCount,
  stories,
  onStoriesChange,
  channels,
  onChannelsChange,
  friendsList,
}) => {
  const [viewingStoryIdx, setViewingStoryIdx] = useState<number | null>(null);
  const [storyProgress, setStoryProgress] = useState<number>(0);
  const [storyPaused, setStoryPaused] = useState<boolean>(false);
  const [storyComposerOpen, setStoryComposerOpen] = useState(false);
  const [storyComposerTab, setStoryComposerTab] = useState<'achievements' | 'emoji'>('achievements');

  const [activeChannelId, setActiveChannelId] = useState<string | null>(null);
  const [createChannelOpen, setCreateChannelOpen] = useState(false);
  const [newChKind, setNewChKind] = useState<'channel' | 'page'>('channel');
  const [newChName, setNewChName] = useState('');
  const [newChDesc, setNewChDesc] = useState('');
  const [newChIcon, setNewChIcon] = useState('wing:viqaya');

  const [channelSettingsOpen, setChannelSettingsOpen] = useState(false);
  const [editChName, setEditChName] = useState('');
  const [editChDesc, setEditChDesc] = useState('');
  const [editChIcon, setEditChIcon] = useState('📢');

  const activeChannel = useMemo(
    () => channels.find((c) => c.id === activeChannelId) || null,
    [channels, activeChannelId]
  );

  const viewingStory =
    viewingStoryIdx !== null && viewingStoryIdx >= 0 && viewingStoryIdx < stories.length
      ? stories[viewingStoryIdx]
      : null;

  // WhatsApp-style auto-advancing Story Progress Timer (5 seconds per story)
  useEffect(() => {
    if (viewingStoryIdx === null || storyPaused || !viewingStory) return;
    const stepMs = 50;
    const durationMs = 5000;
    const delta = (stepMs / durationMs) * 100;
    const timer = window.setInterval(() => {
      setStoryProgress((prev) => {
        if (prev + delta >= 100) {
          const nextIdx = viewingStoryIdx + 1;
          if (nextIdx < stories.length) {
            const nextStory = stories[nextIdx];
            if (nextStory) onStoriesChange(markStoryViewed(nextStory.id));
            setViewingStoryIdx(nextIdx);
            return 0;
          }
          setViewingStoryIdx(null);
          return 0;
        }
        return prev + delta;
      });
    }, stepMs);
    return () => window.clearInterval(timer);
  }, [viewingStoryIdx, storyPaused, viewingStory, stories, onStoriesChange]);

  const jumpToStoryIndex = (nextIdx: number) => {
    if (nextIdx < 0) {
      setStoryProgress(0);
      return;
    }
    if (nextIdx >= stories.length) {
      setViewingStoryIdx(null);
      setStoryProgress(0);
      return;
    }
    sound.playClick();
    const target = stories[nextIdx];
    if (target) onStoriesChange(markStoryViewed(target.id));
    setViewingStoryIdx(nextIdx);
    setStoryProgress(0);
  };

  // Earned achievements ready for 1-tap Story sharing (STRICTLY zero free text!)
  const earnedAchievementCards = useMemo(
    () => [
      {
        id: 'ach_lessons',
        emoji: '📚🏆',
        headlineMl: `${completedLessonsCount} പാഠങ്ങൾ പൂർത്തിയാക്കി!`,
        arabic: 'الْحَمْدُ لِلّٰهِ',
        sublineMl: `നിലവിലെ റാങ്ക്: ${rank} · ആകെ XP: ${xp}`,
        bgGradient: 'linear-gradient(155deg, #065F46 0%, #059669 100%)',
      },
      {
        id: 'ach_rank',
        emoji: '⭐🛡️',
        headlineMl: `${rank} പദവി നേടി!`,
        arabic: 'مَا شَاءَ ٱللّٰهُ',
        sublineMl: `SKSSF ഇൽമ് യാത്രയിൽ ${xp} XP കരസ്ഥമാക്കി`,
        bgGradient: 'linear-gradient(155deg, #B45309 0%, #D97706 100%)',
      },
      {
        id: 'ach_quiz',
        emoji: '💯✨',
        headlineMl: 'ഇന്നത്തെ ക്വിസ് ചലഞ്ച് വിജയം!',
        sublineMl: 'സുഹൃത്തുക്കളേ, നമുക്ക് ഒരുമിച്ച് അടുത്ത പാഠം പഠിക്കാം',
        bgGradient: 'linear-gradient(155deg, #1E3A8A 0%, #4F46E5 100%)',
      },
    ],
    [completedLessonsCount, rank, xp]
  );

  // Active Channel / Page Reader View
  if (activeChannel) {
    return (
      <div className="flex-1 flex flex-col overflow-hidden bg-slate-50">
        <div className="px-3.5 py-2.5 bg-white border-b border-slate-200 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setActiveChannelId(null);
              }}
              className="w-8 h-8 rounded-xl bg-slate-100 hover:bg-slate-200 inline-flex items-center justify-center cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-4 h-4 text-slate-800" />
            </button>
            <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center shrink-0 overflow-hidden">
              <FlexibleIconBadge icon={activeChannel.iconEmoji} size={28} />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-black text-slate-900 truncate">
                {activeChannel.name}
              </p>
              <p className="text-[10px] font-bold text-slate-500 truncate">
                {activeChannel.kind === 'page' ? 'പേജ്' : 'ചാനൽ'} · {activeChannel.followersCount} ഫോളോവേഴ്സ് · അഡ്മിൻ: {activeChannel.admins.length}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                onChannelsChange(toggleFollowChannel(activeChannel.id));
              }}
              className={`px-2.5 py-1.5 rounded-xl text-[10px] font-black cursor-pointer ${
                activeChannel.following
                  ? 'bg-emerald-100 text-emerald-900'
                  : 'bg-emerald-600 text-white'
              }`}
            >
              {activeChannel.following ? 'ഫോളോ ചെയ്യുന്നു ✓' : '+ ഫോളോ'}
            </button>
            {activeChannel.isOwnedByUser && (
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setEditChName(activeChannel.name);
                  setEditChDesc(activeChannel.descriptionMl);
                  setEditChIcon(activeChannel.iconEmoji);
                  setChannelSettingsOpen(true);
                }}
                aria-label="ചാനൽ സെറ്റിംഗ്സ്"
                className="w-8 h-8 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 inline-flex items-center justify-center cursor-pointer"
              >
                <Settings className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
          <div className="rounded-2xl bg-white border border-slate-200 p-3 text-xs text-slate-700 font-semibold space-y-1">
            <p>{activeChannel.descriptionMl}</p>
            <p className="text-[10px] font-bold text-slate-500">
              അഡ്മിനുകൾ: {activeChannel.admins.join(', ')}
            </p>
          </div>

          {/* Quick Publish Preset Poll for User-Owned Channels/Pages */}
          {activeChannel.isOwnedByUser && (
            <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-2.5 space-y-2">
              <p className="text-[11px] font-black text-emerald-950">
                ⚡ ചാനലിലേക്ക് പോൾ / അപ്ഡേറ്റ് പോസ്റ്റ് ചെയ്യാം
              </p>
              <div className="flex flex-wrap gap-1.5">
                {CHAT_POLL_TEMPLATES.slice(0, 2).map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => {
                      sound.playSuccess();
                      onChannelsChange(
                        publishPresetChannelPost(activeChannel.id, {
                          badgeMl: '📊 പുതിയ വോട്ടിംഗ് പോൾ',
                          headlineMl: tpl.questionMl,
                          bodyMl: 'നിങ്ങളുടെ അഭിപ്രായം താഴെ വോട്ട് ചെയ്യൂ!',
                          poll: {
                            questionMl: tpl.questionMl,
                            options: tpl.options.map((o) => ({ ...o, votes: 1 })),
                          },
                        })
                      );
                    }}
                    className="px-2.5 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-[10px] font-black cursor-pointer"
                  >
                    + പോൾ: {tpl.questionMl.slice(0, 22)}...
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Posts & Interactive Polls */}
          {activeChannel.posts.map((post) => (
            <div
              key={post.id}
              className="rounded-2xl bg-white border border-slate-200 p-3.5 space-y-2 shadow-2xs"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="px-2 py-0.5 rounded-lg bg-emerald-100 text-emerald-900 text-[10px] font-black">
                  {post.badgeMl}
                </span>
                <span className="text-[10px] font-bold text-slate-400">
                  {formatSingleFeedTimestamp(post.postedAt)}
                </span>
              </div>
              <p className="text-sm font-black text-slate-900">{post.headlineMl}</p>
              <p className="text-xs font-semibold text-slate-600 leading-relaxed">{post.bodyMl}</p>
              {post.poll && (
                <RichChatCardRenderer
                  pollCard={post.poll}
                  onVotePoll={(optionId) => {
                    onChannelsChange(voteChannelPoll(activeChannel.id, post.id, optionId));
                  }}
                />
              )}
            </div>
          ))}
        </div>

        {/* Channel / Page Settings Modal (STRICTLY Creator-Only!) */}
        {channelSettingsOpen && activeChannel.isOwnedByUser && (
          <div
            className="absolute inset-0 z-40 bg-slate-950/60 flex items-end sm:items-center justify-center p-0 sm:p-4"
            onClick={() => setChannelSettingsOpen(false)}
          >
            <div
              className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-white border-2 border-slate-200 shadow-2xl overflow-hidden max-h-[85%] flex flex-col"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-4 py-3 bg-slate-900 text-white flex items-center justify-between">
                <span className="text-xs font-black">⚙️ ചാനൽ / പേജ് സെറ്റിംഗ്സ്</span>
                <button
                  type="button"
                  onClick={() => setChannelSettingsOpen(false)}
                  className="w-7 h-7 rounded-lg bg-white/15 inline-flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-4 space-y-3 overflow-y-auto">
                <div className="space-y-1">
                  <label className="text-[11px] font-black text-slate-700">ഐക്കൺ / SKSSF സബ്‌വിംഗ്</label>
                  <div className="flex flex-wrap gap-1.5">
                    {CHANNEL_ICON_CHOICES.map((ic) => (
                      <button
                        key={ic}
                        type="button"
                        onClick={() => setEditChIcon(ic)}
                        className={`w-9 h-9 rounded-xl text-lg inline-flex items-center justify-center border-2 cursor-pointer overflow-hidden ${
                          editChIcon === ic ? 'border-emerald-600 bg-emerald-50' : 'border-slate-200'
                        }`}
                      >
                        <FlexibleIconBadge icon={ic} size={26} />
                      </button>
                    ))}
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-black text-slate-700">പേര്</label>
                  <input
                    type="text"
                    value={editChName}
                    onChange={(e) => setEditChName(e.target.value)}
                    className="w-full min-h-[40px] px-3 rounded-xl border border-slate-300 text-xs font-bold text-slate-900"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-black text-slate-700">വിവരണം (Description)</label>
                  <textarea
                    rows={2}
                    value={editChDesc}
                    onChange={(e) => setEditChDesc(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-900"
                  />
                </div>
                <div className="space-y-1.5">
                  <p className="text-[11px] font-black text-slate-700">
                    അഡ്മിനുകൾ ({activeChannel.admins.length})
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {activeChannel.admins.map((adm) => (
                      <span
                        key={adm}
                        className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-950 text-[10px] font-black inline-flex items-center gap-1"
                      >
                        <span>{adm}</span>
                        {activeChannel.admins.length > 1 && (
                          <button
                            type="button"
                            onClick={() => {
                              onChannelsChange(
                                updateChannelSettings(activeChannel.id, {
                                  admins: activeChannel.admins.filter((a) => a !== adm),
                                })
                              );
                            }}
                            className="text-emerald-800 hover:text-rose-700 cursor-pointer"
                          >
                            ×
                          </button>
                        )}
                      </span>
                    ))}
                  </div>
                  {friendsList.length > 0 && (
                    <div className="pt-1">
                      <p className="text-[10px] font-bold text-slate-500 mb-1">
                        സുഹൃത്തിനെ അഡ്മിനായി ചേർക്കാം:
                      </p>
                      <div className="flex flex-wrap gap-1">
                        {friendsList.slice(0, 6).map((f) => {
                          const already = activeChannel.admins.includes(f.displayName);
                          return (
                            <button
                              key={f.userId}
                              type="button"
                              disabled={already}
                              onClick={() => {
                                sound.playPop();
                                onChannelsChange(
                                  updateChannelSettings(activeChannel.id, {
                                    admins: [...activeChannel.admins, f.displayName],
                                  })
                                );
                              }}
                              className={`px-2 py-1 rounded-lg text-[10px] font-bold border cursor-pointer ${
                                already
                                  ? 'bg-slate-100 text-slate-400 border-slate-200'
                                  : 'bg-white hover:bg-emerald-50 text-slate-800 border-slate-300'
                              }`}
                            >
                              + {f.displayName}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    sound.playSuccess();
                    onChannelsChange(
                      updateChannelSettings(activeChannel.id, {
                        name: editChName,
                        descriptionMl: editChDesc,
                        iconEmoji: editChIcon,
                      })
                    );
                    setChannelSettingsOpen(false);
                  }}
                  className="w-full min-h-[42px] rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-black cursor-pointer"
                >
                  സെറ്റിംഗ്സ് സേവ് ചെയ്യുക
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto p-3.5 space-y-4 bg-slate-50">
      {/* 1. STORIES / STATUS STRIP (Strictly Achievements & Emoji Cards — ZERO Free Text!) */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-black text-slate-900">✨ സ്റ്റാറ്റസ് / സ്റ്റോറികൾ (24 മണിക്കൂർ)</h3>
          <span className="text-[10px] font-bold text-emerald-700">നേട്ടങ്ങളും ഇമോജിയും മാത്രം</span>
        </div>

        <div className="flex items-start gap-2.5 overflow-x-auto pb-1">
          {/* Add My Story Button */}
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              setStoryComposerOpen(true);
            }}
            className="flex flex-col items-center gap-1 shrink-0 w-16 cursor-pointer group"
          >
            <div className="w-14 h-14 rounded-full bg-emerald-100 border-2 border-dashed border-emerald-600 flex items-center justify-center text-emerald-800 group-hover:bg-emerald-200 transition-colors">
              <Plus className="w-6 h-6 stroke-[2.5]" />
            </div>
            <span className="text-[10px] font-black text-slate-800 truncate w-full text-center">
              എന്റെ സ്റ്റോറി
            </span>
          </button>

          {stories.map((st, idx) => (
            <button
              key={st.id}
              type="button"
              onClick={() => {
                sound.playClick();
                onStoriesChange(markStoryViewed(st.id));
                setViewingStoryIdx(idx);
                setStoryProgress(0);
                setStoryPaused(false);
              }}
              className="flex flex-col items-center gap-1 shrink-0 w-16 cursor-pointer"
            >
              <div
                className={`p-[2.5px] rounded-full ${
                  st.viewed
                    ? 'bg-slate-300'
                    : 'bg-gradient-to-tr from-emerald-500 via-teal-400 to-amber-400'
                }`}
              >
                <div
                  className="w-13 h-13 rounded-full border-2 border-white flex items-center justify-center text-xl shadow-xs"
                  style={{ backgroundImage: st.bgGradient }}
                >
                  <span>{st.emoji.slice(0, 2)}</span>
                </div>
              </div>
              <span className="text-[10px] font-bold text-slate-700 truncate w-full text-center">
                {st.isSelf ? 'എന്റേത്' : st.authorName}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* 2. BROADCAST CHANNELS & TEAM/GUILD PAGES */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-black text-slate-900 flex items-center gap-1.5">
            <Megaphone className="w-3.5 h-3.5 text-emerald-700" />
            <span>ചാനലുകളും പേജുകളും</span>
          </h3>
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              setCreateChannelOpen(true);
            }}
            className="px-2.5 py-1 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-[10px] font-black inline-flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-3 h-3" />
            <span>പുതിയ ചാനൽ / പേജ്</span>
          </button>
        </div>

        <div className="space-y-2">
          {channels.map((ch) => (
            <button
              key={ch.id}
              type="button"
              onClick={() => {
                sound.playClick();
                setActiveChannelId(ch.id);
              }}
              className="w-full rounded-2xl bg-white border border-slate-200 hover:border-emerald-300 p-3 flex items-center gap-3 text-left cursor-pointer transition-colors"
            >
              <div className="w-11 h-11 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-xl shrink-0 overflow-hidden">
                <FlexibleIconBadge icon={ch.iconEmoji} size={34} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <p className="text-xs font-black text-slate-900 truncate">
                    {ch.name}
                  </p>
                  <span className="px-1.5 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[9px] font-black shrink-0">
                    {ch.kind === 'page' ? 'പേജ്' : 'ചാനൽ'}
                  </span>
                  {ch.isOwnedByUser && (
                    <span className="px-1.5 py-0.5 rounded-md bg-emerald-100 text-emerald-900 text-[9px] font-black shrink-0">
                      എന്റേത്
                    </span>
                  )}
                </div>
                <p className="text-[11px] font-semibold text-slate-500 truncate mt-0.5">
                  {ch.posts[0]?.headlineMl || ch.descriptionMl}
                </p>
                <p className="text-[10px] font-bold text-emerald-700 mt-0.5">
                  {ch.followersCount} ഫോളോവേഴ്സ് · {ch.posts.some((p) => p.poll) ? '📊 വോട്ടിംഗ് സജീവം' : `${ch.posts.length} പോസ്റ്റ്`}
                </p>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
            </button>
          ))}
        </div>
      </div>

      {/* WHATSAPP-STYLE AUTO-PLAYING STORY VIEWER OVERLAY */}
      {viewingStory && viewingStoryIdx !== null && (
        <div
          className="absolute inset-0 z-40 flex flex-col justify-between p-4 text-white select-none"
          style={{ backgroundImage: viewingStory.bgGradient }}
          onClick={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const relX = (e.clientX - rect.left) / Math.max(1, rect.width);
            if (relX < 0.35) {
              jumpToStoryIndex(viewingStoryIdx - 1);
            } else {
              jumpToStoryIndex(viewingStoryIdx + 1);
            }
          }}
        >
          {/* Top Segmented Progress Bars + Header */}
          <div className="space-y-3 relative z-20" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center gap-1">
              {stories.map((st, idx) => {
                const fillPct =
                  idx < viewingStoryIdx ? 100 : idx === viewingStoryIdx ? storyProgress : 0;
                return (
                  <div
                    key={st.id}
                    className="flex-1 h-1 rounded-full bg-white/30 overflow-hidden"
                  >
                    <div
                      className="h-full bg-white rounded-full transition-[width] duration-75 ease-linear"
                      style={{ width: `${fillPct}%` }}
                    />
                  </div>
                );
              })}
            </div>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <ProfileAvatarBadge
                  avatarEmblemId={viewingStory.authorAvatarId}
                  displayName={viewingStory.authorName}
                  rankTier={3}
                  size="xs"
                />
                <div className="min-w-0">
                  <p className="text-xs font-black truncate">{viewingStory.authorName}</p>
                  <p className="text-[10px] font-bold text-white/80 truncate">
                    {formatSingleFeedTimestamp(viewingStory.createdAt)} ·{' '}
                    {viewingStory.kind === 'achievement' ? '🏆 നേട്ടം' : '✨ സ്റ്റാറ്റസ്'} ({viewingStoryIdx + 1}/{stories.length})
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setStoryPaused((p) => !p)}
                  aria-label={storyPaused ? 'തുടരുക' : 'താൽക്കാലികമായി നിർത്തുക'}
                  className="w-8 h-8 rounded-full bg-black/25 hover:bg-black/40 inline-flex items-center justify-center cursor-pointer"
                >
                  {storyPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setViewingStoryIdx(null);
                    setStoryProgress(0);
                  }}
                  aria-label="സ്റ്റോറി അടയ്ക്കുക"
                  className="w-8 h-8 rounded-full bg-black/25 hover:bg-black/40 inline-flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Center Story Content (Tap Left = Prev, Tap Right = Next) */}
          <div className="text-center space-y-3 my-auto px-3 pointer-events-none">
            <div className="text-6xl drop-shadow">{viewingStory.emoji}</div>
            {viewingStory.arabic && (
              <p className="text-xl font-black text-amber-100">
                <bdi dir="rtl" lang="ar">{viewingStory.arabic}</bdi>
              </p>
            )}
            <h4 className="text-xl font-black leading-snug">{viewingStory.headlineMl}</h4>
            <p className="text-xs font-bold text-white/90 max-w-xs mx-auto">
              {viewingStory.sublineMl}
            </p>
            <p className="text-[10px] font-bold text-white/60 pt-2">
              ← ഇടത് തൊട്ടാൽ മുമ്പത്തേത് · വലത് തൊട്ടാൽ അടുത്തത് →
            </p>
          </div>

          {/* Bottom Positive Emoji Reactions */}
          <div
            className="flex items-center justify-center gap-2 pb-1 relative z-20"
            onClick={(e) => e.stopPropagation()}
          >
            {['👏', '🤲', '🌟', '💯', '👍'].map((em) => (
              <button
                key={em}
                type="button"
                onClick={() => {
                  sound.playPop();
                  onStoriesChange(reactToStory(viewingStory.id, em));
                }}
                className={`w-10 h-10 rounded-full text-lg inline-flex items-center justify-center cursor-pointer transition-transform active:scale-90 ${
                  viewingStory.myReaction === em ? 'bg-white text-slate-900 scale-110' : 'bg-white/20 hover:bg-white/30'
                }`}
              >
                {em}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* PRESET-ONLY STORY COMPOSER (ZERO FREE TEXT!) */}
      {storyComposerOpen && (
        <div
          className="absolute inset-0 z-40 bg-slate-950/65 flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setStoryComposerOpen(false)}
        >
          <div
            className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-white border-2 border-slate-200 shadow-2xl overflow-hidden max-h-[85%] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 bg-emerald-900 text-white flex items-center justify-between">
              <span className="text-xs font-black">✨ പുതിയ സ്റ്റോറി പങ്കുവെക്കാം</span>
              <button
                type="button"
                onClick={() => setStoryComposerOpen(false)}
                className="w-7 h-7 rounded-lg bg-white/15 inline-flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-3 border-b border-slate-200 grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => setStoryComposerTab('achievements')}
                className={`min-h-[36px] rounded-xl text-xs font-black cursor-pointer ${
                  storyComposerTab === 'achievements'
                    ? 'bg-emerald-700 text-white'
                    : 'bg-slate-100 text-slate-700'
                }`}
              >
                🏆 എന്റെ നേട്ടങ്ങൾ
              </button>
              <button
                type="button"
                onClick={() => setStoryComposerTab('emoji')}
                className={`min-h-[36px] rounded-xl text-xs font-black cursor-pointer ${
                  storyComposerTab === 'emoji'
                    ? 'bg-emerald-700 text-white'
                    : 'bg-slate-100 text-slate-700'
                }`}
              >
                🌙 ഇമോജി & ദുആ കാർഡ്
              </button>
            </div>
            <div className="p-3.5 space-y-2 overflow-y-auto">
              {(storyComposerTab === 'achievements'
                ? earnedAchievementCards
                : PRESET_EMOJI_STORIES
              ).map((card) => (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => {
                    sound.playSuccess();
                    const next = postPresetStory({
                      selfUserId,
                      selfDisplayName,
                      selfAvatarId,
                      kind: storyComposerTab === 'achievements' ? 'achievement' : 'emoji_dua',
                      emoji: card.emoji,
                      headlineMl: card.headlineMl,
                      arabic: card.arabic,
                      sublineMl: card.sublineMl,
                      bgGradient: card.bgGradient,
                    });
                    onStoriesChange(next);
                    setStoryComposerOpen(false);
                  }}
                  className="w-full rounded-2xl p-3 text-left text-white flex items-center gap-3 cursor-pointer shadow-xs active:scale-[0.99] transition-transform"
                  style={{ backgroundImage: card.bgGradient }}
                >
                  <span className="text-2xl shrink-0">{card.emoji}</span>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-black">{card.headlineMl}</p>
                    <p className="text-[10px] font-bold text-white/85 truncate">{card.sublineMl}</p>
                  </div>
                  <Send className="w-4 h-4 shrink-0" />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* CREATE NEW CHANNEL / PAGE MODAL */}
      {createChannelOpen && (
        <div
          className="absolute inset-0 z-40 bg-slate-950/65 flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setCreateChannelOpen(false)}
        >
          <div
            className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-white border-2 border-slate-200 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 bg-emerald-900 text-white flex items-center justify-between">
              <span className="text-xs font-black">📢 പുതിയ ചാനൽ / പേജ് തുടങ്ങാം</span>
              <button
                type="button"
                onClick={() => setCreateChannelOpen(false)}
                className="w-7 h-7 rounded-lg bg-white/15 inline-flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setNewChKind('channel')}
                  className={`min-h-[38px] rounded-xl text-xs font-black border-2 cursor-pointer ${
                    newChKind === 'channel'
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-950'
                      : 'border-slate-200 text-slate-700'
                  }`}
                >
                  📢 ചാനൽ
                </button>
                <button
                  type="button"
                  onClick={() => setNewChKind('page')}
                  className={`min-h-[38px] rounded-xl text-xs font-black border-2 cursor-pointer ${
                    newChKind === 'page'
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-950'
                      : 'border-slate-200 text-slate-700'
                  }`}
                >
                  🛡️ ടീം / ഗിൽഡ് പേജ്
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {CHANNEL_ICON_CHOICES.map((ic) => (
                  <button
                    key={ic}
                    type="button"
                    onClick={() => setNewChIcon(ic)}
                    className={`w-9 h-9 rounded-lg text-base border-2 inline-flex items-center justify-center cursor-pointer overflow-hidden ${
                      newChIcon === ic ? 'border-emerald-600 bg-emerald-50' : 'border-slate-200'
                    }`}
                  >
                    <FlexibleIconBadge icon={ic} size={26} />
                  </button>
                ))}
              </div>
              <input
                type="text"
                value={newChName}
                onChange={(e) => setNewChName(e.target.value)}
                placeholder="ചാനലിന്റെ / പേജിന്റെ പേര്..."
                className="w-full min-h-[40px] px-3 rounded-xl border border-slate-300 text-xs font-bold text-slate-900"
              />
              <textarea
                rows={2}
                value={newChDesc}
                onChange={(e) => setNewChDesc(e.target.value)}
                placeholder="ചെറിയ വിവരണം..."
                className="w-full p-2.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-900"
              />
              <button
                type="button"
                onClick={() => {
                  sound.playSuccess();
                  const { channels: next, created } = createMessengerChannel({
                    kind: newChKind,
                    name: newChName,
                    descriptionMl: newChDesc,
                    iconEmoji: newChIcon,
                    ownerDisplayName: selfDisplayName,
                  });
                  onChannelsChange(next);
                  setNewChName('');
                  setNewChDesc('');
                  setCreateChannelOpen(false);
                  setActiveChannelId(created.id);
                }}
                className="w-full min-h-[42px] rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-black cursor-pointer"
              >
                ഉണ്ടാക്കുക
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ==================== 5. GROUPS, GUILD PAGE & DISTRICT/MEKHALA COMMUNITIES PANEL (👥 ഗ്രൂപ്പുകൾ TAB) ====================

export interface GroupsAndCommunitiesPanelProps {
  selfUserId: string;
  selfDisplayName: string;
  selfAvatarId: AvatarEmblemId;
  chatPrefs: ChatPreferences;
  groups: CustomChatGroup[];
  onGroupsChange: (next: CustomChatGroup[]) => void;
  activeGroupId: string | null;
  onSelectGroupId: (id: string | null) => void;
  friendsList: CommunityPeerProfile[];
  onInspectPeer?: (peer: CommunityPeerProfile) => void;
}

export const GroupsAndCommunitiesPanel: React.FC<GroupsAndCommunitiesPanelProps> = ({
  selfUserId,
  selfDisplayName,
  selfAvatarId,
  chatPrefs,
  groups,
  onGroupsChange,
  activeGroupId,
  onSelectGroupId,
  friendsList,
  onInspectPeer,
}) => {
  const [subTab, setSubTab] = useState<'groups' | 'guild_page' | 'communities'>('groups');
  const [expandedDistrictId, setExpandedDistrictId] = useState<string>('dist_thrissur');

  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newIcon, setNewIcon] = useState('wing:sargalaya');
  const [selectedInviteNames, setSelectedInviteNames] = useState<string[]>([]);

  const [groupBottomDrawer, setGroupBottomDrawer] = useState<'none' | 'keyboard' | 'plus' | 'stickers'>('none');
  const [groupViewMode, setGroupViewMode] = useState<'chat' | 'page'>('chat');
  const [groupReplyTo, setGroupReplyTo] = useState<ChatReplyQuotePayload | null>(null);
  const [swipeStartX, setSwipeStartX] = useState<number | null>(null);
  const [groupSettingsOpen, setGroupSettingsOpen] = useState(false);
  const [editGrpName, setEditGrpName] = useState('');
  const [editGrpDesc, setEditGrpDesc] = useState('');
  const [editGrpIcon, setEditGrpIcon] = useState('📚');

  const activeGroup = useMemo(
    () => groups.find((g) => g.id === activeGroupId) || null,
    [groups, activeGroupId]
  );

  const activeStudyCircle = useMemo(() => {
    const st = loadStudyCirclesState();
    return getUserActiveStudyCircle(st, selfUserId);
  }, [selfUserId]);

  const handleInspectContactCard = (card: ChatContactCardPayload) => {
    if (!onInspectPeer) return;
    const peer =
      friendsList.find((f) => f.userId === card.userId) ||
      buildDeterministicPeerFromSummary({
        userId: card.userId,
        displayName: card.displayName,
        avatarEmblemId: card.avatarEmblemId,
      });
    onInspectPeer(peer);
  };

  // Active Group Thread (or Group Page) View
  if (activeGroup) {
    return (
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Group Header */}
        <div className="px-3 py-2 bg-emerald-900 text-white flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                onSelectGroupId(null);
                setGroupBottomDrawer('none');
                setGroupViewMode('chat');
              }}
              className="w-8 h-8 rounded-xl bg-white/15 hover:bg-white/25 inline-flex items-center justify-center cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div className="w-8 h-8 rounded-xl bg-white/15 flex items-center justify-center shrink-0 overflow-hidden">
              <FlexibleIconBadge icon={activeGroup.iconEmoji} size={24} />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-black truncate">{activeGroup.name}</p>
              <p className="text-[10px] font-bold text-emerald-200 truncate">
                {activeGroup.memberCount} അംഗങ്ങൾ
                {activeGroup.districtMl ? ` · ${activeGroup.districtMl}` : ''}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setGroupViewMode((v) => (v === 'chat' ? 'page' : 'chat'));
              }}
              className="px-2 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-[10px] font-black cursor-pointer"
            >
              {groupViewMode === 'chat' ? '🛡️ പേജ്' : '💬 ചാറ്റ്'}
            </button>
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setEditGrpName(activeGroup.name);
                setEditGrpDesc(activeGroup.descriptionMl);
                setEditGrpIcon(activeGroup.iconEmoji);
                setGroupSettingsOpen(true);
              }}
              className="w-8 h-8 rounded-xl bg-white/15 hover:bg-white/25 inline-flex items-center justify-center cursor-pointer"
              aria-label="ഗ്രൂപ്പ് സെറ്റിംഗ്സ്"
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </div>

        {groupViewMode === 'page' ? (
          /* Group / Community Page showing Achievements & Member Roster */
          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50">
            <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-2">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center shrink-0 overflow-hidden">
                  <FlexibleIconBadge icon={activeGroup.iconEmoji} size={36} />
                </div>
                <div>
                  <h4 className="text-sm font-black text-slate-900">{activeGroup.name}</h4>
                  <p className="text-xs font-semibold text-slate-500">{activeGroup.descriptionMl}</p>
                </div>
              </div>
              <div className="pt-2 border-t border-slate-100 space-y-1.5">
                <p className="text-[11px] font-black text-emerald-800">🏆 ഗ്രൂപ്പ് നേട്ടങ്ങൾ</p>
                {activeGroup.achievementsMl.map((ach, i) => (
                  <div
                    key={i}
                    className="rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs font-bold text-emerald-950"
                  >
                    {ach}
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl bg-white border border-slate-200 p-3.5 space-y-2">
              <p className="text-xs font-black text-slate-900">
                👥 പ്രധാന അംഗങ്ങൾ ({activeGroup.memberCount})
              </p>
              <div className="flex flex-wrap gap-1.5">
                {activeGroup.memberNames.map((mn, i) => (
                  <span
                    key={i}
                    className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-800 text-[11px] font-bold"
                  >
                    {mn}
                  </span>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  onGroupsChange(clearCustomGroupMessages(activeGroup.id));
                }}
                className="min-h-[40px] rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-xs font-black text-slate-800 inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>ചാറ്റ് ക്ലിയർ</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  onGroupsChange(leaveCustomChatGroup(activeGroup.id));
                  onSelectGroupId(null);
                }}
                className="min-h-[40px] rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black cursor-pointer"
              >
                ഗ്രൂപ്പ് വിടുക
              </button>
            </div>
          </div>
        ) : (
          /* Group Chat Stream with Wallpaper + Rich Cards + Zero-OS-Keyboard Bottom Bar */
          <>
            <div
              className="flex-1 overflow-y-auto overflow-x-hidden p-3.5 space-y-2.5"
              style={getChatWallpaperStyle(chatPrefs)}
              onClick={() => setGroupBottomDrawer('none')}
            >
              {activeGroup.messages.length === 0 ? (
                <div className="py-10 text-center">
                  <span className="inline-block rounded-2xl bg-white/90 border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600">
                    ചാറ്റ് ക്ലിയർ ചെയ്തു. താഴെ നിന്ന് പുതിയ സന്ദേശം അയക്കാം.
                  </span>
                </div>
              ) : (
                activeGroup.messages.map((m) => (
                  <div
                    key={m.id}
                    className={`flex flex-col w-full min-w-0 ${m.isSelf ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      onPointerDown={(e) => setSwipeStartX(e.clientX)}
                      onPointerUp={(e) => {
                        if (swipeStartX !== null && e.clientX - swipeStartX >= 38) {
                          sound.playPop();
                          setGroupReplyTo({
                            msgId: m.id,
                            senderName: m.senderName,
                            previewMl: (m.arabic ? `${m.arabic} · ` : '') + (m.labelMl || m.actionBadgeMl || 'സന്ദേശം'),
                            presetId: m.presetId || (m.actionKind ? `action_${m.actionKind}` : undefined),
                          });
                          setGroupBottomDrawer('keyboard');
                        }
                        setSwipeStartX(null);
                      }}
                      className={`min-w-0 max-w-[85%] overflow-hidden break-words rounded-2xl px-3 py-2 shadow-2xs space-y-1 select-none ${
                        m.stickerId
                          ? 'bg-transparent shadow-none px-1 py-1'
                          : m.isSelf
                          ? 'bg-[#D9FDD3] text-slate-900 border border-emerald-200'
                          : 'bg-white text-slate-900 border border-slate-200'
                      }`}
                    >
                      {m.replyTo && (
                        <div className="rounded-xl bg-black/5 border-l-4 border-emerald-600 px-2 py-1 text-[10px] min-w-0 overflow-hidden">
                          <p className="font-black text-emerald-900 truncate">{m.replyTo.senderName}</p>
                          <p className="font-semibold text-slate-600 line-clamp-2 break-words">{m.replyTo.previewMl}</p>
                        </div>
                      )}
                      <div className="flex items-center justify-between gap-2">
                        {!m.isSelf ? (
                          <p className="text-[10px] font-black text-emerald-800 truncate">{m.senderName}</p>
                        ) : (
                          <span />
                        )}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            sound.playPop();
                            setGroupReplyTo({
                              msgId: m.id,
                              senderName: m.senderName,
                              previewMl: (m.arabic ? `${m.arabic} · ` : '') + (m.labelMl || m.actionBadgeMl || 'സന്ദേശം'),
                              presetId: m.presetId || (m.actionKind ? `action_${m.actionKind}` : undefined),
                            });
                            setGroupBottomDrawer('keyboard');
                          }}
                          className="text-[9px] font-black text-slate-500 hover:text-emerald-700 shrink-0 cursor-pointer"
                        >
                          ↩️ റിപ്ലൈ
                        </button>
                      </div>
                      {m.actionBadgeMl && !m.stickerId && (
                        <span className="inline-block px-2 py-0.5 rounded-md bg-emerald-700/10 text-emerald-950 text-[10px] font-black">
                          {m.actionBadgeMl}
                        </span>
                      )}
                      {m.arabic && (
                        <p className="text-sm font-black text-emerald-950 text-right break-words">
                          <bdi dir="rtl" lang="ar">{m.arabic}</bdi>
                        </p>
                      )}
                      {!m.stickerId && !m.pollCard && m.labelMl && (
                        <p className="text-xs font-semibold leading-snug break-words">{m.labelMl}</p>
                      )}
                      <RichChatCardRenderer
                        contactCard={m.contactCard}
                        groupLinkCard={m.groupLinkCard}
                        lessonCard={m.lessonCard}
                        pollCard={m.pollCard}
                        paymentCard={m.paymentCard}
                        stickerId={m.stickerId}
                        onInspectContact={handleInspectContactCard}
                        onVotePoll={(optId) =>
                          onGroupsChange(voteOnCustomGroupPoll(activeGroup.id, m.id, optId))
                        }
                      />
                      <p
                        className={`text-[9px] font-bold text-right tabular-nums ${
                          m.stickerId
                            ? 'inline-block px-2 py-0.5 rounded-full bg-white/85 text-slate-600'
                            : 'text-slate-400'
                        }`}
                      >
                        {formatSingleFeedTimestamp(m.sentAt)}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>

            {groupReplyTo && (
              <div className="bg-emerald-50 border-t border-emerald-200 px-3 py-1.5 flex items-center justify-between gap-2 shrink-0">
                <div className="min-w-0 border-l-4 border-emerald-600 pl-2">
                  <p className="text-[10px] font-black text-emerald-900 truncate">
                    ↩️ {groupReplyTo.senderName}-ന് മറുപടി
                  </p>
                  <p className="text-[10px] font-semibold text-slate-600 truncate">
                    {groupReplyTo.previewMl}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setGroupReplyTo(null)}
                  className="w-6 h-6 rounded-lg bg-white border border-slate-200 text-slate-600 inline-flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Zero-OS-Keyboard Group Composer (with WhatsApp-style Sticker Button!) */}
            <div className="bg-white border-t border-slate-200 px-2.5 py-2 flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setGroupBottomDrawer((v) => (v === 'plus' ? 'none' : 'plus'));
                }}
                className={`w-10 h-10 rounded-full inline-flex items-center justify-center shrink-0 cursor-pointer transition-transform ${
                  groupBottomDrawer === 'plus'
                    ? 'bg-slate-900 text-white rotate-45'
                    : 'bg-emerald-100 text-emerald-800'
                }`}
                aria-label="ഗ്രൂപ്പ് ആക്ഷനുകൾ (+)"
              >
                <Plus className="w-5 h-5 stroke-[2.5]" />
              </button>
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setGroupBottomDrawer((v) => (v === 'stickers' ? 'none' : 'stickers'));
                }}
                className={`w-10 h-10 rounded-full inline-flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                  groupBottomDrawer === 'stickers'
                    ? 'bg-amber-500 text-white'
                    : 'bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100'
                }`}
                aria-label="സ്റ്റിക്കറുകൾ"
                title="സ്റ്റിക്കറുകൾ"
              >
                <SmilePlus className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setGroupBottomDrawer((v) => (v === 'keyboard' ? 'none' : 'keyboard'));
                }}
                className="flex-1 min-w-0 min-h-[40px] px-3.5 rounded-full bg-slate-100 hover:bg-slate-200 border border-slate-300 text-left flex items-center justify-between gap-2 cursor-pointer"
              >
                <span className="text-xs font-bold text-slate-600 truncate">
                  സന്ദേശം തിരഞ്ഞെടുക്കാൻ തൊടുക...
                </span>
                <Keyboard className="w-4 h-4 text-slate-500 shrink-0" />
              </button>
            </div>

            {groupBottomDrawer === 'keyboard' && (
              <SafeChatPhraseKeyboard
                mode="study_group"
                lastIncomingPresetId={groupReplyTo?.presetId}
                replyToBanner={
                  groupReplyTo
                    ? {
                        senderName: groupReplyTo.senderName,
                        previewMl: groupReplyTo.previewMl,
                        onCancel: () => setGroupReplyTo(null),
                      }
                    : undefined
                }
                headerLabelMl="ഗ്രൂപ്പ് സുരക്ഷിത കീബോർഡ്"
                onClose={() => setGroupBottomDrawer('none')}
                onSelectPhrase={(item) => {
                  sound.playPop();
                  onGroupsChange(
                    sendCustomGroupMessage(activeGroup.id, {
                      senderUserId: selfUserId,
                      senderName: selfDisplayName,
                      senderAvatarId: selfAvatarId,
                      isSelf: true,
                      presetId: item.id,
                      arabic: item.arabicScript,
                      labelMl: item.labelMl,
                      replyTo: groupReplyTo || undefined,
                    })
                  );
                  setGroupReplyTo(null);
                }}
              />
            )}

            {groupBottomDrawer === 'stickers' && (
              <QuickStickerPickerDrawer
                onClose={() => setGroupBottomDrawer('none')}
                onSelectSticker={(stk) => {
                  sound.playPop();
                  onGroupsChange(
                    sendCustomGroupMessage(activeGroup.id, {
                      senderUserId: selfUserId,
                      senderName: selfDisplayName,
                      senderAvatarId: selfAvatarId,
                      isSelf: true,
                      labelMl: stk.titleMl,
                      actionKind: 'sticker',
                      actionBadgeMl: '🎨 സ്റ്റിക്കർ',
                      stickerId: stk.id,
                    })
                  );
                  setGroupBottomDrawer('none');
                }}
              />
            )}

            {groupBottomDrawer === 'plus' && (
              <div className="bg-white border-t-2 border-slate-200 p-3 space-y-2.5 max-h-60 overflow-y-auto shrink-0">
                <p className="text-xs font-black text-slate-900">
                  ഗ്രൂപ്പിലേക്ക് പോൾ / വോട്ടിംഗ് അയക്കാം
                </p>
                {/* Quick Polls */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {CHAT_POLL_TEMPLATES.map((tpl) => (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => {
                        sound.playPop();
                        onGroupsChange(
                          sendCustomGroupMessage(activeGroup.id, {
                            senderUserId: selfUserId,
                            senderName: selfDisplayName,
                            senderAvatarId: selfAvatarId,
                            isSelf: true,
                            labelMl: tpl.questionMl,
                            actionKind: 'chat_poll',
                            actionBadgeMl: '📊 ഗ്രൂപ്പ് പോൾ',
                            pollCard: {
                              questionMl: tpl.questionMl,
                              options: tpl.options.map((o) => ({ ...o, votes: 1 })),
                            },
                          })
                        );
                        setGroupBottomDrawer('none');
                      }}
                      className="rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-3 py-2 text-left text-[11px] font-black text-emerald-950 cursor-pointer"
                    >
                      📊 പോൾ: {tpl.questionMl}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </>
        )}

        {/* Group Settings Modal */}
        {groupSettingsOpen && (
          <div
            className="absolute inset-0 z-40 bg-slate-950/60 flex items-end sm:items-center justify-center p-0 sm:p-4"
            onClick={() => setGroupSettingsOpen(false)}
          >
            <div
              className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-white border-2 border-slate-200 shadow-2xl overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-4 py-3 bg-slate-900 text-white flex items-center justify-between">
                <span className="text-xs font-black">⚙️ ഗ്രൂപ്പ് സെറ്റിംഗ്സ്</span>
                <button
                  type="button"
                  onClick={() => setGroupSettingsOpen(false)}
                  className="w-7 h-7 rounded-lg bg-white/15 inline-flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-4 space-y-3">
                <div className="flex flex-wrap gap-1.5">
                  {CHANNEL_ICON_CHOICES.map((ic) => (
                    <button
                      key={ic}
                      type="button"
                      onClick={() => setEditGrpIcon(ic)}
                      className={`w-9 h-9 rounded-lg text-base border-2 inline-flex items-center justify-center cursor-pointer overflow-hidden ${
                        editGrpIcon === ic ? 'border-emerald-600 bg-emerald-50' : 'border-slate-200'
                      }`}
                    >
                      <FlexibleIconBadge icon={ic} size={26} />
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  value={editGrpName}
                  onChange={(e) => setEditGrpName(e.target.value)}
                  className="w-full min-h-[40px] px-3 rounded-xl border border-slate-300 text-xs font-bold text-slate-900"
                />
                <textarea
                  rows={2}
                  value={editGrpDesc}
                  onChange={(e) => setEditGrpDesc(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-900"
                />
                <button
                  type="button"
                  onClick={() => {
                    sound.playSuccess();
                    onGroupsChange(
                      updateCustomChatGroupSettings(activeGroup.id, {
                        name: editGrpName,
                        descriptionMl: editGrpDesc,
                        iconEmoji: editGrpIcon,
                      })
                    );
                    setGroupSettingsOpen(false);
                  }}
                  className="w-full min-h-[42px] rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-black cursor-pointer"
                >
                  സേവ് ചെയ്യുക
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col overflow-hidden bg-slate-50">
      {/* 3 Sub-Tabs: Chat Groups | Guild/Clan Page | District & Mekhala Communities */}
      <div className="p-2.5 bg-white border-b border-slate-200 grid grid-cols-3 gap-1.5 shrink-0">
        {(
          [
            { id: 'groups' as const, label: '💬 ചാറ്റ് ഗ്രൂപ്പ്' },
            { id: 'guild_page' as const, label: '🛡️ ഗിൽഡ് പേജ്' },
            { id: 'communities' as const, label: '📍 കമ്മ്യൂണിറ്റി' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              sound.playClick();
              setSubTab(t.id);
            }}
            className={`min-h-[36px] rounded-xl text-[11px] font-black cursor-pointer transition-colors ${
              subTab === t.id
                ? 'bg-emerald-700 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-emerald-50'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
        {/* SUB-TAB 1: WHATSAPP-STYLE CUSTOM CHAT GROUPS */}
        {subTab === 'groups' && (
          <>
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-black text-slate-900">
                എന്റെ ചാറ്റ് ഗ്രൂപ്പുകൾ ({groups.filter((g) => g.joined).length})
              </p>
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setCreateOpen(true);
                }}
                className="px-3 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-black inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>പുതിയ ഗ്രൂപ്പ്</span>
              </button>
            </div>

            {groups.map((grp) => {
              const lastMsg = grp.messages[grp.messages.length - 1];
              return (
                <button
                  key={grp.id}
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    onSelectGroupId(grp.id);
                  }}
                  className="w-full rounded-2xl bg-white border border-slate-200 hover:border-emerald-300 p-3 flex items-center gap-3 text-left cursor-pointer"
                >
                  <div className="w-11 h-11 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-xl shrink-0 overflow-hidden">
                    <FlexibleIconBadge icon={grp.iconEmoji} size={34} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-black text-slate-900 truncate">{grp.name}</p>
                      <span className="text-[10px] font-bold text-slate-400 shrink-0">
                        {grp.memberCount} അംഗങ്ങൾ
                      </span>
                    </div>
                    <p className="text-[11px] font-semibold text-slate-500 truncate mt-0.5">
                      {lastMsg
                        ? `${lastMsg.senderName}: ${lastMsg.labelMl}`
                        : grp.descriptionMl}
                    </p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                </button>
              );
            })}
          </>
        )}

        {/* SUB-TAB 2: COMPETITIVE GUILD / CLAN PAGE */}
        {subTab === 'guild_page' && (
          <div className="space-y-3">
            <div className="rounded-2xl bg-gradient-to-br from-emerald-900 via-emerald-800 to-teal-800 text-white p-4 space-y-2">
              <div className="flex items-center gap-2">
                <Shield className="w-5 h-5 text-amber-300 shrink-0" />
                <h4 className="text-sm font-black">
                  {activeStudyCircle ? activeStudyCircle.name : 'ഗിൽഡ് / ക്ലാൻ പേജ് (Study Circle)'}
                </h4>
              </div>
              <p className="text-[11px] font-semibold text-emerald-100 leading-relaxed">
                ഗിൽഡ് / ക്ലാൻ എന്നത് പ്രതിവാര ലക്ഷ്യങ്ങളും മത്സര പോയിന്റുകളും നേടുന്ന നിങ്ങളുടെ ഔദ്യോഗിക ടീം ആണ്. സാധാരണ ചാറ്റ് ഗ്രൂപ്പുകൾ പോലെ എത്ര വേണമെങ്കിലും ചാറ്റ് ഗ്രൂപ്പുകൾ ഉണ്ടാക്കാം, എന്നാൽ ഗിൽഡ് നിങ്ങളുടെ പ്രധാന ടീം പേജ് ആയി പ്രവർത്തിക്കും.
              </p>
              {activeStudyCircle ? (
                <div className="grid grid-cols-3 gap-2 pt-1">
                  <div className="rounded-xl bg-white/10 p-2 text-center">
                    <p className="text-base font-black">{activeStudyCircle.members.length}</p>
                    <p className="text-[10px] font-bold text-emerald-200">അംഗങ്ങൾ</p>
                  </div>
                  <div className="rounded-xl bg-white/10 p-2 text-center">
                    <p className="text-base font-black">
                      {activeStudyCircle.weeklyGoal?.completedLessons ?? activeStudyCircle.weeklyPoints}
                    </p>
                    <p className="text-[10px] font-bold text-emerald-200">ആഴ്ച നേട്ടം</p>
                  </div>
                  <div className="rounded-xl bg-white/10 p-2 text-center">
                    <p className="text-base font-black">
                      {activeStudyCircle.weeklyGoal?.targetLessons ?? 10}
                    </p>
                    <p className="text-[10px] font-bold text-emerald-200">ലക്ഷ്യം</p>
                  </div>
                </div>
              ) : (
                <p className="text-xs font-bold text-amber-200 pt-1">
                  ഇതുവരെ ഒരു ഗിൽഡിൽ ചേർന്നിട്ടില്ല — പഠന കൂട്ടായ്മ (Study Circle) വിഭാഗത്തിൽ നിന്ന് ചേരാം.
                </p>
              )}
            </div>

            {activeStudyCircle && (
              <div className="rounded-2xl bg-white border border-slate-200 p-3.5 space-y-2">
                <p className="text-xs font-black text-slate-900">🏆 ഗിൽഡ് അംഗങ്ങളും നേട്ടങ്ങളും</p>
                <div className="space-y-1.5">
                  {activeStudyCircle.members.slice(0, 8).map((m) => (
                    <div
                      key={m.userId}
                      className="rounded-xl bg-slate-50 border border-slate-200 px-3 py-2 flex items-center justify-between gap-2"
                    >
                      <span className="text-xs font-black text-slate-900 truncate">{m.displayName}</span>
                      <span className="text-[10px] font-black text-emerald-700 shrink-0">
                        {m.completedLessons} പാഠം · {m.role === 'leader' ? 'ലീഡർ' : 'അംഗം'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* SUB-TAB 3: KERALA DISTRICT & MEKHALA COMMUNITIES */}
        {subTab === 'communities' && (
          <div className="space-y-2.5">
            <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-3 text-[11px] font-bold text-emerald-950">
              📍 കേരളത്തിലെ ഓരോ ജില്ലയും അതിന് കീഴിലുള്ള മേഖലകളും പ്രത്യേക കമ്മ്യൂണിറ്റികളായി ക്രമീകരിച്ചിരിക്കുന്നു. നിങ്ങളുടെ ജില്ലയും മേഖലയും തിരഞ്ഞെടുത്ത് ചേരാം!
            </div>

            {KERALA_DISTRICT_COMMUNITIES.map((dist) => {
              const expanded = expandedDistrictId === dist.id;
              return (
                <div
                  key={dist.id}
                  className="rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-2xs"
                >
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setExpandedDistrictId(expanded ? '' : dist.id);
                    }}
                    className={`w-full px-3.5 py-3 bg-gradient-to-r ${dist.accentCls} text-white flex items-center justify-between gap-2 cursor-pointer`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <MapPin className="w-4 h-4 shrink-0 text-amber-200" />
                      <div className="text-left min-w-0">
                        <p className="text-xs font-black truncate">
                          {dist.districtMl} ജില്ലാ കമ്മ്യൂണിറ്റി
                        </p>
                        <p className="text-[10px] font-bold text-white/85">
                          {dist.mekhalas.length} മേഖലകൾ · {dist.totalMembers} അംഗങ്ങൾ
                        </p>
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded-lg bg-white/20 text-[10px] font-black shrink-0">
                      {expanded ? 'അടയ്ക്കുക' : 'മേഖലകൾ കാണുക'}
                    </span>
                  </button>

                  {expanded && (
                    <div className="p-2.5 space-y-1.5 bg-slate-50">
                      {dist.mekhalas.map((mk) => (
                        <div
                          key={mk.id}
                          className="rounded-xl bg-white border border-slate-200 px-3 py-2 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-black text-slate-900 truncate">
                              {mk.mekhalaMl}
                            </p>
                            <p className="text-[10px] font-semibold text-slate-500 truncate">
                              {mk.activeNoticeMl} · {mk.memberCount} അംഗങ്ങൾ
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              sound.playSuccess();
                              const { groups: next, group } = joinOrOpenCommunityGroup({
                                communityGroupId: mk.id,
                                name: `${dist.districtMl} — ${mk.mekhalaMl}`,
                                districtMl: dist.districtMl,
                                mekhalaMl: mk.mekhalaMl,
                                memberCount: mk.memberCount,
                                selfDisplayName,
                              });
                              onGroupsChange(next);
                              onSelectGroupId(group.id);
                            }}
                            className="px-2.5 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-[10px] font-black shrink-0 cursor-pointer"
                          >
                            ചേരുക / ചാറ്റ്
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* CREATE NEW WHATSAPP-STYLE CHAT GROUP MODAL */}
      {createOpen && (
        <div
          className="absolute inset-0 z-40 bg-slate-950/65 flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setCreateOpen(false)}
        >
          <div
            className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-white border-2 border-slate-200 shadow-2xl overflow-hidden max-h-[85%] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 bg-emerald-900 text-white flex items-center justify-between">
              <span className="text-xs font-black">👥 പുതിയ ചാറ്റ് ഗ്രൂപ്പ് ഉണ്ടാക്കുക</span>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="w-7 h-7 rounded-lg bg-white/15 inline-flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 space-y-3 overflow-y-auto">
              <div className="flex flex-wrap gap-1.5">
                {CHANNEL_ICON_CHOICES.map((ic) => (
                  <button
                    key={ic}
                    type="button"
                    onClick={() => setNewIcon(ic)}
                    className={`w-9 h-9 rounded-lg text-base border-2 inline-flex items-center justify-center cursor-pointer overflow-hidden ${
                      newIcon === ic ? 'border-emerald-600 bg-emerald-50' : 'border-slate-200'
                    }`}
                  >
                    <FlexibleIconBadge icon={ic} size={26} />
                  </button>
                ))}
              </div>
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="ഗ്രൂപ്പിന്റെ പേര്..."
                className="w-full min-h-[40px] px-3 rounded-xl border border-slate-300 text-xs font-bold text-slate-900"
              />
              <textarea
                rows={2}
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                placeholder="ഗ്രൂപ്പ് വിവരണം..."
                className="w-full p-2.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-900"
              />
              {friendsList.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-[11px] font-black text-slate-700 flex items-center gap-1">
                    <UserPlus className="w-3.5 h-3.5 text-emerald-700" />
                    <span>സുഹൃത്തുക്കളെ ചേർക്കാം ({selectedInviteNames.length})</span>
                  </p>
                  <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
                    {friendsList.map((f) => {
                      const picked = selectedInviteNames.includes(f.displayName);
                      return (
                        <button
                          key={f.userId}
                          type="button"
                          onClick={() => {
                            sound.playClick();
                            setSelectedInviteNames((prev) =>
                              picked
                                ? prev.filter((x) => x !== f.displayName)
                                : [...prev, f.displayName]
                            );
                          }}
                          className={`px-2.5 py-1 rounded-full text-[10px] font-black border cursor-pointer ${
                            picked
                              ? 'bg-emerald-700 text-white border-emerald-700'
                              : 'bg-slate-50 text-slate-700 border-slate-300'
                          }`}
                        >
                          {picked ? '✓ ' : '+ '}
                          {f.displayName}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
              <button
                type="button"
                onClick={() => {
                  sound.playSuccess();
                  const { groups: next, created } = createCustomChatGroup({
                    name: newName,
                    descriptionMl: newDesc,
                    iconEmoji: newIcon,
                    selfUserId,
                    selfDisplayName,
                    invitedMemberNames: selectedInviteNames,
                  });
                  onGroupsChange(next);
                  setNewName('');
                  setNewDesc('');
                  setSelectedInviteNames([]);
                  setCreateOpen(false);
                  onSelectGroupId(created.id);
                }}
                className="w-full min-h-[42px] rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-black cursor-pointer"
              >
                ഗ്രൂപ്പ് തുടങ്ങുക
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
