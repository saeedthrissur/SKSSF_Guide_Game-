/**
 * Lively Organic Community Pulse Engine
 *
 * Strictly enforces natural, active community pacing:
 * 1. First 10 seconds after opening the app: ZERO incoming bot messages or notifications.
 * 2. User-published posts: ZERO likes/comments for the first 10 seconds; after >= 10s,
 *    fires authentic post_like and post_comment live notifications.
 * 3. User-sent chat messages: bot replies arrive strictly between 30 seconds and 30 minutes
 *    (handled by ilmAndIbadahStore + polled here to fire chat_message notifications).
 * 4. First 2 minutes (0:14 – 2:00): randomly delivers incoming bot message, incoming gift,
 *    friend request (if allowed), and a bot clan/study-circle invitation.
 * 5. Ongoing 2–10+ minutes: steady randomized stream of bot chat messages, study circle
 *    conversations, gifts, friend requests, clan invites, and duel challenges so the
 *    community always feels alive and welcoming.
 */

import {
  buildDeterministicPeerFromSummary,
  createIncomingSocialInvite,
  getCommunityPeerPool,
  loadAsyncSocialQueue,
  type CommunityPeerProfile,
} from './communityPeersEngine';
import { appendBotReactionToUserPost, appendBotReplyToUserPost, loadUserWallPosts, WALL_UPDATED_EVENT, type WallReactionEmoji } from '../social/ilm-wall/ilmWallStore';
import { logPeerTransactionInChat, pollCuratedQuickMessageRepliesWithDelta, receiveIncomingBotQuickMessage } from '../social/chat/curatedChatStore';
import {
  detectPostCommentContext,
  pickBotCommentForPostContext,
} from '../data/islamicChatKeyboardData';
import { pushLiveNotification } from './liveNotificationBus';
import {
  appendBotStudyCircleMessage,
  getUserActiveStudyCircle,
  loadStudyCirclesState,
} from '../social/study-circles/studyCirclesStore';
import { generateLiveNewLearnerEvent } from '../social/new-learners/newLearnersStore';

export interface LiveCommunityPulseConfig {
  getPlayerUserId: () => string;
  getAllowFriendRequests: () => boolean;
  getExistingFriendIds: () => string[];
  /** Must return true only after game start + tutorial completion + 2-minute quiet delay */
  isNotificationsUnlocked?: () => boolean;
  onSocialQueueUpdated: () => void;
}

const STARTUP_QUIET_MS = 120_000;
const NOTIFIED_POST_LIKES_KEY = 'skssf_notified_post_likes_v1';
const NOTIFIED_POST_COMMENTS_KEY = 'skssf_notified_post_comments_v1';

function loadStringSet(key: string): Set<string> {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return new Set(Array.isArray(parsed) ? parsed.slice(-50) : []);
  } catch {
    return new Set();
  }
}

function saveStringSet(key: string, set: Set<string>): void {
  try {
    localStorage.setItem(key, JSON.stringify(Array.from(set).slice(-50)));
  } catch {
    // Ignore storage quota issues
  }
}

function randRange(minMs: number, maxMs: number): number {
  return Math.round(minMs + Math.random() * Math.max(0, maxMs - minMs));
}

function pickRandomPeer(excludeIds: Set<string>, seedOffset: number): CommunityPeerProfile {
  const pool = getCommunityPeerPool(64, (seedOffset % 37) + 1);
  const candidates = pool.filter(
    (p) => !excludeIds.has(p.userId) && p.displayName !== 'പഠിതാവ്' && p.displayName !== 'Learner'
  );
  const list = candidates.length > 0 ? candidates : pool;
  return list[Math.floor(Math.random() * list.length)];
}

