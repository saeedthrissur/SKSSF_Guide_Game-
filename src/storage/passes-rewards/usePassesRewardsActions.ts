import { useCallback, type Dispatch, type MutableRefObject, type SetStateAction } from "react";
import { getLocalDateKey } from "../../utils/gameStorage";
import { ecosystemSyncAdapter } from "../backup-skbkp/syncAdapter";
import { ANTI_INFLATION_CAPS, appendLedgerBlock } from "../wallet-coins/currencyCaps";
import {
  ALL_GUIDED_HUBS,
  type ActiveBoostInfo,
  type EcosystemActionResult,
  type EcosystemContextValue,
  type EcosystemState,
  type GuidedHubId,
  type SeasonalRecord,
} from "../wallet-coins/types";
import { PASS_14_TIERS } from "./knowledgePassCatalog";
import { isSeasonalEventLiveToday, SEASONAL_EVENTS_CATALOG } from "./seasonalEventsCatalog";

export function usePassesRewardsActions(params: {
  state: EcosystemState;
  stateRef: MutableRefObject<EcosystemState>;
  setState: Dispatch<SetStateAction<EcosystemState>>;
  boostInfo: ActiveBoostInfo;
  purchaseStoreItem: EcosystemContextValue["purchaseStoreItem"];
}) {
  const { state, stateRef, setState, boostInfo, purchaseStoreItem } = params;

  const claimWelcomeBonus = useCallback((): EcosystemActionResult => {
    const cur = stateRef.current;
    const alreadyClaimed =
      cur.progression.welcomeBonusClaimed ||
      cur.progression.claimedWelcomeGift ||
      cur.ledger.some((b) => b.action === 'welcome_gift_box_claim');
    if (alreadyClaimed) {
      return {
        ok: false,
        message: 'സ്വാഗത സമ്മാനം ഇതിനകം സ്വീകരിച്ചു കഴിഞ്ഞു.',
      };
    }

    const dS = ANTI_INFLATION_CAPS.WELCOME_BONUS_SILVER;
    const dG = ANTI_INFLATION_CAPS.WELCOME_BONUS_GOLD;

    // Synchronous same-tick anti-cheat lock against React 18 batching double-taps
    stateRef.current = {
      ...cur,
      progression: {
        ...cur.progression,
        welcomeBonusClaimed: true,
        claimedWelcomeGift: true,
      },
    };

    setState((prev) => {
      if (
        prev.progression.welcomeBonusClaimed ||
        prev.progression.claimedWelcomeGift ||
        prev.ledger.some((b) => b.action === 'welcome_gift_box_claim')
      ) {
        return prev;
      }
      const nextLedger = appendLedgerBlock(prev.ledger, {
        action: 'welcome_gift_box_claim',
        deltaSilver: dS,
        deltaGold: dG,
        deltaDiamond: 0,
        deltaXp: 0,
        meta: `${prev.identity.userId}|welcome_box`,
      });
      const updated: EcosystemState = {
        ...prev,
        wallet: {
          ...prev.wallet,
          silver: prev.wallet.silver + dS,
          gold: prev.wallet.gold + dG,
        },
        progression: {
          ...prev.progression,
          welcomeBonusClaimed: true,
          claimedWelcomeGift: true,
        },
        ledger: nextLedger,
      };
      stateRef.current = updated;
      return updated;
    });

    return {
      ok: true,
      message: `സ്വാഗത സമ്മാനം ലഭിച്ചു: +${dS} വെള്ളി, +${dG} സ്വർണ്ണം!`,
    };
  }, []);


  const markHubVisited = useCallback(
    (hub: GuidedHubId): { newlyVisited: boolean; rewardText?: string } => {
      let newlyVisited = false;
      let rewardText: string | undefined;

      setState((prev) => {
        if (prev.exploration.visitedHubs.includes(hub)) return prev;
        newlyVisited = true;
        const nextVisited = [...prev.exploration.visitedHubs, hub];
        const nextClaimed = [...prev.exploration.claimedDiscoveryRewards];
        let dS = 0;
        let dG = 0;
        const notes: string[] = [];

        if (hub === 'market' && !nextClaimed.includes('disc_market')) {
          dS += 10;
          nextClaimed.push('disc_market');
          notes.push('+10 വെള്ളി നാണയം (Wallet & Market സന്ദർശനം)');
        }
        if (hub === 'album' && !nextClaimed.includes('disc_album')) {
          dS += 10;
          nextClaimed.push('disc_album');
          notes.push('+10 വെള്ളി നാണയം (പൈതൃക ആൽബം സന്ദർശനം)');
        }
        if (
          ALL_GUIDED_HUBS.every((h) => nextVisited.includes(h)) &&
          !nextClaimed.includes('disc_all_6')
        ) {
          dG += 15;
          nextClaimed.push('disc_all_6');
          notes.push('+15 സ്വർണ്ണ നാണയം (6 പുതിയ വിഭാഗങ്ങളും പര്യവേക്ഷണം ചെയ്തു!)');
        }

        if (notes.length > 0) {
          rewardText = notes.join(' · ');
        }

        const nextLedger =
          dS > 0 || dG > 0
            ? appendLedgerBlock(prev.ledger, {
                action: `discovery_reward_${hub}`,
                deltaSilver: dS,
                deltaGold: dG,
                deltaDiamond: 0,
                deltaXp: 0,
                meta: notes.join(';'),
              })
            : prev.ledger;

        return {
          ...prev,
          wallet: {
            ...prev.wallet,
            silver: prev.wallet.silver + dS,
            gold: prev.wallet.gold + dG,
          },
          exploration: {
            visitedHubs: nextVisited,
            claimedDiscoveryRewards: nextClaimed,
          },
          ledger: nextLedger,
        };
      });

      return { newlyVisited, rewardText };
    },
    []
  );


  const claimPassTier = useCallback(
    (tierNumber: number, completedLessonsCount: number, streakDays: number): EcosystemActionResult => {
      const def = PASS_14_TIERS.find((t) => t.tier === tierNumber);
      if (!def) return { ok: false, message: 'ടയർ കണ്ടെത്തിയില്ല.' };
      if (completedLessonsCount < def.requiredLessons) {
        return {
          ok: false,
          message: `ഈ സമ്മാനം തുറക്കാൻ കുറഞ്ഞത് ${def.requiredLessons} പാഠങ്ങൾ പൂർത്തിയാക്കണം (നിലവിൽ: ${completedLessonsCount}).`,
        };
      }
      if (state.progression.claimedPassTiers.includes(tierNumber)) {
        return { ok: false, message: 'ഈ ടയർ സമ്മാനം ഇതിനകം സ്വീകരിച്ചു.' };
      }
      setState((prev) => {
        const nextLedger = appendLedgerBlock(prev.ledger, {
          action: `pass14_tier_${tierNumber}`,
          deltaSilver: def.rewardSilver,
          deltaGold: def.rewardGold,
          deltaDiamond: def.rewardDiamond,
          deltaXp: 0,
          meta: `streak:${streakDays}`,
        });
        const nextCards = def.cardId
          ? Array.from(new Set([...prev.progression.collectedHeritageCards, def.cardId]))
          : prev.progression.collectedHeritageCards;
        return {
          ...prev,
          wallet: {
            ...prev.wallet,
            silver: prev.wallet.silver + def.rewardSilver,
            gold: prev.wallet.gold + def.rewardGold,
            diamond: prev.wallet.diamond + def.rewardDiamond,
          },
          progression: {
            ...prev.progression,
            claimedPassTiers: [...prev.progression.claimedPassTiers, tierNumber],
            collectedHeritageCards: nextCards,
          },
          ledger: nextLedger,
        };
      });
      return {
        ok: true,
        message: `🏆 ടയർ ${tierNumber} സമ്മാനം ലഭിച്ചു: +${def.rewardSilver} വെള്ളി, +${def.rewardGold} സ്വർണ്ണം${
          def.rewardDiamond > 0 ? `, +${def.rewardDiamond} വജ്രം` : ''
        }!`,
      };
    },
    [state.progression.claimedPassTiers]
  );

  const recordLessonMastery = useCallback(
    (
      lessonId: string,
      stars: 1 | 2 | 3,
      isSpeedReplay = false
    ): {
      silverEarned: number;
      triggerPackReward: boolean;
      triggerCooldown: boolean;
      earnedLuckyTicket?: boolean;
      earnedRoyalTicket?: boolean;
      replayCountAfter?: number;
    } => {
      let silverEarned = 0;
      let triggerPackReward = false;
      let triggerCooldown = false;
      let earnedLuckyTicket = false;
      let earnedRoyalTicket = false;
      let replayCountAfter = stateRef.current.progression.replayMasteryCount ?? 0;
      const today = getLocalDateKey();
      const mult = boostInfo.is2xActive ? 2 : 1;

      setState((prev) => {
        const prevStars: number = prev.progression.lessonStars[lessonId] ?? 0;
        const bestStars = Math.max(prevStars, stars) as 1 | 2 | 3;

        // Unlimited Replay & Mastery Loop (handles explicit replays OR replaying any already-completed lesson)
        if (isSpeedReplay || prevStars > 0) {
          const countToday =
            prev.progression.speedReplayDateKey === today
              ? prev.progression.speedReplayCountToday
              : 0;
          const nextReplayMastery = (prev.progression.replayMasteryCount ?? 0) + 1;
          replayCountAfter = nextReplayMastery;

          // Always reward modest replay silver (extra boost for first 12/day) so replay feels great
          const baseReplaySilver = stars === 3 ? 16 : stars === 2 ? 12 : 8;
          silverEarned =
            countToday < ANTI_INFLATION_CAPS.MAX_SPEED_REPLAYS_PER_DAY
              ? baseReplaySilver * mult
              : 5;

          // Earn 🎟️ ഭാഗ്യ ടിക്കറ്റ് every 3 replay mastery wins
          if (nextReplayMastery % 3 === 0) {
            earnedLuckyTicket = true;
          }

          const nextLedger = appendLedgerBlock(prev.ledger, {
            action: 'speed_mastery_replay',
            deltaSilver: silverEarned,
            deltaGold: 0,
            deltaDiamond: 0,
            deltaXp: 10,
            meta: `${lessonId}|stars:${stars}|replay:${nextReplayMastery}`,
          });
          const updated: EcosystemState = {
            ...prev,
            wallet: { ...prev.wallet, silver: prev.wallet.silver + silverEarned },
            progression: {
              ...prev.progression,
              lessonStars: { ...prev.progression.lessonStars, [lessonId]: bestStars },
              speedReplayDateKey: today,
              speedReplayCountToday: countToday + 1,
              replayMasteryCount: nextReplayMastery,
              luckyTickets: (prev.progression.luckyTickets ?? 0) + (earnedLuckyTicket ? 1 : 0),
            },
            ledger: nextLedger,
          };
          stateRef.current = updated;
          return updated;
        }

        // First-time completion reward (reliably covers subsequent 40-Silver skips + market exchanges!)
        const baseSilver = (stars === 3 ? 55 : stars === 2 ? 48 : 42) * mult;
        const baseGold = (stars === 3 ? 6 : stars === 2 ? 4 : 2) * mult;
        const sRoom = Math.max(
          0,
          ANTI_INFLATION_CAPS.MAX_SILVER_FROM_LESSONS - prev.wallet.lessonSilverEmitted
        );
        const gRoom = Math.max(
          0,
          ANTI_INFLATION_CAPS.MAX_GOLD_FROM_LESSONS - prev.wallet.lessonGoldEmitted
        );
        const dS = Math.min(baseSilver, sRoom);
        const dG = Math.min(baseGold, gRoom);
        silverEarned = dS;

        const nextConsecutive = prev.progression.consecutiveLessonsSinceBreak + 1;
        const totalMastered = Object.keys({
          ...prev.progression.lessonStars,
          [lessonId]: bestStars,
        }).length;

        // 🎟️ ഭാഗ്യ ടിക്കറ്റ് earned every 3 completed lessons
        if (totalMastered > 0 && totalMastered % 3 === 0) {
          triggerPackReward = true;
          earnedLuckyTicket = true;
        }

        // 🎫 രാജകീയ ടിക്കറ്റ് earned at major milestones (10, 20, 30, 40, 50, 62 lessons)
        const ROYAL_MILESTONES = [10, 20, 30, 40, 50, 62];
        const prevClaimedRoyals = prev.progression.claimedRoyalLessonMilestones ?? [];
        const newRoyalMilestones = ROYAL_MILESTONES.filter(
          (m) => totalMastered >= m && !prevClaimedRoyals.includes(m)
        );
        if (newRoyalMilestones.length > 0) {
          earnedRoyalTicket = true;
        }

        // Keep continuous learning uninterrupted (no forced 1-hour lockout mid-playthrough)
        if (nextConsecutive >= ANTI_INFLATION_CAPS.COOLDOWN_AFTER_LESSONS) {
          triggerCooldown = false;
        }

        // Auto-unlock heritage cards by milestone count
        const nextCards = new Set(prev.progression.collectedHeritageCards);
        if (totalMastered >= 3) nextCards.add('hc_1951_skimvb');
        if (totalMastered >= 6) nextCards.add('hc_1954_sys');
        if (totalMastered >= 10) nextCards.add('hc_1963_jamia');
        if (totalMastered >= 15) nextCards.add('hc_1976_smf');
        if (totalMastered >= 18) nextCards.add('hc_1989_skssf');
        if (totalMastered >= 24) nextCards.add('hc_1993_sksbv');
        if (totalMastered >= 30) nextCards.add('hc_1995_tagore');
        if (totalMastered >= 36) nextCards.add('hc_1997_sathyadhara');
        if (totalMastered >= 44) nextCards.add('hc_viqaya');
        if (totalMastered >= 52) nextCards.add('hc_dars_kitabs');
        if (totalMastered >= 62) nextCards.add('hc_centenary_2026');

        const nextLedger =
          dS > 0 || dG > 0
            ? appendLedgerBlock(prev.ledger, {
                action: `lesson_complete_${lessonId}`,
                deltaSilver: dS,
                deltaGold: dG,
                deltaDiamond: 0,
                deltaXp: 15,
                meta: `stars:${bestStars}`,
              })
            : prev.ledger;

        const updated: EcosystemState = {
          ...prev,
          wallet: {
            ...prev.wallet,
            silver: prev.wallet.silver + dS,
            gold: prev.wallet.gold + dG,
            lessonSilverEmitted: prev.wallet.lessonSilverEmitted + dS,
            lessonGoldEmitted: prev.wallet.lessonGoldEmitted + dG,
          },
          progression: {
            ...prev.progression,
            lessonStars: { ...prev.progression.lessonStars, [lessonId]: bestStars },
            collectedHeritageCards: Array.from(nextCards),
            consecutiveLessonsSinceBreak: triggerCooldown ? 0 : nextConsecutive,
            cooldownUntil: triggerCooldown
              ? Date.now() + ANTI_INFLATION_CAPS.COOLDOWN_DURATION_MS
              : prev.progression.cooldownUntil,
            pendingPackReward: triggerPackReward ? true : prev.progression.pendingPackReward,
            rewardPackTriggersCount:
              prev.progression.rewardPackTriggersCount + (triggerPackReward ? 1 : 0),
            luckyTickets: (prev.progression.luckyTickets ?? 0) + (earnedLuckyTicket ? 1 : 0),
            royalTickets: (prev.progression.royalTickets ?? 0) + newRoyalMilestones.length,
            claimedRoyalLessonMilestones: [...prevClaimedRoyals, ...newRoyalMilestones],
          },
          ledger: nextLedger,
        };
        stateRef.current = updated;
        return updated;
      });

      return {
        silverEarned,
        triggerPackReward,
        triggerCooldown,
        earnedLuckyTicket,
        earnedRoyalTicket,
        replayCountAfter,
      };
    },
    [boostInfo.is2xActive]
  );


  const grantVipJumpPass = useCallback(() => {
    setState((prev) => ({
      ...prev,
      inventory: { ...prev.inventory, vipJumpPasses: prev.inventory.vipJumpPasses + 1 },
    }));
  }, []);

  const consumeVipJumpPass = useCallback((): boolean => {
    let ok = false;
    setState((prev) => {
      if (prev.inventory.vipJumpPasses <= 0) return prev;
      ok = true;
      return {
        ...prev,
        inventory: { ...prev.inventory, vipJumpPasses: prev.inventory.vipJumpPasses - 1 },
      };
    });
    return ok;
  }, []);

  const triggerCooldownNow = useCallback(() => {
    setState((prev) => ({
      ...prev,
      progression: {
        ...prev.progression,
        cooldownUntil: Date.now() + ANTI_INFLATION_CAPS.COOLDOWN_DURATION_MS,
        consecutiveLessonsSinceBreak: 0,
      },
    }));
  }, []);

  const clearCooldownNow = useCallback(() => {
    setState((prev) => ({
      ...prev,
      progression: {
        ...prev.progression,
        cooldownUntil: 0,
        consecutiveLessonsSinceBreak: 0,
      },
    }));
  }, []);

  const resetGameProgressOnly = useCallback(() => {
    setState((prev) => ({
      ...prev,
      progression: {
        ...prev.progression,
        lessonStars: {},
        consecutiveLessonsSinceBreak: 0,
        cooldownUntil: 0,
        pendingPackReward: false,
        completedBossLevels: [],
        claimedPassTiers: [],
        speedReplayCountToday: 0,
      },
    }));
  }, []);

  const skipCooldown = useCallback(
    (payWith: 'gold' | 'diamond'): EcosystemActionResult => {
      return purchaseStoreItem(
        payWith === 'gold' ? 'cooldown_skip_gold' : 'cooldown_skip_diamond'
      );
    },
    [purchaseStoreItem]
  );

  const markBossLevelComplete = useCallback((level: number) => {
    setState((prev) => {
      if (prev.progression.completedBossLevels.includes(level)) return prev;
      const nextLedger = appendLedgerBlock(prev.ledger, {
        action: `level_${level}_boss_victory`,
        deltaSilver: 40,
        deltaGold: 15,
        deltaDiamond: 1,
        deltaXp: 50,
        meta: `boss_L${level}`,
      });
      return {
        ...prev,
        wallet: {
          ...prev.wallet,
          silver: prev.wallet.silver + 40,
          gold: prev.wallet.gold + 15,
          diamond: prev.wallet.diamond + 1,
        },
        progression: {
          ...prev.progression,
          completedBossLevels: [...prev.progression.completedBossLevels, level],
        },
        ledger: nextLedger,
      };
    });
  }, []);

  const recordSeasonalResult = useCallback(
    (eventId: string, score: number, total: number, miniGameWon = false) => {
      const now = new Date();
      const ev = SEASONAL_EVENTS_CATALOG.find((item) => item.id === eventId);
      // STRICT REAL-DATE ENFORCEMENT: Never allow completing or claiming off-date seasonal events!
      if (!ev || !isSeasonalEventLiveToday(ev, now)) return;

      const year = now.getFullYear();
      setState((prev) => {
        const existing = prev.progression.seasonalRecords.find(
          (r) => r.eventId === eventId && r.year === year
        );
        const bestScore = existing ? Math.max(existing.bestScore, score) : score;
        const wonGame = Boolean(existing?.miniGameWon || miniGameWon);
        const qualifiesForSpecialReward = wonGame && bestScore >= Math.max(1, total - 1);
        const trophyAlreadyAwarded = Boolean(existing?.trophyAwarded);
        const awardingNow = qualifiesForSpecialReward && !trophyAlreadyAwarded;

        const nextRecords = [
          ...prev.progression.seasonalRecords.filter(
            (r) => !(r.eventId === eventId && r.year === year)
          ),
          {
            eventId,
            year,
            bestScore,
            totalQuestions: total,
            playedAt: Date.now(),
            miniGameWon: wonGame,
            trophyAwarded: trophyAlreadyAwarded || awardingNow,
            trophyTitleMl: trophyAlreadyAwarded || awardingNow ? ev.trophyTitleMl : undefined,
          },
        ];

        const rewardSilver = awardingNow ? ev.specialReward.silver : 0;
        const rewardGold = awardingNow ? ev.specialReward.gold : !existing ? score * 8 : 0;
        const rewardDiamond = awardingNow ? ev.specialReward.diamond : 0;

        const nextLedger =
          rewardSilver > 0 || rewardGold > 0 || rewardDiamond > 0
            ? appendLedgerBlock(prev.ledger, {
                action: `seasonal_${eventId}_${year}`,
                deltaSilver: rewardSilver,
                deltaGold: rewardGold,
                deltaDiamond: rewardDiamond,
                deltaXp: awardingNow ? 40 : 15,
                meta: `score:${score}/${total};game:${wonGame ? 1 : 0}`,
              })
            : prev.ledger;

        return {
          ...prev,
          wallet: {
            ...prev.wallet,
            silver: prev.wallet.silver + rewardSilver,
            gold: prev.wallet.gold + rewardGold,
            diamond: prev.wallet.diamond + rewardDiamond,
          },
          progression: { ...prev.progression, seasonalRecords: nextRecords },
          ledger: nextLedger,
        };
      });
    },
    []
  );

  const consumeQuizHint = useCallback((kind: '5050' | 'time'): boolean => {
    let ok = false;
    setState((prev) => {
      if (kind === '5050') {
        if (prev.inventory.quizHint5050 > 0) {
          ok = true;
          return {
            ...prev,
            inventory: { ...prev.inventory, quizHint5050: prev.inventory.quizHint5050 - 1 },
          };
        }
        return prev;
      }
      if (prev.inventory.quizHintTime > 0) {
        ok = true;
        return {
          ...prev,
          inventory: { ...prev.inventory, quizHintTime: prev.inventory.quizHintTime - 1 },
        };
      }
      return prev;
    });
    return ok;
  }, []);


  return {
    claimWelcomeBonus,
    markHubVisited,
    claimPassTier,
    recordLessonMastery,
    grantVipJumpPass,
    consumeVipJumpPass,
    triggerCooldownNow,
    clearCooldownNow,
    resetGameProgressOnly,
    skipCooldown,
    markBossLevelComplete,
    recordSeasonalResult,
    consumeQuizHint,
  };
}
