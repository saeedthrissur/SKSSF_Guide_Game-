import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  BookOpen,
  Check,
  CheckCheck,
  ChevronDown,
  ChevronRight,
  Coins,
  Copy,
  Forward,
  Gem,
  Info,
  Keyboard,
  Landmark,
  Lock,
  MapPin,
  Megaphone,
  Palette,
  Pause,
  Play,
  Plus,
  Search,
  Send,
  Settings,
  SmilePlus,
  Sparkles,
  Star,
  Trash2,
  User,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  addStickerPackToChat,
  CHAT_POLL_TEMPLATES,
  createCustomChatGroup,
  createMessengerChannel,
  deleteCustomGroupMessagesByIds,
  deleteCustomUserSticker,
  findGameStickerById,
  GAME_STICKER_PACKS,
  isGroupAdminByUserId,
  joinOrOpenCommunityGroup,
  KERALA_DISTRICT_COMMUNITIES,
  leaveCustomChatGroup,
  loadCustomUserStickers,
  loadEnabledStickerPackIds,
  markStoryViewed,
  postPresetStory,
  PRESET_EMOJI_STORIES,
  publishPresetChannelPost,
  reactToStory,
  removeStickerPackFromChat,
  saveCustomUserSticker,
  sendCustomGroupMessage,
  STICKER_PACKS_UPDATED_EVENT,
  toggleFollowChannel,
  toggleStarCustomGroupMessagesByIds,
  updateChannelSettings,
  updateCustomChatGroupSettings,
  voteChannelPoll,
  voteOnCustomGroupPoll,
  clearCustomGroupMessages,
  type CustomChatGroup,
  type CustomGroupMessage,
  type GameStickerItem,
  type MessengerChannel,
  type MessengerStory,
} from './messengerEcosystemStore';
import { ForwardMessagesSheet } from '../chat/ForwardMessagesSheet';
import {
  getChatWallpaperStyle,
  INSTAGRAM_GRADIENTS,
  SIGNAL_SOLID_COLORS,
  type ChatPreferences,
  type ChatWallpaperMode,
} from '../chat/chatPreferencesStore';
import type { SafeChatQuickMessage } from '../../data/islamicChatKeyboardData';
import type { ChatChannelCardPayload, ChatContactCardPayload, ChatDoubtCardPayload, ChatGroupLinkCardPayload, ChatLessonCardPayload, ChatPaymentCardPayload, ChatPollCardPayload, ChatProfileActionCardPayload, ChatReplyQuotePayload } from '../chat/curatedChatStore';
import {
  getUserActiveStudyCircle,
  loadStudyCirclesState,
} from '../study-circles/studyCirclesStore';
import {
  buildDeterministicPeerFromSummary,
  type CommunityPeerProfile,
} from '../../utils/communityPeersEngine';
import {
  ProfileAvatarBadge,
  type AvatarEmblemId,
} from '../../utils/profileAvatar';
import {
  AnimatedBloomingFlowerSvg,
  AnimatedMashaAllahSvg,
  AnimatedSamasthaFlagSvg,
  AnimatedSkssfFlagSvg,
  AnimatedSkssfFlagTiltedSvg,
  AnimatedSpinningStarSvg,
  CrossedOrgFlagsSvg,
  FlexibleIconBadge,
  SKSSF_SUB_WINGS,
  SkssfSubWingEmblemSvg,
  StaticOriginalFlagSvg,
} from '../../utils/skssfSubWings';
import { formatSingleFeedTimestamp } from '../../utils/malayalamDate';
import { sound } from '../../audio/ui-sfx/sound';
import { SafeChatPhraseKeyboard } from '../chat/SafeChatKeyboard';
import { GoldCoinSvg, SilverCoinSvg } from '../../ui/artwork/CurrencyIcons';
import { ProceduralAvatarStudio, StudioAvatarSvg } from '../../profile/avatar/GeometricAvatar';
import { StickerPeelIcon } from '../../utils/svgPngExport';
import {
  getSafeModeratedDisplayName,
  loadSafetyModerationState,
  SAFETY_MODERATION_UPDATED_EVENT,
  shouldHideUserFromEcosystem,
} from '../friends/safetyModerationStore';

// ==================== 1. ORGANIC & ANIMATED ANICONIC GAME STICKER RENDERER ====================

