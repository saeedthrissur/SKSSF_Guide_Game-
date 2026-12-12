import React, { useMemo, useState } from 'react';
import { Check, Forward, Search, Shield, Users, User, X } from 'lucide-react';
import type { AvatarEmblemId } from '../../utils/profileAvatar';
import { ProfileAvatarBadge } from '../../utils/profileAvatar';
import type { CommunityPeerProfile } from '../../utils/communityPeersEngine';
import type { ChatActionAttachmentKind, ChatChannelCardPayload, ChatContactCardPayload, ChatDoubtCardPayload, ChatGroupLinkCardPayload, ChatLessonCardPayload, ChatPaymentCardPayload, ChatPollCardPayload, ChatProfileActionCardPayload } from './curatedChatStore';
import { sendCustomActionChatMessage } from './curatedChatStore';
import type { CustomChatGroup } from '../messenger/messengerEcosystemStore';
import { loadCustomChatGroups, sendCustomGroupMessage } from '../messenger/messengerEcosystemStore';
import { getUserActiveStudyCircle, loadStudyCirclesState } from '../study-circles/studyCirclesStore';
import { sound } from '../../audio/ui-sfx/sound';

export interface ForwardableMessagePayload {
  id: string;
  labelMl: string;
  arabic?: string;
  actionKind?: ChatActionAttachmentKind;
  actionBadgeMl?: string;
  stickerId?: string;
  contactCard?: ChatContactCardPayload;
  groupLinkCard?: ChatGroupLinkCardPayload;
  channelCard?: ChatChannelCardPayload;
  profileActionCard?: ChatProfileActionCardPayload;
  doubtCard?: ChatDoubtCardPayload;
  lessonCard?: ChatLessonCardPayload;
  pollCard?: ChatPollCardPayload;
  paymentCard?: ChatPaymentCardPayload;
  noForward?: boolean;
}

interface ForwardMessagesSheetProps {
  messages: ForwardableMessagePayload[];
  friendsList: CommunityPeerProfile[];
  groupsList?: CustomChatGroup[];
  selfUserId: string;
  selfDisplayName: string;
  selfAvatarId: AvatarEmblemId;
  selfPreventForward?: boolean;
  onForwarded: (summaryMl: string, updatedGroups?: CustomChatGroup[]) => void;
  onClose: () => void;
}