export function startLiveCommunityPulse(config: LiveCommunityPulseConfig): () => void {
  if (typeof window === 'undefined') return () => {};

  const sessionStartMs = Date.now();
  const notifiedLikes = loadStringSet(NOTIFIED_POST_LIKES_KEY);
  const notifiedComments = loadStringSet(NOTIFIED_POST_COMMENTS_KEY);
  const usedPeersThisSession = new Set<string>();
  let eventCounter = 0;

  // Anchored strictly to the moment the 2-minute post-tutorial quiet window unlocks
  let unlockedAnchorMs: number | null = null;
  let earlySchedule: Array<{
    atMs: number;
    kind: 'bot_chat' | 'new_learner' | 'gift' | 'new_registered' | 'friend_request' | 'clan_invite';
    fired: boolean;
  }> = [];
  let nextOngoingEventAtMs = Number.POSITIVE_INFINITY;

  const ensureScheduleAnchored = (anchorMs: number) => {
    if (unlockedAnchorMs !== null) return;
    unlockedAnchorMs = anchorMs;
    earlySchedule = [
      { atMs: anchorMs + randRange(3_000, 10_000), kind: 'new_learner', fired: false },
      { atMs: anchorMs + randRange(22_000, 36_000), kind: 'bot_chat', fired: false },
      { atMs: anchorMs + randRange(44_000, 62_000), kind: 'gift', fired: false },
      { atMs: anchorMs + randRange(68_000, 88_000), kind: 'new_registered', fired: false },
      { atMs: anchorMs + randRange(96_000, 118_000), kind: 'friend_request', fired: false },
      { atMs: anchorMs + randRange(126_000, 146_000), kind: 'clan_invite', fired: false },
    ];
    nextOngoingEventAtMs = anchorMs + randRange(156_000, 185_000);
  };

  const fireNewLearnerNotification = (kind: 'new_learner' | 'registered') => {
    eventCounter += 1;
    const entry = generateLiveNewLearnerEvent(kind, eventCounter + Math.floor(Date.now() / 1000));
    const isReg = kind === 'registered';
    pushLiveNotification({
      id: `nl_notif_${entry.id}`,
      category: 'system',
      titleMl: isReg
        ? `🪪 ${entry.peer.displayName} പുതിയതായി രജിസ്റ്റർ ചെയ്തു!`
        : `🌱 ${entry.peer.displayName} പഠനം ആരംഭിച്ചു!`,
      bodyMl: isReg
        ? 'സമ്മാനം അയക്കാനും ആശംസ നേരാനും നേരെ ചാറ്റിലേക്ക് തൊടൂ'
        : 'പുതിയ പഠിതാവിനെ സ്വാഗതം ചെയ്യാനും സമ്മാനം നൽകാനും ചാറ്റ് തുറക്കൂ',
      peer: entry.peer,
      route: { type: 'chat', peer: entry.peer },
    });
    config.onSocialQueueUpdated();
  };

  const fireBotChatMessage = () => {
    eventCounter += 1;
    const peer = pickRandomPeer(usedPeersThisSession, eventCounter + 11);
    usedPeersThisSession.add(peer.userId);

    const msg = receiveIncomingBotQuickMessage(peer);
    pushLiveNotification({
      id: `botmsg_${msg.id}`,
      category: 'chat_message',
      titleMl: `${peer.displayName} പുതിയ മെസ്സേജ് അയച്ചു`,
      bodyMl: msg.replyArabic
        ? `${msg.replyArabic} — ${msg.replyText || ''}`.trim()
        : msg.replyText || 'ٱلسَّلَامُ عَلَيْكُمْ وَرَحْمَةُ ٱللّٰهِ تَعَالٰى وَبَرَكَاتُهُ',
      peer,
      route: { type: 'chat', peer },
    });
    config.onSocialQueueUpdated();
  };

  const fireIncomingGift = () => {
    eventCounter += 1;
    const peer = pickRandomPeer(usedPeersThisSession, eventCounter + 23);
    usedPeersThisSession.add(peer.userId);
    const isGold = Math.random() < 0.3;
    const giftCurrency: 'silver' | 'gold' = isGold ? 'gold' : 'silver';
    const giftAmount = isGold ? 5 : 20;
    const unitLabel = isGold ? 'സ്വർണ്ണം' : 'വെള്ളി';
    const msgMl = `${peer.displayName} നിങ്ങൾക്ക് +${giftAmount} ${unitLabel} സമ്മാനമായി അയച്ചിട്ടുണ്ട്!`;

    const inv = createIncomingSocialInvite({
      kind: 'gift_received',
      peer,
      messageMl: msgMl,
      giftCurrency,
      giftAmount,
    });
    logPeerTransactionInChat(peer, {
      direction: 'incoming',
      actionKind: 'gift_received',
      badgeMl: `🎁 സമ്മാനം ലഭിച്ചു · +${giftAmount} ${unitLabel}`,
      labelMl: `${msgMl} (ഞാൻ അയച്ച സമ്മാനങ്ങൾ ഇഷ്ടപ്പെട്ടോ?)`,
      presetId: 'gift_liked_q',
      dedupeKey: `inc_gift_${inv.id}`,
    });
    pushLiveNotification({
      id: `inc_${inv.id}`,
      category: 'gift',
      titleMl: `${peer.displayName} സമ്മാനം അയച്ചു! 🎁`,
      bodyMl: `+${giftAmount} ${unitLabel} — ചാറ്റിൽ പോയി സ്വീകരിക്കൂ`,
      peer,
      inviteId: inv.id,
      route: { type: 'chat', peer },
    });
    config.onSocialQueueUpdated();
  };

  const fireIncomingFriendRequest = () => {
    if (!config.getAllowFriendRequests()) {
      fireBotChatMessage();
      return;
    }
    eventCounter += 1;
    const q = loadAsyncSocialQueue();
    const exclude = new Set<string>([
      ...config.getExistingFriendIds(),
      ...Array.from(usedPeersThisSession),
      ...q.incoming.map((i) => i.peer.userId),
    ]);
    const peer = pickRandomPeer(exclude, eventCounter + 31);
    usedPeersThisSession.add(peer.userId);
    const msgMl = `${peer.displayName} (${peer.regionLabel}) നിങ്ങളുമായി സൗഹൃദം ചേരാൻ ആഗ്രഹിക്കുന്നു.`;

    const inv = createIncomingSocialInvite({
      kind: 'friend_request',
      peer,
      messageMl: msgMl,
    });
    logPeerTransactionInChat(peer, {
      direction: 'incoming',
      actionKind: 'friend_request',
      badgeMl: '🤝 സൗഹൃദ അഭ്യർത്ഥന ലഭിച്ചു',
      labelMl: msgMl,
      presetId: 'greet_salam_q',
      dedupeKey: `inc_fr_${inv.id}`,
    });
    pushLiveNotification({
      id: `inc_${inv.id}`,
      category: 'friend_request',
      titleMl: `${peer.displayName} സൗഹൃദ ക്ഷണം അയച്ചു`,
      bodyMl: msgMl,
      peer,
      inviteId: inv.id,
      route: { type: 'bell_drawer' },
    });
    config.onSocialQueueUpdated();
  };

  const fireBotClanInvite = () => {
    eventCounter += 1;
    const circlesState = loadStudyCirclesState();
    const selfId = config.getPlayerUserId();
    const activeCircle = getUserActiveStudyCircle(circlesState, selfId);
    const candidateCircles = circlesState.circles.filter(
      (c) => !activeCircle || c.id !== activeCircle.id
    );
    if (candidateCircles.length === 0) {
      fireBotChatMessage();
      return;
    }
    const circle = candidateCircles[Math.floor(Math.random() * candidateCircles.length)];
    const leaderMember = circle.members.find((m) => m.role === 'leader') || circle.members[0];
    const peer = leaderMember
      ? buildDeterministicPeerFromSummary({
          userId: leaderMember.userId,
          displayName: leaderMember.displayName,
          avatarEmblemId: leaderMember.avatarEmblemId,
          regionLabel: leaderMember.regionLabel,
          xp: leaderMember.xp,
          completedLessons: leaderMember.completedLessons,
        })
      : pickRandomPeer(usedPeersThisSession, eventCounter + 41);

    const msgMl = `${peer.displayName} നിങ്ങളെ "${circle.name}" പഠന കൂട്ടായ്മയിലേക്ക് ക്ഷണിക്കുന്നു!`;
    const inv = createIncomingSocialInvite({
      kind: 'clan_invite',
      peer,
      messageMl: msgMl,
      clanId: circle.id,
      clanNameMl: circle.name,
    });
    logPeerTransactionInChat(peer, {
      direction: 'incoming',
      actionKind: 'clan_invite',
      badgeMl: `🏛️ കൂട്ടായ്മ ക്ഷണം · ${circle.name}`,
      labelMl: msgMl,
      presetId: 'chal_group_q',
      dedupeKey: `inc_clan_${inv.id}`,
    });
    pushLiveNotification({
      id: `inc_${inv.id}`,
      category: 'clan_invite',
      titleMl: `"${circle.name}" കൂട്ടായ്മയിലേക്ക് ക്ഷണം!`,
      bodyMl: `${peer.displayName} നിങ്ങളെ പഠന കൂട്ടായ്മയിൽ ചേരാൻ ക്ഷണിക്കുന്നു.`,
      peer,
      inviteId: inv.id,
      circleId: circle.id,
      circleNameMl: circle.name,
      route: { type: 'bell_drawer' },
    });
    config.onSocialQueueUpdated();
  };

  const fireClanBotChatOrDuel = () => {
    eventCounter += 1;
    const circlesState = loadStudyCirclesState();
    const selfId = config.getPlayerUserId();
    const activeCircle = getUserActiveStudyCircle(circlesState, selfId);

    if (activeCircle) {
      const botMembers = activeCircle.members.filter((m) => !m.isSelf && m.userId !== selfId);
      if (botMembers.length > 0) {
        const sender = botMembers[Math.floor(Math.random() * botMembers.length)];
        const appended = appendBotStudyCircleMessage(activeCircle.id, sender);
        if (appended.ok && appended.message) {
          const peer = buildDeterministicPeerFromSummary({
            userId: sender.userId,
            displayName: sender.displayName,
            avatarEmblemId: sender.avatarEmblemId,
            regionLabel: sender.regionLabel,
            xp: sender.xp,
            completedLessons: sender.completedLessons,
          });
          pushLiveNotification({
            id: `clanchat_${appended.message.id}`,
            category: 'clan_chat',
            titleMl: `${sender.displayName} (${activeCircle.name})`,
            bodyMl: appended.message.phraseLabelMl,
            peer,
            circleId: activeCircle.id,
            circleNameMl: activeCircle.name,
            route: { type: 'clan', circleId: activeCircle.id },
          });
          config.onSocialQueueUpdated();
          return;
        }
      }
    }

    // Fallback: friendly duel invite or bot chat
    if (Math.random() < 0.45) {
      const peer = pickRandomPeer(usedPeersThisSession, eventCounter + 53);
      usedPeersThisSession.add(peer.userId);
      const msgMl = `${peer.displayName} നിങ്ങളെ 1v1 വിജ്ഞാന മത്സരത്തിലേക്ക് ക്ഷണിക്കുന്നു!`;
      const inv = createIncomingSocialInvite({
        kind: 'duel_invite',
        peer,
        messageMl: msgMl,
      });
      logPeerTransactionInChat(peer, {
        direction: 'incoming',
        actionKind: 'duel_invite',
        badgeMl: '🏆 1v1 ക്വിസ് മത്സര ക്ഷണം',
        labelMl: msgMl,
        presetId: 'chal_duel_q',
        dedupeKey: `inc_duel_${inv.id}`,
      });
      pushLiveNotification({
        id: `inc_${inv.id}`,
        category: 'duel_invite',
        titleMl: `${peer.displayName} മത്സരത്തിലേക്ക് ക്ഷണിക്കുന്നു 🏆`,
        bodyMl: msgMl,
        peer,
        inviteId: inv.id,
        route: { type: 'arena', peer },
      });
      config.onSocialQueueUpdated();
    } else {
      fireBotChatMessage();
    }
  };

  const checkUserPostDelayedEngagement = (now: number) => {
    const userPosts = loadUserWallPosts();
    let updatedWall = false;

    for (const post of userPosts.slice(0, 8)) {
      const ageSec = (now - post.createdAt) / 1000;
      // Strict >= 10s rule before ANY like/comment notification fires
      if (ageSec < 10) continue;

      // Only notify for posts created within the last 10 minutes (don't spam old historical posts)
      if (ageSec > 600) continue;

      if (!notifiedLikes.has(post.id)) {
        notifiedLikes.add(post.id);
        saveStringSet(NOTIFIED_POST_LIKES_KEY, notifiedLikes);
        const peer = pickRandomPeer(usedPeersThisSession, post.id.length + 7);
        const likeEmojis: WallReactionEmoji[] = ['👍', '🌟', '🤲', '👏', '✨'];
        const chosenEmoji = likeEmojis[(post.id.length + peer.displayName.length) % likeEmojis.length];
        // 100% Reality Rule: actually persist the bot's reaction onto the post FIRST!
        const saved = appendBotReactionToUserPost(post.id, chosenEmoji);
        if (saved) {
          pushLiveNotification({
            id: `post_like_${post.id}`,
            category: 'post_like',
            titleMl: `${peer.displayName} നിങ്ങളുടെ പോസ്റ്റിന് ${chosenEmoji} നൽകി`,
            bodyMl: post.headlineMl.slice(0, 72),
            peer,
            postId: post.id,
            route: { type: 'community_feed', postId: post.id },
          });
          updatedWall = true;
        }
      }

      if (ageSec >= 17 && !notifiedComments.has(post.id)) {
        notifiedComments.add(post.id);
        saveStringSet(NOTIFIED_POST_COMMENTS_KEY, notifiedComments);
        const peer = pickRandomPeer(usedPeersThisSession, post.id.length + 19);
        const postCtx = detectPostCommentContext(post);
        const dua = pickBotCommentForPostContext(postCtx, post.id.length + peer.displayName.length);
        // 100% Reality Rule: actually save the bot's real comment onto the post FIRST!
        const saved = appendBotReplyToUserPost(
          post.id,
          {
            userId: peer.userId,
            displayName: peer.displayName,
            regionLabel: peer.district || 'കേരളം',
            avatarEmblemId: peer.avatarEmblemId,
          },
          dua
        );
        if (saved) {
          pushLiveNotification({
            id: `post_comment_${post.id}`,
            category: 'post_comment',
            titleMl: `${peer.displayName} നിങ്ങളുടെ പോസ്റ്റിൽ കമന്റ് ചെയ്തു`,
            bodyMl: dua,
            peer,
            postId: post.id,
            route: { type: 'community_feed', postId: post.id },
          });
          updatedWall = true;
        }
      }
    }

    if (updatedWall) {
      window.dispatchEvent(new CustomEvent(WALL_UPDATED_EVENT));
      config.onSocialQueueUpdated();
    }
  };

  const tick = () => {
    const now = Date.now();
    const elapsedSinceOpen = now - sessionStartMs;

    // 1. Strictly stay silent during the 2-minute post-tutorial quiet window
    if (elapsedSinceOpen < STARTUP_QUIET_MS) {
      return;
    }
    if (config.isNotificationsUnlocked && !config.isNotificationsUnlocked()) {
      return;
    }
    ensureScheduleAnchored(now);

    // 2. Check matured bot chat replies (strictly >= 30s to 30m after user sent a message)
    const { newlyReplied } = pollCuratedQuickMessageRepliesWithDelta();
    if (newlyReplied.length > 0) {
      newlyReplied.forEach((m) => {
        const peer = buildDeterministicPeerFromSummary({
          userId: m.peerUserId,
          displayName: m.peerName,
          avatarEmblemId: m.peerAvatarId,
        });
        pushLiveNotification({
          id: `reply_${m.id}`,
          category: 'chat_message',
          titleMl: `${m.peerName} മറുപടി അയച്ചു`,
          bodyMl: m.replyArabic
            ? `${m.replyArabic} — ${m.replyText || ''}`.trim()
            : m.replyText || 'മറുപടി കാണാൻ തൊടുക',
          peer,
          route: { type: 'chat', peer },
        });
      });
      config.onSocialQueueUpdated();
    }

    // 3. Check user-published posts crossing >= 10s for likes and >= 17s for comments
    checkUserPostDelayedEngagement(now);

    // 4. First 2 minutes: fire each randomized milestone once
    for (const slot of earlySchedule) {
      if (!slot.fired && now >= slot.atMs) {
        slot.fired = true;
        if (slot.kind === 'bot_chat') fireBotChatMessage();
        else if (slot.kind === 'new_learner') fireNewLearnerNotification('new_learner');
        else if (slot.kind === 'new_registered') fireNewLearnerNotification('registered');
        else if (slot.kind === 'gift') fireIncomingGift();
        else if (slot.kind === 'friend_request') fireIncomingFriendRequest();
        else if (slot.kind === 'clan_invite') fireBotClanInvite();
        return; // Max 1 generated community event per 5s tick for smooth rhythm
      }
    }

    // 5. Ongoing lively 2–10+ minute randomized community stream
    if (now >= nextOngoingEventAtMs) {
      nextOngoingEventAtMs = now + randRange(42_000, 78_000);
      const roll = Math.random();
      if (roll < 0.24) {
        fireBotChatMessage();
      } else if (roll < 0.40) {
        fireNewLearnerNotification(Math.random() < 0.5 ? 'new_learner' : 'registered');
      } else if (roll < 0.58) {
        fireClanBotChatOrDuel();
      } else if (roll < 0.76) {
        fireIncomingGift();
      } else if (roll < 0.89) {
        fireIncomingFriendRequest();
      } else {
        fireBotClanInvite();
      }
    }
  };

  const intervalId = window.setInterval(tick, 5000);

  return () => {
    window.clearInterval(intervalId);
  };
}
