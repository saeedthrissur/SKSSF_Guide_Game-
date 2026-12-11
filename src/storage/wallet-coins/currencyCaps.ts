import { computeLedgerBlockHash, type LedgerBlock } from "../backup-skbkp/ecosystemCrypto";

export const ANTI_INFLATION_CAPS = {
  MAX_SILVER_FROM_LESSONS: 3400, // 62 lessons * ~55 Silver max so skips & exchanges never deadlock
  MAX_GOLD_FROM_LESSONS: 420,
  MAX_DIAMOND_FROM_LESSONS: 25,
  MAX_GIFTS_SENT_PER_DAY: 2,
  MAX_GIFTS_RECEIVED_PER_DAY: 2,
  MAX_DUEL_REWARDS_PER_DAY: 3,
  MAX_DUEL_LINKS_PER_DAY: 8,
  MAX_SPEED_REPLAYS_PER_DAY: 5,
  COOLDOWN_AFTER_LESSONS: 5,
  COOLDOWN_DURATION_MS: 60 * 60 * 1000, // 1 hour
  COOLDOWN_SKIP_GOLD: 100,
  COOLDOWN_SKIP_DIAMOND: 1,
  LIFELINE_STD_SILVER: 100,
  LIFELINE_STD_GOLD: 10,
  LIFELINE_PREM_GOLD: 100,
  LIFELINE_PREM_DIAMOND: 1,
  EXTRA_HP_GOLD: 50,
  FREE_ROAM_GOLD: 200,
  FREE_ROAM_DIAMOND: 2,
  STREAK_FREEZE_DIAMOND: 3,
  BADGE_FRAME_DIAMOND: 2,
  SOUND_PACK_DIAMOND: 2,
  LESSON_GIFT_GOLD: 200,
  LESSON_GIFT_DIAMOND: 2,
  INVITE_REWARD_GOLD: 50,
  INVITE_REWARD_DIAMOND: 1,
  GAME_SKIP_SILVER: 100,
  GAME_SKIP_GOLD: 10,
  WELCOME_BONUS_SILVER: 120,
  WELCOME_BONUS_GOLD: 10,
  /** Phase 6: Two-Tier Lucky Vault Pricing (strict 10:1 Silver-Gold parity) */
  STANDARD_WHEEL_SILVER: 20,
  STANDARD_WHEEL_GOLD: 2,
  ROYAL_WHEEL_GOLD: 5,
  PEARLS_FOR_REDEMPTION: 5,
  /** Phase 6: Lesson Share Link Fee & Anti-Spam Cooldown */
  LESSON_SHARE_FIRST_SILVER: 25,
  OFFICIAL_SHARE_CARD_GOLD: 3,
  OFFICIAL_SHARE_CARD_SILVER: 30,
  LESSON_SHARE_COOLDOWN_MS: 45 * 1000,
};


export function appendLedgerBlock(
  chain: LedgerBlock[],
  input: Omit<LedgerBlock, "index" | "prevHash" | "currentHash" | "ts">
): LedgerBlock[] {
  const prevHash =
    chain.length === 0 ? "GENESIS-SKSSF-000000" : chain[chain.length - 1].currentHash;
  const blockInput = {
    index: chain.length,
    ts: Date.now(),
    action: input.action,
    deltaSilver: input.deltaSilver,
    deltaGold: input.deltaGold,
    deltaDiamond: input.deltaDiamond,
    deltaXp: input.deltaXp,
    meta: input.meta,
    prevHash,
  };
  const currentHash = computeLedgerBlockHash(blockInput);
  return [...chain, { ...blockInput, currentHash }];
}
