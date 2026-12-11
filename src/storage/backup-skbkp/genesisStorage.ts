import { getLocalDateKey, loadDailyAndProfileState } from "../../utils/gameStorage";
import { clampToPostLaunchTimestamp } from "../../utils/malayalamDate";
import { sanitizeFinalPlayerText } from "../../utils/sanitize";
import { appendLedgerBlock } from "../wallet-coins/currencyCaps";
import type { CustomCurrencySlot, EcosystemState, GuidedHubId } from "../wallet-coins/types";
import {
  computeLedgerBlockHash,
  generateUserId,
  getDynamicOrigin,
  getUserBatchFromId,
  isAuthorizedAppId,
  isValidUserId,
  verifyHashChainIntegrity,
} from "./ecosystemCrypto";
import { SYNC_QUEUE_KEY } from "./syncAdapter";

const ECO_STORAGE_KEY = "skssf_ecosystem_state_v1";
const FORBIDDEN_KEYS = new Set(["__proto__", "constructor", "prototype"]);

export function createFreshEcosystemState(initialDisplayName?: string): EcosystemState {
  const daily = loadDailyAndProfileState();
  const savedName = initialDisplayName?.trim() || daily.profile.playerName?.trim() || '';
  const userId = generateUserId('B1');
  const today = getLocalDateKey();

  // Genesis block starts cleanly at 0; opening the Welcome Gift Box awards 120 Silver + 10 Gold!
  const genesisChain = appendLedgerBlock([], {
    action: 'account_genesis',
    deltaSilver: 0,
    deltaGold: 0,
    deltaDiamond: 0,
    deltaXp: 0,
    meta: `${userId}|origin:${getDynamicOrigin()}`,
  });

  const restoredFlag = Boolean(daily.restoredFromBackup);

  return {
    version: 1,
    identity: {
      userId,
      batch: 'B1',
      displayName: savedName,
      freeNameEditUsed: false,
      nameLocked: Boolean(daily.profile.lockedCertificateName || restoredFlag),
      restoredFromBackup: restoredFlag,
      nameHistory: [],
      masterProfileLink: {
        linked: false,
        profileHubAppId: 'APP-SK-PROFILE-00',
        cloudSyncReady: true,
        playGamesSocketReady: true,
      },
      verificationTier: 0,
      canVerifyEntities: false,
      attestations: [],
      orgRoles: [],
      linkedApps: {
        'APP-SK-GUIDE-01': { connectedAt: Date.now(), syncVersion: 1 },
      },
    },
    wallet: {
      silver: 0,
      gold: 0,
      diamond: 0,
      lessonSilverEmitted: 0,
      lessonGoldEmitted: 0,
      lessonDiamondEmitted: 0,
      claimedXpMilestones: [],
      customCurrencies: {},
      assetSlots: [],
    },
    inventory: {
      quizHint5050: 1,
      quizHintTime: 1,
      streakFreezes: 0,
      freeRoamStageUnlocked: false,
      unlockedBadgeFrames: ['classic'],
      activeBadgeFrame: 'classic',
      unlockedSoundPacks: ['classic'],
      vipJumpPasses: 0,
    },
    exploration: {
      visitedHubs: [],
      claimedDiscoveryRewards: [],
    },
    social: {
      friends: [],
      blockedUserIds: [],
      burnedGiftIds: [],
      giftDateKey: today,
      giftsSentToday: 0,
      giftsReceivedToday: 0,
      duelRewardDateKey: today,
      duelRewardsToday: 0,
      duelCreateDateKey: today,
      duelsCreatedToday: 0,
      giftedLessonIds: [],
      claimedInviteCodes: [],
    },
    progression: {
      welcomeBonusClaimed: false,
      claimedWelcomeGift: false,
      claimedMilestones: [],
      collectedHeritageCards: ['hc_1926_samastha'],
      foundHiddenStars: [],
      claimedPassTiers: [],
      lessonStars: {},
      speedReplayDateKey: today,
      speedReplayCountToday: 0,
      consecutiveLessonsSinceBreak: 0,
      cooldownUntil: 0,
      completedBossLevels: [],
      rewardPackTriggersCount: 0,
      pendingPackReward: false,
      luckyTickets: 1,
      royalTickets: 0,
      knowledgePearls: 0,
      unlockedCoverBanners: [],
      paidShareLessonIds: [],
      lastLessonShareAt: 0,
      replayMasteryCount: 0,
      claimedRoyalLessonMilestones: [],
      seasonalRecords: [],
      darsSyncStats: {
        kitabsLinked: ['فَتْحُ الْمُعِينْ', 'أَلْفِيَّةُ ابْنِ مَالِكْ'],
      },
    },
    ledger: genesisChain,
    tamperDetected: false,
  };
}

