/**
 * Halal Non-Violent Malabar Tea Shop (مَقْهَى الشَّايِ) Menu
 * Restores Energy & Health (mirrors Fuel refueling loop — 100% alcohol-free & community friendly).
 * Full Arabic تَشْكِيلْ throughout.
 */

export interface TeaShopMenuItem {
  id: string;
  emoji: string;
  nameMl: string;
  nameAr: string;
  descMl: string;
  energyGain: number;
  healthGain: number;
  freeCommunityServing: boolean;
}

export const TEA_SHOP_MENU: readonly TeaShopMenuItem[] = [
  {
    id: 'sulaimani',
    emoji: '🍵',
    nameMl: 'ചൂട് സുലൈമാനി',
    nameAr: 'شَايٌ سُلَيْمَانِيٌّ',
    descMl: 'ഏലക്കായും നാരങ്ങയും ചേർത്ത മധുരമുള്ള സുലൈമാനി',
    energyGain: 22,
    healthGain: 12,
    freeCommunityServing: true,
  },
  {
    id: 'milk_tea',
    emoji: '☕',
    nameMl: 'മലബാർ ചായ',
    nameAr: 'شَايٌ بِالْحَلِيبِ',
    descMl: 'ആവി പറക്കുന്ന നല്ല നാടൻ പാൽ ചായ',
    energyGain: 28,
    healthGain: 10,
    freeCommunityServing: true,
  },
  {
    id: 'banana_fry',
    emoji: '🍌',
    nameMl: 'പഴം പൊരി',
    nameAr: 'مَقْلِيُّ الْمَوْزِ',
    descMl: 'ചൂടുള്ള മൊരിഞ്ഞ നേന്ത്രപ്പഴം പൊരി',
    energyGain: 34,
    healthGain: 15,
    freeCommunityServing: true,
  },
  {
    id: 'pathiri_meal',
    emoji: '🫓',
    nameMl: 'പത്തിരി & പച്ചക്കറി കറി',
    nameAr: 'وَجْبَةُ الْفَطِيرَةِ',
    descMl: 'ആരോഗ്യകരമായ ലഘുഭക്ഷണം — കൂടുതൽ ഊർജ്ജം!',
    energyGain: 48,
    healthGain: 32,
    freeCommunityServing: true,
  },
  {
    id: 'fresh_lime',
    emoji: '🍋',
    nameMl: 'നാരങ്ങാ വെള്ളം',
    nameAr: 'عَصِيرُ اللَّيْمُونِ',
    descMl: 'തണുത്ത നാരങ്ങാ വെള്ളം — ഉടൻ ഉന്മേഷം',
    energyGain: 20,
    healthGain: 28,
    freeCommunityServing: true,
  },
  {
    id: 'dates_milk',
    emoji: '🥛',
    nameMl: 'ഈത്തപ്പഴ പാൽ',
    nameAr: 'حَلِيبٌ بِالتَّمْرِ',
    descMl: 'ഈത്തപ്പഴം ചേർത്ത പോഷകസമൃദ്ധമായ പാൽ',
    energyGain: 38,
    healthGain: 38,
    freeCommunityServing: true,
  },
];
