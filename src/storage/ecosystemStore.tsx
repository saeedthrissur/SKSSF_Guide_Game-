import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import { emitCoinRewardBurst, getLastCoinBurstAt } from "../ui/rewards/CoinRewardAnimator";
import {
  clearEcosystemStorage,
  createFreshEcosystemState,
  loadEcosystemState,
  saveEcosystemState,
} from "./backup-skbkp/genesisStorage";
import {
  ecosystemSyncAdapter,
  resolveBatchShard,
  sendAnonymousVisitPing,
  type SupabasePublicProfilePayload,
  type SupabaseStudyCirclePayload,
  type SyncAdapter,
  type SyncMutation,
} from "./backup-skbkp/syncAdapter";
import { useIdentityBackupActions } from "./backup-skbkp/useIdentityBackupActions";
import { PASS_14_TIERS } from "./passes-rewards/knowledgePassCatalog";
import {
  formatMalayalamDate,
  getActiveSeasonalEvent,
  getDaysUntilSeasonalEvent,
  getSeasonalCalendarSnapshot,
  isSeasonalEventLiveToday,
  SEASONAL_EVENTS_CATALOG,
  type SeasonalCalendarItem,
} from "./passes-rewards/seasonalEventsCatalog";
import { usePassesRewardsActions } from "./passes-rewards/usePassesRewardsActions";
import {
  HERITAGE_ALBUM_CARDS,
  SNAKES_AND_LADDERS_NODES,
} from "./trading-cards/heritageCardsCatalog";
import { useTradingCardActions } from "./trading-cards/useTradingCardActions";
import { getActiveCoinBoost } from "./wallet-coins/coinBoosts";
import { ANTI_INFLATION_CAPS } from "./wallet-coins/currencyCaps";
import {
  ALL_GUIDED_HUBS,
  type ActiveBoostInfo,
  type AuthorizedAssetSlot,
  type CustomCurrencySlot,
  type EcosystemActionResult,
  type EcosystemContextValue,
  type EcosystemState,
  type GuidedHubId,
  type HeritageCardDef,
  type NameHistoryRecord,
  type PassTierDef,
  type SeasonalEventDef,
  type SeasonalRecord,
  type SeasonalSpecialGameDef,
  type SnakesAndLaddersNode,
  type VerifiedFriend,
  type WebOfTrustAttestation,
} from "./wallet-coins/types";
import { useWalletCoinActions } from "./wallet-coins/useWalletCoinActions";

export {
  ALL_GUIDED_HUBS,
  ANTI_INFLATION_CAPS,
  HERITAGE_ALBUM_CARDS,
  PASS_14_TIERS,
  SNAKES_AND_LADDERS_NODES,
  SEASONAL_EVENTS_CATALOG,
  getActiveCoinBoost,
  isSeasonalEventLiveToday,
  getDaysUntilSeasonalEvent,
  formatMalayalamDate,
  getSeasonalCalendarSnapshot,
  getActiveSeasonalEvent,
  resolveBatchShard,
  sendAnonymousVisitPing,
  ecosystemSyncAdapter,
  createFreshEcosystemState,
  loadEcosystemState,
  saveEcosystemState,
  clearEcosystemStorage,
};

export type {
  ActiveBoostInfo,
  AuthorizedAssetSlot,
  CustomCurrencySlot,
  EcosystemActionResult,
  EcosystemContextValue,
  EcosystemState,
  GuidedHubId,
  HeritageCardDef,
  NameHistoryRecord,
  PassTierDef,
  SeasonalCalendarItem,
  SeasonalEventDef,
  SeasonalRecord,
  SeasonalSpecialGameDef,
  SnakesAndLaddersNode,
  SupabasePublicProfilePayload,
  SupabaseStudyCirclePayload,
  SyncAdapter,
  SyncMutation,
  VerifiedFriend,
  WebOfTrustAttestation,
};

const EcosystemContext = createContext<EcosystemContextValue | null>(null);

export const useEcosystem = (): EcosystemContextValue => {
  const ctx = useContext(EcosystemContext);
  if (!ctx) {
    throw new Error("useEcosystem must be used inside EcosystemProvider");
  }
  return ctx;
};

export const EcosystemProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<EcosystemState>(() => loadEcosystemState());
  const stateRef = useRef<EcosystemState>(state);
  stateRef.current = state;
  const [nowTick, setNowTick] = useState<number>(() => Date.now());
  const prevWalletRef = useRef({
    silver: state.wallet.silver,
    gold: state.wallet.gold,
    diamond: state.wallet.diamond,
  });

  useEffect(() => {
    stateRef.current = state;
    saveEcosystemState(state);
  }, [state]);

  useEffect(() => {
    const prev = prevWalletRef.current;
    const dS = state.wallet.silver - prev.silver;
    const dG = state.wallet.gold - prev.gold;
    const dD = state.wallet.diamond - prev.diamond;
    prevWalletRef.current = {
      silver: state.wallet.silver,
      gold: state.wallet.gold,
      diamond: state.wallet.diamond,
    };
    if ((dS > 0 || dG > 0 || dD > 0) && Date.now() - getLastCoinBurstAt() > 450) {
      emitCoinRewardBurst({
        silver: dS > 0 ? dS : 0,
        gold: dG > 0 ? dG : 0,
        diamond: dD > 0 ? dD : 0,
      });
    }
  }, [state.wallet.silver, state.wallet.gold, state.wallet.diamond]);

  useEffect(() => {
    const id = window.setInterval(() => setNowTick(Date.now()), 60_000);
    return () => window.clearInterval(id);
  }, []);

  const boostInfo = useMemo(() => getActiveCoinBoost(new Date(nowTick)), [nowTick]);
  const activeSeasonal = useMemo(() => getActiveSeasonalEvent(new Date(nowTick)), [nowTick]);
  const ledgerHead = state.ledger[state.ledger.length - 1]?.currentHash ?? "GENESIS";

  const walletActions = useWalletCoinActions({ state, stateRef, setState, boostInfo });
  const cardActions = useTradingCardActions({ stateRef, setState });
  const passRewardActions = usePassesRewardsActions({
    state,
    stateRef,
    setState,
    boostInfo,
    purchaseStoreItem: walletActions.purchaseStoreItem,
  });
  const identityActions = useIdentityBackupActions({ state, stateRef, setState });

  const value = useMemo<EcosystemContextValue>(
    () => ({
      state,
      boostInfo,
      activeSeasonal,
      ledgerHead,
      ...walletActions,
      ...cardActions,
      ...passRewardActions,
      ...identityActions,
    }),
    [state, boostInfo, activeSeasonal, ledgerHead, walletActions, cardActions, passRewardActions, identityActions]
  );

  return React.createElement(EcosystemContext.Provider, { value }, children);
};