function sanitizeCustomCurrencies(raw: unknown): Record<string, CustomCurrencySlot> {
  const clean: Record<string, CustomCurrencySlot> = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return clean;
  const src = raw as Record<string, unknown>;
  for (const key of Object.keys(src)) {
    if (FORBIDDEN_KEYS.has(key) || key.length > 40) continue;
    const val = src[key] as Partial<CustomCurrencySlot>;
    if (
      val &&
      typeof val === 'object' &&
      val.appId &&
      isAuthorizedAppId(val.appId) &&
      typeof val.balance === 'number' &&
      Number.isFinite(val.balance) &&
      typeof val.symbol === 'string' &&
      typeof val.labelMl === 'string'
    ) {
      clean[key] = {
        appId: val.appId,
        symbol: val.symbol.slice(0, 12),
        labelMl: val.labelMl.slice(0, 40),
        balance: Math.max(0, Math.round(val.balance)),
        updatedAt: typeof val.updatedAt === 'number' ? val.updatedAt : Date.now(),
      };
    }
  }
  return clean;
}

export function loadEcosystemState(): EcosystemState {
  try {
    const raw = localStorage.getItem(ECO_STORAGE_KEY);
    if (!raw) {
      const fresh = createFreshEcosystemState();
      saveEcosystemState(fresh);
      return fresh;
    }
    const parsed = JSON.parse(raw) as Partial<EcosystemState>;
    const fallback = createFreshEcosystemState();
    if (!parsed || typeof parsed !== 'object' || !parsed.identity || !parsed.wallet) {
      return fallback;
    }

    const ledger = Array.isArray(parsed.ledger) ? parsed.ledger : fallback.ledger;
    const rawSilver = typeof parsed.wallet.silver === 'number' ? Math.round(parsed.wallet.silver) : 50;
    const rawGold = typeof parsed.wallet.gold === 'number' ? Math.round(parsed.wallet.gold) : 10;
    const rawDiamond = typeof parsed.wallet.diamond === 'number' ? Math.round(parsed.wallet.diamond) : 0;

    const integrity = verifyHashChainIntegrity(ledger, {
      silver: rawSilver,
      gold: rawGold,
      diamond: rawDiamond,
    });

    // If localStorage was manually edited, recompute trusted balances directly from the valid prefix of the Hash Chain!
    let trustedSilver = rawSilver;
    let trustedGold = rawGold;
    let trustedDiamond = rawDiamond;
    let tamperDetected = false;
    let tamperMessage: string | undefined;

    if (!integrity.valid) {
      tamperDetected = true;
      tamperMessage =
        'ലോക്കൽ സ്റ്റോറേജിൽ അനധികൃത മാറ്റം കണ്ടെത്തി! ഹാഷ് ചെയിൻ ലെഡ്ജർ അനുസരിച്ച് യഥാർത്ഥ ബാലൻസ് സുരക്ഷിതമായി പുനഃസ്ഥാപിച്ചു.';
      let s = 0;
      let g = 0;
      let d = 0;
      for (let i = 0; i < ledger.length; i++) {
        const blk = ledger[i];
        const expectedPrev = i === 0 ? 'GENESIS-SKSSF-000000' : ledger[i - 1].currentHash;
        if (blk.prevHash !== expectedPrev) break;
        const hash = computeLedgerBlockHash({
          index: blk.index,
          ts: blk.ts,
          action: blk.action,
          deltaSilver: blk.deltaSilver,
          deltaGold: blk.deltaGold,
          deltaDiamond: blk.deltaDiamond,
          deltaXp: blk.deltaXp,
          meta: blk.meta,
          prevHash: blk.prevHash,
        });
        if (hash !== blk.currentHash) break;
        s += blk.deltaSilver;
        g += blk.deltaGold;
        d += blk.deltaDiamond;
      }
      trustedSilver = Math.max(0, s);
      trustedGold = Math.max(0, g);
      trustedDiamond = Math.max(0, d);
    }

    const today = getLocalDateKey();
    const sameGiftDay = parsed.social?.giftDateKey === today;
    const sameReplayDay = parsed.progression?.speedReplayDateKey === today;

    const daily = loadDailyAndProfileState();
    const restoredFlag = Boolean(parsed.identity.restoredFromBackup || daily.restoredFromBackup);
    const mergedLocked = Boolean(
      parsed.identity.nameLocked || daily.profile.lockedCertificateName || restoredFlag
    );
    const resolvedUserId = isValidUserId(parsed.identity.userId || '')
      ? parsed.identity.userId!
      : fallback.identity.userId;

    const merged: EcosystemState = {
      version: 1,
      identity: {
        ...fallback.identity,
        ...parsed.identity,
        userId: resolvedUserId,
        batch: getUserBatchFromId(resolvedUserId),
        displayName:
          daily.profile.lockedCertificateName ||
          parsed.identity.displayName ||
          daily.profile.playerName ||
          '',
        nameLocked: mergedLocked,
        restoredFromBackup: restoredFlag,
        masterProfileLink: {
          ...fallback.identity.masterProfileLink,
          ...(parsed.identity.masterProfileLink || {}),
        },
        attestations: Array.isArray(parsed.identity.attestations)
          ? parsed.identity.attestations.slice(-30)
          : [],
        orgRoles: Array.isArray(parsed.identity.orgRoles)
          ? parsed.identity.orgRoles.slice(0, 12)
          : [],
        nameHistory: Array.isArray(parsed.identity.nameHistory)
          ? parsed.identity.nameHistory.slice(-20)
          : [],
        linkedApps: parsed.identity.linkedApps || fallback.identity.linkedApps,
      },
      wallet: {
        ...fallback.wallet,
        ...parsed.wallet,
        silver: trustedSilver,
        gold: trustedGold,
        diamond: trustedDiamond,
        claimedXpMilestones: Array.isArray(parsed.wallet.claimedXpMilestones)
          ? parsed.wallet.claimedXpMilestones
          : [],
        customCurrencies: sanitizeCustomCurrencies(parsed.wallet.customCurrencies),
        assetSlots: Array.isArray(parsed.wallet.assetSlots)
          ? parsed.wallet.assetSlots.filter((a) => a && isAuthorizedAppId(a.appId))
          : [],
      },
      inventory: {
        ...fallback.inventory,
        ...(parsed.inventory || {}),
      },
      exploration: {
        visitedHubs: Array.isArray(parsed.exploration?.visitedHubs)
          ? parsed.exploration.visitedHubs
          : [],
        claimedDiscoveryRewards: Array.isArray(parsed.exploration?.claimedDiscoveryRewards)
          ? parsed.exploration.claimedDiscoveryRewards
          : [],
      },
      social: {
        ...fallback.social,
        ...(parsed.social || {}),
        giftDateKey: today,
        giftsSentToday: sameGiftDay ? parsed.social?.giftsSentToday ?? 0 : 0,
        giftsReceivedToday: sameGiftDay ? parsed.social?.giftsReceivedToday ?? 0 : 0,
        duelRewardDateKey: today,
        duelRewardsToday:
          parsed.social?.duelRewardDateKey === today ? parsed.social?.duelRewardsToday ?? 0 : 0,
        duelCreateDateKey: today,
        duelsCreatedToday:
          parsed.social?.duelCreateDateKey === today ? parsed.social?.duelsCreatedToday ?? 0 : 0,
        friends: Array.isArray(parsed.social?.friends) ? parsed.social.friends : [],
        blockedUserIds: Array.isArray(parsed.social?.blockedUserIds)
          ? parsed.social.blockedUserIds.slice(-200)
          : [],
        burnedGiftIds: Array.isArray(parsed.social?.burnedGiftIds)
          ? parsed.social.burnedGiftIds.slice(-300)
          : [],
        giftedLessonIds: Array.isArray(parsed.social?.giftedLessonIds)
          ? parsed.social.giftedLessonIds
          : [],
        claimedInviteCodes: Array.isArray(parsed.social?.claimedInviteCodes)
          ? parsed.social.claimedInviteCodes
          : [],
      },
      progression: {
        ...fallback.progression,
        ...(parsed.progression || {}),
        welcomeBonusClaimed:
          typeof parsed.progression?.welcomeBonusClaimed === 'boolean'
            ? parsed.progression.welcomeBonusClaimed ||
              parsed.progression?.claimedWelcomeGift === true ||
              ledger.some((b) => b.action === 'welcome_gift_box_claim')
            : true,
        claimedWelcomeGift:
          parsed.progression?.welcomeBonusClaimed === true ||
          parsed.progression?.claimedWelcomeGift === true ||
          ledger.some((b) => b.action === 'welcome_gift_box_claim'),
        claimedMilestones: Array.isArray(parsed.progression?.claimedMilestones)
          ? Array.from(
              new Set(
                parsed.progression.claimedMilestones.filter((m): m is string => typeof m === 'string')
              )
            )
          : [],
        speedReplayDateKey: today,
        speedReplayCountToday: sameReplayDay
          ? parsed.progression?.speedReplayCountToday ?? 0
          : 0,
        collectedHeritageCards: Array.isArray(parsed.progression?.collectedHeritageCards)
          ? Array.from(new Set(['hc_1926_samastha', ...parsed.progression.collectedHeritageCards]))
          : ['hc_1926_samastha'],
        foundHiddenStars: Array.isArray(parsed.progression?.foundHiddenStars)
          ? parsed.progression.foundHiddenStars
          : [],
        claimedPassTiers: Array.isArray(parsed.progression?.claimedPassTiers)
          ? parsed.progression.claimedPassTiers
          : [],
        lessonStars: parsed.progression?.lessonStars || {},
        luckyTickets:
          typeof parsed.progression?.luckyTickets === 'number'
            ? Math.max(0, Math.floor(parsed.progression.luckyTickets))
            : fallback.progression.luckyTickets,
        royalTickets:
          typeof parsed.progression?.royalTickets === 'number'
            ? Math.max(0, Math.floor(parsed.progression.royalTickets))
            : 0,
        knowledgePearls:
          typeof parsed.progression?.knowledgePearls === 'number'
            ? Math.max(0, Math.floor(parsed.progression.knowledgePearls))
            : 0,
        unlockedCoverBanners: Array.isArray(parsed.progression?.unlockedCoverBanners)
          ? parsed.progression.unlockedCoverBanners.filter((x): x is string => typeof x === 'string')
          : [],
        paidShareLessonIds: Array.isArray(parsed.progression?.paidShareLessonIds)
          ? parsed.progression.paidShareLessonIds.filter((x): x is string => typeof x === 'string')
          : [],
        lastLessonShareAt:
          typeof parsed.progression?.lastLessonShareAt === 'number' &&
          Number.isFinite(parsed.progression.lastLessonShareAt)
            ? parsed.progression.lastLessonShareAt
            : 0,
        replayMasteryCount:
          typeof parsed.progression?.replayMasteryCount === 'number'
            ? Math.max(0, Math.floor(parsed.progression.replayMasteryCount))
            : 0,
        claimedRoyalLessonMilestones: Array.isArray(parsed.progression?.claimedRoyalLessonMilestones)
          ? parsed.progression.claimedRoyalLessonMilestones
          : [],
        completedBossLevels: Array.isArray(parsed.progression?.completedBossLevels)
          ? parsed.progression.completedBossLevels
          : [],
        seasonalRecords: Array.isArray(parsed.progression?.seasonalRecords)
          ? parsed.progression.seasonalRecords
          : [],
        darsSyncStats: parsed.progression?.darsSyncStats || fallback.progression.darsSyncStats,
      },
      ledger,
      tamperDetected,
      tamperMessage,
    };

    return merged;
  } catch {
    const fresh = createFreshEcosystemState();
    saveEcosystemState(fresh);
    return fresh;
  }
}

export function saveEcosystemState(state: EcosystemState): void {
  try {
    localStorage.setItem(ECO_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearEcosystemStorage(): void {
  try {
    localStorage.removeItem(ECO_STORAGE_KEY);
    localStorage.removeItem(SYNC_QUEUE_KEY);
  } catch {
    // Ignore
  }
}