export const ForwardMessagesSheet: React.FC<ForwardMessagesSheetProps> = ({
  messages,
  friendsList,
  groupsList,
  selfUserId,
  selfDisplayName,
  selfAvatarId,
  selfPreventForward = false,
  onForwarded,
  onClose,
}) => {
  const [tab, setTab] = useState<'friends' | 'groups' | 'clan'>('friends');
  const [query, setQuery] = useState('');
  const [selectedFriendIds, setSelectedFriendIds] = useState<string[]>([]);
  const [selectedGroupIds, setSelectedGroupIds] = useState<string[]>([]);
  const [includeClan, setIncludeClan] = useState(false);

  const allGroups = useMemo(
    () => (groupsList && groupsList.length > 0 ? groupsList : loadCustomChatGroups()),
    [groupsList]
  );

  const activeClan = useMemo(
    () => getUserActiveStudyCircle(loadStudyCirclesState(), selfUserId),
    [selfUserId]
  );

  const filteredFriends = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return friendsList;
    return friendsList.filter(
      (f) =>
        f.displayName.toLowerCase().includes(q) ||
        (f.regionLabel || '').toLowerCase().includes(q)
    );
  }, [friendsList, query]);

  const filteredGroups = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allGroups;
    return allGroups.filter(
      (g) =>
        g.name.toLowerCase().includes(q) ||
        g.descriptionMl.toLowerCase().includes(q)
    );
  }, [allGroups, query]);

  const totalTargets =
    selectedFriendIds.length + selectedGroupIds.length + (includeClan && activeClan ? 1 : 0);

  const toggleFriend = (uid: string) => {
    sound.playClick();
    setSelectedFriendIds((prev) =>
      prev.includes(uid) ? prev.filter((id) => id !== uid) : [...prev, uid]
    );
  };

  const toggleGroup = (gid: string) => {
    sound.playClick();
    setSelectedGroupIds((prev) =>
      prev.includes(gid) ? prev.filter((id) => id !== gid) : [...prev, gid]
    );
  };

  const handleConfirmForward = () => {
    if (totalTargets === 0 || messages.length === 0) return;
    sound.playSuccess();

    let latestGroups = allGroups;

    // 1. Forward to selected Friends
    for (const fid of selectedFriendIds) {
      const targetPeer = friendsList.find((f) => f.userId === fid);
      if (!targetPeer) continue;
      for (const m of messages) {
        sendCustomActionChatMessage(
          {
            userId: targetPeer.userId,
            displayName: targetPeer.displayName,
            avatarEmblemId: targetPeer.avatarEmblemId,
          },
          {
            actionKind: m.actionKind || (m.stickerId ? 'sticker' : 'post_share'),
            actionBadgeMl: m.stickerId
              ? '↪️ ഫോർവേർഡ് ചെയ്ത സ്റ്റിക്കർ'
              : m.actionBadgeMl
              ? `↪️ ഫോർവേർഡ് · ${m.actionBadgeMl}`
              : '↪️ ഫോർവേർഡ് ചെയ്ത സന്ദേശം',
            sentLabelMl: m.labelMl || 'ഫോർവേർഡ് ചെയ്ത സന്ദേശം',
            sentArabic: m.arabic || '',
            plannedReply: {
              arabicScript: 'جَزَاكَ ٱللّٰهُ خَيْرًا',
              labelMl: 'പങ്കുവെച്ചതിന് നന്ദി!',
            },
            stickerId: m.stickerId,
            contactCard: m.contactCard,
            groupLinkCard: m.groupLinkCard,
            channelCard: m.channelCard,
            profileActionCard: m.profileActionCard,
            doubtCard: m.doubtCard,
            lessonCard: m.lessonCard,
            pollCard: m.pollCard,
            isForwarded: true,
            noForward: selfPreventForward,
          }
        );
      }
    }

    // 2. Forward to selected Groups / Communities
    for (const gid of selectedGroupIds) {
      for (const m of messages) {
        latestGroups = sendCustomGroupMessage(gid, {
          senderUserId: selfUserId,
          senderName: selfDisplayName,
          senderAvatarId: selfAvatarId,
          isSelf: true,
          arabic: m.arabic,
          labelMl: m.labelMl || 'ഫോർവേർഡ് ചെയ്ത സന്ദേശം',
          actionKind: m.actionKind || (m.stickerId ? 'sticker' : undefined),
          actionBadgeMl: m.stickerId
            ? '↪️ ഫോർവേർഡ് ചെയ്ത സ്റ്റിക്കർ'
            : m.actionBadgeMl
            ? `↪️ ഫോർവേർഡ് · ${m.actionBadgeMl}`
            : '↪️ ഫോർവേർഡ് ചെയ്ത സന്ദേശം',
          stickerId: m.stickerId,
          contactCard: m.contactCard,
          groupLinkCard: m.groupLinkCard,
          channelCard: m.channelCard,
          profileActionCard: m.profileActionCard,
          doubtCard: m.doubtCard,
          lessonCard: m.lessonCard,
          pollCard: m.pollCard,
          isForwarded: true,
          noForward: selfPreventForward,
        });
      }
    }

    // 3. Forward to Active Clan / Study Circle (also routes into primary clan chat group)
    if (includeClan && activeClan) {
      const clanTargetGroup =
        latestGroups.find((g) => g.name.includes(activeClan.name)) || latestGroups[0];
      if (clanTargetGroup) {
        for (const m of messages) {
          latestGroups = sendCustomGroupMessage(clanTargetGroup.id, {
            senderUserId: selfUserId,
            senderName: selfDisplayName,
            senderAvatarId: selfAvatarId,
            isSelf: true,
            arabic: m.arabic,
            labelMl: m.labelMl || 'പഠന കൂട്ടായ്മയിലേക്ക് ഫോർവേർഡ് ചെയ്ത സന്ദേശം',
            actionKind: m.actionKind || (m.stickerId ? 'sticker' : 'clan_invite'),
            actionBadgeMl: `↪️ പഠന കൂട്ടായ്മ ഫോർവേർഡ് · ${activeClan.name}`,
            stickerId: m.stickerId,
            contactCard: m.contactCard,
            groupLinkCard: m.groupLinkCard,
            doubtCard: m.doubtCard,
            lessonCard: m.lessonCard,
            pollCard: m.pollCard,
            isForwarded: true,
            noForward: selfPreventForward,
          });
        }
      }
    }

    onForwarded(
      `${messages.length} സന്ദേശം ${totalTargets} ഇടങ്ങളിലേക്ക് ഫോർവേർഡ് ചെയ്തു!`,
      latestGroups
    );
    onClose();
  };

  return (
    <div
      className="absolute inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-white border-2 border-slate-200 shadow-2xl overflow-hidden max-h-[88%] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-4 py-3 bg-emerald-800 text-white flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Forward className="w-4 h-4 text-amber-300 shrink-0" />
            <div className="min-w-0">
              <p className="text-xs font-black truncate">സന്ദേശം ഫോർവേർഡ് ചെയ്യുക</p>
              <p className="text-[10px] font-semibold text-emerald-100">
                {messages.length} സന്ദേശം തിരഞ്ഞെടുത്തു
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="അടയ്ക്കുക"
            className="w-8 h-8 rounded-xl bg-white/15 hover:bg-white/25 inline-flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Target Category Tabs */}
        <div className="px-3 pt-2.5 pb-1.5 bg-slate-50 border-b border-slate-200 space-y-2 shrink-0">
          <div className="grid grid-cols-3 gap-1.5">
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setTab('friends');
              }}
              className={`min-h-[34px] rounded-xl text-[11px] font-black inline-flex items-center justify-center gap-1 cursor-pointer ${
                tab === 'friends'
                  ? 'bg-emerald-700 text-white'
                  : 'bg-white border border-slate-200 text-slate-700'
              }`}
            >
              <User className="w-3.5 h-3.5" />
              <span>സുഹൃത്തുക്കൾ</span>
            </button>
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setTab('groups');
              }}
              className={`min-h-[34px] rounded-xl text-[11px] font-black inline-flex items-center justify-center gap-1 cursor-pointer ${
                tab === 'groups'
                  ? 'bg-emerald-700 text-white'
                  : 'bg-white border border-slate-200 text-slate-700'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>ഗ്രൂപ്പുകൾ</span>
            </button>
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setTab('clan');
              }}
              className={`min-h-[34px] rounded-xl text-[11px] font-black inline-flex items-center justify-center gap-1 cursor-pointer ${
                tab === 'clan'
                  ? 'bg-emerald-700 text-white'
                  : 'bg-white border border-slate-200 text-slate-700'
              }`}
            >
              <Shield className="w-3.5 h-3.5" />
              <span>കൂട്ടായ്മ</span>
            </button>
          </div>

          {tab !== 'clan' && (
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={tab === 'friends' ? 'സുഹൃത്തിനെ തിരയുക...' : 'ഗ്രൂപ്പ് തിരയുക...'}
                className="w-full min-h-[36px] pl-8 pr-3 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-900 placeholder:text-slate-400"
              />
            </div>
          )}
        </div>

        {/* Target List */}
        <div className="flex-1 overflow-y-auto p-3 space-y-1.5">
          {tab === 'friends' && (
            filteredFriends.length === 0 ? (
              <p className="text-xs font-bold text-slate-500 text-center py-6">
                സുഹൃത്തുക്കളെ കണ്ടെത്തിയില്ല.
              </p>
            ) : (
              filteredFriends.map((f) => {
                const picked = selectedFriendIds.includes(f.userId);
                return (
                  <button
                    key={f.userId}
                    type="button"
                    onClick={() => toggleFriend(f.userId)}
                    className={`w-full rounded-2xl px-3 py-2 border-2 flex items-center gap-2.5 text-left cursor-pointer transition-colors ${
                      picked
                        ? 'bg-emerald-50 border-emerald-500'
                        : 'bg-white border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <ProfileAvatarBadge
                      avatarEmblemId={f.avatarEmblemId}
                      displayName={f.displayName}
                      rankTier={f.rankTier}
                      size="xs"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-black text-slate-900 truncate">{f.displayName}</p>
                      <p className="text-[10px] font-semibold text-slate-500 truncate">{f.regionLabel}</p>
                    </div>
                    <span
                      className={`w-6 h-6 rounded-full border-2 inline-flex items-center justify-center shrink-0 ${
                        picked
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : 'border-slate-300 bg-white'
                      }`}
                    >
                      {picked && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                    </span>
                  </button>
                );
              })
            )
          )}

          {tab === 'groups' && (
            filteredGroups.length === 0 ? (
              <p className="text-xs font-bold text-slate-500 text-center py-6">
                ഗ്രൂപ്പുകളൊന്നും കണ്ടെത്തിയില്ല.
              </p>
            ) : (
              filteredGroups.map((g) => {
                const picked = selectedGroupIds.includes(g.id);
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => toggleGroup(g.id)}
                    className={`w-full rounded-2xl px-3 py-2 border-2 flex items-center justify-between gap-2.5 text-left cursor-pointer transition-colors ${
                      picked
                        ? 'bg-emerald-50 border-emerald-500'
                        : 'bg-white border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-black text-slate-900 truncate">{g.name}</p>
                      <p className="text-[10px] font-semibold text-slate-500 truncate">
                        {g.memberCount} അംഗങ്ങൾ · {g.kind === 'community' ? 'കൂട്ടായ്മ' : 'ചാറ്റ് ഗ്രൂപ്പ്'}
                      </p>
                    </div>
                    <span
                      className={`w-6 h-6 rounded-full border-2 inline-flex items-center justify-center shrink-0 ${
                        picked
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : 'border-slate-300 bg-white'
                      }`}
                    >
                      {picked && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                    </span>
                  </button>
                );
              })
            )
          )}

          {tab === 'clan' && (
            activeClan ? (
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setIncludeClan((v) => !v);
                }}
                className={`w-full rounded-2xl p-3 border-2 flex items-center justify-between gap-3 text-left cursor-pointer ${
                  includeClan
                    ? 'bg-emerald-50 border-emerald-500'
                    : 'bg-white border-slate-200 hover:bg-slate-50'
                }`}
              >
                <div className="min-w-0">
                  <p className="text-xs font-black text-slate-900 truncate">
                    🛡️ {activeClan.name}
                  </p>
                  <p className="text-[10px] font-semibold text-slate-500">
                    {activeClan.members.length} കൂട്ടായ്മ അംഗങ്ങൾ · പഠന കൂട്ടായ്മ ചാറ്റിലേക്ക് ഫോർവേർഡ് ചെയ്യും
                  </p>
                </div>
                <span
                  className={`w-6 h-6 rounded-full border-2 inline-flex items-center justify-center shrink-0 ${
                    includeClan
                      ? 'bg-emerald-600 border-emerald-600 text-white'
                      : 'border-slate-300 bg-white'
                  }`}
                >
                  {includeClan && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                </span>
              </button>
            ) : (
              <p className="text-xs font-bold text-slate-500 text-center py-6">
                ഇപ്പോൾ നിങ്ങൾ ഒരു ക്ലാനിലും ചേർന്നിട്ടില്ല.
              </p>
            )
          )}
        </div>

        {/* Footer Confirm */}
        <div className="p-3 border-t border-slate-200 bg-slate-50 shrink-0">
          <button
            type="button"
            disabled={totalTargets === 0}
            onClick={handleConfirmForward}
            className="w-full min-h-[42px] rounded-2xl bg-emerald-700 hover:bg-emerald-800 disabled:bg-slate-300 disabled:text-slate-500 text-white text-xs font-black inline-flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed"
          >
            <Forward className="w-4 h-4" />
            <span>
              {totalTargets > 0
                ? `${totalTargets} ഇടങ്ങളിലേക്ക് ഫോർവേർഡ് ചെയ്യുക`
                : 'കുറഞ്ഞത് ഒരു സുഹൃത്തിനെയോ ഗ്രൂപ്പിനെയോ തിരഞ്ഞെടുക്കുക'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
