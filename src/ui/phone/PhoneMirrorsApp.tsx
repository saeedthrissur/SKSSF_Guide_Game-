/**
 * Phone OS Mirrored Social Apps & Swipe-Right News Feed (Section 24)
 *  1. PhoneNewsApp — أَخْبَارٌ (Curated SKSSF / Samastha Educational Digest)
 *  2. PhoneIlmWallMirrorApp — 1:1 synchronized compact mirror of IlmCommunityWallTab
 *  3. PhoneChatHubMirrorApp — 1:1 synchronized compact mirror of ChatHub (strictly separate from PhoneMessagesApp)
 */
import React, { useMemo, useState } from 'react';
import { Bell, Compass, Newspaper, Sparkles } from 'lucide-react';
import { IlmCommunityWallTab } from '../../social/ilm-wall/IlmWallTab';
import { ChatHub } from '../../social/chat/ChatHub';
import { loadCuratedQuickMessages, type CuratedQuickMessageItem } from '../../social/chat/curatedChatStore';
import {
  loadCustomChatGroups,
  loadMessengerStories,
  type CustomChatGroup,
  type MessengerStory,
} from '../../social/messenger/messengerEcosystemStore';
import { loadSafetyModerationState } from '../../social/friends/safetyModerationStore';
import { useEcosystem } from '../../storage/ecosystemStore';
import {
  getSessionCommunityPeers,
  loadAsyncSocialQueue,
  type AsyncSocialQueueState,
  type CommunityPeerProfile,
} from '../../utils/communityPeersEngine';
import { loadDailyAndProfileState, loadSavedGameState } from '../../utils/gameStorage';
import { computePlayerRank } from '../../utils/rankSystem';
import { sanitizeAvatarEmblemId } from '../../utils/profileAvatar';
import { MOBILE_SHOP_LANDMARK_SPEC } from '../../world/buildings/mobile-shop/manifest';

interface NewsDigestItem {
  id: string;
  tagAr: string;
  tagMl: string;
  titleMl: string;
  summaryMl: string;
  timeMl: string;
  gpsTarget?: { x: number; z: number; labelMl: string };
}

const MALABAR_NEWS_DIGEST: readonly NewsDigestItem[] = [
  {
    id: 'news_majlis',
    tagAr: 'مَجْلِسُ النُّورِ',
    tagMl: 'ആത്മീയ സംഗമം',
    titleMl: 'പ്രതിമാസ മജ്‌ലിസുന്നൂർ — മഹല്ല് മസ്ജിദിൽ തയ്യാറെടുപ്പുകൾ പൂർത്തിയായി',
    summaryMl: 'മഗ്‌രിബിന് ശേഷം നടക്കുന്ന കൂട്ടായ പ്രാർത്ഥനാ സദസ്സിലേക്ക് യൂണിറ്റ് പ്രവർത്തകർ സജ്ജരായി. «ഔറാദ് വൽ മനാഖിബ്» വായനാസഹായി ആപ്പിലും ലഭ്യമാണ്.',
    timeMl: 'ഇന്ന് · 05:38 AM',
  },
  {
    id: 'news_mobile_shop',
    tagAr: 'مَحَلُّ الْهَوَاتِفِ',
    tagMl: 'മലബാർ അപ്ഡേറ്റ്',
    titleMl: 'മലബാർ സെൻട്രലിൽ പുതിയ സോളാർ മൊബൈൽ ഷോപ്പ് & ഫാസ്റ്റ് ചാർജിംഗ് സ്റ്റേഷൻ!',
    summaryMl: 'സ്മാർട്ട്ഫോൺ ബാറ്ററി കുറയുമ്പോൾ മൊബൈൽ ഷോപ്പിന് സമീപത്തെത്തി 1-ടാപ്പിൽ 100% ചാർജ് ചെയ്യാനും +10 XP നേടാനും സാധിക്കും.',
    timeMl: 'പുതിയത്',
    gpsTarget: {
      x: MOBILE_SHOP_LANDMARK_SPEC.roadAnchorX,
      z: MOBILE_SHOP_LANDMARK_SPEC.roadAnchorZ,
      labelMl: MOBILE_SHOP_LANDMARK_SPEC.nameMl,
    },
  },
  {
    id: 'news_momentum',
    tagAr: 'تَعْلِيمٌ وَخِدْمَةٌ',
    tagMl: 'പഠന വേദി',
    titleMl: 'നെക്സ്റ്റ്ജെൻ ലീഡർഷിപ്പ് ക്വിസ് ബാങ്ക് & 17 സബ് വിംഗ് ദൗത്യങ്ങൾ പുതുക്കി!',
    summaryMl: 'വിജ്ഞാനം · വിനയം · സേവനം എന്ന ആപ്തവാക്യത്തിലൂന്നി ട്രെൻഡ്, വിഖായ, സഹചാരി, ഇബാദ് വിംഗുകളെക്കുറിച്ചുള്ള പുതിയ ചോദ്യങ്ങൾ ക്വിസുകളിൽ ചേർത്തിട്ടുണ്ട്.',
    timeMl: 'ഇന്ന്',
  },
  {
    id: 'news_eco',
    tagAr: 'نَظَافَةُ الطَّرِيقِ',
    tagMl: 'പരിസ്ഥിതി സേവനം',
    titleMl: 'അൽ-ബയാൻ ടൗൺഷിപ്പ് & ഫാമിംഗ് ഹബ്ബ് ഹരിതവൽക്കരണ യജ്ഞം',
    summaryMl: 'അൽബിർ പൂന്തോട്ടത്തിലും കൃഷിയിടത്തിലും ജൈവ കൃഷിയും സുരക്ഷിത റോഡ് ബോധവൽക്കരണവും തുടരുന്നു.',
    timeMl: 'ഇന്നലെ',
  },
];

