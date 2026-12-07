/**
 * Full Messenger Ecosystem Store (WhatsApp / Signal / Instagram Inspired)
 *
 * Persists cleanly in localStorage:
 * 1. 3 Custom Aniconic Game Sticker Packs (SKSSF Ideals, Mahallu & Journey, Victory & Dua)
 * 2. Preset Chat Poll Templates (zero free-text required)
 * 3. Per-Thread Metadata (Pinned, Favorite, Muted, Archived, Unread Count, Custom Lists)
 * 4. Custom WhatsApp-style Chat Groups (create, settings, messages, polls, clear, leave)
 * 5. Stories / Status (STRICTLY earned achievements or preset emoji/dua cards — ZERO free text!)
 * 6. Broadcast Channels & Team/Guild Pages (bot-managed + user-creatable, interactive polls, settings & admins)
 * 7. Kerala District & Mekhala Communities (Thrissur, Malappuram, Kozhikode, Kannur, Palakkad, Ernakulam, etc.)
 */

import type { AvatarEmblemId } from './profileAvatar';
import { getCommunityPeerPool } from './communityPeersEngine';
import type {
  ChatActionAttachmentKind,
  ChatContactCardPayload,
  ChatGroupLinkCardPayload,
  ChatLessonCardPayload,
  ChatPaymentCardPayload,
  ChatPollCardPayload,
} from './ilmAndIbadahStore';

// ==================== 1. CUSTOM ANICONIC GAME STICKER PACKS ====================

export interface GameStickerItem {
  id: string;
  packId: string;
  titleMl: string;
  arabic?: string;
  badgeEmoji: string;
  bgGradient: string;
  borderHex: string;
  accentTextCls: string;
  shape: 'shield' | 'crescent' | 'lantern' | 'book' | 'star' | 'compass';
}

export interface GameStickerPack {
  id: string;
  nameMl: string;
  descMl: string;
  coverEmoji: string;
  stickers: GameStickerItem[];
}

export const GAME_STICKER_PACKS: GameStickerPack[] = [
  {
    id: 'skssf_ideals',
    nameMl: 'SKSSF ആദർശ പാക്ക്',
    descMl: 'വിജ്ഞാനം · വിനയം · സേവനം · ഇസ്‌ലാമിക സലാം',
    coverEmoji: '☪️',
    stickers: [
      {
        id: 'stk_salam',
        packId: 'skssf_ideals',
        titleMl: 'അസ്സലാമു അലൈക്കും',
        arabic: 'السَّلَامُ عَلَيْكُمْ',
        badgeEmoji: '🌙',
        bgGradient: 'linear-gradient(135deg, #065F46 0%, #0F766E 100%)',
        borderHex: '#34D399',
        accentTextCls: 'text-emerald-100',
        shape: 'crescent',
      },
      {
        id: 'stk_vijnyanam',
        packId: 'skssf_ideals',
        titleMl: 'വിജ്ഞാനം വെളിച്ചം',
        arabic: 'الْعِلْمُ نُورٌ',
        badgeEmoji: '📖',
        bgGradient: 'linear-gradient(135deg, #1E3A8A 0%, #2563EB 100%)',
        borderHex: '#93C5FD',
        accentTextCls: 'text-sky-100',
        shape: 'book',
      },
      {
        id: 'stk_vinayam',
        packId: 'skssf_ideals',
        titleMl: 'വിനയം അലങ്കാരം',
        arabic: 'التَّوَاضُعُ',
        badgeEmoji: '🌿',
        bgGradient: 'linear-gradient(135deg, #14532D 0%, #15803D 100%)',
        borderHex: '#86EFAC',
        accentTextCls: 'text-green-100',
        shape: 'shield',
      },
      {
        id: 'stk_sevanam',
        packId: 'skssf_ideals',
        titleMl: 'സേവനം സദാസമയം',
        arabic: 'الْخِدْمَةُ',
        badgeEmoji: '🛡️',
        bgGradient: 'linear-gradient(135deg, #0F766E 0%, #0284C7 100%)',
        borderHex: '#67E8F9',
        accentTextCls: 'text-cyan-100',
        shape: 'shield',
      },
      {
        id: 'stk_mashallah',
        packId: 'skssf_ideals',
        titleMl: 'മാഷാ അല്ലാഹ്!',
        arabic: 'مَا شَاءَ ٱللّٰهُ',
        badgeEmoji: '✨',
        bgGradient: 'linear-gradient(135deg, #7C2D12 0%, #D97706 100%)',
        borderHex: '#FDE68A',
        accentTextCls: 'text-amber-100',
        shape: 'star',
      },
      {
        id: 'stk_jazakallah',
        packId: 'skssf_ideals',
        titleMl: 'ജസാക്കല്ലാഹു ഖൈർ',
        arabic: 'جَزَاكَ ٱللّٰهُ خَيْرًا',
        badgeEmoji: '🤲',
        bgGradient: 'linear-gradient(135deg, #581C87 0%, #9333EA 100%)',
        borderHex: '#E9D5FF',
        accentTextCls: 'text-purple-100',
        shape: 'lantern',
      },
    ],
  },
  {
    id: 'mahallu_journey',
    nameMl: 'മഹല്ല് & യാത്ര പാക്ക്',
    descMl: 'ജീപ്പ് പ്രചാരണം · അൽബിർ പൂന്തോട്ടം · ജുമുഅ',
    coverEmoji: '🚙',
    stickers: [
      {
        id: 'stk_jeep',
        packId: 'mahallu_journey',
        titleMl: 'പ്രചാരണ ജീപ്പ് റെഡി!',
        badgeEmoji: '🚙',
        bgGradient: 'linear-gradient(135deg, #064E3B 0%, #047857 100%)',
        borderHex: '#6EE7B7',
        accentTextCls: 'text-emerald-100',
        shape: 'compass',
      },
      {
        id: 'stk_albirr',
        packId: 'mahallu_journey',
        titleMl: 'അൽബിർ പൂന്തോട്ടം',
        badgeEmoji: '🌺',
        bgGradient: 'linear-gradient(135deg, #9D174D 0%, #DB2777 100%)',
        borderHex: '#FBCFE8',
        accentTextCls: 'text-pink-100',
        shape: 'star',
      },
      {
        id: 'stk_jumuah',
        packId: 'mahallu_journey',
        titleMl: 'ജുമുഅ മുബാറക്',
        arabic: 'جُمُعَة مُبَارَكَة',
        badgeEmoji: '🕌',
        bgGradient: 'linear-gradient(135deg, #115E59 0%, #0D9488 100%)',
        borderHex: '#99F6E4',
        accentTextCls: 'text-teal-100',
        shape: 'crescent',
      },
      {
        id: 'stk_viqaya',
        packId: 'mahallu_journey',
        titleMl: 'വിഖായ ടീം സജ്ജം',
        badgeEmoji: '🦺',
        bgGradient: 'linear-gradient(135deg, #9A3412 0%, #EA580C 100%)',
        borderHex: '#FDBA74',
        accentTextCls: 'text-orange-100',
        shape: 'shield',
      },
      {
        id: 'stk_madrasa',
        packId: 'mahallu_journey',
        titleMl: 'മദ്രസ ക്ലാസ് സമയം',
        badgeEmoji: '📚',
        bgGradient: 'linear-gradient(135deg, #312E81 0%, #4F46E5 100%)',
        borderHex: '#C7D2FE',
        accentTextCls: 'text-indigo-100',
        shape: 'book',
      },
      {
        id: 'stk_compass',
        packId: 'mahallu_journey',
        titleMl: 'ഇൽമ് യാത്ര തുടരാം',
        badgeEmoji: '🧭',
        bgGradient: 'linear-gradient(135deg, #1E293B 0%, #334155 100%)',
        borderHex: '#CBD5E1',
        accentTextCls: 'text-slate-100',
        shape: 'compass',
      },
    ],
  },
  {
    id: 'victory_dua',
    nameMl: 'വിജയ & ദുആ പാക്ക്',
    descMl: 'ക്വിസ് ചാമ്പ്യൻ · 100% സ്കോർ · ബറക്കത്ത്',
    coverEmoji: '🏆',
    stickers: [
      {
        id: 'stk_perfect',
        packId: 'victory_dua',
        titleMl: '100% പെർഫെക്റ്റ്!',
        badgeEmoji: '💯',
        bgGradient: 'linear-gradient(135deg, #B45309 0%, #F59E0B 100%)',
        borderHex: '#FEF08A',
        accentTextCls: 'text-amber-50',
        shape: 'star',
      },
      {
        id: 'stk_champion',
        packId: 'victory_dua',
        titleMl: 'ക്വിസ് ചാമ്പ്യൻ!',
        badgeEmoji: '🏆',
        bgGradient: 'linear-gradient(135deg, #78350F 0%, #D97706 100%)',
        borderHex: '#FDE047',
        accentTextCls: 'text-yellow-100',
        shape: 'shield',
      },
      {
        id: 'stk_barakah',
        packId: 'victory_dua',
        titleMl: 'ബറക്കത്ത് ഉണ്ടാകട്ടെ',
        arabic: 'بَارَكَ ٱللّٰهُ فِيكَ',
        badgeEmoji: '🌟',
        bgGradient: 'linear-gradient(135deg, #065F46 0%, #059669 100%)',
        borderHex: '#A7F3D0',
        accentTextCls: 'text-emerald-100',
        shape: 'lantern',
      },
      {
        id: 'stk_ameen',
        packId: 'victory_dua',
        titleMl: 'ആമീൻ യാ റബ്ബ്',
        arabic: 'آمِينَ يَا رَبَّ الْعَالَمِينَ',
        badgeEmoji: '🤲',
        bgGradient: 'linear-gradient(135deg, #4C1D95 0%, #7C3AED 100%)',
        borderHex: '#DDD6FE',
        accentTextCls: 'text-violet-100',
        shape: 'crescent',
      },
      {
        id: 'stk_salah',
        packId: 'victory_dua',
        titleMl: 'നിസ്കാര സമയം!',
        arabic: 'حَيَّ عَلَى الصَّلَاةِ',
        badgeEmoji: '🕌',
        bgGradient: 'linear-gradient(135deg, #0E7490 0%, #0891B2 100%)',
        borderHex: '#A5F3FC',
        accentTextCls: 'text-cyan-100',
        shape: 'lantern',
      },
      {
        id: 'stk_ready_duel',
        packId: 'victory_dua',
        titleMl: 'ക്വിസ് പോരാട്ടത്തിന് തയ്യാർ!',
        badgeEmoji: '⚡',
        bgGradient: 'linear-gradient(135deg, #BE123C 0%, #E11D48 100%)',
        borderHex: '#FECDD3',
        accentTextCls: 'text-rose-100',
        shape: 'star',
      },
    ],
  },
];

