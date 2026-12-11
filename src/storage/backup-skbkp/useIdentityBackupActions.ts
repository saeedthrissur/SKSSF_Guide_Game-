import { useCallback, type Dispatch, type MutableRefObject, type SetStateAction } from "react";
import { loadDailyAndProfileState, saveDailyAndProfileState } from "../../utils/gameStorage";
import { containsAbusiveLanguage, sanitizeFinalPlayerText } from "../../utils/sanitize";
import { ANTI_INFLATION_CAPS, appendLedgerBlock } from "../wallet-coins/currencyCaps";
import type {
  EcosystemActionResult,
  EcosystemState,
  NameHistoryRecord,
  VerifiedFriend,
  WebOfTrustAttestation,
} from "../wallet-coins/types";
import {
  formatShortUserId,
  getUserBatchFromId,
  isAuthorizedAppId,
  isValidInstitutionId,
  isValidOrganizationId,
  isValidUserId,
  sha256Hex,
  verifySignedInviteMilestoneCode,
  type AuthorizedAppId,
} from "./ecosystemCrypto";
import { clearEcosystemStorage, createFreshEcosystemState, saveEcosystemState } from "./genesisStorage";

export function useIdentityBackupActions(params: {
  state: EcosystemState;
  stateRef: MutableRefObject<EcosystemState>;
  setState: Dispatch<SetStateAction<EcosystemState>>;
}) {
  const { state, stateRef, setState } = params;

  const updateDisplayNameWithRules = useCallback((newName: string): EcosystemActionResult => {
    if (containsAbusiveLanguage(newName)) {
      return {
        ok: false,
        message: 'മാന്യവും അനുയോജ്യവുമായ പേര് നൽകുക (അനാവശ്യ വാക്കുകൾ അനുവദിക്കില്ല).',
      };
    }
    const clean = sanitizeFinalPlayerText(newName, 40);
    if (clean.length < 2) {
      return { ok: false, message: 'കുറഞ്ഞത് 2 അക്ഷരമുള്ള ശരിയായ പേര് നൽകുക.' };
    }

    let outcome: EcosystemActionResult = { ok: false, message: 'പേര് അപ്ഡേറ്റ് ചെയ്യാനായില്ല.' };

    setState((prev) => {
      const daily = loadDailyAndProfileState();
      const isLocked = Boolean(
        prev.identity.nameLocked ||
          prev.identity.restoredFromBackup ||
          daily.profile.lockedCertificateName ||
          daily.restoredFromBackup
      );
      if (isLocked) {
        outcome = {
          ok: false,
          message:
            '🔒 5-ാം പാഠത്തിലെ ആദ്യ ഔദ്യോഗിക ബാഡ്ജ് അല്ലെങ്കിൽ ബാക്കപ്പ് റീസ്റ്റോർ വഴി പേര് സ്ഥിരമായി ലോക്ക് ചെയ്തിട്ടുണ്ട്. ഇനി പേര് മാറ്റാനാകില്ല.',
        };
        return prev;
      }

      const oldName = prev.identity.displayName;
      if (oldName === clean) {
        outcome = { ok: true, message: '✅ നിങ്ങളുടെ പേര് സേവ് ചെയ്തിട്ടുണ്ട്.' };
        return prev;
      }

      const nextLedger = appendLedgerBlock(prev.ledger, {
        action: oldName ? 'identity_free_name_edit' : 'identity_name_register',
        deltaSilver: 0,
        deltaGold: 0,
        deltaDiamond: 0,
        deltaXp: 0,
        meta: oldName ? `${oldName}->${clean}` : `name:${clean}`,
      });
      saveDailyAndProfileState({
        ...daily,
        profile: { ...daily.profile, playerName: clean },
      });

      const nextHistory = oldName
        ? [
            ...prev.identity.nameHistory,
            {
              oldName,
              newName: clean,
              changedAt: Date.now(),
              method: 'free_edit' as const,
            },
          ].slice(-20)
        : prev.identity.nameHistory;

      outcome = {
        ok: true,
        message:
          '✅ പേര് സേവ് ചെയ്തു! 5-ാം പാഠം പൂർത്തിയാക്കി ആദ്യ ഔദ്യോഗിക ബാഡ്ജ് നേടുന്നതുവരെ പേര് സൗജന്യമായി തിരുത്താം; അതിനുശേഷം സ്ഥിരമായി ലോക്കാകും.',
      };
      return {
        ...prev,
        identity: {
          ...prev.identity,
          displayName: clean,
          nameHistory: nextHistory,
        },
        ledger: nextLedger,
      };
    });

    return outcome;
  }, []);

  const lockDisplayNamePermanently = useCallback(
    (
      finalName: string,
      reason: 'lesson5_badge' | 'backup_restore' = 'lesson5_badge'
    ): EcosystemActionResult => {
      if (containsAbusiveLanguage(finalName)) {
        return {
          ok: false,
          message: 'മാന്യവും അനുയോജ്യവുമായ പേര് നൽകുക (അനാവശ്യ വാക്കുകൾ അനുവദിക്കില്ല).',
        };
      }
      const clean = sanitizeFinalPlayerText(finalName, 40);
      if (clean.length < 2) {
        return { ok: false, message: 'കുറഞ്ഞത് 2 അക്ഷരമുള്ള ശരിയായ പേര് നൽകുക.' };
      }

      let outcome: EcosystemActionResult = { ok: false, message: 'പേര് ലോക്ക് ചെയ്യാനായില്ല.' };

      setState((prev) => {
        const daily = loadDailyAndProfileState();
        const existingLocked = daily.profile.lockedCertificateName?.trim();
        const lockedFinal =
          prev.identity.nameLocked && existingLocked ? existingLocked : clean;

        const nextLedger = appendLedgerBlock(prev.ledger, {
          action:
            reason === 'backup_restore'
              ? 'identity_backup_restore_lock'
              : 'identity_permanent_name_lock',
          deltaSilver: 0,
          deltaGold: 0,
          deltaDiamond: 0,
          deltaXp: 0,
          meta: `${prev.identity.userId}:${lockedFinal}`,
        });

        saveDailyAndProfileState({
          ...daily,
          restoredFromBackup: reason === 'backup_restore' ? true : daily.restoredFromBackup,
          profile: {
            ...daily.profile,
            playerName: lockedFinal,
            lockedCertificateName: lockedFinal,
          },
        });

        const nextHistory =
          prev.identity.displayName && prev.identity.displayName !== lockedFinal
            ? [
                ...prev.identity.nameHistory,
                {
                  oldName: prev.identity.displayName,
                  newName: lockedFinal,
                  changedAt: Date.now(),
                  method:
                    reason === 'backup_restore'
                      ? ('backup_restore_lock' as const)
                      : ('permanent_lock_lesson5' as const),
                },
              ].slice(-20)
            : prev.identity.nameHistory;

        outcome = {
          ok: true,
          message:
            reason === 'backup_restore'
              ? `🔒 ബാക്കപ്പ് അക്കൗണ്ട് പേര് ("${lockedFinal}") സ്ഥിരമായി ലോക്ക് ചെയ്തു.`
              : `🏅 "${lockedFinal}" എന്ന പേര് ഔദ്യോഗിക ബാഡ്ജിനായി സ്ഥിരമായി ലോക്ക് ചെയ്തു!`,
        };

        return {
          ...prev,
          identity: {
            ...prev.identity,
            displayName: lockedFinal,
            nameLocked: true,
            freeNameEditUsed: true,
            restoredFromBackup:
              reason === 'backup_restore' ? true : prev.identity.restoredFromBackup,
            nameHistory: nextHistory,
          },
          ledger: nextLedger,
        };
      });

      return outcome;
    },
    []
  );

  const syncRestoredBackupLock = useCallback(() => {
    const daily = loadDailyAndProfileState();
    const lockedName =
      daily.profile.lockedCertificateName?.trim() ||
      daily.profile.playerName?.trim() ||
      'SKSSF പഠിതാവ്';
    setState((prev) => {
      const nextLedger = appendLedgerBlock(prev.ledger, {
        action: 'account_backup_restored_lock',
        deltaSilver: 0,
        deltaGold: 0,
        deltaDiamond: 0,
        deltaXp: 0,
        meta: `${prev.identity.userId}|locked:${lockedName}`,
      });
      return {
        ...prev,
        identity: {
          ...prev.identity,
          displayName: lockedName,
          nameLocked: true,
          freeNameEditUsed: true,
          restoredFromBackup: true,
        },
        ledger: nextLedger,
      };
    });
  }, []);

  const configureMasterProfileLink = useCallback(
    (params: { institutionId?: string; organizationId?: string; pin4?: string }): EcosystemActionResult => {
      if (params.institutionId && !isValidInstitutionId(params.institutionId)) {
        return { ok: false, message: 'സ്ഥാപന ഐഡി INS-SK-XXXX മാതൃകയിലായിരിക്കണം.' };
      }
      if (params.organizationId && !isValidOrganizationId(params.organizationId)) {
        return { ok: false, message: 'സംഘടനാ/യൂണിറ്റ് ഐഡി ORG-SK-XXXX മാതൃകയിലായിരിക്കണം.' };
      }
      if (params.pin4 && !/^\d{4}$/.test(params.pin4.trim())) {
        return { ok: false, message: 'സുരക്ഷാ PIN കൃത്യം 4 അക്കങ്ങളായിരിക്കണം.' };
      }
      setState((prev) => ({
        ...prev,
        identity: {
          ...prev.identity,
          ...(params.pin4 ? { pinHash: sha256Hex(`PIN::${prev.identity.userId}::${params.pin4}`) } : {}),
          masterProfileLink: {
            ...prev.identity.masterProfileLink,
            linked: true,
            institutionId: params.institutionId?.trim().toUpperCase() || prev.identity.masterProfileLink.institutionId,
            organizationId: params.organizationId?.trim().toUpperCase() || prev.identity.masterProfileLink.organizationId,
            linkedAt: Date.now(),
          },
          linkedApps: {
            ...prev.identity.linkedApps,
            'APP-SK-PROFILE-00': { connectedAt: Date.now(), syncVersion: 1 },
          },
        },
      }));
      return { ok: true, message: '🔗 മാസ്റ്റർ Profile (APP-SK-PROFILE-00) സോക്കറ്റ് വിജയകരമായി ബന്ധിപ്പിച്ചു!' };
    },
    []
  );

  const connectAuthorizedApp = useCallback((appId: AuthorizedAppId): EcosystemActionResult => {
    setState((prev) => ({
      ...prev,
      identity: {
        ...prev.identity,
        linkedApps: {
          ...prev.identity.linkedApps,
          [appId]: { connectedAt: Date.now(), syncVersion: 1 },
        },
      },
      progression:
        appId === 'APP-SK-DARS-05'
          ? {
              ...prev.progression,
              collectedHeritageCards: Array.from(
                new Set([...prev.progression.collectedHeritageCards, 'hc_dars_kitabs'])
              ),
              darsSyncStats: {
                kitabsLinked: ['فَتْحُ الْمُعِينْ', 'أَلْفِيَّةُ ابْنِ مَالِكْ', 'كُتُبُ الدَّرْسِ'],
                lastSyncedAt: Date.now(),
              },
            }
          : prev.progression,
    }));
    return { ok: true, message: `✅ ${appId} ഇക്കോസിസ്റ്റം സോക്കറ്റ് സജീവമായി!` };
  }, []);


  const addVerifiedFriend = useCallback(
    (friend: {
      userId: string;
      displayName: string;
      verificationTier?: number;
      seasonalScore?: number;
      gold?: number;
      xp?: number;
      completedLessons?: number;
      rank?: string;
    }): EcosystemActionResult => {
      const cleanId = friend.userId.trim().toUpperCase();
      if (!isValidUserId(cleanId)) {
        return {
          ok: false,
          message: 'ശരിയായ 32-അക്ഷര യൂണിക് ഐഡി നൽകുക (USR-XXXX-XXXX-...).',
        };
      }
      if (cleanId === state.identity.userId) {
        return { ok: false, message: 'സ്വന്തം ഐഡി സഹപാഠിയായി ചേർക്കാൻ കഴിയില്ല.' };
      }
      if (state.social.blockedUserIds.includes(cleanId)) {
        return {
          ok: false,
          message: 'ഈ ഐഡി നിങ്ങൾ ബ്ലോക്ക് ചെയ്ത പട്ടികയിലാണ്. ചേർക്കാൻ ആദ്യം അൺബ്ലോക്ക് ചെയ്യുക.',
        };
      }
      if (containsAbusiveLanguage(friend.displayName)) {
        return { ok: false, message: 'മാന്യമായ പേര് നൽകുക.' };
      }
      const cleanName = sanitizeFinalPlayerText(friend.displayName, 40) || formatShortUserId(cleanId);
      setState((prev) => {
        const exists = prev.social.friends.some((f) => f.userId === cleanId);
        const entry: VerifiedFriend = {
          userId: cleanId,
          displayName: cleanName,
          batch: getUserBatchFromId(cleanId),
          verificationTier: Math.max(0, Math.min(3, Math.round(friend.verificationTier ?? 1))),
          addedAt: Date.now(),
          ...(typeof friend.seasonalScore === 'number' ? { seasonalScore: friend.seasonalScore } : {}),
          ...(typeof friend.gold === 'number' ? { gold: Math.max(0, Math.round(friend.gold)) } : {}),
          ...(typeof friend.xp === 'number' ? { xp: Math.max(0, Math.round(friend.xp)) } : {}),
          ...(typeof friend.completedLessons === 'number'
            ? { completedLessons: Math.max(0, Math.min(62, Math.round(friend.completedLessons))) }
            : {}),
          ...(friend.rank ? { rank: friend.rank.slice(0, 40) } : {}),
        };
        return {
          ...prev,
          social: {
            ...prev.social,
            friends: exists
              ? prev.social.friends.map((f) => (f.userId === cleanId ? { ...f, ...entry } : f))
              : [entry, ...prev.social.friends].slice(0, 100),
          },
        };
      });
      return {
        ok: true,
        message: `✅ ${cleanName} (${formatShortUserId(cleanId)}) വെരിഫൈഡ് സുഹൃത്തുക്കളിൽ ചേർത്തു!`,
      };
    },
    [state.identity.userId, state.social.blockedUserIds]
  );

  const removeFriend = useCallback((userId: string) => {
    setState((prev) => ({
      ...prev,
      social: {
        ...prev.social,
        friends: prev.social.friends.filter((f) => f.userId !== userId),
      },
    }));
  }, []);

  const blockAndRemoveUser = useCallback((userId: string): EcosystemActionResult => {
    const cleanId = userId.trim().toUpperCase();
    if (!cleanId) return { ok: false, message: 'ഐഡി ലഭ്യമല്ല.' };
    setState((prev) => ({
      ...prev,
      social: {
        ...prev.social,
        friends: prev.social.friends.filter((f) => f.userId !== cleanId),
        blockedUserIds: Array.from(new Set([...prev.social.blockedUserIds, cleanId])).slice(-200),
      },
    }));
    return {
      ok: true,
      message: `🚫 ${cleanId} ബ്ലോക്ക് ചെയ്തു നീക്കം ചെയ്തു. ഈ ഐഡിയിൽ നിന്നുള്ള ഡ്യുവലുകളും സമ്മാനങ്ങളും ഇനി തടയും.`,
    };
  }, []);

  const unblockUser = useCallback((userId: string) => {
    const cleanId = userId.trim().toUpperCase();
    setState((prev) => ({
      ...prev,
      social: {
        ...prev.social,
        blockedUserIds: prev.social.blockedUserIds.filter((id) => id !== cleanId),
      },
    }));
  }, []);


  const registerInvitedBy = useCallback((inviterId: string, inviterName?: string) => {
    const clean = inviterId.trim().toUpperCase();
    if (!isValidUserId(clean)) return;
    setState((prev) => {
      if (prev.social.invitedByUserId || clean === prev.identity.userId) return prev;
      return {
        ...prev,
        social: {
          ...prev.social,
          invitedByUserId: clean,
          invitedByName: inviterName?.slice(0, 40),
        },
      };
    });
  }, []);

  const redeemFriendInviteMilestone = useCallback(
    (rawCode: string): EcosystemActionResult => {
      const check = verifySignedInviteMilestoneCode(rawCode, state.identity.userId);
      if (!check.valid || !check.data) {
        return { ok: false, message: check.error || 'മൈൽസ്റ്റോൺ കോഡ് സാധുവല്ല.' };
      }
      const key = `${check.data.inviteeId}`;
      if (state.social.claimedInviteCodes.includes(key)) {
        return { ok: false, message: 'ഈ സുഹൃത്തിന്റെ ഇൻവൈറ്റ് ബോണസ് ഇതിനകം സ്വീകരിച്ചു.' };
      }
      setState((prev) => {
        const bonusGold = ANTI_INFLATION_CAPS.INVITE_REWARD_GOLD;
        const bonusDiamond = ANTI_INFLATION_CAPS.INVITE_REWARD_DIAMOND;
        const nextLedger = appendLedgerBlock(prev.ledger, {
          action: 'friend_invite_3lesson_bonus',
          deltaSilver: 0,
          deltaGold: bonusGold,
          deltaDiamond: bonusDiamond,
          deltaXp: 0,
          meta: `invitee:${check.data!.inviteeId}`,
        });
        return {
          ...prev,
          wallet: {
            ...prev.wallet,
            gold: prev.wallet.gold + bonusGold,
            diamond: prev.wallet.diamond + bonusDiamond,
          },
          social: {
            ...prev.social,
            claimedInviteCodes: [...prev.social.claimedInviteCodes, key],
          },
          ledger: nextLedger,
        };
      });
      return {
        ok: true,
        message: `🎉 ${check.data.inviteeName} ആദ്യ 3 പാഠങ്ങൾ പൂർത്തിയാക്കി! നിങ്ങൾക്ക് +50 സ്വർണ്ണവും +1 വജ്രവും ലഭിച്ചു!`,
      };
    },
    [state.identity.userId, state.social.claimedInviteCodes]
  );


  const dismissTamperBanner = useCallback(() => {
    setState((prev) => ({ ...prev, tamperDetected: false, tamperMessage: undefined }));
  }, []);

  const deleteProfileAndResetEcosystem = useCallback(() => {
    clearEcosystemStorage();
    const fresh = createFreshEcosystemState('');
    saveEcosystemState(fresh);
    setState(fresh);
  }, []);


  const grantWebOfTrustAttestation = useCallback(
    (attesterId: string, attesterName: string): EcosystemActionResult => {
      const upper = attesterId.trim().toUpperCase();
      if (!isValidUserId(upper) && !isValidOrganizationId(upper)) {
        return {
          ok: false,
          message: 'വെരിഫിക്കേഷൻ നൽകാൻ സാധുവായ 32-അക്ഷര യൂണിക് ഐഡി അല്ലെങ്കിൽ ORG-SK-... ഐഡി നൽകുക.',
        };
      }
      const nextTier: 1 | 2 | 3 = isValidOrganizationId(upper) ? 3 : 2;
      setState((prev) => {
        const entry: WebOfTrustAttestation = {
          id: `ATT-${Date.now()}`,
          attesterId: upper,
          attesterName: sanitizeFinalPlayerText(attesterName, 40) || upper,
          tierGranted: nextTier,
          attestedAt: Date.now(),
        };
        const mergedTier = Math.max(prev.identity.verificationTier, nextTier) as 0 | 1 | 2 | 3;
        return {
          ...prev,
          identity: {
            ...prev.identity,
            verificationTier: mergedTier,
            canVerifyEntities: mergedTier >= 2,
            attestations: [entry, ...prev.identity.attestations].slice(0, 20),
          },
        };
      });
      return {
        ok: true,
        message: `✅ വെബ്-ഓഫ്-ട്രസ്റ്റ് അറ്റസ്റ്റേഷൻ രേഖപ്പെടുത്തി! (ടയർ ${nextTier} വെരിഫൈഡ് — ആധാർ/സർക്കാർ രേഖകളില്ലാതെ സുരക്ഷിതം)`,
      };
    },
    []
  );


  return {
    updateDisplayNameWithRules,
    lockDisplayNamePermanently,
    syncRestoredBackupLock,
    configureMasterProfileLink,
    connectAuthorizedApp,
    addVerifiedFriend,
    removeFriend,
    blockAndRemoveUser,
    unblockUser,
    registerInvitedBy,
    redeemFriendInviteMilestone,
    dismissTamperBanner,
    deleteProfileAndResetEcosystem,
    grantWebOfTrustAttestation,
  };
}