export const GameStickerGraphic: React.FC<{
  sticker: GameStickerItem;
  compact?: boolean;
}> = ({ sticker, compact = false }) => {
  const sizePx = compact ? 52 : 84;

  // 0) Unified Graphic Studio Custom Sticker (all 15 geometric shapes & 104 symbols)
  if (sticker.shape === 'studio_graphic' && sticker.studioAvatarId) {
    return (
      <div
        className={`relative inline-flex flex-col items-center justify-center select-none ${
          compact ? 'px-1 py-1 min-w-[76px]' : 'px-2 py-1.5 min-w-[116px]'
        }`}
      >
        <div
          className={`drop-shadow-md overflow-hidden ${
            compact ? 'w-14 h-14' : 'w-24 h-24'
          }`}
        >
          <StudioAvatarSvg avatarId={sticker.studioAvatarId} className="w-full h-full" />
        </div>
        {sticker.titleMl && (
          <span
            className={`mt-1 px-2.5 py-0.5 rounded-full bg-emerald-900 text-amber-200 border border-amber-300/40 shadow-xs font-black text-center leading-tight ${
              compact ? 'text-[9px] max-w-[84px] truncate' : 'text-[11px]'
            }`}
          >
            {sticker.titleMl}
          </span>
        )}
      </div>
    );
  }

  // 1) Original Flag & Animated SVG Stickers (Waving, Tilted, Crossed Twin, Static + Flower/Star/Masha Allah)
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
          {sticker.animatedKind === 'skssf_flag_tilted' && <AnimatedSkssfFlagTiltedSvg size={sizePx} />}
          {sticker.animatedKind === 'crossed_flags_animated' && <CrossedOrgFlagsSvg size={sizePx} animated />}
          {sticker.animatedKind === 'crossed_flags_static' && <CrossedOrgFlagsSvg size={sizePx} animated={false} />}
          {sticker.animatedKind === 'skssf_flag_static' && <StaticOriginalFlagSvg org="skssf" size={sizePx} />}
          {sticker.animatedKind === 'samastha_flag_static' && <StaticOriginalFlagSvg org="samastha" size={sizePx} />}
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

// ==================== 1B. QUICK STICKER PICKER DRAWER + UNIFIED GRAPHIC STUDIO + PACK MANAGER ====================

export const QuickStickerPickerDrawer: React.FC<{
  onSelectSticker: (sticker: GameStickerItem) => void;
  onClose?: () => void;
  embedded?: boolean;
}> = ({ onSelectSticker, onClose, embedded = false }) => {
  const [enabledPackIds, setEnabledPackIds] = useState<string[]>(() => loadEnabledStickerPackIds());
  const [activePackId, setActivePackId] = useState<string>(() => {
    const enabled = loadEnabledStickerPackIds();
    return enabled[0] || 'pack_manager';
  });
  const [customStickers, setCustomStickers] = useState<GameStickerItem[]>(() => loadCustomUserStickers());
  const [studioDraftId, setStudioDraftId] = useState<string>('studio:v1:0:0:0:0');

  useEffect(() => {
    const sync = () => setEnabledPackIds(loadEnabledStickerPackIds());
    window.addEventListener(STICKER_PACKS_UPDATED_EVENT, sync);
    return () => window.removeEventListener(STICKER_PACKS_UPDATED_EVENT, sync);
  }, []);

  const enabledPacks = useMemo(
    () => GAME_STICKER_PACKS.filter((p) => enabledPackIds.includes(p.id)),
    [enabledPackIds]
  );

  const activePack = enabledPacks.find((p) => p.id === activePackId);

  return (
    <div
      className={
        embedded
          ? 'space-y-2.5'
          : 'bg-white border-t-2 border-slate-200 flex flex-col max-h-[58vh] shrink-0 overflow-hidden'
      }
    >
      {/* Top Pack Tabs */}
      <div className="px-2.5 py-2 bg-slate-50 border-b border-slate-200 flex items-center gap-1.5 overflow-x-auto shrink-0">
        {enabledPacks.map((pack) => (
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
          <span>സ്റ്റുഡിയോ</span>
        </button>
        <button
          type="button"
          onClick={() => {
            sound.playClick();
            setActivePackId('pack_manager');
          }}
          className={`px-2.5 py-1.5 rounded-full text-[11px] font-black whitespace-nowrap inline-flex items-center gap-1 cursor-pointer ${
            activePackId === 'pack_manager'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'bg-white border border-slate-300 text-slate-800 hover:bg-slate-100'
          }`}
        >
          <span>📦 പാക്കുകൾ</span>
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
          <div className="space-y-2.5">
            <ProceduralAvatarStudio
              currentAvatarId={studioDraftId}
              mode="sticker"
              initialName="അസ്സലാമു അലൈക്കും"
              onSelectAvatar={(id) => setStudioDraftId(id)}
              onSaveStudioGraphic={({ studioId, nameMl }) => {
                const { list, created } = saveCustomUserSticker({
                  titleMl: nameMl,
                  badgeEmoji: '✨',
                  studioAvatarId: studioId,
                  bgGradient: 'linear-gradient(135deg, #065F46 0%, #0D9488 100%)',
                  borderHex: '#6EE7B7',
                  accentTextCls: 'text-white',
                  shape: 'studio_graphic',
                });
                setCustomStickers(list);
                setActivePackId('custom_mine');
                onSelectSticker(created);
              }}
            />
          </div>
        ) : activePackId === 'pack_manager' ? (
          <div className="space-y-2">
            <p className="text-[11px] font-black text-slate-800">
              📦 എന്റെ ചാറ്റിലേക്ക് സ്റ്റിക്കർ പാക്കുകൾ ചേർക്കാം / ഒഴിവാക്കാം
            </p>
            <div className="space-y-2">
              {GAME_STICKER_PACKS.map((pack) => {
                const added = enabledPackIds.includes(pack.id);
                return (
                  <div
                    key={pack.id}
                    className="rounded-2xl border border-slate-200 bg-slate-50 p-2.5 flex items-center justify-between gap-2.5"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-9 h-9 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-lg shrink-0">
                        {pack.coverEmoji}
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-black text-slate-900 truncate">{pack.nameMl}</p>
                        <p className="text-[10px] font-semibold text-slate-500 truncate">
                          {pack.stickers.length} സ്റ്റിക്കറുകൾ · {pack.descMl}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        sound.playPop();
                        if (added) {
                          const next = removeStickerPackFromChat(pack.id);
                          setEnabledPackIds(next);
                        } else {
                          const next = addStickerPackToChat(pack.id);
                          setEnabledPackIds(next);
                        }
                      }}
                      className={`px-2.5 py-1.5 rounded-xl text-[10px] font-black shrink-0 cursor-pointer transition-colors ${
                        added
                          ? 'bg-rose-100 hover:bg-rose-200 text-rose-800 border border-rose-200'
                          : 'bg-emerald-700 hover:bg-emerald-800 text-white'
                      }`}
                    >
                      {added ? 'ഒഴിവാക്കുക' : '+ ചാറ്റിലേക്ക് ചേർക്കുക'}
                    </button>
                  </div>
                );
              })}
            </div>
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
                + സ്റ്റുഡിയോയിൽ സ്റ്റിക്കർ ഉണ്ടാക്കാം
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
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-black text-slate-700 truncate">
                {activePack.coverEmoji} {activePack.nameMl} ({activePack.stickers.length})
              </p>
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  const next = removeStickerPackFromChat(activePack.id);
                  setEnabledPackIds(next);
                  setActivePackId(next[0] || 'pack_manager');
                }}
                className="px-2 py-0.5 rounded-lg bg-slate-100 hover:bg-rose-50 text-[10px] font-bold text-slate-600 hover:text-rose-700 shrink-0 cursor-pointer"
              >
                ചാറ്റിൽ നിന്ന് ഒഴിവാക്കുക
              </button>
            </div>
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
        ) : (
          <div className="rounded-2xl bg-slate-50 border border-dashed border-slate-300 p-5 text-center space-y-2">
            <p className="text-xs font-black text-slate-700">
              നിലവിൽ സ്റ്റിക്കർ പാക്കുകളൊന്നും ചാറ്റിൽ ചേർത്തിട്ടില്ല.
            </p>
            <button
              type="button"
              onClick={() => setActivePackId('pack_manager')}
              className="px-3.5 py-2 rounded-xl bg-emerald-700 text-white text-xs font-black cursor-pointer"
            >
              📦 പാക്കുകൾ ചേർക്കാം
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

// ==================== 1C. COLLAPSIBLE STICKER PACKS ACCORDION + ADD/REMOVE MANAGER (FOR SETTINGS) ====================

export const StickerPacksAccordionList: React.FC = () => {
  const [expandedPackId, setExpandedPackId] = useState<string | null>(null);
  const [enabledPackIds, setEnabledPackIds] = useState<string[]>(() => loadEnabledStickerPackIds());

  useEffect(() => {
    const sync = () => setEnabledPackIds(loadEnabledStickerPackIds());
    window.addEventListener(STICKER_PACKS_UPDATED_EVENT, sync);
    return () => window.removeEventListener(STICKER_PACKS_UPDATED_EVENT, sync);
  }, []);

  return (
    <div className="space-y-1.5">
      {GAME_STICKER_PACKS.map((pack) => {
        const cover = pack.stickers.find((s) => s.id === pack.coverStickerId) || pack.stickers[0];
        const expanded = expandedPackId === pack.id;
        const isAdded = enabledPackIds.includes(pack.id);
        return (
          <div key={pack.id} className="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <div className="px-3 py-2 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setExpandedPackId(expanded ? null : pack.id);
                }}
                className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer"
              >
                <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-lg shrink-0 overflow-hidden">
                  {cover?.wingId ? (
                    <SkssfSubWingEmblemSvg wingId={cover.wingId} size={28} />
                  ) : cover?.animatedKind === 'crossed_flags_animated' ? (
                    <CrossedOrgFlagsSvg size={28} animated={false} />
                  ) : cover?.animatedKind === 'skssf_flag' ? (
                    <AnimatedSkssfFlagSvg size={28} />
                  ) : (
                    <span>{pack.coverEmoji}</span>
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-black text-slate-900 truncate">{pack.nameMl}</p>
                  <p className="text-[10px] font-semibold text-slate-500 truncate">
                    {pack.stickers.length} സ്റ്റിക്കറുകൾ · {isAdded ? 'ചാറ്റിൽ ചേർത്തു ✓' : 'ചേർത്തിട്ടില്ല'}
                  </p>
                </div>
              </button>
              <button
                type="button"
                onClick={() => {
                  sound.playPop();
                  setEnabledPackIds(
                    isAdded ? removeStickerPackFromChat(pack.id) : addStickerPackToChat(pack.id)
                  );
                }}
                className={`px-2 py-1 rounded-lg text-[10px] font-black shrink-0 cursor-pointer ${
                  isAdded
                    ? 'bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200'
                    : 'bg-emerald-700 hover:bg-emerald-800 text-white'
                }`}
              >
                {isAdded ? 'ഒഴിവാക്കുക' : '+ ചേർക്കുക'}
              </button>
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setExpandedPackId(expanded ? null : pack.id);
                }}
                aria-label="സ്റ്റിക്കറുകൾ കാണുക"
                className="p-1 text-slate-400 hover:text-slate-700 shrink-0 cursor-pointer"
              >
                <ChevronDown
                  className={`w-4 h-4 transition-transform ${expanded ? 'rotate-180' : ''}`}
                />
              </button>
            </div>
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
  onAnswerDoubtOption?: (optionIdx: number, optionTextMl: string) => void;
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
  onAnswerDoubtOption,
}) => {
  const sticker = stickerId ? findGameStickerById(stickerId) : undefined;
  const [selectedDoubtOptionIdx, setSelectedDoubtOptionIdx] = useState<number | null>(null);

  return (
    <div className="space-y-1.5" onClick={(e) => e.stopPropagation()}>
      {/* STICKER CARD */}
      {sticker && (
        <div className="py-0.5">
          <GameStickerGraphic sticker={sticker} />
        </div>
      )}

      {/* GROUNDED LESSON DOUBT QUESTION CARD (INTERACTIVE ANSWER SELECTION!) */}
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
              {doubtCard.optionsMl.map((opt, idx) => {
                const picked = selectedDoubtOptionIdx === idx;
                const letter = ['A', 'B', 'C', 'D'][idx] || String(idx + 1);
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      sound.playPop();
                      setSelectedDoubtOptionIdx(idx);
                      onAnswerDoubtOption?.(idx, opt);
                    }}
                    className={`w-full text-left rounded-lg border px-2 py-1.5 text-[10px] font-bold flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                      picked
                        ? 'bg-emerald-100 border-emerald-500 text-emerald-950'
                        : 'bg-slate-50 hover:bg-teal-50 border-slate-200 hover:border-teal-400 text-slate-800'
                    }`}
                  >
                    <span className="break-words">
                      <span className="font-black text-teal-800">{letter}.</span> {opt}
                    </span>
                    {picked ? (
                      <span className="px-1.5 py-0.5 rounded-md bg-emerald-600 text-white text-[8px] font-black shrink-0">
                        തിരഞ്ഞെടുത്തു ✓
                      </span>
                    ) : onAnswerDoubtOption ? (
                      <span className="text-[9px] font-black text-teal-700 shrink-0">
                        ഉത്തരം
                      </span>
                    ) : null}
                  </button>
                );
              })}
              {onAnswerDoubtOption && selectedDoubtOptionIdx === null && (
                <p className="text-[9px] font-bold text-teal-700 pt-0.5">
                  👆 ശരിയായ ഉത്തരത്തിൽ തൊട്ടാൽ മറുപടിയായി അയക്കാം
                </p>
              )}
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
                🪪 കോൺടാക്ട് കാർഡ്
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

      {/* GROUP / STUDY CIRCLE LINK CARD */}
      {groupLinkCard && (
        <div className="rounded-2xl bg-white text-slate-900 border border-emerald-200 shadow-xs p-2.5 space-y-2 min-w-[210px]">
          <div className="flex items-start gap-2">
            <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
              {groupLinkCard.kind === 'guild' ? (
                <Landmark className="w-4 h-4" />
              ) : (
                <Users className="w-4 h-4" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[9px] font-black text-emerald-700">
                {groupLinkCard.kind === 'guild'
                  ? '🏛️ പഠന കൂട്ടായ്മ ലിങ്ക്'
                  : groupLinkCard.kind === 'community'
                  ? '📍 കമ്മ്യൂണിറ്റി ലിങ്ക്'
                  : '💬 ഗ്രൂപ്പ് ക്ഷണ കാർഡ്'}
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
  '⭐',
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
  const [safetyState, setSafetyState] = useState(() => loadSafetyModerationState());
  useEffect(() => {
    const syncSafety = () => setSafetyState(loadSafetyModerationState());
    window.addEventListener(SAFETY_MODERATION_UPDATED_EVENT, syncSafety);
    return () => window.removeEventListener(SAFETY_MODERATION_UPDATED_EVENT, syncSafety);
  }, []);

  const friendIdSet = useMemo(
    () => new Set(friendsList.map((f) => f.userId)),
    [friendsList]
  );
  const [channelSearchQuery, setChannelSearchQuery] = useState('');

  // Group stories by author (WhatsApp-style multi-story stacks per user!) — STRICTLY Friends + Self only, hiding blocked/sandboxed accounts
  const authorStoryGroups = useMemo(() => {
    const visible = stories.filter((s) => {
      const isFriendOrSelf = s.isSelf || s.authorUserId === selfUserId || friendIdSet.has(s.authorUserId);
      return isFriendOrSelf && !shouldHideUserFromEcosystem(s.authorUserId, selfUserId, safetyState);
    });
    const map = new Map<string, MessengerStory[]>();
    for (const s of visible) {
      const key = s.isSelf ? '__self__' : s.authorUserId;
      const list = map.get(key) || [];
      list.push(s);
      map.set(key, list);
    }
    return Array.from(map.entries()).map(([groupKey, items]) => ({
      groupKey,
      authorUserId: items[0].authorUserId,
      authorName: items[0].isSelf
        ? 'എന്റേത്'
        : getSafeModeratedDisplayName(items[0].authorUserId, items[0].authorName, selfUserId, safetyState),
      authorAvatarId: items[0].authorAvatarId,
      isSelf: items[0].isSelf,
      items,
      hasUnviewed: items.some((it) => !it.viewed),
    }));
  }, [stories, selfUserId, safetyState, friendIdSet]);

  const [viewingGroupIdx, setViewingGroupIdx] = useState<number | null>(null);
  const [viewingItemIdx, setViewingItemIdx] = useState<number>(0);
  const [storyTiltAnim, setStoryTiltAnim] = useState<'none' | 'next' | 'prev'>('none');
  const [storyDragStartX, setStoryDragStartX] = useState<number | null>(null);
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

  const activeStoryGroup =
    viewingGroupIdx !== null && viewingGroupIdx >= 0 && viewingGroupIdx < authorStoryGroups.length
      ? authorStoryGroups[viewingGroupIdx]
      : null;

  const viewingStory =
    activeStoryGroup && viewingItemIdx >= 0 && viewingItemIdx < activeStoryGroup.items.length
      ? activeStoryGroup.items[viewingItemIdx]
      : activeStoryGroup?.items[0] || null;

  const triggerUserTiltTransition = (dir: 'next' | 'prev') => {
    setStoryTiltAnim(dir);
    window.setTimeout(() => setStoryTiltAnim('none'), 340);
  };

  const navigateStoryStep = (delta: 1 | -1) => {
    if (viewingGroupIdx === null || !activeStoryGroup) return;
    if (delta === 1) {
      if (viewingItemIdx + 1 < activeStoryGroup.items.length) {
        sound.playClick();
        const nextItem = activeStoryGroup.items[viewingItemIdx + 1];
        if (nextItem) onStoriesChange(markStoryViewed(nextItem.id));
        setViewingItemIdx(viewingItemIdx + 1);
        setStoryProgress(0);
      } else if (viewingGroupIdx + 1 < authorStoryGroups.length) {
        sound.playPop();
        const nextGrp = authorStoryGroups[viewingGroupIdx + 1];
        if (nextGrp?.items[0]) onStoriesChange(markStoryViewed(nextGrp.items[0].id));
        triggerUserTiltTransition('next');
        setViewingGroupIdx(viewingGroupIdx + 1);
        setViewingItemIdx(0);
        setStoryProgress(0);
      } else {
        setViewingGroupIdx(null);
        setViewingItemIdx(0);
        setStoryProgress(0);
      }
    } else {
      if (viewingItemIdx - 1 >= 0) {
        sound.playClick();
        setViewingItemIdx(viewingItemIdx - 1);
        setStoryProgress(0);
      } else if (viewingGroupIdx - 1 >= 0) {
        sound.playPop();
        const prevGrp = authorStoryGroups[viewingGroupIdx - 1];
        const lastIdx = Math.max(0, (prevGrp?.items.length || 1) - 1);
        triggerUserTiltTransition('prev');
        setViewingGroupIdx(viewingGroupIdx - 1);
        setViewingItemIdx(lastIdx);
        setStoryProgress(0);
      } else {
        setStoryProgress(0);
      }
    }
  };

  // WhatsApp-style auto-advancing Story Progress Timer (3.5s standard, 5.5s achievement/Arabic)
  useEffect(() => {
    if (viewingGroupIdx === null || storyPaused || !viewingStory || !activeStoryGroup) return;
    const stepMs = 50;
    const durationMs = viewingStory.kind === 'achievement' || viewingStory.arabic ? 5500 : 3500;
    const delta = (stepMs / durationMs) * 100;
    const timer = window.setInterval(() => {
      setStoryProgress((prev) => {
        if (prev + delta >= 100) {
          if (viewingItemIdx + 1 < activeStoryGroup.items.length) {
            const nextItem = activeStoryGroup.items[viewingItemIdx + 1];
            if (nextItem) onStoriesChange(markStoryViewed(nextItem.id));
            setViewingItemIdx(viewingItemIdx + 1);
            return 0;
          }
          if (viewingGroupIdx + 1 < authorStoryGroups.length) {
            const nextGrp = authorStoryGroups[viewingGroupIdx + 1];
            if (nextGrp?.items[0]) onStoriesChange(markStoryViewed(nextGrp.items[0].id));
            setStoryTiltAnim('next');
            window.setTimeout(() => setStoryTiltAnim('none'), 340);
            setViewingGroupIdx(viewingGroupIdx + 1);
            setViewingItemIdx(0);
            return 0;
          }
          setViewingGroupIdx(null);
          setViewingItemIdx(0);
          return 0;
        }
        return prev + delta;
      });
    }, stepMs);
    return () => window.clearInterval(timer);
  }, [viewingGroupIdx, viewingItemIdx, storyPaused, viewingStory, activeStoryGroup, authorStoryGroups, onStoriesChange]);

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
        emoji: '⭐🏛️',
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

          {authorStoryGroups.map((grp, gIdx) => {
            const lead = grp.items[0];
            return (
              <button
                key={grp.groupKey}
                type="button"
                onClick={() => {
                  sound.playClick();
                  onStoriesChange(markStoryViewed(lead.id));
                  setViewingGroupIdx(gIdx);
                  setViewingItemIdx(0);
                  setStoryProgress(0);
                  setStoryPaused(false);
                }}
                className="flex flex-col items-center gap-1 shrink-0 w-16 cursor-pointer relative"
              >
                <div
                  className={`p-[2.5px] rounded-full ${
                    !grp.hasUnviewed
                      ? 'bg-slate-300'
                      : 'bg-gradient-to-tr from-emerald-500 via-teal-400 to-amber-400'
                  }`}
                >
                  <div
                    className="w-13 h-13 rounded-full border-2 border-white flex items-center justify-center text-xl shadow-xs relative"
                    style={{ backgroundImage: lead.bgGradient }}
                  >
                    <span>{lead.emoji.slice(0, 2)}</span>
                    {grp.items.length > 1 && (
                      <span className="absolute -bottom-1 -right-1 px-1.5 py-0.5 rounded-full bg-slate-900 text-white text-[9px] font-black border border-white">
                        {grp.items.length}
                      </span>
                    )}
                  </div>
                </div>
                <span className="text-[10px] font-bold text-slate-700 truncate w-full text-center">
                  {grp.authorName}
                </span>
              </button>
            );
          })}
          {authorStoryGroups.length === 0 && (
            <div className="flex-1 min-w-[180px] rounded-2xl bg-white border border-slate-200 px-3 py-2 flex items-center text-[11px] font-bold text-slate-600">
              സുഹൃത്തുക്കളെ ചേർത്താൽ അവരുടെ 24h സ്റ്റാറ്റസുകൾ ഇവിടെ കാണാം.
            </div>
          )}
        </div>
      </div>

      {/* 2. BROADCAST CHANNELS & TEAM/STUDY PAGES (Search / Explore Split) */}
      <div className="space-y-2.5">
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

        {/* Search / Explore Channels & Pages */}
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={channelSearchQuery}
            onChange={(e) => setChannelSearchQuery(e.target.value)}
            placeholder="ചാനലുകളും പേജുകളും തിരയുക..."
            className="w-full min-h-[36px] pl-8 pr-8 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-800 placeholder:text-slate-400"
          />
          {channelSearchQuery && (
            <button
              type="button"
              onClick={() => setChannelSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
              aria-label="തിരയൽ മായ്ക്കുക"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {(() => {
          const cq = channelSearchQuery.trim().toLowerCase();
          const filtered = cq
            ? channels.filter(
                (ch) =>
                  ch.name.toLowerCase().includes(cq) ||
                  ch.descriptionMl.toLowerCase().includes(cq)
              )
            : channels;
          const followed = filtered.filter((ch) => ch.following);
          const discoverable = filtered.filter((ch) => !ch.following);

          const renderChannelRow = (ch: MessengerChannel, showFollowAction = false) => (
            <div
              key={ch.id}
              className="w-full rounded-2xl bg-white border border-slate-200 hover:border-emerald-300 p-3 flex items-center gap-3 transition-colors"
            >
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setActiveChannelId(ch.id);
                }}
                className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer"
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
              </button>
              {showFollowAction ? (
                <button
                  type="button"
                  onClick={() => {
                    sound.playPop();
                    onChannelsChange(toggleFollowChannel(ch.id));
                  }}
                  className="px-2.5 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-[10px] font-black shrink-0 cursor-pointer"
                >
                  + ഫോളോ
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setActiveChannelId(ch.id);
                  }}
                  aria-label="ചാനൽ തുറക്കുക"
                  className="p-1 text-slate-400 hover:text-emerald-700 shrink-0 cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              )}
            </div>
          );

          return (
            <div className="space-y-3">
              <div className="space-y-2">
                {followed.length > 0 ? (
                  followed.map((ch) => renderChannelRow(ch, false))
                ) : (
                  <p className="text-[11px] font-bold text-slate-500 text-center py-2">
                    ഫോളോ ചെയ്യുന്ന ചാനലുകളൊന്നും ലഭ്യമല്ല.
                  </p>
                )}
              </div>

              {discoverable.length > 0 && (
                <div className="space-y-2 pt-1 border-t border-slate-200">
                  <p className="text-[11px] font-black text-slate-700">
                    🔍 കണ്ടെത്തുക · പുതിയ ചാനലുകളും പേജുകളും ({discoverable.length})
                  </p>
                  {discoverable.map((ch) => renderChannelRow(ch, true))}
                </div>
              )}
            </div>
          );
        })()}
      </div>

      {/* WHATSAPP-STYLE GROUPED MULTI-STORY VIEWER WITH 3D TILTING USER CARD TRANSITION */}
      {viewingStory && activeStoryGroup && viewingGroupIdx !== null && (
        <div
          className="absolute inset-0 z-40 bg-slate-950/95 flex items-center justify-center overflow-hidden"
          style={{ perspective: '1100px' }}
        >
          <div
            className="w-full h-full flex flex-col justify-between p-4 text-white select-none transition-all duration-300 ease-out"
            style={{
              backgroundImage: viewingStory.bgGradient,
              transform:
                storyTiltAnim === 'next'
                  ? 'rotateY(-18deg) scale(0.94) translateX(18px)'
                  : storyTiltAnim === 'prev'
                  ? 'rotateY(18deg) scale(0.94) translateX(-18px)'
                  : 'rotateY(0deg) scale(1) translateX(0px)',
              transformStyle: 'preserve-3d',
            }}
            onPointerDown={(e) => setStoryDragStartX(e.clientX)}
            onPointerUp={(e) => {
              if (storyDragStartX !== null) {
                const dx = e.clientX - storyDragStartX;
                setStoryDragStartX(null);
                if (Math.abs(dx) >= 48) {
                  // Swipe left -> next user with 3D tilt, swipe right -> prev user with 3D tilt
                  if (dx < 0 && viewingGroupIdx + 1 < authorStoryGroups.length) {
                    const nextGrp = authorStoryGroups[viewingGroupIdx + 1];
                    if (nextGrp?.items[0]) onStoriesChange(markStoryViewed(nextGrp.items[0].id));
                    sound.playPop();
                    triggerUserTiltTransition('next');
                    setViewingGroupIdx(viewingGroupIdx + 1);
                    setViewingItemIdx(0);
                    setStoryProgress(0);
                  } else if (dx > 0 && viewingGroupIdx - 1 >= 0) {
                    sound.playPop();
                    triggerUserTiltTransition('prev');
                    setViewingGroupIdx(viewingGroupIdx - 1);
                    setViewingItemIdx(0);
                    setStoryProgress(0);
                  }
                  return;
                }
              }
            }}
            onClick={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const relX = (e.clientX - rect.left) / Math.max(1, rect.width);
              if (relX < 0.35) {
                navigateStoryStep(-1);
              } else {
                navigateStoryStep(1);
              }
            }}
          >
            {/* Top Train-like Segmented Progress Bars (ONLY for current user's stacked stories!) + Header */}
            <div className="space-y-3 relative z-20" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center gap-1">
                {activeStoryGroup.items.map((st, idx) => {
                  const fillPct =
                    idx < viewingItemIdx ? 100 : idx === viewingItemIdx ? storyProgress : 0;
                  return (
                    <div
                      key={st.id}
                      className="flex-1 h-1.5 rounded-full bg-white/30 overflow-hidden"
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
                    avatarEmblemId={activeStoryGroup.authorAvatarId}
                    displayName={activeStoryGroup.authorName}
                    rankTier={3}
                    size="xs"
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-black truncate">{activeStoryGroup.authorName}</p>
                    <p className="text-[10px] font-bold text-white/80 truncate">
                      {formatSingleFeedTimestamp(viewingStory.createdAt)} · സ്റ്റോറി {viewingItemIdx + 1}/{activeStoryGroup.items.length} · യൂസർ {viewingGroupIdx + 1}/{authorStoryGroups.length}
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
                      setViewingGroupIdx(null);
                      setViewingItemIdx(0);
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

            {/* Center Story Content (Tap Left = Prev, Tap Right = Next, Swipe = 3D Switch User) */}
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
              <p className="text-[10px] font-bold text-white/65 pt-2">
                ← ഇടത്/വലത് തൊടുക · അടുത്ത വ്യക്തിയിലേക്ക് സ്വൈപ്പ് ചെയ്യുക →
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
                  🏛️ പഠന കൂട്ടായ്മ പേജ്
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

// ==================== 5. GROUPS, STUDY CIRCLE & DISTRICT/MEKHALA COMMUNITIES PANEL (💬 ഗ്രൂപ്പുകൾ TAB) ====================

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
  const [groupSearchQuery, setGroupSearchQuery] = useState('');
  const [expandedDistrictId, setExpandedDistrictId] = useState<string>('dist_thrissur');

  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newIcon, setNewIcon] = useState('wing:sargalaya');
  const [selectedInviteNames, setSelectedInviteNames] = useState<string[]>([]);

  const [groupBottomDrawer, setGroupBottomDrawer] = useState<'none' | 'keyboard' | 'plus' | 'stickers'>('none');
  const [groupDraftPhrases, setGroupDraftPhrases] = useState<SafeChatQuickMessage[]>([]);
  const [groupViewMode, setGroupViewMode] = useState<'chat' | 'page'>('chat');
  const [groupReplyTo, setGroupReplyTo] = useState<ChatReplyQuotePayload | null>(null);
  const [swipeStartPt, setSwipeStartPt] = useState<{ x: number; y: number } | null>(null);
  const [selectedGroupMsgIds, setSelectedGroupMsgIds] = useState<string[]>([]);
  const [groupForwardOpen, setGroupForwardOpen] = useState(false);
  const [infoModalMsg, setInfoModalMsg] = useState<CustomGroupMessage | null>(null);
  const [groupActionToast, setGroupActionToast] = useState<string | null>(null);
  const [groupSettingsOpen, setGroupSettingsOpen] = useState(false);
  const [editGrpName, setEditGrpName] = useState('');
  const [editGrpDesc, setEditGrpDesc] = useState('');
  const [editGrpIcon, setEditGrpIcon] = useState('📚');

  const flashGroupToast = (msg: string) => {
    setGroupActionToast(msg);
    window.setTimeout(() => setGroupActionToast((prev) => (prev === msg ? null : prev)), 2600);
  };

  const toggleGroupMsgSelection = (msgId: string) => {
    sound.playClick();
    setSelectedGroupMsgIds((prev) =>
      prev.includes(msgId) ? prev.filter((id) => id !== msgId) : [...prev, msgId]
    );
  };

  const activeGroup = useMemo(
    () => groups.find((g) => g.id === activeGroupId) || null,
    [groups, activeGroupId]
  );

  const isGroupAdmin = useMemo(
    () => (activeGroup ? isGroupAdminByUserId(activeGroup, selfUserId) : false),
    [activeGroup, selfUserId]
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
        {/* Group Header OR Multi-Select Bulk Action Bar */}
        {selectedGroupMsgIds.length > 0 ? (
          <div className="px-3 py-2 bg-slate-900 text-white flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSelectedGroupMsgIds([])}
                className="w-8 h-8 rounded-xl bg-white/15 hover:bg-white/25 inline-flex items-center justify-center cursor-pointer"
                aria-label="സെലക്ഷൻ ഒഴിവാക്കുക"
              >
                <X className="w-4 h-4" />
              </button>
              <span className="text-xs font-black tabular-nums">
                {selectedGroupMsgIds.length} സെലക്ട്
              </span>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  sound.playPop();
                  onGroupsChange(
                    toggleStarCustomGroupMessagesByIds(activeGroup.id, selectedGroupMsgIds)
                  );
                  flashGroupToast('സന്ദേശങ്ങൾ മാർക്ക് / സേവ് ചെയ്തു ⭐');
                  setSelectedGroupMsgIds([]);
                }}
                title="സേവ് / മാർക്ക് ചെയ്യുക"
                className="min-h-[34px] px-2 rounded-xl bg-white/15 hover:bg-amber-500 text-white text-[10px] font-black inline-flex items-center gap-1 cursor-pointer"
              >
                <Star className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">സേവ്</span>
              </button>
              <button
                type="button"
                onClick={async () => {
                  sound.playClick();
                  const chosen = activeGroup.messages.filter((m) =>
                    selectedGroupMsgIds.includes(m.id)
                  );
                  const txt = chosen
                    .map((m) => [m.arabic, m.labelMl].filter(Boolean).join(' — '))
                    .filter(Boolean)
                    .join('\n');
                  try {
                    await navigator.clipboard.writeText(txt || 'സന്ദേശം');
                  } catch {
                    // ignore clipboard permission fallback
                  }
                  flashGroupToast(`${chosen.length} സന്ദേശം കോപ്പി ചെയ്തു 📋`);
                  setSelectedGroupMsgIds([]);
                }}
                title="കോപ്പി ചെയ്യുക"
                className="min-h-[34px] px-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-[10px] font-black inline-flex items-center gap-1 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">കോപ്പി</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  const chosen = activeGroup.messages.filter((m) =>
                    selectedGroupMsgIds.includes(m.id)
                  );
                  const blocked = chosen.filter(
                    (m) => m.noForward || (m.isSelf && chatPrefs.preventForwardMyMessages)
                  );
                  if (blocked.length === chosen.length) {
                    flashGroupToast(
                      'ഫോർവേർഡ് സുരക്ഷ ഓൺ ആയതിനാൽ ഈ സന്ദേശം ഫോർവേർഡ് ചെയ്യാനാകില്ല.'
                    );
                    return;
                  }
                  setGroupForwardOpen(true);
                }}
                title="ഫോർവേർഡ് ചെയ്യുക"
                className="min-h-[34px] px-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-black inline-flex items-center gap-1 cursor-pointer"
              >
                <Forward className="w-3.5 h-3.5" />
                <span>ഫോർവേർഡ്</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  onGroupsChange(
                    deleteCustomGroupMessagesByIds(activeGroup.id, selectedGroupMsgIds)
                  );
                  flashGroupToast(`${selectedGroupMsgIds.length} സന്ദേശം ഡിലീറ്റ് ചെയ്തു`);
                  setSelectedGroupMsgIds([]);
                }}
                title="ഡിലീറ്റ് ചെയ്യുക"
                className="min-h-[34px] px-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-[10px] font-black inline-flex items-center gap-1 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ) : (
          <div className="px-3 py-2 bg-emerald-900 text-white flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  onSelectGroupId(null);
                  setGroupBottomDrawer('none');
                  setGroupViewMode('chat');
                  setSelectedGroupMsgIds([]);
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
                {groupViewMode === 'chat' ? '🏛️ പേജ്' : '💬 ചാറ്റ്'}
              </button>
              {isGroupAdmin && (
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
              )}
            </div>
          </div>
        )}

        {groupActionToast && (
          <div className="px-3 py-1.5 bg-slate-900 text-amber-200 text-[11px] font-bold text-center shrink-0">
            {groupActionToast}
          </div>
        )}

        {groupViewMode === 'page' ? (
          /* Group / Community Page showing Achievements & Member Roster */
          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50">
            <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-2">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center shrink-0 overflow-hidden">
                  <FlexibleIconBadge icon={activeGroup.iconEmoji} size={36} />
                </div>
                <div className="min-w-0 flex-1">
                  <h4 className="text-sm font-black text-slate-900">{activeGroup.name}</h4>
                  <p className="text-xs font-semibold text-slate-500">{activeGroup.descriptionMl}</p>
                  {!isGroupAdmin && (
                    <span className="mt-1 inline-block px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[10px] font-bold">
                      🔒 അഡ്മിൻ മാത്രം എഡിറ്റ്
                    </span>
                  )}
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
                💬 പ്രധാന അംഗങ്ങൾ ({activeGroup.memberCount})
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
                activeGroup.messages.map((m) => {
                  const isPicked = selectedGroupMsgIds.includes(m.id);
                  return (
                    <div
                      key={m.id}
                      onClick={(e) => {
                        if (selectedGroupMsgIds.length > 0) {
                          e.stopPropagation();
                          toggleGroupMsgSelection(m.id);
                        }
                      }}
                      className={`flex flex-col w-full min-w-0 rounded-2xl transition-colors ${
                        m.isSelf ? 'items-end' : 'items-start'
                      } ${isPicked ? 'bg-sky-400/25 p-1 ring-2 ring-sky-500' : ''}`}
                    >
                      <div
                        onPointerDown={(e) => setSwipeStartPt({ x: e.clientX, y: e.clientY })}
                        onPointerUp={(e) => {
                          if (swipeStartPt !== null) {
                            const dx = e.clientX - swipeStartPt.x;
                            const dy = Math.abs(e.clientY - swipeStartPt.y);
                            if (dy < 44) {
                              // SWIPE LEFT -> Tag message for Reply!
                              if (dx <= -36) {
                                sound.playPop();
                                setGroupReplyTo({
                                  msgId: m.id,
                                  senderName: m.senderName,
                                  previewMl:
                                    (m.arabic ? `${m.arabic} · ` : '') +
                                    (m.labelMl || m.actionBadgeMl || 'സന്ദേശം'),
                                  presetId:
                                    m.presetId ||
                                    (m.actionKind ? `action_${m.actionKind}` : undefined),
                                });
                                setGroupBottomDrawer('keyboard');
                              } else if (dx >= 36) {
                                // SWIPE RIGHT -> Select message for bulk actions (Delete / Star / Copy / Forward)!
                                toggleGroupMsgSelection(m.id);
                              }
                            }
                          }
                          setSwipeStartPt(null);
                        }}
                        className={`min-w-0 max-w-[85%] overflow-hidden break-words rounded-2xl px-3 py-2 shadow-2xs space-y-1 select-none touch-pan-y ${
                          m.stickerId
                            ? 'bg-transparent shadow-none px-1 py-1'
                            : m.isSelf
                            ? 'bg-[#D9FDD3] text-slate-900 border border-emerald-200'
                            : 'bg-white text-slate-900 border border-slate-200'
                        }`}
                      >
                        {m.isForwarded && (
                          <p className="text-[9px] font-black text-slate-500 italic flex items-center gap-1">
                            <Forward className="w-2.5 h-2.5" />
                            <span>ഫോർവേർഡ് ചെയ്ത സന്ദേശം</span>
                          </p>
                        )}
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
                          <div className="flex items-center gap-2 shrink-0">
                            {m.isSelf && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  sound.playClick();
                                  setInfoModalMsg(m);
                                }}
                                className="text-[9px] font-black text-teal-800 hover:text-emerald-900 inline-flex items-center gap-0.5 cursor-pointer"
                                title="ആരൊക്കെ കണ്ടു / എത്തി (ഇൻഫോ)"
                              >
                                <Info className="w-3 h-3" />
                                <span>ഇൻഫോ</span>
                              </button>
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
                          channelCard={m.channelCard}
                          profileActionCard={m.profileActionCard}
                          doubtCard={m.doubtCard}
                          lessonCard={m.lessonCard}
                          pollCard={m.pollCard}
                          paymentCard={m.paymentCard}
                          stickerId={m.stickerId}
                          onInspectContact={handleInspectContactCard}
                          onVotePoll={(optId) =>
                            onGroupsChange(voteOnCustomGroupPoll(activeGroup.id, m.id, optId))
                          }
                          onAnswerDoubtOption={(optIdx, optText) => {
                            const letter = ['A', 'B', 'C', 'D'][optIdx] || String(optIdx + 1);
                            onGroupsChange(
                              sendCustomGroupMessage(activeGroup.id, {
                                senderUserId: selfUserId,
                                senderName: selfDisplayName,
                                senderAvatarId: selfAvatarId,
                                isSelf: true,
                                labelMl: `എന്റെ ഉത്തരം: ${letter}. ${optText}`,
                                actionKind: 'doubt',
                                actionBadgeMl: '💡 സംശയത്തിന് ഉത്തരം',
                                replyTo: {
                                  msgId: m.id,
                                  senderName: m.senderName,
                                  previewMl: m.doubtCard?.questionTextMl || m.labelMl,
                                },
                                noForward: chatPrefs.preventForwardMyMessages,
                              })
                            );
                          }}
                        />
                        <div
                          className={`flex items-center justify-end gap-1.5 text-[9px] font-bold tabular-nums ${
                            m.stickerId
                              ? 'inline-flex px-2 py-0.5 rounded-full bg-white/85 text-slate-600'
                              : 'text-slate-400'
                          }`}
                        >
                          {m.starred && <span title="സേവ് ചെയ്ത സന്ദേശം">⭐</span>}
                          {(m.noForward || (m.isSelf && chatPrefs.preventForwardMyMessages)) && (
                            <Lock className="w-2.5 h-2.5 text-slate-400" />
                          )}
                          <span>{formatSingleFeedTimestamp(m.sentAt)}</span>
                        </div>
                      </div>
                    </div>
                  );
                })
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

            {/* Zero-OS-Keyboard Multi-Phrase Read-Only Composer: [+] [Read-Only Staged Preview] [StickerPeelIcon] [Green Send] */}
            <div className="bg-white border-t border-slate-200 px-2.5 py-2 flex items-end gap-1.5 shrink-0">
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

              {/* Read-Only Multi-Phrase Staged Preview Box (Zero free typing/editing!) */}
              <div
                role="button"
                tabIndex={0}
                onClick={() => {
                  sound.playClick();
                  setGroupBottomDrawer((v) => (v === 'keyboard' ? 'none' : 'keyboard'));
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setGroupBottomDrawer((v) => (v === 'keyboard' ? 'none' : 'keyboard'));
                  }
                }}
                className="flex-1 min-w-0 min-h-[42px] max-h-28 overflow-y-auto px-3 py-1.5 rounded-2xl bg-slate-100 hover:bg-slate-200/80 border border-slate-300 text-left flex flex-wrap items-center gap-1.5 cursor-pointer select-none"
              >
                {groupDraftPhrases.length === 0 ? (
                  <div className="w-full flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-600 truncate">
                      സന്ദേശം തിരഞ്ഞെടുക്കാൻ തൊടുക...
                    </span>
                    <Keyboard className="w-4 h-4 text-slate-500 shrink-0" />
                  </div>
                ) : (
                  <div className="w-full space-y-1">
                    {groupDraftPhrases.map((ph, idx) => (
                      <div
                        key={`${ph.id}_${idx}`}
                        className="flex items-start justify-between gap-1.5 rounded-xl bg-white border border-emerald-200 px-2 py-1 text-[11px] font-bold text-slate-900 leading-snug"
                      >
                        <span className="break-words">
                          {ph.arabicScript ? `${ph.arabicScript} — ` : ''}
                          {ph.labelMl}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            sound.playClick();
                            setGroupDraftPhrases((prev) => prev.filter((_, i) => i !== idx));
                          }}
                          aria-label="വാക്ക് നീക്കുക"
                          className="w-4 h-4 rounded-full bg-slate-200 hover:bg-rose-500 hover:text-white text-slate-700 text-[10px] font-black inline-flex items-center justify-center shrink-0 mt-0.5 cursor-pointer"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                    {groupDraftPhrases.length < 3 && (
                      <p className="text-[9px] font-bold text-emerald-700">
                        + അടുത്ത സന്ദേശം കൂടി ചേർക്കാൻ തൊടുക ({groupDraftPhrases.length}/3)
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* Peeled-Corner Sticker Icon right before Green Send */}
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setGroupBottomDrawer((v) => (v === 'stickers' ? 'none' : 'stickers'));
                }}
                className={`w-10 h-10 rounded-full inline-flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                  groupBottomDrawer === 'stickers'
                    ? 'bg-amber-500 text-white shadow-sm'
                    : 'bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100'
                }`}
                aria-label="സ്റ്റിക്കറുകൾ"
                title="സ്റ്റിക്കറുകൾ"
              >
                <StickerPeelIcon className="w-5 h-5" />
              </button>

              {/* Green Confirm & Send Button */}
              <button
                type="button"
                disabled={groupDraftPhrases.length === 0}
                onClick={() => {
                  if (groupDraftPhrases.length === 0) return;
                  sound.playPop();
                  const combinedArabic = groupDraftPhrases
                    .map((p) => p.arabicScript)
                    .filter(Boolean)
                    .join(' · ');
                  const combinedLabel = groupDraftPhrases.map((p) => p.labelMl).join(' · ');
                  onGroupsChange(
                    sendCustomGroupMessage(activeGroup.id, {
                      senderUserId: selfUserId,
                      senderName: selfDisplayName,
                      senderAvatarId: selfAvatarId,
                      isSelf: true,
                      presetId: groupDraftPhrases[groupDraftPhrases.length - 1]?.id,
                      arabic: combinedArabic || undefined,
                      labelMl: combinedLabel,
                      replyTo: groupReplyTo || undefined,
                      noForward: chatPrefs.preventForwardMyMessages,
                    })
                  );
                  setGroupDraftPhrases([]);
                  setGroupReplyTo(null);
                  setGroupBottomDrawer('none');
                }}
                className="w-10 h-10 rounded-full bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-400 text-white inline-flex items-center justify-center shrink-0 shadow-sm cursor-pointer disabled:cursor-not-allowed transition-colors"
                aria-label="സന്ദേശം അയക്കുക"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>

            {groupBottomDrawer === 'keyboard' && (
              <SafeChatPhraseKeyboard
                mode="study_group"
                mentionCandidates={friendsList.map((f) => ({
                  userId: f.userId,
                  displayName: f.displayName,
                  roleLabelMl: f.regionLabel,
                }))}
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
                headerLabelMl="ഗ്രൂപ്പ് സുരക്ഷിത കീബോർഡ് (3 വാക്കുകൾ വരെ ചേർക്കാം)"
                onClose={() => setGroupBottomDrawer('none')}
                onSelectPhrase={(item) => {
                  sound.playPop();
                  setGroupDraftPhrases((prev) => (prev.length >= 3 ? [...prev.slice(1), item] : [...prev, item]));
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
            {/* Message Info Modal (Seen / Reached Members + Exact Timestamps) */}
            {infoModalMsg && (() => {
              const otherMembers = activeGroup.memberNames.filter(
                (n) => n && n !== selfDisplayName
              );
              const fallbackRoster =
                otherMembers.length > 0
                  ? otherMembers
                  : friendsList.slice(0, 6).map((f) => f.displayName);
              const elapsedMins = Math.max(
                1,
                Math.floor((Date.now() - infoModalMsg.sentAt) / 60000)
              );
              const seenCount = Math.min(
                fallbackRoster.length,
                Math.max(1, Math.ceil(fallbackRoster.length * (elapsedMins > 5 ? 0.72 : 0.45)))
              );
              const seenMembers = fallbackRoster.slice(0, seenCount);
              const reachedMembers = fallbackRoster.slice(seenCount);

              return (
                <div
                  className="absolute inset-0 z-50 bg-slate-950/65 flex items-end sm:items-center justify-center p-0 sm:p-4"
                  onClick={() => setInfoModalMsg(null)}
                >
                  <div
                    className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-white border-2 border-slate-200 shadow-2xl overflow-hidden max-h-[82%] flex flex-col"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="px-4 py-3 bg-emerald-900 text-white flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Info className="w-4 h-4 text-amber-300" />
                        <span className="text-xs font-black">സന്ദേശ ഇൻഫോ (Message Info)</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setInfoModalMsg(null)}
                        className="w-7 h-7 rounded-lg bg-white/15 inline-flex items-center justify-center cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="p-4 space-y-3 overflow-y-auto">
                      {/* Preview of message */}
                      <div className="rounded-2xl bg-[#D9FDD3] border border-emerald-200 p-3 space-y-1">
                        {infoModalMsg.arabic && (
                          <p className="text-sm font-black text-emerald-950 text-right">
                            <bdi dir="rtl" lang="ar">{infoModalMsg.arabic}</bdi>
                          </p>
                        )}
                        <p className="text-xs font-bold text-slate-900">{infoModalMsg.labelMl}</p>
                        <p className="text-[10px] font-bold text-slate-500 text-right">
                          അയച്ച സമയം: {formatSingleFeedTimestamp(infoModalMsg.sentAt)}
                        </p>
                      </div>

                      {/* Seen / Read Section */}
                      <div className="rounded-2xl border border-sky-200 bg-sky-50/50 p-3 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-black text-sky-900 inline-flex items-center gap-1.5">
                            <CheckCheck className="w-4 h-4 text-sky-600" />
                            <span>വായിച്ചു (Seen)</span>
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-sky-100 text-sky-900 text-[10px] font-black tabular-nums">
                            {seenMembers.length} പേർ
                          </span>
                        </div>
                        <div className="divide-y divide-sky-100">
                          {seenMembers.map((name, idx) => (
                            <div
                              key={`${name}_${idx}`}
                              className="py-1.5 flex items-center justify-between gap-2 text-xs"
                            >
                              <span className="font-bold text-slate-800 truncate">{name}</span>
                              <span className="text-[10px] font-bold text-slate-500 tabular-nums shrink-0">
                                {formatSingleFeedTimestamp(
                                  Math.min(Date.now(), infoModalMsg.sentAt + (idx + 1) * 48_000)
                                )}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Reached / Delivered Section */}
                      <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-black text-slate-800 inline-flex items-center gap-1.5">
                            <CheckCheck className="w-4 h-4 text-slate-400" />
                            <span>എത്തി (Reached)</span>
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-slate-200 text-slate-800 text-[10px] font-black tabular-nums">
                            {reachedMembers.length} പേർ
                          </span>
                        </div>
                        {reachedMembers.length === 0 ? (
                          <p className="text-[11px] font-semibold text-slate-500">
                            എല്ലാ അംഗങ്ങളും സന്ദേശം കണ്ടു കഴിഞ്ഞു.
                          </p>
                        ) : (
                          <div className="divide-y divide-slate-200">
                            {reachedMembers.map((name, idx) => (
                              <div
                                key={`${name}_${idx}`}
                                className="py-1.5 flex items-center justify-between gap-2 text-xs"
                              >
                                <span className="font-bold text-slate-700 truncate">{name}</span>
                                <span className="text-[10px] font-bold text-slate-400 tabular-nums shrink-0">
                                  {formatSingleFeedTimestamp(
                                    Math.min(Date.now(), infoModalMsg.sentAt + (idx + 1) * 18_000)
                                  )}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* Forward Selected Group Messages Sheet */}
            {groupForwardOpen && (
              <ForwardMessagesSheet
                messages={activeGroup.messages
                  .filter(
                    (m) =>
                      selectedGroupMsgIds.includes(m.id) &&
                      !m.noForward &&
                      !(m.isSelf && chatPrefs.preventForwardMyMessages)
                  )
                  .map((m) => ({
                    id: m.id,
                    labelMl: m.labelMl,
                    arabic: m.arabic,
                    actionKind: m.actionKind,
                    actionBadgeMl: m.actionBadgeMl,
                    stickerId: m.stickerId,
                    contactCard: m.contactCard,
                    groupLinkCard: m.groupLinkCard,
                    channelCard: m.channelCard,
                    profileActionCard: m.profileActionCard,
                    doubtCard: m.doubtCard,
                    lessonCard: m.lessonCard,
                    pollCard: m.pollCard,
                    noForward: m.noForward,
                  }))}
                friendsList={friendsList}
                groupsList={groups}
                selfUserId={selfUserId}
                selfDisplayName={selfDisplayName}
                selfAvatarId={selfAvatarId}
                selfPreventForward={chatPrefs.preventForwardMyMessages}
                onForwarded={(summary, updatedGroups) => {
                  if (updatedGroups) onGroupsChange(updatedGroups);
                  setSelectedGroupMsgIds([]);
                  flashGroupToast(summary);
                }}
                onClose={() => setGroupForwardOpen(false)}
              />
            )}
          </>
        )}

        {/* Group Settings Modal (STRICTLY ADMIN-ONLY!) */}
        {groupSettingsOpen && isGroupAdmin && (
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
                      updateCustomChatGroupSettings(activeGroup.id, selfUserId, {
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
            { id: 'guild_page' as const, label: '🏛️ പഠന കൂട്ടായ്മ' },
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
        {/* SUB-TAB 1: WHATSAPP-STYLE CUSTOM CHAT GROUPS + SEARCH / EXPLORE */}
        {subTab === 'groups' && (() => {
          const gq = groupSearchQuery.trim().toLowerCase();
          const joinedGroups = groups.filter(
            (g) => g.joined && (!gq || g.name.toLowerCase().includes(gq) || g.descriptionMl.toLowerCase().includes(gq))
          );
          const exploreGroups = groups.filter(
            (g) => !g.joined && (!gq || g.name.toLowerCase().includes(gq) || g.descriptionMl.toLowerCase().includes(gq))
          );
          return (
          <>
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-black text-slate-900">
                എന്റെ ചാറ്റ് ഗ്രൂപ്പുകൾ ({joinedGroups.length})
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

            {/* Search / Explore Groups */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={groupSearchQuery}
                onChange={(e) => setGroupSearchQuery(e.target.value)}
                placeholder="ഗ്രൂപ്പുകൾ തിരയുക / Explore Groups..."
                className="w-full min-h-[36px] pl-8 pr-8 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-800 placeholder:text-slate-400"
              />
              {groupSearchQuery && (
                <button
                  type="button"
                  onClick={() => setGroupSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                  aria-label="തിരയൽ മായ്ക്കുക"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {joinedGroups.length > 0 ? (
              joinedGroups.map((grp) => {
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
              })
            ) : (
              <div className="rounded-2xl bg-white border border-slate-200 p-4 text-center text-[11px] font-bold text-slate-500">
                ഇതുവരെ ചാറ്റ് ഗ്രൂപ്പുകളിൽ ചേർന്നിട്ടില്ല — താഴെ നിന്ന് പുതിയ ഗ്രൂപ്പുകളിൽ ചേരാം!
              </div>
            )}

            {exploreGroups.length > 0 && (
              <div className="space-y-2 pt-2 border-t border-slate-200">
                <p className="text-[11px] font-black text-slate-700">
                  🔍 ഗ്രൂപ്പുകൾ കണ്ടെത്തുക &amp; ചേരുക ({exploreGroups.length})
                </p>
                {exploreGroups.map((grp) => (
                  <div
                    key={grp.id}
                    className="w-full rounded-2xl bg-white border border-slate-200 p-3 flex items-center gap-3"
                  >
                    <div className="w-11 h-11 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-xl shrink-0 overflow-hidden">
                      <FlexibleIconBadge icon={grp.iconEmoji} size={34} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-black text-slate-900 truncate">{grp.name}</p>
                      <p className="text-[10px] font-semibold text-slate-500 truncate">
                        {grp.descriptionMl} · {grp.memberCount} അംഗങ്ങൾ
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        sound.playSuccess();
                        const { groups: next, group } = joinOrOpenCommunityGroup({
                          communityGroupId: grp.id,
                          name: grp.name,
                          districtMl: grp.districtMl || 'മലബാർ',
                          mekhalaMl: grp.mekhalaMl || 'പഠന ഗ്രൂപ്പ്',
                          memberCount: grp.memberCount + 1,
                          selfDisplayName,
                        });
                        onGroupsChange(next);
                        onSelectGroupId(group.id);
                      }}
                      className="px-3 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-[10px] font-black shrink-0 cursor-pointer"
                    >
                      ചേരുക
                    </button>
                  </div>
                ))}
              </div>
            )}
          </>
          );
        })()}

        {/* SUB-TAB 2: COMPETITIVE STUDY CIRCLE PAGE */}
        {subTab === 'guild_page' && (
          <div className="space-y-3">
            <div className="rounded-2xl bg-gradient-to-br from-emerald-900 via-emerald-800 to-teal-800 text-white p-4 space-y-2">
              <div className="flex items-center gap-2">
                <Landmark className="w-5 h-5 text-amber-300 shrink-0" />
                <h4 className="text-sm font-black">
                  {activeStudyCircle ? activeStudyCircle.name : 'പഠന കൂട്ടായ്മ പേജ്'}
                </h4>
              </div>
              <p className="text-[11px] font-semibold text-emerald-100 leading-relaxed">
                പഠന കൂട്ടായ്മ എന്നത് പ്രതിവാര പഠന ലക്ഷ്യങ്ങളും പോയിന്റുകളും നേടുന്ന നിങ്ങളുടെ ഔദ്യോഗിക പഠന ടീം ആണ്. സാധാരണ ചാറ്റ് ഗ്രൂപ്പുകൾ പോലെ എത്ര വേണമെങ്കിലും ചാറ്റ് ഗ്രൂപ്പുകൾ ഉണ്ടാക്കാം, എന്നാൽ പഠന കൂട്ടായ്മ നിങ്ങളുടെ പ്രധാന പഠന പേജ് ആയി പ്രവർത്തിക്കും.
              </p>
              {activeStudyCircle ? (
                <div className="space-y-2.5 pt-1">
                  <div className="grid grid-cols-3 gap-2">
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
                  <button
                    type="button"
                    onClick={() => {
                      sound.playSuccess();
                      const { groups: next, group } = joinOrOpenCommunityGroup({
                        communityGroupId: `circle_${activeStudyCircle.id}`,
                        name: activeStudyCircle.name,
                        districtMl: activeStudyCircle.homeDistrictId,
                        mekhalaMl: 'പഠന കൂട്ടായ്മ',
                        memberCount: activeStudyCircle.members.length,
                        selfDisplayName,
                      });
                      onGroupsChange(next);
                      onSelectGroupId(group.id);
                    }}
                    className="w-full min-h-[40px] rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <span>💬 പഠന കൂട്ടായ്മ ചാറ്റ് തുറക്കൂ</span>
                  </button>
                </div>
              ) : (
                <p className="text-xs font-bold text-amber-200 pt-1">
                  ഇതുവരെ ഒരു പഠന കൂട്ടായ്മയിൽ ചേർന്നിട്ടില്ല — പഠന കൂട്ടായ്മ വിഭാഗത്തിൽ നിന്ന് ചേരാം.
                </p>
              )}
            </div>

            {activeStudyCircle && (
              <div className="rounded-2xl bg-white border border-slate-200 p-3.5 space-y-2">
                <p className="text-xs font-black text-slate-900">🏆 പഠന കൂട്ടായ്മ അംഗങ്ങളും നേട്ടങ്ങളും</p>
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

        {/* SUB-TAB 3: KERALA DISTRICT & LOCAL STUDY COMMUNITIES */}
        {subTab === 'communities' && (
          <div className="space-y-2.5">
            <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-3 text-[11px] font-bold text-emerald-950">
              📍 കേരളത്തിലെ ഓരോ ജില്ലയും അതിന് കീഴിലുള്ള പ്രാദേശിക പഠന കൂട്ടായ്മകളും പ്രത്യേക കമ്മ്യൂണിറ്റികളായി ക്രമീകരിച്ചിരിക്കുന്നു. നിങ്ങളുടെ ജില്ലയും കൂട്ടായ്മയും തിരഞ്ഞെടുത്ത് ചേരാം!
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
                          {dist.mekhalas.length} പഠന കൂട്ടായ്മകൾ · {dist.totalMembers} അംഗങ്ങൾ
                        </p>
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded-lg bg-white/20 text-[10px] font-black shrink-0">
                      {expanded ? 'അടയ്ക്കുക' : 'കൂട്ടായ്മകൾ കാണുക'}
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
              <span className="text-xs font-black">💬 പുതിയ ചാറ്റ് ഗ്രൂപ്പ് ഉണ്ടാക്കുക</span>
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