export function findGameStickerById(stickerId?: string): GameStickerItem | undefined {
  if (!stickerId) return undefined;
  for (const pack of GAME_STICKER_PACKS) {
    const hit = pack.stickers.find((s) => s.id === stickerId);
    if (hit) return hit;
  }
  return undefined;
}

// ==================== 2. PRESET CHAT POLL TEMPLATES ====================

export interface PresetChatPollTemplate {
  id: string;
  questionMl: string;
  options: Array<{ id: string; labelMl: string }>;
}

export const CHAT_POLL_TEMPLATES: PresetChatPollTemplate[] = [
  {
    id: 'poll_next_mission',
    questionMl: 'അടുത്തതായി ഏത് 3D മിഷനാണ് ഒരുമിച്ച് കളിക്കേണ്ടത്?',
    options: [
      { id: 'opt_jeep', labelMl: '🚙 സമ്മേളന പ്രചാരണ ജീപ്പ്' },
      { id: 'opt_garden', labelMl: '🌺 അൽബിർ പൂന്തോട്ടം നനയ്ക്കൽ' },
      { id: 'opt_quiz', labelMl: '🧠 വേഗത ക്വിസ് ചലഞ്ച്' },
    ],
  },
  {
    id: 'poll_study_time',
    questionMl: 'നമ്മുടെ ഗ്രൂപ്പ് പഠന ക്വിസ് എപ്പോൾ വെക്കാം?',
    options: [
      { id: 'opt_morning', labelMl: '🌅 സുബ്ഹിക്ക് ശേഷം' },
      { id: 'opt_asr', labelMl: '🌤️ അസ്‌റിന് ശേഷം' },
      { id: 'opt_isha', labelMl: '🌙 ഇശാഇന് ശേഷം' },
    ],
  },
  {
    id: 'poll_favorite_wing',
    questionMl: 'ഏറ്റവും ഇഷ്ടപ്പെട്ട SKSSF വിംഗ് ഏതാണ്?',
    options: [
      { id: 'opt_viqaya', labelMl: '🦺 വിഖായ' },
      { id: 'opt_sahachari', labelMl: '💚 സഹചാരി' },
      { id: 'opt_trend', labelMl: '🎓 ട്രെൻഡ് (TREND)' },
      { id: 'opt_ibad', labelMl: '🕌 ഇബാദ് (IBAD)' },
    ],
  },
  {
    id: 'poll_lesson_revision',
    questionMl: 'ഇന്ന് ഏത് പാഠവിഭാഗം റിവിഷൻ ചെയ്യാം?',
    options: [
      { id: 'opt_history', labelMl: '📜 SKSSF ചരിത്രം' },
      { id: 'opt_aqeeda', labelMl: '☪️ അഖീദ & ആദർശം' },
      { id: 'opt_org', labelMl: '🏛️ സംഘടനാ ഘടന' },
    ],
  },
];

// ==================== 3. THREAD METADATA (PIN, FAVORITE, MUTE, ARCHIVE, UNREAD, CUSTOM LISTS) ====================

export interface ChatThreadMeta {
  pinned?: boolean;
  favorite?: boolean;
  muted?: boolean;
  archived?: boolean;
  /** Manual unread mark OR last-read timestamp for computing unread badge */
  markedUnread?: boolean;
  lastReadAt?: number;
  customLists?: string[];
}

const THREAD_META_KEY = 'skssf_messenger_thread_meta_v1';
const CUSTOM_LISTS_KEY = 'skssf_messenger_custom_lists_v1';

export function loadThreadMetaMap(): Record<string, ChatThreadMeta> {
  try {
    const raw = localStorage.getItem(THREAD_META_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, ChatThreadMeta>) : {};
  } catch {
    return {};
  }
}

