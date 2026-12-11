import { useCallback, type Dispatch, type MutableRefObject, type SetStateAction } from "react";
import { getLocalDateKey, loadDailyAndProfileState } from "../../utils/gameStorage";
import { sanitizeFinalPlayerText } from "../../utils/sanitize";
import {
  createSignedGiftVoucher,
  formatShortUserId,
  getDynamicOrigin,
  isValidUserId,
  verifySignedGiftVoucher,
  type SignedGiftVoucher,
} from "../backup-skbkp/ecosystemCrypto";
import { ecosystemSyncAdapter } from "../backup-skbkp/syncAdapter";
import { ANTI_INFLATION_CAPS, appendLedgerBlock } from "./currencyCaps";
import type { ActiveBoostInfo, EcosystemActionResult, EcosystemState } from "./types";

export function useWalletCoinActions(params: {
  state: EcosystemState;
  stateRef: MutableRefObject<EcosystemState>;
  setState: Dispatch<SetStateAction<EcosystemState>>;
  boostInfo: ActiveBoostInfo;
}) {
  const { state, stateRef, setState, boostInfo } = params;

  const transactCurrency = useCallback(
    (params: {
      action: string;
      deltaSilver?: number;
      deltaGold?: number;
      deltaDiamond?: number;
      deltaXp?: number;
      meta?: string;
      applyBoost?: boolean;
      fromLesson?: boolean;
      oneTimeMilestoneId?: string;
    }): EcosystemActionResult => {
      const snap = stateRef.current;
      if (
        params.oneTimeMilestoneId &&
        (snap.progression.claimedMilestones || []).includes(params.oneTimeMilestoneId)
      ) {
        return { ok: false, message: 'ഈ നേട്ടത്തിന്റെ സമ്മാനം ഇതിനകം ലഭിച്ചു കഴിഞ്ഞു.' };
      }

      const mult = params.applyBoost && boostInfo.is2xActive ? 2 : 1;
      const preDS = Math.round(
        (params.deltaSilver ?? 0) * (params.deltaSilver && params.deltaSilver > 0 ? mult : 1)
      );
      const preDG = Math.round(
        (params.deltaGold ?? 0) * (params.deltaGold && params.deltaGold > 0 ? mult : 1)
      );
      const preDD = Math.round(params.deltaDiamond ?? 0);

      // Synchronous atomic sufficiency check BEFORE React queues state update
      if (
        snap.wallet.silver + preDS < 0 ||
        snap.wallet.gold + preDG < 0 ||
        snap.wallet.diamond + preDD < 0
      ) {
        return { ok: false, message: 'ആവശ്യമായ നാണയങ്ങൾ / വജ്രങ്ങൾ Wallet-ൽ ഇല്ല.' };
      }

      setState((prev) => {
        if (
          params.oneTimeMilestoneId &&
          (prev.progression.claimedMilestones || []).includes(params.oneTimeMilestoneId)
        ) {
          return prev;
        }
        let dS = Math.round(
          (params.deltaSilver ?? 0) * (params.deltaSilver && params.deltaSilver > 0 ? mult : 1)
        );
        let dG = Math.round(
          (params.deltaGold ?? 0) * (params.deltaGold && params.deltaGold > 0 ? mult : 1)
        );
        let dD = Math.round(params.deltaDiamond ?? 0);
        const dXp = Math.round(params.deltaXp ?? 0);

        // Enforce anti-inflation caps for lesson earnings
        let nextLessonS = prev.wallet.lessonSilverEmitted;
        let nextLessonG = prev.wallet.lessonGoldEmitted;
        let nextLessonD = prev.wallet.lessonDiamondEmitted;

        if (params.fromLesson) {
          if (dS > 0) {
            const room = Math.max(0, ANTI_INFLATION_CAPS.MAX_SILVER_FROM_LESSONS - nextLessonS);
            dS = Math.min(dS, room);
            nextLessonS += dS;
          }
          if (dG > 0) {
            const room = Math.max(0, ANTI_INFLATION_CAPS.MAX_GOLD_FROM_LESSONS - nextLessonG);
            dG = Math.min(dG, room);
            nextLessonG += dG;
          }
          if (dD > 0) {
            const room = Math.max(0, ANTI_INFLATION_CAPS.MAX_DIAMOND_FROM_LESSONS - nextLessonD);
            dD = Math.min(dD, room);
            nextLessonD += dD;
          }
        }

        const nextS = prev.wallet.silver + dS;
        const nextG = prev.wallet.gold + dG;
        const nextD = prev.wallet.diamond + dD;

        if (nextS < 0 || nextG < 0 || nextD < 0) {
          return prev;
        }

        const nextLedger = appendLedgerBlock(prev.ledger, {
          action: params.action,
          deltaSilver: dS,
          deltaGold: dG,
          deltaDiamond: dD,
          deltaXp: dXp,
          meta: params.meta,
        });

        ecosystemSyncAdapter.enqueueMutation({
          id: `mut_${Date.now()}`,
          batch: prev.identity.batch,
          userId: prev.identity.userId,
          ledgerHead: nextLedger[nextLedger.length - 1].currentHash,
          ts: Date.now(),
          kind: 'wallet_delta',
        });

        const nextClaimedMilestones = params.oneTimeMilestoneId
          ? Array.from(new Set([...(prev.progression.claimedMilestones || []), params.oneTimeMilestoneId]))
          : prev.progression.claimedMilestones || [];

        const updated: EcosystemState = {
          ...prev,
          wallet: {
            ...prev.wallet,
            silver: nextS,
            gold: nextG,
            diamond: nextD,
            lessonSilverEmitted: nextLessonS,
            lessonGoldEmitted: nextLessonG,
            lessonDiamondEmitted: nextLessonD,
          },
          progression: {
            ...prev.progression,
            claimedMilestones: nextClaimedMilestones,
          },
          ledger: nextLedger,
        };
        stateRef.current = updated;
        return updated;
      });
      return { ok: true, message: 'ഇടപാട് പൂർത്തിയായി.' };
    },
    [boostInfo.is2xActive]
  );

  const getClaimableXpMilestones = useCallback(
    (currentXp: number): number[] => {
      const claimable: number[] = [];
      const maxTier = Math.floor(Math.max(0, currentXp) / 500) * 500;
      for (let m = 500; m <= maxTier; m += 500) {
        if (!state.wallet.claimedXpMilestones.includes(m)) {
          claimable.push(m);
        }
      }
      return claimable;
    },
    [state.wallet.claimedXpMilestones]
  );

  const claimXpDiamondMilestone = useCallback(
    (currentXp: number): EcosystemActionResult => {
      const claimable = getClaimableXpMilestones(currentXp);
      if (claimable.length === 0) {
        return {
          ok: false,
          message: 'അടുത്ത 500 XP മൈൽസ്റ്റോൺ പൂർത്തിയാക്കുമ്പോൾ +1 വജ്രം ക്ലെയിം ചെയ്യാം.',
        };
      }
      const nextMilestone = claimable[0];
      setState((prev) => {
        if (prev.wallet.claimedXpMilestones.includes(nextMilestone)) return prev;
        const nextLedger = appendLedgerBlock(prev.ledger, {
          action: 'xp_500_milestone_diamond',
          deltaSilver: 0,
          deltaGold: 0,
          deltaDiamond: 1,
          deltaXp: 0,
          meta: `milestone:${nextMilestone}XP`,
        });
        return {
          ...prev,
          wallet: {
            ...prev.wallet,
            diamond: prev.wallet.diamond + 1,
            claimedXpMilestones: [...prev.wallet.claimedXpMilestones, nextMilestone],
          },
          ledger: nextLedger,
        };
      });
      return {
        ok: true,
        message: `🎉 ${nextMilestone} XP മൈൽസ്റ്റോൺ ബോണസ്! +1 വജ്രം (Diamond) ലഭിച്ചു (നിങ്ങളുടെ XP കുറയില്ല!).`,
      };
    },
    [getClaimableXpMilestones]
  );

  const exchangeCurrency = useCallback(
    (
      direction:
        | 'silver_to_gold'
        | 'gold_to_silver'
        | 'gold_to_diamond'
        | 'diamond_to_gold'
        | 'diamond_to_silver'
    ): EcosystemActionResult => {
      // Strict 10:1 Parity: 10 Silver = 1 Gold | 100 Gold = 1 Diamond (1000 Silver = 1 Diamond)
      if (direction === 'silver_to_gold') {
        return transactCurrency({
          action: 'exchange_silver_to_gold',
          deltaSilver: -10,
          deltaGold: 1,
          meta: '10S->1G',
        });
      }
      if (direction === 'gold_to_silver') {
        return transactCurrency({
          action: 'exchange_gold_to_silver',
          deltaGold: -1,
          deltaSilver: 10,
          meta: '1G->10S',
        });
      }
      if (direction === 'gold_to_diamond') {
        return transactCurrency({
          action: 'exchange_gold_to_diamond',
          deltaGold: -100,
          deltaDiamond: 1,
          meta: '100G->1D',
        });
      }
      if (direction === 'diamond_to_gold') {
        return transactCurrency({
          action: 'exchange_diamond_to_gold',
          deltaDiamond: -1,
          deltaGold: 100,
          meta: '1D->100G',
        });
      }
      return transactCurrency({
        action: 'exchange_diamond_to_silver',
        deltaDiamond: -1,
        deltaSilver: 1000,
        meta: '1D->1000S',
      });
    },
    [transactCurrency]
  );

  const purchaseStoreItem = useCallback(
    (
      item:
        | 'hint_5050'
        | 'hint_5050_gold'
        | 'hint_time'
        | 'hint_time_gold'
        | 'cooldown_skip_gold'
        | 'cooldown_skip_diamond'
        | 'extra_hp'
        | 'free_roam'
        | 'free_roam_diamond'
        | 'streak_freeze'
        | 'frame_royal_emerald'
        | 'frame_malabar_gold'
        | 'sound_malabar_oud'
        | 'sound_haram_chimes'
    ): EcosystemActionResult => {
      let outcome: EcosystemActionResult = { ok: false, message: 'വാങ്ങാൻ കഴിഞ്ഞില്ല.' };
      setState((prev) => {
        let dS = 0;
        let dG = 0;
        let dD = 0;
        const nextInv = { ...prev.inventory };
        let nextCooldown = prev.progression.cooldownUntil;
        let nextConsecutive = prev.progression.consecutiveLessonsSinceBreak;

        switch (item) {
          case 'hint_5050':
            dS = -ANTI_INFLATION_CAPS.LIFELINE_STD_SILVER;
            nextInv.quizHint5050 += 1;
            outcome = { ok: true, message: '✅ 50:50 ക്വിസ് ഹിന്റ് (+1) വാങ്ങി!' };
            break;
          case 'hint_5050_gold':
            dG = -ANTI_INFLATION_CAPS.LIFELINE_STD_GOLD;
            nextInv.quizHint5050 += 1;
            outcome = { ok: true, message: '✅ 50:50 ക്വിസ് ഹിന്റ് (+1) വാങ്ങി!' };
            break;
          case 'hint_time':
            dS = -ANTI_INFLATION_CAPS.LIFELINE_STD_SILVER;
            nextInv.quizHintTime += 1;
            outcome = { ok: true, message: '✅ ടൈം ഫ്രീസ് ഹിന്റ് (+1) വാങ്ങി!' };
            break;
          case 'hint_time_gold':
            dG = -ANTI_INFLATION_CAPS.LIFELINE_STD_GOLD;
            nextInv.quizHintTime += 1;
            outcome = { ok: true, message: '✅ ടൈം ഫ്രീസ് ഹിന്റ് (+1) വാങ്ങി!' };
            break;
          case 'cooldown_skip_gold':
            dG = -ANTI_INFLATION_CAPS.COOLDOWN_SKIP_GOLD;
            nextCooldown = 0;
            nextConsecutive = 0;
            outcome = { ok: true, message: '⚡ 100 സ്വർണ്ണം നൽകി 1 മണിക്കൂർ കൂൾഡൗൺ ഒഴിവാക്കി!' };
            break;
          case 'cooldown_skip_diamond':
            dD = -ANTI_INFLATION_CAPS.COOLDOWN_SKIP_DIAMOND;
            nextCooldown = 0;
            nextConsecutive = 0;
            outcome = { ok: true, message: '💎 1 വജ്രം നൽകി 1 മണിക്കൂർ കൂൾഡൗൺ ഒഴിവാക്കി!' };
            break;
          case 'extra_hp':
            dG = -ANTI_INFLATION_CAPS.EXTRA_HP_GOLD;
            outcome = { ok: true, message: '❤️ അധിക ജീവൻ (Extra HP) ലഭിച്ചു!' };
            break;
          case 'free_roam':
            if (prev.inventory.freeRoamStageUnlocked) {
              outcome = { ok: false, message: 'സ്റ്റേജ് അൺലോക്ക് ഇതിനകം സ്വന്തമാണ്.' };
              return prev;
            }
            dG = -ANTI_INFLATION_CAPS.FREE_ROAM_GOLD;
            nextInv.freeRoamStageUnlocked = true;
            outcome = { ok: true, message: '🗺️ 200 സ്വർണ്ണം നൽകി സ്റ്റേജ് അൺലോക്ക് സജീവമാക്കി!' };
            break;
          case 'free_roam_diamond':
            if (prev.inventory.freeRoamStageUnlocked) {
              outcome = { ok: false, message: 'സ്റ്റേജ് അൺലോക്ക് ഇതിനകം സ്വന്തമാണ്.' };
              return prev;
            }
            dD = -ANTI_INFLATION_CAPS.FREE_ROAM_DIAMOND;
            nextInv.freeRoamStageUnlocked = true;
            outcome = { ok: true, message: '💎 2 വജ്രം നൽകി സ്റ്റേജ് അൺലോക്ക് സജീവമാക്കി!' };
            break;
          case 'streak_freeze':
            dD = -ANTI_INFLATION_CAPS.STREAK_FREEZE_DIAMOND;
            nextInv.streakFreezes += 1;
            outcome = { ok: true, message: '❄️ സ്ട്രീക്ക് ഫ്രീസ് (+1) സുരക്ഷിതമാക്കി!' };
            break;
          case 'frame_royal_emerald':
            if (prev.inventory.unlockedBadgeFrames.includes('royal_emerald')) {
              outcome = { ok: false, message: 'റോയൽ എമറാൾഡ് ഫ്രെയിം ഇതിനകം അൺലോക്കാണ്.' };
              return prev;
            }
            dD = -ANTI_INFLATION_CAPS.BADGE_FRAME_DIAMOND;
            nextInv.unlockedBadgeFrames = [...prev.inventory.unlockedBadgeFrames, 'royal_emerald'];
            nextInv.activeBadgeFrame = 'royal_emerald';
            outcome = { ok: true, message: '🏅 റോയൽ എമറാൾഡ് ബാഡ്ജ് ഫ്രെയിം അൺലോക്ക് ചെയ്തു!' };
            break;
          case 'frame_malabar_gold':
            if (prev.inventory.unlockedBadgeFrames.includes('malabar_gold')) {
              outcome = { ok: false, message: 'മലബാർ ഗോൾഡ് ഫ്രെയിം ഇതിനകം അൺലോക്കാണ്.' };
              return prev;
            }
            dD = -ANTI_INFLATION_CAPS.BADGE_FRAME_DIAMOND;
            nextInv.unlockedBadgeFrames = [...prev.inventory.unlockedBadgeFrames, 'malabar_gold'];
            nextInv.activeBadgeFrame = 'malabar_gold';
            outcome = { ok: true, message: '✨ മലബാർ ഗോൾഡ് ബാഡ്ജ് ഫ്രെയിം അൺലോക്ക് ചെയ്തു!' };
            break;
          case 'sound_malabar_oud':
            if (prev.inventory.unlockedSoundPacks.includes('malabar_oud')) {
              outcome = { ok: false, message: 'ഈ ആംബിയന്റ് സൗണ്ട് പാക്ക് ഇതിനകം സ്വന്തമാണ്.' };
              return prev;
            }
            dD = -ANTI_INFLATION_CAPS.SOUND_PACK_DIAMOND;
            nextInv.unlockedSoundPacks = [...prev.inventory.unlockedSoundPacks, 'malabar_oud'];
            outcome = { ok: true, message: '🎵 മലബാർ ഊദ് ആംബിയന്റ് സൗണ്ട് പാക്ക് അൺലോക്ക് ചെയ്തു!' };
            break;
          case 'sound_haram_chimes':
            if (prev.inventory.unlockedSoundPacks.includes('haram_chimes')) {
              outcome = { ok: false, message: 'ഈ ആംബിയന്റ് സൗണ്ട് പാക്ക് ഇതിനകം സ്വന്തമാണ്.' };
              return prev;
            }
            dD = -ANTI_INFLATION_CAPS.SOUND_PACK_DIAMOND;
            nextInv.unlockedSoundPacks = [...prev.inventory.unlockedSoundPacks, 'haram_chimes'];
            outcome = { ok: true, message: '🔔 ക്രിസ്റ്റൽ ആംബിയന്റ് സൗണ്ട് പാക്ക് അൺലോക്ക് ചെയ്തു!' };
            break;
        }

        if (
          prev.wallet.silver + dS < 0 ||
          prev.wallet.gold + dG < 0 ||
          prev.wallet.diamond + dD < 0
        ) {
          outcome = { ok: false, message: 'ആവശ്യമായ നാണയങ്ങൾ / വജ്രങ്ങൾ Wallet-ൽ ഇല്ല.' };
          return prev;
        }

        const nextLedger = appendLedgerBlock(prev.ledger, {
          action: `store_buy_${item}`,
          deltaSilver: dS,
          deltaGold: dG,
          deltaDiamond: dD,
          deltaXp: 0,
          meta: item,
        });

        return {
          ...prev,
          wallet: {
            ...prev.wallet,
            silver: prev.wallet.silver + dS,
            gold: prev.wallet.gold + dG,
            diamond: prev.wallet.diamond + dD,
          },
          inventory: nextInv,
          progression: {
            ...prev.progression,
            cooldownUntil: nextCooldown,
            consecutiveLessonsSinceBreak: nextConsecutive,
          },
          ledger: nextLedger,
        };
      });
      return outcome;
    },
    []
  );


  const recordMultiplayerDuelReward = useCallback(
    (silver: number, gold: number, meta: string): EcosystemActionResult => {
      const today = getLocalDateKey();
      const countToday =
        state.social.duelRewardDateKey === today ? state.social.duelRewardsToday : 0;
      if (countToday >= ANTI_INFLATION_CAPS.MAX_DUEL_REWARDS_PER_DAY) {
        return {
          ok: false,
          message: `ഇന്നത്തെ പരമാവധി ${ANTI_INFLATION_CAPS.MAX_DUEL_REWARDS_PER_DAY} ഡ്യുവൽ നാണയ സമ്മാനങ്ങൾ നേടിക്കഴിഞ്ഞു. പരിശീലനത്തിനായി തുടർന്നും കളിക്കാം!`,
        };
      }
      const mult = boostInfo.is2xActive ? 2 : 1;
      const dS = Math.max(0, Math.round(silver)) * mult;
      const dG = Math.max(0, Math.round(gold)) * mult;
      setState((prev) => {
        const curToday =
          prev.social.duelRewardDateKey === today ? prev.social.duelRewardsToday : 0;
        if (curToday >= ANTI_INFLATION_CAPS.MAX_DUEL_REWARDS_PER_DAY) return prev;
        const nextLedger = appendLedgerBlock(prev.ledger, {
          action: 'multiplayer_duel_reward',
          deltaSilver: dS,
          deltaGold: dG,
          deltaDiamond: 0,
          deltaXp: 0,
          meta,
        });
        return {
          ...prev,
          wallet: {
            ...prev.wallet,
            silver: prev.wallet.silver + dS,
            gold: prev.wallet.gold + dG,
          },
          social: {
            ...prev.social,
            duelRewardDateKey: today,
            duelRewardsToday: curToday + 1,
          },
          ledger: nextLedger,
        };
      });
      return {
        ok: true,
        message: `🏆 ഡ്യുവൽ സമ്മാനം ലഭിച്ചു: ${dS > 0 ? `+${dS} വെള്ളി` : ''}${
          dS > 0 && dG > 0 ? ', ' : ''
        }${dG > 0 ? `+${dG} സ്വർണ്ണം` : ''} (${countToday + 1}/${
          ANTI_INFLATION_CAPS.MAX_DUEL_REWARDS_PER_DAY
        } ഇന്നത്തെ പരിധി).`,
      };
    },
    [state.social.duelRewardDateKey, state.social.duelRewardsToday, boostInfo.is2xActive]
  );

  const consumeDuelChallengeQuota = useCallback((): EcosystemActionResult => {
    const today = getLocalDateKey();
    const createdToday =
      state.social.duelCreateDateKey === today ? state.social.duelsCreatedToday : 0;
    if (createdToday >= ANTI_INFLATION_CAPS.MAX_DUEL_LINKS_PER_DAY) {
      return {
        ok: false,
        message: `സ്പാം തടയാൻ ദിവസേന പരമാവധി ${ANTI_INFLATION_CAPS.MAX_DUEL_LINKS_PER_DAY} ചലഞ്ച് ലിങ്കുകൾ മാത്രമേ സൃഷ്ടിക്കാനാകൂ.`,
      };
    }
    setState((prev) => {
      const curToday =
        prev.social.duelCreateDateKey === today ? prev.social.duelsCreatedToday : 0;
      return {
        ...prev,
        social: {
          ...prev.social,
          duelCreateDateKey: today,
          duelsCreatedToday: curToday + 1,
        },
      };
    });
    return { ok: true, message: 'ചലഞ്ച് ലിങ്ക് സൃഷ്ടിച്ചു.' };
  }, [state.social.duelCreateDateKey, state.social.duelsCreatedToday]);

  const createRecipientLockedGift = useCallback(
    (params: {
      toUserId: string;
      kind: 'silver' | 'gold' | 'diamond' | 'lesson_unlock';
      amount: number;
      lessonId?: string;
      lessonTitle?: string;
      payWith?: 'gold' | 'diamond';
      note?: string;
    }) => {
      if (state.identity.restoredFromBackup || loadDailyAndProfileState().restoredFromBackup) {
        return {
          ok: false,
          message:
            '🔒 സുരക്ഷാ നയം: ബാക്കപ്പ് റീസ്റ്റോർ ചെയ്ത അക്കൗണ്ടിൽ നിന്ന് പുറത്തേക്ക് സമ്മാനങ്ങൾ അയക്കാൻ കഴിയില്ല (കോയിൻ ഡ്യൂപ്ലിക്കേഷൻ തടയൽ).',
        };
      }
      const toId = params.toUserId.trim().toUpperCase();
      if (!isValidUserId(toId)) {
        return {
          ok: false,
          message: 'സ്വീകർത്താവിന്റെ ശരിയായ 32-അക്ഷര യൂണിക് ഐഡി നൽകുക (XXXX-XXXX-...).',
        };
      }
      if (toId === state.identity.userId) {
        return { ok: false, message: 'സ്വന്തം ഐഡിയിലേക്ക് സമ്മാനം അയക്കാൻ കഴിയില്ല.' };
      }
      const today = getLocalDateKey();
      const sentToday = state.social.giftDateKey === today ? state.social.giftsSentToday : 0;
      if (sentToday >= ANTI_INFLATION_CAPS.MAX_GIFTS_SENT_PER_DAY) {
        return {
          ok: false,
          message: `ദിവസേന പരമാവധി ${ANTI_INFLATION_CAPS.MAX_GIFTS_SENT_PER_DAY} സമ്മാനങ്ങൾ മാത്രമേ അയക്കാനാകൂ.`,
        };
      }

      const costS = params.kind === 'silver' ? Math.max(10, Math.round(params.amount)) : 0;
      const lessonUseGold = params.kind === 'lesson_unlock' && params.payWith === 'gold';
      const costG =
        params.kind === 'gold'
          ? Math.max(5, Math.round(params.amount))
          : lessonUseGold
          ? ANTI_INFLATION_CAPS.LESSON_GIFT_GOLD
          : 0;
      const costD =
        params.kind === 'diamond'
          ? Math.max(1, Math.round(params.amount))
          : params.kind === 'lesson_unlock' && !lessonUseGold
          ? ANTI_INFLATION_CAPS.LESSON_GIFT_DIAMOND
          : 0;

      if (
        state.wallet.silver < costS ||
        state.wallet.gold < costG ||
        state.wallet.diamond < costD
      ) {
        return { ok: false, message: 'ഈ സമ്മാനം അയക്കാൻ ആവശ്യമായ നാണയങ്ങൾ / വജ്രങ്ങൾ Wallet-ൽ ഇല്ല.' };
      }

      const created = createSignedGiftVoucher({
        kind: params.kind,
        amount: params.kind === 'lesson_unlock' ? 1 : Math.max(1, Math.round(params.amount)),
        lessonId: params.lessonId,
        lessonTitle: params.lessonTitle,
        fromUserId: state.identity.userId,
        fromName: state.identity.displayName || 'SKSSF പഠിതാവ്',
        toUserId: toId,
        note: params.note,
      });

      setState((prev) => {
        const nextLedger = appendLedgerBlock(prev.ledger, {
          action: `gift_send_${params.kind}`,
          deltaSilver: -costS,
          deltaGold: -costG,
          deltaDiamond: -costD,
          deltaXp: 0,
          meta: `${created.voucher.giftId}->${toId}`,
        });
        return {
          ...prev,
          wallet: {
            ...prev.wallet,
            silver: prev.wallet.silver - costS,
            gold: prev.wallet.gold - costG,
            diamond: prev.wallet.diamond - costD,
          },
          social: {
            ...prev.social,
            giftDateKey: today,
            giftsSentToday: (prev.social.giftDateKey === today ? prev.social.giftsSentToday : 0) + 1,
          },
          ledger: nextLedger,
        };
      });

      return {
        ok: true,
        message: `🎁 ${formatShortUserId(toId)} എന്ന സുഹൃത്തിനായി സൈൻ ചെയ്ത സമ്മാന വൗച്ചർ തയ്യാറായി!`,
        voucher: created.voucher,
        code: created.code,
        url: created.url,
      };
    },
    [state.identity, state.social, state.wallet]
  );

  const redeemRecipientLockedGift = useCallback(
    (rawCode: string): EcosystemActionResult => {
      const check = verifySignedGiftVoucher(rawCode, state.identity.userId);
      if (!check.valid || !check.voucher) {
        return { ok: false, message: check.error || 'സമ്മാന കോഡ് സാധുവല്ല.' };
      }
      const v = check.voucher;
      if (state.social.blockedUserIds.includes(v.fromUserId)) {
        return { ok: false, message: 'ബ്ലോക്ക് ചെയ്ത ഉപയോക്താവിൽ നിന്നുള്ള സമ്മാന വൗച്ചർ തടഞ്ഞു.' };
      }
      if (state.social.burnedGiftIds.includes(v.giftId)) {
        return { ok: false, message: 'ഈ സമ്മാന വൗച്ചർ ഇതിനകം ഉപയോഗിച്ചുകഴിഞ്ഞു (Single-Use Protection).' };
      }
      const today = getLocalDateKey();
      const recToday = state.social.giftDateKey === today ? state.social.giftsReceivedToday : 0;
      if (recToday >= ANTI_INFLATION_CAPS.MAX_GIFTS_RECEIVED_PER_DAY) {
        return {
          ok: false,
          message: `ദിവസേന പരമാവധി ${ANTI_INFLATION_CAPS.MAX_GIFTS_RECEIVED_PER_DAY} സമ്മാനങ്ങൾ മാത്രമേ സ്വീകരിക്കാനാകൂ.`,
        };
      }

      const dS = v.kind === 'silver' ? v.amount : 0;
      const dG = v.kind === 'gold' ? v.amount : 0;
      const dD = v.kind === 'diamond' ? v.amount : 0;

      setState((prev) => {
        const nextLedger = appendLedgerBlock(prev.ledger, {
          action: `gift_redeem_${v.kind}`,
          deltaSilver: dS,
          deltaGold: dG,
          deltaDiamond: dD,
          deltaXp: 0,
          meta: `${v.giftId}<-${v.fromUserId}`,
        });
        const nextGiftedLessons =
          v.kind === 'lesson_unlock' && v.lessonId
            ? Array.from(new Set([...prev.social.giftedLessonIds, v.lessonId]))
            : prev.social.giftedLessonIds;
        return {
          ...prev,
          wallet: {
            ...prev.wallet,
            silver: prev.wallet.silver + dS,
            gold: prev.wallet.gold + dG,
            diamond: prev.wallet.diamond + dD,
          },
          social: {
            ...prev.social,
            giftDateKey: today,
            giftsReceivedToday:
              (prev.social.giftDateKey === today ? prev.social.giftsReceivedToday : 0) + 1,
            burnedGiftIds: [...prev.social.burnedGiftIds, v.giftId],
            giftedLessonIds: nextGiftedLessons,
          },
          ledger: nextLedger,
        };
      });

      const desc =
        v.kind === 'lesson_unlock'
          ? `"${v.lessonTitle || v.lessonId}" പാഠം നിങ്ങൾക്ക് തുറന്നുകിട്ടി!`
          : v.kind === 'silver'
          ? `+${v.amount} വെള്ളി നാണയം ലഭിച്ചു!`
          : v.kind === 'gold'
          ? `+${v.amount} സ്വർണ്ണ നാണയം ലഭിച്ചു!`
          : `+${v.amount} വജ്രം ലഭിച്ചു!`;
      return { ok: true, message: `🎉 ${v.fromName} അയച്ച സമ്മാനം സ്വീകരിച്ചു: ${desc}`, data: v };
    },
    [state.identity.userId, state.social]
  );


  const grantTicket = useCallback((tier: 'lucky' | 'royal', count = 1) => {
    const safeCount = Math.max(1, Math.floor(count));
    setState((prev) => {
      const updated: EcosystemState = {
        ...prev,
        progression: {
          ...prev.progression,
          luckyTickets:
            tier === 'lucky'
              ? (prev.progression.luckyTickets ?? 0) + safeCount
              : prev.progression.luckyTickets ?? 0,
          royalTickets:
            tier === 'royal'
              ? (prev.progression.royalTickets ?? 0) + safeCount
              : prev.progression.royalTickets ?? 0,
        },
      };
      stateRef.current = updated;
      return updated;
    });
  }, []);

  const consumeTicketForRewardCenter = useCallback(
    (tier: 'lucky' | 'royal'): EcosystemActionResult => {
      const snap = stateRef.current;
      const available =
        tier === 'royal'
          ? snap.progression.royalTickets ?? 0
          : snap.progression.luckyTickets ?? 0;
      if (available <= 0) {
        return {
          ok: false,
          message:
            tier === 'royal'
              ? '🎫 രാജകീയ ടിക്കറ്റ് ലഭ്യമല്ല. 10, 20, 30 പാഠങ്ങളിലൂടെ നേടാം!'
              : '🎟️ ഭാഗ്യ ടിക്കറ്റ് ലഭ്യമല്ല. ഓരോ 3 പാഠങ്ങളും പൂർത്തിയാക്കുമ്പോൾ ലഭിക്കും!',
        };
      }
      // Synchronous anti-cheat decrement
      stateRef.current = {
        ...snap,
        progression: {
          ...snap.progression,
          luckyTickets:
            tier === 'lucky'
              ? Math.max(0, (snap.progression.luckyTickets ?? 0) - 1)
              : snap.progression.luckyTickets ?? 0,
          royalTickets:
            tier === 'royal'
              ? Math.max(0, (snap.progression.royalTickets ?? 0) - 1)
              : snap.progression.royalTickets ?? 0,
        },
      };
      setState((prev) => {
        const curAvail =
          tier === 'royal'
            ? prev.progression.royalTickets ?? 0
            : prev.progression.luckyTickets ?? 0;
        if (curAvail <= 0) return prev;
        const updated: EcosystemState = {
          ...prev,
          progression: {
            ...prev.progression,
            luckyTickets:
              tier === 'lucky' ? curAvail - 1 : prev.progression.luckyTickets ?? 0,
            royalTickets:
              tier === 'royal' ? curAvail - 1 : prev.progression.royalTickets ?? 0,
            pendingPackReward: false,
          },
        };
        stateRef.current = updated;
        return updated;
      });
      return {
        ok: true,
        message:
          tier === 'royal'
            ? '🎫 രാജകീയ ടിക്കറ്റ് ഉപയോഗിച്ചു!'
            : '🎟️ ഭാഗ്യ ടിക്കറ്റ് ഉപയോഗിച്ചു!',
      };
    },
    []
  );

  const addKnowledgePearls = useCallback((count = 1) => {
    const safeCount = Math.max(1, Math.floor(count));
    setState((prev) => {
      const updated: EcosystemState = {
        ...prev,
        progression: {
          ...prev.progression,
          knowledgePearls: (prev.progression.knowledgePearls ?? 0) + safeCount,
        },
      };
      stateRef.current = updated;
      return updated;
    });
  }, []);

  const redeemKnowledgePearls = useCallback(
    (
      reward: 'lucky_ticket' | 'cover_banner',
      coverBannerId?: string
    ): EcosystemActionResult => {
      const cost = ANTI_INFLATION_CAPS.PEARLS_FOR_REDEMPTION;
      const snap = stateRef.current;
      const currentPearls = snap.progression.knowledgePearls ?? 0;
      if (currentPearls < cost) {
        return {
          ok: false,
          message: `🧩 വിനിമയം ചെയ്യാൻ ${cost} വിജ്ഞാന മുത്തുകൾ ആവശ്യമാണ് (കൈവശം: ${currentPearls}/${cost}).`,
        };
      }

      if (reward === 'cover_banner') {
        const cleanBannerId = (coverBannerId || 'golden_rosette').trim();
        if (snap.progression.unlockedCoverBanners?.includes(cleanBannerId)) {
          return {
            ok: false,
            message: 'ഈ പ്രത്യേക കവർ ബാനർ ഇതിനകം നിങ്ങളുടെ ശേഖരത്തിലുണ്ട് — മറ്റൊരു തീം തിരഞ്ഞെടുക്കാം!',
          };
        }
        const updatedSnap: EcosystemState = {
          ...snap,
          progression: {
            ...snap.progression,
            knowledgePearls: Math.max(0, currentPearls - cost),
            unlockedCoverBanners: Array.from(
              new Set([...(snap.progression.unlockedCoverBanners || []), cleanBannerId])
            ),
          },
        };
        stateRef.current = updatedSnap;
        setState(updatedSnap);
        return {
          ok: true,
          message: '🎉 5 വിജ്ഞാന മുത്തുകൾ നൽകി പ്രത്യേക Profile കവർ ബാനർ സ്വന്തമാക്കി!',
        };
      }

      const updatedSnap: EcosystemState = {
        ...snap,
        progression: {
          ...snap.progression,
          knowledgePearls: Math.max(0, currentPearls - cost),
          luckyTickets: (snap.progression.luckyTickets ?? 0) + 1,
        },
      };
      stateRef.current = updatedSnap;
      setState(updatedSnap);
      return {
        ok: true,
        message: '🎟️ 5 വിജ്ഞാന മുത്തുകൾ നൽകി 1 ഭാഗ്യ ടിക്കറ്റ് സ്വന്തമാക്കി!',
      };
    },
    []
  );

  const chargeLuckyVaultEntry = useCallback(
    (
      tier: 'standard' | 'royal',
      method: 'ticket' | 'silver' | 'gold'
    ): EcosystemActionResult => {
      if (tier === 'royal' && method === 'silver') {
        return {
          ok: false,
          message: 'രാജകീയ ചക്രത്തിൽ 🎫 1 രാജകീയ ടിക്കറ്റ് അല്ലെങ്കിൽ 🥇 5 സ്വർണ്ണം മാത്രമേ ഉപയോഗിക്കാനാകൂ.',
        };
      }
      if (method === 'ticket') {
        return consumeTicketForRewardCenter(tier === 'royal' ? 'royal' : 'lucky');
      }
      if (tier === 'standard' && method === 'silver') {
        const res = transactCurrency({
          action: 'lucky_vault_standard_silver',
          deltaSilver: -ANTI_INFLATION_CAPS.STANDARD_WHEEL_SILVER,
        });
        return res.ok
          ? { ok: true, message: `🪙 ${ANTI_INFLATION_CAPS.STANDARD_WHEEL_SILVER} വെള്ളി നൽകി സാധാരണ ഭാഗ്യ ചക്രം തുറന്നു!` }
          : {
              ok: false,
              message: `സാധാരണ ചക്രത്തിന് ${ANTI_INFLATION_CAPS.STANDARD_WHEEL_SILVER} വെള്ളി ആവശ്യമാണ് (കൈവശം: ${stateRef.current.wallet.silver}).`,
            };
      }
      const goldCost =
        tier === 'royal'
          ? ANTI_INFLATION_CAPS.ROYAL_WHEEL_GOLD
          : ANTI_INFLATION_CAPS.STANDARD_WHEEL_GOLD;
      const res = transactCurrency({
        action: tier === 'royal' ? 'lucky_vault_royal_gold' : 'lucky_vault_standard_gold',
        deltaGold: -goldCost,
      });
      return res.ok
        ? {
            ok: true,
            message:
              tier === 'royal'
                ? `🥇 ${goldCost} സ്വർണ്ണം നൽകി രാജകീയ ചക്രം തുറന്നു!`
                : `🥇 ${goldCost} സ്വർണ്ണം നൽകി സാധാരണ ഭാഗ്യ ചക്രം തുറന്നു!`,
          }
        : {
            ok: false,
            message: `${tier === 'royal' ? 'രാജകീയ ചക്രത്തിന്' : 'സാധാരണ ചക്രത്തിന്'} ${goldCost} സ്വർണ്ണം ആവശ്യമാണ് (കൈവശം: ${stateRef.current.wallet.gold}).`,
          };
    },
    [consumeTicketForRewardCenter, transactCurrency]
  );

  const authorizeLessonShareLink = useCallback(
    (
      lessonId: string,
      mode: 'link' | 'official_card',
      payWith: 'silver' | 'gold' = 'silver'
    ): EcosystemActionResult & { cooldownRemainingSec?: number; feePaid?: boolean } => {
      const snap = stateRef.current;
      const now = Date.now();
      const elapsed = now - (snap.progression.lastLessonShareAt || 0);
      if (elapsed < ANTI_INFLATION_CAPS.LESSON_SHARE_COOLDOWN_MS) {
        const remainingSec = Math.max(
          1,
          Math.ceil((ANTI_INFLATION_CAPS.LESSON_SHARE_COOLDOWN_MS - elapsed) / 1000)
        );
        return {
          ok: false,
          cooldownRemainingSec: remainingSec,
          message: `⏳ തുടർച്ചയായ ലിങ്ക് ഷെയറിംഗ് തടയാൻ ${remainingSec} സെക്കൻഡ് കാത്തിരിക്കുക.`,
        };
      }

      if (mode === 'official_card') {
        const useGold = payWith === 'gold';
        const chargeRes = useGold
          ? transactCurrency({
              action: 'lesson_official_share_card_gold',
              deltaGold: -ANTI_INFLATION_CAPS.OFFICIAL_SHARE_CARD_GOLD,
              meta: lessonId,
            })
          : transactCurrency({
              action: 'lesson_official_share_card_silver',
              deltaSilver: -ANTI_INFLATION_CAPS.OFFICIAL_SHARE_CARD_SILVER,
              meta: lessonId,
            });
        if (!chargeRes.ok) {
          return {
            ok: false,
            message: useGold
              ? `🏅 ഒഫീഷ്യൽ ഷെയർ കാർഡിന് ${ANTI_INFLATION_CAPS.OFFICIAL_SHARE_CARD_GOLD} സ്വർണ്ണം ആവശ്യമാണ് (കൈവശം: ${stateRef.current.wallet.gold}).`
              : `🏅 ഒഫീഷ്യൽ ഷെയർ കാർഡിന് ${ANTI_INFLATION_CAPS.OFFICIAL_SHARE_CARD_SILVER} വെള്ളി ആവശ്യമാണ് (കൈവശം: ${stateRef.current.wallet.silver}).`,
          };
        }
        setState((prev) => {
          const updated: EcosystemState = {
            ...prev,
            progression: {
              ...prev.progression,
              lastLessonShareAt: now,
              paidShareLessonIds: Array.from(
                new Set([...(prev.progression.paidShareLessonIds || []), lessonId])
              ),
            },
          };
          stateRef.current = updated;
          return updated;
        });
        return {
          ok: true,
          feePaid: true,
          message: useGold
            ? '🏅 3 സ്വർണ്ണം നൽകി ഒഫീഷ്യൽ പാഠം ഷെയർ കാർഡ് തയ്യാറാക്കി!'
            : '🏅 30 വെള്ളി നൽകി ഒഫീഷ്യൽ പാഠം ഷെയർ കാർഡ് തയ്യാറാക്കി!',
        };
      }

      const alreadyPaid = (snap.progression.paidShareLessonIds || []).includes(lessonId);
      if (!alreadyPaid) {
        const chargeRes = transactCurrency({
          action: 'lesson_share_link_first_silver',
          deltaSilver: -ANTI_INFLATION_CAPS.LESSON_SHARE_FIRST_SILVER,
          meta: lessonId,
        });
        if (!chargeRes.ok) {
          return {
            ok: false,
            message: `🔗 ഈ പാഠം ആദ്യമായി ഷെയർ ചെയ്യാൻ ${ANTI_INFLATION_CAPS.LESSON_SHARE_FIRST_SILVER} വെള്ളി ആവശ്യമാണ് (കൈവശം: ${stateRef.current.wallet.silver}).`,
          };
        }
      }

      setState((prev) => {
        const updated: EcosystemState = {
          ...prev,
          progression: {
            ...prev.progression,
            lastLessonShareAt: now,
            paidShareLessonIds: Array.from(
              new Set([...(prev.progression.paidShareLessonIds || []), lessonId])
            ),
          },
        };
        stateRef.current = updated;
        return updated;
      });

      return {
        ok: true,
        feePaid: !alreadyPaid,
        message: alreadyPaid
          ? '🔗 പാഠം ലിങ്ക് ഷെയർ ചെയ്യാൻ തയ്യാറാണ്!'
          : `🔗 ${ANTI_INFLATION_CAPS.LESSON_SHARE_FIRST_SILVER} വെള്ളി നൽകി പാഠം ഷെയർ ലിങ്ക് തുറന്നു!`,
      };
    },
    [transactCurrency]
  );


  return {
    transactCurrency,
    getClaimableXpMilestones,
    claimXpDiamondMilestone,
    exchangeCurrency,
    purchaseStoreItem,
    recordMultiplayerDuelReward,
    consumeDuelChallengeQuota,
    createRecipientLockedGift,
    redeemRecipientLockedGift,
    grantTicket,
    consumeTicketForRewardCenter,
    addKnowledgePearls,
    redeemKnowledgePearls,
    chargeLuckyVaultEntry,
    authorizeLessonShareLink,
  };
}
