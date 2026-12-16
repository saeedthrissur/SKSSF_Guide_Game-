/**
 * Free Vending Machine Catalog (آلَةُ بَيْعٍ · مَجَّانًا)
 * Alcohol-free beverages, halal snacks, and practical field gear.
 * Strictly zero alcohol, zero payment gates, full Arabic تَشْكِيلْ.
 */

export type VendingCategory = 'drinks' | 'snacks' | 'gear';

export interface VendingMachineItem {
  id: string;
  category: VendingCategory;
  emoji: string;
  arabicName: string;
  malayalamName: string;
  subtitleMl: string;
  colorHex: number;
  gearAction?: 'toggle_umbrella' | 'toggle_flashlight' | 'refresh_boost';
}

export const VENDING_CATEGORY_LABELS: Record<VendingCategory, { ar: string; ml: string }> = {
  drinks: { ar: 'مَشْرُوبَاتٌ حَلَالٌ (٠٪)', ml: 'മദ്യരഹിത പാനീയങ്ങൾ' },
  snacks: { ar: 'وَجَبَاتٌ خَفِيفَةٌ', ml: 'ലഘുഭക്ഷണങ്ങൾ' },
  gear: { ar: 'أَدَوَاتٌ مُفِيدَةٌ', ml: 'ഉപയോഗപ്രദമായ സാധനങ്ങൾ' },
};

export const VENDING_MACHINE_ITEMS: readonly VendingMachineItem[] = [
  // Alcohol-Free Drinks
  {
    id: 'cold_water',
    category: 'drinks',
    emoji: '💧',
    arabicName: 'الْمَاءُ الْبَارِدُ',
    malayalamName: 'തണുത്ത ശുദ്ധജലം',
    subtitleMl: 'ശുദ്ധമായ തണുത്ത കുടിവെള്ളം · 0% ആൽക്കഹോൾ',
    colorHex: 0x38bdf8,
  },
  {
    id: 'fruit_juice',
    category: 'drinks',
    emoji: '🧃',
    arabicName: 'عَصِيرٌ طَازَجٌ',
    malayalamName: 'ഫ്രഷ് ഫ്രൂട്ട് ജ്യൂസ്',
    subtitleMl: 'മാങ്ങ, ഓറഞ്ച് & നാരങ്ങ പ്രകൃതിദത്ത ജ്യൂസ്',
    colorHex: 0xf97316,
  },
  {
    id: 'tea_coffee',
    category: 'drinks',
    emoji: '☕',
    arabicName: 'شَايٌ وَقَهْوَةٌ',
    malayalamName: 'ചൂടുള്ള ചായ & കാപ്പി',
    subtitleMl: 'മധുരമുള്ള സുലൈമാനി, ചായ & കാപ്പി',
    colorHex: 0x92400e,
  },

  // Snacks
  {
    id: 'biscuits',
    category: 'snacks',
    emoji: '🍪',
    arabicName: 'بِسْكُوتٌ مَقْرَمِشٌ',
    malayalamName: 'ബിസ്ക്കറ്റ് പായ്ക്ക്',
    subtitleMl: 'ക്രിസ്പി ബട്ടർ & ഗോതമ്പ് ബിസ്ക്കറ്റുകൾ',
    colorHex: 0xd97706,
  },
  {
    id: 'chocolate_bar',
    category: 'snacks',
    emoji: '🍫',
    arabicName: 'حَلْوَى الشُّوكُولَاتَةِ',
    malayalamName: 'ചോക്ലേറ്റ് ബാർ',
    subtitleMl: 'ഊർജ്ജം നൽകുന്ന കൊക്കോ ചോക്ലേറ്റ്',
    colorHex: 0x78350f,
  },
  {
    id: 'muffins',
    category: 'snacks',
    emoji: '🧁',
    arabicName: 'كَعْكَةٌ طَرِيَّةٌ',
    malayalamName: 'മഫിൻ കേക്ക്',
    subtitleMl: 'സോഫ്റ്റ് വാനില-ഈത്തപ്പഴ മഫിൻ',
    colorHex: 0xec4899,
  },
  {
    id: 'nuts_dried_fruits',
    category: 'snacks',
    emoji: '🥜',
    arabicName: 'فَوَاكِهُ مُجَفَّفَةٌ وَمُكَسَّرَاتٌ',
    malayalamName: 'നട്സ് & ഡ്രൈ ഫ്രൂട്ട്സ്',
    subtitleMl: 'ഈത്തപ്പഴം, ബദാം, കശുവണ്ടി & ഉണക്കമുന്തിരി',
    colorHex: 0xf59e0b,
  },

  // Useful Gear
  {
    id: 'umbrella',
    category: 'gear',
    emoji: '☂️',
    arabicName: 'مِظَلَّةٌ وَاقِيَةٌ',
    malayalamName: 'കുട (Umbrella)',
    subtitleMl: 'വെയിലിലും മഴയിലും തുറന്ന് ഉപയോഗിക്കാം',
    colorHex: 0x10b981,
    gearAction: 'toggle_umbrella',
  },
  {
    id: 'flashlight',
    category: 'gear',
    emoji: '🔦',
    arabicName: 'مِصْبَاحٌ يَدَوِيٌّ',
    malayalamName: 'ടോർച്ച് (Flashlight)',
    subtitleMl: 'രാത്രിയിലും തുരങ്കങ്ങളിലും വെളിച്ചം നൽകുന്നു',
    colorHex: 0xfacc15,
    gearAction: 'toggle_flashlight',
  },
  {
    id: 'refreshment_pack',
    category: 'gear',
    emoji: '✨',
    arabicName: 'تَنْشِيطٌ',
    malayalamName: 'റിഫ്രഷ്മെന്റ് പാക്ക് (تَنْشِيطٌ)',
    subtitleMl: 'വേഗതയും ഉന്മേഷവും വർദ്ധിപ്പിക്കുന്നു',
    colorHex: 0x34d399,
    gearAction: 'refresh_boost',
  },
] as const;