export const PhoneNewsApp: React.FC<{
  worldClockText: string;
  currentLocationMl: string;
  onSetGpsRoute: (x: number, z: number, labelMl: string, mode: 'walking' | 'driving' | 'transit') => void;
}> = ({ worldClockText, currentLocationMl, onSetGpsRoute }) => {
  return (
    <div className="flex flex-col h-full bg-slate-950 text-white p-3 space-y-2.5 overflow-y-auto">
      <div className="rounded-2xl bg-gradient-to-br from-sky-950 via-slate-900 to-emerald-950 border border-sky-500/40 p-3 flex items-center justify-between gap-2">
        <div>
          <div className="text-[10.5px] font-black text-amber-300 tracking-wide">
            أَخْبَارٌ · SKSSF വാർത്തകൾ
          </div>
          <h3 className="text-sm font-black text-white">മലബാർ പ്രഭാത വാർത്താ പത്രിക</h3>
          <p className="text-[9.5px] text-slate-300">
            📍 {currentLocationMl} · {worldClockText}
          </p>
        </div>
        <div className="w-10 h-10 rounded-xl bg-sky-500/20 border border-sky-400/50 flex items-center justify-center shrink-0">
          <Newspaper className="w-5 h-5 text-sky-300" />
        </div>
      </div>

      <div className="space-y-2">
        {MALABAR_NEWS_DIGEST.map((item) => (
          <div
            key={item.id}
            className="rounded-2xl bg-slate-900 border border-slate-800 p-3 space-y-1.5"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-500/15 border border-emerald-400/40 text-[9.5px] font-black text-emerald-200">
                <Sparkles className="w-3 h-3 text-amber-300" />
                <span>{item.tagAr} · {item.tagMl}</span>
              </span>
              <span className="text-[9px] font-bold text-slate-400">{item.timeMl}</span>
            </div>
            <h4 className="text-xs font-black text-white leading-snug">{item.titleMl}</h4>
            <p className="text-[10.5px] text-slate-300 leading-relaxed">{item.summaryMl}</p>
            {item.gpsTarget && (
              <button
                type="button"
                onClick={() =>
                  onSetGpsRoute(
                    item.gpsTarget!.x,
                    item.gpsTarget!.z,
                    item.gpsTarget!.labelMl,
                    'driving'
                  )
                }
                className="mt-1 inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-[10px] font-black cursor-pointer"
              >
                <Compass className="w-3.5 h-3.5" />
                <span>GPS വഴി കാണുക</span>
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export const PhoneIlmWallMirrorApp: React.FC<{
  playerNameMl: string;
  currentLocationMl: string;
  onNotifyToast: (msgMl: string) => void;
}> = ({ playerNameMl, currentLocationMl, onNotifyToast }) => {
  const { state } = useEcosystem();
  const daily = useMemo(() => loadDailyAndProfileState(), []);
  const saved = useMemo(() => loadSavedGameState(), []);
  const xp = saved?.xp ?? 0;
  const completedCount = saved?.completedLessonIds.length ?? 0;
  const rank = useMemo(() => computePlayerRank(xp, completedCount), [xp, completedCount]);
  const avatarId = sanitizeAvatarEmblemId(daily.profile.avatarEmblemId);

  return (
    <div className="h-full w-full overflow-y-auto bg-slate-50 text-slate-900">
      <div className="sticky top-0 z-20 px-2.5 py-1.5 bg-emerald-900 text-white text-[10px] font-black flex items-center justify-between border-b border-emerald-700">
        <span>🕌 ഇൽമ് വാൾ (പ്രധാന വാളുമായി 1:1 സിങ്ക്)</span>
        <Bell className="w-3.5 h-3.5 text-amber-300" />
      </div>
      <div className="p-2">
        <IlmCommunityWallTab
          userId={state.identity.userId || 'local_learner'}
          displayName={daily.profile.playerName || playerNameMl || 'പഠിതാവ്'}
          regionLabel={daily.profile.district || currentLocationMl || 'മലബാർ'}
          avatarId={avatarId}
          rankTier={rank.current.tier}
          rankTitleMl={rank.current.titleMl}
          xp={xp}
          completedLessonsCount={completedCount}
          badgesCount={saved?.badges.length ?? 0}
          goldBalance={state.wallet.gold}
          diamondsBalance={state.wallet.diamond}
          compactPhoneMode
          onStatusMessage={(msg) => onNotifyToast(msg.text)}
        />
      </div>
    </div>
  );
};

export const PhoneChatHubMirrorApp: React.FC<{
  playerNameMl: string;
  currentLocationMl: string;
  onClosePhone: () => void;
  onNotifyToast: (msgMl: string) => void;
}> = ({ playerNameMl, currentLocationMl, onClosePhone, onNotifyToast }) => {
  const { state } = useEcosystem();
  const daily = useMemo(() => loadDailyAndProfileState(), []);
  const saved = useMemo(() => loadSavedGameState(), []);
  const xp = saved?.xp ?? 0;
  const completedCount = saved?.completedLessonIds.length ?? 0;
  const rank = useMemo(() => computePlayerRank(xp, completedCount), [xp, completedCount]);
  const avatarId = sanitizeAvatarEmblemId(daily.profile.avatarEmblemId);

  const [messengerTab, setMessengerTab] = useState<'chats' | 'updates' | 'groups' | 'settings'>('chats');
  const [activeChatFriend, setActiveChatFriend] = useState<CommunityPeerProfile | null>(null);
  const [customGroups, setCustomGroups] = useState<CustomChatGroup[]>(() => loadCustomChatGroups());
  const [activeGroupId, setActiveGroupId] = useState<string | null>(null);
  const [stories, setStories] = useState<MessengerStory[]>(() => loadMessengerStories());
  const [queue, setQueue] = useState<AsyncSocialQueueState>(() => loadAsyncSocialQueue());
  const [quickMessages, setQuickMessages] = useState<CuratedQuickMessageItem[]>(() =>
    loadCuratedQuickMessages()
  );

  const allPeers = useMemo(() => getSessionCommunityPeers(36), []);
  const safety = useMemo(() => loadSafetyModerationState(), []);
  const blockedSet = useMemo(() => new Set(safety.blockedUserIds), [safety.blockedUserIds]);
  const friendIdSet = useMemo(
    () => new Set<string>(state.social.friends.map((f) => f.userId)),
    [state.social.friends]
  );
  const acceptedFriendPeers = useMemo(
    () => allPeers.filter((p) => friendIdSet.has(p.userId) && !blockedSet.has(p.userId)),
    [allPeers, friendIdSet, blockedSet]
  );
  const storyAuthorIds = useMemo(
    () =>
      new Set(
        stories
          .filter((s) => s.isSelf || friendIdSet.has(s.authorUserId))
          .map((s) => s.authorUserId)
      ),
    [stories, friendIdSet]
  );

  return (
    <div className="h-full w-full overflow-hidden bg-slate-50 text-slate-900">
      <ChatHub
        isOpen
        compactPhoneMode
        messengerTab={messengerTab}
        setMessengerTab={setMessengerTab}
        activeChatFriend={activeChatFriend}
        setActiveChatFriend={setActiveChatFriend}
        customGroups={customGroups}
        setCustomGroups={setCustomGroups}
        activeGroupId={activeGroupId}
        setActiveGroupId={setActiveGroupId}
        stories={stories}
        setStories={setStories}
        storyAuthorIds={storyAuthorIds}
        acceptedFriendPeers={acceptedFriendPeers}
        chatInboxPeers={acceptedFriendPeers}
        blockedSet={blockedSet}
        friendIdSet={friendIdSet}
        queue={queue}
        setQueue={setQueue}
        quickMessages={quickMessages}
        setQuickMessages={setQuickMessages}
        playerDisplayName={daily.profile.playerName || playerNameMl || 'പഠിതാവ്'}
        playerDistrict={daily.profile.district || currentLocationMl || 'മലബാർ'}
        playerAvatarId={avatarId}
        computedRank={rank}
        xp={xp}
        rank={rank.current.titleMl}
        completedLessonsCount={completedCount}
        setStatusMsg={(val) => {
          const resolved = typeof val === 'function' ? val(null) : val;
          if (resolved?.text) onNotifyToast(resolved.text);
        }}
        setProfileTapTarget={() => {}}
        handleCloseChatInbox={onClosePhone}
        handleSendFriendRequest={(peer) => {
          onNotifyToast(`🤝 ${peer.displayName}-ലേക്ക് സൗഹൃദ അഭ്യർത്ഥന അയച്ചു!`);
        }}
      />
    </div>
  );
};
