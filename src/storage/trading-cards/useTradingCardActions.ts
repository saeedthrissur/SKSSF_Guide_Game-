import { useCallback, type Dispatch, type MutableRefObject, type SetStateAction } from "react";
import { sanitizeFinalPlayerText } from "../../utils/sanitize";
import {
  isAuthorizedAppId,
  verifyAuthorizedAppSignature,
  type AuthorizedAppId,
} from "../backup-skbkp/ecosystemCrypto";
import { appendLedgerBlock } from "../wallet-coins/currencyCaps";
import type {
  AuthorizedAssetSlot,
  CustomCurrencySlot,
  EcosystemActionResult,
  EcosystemState,
} from "../wallet-coins/types";

const FORBIDDEN_KEYS = new Set(["__proto__", "constructor", "prototype"]);

export function useTradingCardActions(params: {
  stateRef: MutableRefObject<EcosystemState>;
  setState: Dispatch<SetStateAction<EcosystemState>>;
}) {
  const { stateRef, setState } = params;

  const injectAuthorizedSlotAsset = useCallback(
    (params: {
      appId: string;
      payloadJson: string;
      signature: string;
      slotType: 'customCurrencies' | 'assetSlots';
    }): EcosystemActionResult => {
      const check = verifyAuthorizedAppSignature(
        params.appId,
        params.payloadJson,
        params.signature,
        params.slotType
      );
      if (!check.valid) {
        return { ok: false, message: check.reason || 'അനധികൃത സ്ലോട്ട് ഇഞ്ചക്ഷൻ തടഞ്ഞു!' };
      }
      try {
        const parsed = JSON.parse(params.payloadJson);
        if (params.slotType === 'customCurrencies') {
          const key = String(parsed.key || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 32);
          if (!key || FORBIDDEN_KEYS.has(key)) {
            return { ok: false, message: 'തെറ്റായ കറൻസി സ്ലോട്ട് കീ.' };
          }
          setState((prev) => ({
            ...prev,
            wallet: {
              ...prev.wallet,
              customCurrencies: {
                ...prev.wallet.customCurrencies,
                [key]: {
                  appId: params.appId as AuthorizedAppId,
                  symbol: String(parsed.symbol || '🪙').slice(0, 10),
                  labelMl: String(parsed.labelMl || key).slice(0, 40),
                  balance: Math.max(0, Math.round(Number(parsed.balance || 0))),
                  updatedAt: Date.now(),
                },
              },
            },
          }));
          return { ok: true, message: `✅ ${params.appId} കസ്റ്റം കറൻസി സ്ലോട്ട് വെരിഫൈ ചെയ്ത് ചേർത്തു.` };
        }
        const slot: AuthorizedAssetSlot = {
          slotId: String(parsed.slotId || `SLOT-${Date.now()}`).slice(0, 40),
          appId: params.appId as AuthorizedAppId,
          titleMl: String(parsed.titleMl || 'അംഗീകൃത ആപ്പ് അസറ്റ്').slice(0, 60),
          kind: parsed.kind || 'badge',
          issuedAt: Date.now(),
        };
        setState((prev) => ({
          ...prev,
          wallet: {
            ...prev.wallet,
            assetSlots: [...prev.wallet.assetSlots.filter((s) => s.slotId !== slot.slotId), slot],
          },
        }));
        return { ok: true, message: `✅ ${params.appId} അസറ്റ് സ്ലോട്ട് വെരിഫൈ ചെയ്തു.` };
      } catch {
        return { ok: false, message: 'സ്ലോട്ട് പെയ്‌ലോഡ് JSON ശരിയല്ല.' };
      }
    },
    []
  );


  const unlockHeritageCard = useCallback((cardId: string) => {
    setState((prev) => {
      if (prev.progression.collectedHeritageCards.includes(cardId)) return prev;
      return {
        ...prev,
        progression: {
          ...prev.progression,
          collectedHeritageCards: [...prev.progression.collectedHeritageCards, cardId],
        },
      };
    });
  }, []);

  const claimHiddenStar = useCallback((starId: string): EcosystemActionResult => {
    let outcome: EcosystemActionResult = { ok: false, message: 'ഈ നിധി ⭐ താരം ഇതിനകം കണ്ടെത്തി.' };
    setState((prev) => {
      if (prev.progression.foundHiddenStars.includes(starId)) return prev;
      const nextLedger = appendLedgerBlock(prev.ledger, {
        action: 'hidden_treasure_star',
        deltaSilver: 0,
        deltaGold: 0,
        deltaDiamond: 2,
        deltaXp: 0,
        meta: starId,
      });
      outcome = {
        ok: true,
        message: '✨ ഒളിഞ്ഞിരുന്ന വിജ്ഞാന നിധി ⭐ താരം കണ്ടെത്തി! +2 വജ്രങ്ങൾ (Diamonds) ലഭിച്ചു!',
      };
      return {
        ...prev,
        wallet: { ...prev.wallet, diamond: prev.wallet.diamond + 2 },
        progression: {
          ...prev.progression,
          foundHiddenStars: [...prev.progression.foundHiddenStars, starId],
        },
        ledger: nextLedger,
      };
    });
    return outcome;
  }, []);


  const consumePendingPackReward = useCallback(() => {
    setState((prev) => ({
      ...prev,
      progression: { ...prev.progression, pendingPackReward: false },
    }));
  }, []);

  const triggerMysteryPackNow = useCallback(() => {
    setState((prev) => ({
      ...prev,
      progression: {
        ...prev.progression,
        pendingPackReward: true,
        luckyTickets: (prev.progression.luckyTickets ?? 0) + 1,
        rewardPackTriggersCount: prev.progression.rewardPackTriggersCount + 1,
      },
    }));
  }, []);


  const setActiveBadgeFrame = useCallback((frameId: string) => {
    setState((prev) => {
      if (!prev.inventory.unlockedBadgeFrames.includes(frameId)) return prev;
      return {
        ...prev,
        inventory: { ...prev.inventory, activeBadgeFrame: frameId },
      };
    });
  }, []);


  return {
    injectAuthorizedSlotAsset,
    unlockHeritageCard,
    claimHiddenStar,
    consumePendingPackReward,
    triggerMysteryPackNow,
    setActiveBadgeFrame,
  };
}