export function saveThreadMetaMap(map: Record<string, ChatThreadMeta>): void {
  try {
    localStorage.setItem(THREAD_META_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota issues
  }
}

export function updateThreadMeta(
  threadId: string,
  updater: (prev: ChatThreadMeta) => ChatThreadMeta
): Record<string, ChatThreadMeta> {
  const map = loadThreadMetaMap();
  const next = { ...map, [threadId]: updater(map[threadId] || {}) };
  saveThreadMetaMap(next);
  return next;
}

export function markThreadRead(threadId: string, now = Date.now()): Record<string, ChatThreadMeta> {
  return updateThreadMeta(threadId, (prev) => ({
    ...prev,
    markedUnread: false,
    lastReadAt: now,
  }));
}

export function markAllThreadsRead(
  threadIds: string[],
  now = Date.now()
): Record<string, ChatThreadMeta> {
  const map = loadThreadMetaMap();
  const next = { ...map };
  for (const id of threadIds) {
    next[id] = {
      ...(next[id] || {}),
      markedUnread: false,
      lastReadAt: now,
    };
  }
  saveThreadMetaMap(next);
  return next;
}

export function toggleThreadPin(threadId: string): Record<string, ChatThreadMeta> {
  return updateThreadMeta(threadId, (prev) => ({ ...prev, pinned: !prev.pinned }));
}

export function toggleThreadFavorite(threadId: string): Record<string, ChatThreadMeta> {
  return updateThreadMeta(threadId, (prev) => ({ ...prev, favorite: !prev.favorite }));
}

export function toggleThreadMute(threadId: string): Record<string, ChatThreadMeta> {
  return updateThreadMeta(threadId, (prev) => ({ ...prev, muted: !prev.muted }));
}

export function toggleThreadArchive(threadId: string): Record<string, ChatThreadMeta> {
  return updateThreadMeta(threadId, (prev) => ({ ...prev, archived: !prev.archived }));
}

export function toggleThreadMarkedUnread(threadId: string): Record<string, ChatThreadMeta> {
  return updateThreadMeta(threadId, (prev) => ({
    ...prev,
    markedUnread: !prev.markedUnread,
  }));
}

export function toggleThreadInCustomList(
  threadId: string,
  listName: string
): Record<string, ChatThreadMeta> {
  return updateThreadMeta(threadId, (prev) => {
    const current = prev.customLists || [];
    const exists = current.includes(listName);
    return {
      ...prev,
      customLists: exists ? current.filter((x) => x !== listName) : [...current, listName],
    };
  });
}

export function loadCustomChatLists(): string[] {
  try {
    const raw = localStorage.getItem(CUSTOM_LISTS_KEY);
    if (!raw) return ['പഠന സുഹൃത്തുക്കൾ', 'ക്വിസ് ടീം'];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return ['പഠന സുഹൃത്തുക്കൾ', 'ക്വിസ് ടീം'];
  }
}

export function createCustomChatList(name: string): string[] {
  const clean = name.trim().slice(0, 28);
  const current = loadCustomChatLists();
  if (!clean || current.includes(clean)) return current;
  const next = [...current, clean];
  try {
    localStorage.setItem(CUSTOM_LISTS_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function computePeerUnreadCount(
  meta: ChatThreadMeta | undefined,
  incomingTimestamps: number[]
): number {
  const lastReadAt = meta?.lastReadAt ?? 0;
  const freshIncoming = incomingTimestamps.filter((ts) => ts > lastReadAt).length;
  if (freshIncoming > 0) return freshIncoming;
  return meta?.markedUnread ? 1 : 0;
}

// ==================== 4. CUSTOM WHATSAPP-STYLE CHAT GROUPS ====================

export interface CustomGroupMessage {
  id: string;
  senderUserId: string;
  senderName: string;
  senderAvatarId: AvatarEmblemId;
  isSelf: boolean;
  sentAt: number;
  presetId?: string;
  arabic?: string;
  labelMl: string;
  actionKind?: ChatActionAttachmentKind;
  actionBadgeMl?: string;
  replyTo?: { msgId: string; senderName: string; previewMl: string; presetId?: string };
  contactCard?: ChatContactCardPayload;
  groupLinkCard?: ChatGroupLinkCardPayload;
  lessonCard?: ChatLessonCardPayload;
  pollCard?: ChatPollCardPayload;
  paymentCard?: ChatPaymentCardPayload;
  stickerId?: string;
}

export interface CustomChatGroup {
  id: string;
  name: string;
  descriptionMl: string;
  iconEmoji: string;
  kind: 'chat_group' | 'community';
  districtMl?: string;
  mekhalaMl?: string;
  adminIds: string[];
  memberNames: string[];
  memberCount: number;
  joined: boolean;
  createdAt: number;
  achievementsMl: string[];
  messages: CustomGroupMessage[];
}

const CUSTOM_GROUPS_KEY = 'skssf_messenger_custom_groups_v1';

function buildSeededChatGroups(): CustomChatGroup[] {
  const now = Date.now();
  const peers = getCommunityPeerPool(8, 17);
  const p1 = peers[0];
  const p2 = peers[1];
  const p3 = peers[2];
  return [
    {
      id: 'grp_kerala_ilm_circle',
      name: 'ഇൽമ് പഠന ചാറ്റ് ഗ്രൂപ്പ്',
      descriptionMl: 'ദൈനംദിന പാഠങ്ങളും ക്വിസ് ചർച്ചകളും സലാമുകളും പങ്കുവെക്കുന്ന സുരക്ഷിത ചാറ്റ് ഗ്രൂപ്പ്.',
      iconEmoji: '📚',
      kind: 'chat_group',
      adminIds: ['self', p1?.userId || 'peer_admin_1'],
      memberNames: [p1?.displayName || 'മുഹമ്മദ് അനസ്', p2?.displayName || 'അബ്ദുൽ ഹമീദ്', p3?.displayName || 'ഫാത്തിമ നസ്‌റിൻ'],
      memberCount: 24,
      joined: true,
      createdAt: now - 5 * 86400_000,
      achievementsMl: [
        '🏆 ഈ ആഴ്ച 140 പാഠങ്ങൾ ഗ്രൂപ്പ് അംഗങ്ങൾ പൂർത്തിയാക്കി',
        '✨ 100% പെർഫെക്റ്റ് ക്വിസ് ബാഡ്ജ് നേടിയ 9 അംഗങ്ങൾ',
      ],
      messages: [
        {
          id: 'gm_seed_1',
          senderUserId: p1?.userId || 'peer_1',
          senderName: p1?.displayName || 'മുഹമ്മദ് അനസ്',
          senderAvatarId: p1?.avatarEmblemId || 'crescent_emerald',
          isSelf: false,
          sentAt: now - 3200_000,
          arabic: 'السَّلَامُ عَلَيْكُمْ وَرَحْمَةُ ٱللّٰهِ',
          labelMl: 'അസ്സലാമു അലൈക്കും! ഇന്നത്തെ പാഠം എല്ലാവരും വായിച്ചോ?',
        },
        {
          id: 'gm_seed_2',
          senderUserId: p2?.userId || 'peer_2',
          senderName: p2?.displayName || 'അബ്ദുൽ ഹമീദ്',
          senderAvatarId: p2?.avatarEmblemId || 'lantern_gold',
          isSelf: false,
          sentAt: now - 1400_000,
          labelMl: 'അടുത്തതായി ഏത് 3D മിഷനാണ് ഒരുമിച്ച് കളിക്കേണ്ടത്?',
          actionKind: 'chat_poll',
          actionBadgeMl: '📊 ഗ്രൂപ്പ് പോൾ',
          pollCard: {
            questionMl: 'അടുത്തതായി ഏത് 3D മിഷനാണ് ഒരുമിച്ച് കളിക്കേണ്ടത്?',
            options: [
              { id: 'opt_jeep', labelMl: '🚙 സമ്മേളന പ്രചാരണ ജീപ്പ്', votes: 7 },
              { id: 'opt_garden', labelMl: '🌺 അൽബിർ പൂന്തോട്ടം നനയ്ക്കൽ', votes: 9 },
              { id: 'opt_quiz', labelMl: '🧠 വേഗത ക്വിസ് ചലഞ്ച്', votes: 5 },
            ],
          },
        },
      ],
    },
    {
      id: 'grp_viqaya_seva',
      name: 'വിഖായ & മഹല്ല് ചങ്ങാതിമാർ',
      descriptionMl: 'സേവന സന്ദേശങ്ങളും 3D സിറ്റി മിഷൻ അപ്ഡേറ്റുകളും പങ്കുവെക്കുന്ന ചാറ്റ് ഗ്രൂപ്പ്.',
      iconEmoji: '🦺',
      kind: 'chat_group',
      adminIds: [p3?.userId || 'peer_admin_2'],
      memberNames: [p3?.displayName || 'ഫാത്തിമ നസ്‌റിൻ', p1?.displayName || 'മുഹമ്മദ് അനസ്'],
      memberCount: 18,
      joined: true,
      createdAt: now - 3 * 86400_000,
      achievementsMl: [
        '🌿 അൽബിർ പൂന്തോട്ട മിഷൻ 50 തവണ പൂർത്തിയാക്കി',
      ],
      messages: [
        {
          id: 'gm_seed_3',
          senderUserId: p3?.userId || 'peer_3',
          senderName: p3?.displayName || 'ഫാത്തിമ നസ്‌റിൻ',
          senderAvatarId: p3?.avatarEmblemId || 'book_sapphire',
          isSelf: false,
          sentAt: now - 900_000,
          labelMl: 'വിഖായ ടീം സജ്ജം',
          actionKind: 'sticker',
          actionBadgeMl: '🎨 സ്റ്റിക്കർ',
          stickerId: 'stk_viqaya',
        },
      ],
    },
  ];
}

export function loadCustomChatGroups(): CustomChatGroup[] {
  try {
    const raw = localStorage.getItem(CUSTOM_GROUPS_KEY);
    if (!raw) {
      const seeded = buildSeededChatGroups();
      saveCustomChatGroups(seeded);
      return seeded;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      const seeded = buildSeededChatGroups();
      saveCustomChatGroups(seeded);
      return seeded;
    }
    return parsed as CustomChatGroup[];
  } catch {
    return buildSeededChatGroups();
  }
}

export function saveCustomChatGroups(groups: CustomChatGroup[]): void {
  try {
    localStorage.setItem(CUSTOM_GROUPS_KEY, JSON.stringify(groups));
  } catch {
    // ignore
  }
}

export function createCustomChatGroup(params: {
  name: string;
  descriptionMl: string;
  iconEmoji: string;
  selfUserId: string;
  selfDisplayName: string;
  invitedMemberNames: string[];
  kind?: 'chat_group' | 'community';
  districtMl?: string;
  mekhalaMl?: string;
}): { groups: CustomChatGroup[]; created: CustomChatGroup } {
  const now = Date.now();
  const created: CustomChatGroup = {
    id: `grp_${now}_${Math.floor(Math.random() * 999)}`,
    name: params.name.trim().slice(0, 42) || 'പുതിയ പഠന ഗ്രൂപ്പ്',
    descriptionMl:
      params.descriptionMl.trim().slice(0, 140) ||
      'വിജ്ഞാനവും സൗഹൃദവും പങ്കുവെക്കുന്ന സുരക്ഷിത ചാറ്റ് ഗ്രൂപ്പ്.',
    iconEmoji: params.iconEmoji || '💬',
    kind: params.kind || 'chat_group',
    districtMl: params.districtMl,
    mekhalaMl: params.mekhalaMl,
    adminIds: [params.selfUserId],
    memberNames: [params.selfDisplayName, ...params.invitedMemberNames],
    memberCount: 1 + params.invitedMemberNames.length,
    joined: true,
    createdAt: now,
    achievementsMl: ['🎉 പുതിയ ചാറ്റ് ഗ്രൂപ്പ് ആരംഭിച്ചു'],
    messages: [
      {
        id: `gm_init_${now}`,
        senderUserId: params.selfUserId,
        senderName: params.selfDisplayName,
        senderAvatarId: 'crescent_star',
        isSelf: true,
        sentAt: now,
        arabic: 'بِسْمِ ٱللّٰهِ ٱلرَّحْمٰنِ ٱلرَّحِيمِ',
        labelMl: `"${params.name.trim() || 'പുതിയ പഠന ഗ്രൂപ്പ്'}" ഗ്രൂപ്പിലേക്ക് എല്ലാവർക്കും സ്വാഗതം!`,
      },
    ],
  };
  const next = [created, ...loadCustomChatGroups()];
  saveCustomChatGroups(next);
  return { groups: next, created };
}

export function updateCustomChatGroupSettings(
  groupId: string,
  patch: { name?: string; descriptionMl?: string; iconEmoji?: string; adminIds?: string[] }
): CustomChatGroup[] {
  const groups = loadCustomChatGroups();
  const next = groups.map((g) => {
    if (g.id !== groupId) return g;
    return {
      ...g,
      name: patch.name !== undefined ? patch.name.trim().slice(0, 42) || g.name : g.name,
      descriptionMl:
        patch.descriptionMl !== undefined
          ? patch.descriptionMl.trim().slice(0, 140) || g.descriptionMl
          : g.descriptionMl,
      iconEmoji: patch.iconEmoji || g.iconEmoji,
      adminIds: patch.adminIds || g.adminIds,
    };
  });
  saveCustomChatGroups(next);
  return next;
}

export function sendCustomGroupMessage(
  groupId: string,
  msg: Omit<CustomGroupMessage, 'id' | 'sentAt'>
): CustomChatGroup[] {
  const now = Date.now();
  const full: CustomGroupMessage = {
    ...msg,
    id: `gm_${now}_${Math.floor(Math.random() * 9999)}`,
    sentAt: now,
  };
  const groups = loadCustomChatGroups();
  const next = groups.map((g) =>
    g.id === groupId
      ? { ...g, joined: true, messages: [...g.messages, full].slice(-120) }
      : g
  );
  saveCustomChatGroups(next);
  return next;
}

export function voteOnCustomGroupPoll(
  groupId: string,
  msgId: string,
  optionId: string
): CustomChatGroup[] {
  const groups = loadCustomChatGroups();
  const next = groups.map((g) => {
    if (g.id !== groupId) return g;
    return {
      ...g,
      messages: g.messages.map((m) => {
        if (m.id !== msgId || !m.pollCard) return m;
        const prevVote = m.pollCard.myVoteOptionId;
        if (prevVote === optionId) return m;
        return {
          ...m,
          pollCard: {
            ...m.pollCard,
            myVoteOptionId: optionId,
            options: m.pollCard.options.map((opt) => {
              let votes = opt.votes;
              if (opt.id === prevVote) votes = Math.max(0, votes - 1);
              if (opt.id === optionId) votes += 1;
              return { ...opt, votes };
            }),
          },
        };
      }),
    };
  });
  saveCustomChatGroups(next);
  return next;
}

export function clearCustomGroupMessages(groupId: string): CustomChatGroup[] {
  const groups = loadCustomChatGroups();
  const next = groups.map((g) => (g.id === groupId ? { ...g, messages: [] } : g));
  saveCustomChatGroups(next);
  return next;
}

export function leaveCustomChatGroup(groupId: string): CustomChatGroup[] {
  const groups = loadCustomChatGroups();
  const next = groups.map((g) =>
    g.id === groupId
      ? { ...g, joined: false, memberCount: Math.max(1, g.memberCount - 1) }
      : g
  );
  saveCustomChatGroups(next);
  return next;
}

export function joinOrOpenCommunityGroup(params: {
  communityGroupId: string;
  name: string;
  districtMl: string;
  mekhalaMl: string;
  memberCount: number;
  selfDisplayName: string;
}): { groups: CustomChatGroup[]; group: CustomChatGroup } {
  const existing = loadCustomChatGroups();
  const found = existing.find((g) => g.id === params.communityGroupId);
  if (found) {
    const next = existing.map((g) => (g.id === found.id ? { ...g, joined: true } : g));
    saveCustomChatGroups(next);
    return { groups: next, group: { ...found, joined: true } };
  }
  const now = Date.now();
  const peers = getCommunityPeerPool(6, params.name.length + 11);
  const lead = peers[0];
  const created: CustomChatGroup = {
    id: params.communityGroupId,
    name: params.name,
    descriptionMl: `${params.districtMl} ജില്ല · ${params.mekhalaMl} മേഖലാ കമ്മ്യൂണിറ്റി ചാറ്റ്.`,
    iconEmoji: '🏛️',
    kind: 'community',
    districtMl: params.districtMl,
    mekhalaMl: params.mekhalaMl,
    adminIds: [lead?.userId || 'comm_admin'],
    memberNames: [lead?.displayName || 'മേഖലാ കോർഡിനേറ്റർ', params.selfDisplayName],
    memberCount: params.memberCount,
    joined: true,
    createdAt: now - 86400_000,
    achievementsMl: [
      `📍 ${params.districtMl} ജില്ലയിലെ സജീവ മേഖലാ പഠന കമ്മ്യൂണിറ്റി`,
    ],
    messages: [
      {
        id: `cm_welcome_${now}`,
        senderUserId: lead?.userId || 'comm_admin',
        senderName: lead?.displayName || 'മേഖലാ കോർഡിനേറ്റർ',
        senderAvatarId: lead?.avatarEmblemId || 'shield_gold',
        isSelf: false,
        sentAt: now - 1800_000,
        arabic: 'السَّلَامُ عَلَيْكُمْ',
        labelMl: `${params.districtMl} — ${params.mekhalaMl} മേഖലാ കമ്മ്യൂണിറ്റിയിലേക്ക് സ്വാഗതം!`,
      },
    ],
  };
  const next = [created, ...existing];
  saveCustomChatGroups(next);
  return { groups: next, group: created };
}

// ==================== 5. STORIES / STATUS (STRICTLY ACHIEVEMENTS & EMOJI CARDS — ZERO FREE TEXT) ====================

export interface MessengerStory {
  id: string;
  authorUserId: string;
  authorName: string;
  authorAvatarId: AvatarEmblemId;
  isSelf?: boolean;
  kind: 'achievement' | 'emoji_dua';
  emoji: string;
  headlineMl: string;
  arabic?: string;
  sublineMl: string;
  bgGradient: string;
  createdAt: number;
  viewed: boolean;
  myReaction?: string;
}

export interface PresetEmojiStoryCard {
  id: string;
  emoji: string;
  headlineMl: string;
  arabic?: string;
  sublineMl: string;
  bgGradient: string;
}

export const PRESET_EMOJI_STORIES: PresetEmojiStoryCard[] = [
  {
    id: 'st_jumuah',
    emoji: '🕌✨',
    headlineMl: 'ജുമുഅ മുബാറക്',
    arabic: 'جُمُعَة مُبَارَكَة',
    sublineMl: 'എല്ലാ സുഹൃത്തുക്കൾക്കും അനുഗ്രഹീതമായ ദിനം നേരുന്നു',
    bgGradient: 'linear-gradient(155deg, #065F46 0%, #0D9488 100%)',
  },
  {
    id: 'st_ilm',
    emoji: '📖🌟',
    headlineMl: 'ഇന്നത്തെ പഠനം തുടങ്ങി!',
    arabic: 'رَبِّ زِدْنِي عِلْمًا',
    sublineMl: 'അറിവിന്റെ വഴിയിൽ പുതിയൊരു ചുവട്',
    bgGradient: 'linear-gradient(155deg, #1E3A8A 0%, #4F46E5 100%)',
  },
  {
    id: 'st_dua',
    emoji: '🤲🌙',
    headlineMl: 'ദുആയിൽ ഓർക്കണേ',
    arabic: 'بَارَكَ ٱللّٰهُ فِيكُمْ',
    sublineMl: 'നന്മയ്ക്കും വിജയത്തിനും വേണ്ടി പ്രാർത്ഥിക്കാം',
    bgGradient: 'linear-gradient(155deg, #581C87 0%, #9333EA 100%)',
  },
  {
    id: 'st_albirr',
    emoji: '🌺💧',
    headlineMl: 'അൽബിർ പൂന്തോട്ട മിഷൻ',
    sublineMl: 'മദ്രസ പൂന്തോട്ടം നനച്ച് സേവനം പൂർത്തിയാക്കി!',
    bgGradient: 'linear-gradient(155deg, #9D174D 0%, #EC4899 100%)',
  },
  {
    id: 'st_jeep',
    emoji: '🚙📢',
    headlineMl: 'പ്രചാരണ യാത്ര വിജയം!',
    sublineMl: 'കേരള സിറ്റിയിലൂടെ അനൗൺസ്‌മെന്റ് പൂർത്തിയാക്കി',
    bgGradient: 'linear-gradient(155deg, #9A3412 0%, #F59E0B 100%)',
  },
  {
    id: 'st_alhamdulillah',
    emoji: '💚✨',
    headlineMl: 'അൽഹംദുലില്ലാഹ്',
    arabic: 'الْحَمْدُ لِلّٰهِ رَبِّ الْعَالَمِينَ',
    sublineMl: 'എല്ലാ അനുഗ്രഹങ്ങൾക്കും അല്ലാഹുവിന് സ്തുതി',
    bgGradient: 'linear-gradient(155deg, #14532D 0%, #16A34A 100%)',
  },
];

const STORIES_KEY = 'skssf_messenger_stories_v1';

function buildSeededStories(): MessengerStory[] {
  const now = Date.now();
  const peers = getCommunityPeerPool(6, 29);
  const templates = [
    {
      kind: 'achievement' as const,
      emoji: '🏆📚',
      headlineMl: '100% ക്വിസ് വിജയം!',
      arabic: 'الْحَمْدُ لِلّٰهِ',
      sublineMl: 'തുടർച്ചയായി 5 പാഠങ്ങൾ 100% മാർക്കോടെ പൂർത്തിയാക്കി',
      bgGradient: 'linear-gradient(155deg, #B45309 0%, #D97706 100%)',
    },
    {
      kind: 'emoji_dua' as const,
      emoji: '🌙🤲',
      headlineMl: 'അസ്സലാമു അലൈക്കും',
      arabic: 'السَّلَامُ عَلَيْكُمْ',
      sublineMl: 'എല്ലാവർക്കും സമാധാനവും ബറക്കത്തും ഉണ്ടാകട്ടെ',
      bgGradient: 'linear-gradient(155deg, #065F46 0%, #0F766E 100%)',
    },
    {
      kind: 'achievement' as const,
      emoji: '🌺💧',
      headlineMl: 'അൽബിർ പൂന്തോട്ട സേവനം!',
      sublineMl: '3D മദ്രസ ഗാർഡൻ മിഷൻ 3 സ്റ്റാറോടെ ജയിച്ചു',
      bgGradient: 'linear-gradient(155deg, #831843 0%, #DB2777 100%)',
    },
    {
      kind: 'achievement' as const,
      emoji: '🚙📢',
      headlineMl: 'പ്രചാരണ ജീപ്പ് ചാമ്പ്യൻ',
      sublineMl: 'എല്ലാ മഹല്ലുകളിലും സമ്മേളന അനൗൺസ്‌മെന്റ് എത്തിച്ചു',
      bgGradient: 'linear-gradient(155deg, #1E3A8A 0%, #2563EB 100%)',
    },
    {
      kind: 'emoji_dua' as const,
      emoji: '📖✨',
      headlineMl: 'വിജ്ഞാനം വെളിച്ചമാണ്',
      arabic: 'رَبِّ زِدْنِي عِلْمًا',
      sublineMl: 'ഇന്നത്തെ ഇൽമ് ടാർഗെറ്റ് പൂർത്തിയാക്കി!',
      bgGradient: 'linear-gradient(155deg, #4C1D95 0%, #7C3AED 100%)',
    },
  ];

  return templates.map((t, idx) => {
    const p = peers[idx];
    return {
      id: `story_seed_${idx}`,
      authorUserId: p?.userId || `story_peer_${idx}`,
      authorName: p?.displayName || 'സഹപാഠി',
      authorAvatarId: p?.avatarEmblemId || 'crescent_emerald',
      kind: t.kind,
      emoji: t.emoji,
      headlineMl: t.headlineMl,
      arabic: t.arabic,
      sublineMl: t.sublineMl,
      bgGradient: t.bgGradient,
      createdAt: now - (idx + 1) * 1800_000,
      viewed: false,
    };
  });
}

export function loadMessengerStories(): MessengerStory[] {
  try {
    const raw = localStorage.getItem(STORIES_KEY);
    if (!raw) {
      const seeded = buildSeededStories();
      saveMessengerStories(seeded);
      return seeded;
    }
    const parsed = JSON.parse(raw) as MessengerStory[];
    if (!Array.isArray(parsed) || parsed.length === 0) {
      const seeded = buildSeededStories();
      saveMessengerStories(seeded);
      return seeded;
    }
    // Auto-expire stories older than 24h (re-seed bot stories if all expired)
    const now = Date.now();
    const fresh = parsed.filter((s) => now - s.createdAt < 24 * 3600_000);
    if (fresh.length === 0) {
      const seeded = buildSeededStories();
      saveMessengerStories(seeded);
      return seeded;
    }
    return fresh;
  } catch {
    return buildSeededStories();
  }
}

export function saveMessengerStories(stories: MessengerStory[]): void {
  try {
    localStorage.setItem(STORIES_KEY, JSON.stringify(stories.slice(0, 24)));
  } catch {
    // ignore
  }
}

export function postPresetStory(params: {
  selfUserId: string;
  selfDisplayName: string;
  selfAvatarId: AvatarEmblemId;
  kind: 'achievement' | 'emoji_dua';
  emoji: string;
  headlineMl: string;
  arabic?: string;
  sublineMl: string;
  bgGradient: string;
}): MessengerStory[] {
  const now = Date.now();
  const story: MessengerStory = {
    id: `story_self_${now}`,
    authorUserId: params.selfUserId,
    authorName: params.selfDisplayName,
    authorAvatarId: params.selfAvatarId,
    isSelf: true,
    kind: params.kind,
    emoji: params.emoji,
    headlineMl: params.headlineMl,
    arabic: params.arabic,
    sublineMl: params.sublineMl,
    bgGradient: params.bgGradient,
    createdAt: now,
    viewed: true,
  };
  const next = [story, ...loadMessengerStories()];
  saveMessengerStories(next);
  return next;
}

export function markStoryViewed(storyId: string): MessengerStory[] {
  const next = loadMessengerStories().map((s) => (s.id === storyId ? { ...s, viewed: true } : s));
  saveMessengerStories(next);
  return next;
}

export function reactToStory(storyId: string, emoji: string): MessengerStory[] {
  const next = loadMessengerStories().map((s) =>
    s.id === storyId ? { ...s, myReaction: s.myReaction === emoji ? undefined : emoji } : s
  );
  saveMessengerStories(next);
  return next;
}

// ==================== 6. BROADCAST CHANNELS & TEAM/GUILD PAGES (WITH VOTING POLLS & SETTINGS) ====================

export interface ChannelPoll {
  questionMl: string;
  options: Array<{ id: string; labelMl: string; votes: number }>;
  myVoteOptionId?: string;
}

export interface ChannelPostItem {
  id: string;
  postedAt: number;
  badgeMl: string;
  headlineMl: string;
  bodyMl: string;
  poll?: ChannelPoll;
}

export interface MessengerChannel {
  id: string;
  kind: 'channel' | 'page';
  name: string;
  descriptionMl: string;
  iconEmoji: string;
  followersCount: number;
  following: boolean;
  isOwnedByUser?: boolean;
  admins: string[];
  verified?: boolean;
  posts: ChannelPostItem[];
}

const CHANNELS_KEY = 'skssf_messenger_channels_v1';

function buildSeededChannels(): MessengerChannel[] {
  const now = Date.now();
  return [
    {
      id: 'ch_skssf_state',
      kind: 'channel',
      name: 'SKSSF വിജ്ഞാന ചാനൽ',
      descriptionMl: 'ഔദ്യോഗിക പാഠ്യ അപ്ഡേറ്റുകളും ആഴ്ചതോറുമുള്ള വോട്ടിംഗ് പോളുകളും.',
      iconEmoji: '📢',
      followersCount: 1420,
      following: true,
      verified: true,
      admins: ['സ്റ്റേറ്റ് കോർഡിനേറ്റർ', 'വിജ്ഞാന ഡെസ്ക്'],
      posts: [
        {
          id: 'chp_1',
          postedAt: now - 3600_000,
          badgeMl: '🗺️ 3D സിറ്റി അപ്ഡേറ്റ്',
          headlineMl: 'അൽബിർ പൂന്തോട്ടം 3D മിഷൻ ലൈവായി!',
          bodyMl: 'എല്ലാ പഠിതാക്കൾക്കും ഇപ്പോൾ മദ്രസ പൂന്തോട്ടം നനയ്ക്കുന്ന പുതിയ 3D വാക്കിംഗ് മിഷൻ കളിക്കാം.',
          poll: {
            questionMl: 'അടുത്തതായി ഏത് വാഹനം 3D സിറ്റിയിൽ ആദ്യം വരണം?',
            options: [
              { id: 'v_cycle', labelMl: '🚲 സൈക്കിൾ & സ്കൂട്ടർ', votes: 148 },
              { id: 'v_amb', labelMl: '🚑 വിഖായ ആംബുലൻസ്', votes: 215 },
              { id: 'v_heli', labelMl: '🚁 റെസ്ക്യൂ ഹെലികോപ്റ്റർ', votes: 179 },
            ],
          },
        },
        {
          id: 'chp_2',
          postedAt: now - 12 * 3600_000,
          badgeMl: '📚 പ്രതിവാര ക്വിസ്',
          headlineMl: '62 പാഠങ്ങളുടെ മെഗാ റിവിഷൻ വാരം',
          bodyMl: 'ഓരോ പാഠം പൂർത്തിയാക്കുമ്പോഴും അധിക സിൽവർ & ഗോൾഡ് നാണയങ്ങൾ സ്വന്തമാക്കൂ!',
        },
      ],
    },
    {
      id: 'pg_thrissur_page',
      kind: 'page',
      name: 'തൃശ്ശൂർ ജില്ലാ പഠന പേജ്',
      descriptionMl: 'തൃശ്ശൂർ ജില്ലയിലെ മേഖലാ ക്വിസ് വിജയികളും ടീം നേട്ടങ്ങളും.',
      iconEmoji: '🏛️',
      followersCount: 685,
      following: true,
      verified: true,
      admins: ['തൃശ്ശൂർ ജില്ലാ അഡ്മിൻ'],
      posts: [
        {
          id: 'chp_3',
          postedAt: now - 5400_000,
          badgeMl: '🏆 ജില്ലാ നേട്ടം',
          headlineMl: 'ചാവക്കാട് & കൊടുങ്ങല്ലൂർ മേഖലകൾ മുന്നിൽ!',
          bodyMl: 'ഈ ആഴ്ചയിലെ പഠന പോയിന്റുകളിൽ തൃശ്ശൂർ ജില്ല മികച്ച മുന്നേറ്റം നടത്തി.',
          poll: {
            questionMl: 'ജില്ലാ ഓൺലൈൻ ക്വിസ് ഏത് ദിവസം നടത്താം?',
            options: [
              { id: 'd_fri', labelMl: '🕌 വെള്ളി രാത്രി 8:30', votes: 84 },
              { id: 'd_sat', labelMl: '🌟 ശനി രാത്രി 8:30', votes: 112 },
              { id: 'd_sun', labelMl: '☀️ ഞായർ വൈകുന്നേരം 5:00', votes: 63 },
            ],
          },
        },
      ],
    },
    {
      id: 'ch_viqaya_seva',
      kind: 'channel',
      name: 'വിഖായ & സഹചാരി ചാനൽ',
      descriptionMl: 'സേവന സന്ദേശങ്ങളും സന്നദ്ധ പ്രവർത്തനങ്ങളുടെ പ്രതിവാര പോളുകളും.',
      iconEmoji: '🦺',
      followersCount: 940,
      following: false,
      verified: true,
      admins: ['വിഖായ സ്റ്റേറ്റ് ഡെസ്ക്'],
      posts: [
        {
          id: 'chp_4',
          postedAt: now - 7200_000,
          badgeMl: '💚 സേവന പോൾ',
          headlineMl: 'സഹചാരി സേവന ക്യാമ്പ് മുൻഗണന',
          bodyMl: 'ഏത് സേവന മിഷനാണ് അടുത്തതായി ഗെയിമിൽ ഉൾപ്പെടുത്തേണ്ടത് എന്ന് വോട്ട് ചെയ്യൂ.',
          poll: {
            questionMl: 'നിങ്ങളുടെ വോട്ട് ഏത് വിഖായ മിഷന്?',
            options: [
              { id: 'm_blood', labelMl: '🩸 സഹചാരി റിലീഫ് വിതരണം', votes: 132 },
              { id: 'm_clean', labelMl: '🌿 ഹരിത മഹല്ല് ശുചീകരണം', votes: 109 },
            ],
          },
        },
      ],
    },
  ];
}

export function loadMessengerChannels(): MessengerChannel[] {
  try {
    const raw = localStorage.getItem(CHANNELS_KEY);
    if (!raw) {
      const seeded = buildSeededChannels();
      saveMessengerChannels(seeded);
      return seeded;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      const seeded = buildSeededChannels();
      saveMessengerChannels(seeded);
      return seeded;
    }
    return parsed as MessengerChannel[];
  } catch {
    return buildSeededChannels();
  }
}

export function saveMessengerChannels(channels: MessengerChannel[]): void {
  try {
    localStorage.setItem(CHANNELS_KEY, JSON.stringify(channels));
  } catch {
    // ignore
  }
}

export function createMessengerChannel(params: {
  kind: 'channel' | 'page';
  name: string;
  descriptionMl: string;
  iconEmoji: string;
  ownerDisplayName: string;
}): { channels: MessengerChannel[]; created: MessengerChannel } {
  const now = Date.now();
  const created: MessengerChannel = {
    id: `${params.kind}_${now}_${Math.floor(Math.random() * 999)}`,
    kind: params.kind,
    name: params.name.trim().slice(0, 44) || (params.kind === 'page' ? 'പുതിയ പഠന പേജ്' : 'പുതിയ ചാനൽ'),
    descriptionMl:
      params.descriptionMl.trim().slice(0, 150) ||
      'അറിവും നേട്ടങ്ങളും പോളുകളും പങ്കുവെക്കുന്ന ഔദ്യോഗിക പേജ്.',
    iconEmoji: params.iconEmoji || (params.kind === 'page' ? '🛡️' : '📢'),
    followersCount: 1,
    following: true,
    isOwnedByUser: true,
    admins: [params.ownerDisplayName],
    posts: [
      {
        id: `chp_init_${now}`,
        postedAt: now,
        badgeMl: params.kind === 'page' ? '🛡️ പുതിയ പേജ്' : '📢 പുതിയ ചാനൽ',
        headlineMl: `${params.name.trim() || 'പുതിയ ചാനൽ'} ആരംഭിച്ചു!`,
        bodyMl: 'എല്ലാ സുഹൃത്തുക്കൾക്കും സ്വാഗതം! പുതിയ പഠന നേട്ടങ്ങളും വോട്ടിംഗ് പോളുകളും ഇവിടെ പങ്കുവെക്കും.',
      },
    ],
  };
  const next = [created, ...loadMessengerChannels()];
  saveMessengerChannels(next);
  return { channels: next, created };
}

export function updateChannelSettings(
  channelId: string,
  patch: { name?: string; descriptionMl?: string; iconEmoji?: string; admins?: string[] }
): MessengerChannel[] {
  const next = loadMessengerChannels().map((ch) => {
    if (ch.id !== channelId) return ch;
    return {
      ...ch,
      name: patch.name !== undefined ? patch.name.trim().slice(0, 44) || ch.name : ch.name,
      descriptionMl:
        patch.descriptionMl !== undefined
          ? patch.descriptionMl.trim().slice(0, 150) || ch.descriptionMl
          : ch.descriptionMl,
      iconEmoji: patch.iconEmoji || ch.iconEmoji,
      admins: patch.admins && patch.admins.length > 0 ? patch.admins : ch.admins,
    };
  });
  saveMessengerChannels(next);
  return next;
}

export function toggleFollowChannel(channelId: string): MessengerChannel[] {
  const next = loadMessengerChannels().map((ch) => {
    if (ch.id !== channelId) return ch;
    const following = !ch.following;
    return {
      ...ch,
      following,
      followersCount: Math.max(1, ch.followersCount + (following ? 1 : -1)),
    };
  });
  saveMessengerChannels(next);
  return next;
}

export function voteChannelPoll(
  channelId: string,
  postId: string,
  optionId: string
): MessengerChannel[] {
  const next = loadMessengerChannels().map((ch) => {
    if (ch.id !== channelId) return ch;
    return {
      ...ch,
      posts: ch.posts.map((post) => {
        if (post.id !== postId || !post.poll) return post;
        const prevVote = post.poll.myVoteOptionId;
        if (prevVote === optionId) return post;
        return {
          ...post,
          poll: {
            ...post.poll,
            myVoteOptionId: optionId,
            options: post.poll.options.map((opt) => {
              let votes = opt.votes;
              if (opt.id === prevVote) votes = Math.max(0, votes - 1);
              if (opt.id === optionId) votes += 1;
              return { ...opt, votes };
            }),
          },
        };
      }),
    };
  });
  saveMessengerChannels(next);
  return next;
}

export function publishPresetChannelPost(
  channelId: string,
  post: Omit<ChannelPostItem, 'id' | 'postedAt'>
): MessengerChannel[] {
  const now = Date.now();
  const full: ChannelPostItem = {
    ...post,
    id: `chp_${now}_${Math.floor(Math.random() * 999)}`,
    postedAt: now,
  };
  const next = loadMessengerChannels().map((ch) =>
    ch.id === channelId ? { ...ch, posts: [full, ...ch.posts].slice(0, 30) } : ch
  );
  saveMessengerChannels(next);
  return next;
}

// ==================== 7. KERALA DISTRICT & MEKHALA COMMUNITIES ====================

export interface MekhalaCommunityRoom {
  id: string;
  mekhalaMl: string;
  memberCount: number;
  activeNoticeMl: string;
}

export interface DistrictCommunity {
  id: string;
  districtMl: string;
  code: string;
  accentCls: string;
  totalMembers: number;
  mekhalas: MekhalaCommunityRoom[];
}

export const KERALA_DISTRICT_COMMUNITIES: DistrictCommunity[] = [
  {
    id: 'dist_thrissur',
    districtMl: 'തൃശ്ശൂർ',
    code: 'TSR',
    accentCls: 'from-emerald-700 to-teal-700',
    totalMembers: 412,
    mekhalas: [
      { id: 'comm_tsr_chavakkad', mekhalaMl: 'ചാവക്കാട് മേഖല', memberCount: 84, activeNoticeMl: 'അൽബിർ പൂന്തോട്ട ക്വിസ് ചർച്ച' },
      { id: 'comm_tsr_kodungallur', mekhalaMl: 'കൊടുങ്ങല്ലൂർ മേഖല', memberCount: 79, activeNoticeMl: 'വെള്ളി ഇൽമ് സംഗമം' },
      { id: 'comm_tsr_guruvayur', mekhalaMl: 'ഗുരുവായൂർ മേഖല', memberCount: 68, activeNoticeMl: 'സഹചാരി സേവന അപ്ഡേറ്റ്' },
      { id: 'comm_tsr_kunnamkulam', mekhalaMl: 'കുന്നംകുളം മേഖല', memberCount: 62, activeNoticeMl: 'പ്രതിവാര പാഠ്യ റിവിഷൻ' },
      { id: 'comm_tsr_chalakudy', mekhalaMl: 'ചാലക്കുടി മേഖല', memberCount: 59, activeNoticeMl: 'വിഖായ ക്വിസ് പോരാട്ടം' },
      { id: 'comm_tsr_irinjalakuda', mekhalaMl: 'ഇരിങ്ങാലക്കുട മേഖല', memberCount: 60, activeNoticeMl: 'മഹല്ല് പഠന കൂട്ടായ്മ' },
    ],
  },
  {
    id: 'dist_malappuram',
    districtMl: 'മലപ്പുറം',
    code: 'MLP',
    accentCls: 'from-teal-700 to-cyan-700',
    totalMembers: 628,
    mekhalas: [
      { id: 'comm_mlp_manjeri', mekhalaMl: 'മഞ്ചേരി മേഖല', memberCount: 124, activeNoticeMl: 'മെഗാ ക്വിസ് ലീഡർബോർഡ്' },
      { id: 'comm_mlp_tirur', mekhalaMl: 'തിരൂർ മേഖല', memberCount: 118, activeNoticeMl: 'ട്രെൻഡ് കരിയർ ക്വിസ്' },
      { id: 'comm_mlp_perinthalmanna', mekhalaMl: 'പെരിന്തൽമണ്ണ മേഖല', memberCount: 109, activeNoticeMl: 'ഇൽമ് പഠന വെല്ലുവിളി' },
      { id: 'comm_mlp_nilambur', mekhalaMl: 'നിലമ്പൂർ മേഖല', memberCount: 92, activeNoticeMl: 'പ്രചാരണ ജീപ്പ് മിഷൻ' },
      { id: 'comm_mlp_ponnani', mekhalaMl: 'പൊന്നാനി മേഖല', memberCount: 95, activeNoticeMl: 'ചരിത്ര പാഠ്യ സംവാദം' },
      { id: 'comm_mlp_kondotty', mekhalaMl: 'കൊണ്ടോട്ടി മേഖല', memberCount: 90, activeNoticeMl: 'സഹചാരി ക്യാമ്പ്' },
    ],
  },
  {
    id: 'dist_kozhikode',
    districtMl: 'കോഴിക്കോട്',
    code: 'KKD',
    accentCls: 'from-blue-700 to-indigo-700',
    totalMembers: 510,
    mekhalas: [
      { id: 'comm_kkd_vadakara', mekhalaMl: 'വടകര മേഖല', memberCount: 102, activeNoticeMl: 'ഇബാദ് ദൈനംദിന സദസ്സ്' },
      { id: 'comm_kkd_koyilandy', mekhalaMl: 'കൊയിലാണ്ടി മേഖല', memberCount: 96, activeNoticeMl: '3D ഗാർഡൻ ചലഞ്ച്' },
      { id: 'comm_kkd_thamarassery', mekhalaMl: 'താമരശ്ശേരി മേഖല', memberCount: 112, activeNoticeMl: 'ക്വിസ് ലീഗ് മത്സരം' },
      { id: 'comm_kkd_koduvally', mekhalaMl: 'കൊടുവള്ളി മേഖല', memberCount: 104, activeNoticeMl: 'പാഠ്യ റിവിഷൻ' },
      { id: 'comm_kkd_city', mekhalaMl: 'കോഴിക്കോട് സിറ്റി മേഖല', memberCount: 96, activeNoticeMl: 'വിഖായ ടീം സംഗമം' },
    ],
  },
  {
    id: 'dist_kannur',
    districtMl: 'കണ്ണൂർ',
    code: 'KNR',
    accentCls: 'from-indigo-700 to-purple-700',
    totalMembers: 348,
    mekhalas: [
      { id: 'comm_knr_thalassery', mekhalaMl: 'തലശ്ശേരി മേഖല', memberCount: 94, activeNoticeMl: 'സൗഹൃദ ക്വിസ്' },
      { id: 'comm_knr_taliparamba', mekhalaMl: 'തളിപ്പറമ്പ് മേഖല', memberCount: 91, activeNoticeMl: 'പഠന സദസ്സ്' },
      { id: 'comm_knr_payyanur', mekhalaMl: 'പയ്യന്നൂർ മേഖല', memberCount: 82, activeNoticeMl: 'മഹല്ല് അപ്ഡേറ്റ്' },
      { id: 'comm_knr_mattannur', mekhalaMl: 'മട്ടന്നൂർ മേഖല', memberCount: 81, activeNoticeMl: 'ഇൽമ് മിഷൻ' },
    ],
  },
  {
    id: 'dist_palakkad',
    districtMl: 'പാലക്കാട്',
    code: 'PKD',
    accentCls: 'from-amber-700 to-orange-700',
    totalMembers: 295,
    mekhalas: [
      { id: 'comm_pkd_pattambi', mekhalaMl: 'പട്ടാമ്പി മേഖല', memberCount: 88, activeNoticeMl: 'ക്വിസ് വെല്ലുവിളി' },
      { id: 'comm_pkd_mannarkkad', mekhalaMl: 'മണ്ണാർക്കാട് മേഖല', memberCount: 79, activeNoticeMl: 'വിഖായ കൂട്ടായ്മ' },
      { id: 'comm_pkd_ottapalam', mekhalaMl: 'ഒറ്റപ്പാലം മേഖല', memberCount: 68, activeNoticeMl: 'പാഠ്യ ചർച്ച' },
      { id: 'comm_pkd_alathur', mekhalaMl: 'ആലത്തൂർ മേഖല', memberCount: 60, activeNoticeMl: 'സൗഹൃദ സംഗമം' },
    ],
  },
  {
    id: 'dist_ernakulam',
    districtMl: 'എറണാകുളം',
    code: 'EKM',
    accentCls: 'from-sky-700 to-blue-700',
    totalMembers: 318,
    mekhalas: [
      { id: 'comm_ekm_aluva', mekhalaMl: 'ആലുവ മേഖല', memberCount: 86, activeNoticeMl: 'ട്രെൻഡ് പഠന ഗ്രൂപ്പ്' },
      { id: 'comm_ekm_perumbavoor', mekhalaMl: 'പെരുമ്പാവൂർ മേഖല', memberCount: 82, activeNoticeMl: 'മഹല്ല് ക്വിസ്' },
      { id: 'comm_ekm_muvattupuzha', mekhalaMl: 'മൂവാറ്റുപുഴ മേഖല', memberCount: 76, activeNoticeMl: 'അൽബിർ മിഷൻ' },
      { id: 'comm_ekm_kochi', mekhalaMl: 'കൊച്ചി മേഖല', memberCount: 74, activeNoticeMl: 'സഹചാരി കൂട്ടായ്മ' },
    ],
  },
  {
    id: 'dist_kasaragod',
    districtMl: 'കാസർകോട്',
    code: 'KSD',
    accentCls: 'from-emerald-800 to-green-700',
    totalMembers: 274,
    mekhalas: [
      { id: 'comm_ksd_kanhangad', mekhalaMl: 'കാഞ്ഞങ്ങാട് മേഖല', memberCount: 95, activeNoticeMl: 'ഇൽമ് സദസ്സ്' },
      { id: 'comm_ksd_trikaripur', mekhalaMl: 'തൃക്കരിപ്പൂർ മേഖല', memberCount: 92, activeNoticeMl: 'ക്വിസ് ലീഗ്' },
      { id: 'comm_ksd_upala', mekhalaMl: 'ഉപ്പള മേഖല', memberCount: 87, activeNoticeMl: 'സേവന സംഗമം' },
    ],
  },
];
