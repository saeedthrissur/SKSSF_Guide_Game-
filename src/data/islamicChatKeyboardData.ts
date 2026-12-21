/**
 * Canonical Islamic & Malayalam Safe-Chat Keyboard + Bot Q&A Intelligence Engine
 *
 * Single source of truth for:
 * 1. Categorized 1-tap safe keyboard across Direct Friend Chat, Study Circle Chat,
 *    Profile Quick Greeting, and Community Wall / Quiz Comments.
 * 2. Strict Etiquette Rules for Bots:
 *    - Bots NEVER initiate a conversation with a reply (e.g. NEVER say "Wa Alaikum Assalam" first!).
 *    - Bots ONLY initiate with valid openers (e.g. "Assalamu Alaikum...", "How are you?",
 *      time-aware Good Morning/Good Night, Duel/Study Group invites, Dua requests, etc.).
 *    - Bots match every user question/phrase to its exact proper Islamic/Malayalam reply.
 *    - Contextual Smart-Reply suggestions highlight the right answer(s) on the user's keyboard
 *      whenever a peer/bot sends a greeting, question, or request.
 */

export type QuickMessageCategory =
  | 'greetings'
  | 'group_chat'
  | 'poll_discussion'
  | 'chat'
  | 'boundaries'
  | 'gifts'
  | 'challenge'
  | 'farewells'
  | 'community'
  | 'quick_comments'
  | 'duas';

export interface QuickMessageCategoryMeta {
  id: QuickMessageCategory;
  labelMl: string;
  shortMl: string;
}

export const QUICK_MESSAGE_CATEGORIES: QuickMessageCategoryMeta[] = [
  { id: 'greetings', labelMl: 'അഭിവാദ്യങ്ങളും മറുപടികളും', shortMl: 'അഭിവാദ്യം' },
  { id: 'group_chat', labelMl: 'ഗ്രൂപ്പ് ചാറ്റ് സന്ദേശങ്ങൾ', shortMl: 'ഗ്രൂപ്പ് ചാറ്റ്' },
  { id: 'poll_discussion', labelMl: 'പോൾ ചർച്ചയും ക്വിസ് ഉത്തരങ്ങളും', shortMl: 'പോൾ ചർച്ച' },
  { id: 'chat', labelMl: 'ചാറ്റും മറുപടികളും', shortMl: 'ചാറ്റ്' },
  { id: 'boundaries', labelMl: 'മാന്യമായ അതിർവരമ്പുകൾ', shortMl: 'അതിർവരമ്പ്' },
  { id: 'gifts', labelMl: 'സമ്മാനങ്ങളും നാണയങ്ങളും', shortMl: 'സമ്മാനം' },
  { id: 'challenge', labelMl: 'മത്സരവും പഠന കൂട്ടായ്മയും', shortMl: 'മത്സരം' },
  { id: 'farewells', labelMl: 'യാത്രാമൊഴികളും മറുപടികളും', shortMl: 'യാത്രാമൊഴി' },
  { id: 'community', labelMl: 'കമ്മ്യൂണിറ്റി & ക്വിസ് കമന്റുകൾ', shortMl: 'കമ്മ്യൂണിറ്റി' },
  { id: 'quick_comments', labelMl: 'വേഗത്തിലുള്ള കമന്റ് മറുപടികൾ', shortMl: 'വേഗ മറുപടി' },
  { id: 'duas', labelMl: 'ദുആകളും മര്യാദകളും', shortMl: 'ദുആ' },
];

export interface BotReplyPayload {
  arabicScript: string;
  labelMl: string;
  meaningMl?: string;
}

export interface CuratedQuickMessageItemDef {
  id: string;
  category: QuickMessageCategory;
  /** 'opener' = question/greeting that can start a conversation; 'reply' = answer to an opener; 'phrase' = standalone */
  role: 'opener' | 'reply' | 'phrase';
  /** Whether a bot is allowed to initiate an unsolicited DM/group chat with this item */
  botCanInitiate: boolean;
  /** Optional time window constraint for bot initiation (24h local hour) */
  botTimeWindow?: 'morning' | 'night';
  /** Main Malayalam display label (or meaning if primary text is Arabic) */
  labelMl: string;
  /** Arabic script with full Tashkeel vowels (empty string if pure Malayalam/English) */
  arabicScript: string;
  /** Optional Malayalam meaning shown neatly beneath Arabic script */
  meaningMl?: string;
  /** Suggested reply item IDs to highlight on the user's keyboard when a peer sends this item */
  suggestedUserReplyIds?: string[];
  /** Authentic bot replies when the USER sends this item */
  replyPool: BotReplyPayload[];
  /** Whether this item also belongs in the Community Post / Quiz Comment keyboard */
  showInPostComments?: boolean;
  /** Whether this item belongs in the Study Circle Group Chat keyboard */
  showInStudyGroup?: boolean;
}

export type SafeChatQuickMessage = CuratedQuickMessageItemDef;

export const CURATED_QUICK_MESSAGES: CuratedQuickMessageItemDef[] = [
  // ==================== 1. GREETINGS & REPLIES ====================
  {
    id: 'greet_salam_q',
    category: 'greetings',
    role: 'opener',
    botCanInitiate: true,
    arabicScript: 'ٱلسَّلَامُ عَلَيْكُمْ وَرَحْمَةُ ٱللّٰهِ تَعَالٰى وَبَرَكَاتُهُ',
    labelMl: 'അസ്സലാമു അലൈക്കും വറഹ്മത്തുല്ലാഹി വബറകാത്തുഹു',
    meaningMl: 'നിങ്ങളുടെ മേൽ അല്ലാഹുവിന്റെ സമാധാനവും കാരുണ്യവും അനുഗ്രഹങ്ങളും ഉണ്ടാകട്ടെ.',
    suggestedUserReplyIds: ['greet_salam_a', 'boundary_private_chat_a'],
    showInStudyGroup: true,
    replyPool: [
      {
        arabicScript: 'وَعَلَيْكُمُ ٱلسَّلَامُ وَرَحْمَةُ ٱللّٰهِ تَعَالٰى وَبَرَكَاتُهُ',
        labelMl: 'നിങ്ങളുടെ മേലും അല്ലാഹുവിന്റെ സമാധാനവും കാരുണ്യവും അനുഗ്രഹങ്ങളും ഉണ്ടാകട്ടെ.',
      },
    ],
  },
  {
    id: 'greet_salam_a',
    category: 'greetings',
    role: 'reply',
    botCanInitiate: false, // NEVER start a chat with Wa Alaikum Assalam!
    arabicScript: 'وَعَلَيْكُمُ ٱلسَّلَامُ وَرَحْمَةُ ٱللّٰهِ تَعَالٰى وَبَرَكَاتُهُ',
    labelMl: 'വഅലൈക്കുമുസ്സലാം വറഹ്മത്തുല്ലാഹി വബറകാത്തുഹു',
    meaningMl: 'നിങ്ങളുടെ മേലും അല്ലാഹുവിന്റെ സമാധാനവും കാരുണ്യവും അനുഗ്രഹങ്ങളും ഉണ്ടാകട്ടെ.',
    suggestedUserReplyIds: ['greet_how_are_you_q', 'greet_how_are_you_a'],
    showInStudyGroup: true,
    replyPool: [
      {
        arabicScript: '',
        labelMl: 'എന്തൊക്കെയുണ്ട് വിശേഷങ്ങൾ?',
      },
      {
        arabicScript: 'ٱلْحَمْدُ لِلّٰهِ',
        labelMl: 'ٱلْحَمْدُ لِلّٰهِ, നല്ല വിശേഷങ്ങൾ. പഠന യാത്ര എങ്ങനെ പോകുന്നു?',
      },
    ],
  },
  {
    id: 'greet_how_are_you_q',
    category: 'greetings',
    role: 'opener',
    botCanInitiate: true,
    arabicScript: '',
    labelMl: 'എന്തൊക്കെയുണ്ട് വിശേഷങ്ങൾ?',
    suggestedUserReplyIds: ['greet_how_are_you_a'],
    showInStudyGroup: true,
    replyPool: [
      {
        arabicScript: 'ٱلْحَمْدُ لِلّٰهِ',
        labelMl: 'ٱلْحَمْدُ لِلّٰهِ, നല്ല വിശേഷങ്ങൾ.',
        meaningMl: 'എല്ലാ സ്തുതിയും നന്ദിയും അല്ലാഹുവിനാണ്.',
      },
    ],
  },
  {
    id: 'greet_how_are_you_a',
    category: 'greetings',
    role: 'reply',
    botCanInitiate: false,
    arabicScript: 'ٱلْحَمْدُ لِلّٰهِ',
    labelMl: 'ٱلْحَمْدُ لِلّٰهِ, നല്ല വിശേഷങ്ങൾ.',
    meaningMl: 'എല്ലാ സ്തുതിയും നന്ദിയും അല്ലാഹുവിനാണ്.',
    showInStudyGroup: true,
    replyPool: [
      {
        arabicScript: 'مَا شَاءَ ٱللّٰهُ',
        labelMl: 'സന്തോഷം! അല്ലാഹു നിങ്ങൾക്ക് ആരോഗ്യവും സൗഖ്യവും നൽകട്ടെ.',
      },
    ],
  },
  {
    id: 'greet_good_morning_q',
    category: 'greetings',
    role: 'opener',
    botCanInitiate: true,
    botTimeWindow: 'morning',
    arabicScript: '',
    labelMl: 'Good Morning 🌄',
    suggestedUserReplyIds: ['greet_good_morning_a'],
    showInStudyGroup: true,
    replyPool: [
      {
        arabicScript: '',
        labelMl: 'Good Morning 🌄 നല്ലൊരു ദിവസം ആശംസിക്കുന്നു.',
      },
    ],
  },
  {
    id: 'greet_good_morning_a',
    category: 'greetings',
    role: 'reply',
    botCanInitiate: false,
    arabicScript: '',
    labelMl: 'Good Morning 🌄 നല്ലൊരു ദിവസം ആശംസിക്കുന്നു.',
    showInStudyGroup: true,
    replyPool: [
      {
        arabicScript: 'جَزَاكَ ٱللّٰهُ خَيْرًا',
        labelMl: 'വളരെ നന്ദി! നല്ലൊരു ദിവസം ആശംസിക്കുന്നു.',
      },
    ],
  },
  {
    id: 'greet_good_night_q',
    category: 'greetings',
    role: 'opener',
    botCanInitiate: true,
    botTimeWindow: 'night',
    arabicScript: '',
    labelMl: 'Good Night 🌃',
    suggestedUserReplyIds: ['greet_good_night_q'],
    showInStudyGroup: true,
    replyPool: [
      {
        arabicScript: '',
        labelMl: 'Good Night 🌃',
      },
    ],
  },
  {
    id: 'greet_free_now_q',
    category: 'greetings',
    role: 'opener',
    botCanInitiate: true,
    arabicScript: '',
    labelMl: 'ഇപ്പോൾ ഫ്രീ ആണോ?',
    suggestedUserReplyIds: ['greet_busy_a', 'chat_here_a'],
    showInStudyGroup: true,
    replyPool: [
      {
        arabicScript: '',
        labelMl: 'കുറച്ച് തിരക്കിലാണ്.',
      },
      {
        arabicScript: '',
        labelMl: 'ഞാൻ ഇവിടെയുണ്ട്, എന്താണ് കാര്യം?',
      },
    ],
  },
  {
    id: 'greet_busy_a',
    category: 'greetings',
    role: 'reply',
    botCanInitiate: false,
    arabicScript: '',
    labelMl: 'കുറച്ച് തിരക്കിലാണ്.',
    suggestedUserReplyIds: ['greet_talk_later_a'],
    showInStudyGroup: true,
    replyPool: [
      {
        arabicScript: '',
        labelMl: 'ശരി, പിന്നീട് സംസാരിക്കാം.',
      },
    ],
  },
  {
    id: 'greet_talk_later_a',
    category: 'greetings',
    role: 'reply',
    botCanInitiate: false,
    arabicScript: '',
    labelMl: 'ശരി, പിന്നീട് സംസാരിക്കാം.',
    showInStudyGroup: true,
    replyPool: [
      {
        arabicScript: 'إِنْ شَاءَ ٱللّٰهُ',
        labelMl: 'ശരി, പിന്നെ കാണാം.',
      },
    ],
  },

  // ==================== 2. CHAT & REPLY PROMPTS ====================
  {
    id: 'chat_anyone_here_q',
    category: 'chat',
    role: 'opener',
    botCanInitiate: true,
    arabicScript: '',
    labelMl: 'ഇവിടെ ആരും ഇല്ലേ?',
    suggestedUserReplyIds: ['chat_here_a'],
    showInStudyGroup: true,
    replyPool: [
      {
        arabicScript: '',
        labelMl: 'ഞാൻ ഇവിടെയുണ്ട്, എന്താണ് കാര്യം?',
      },
    ],
  },
  {
    id: 'chat_here_a',
    category: 'chat',
    role: 'reply',
    botCanInitiate: false,
    arabicScript: '',
    labelMl: 'ഞാൻ ഇവിടെയുണ്ട്, എന്താണ് കാര്യം?',
    showInStudyGroup: true,
    replyPool: [
      {
        arabicScript: '',
        labelMl: 'എന്തൊക്കെയുണ്ട് വിശേഷങ്ങൾ? ഇന്നത്തെ പാഠങ്ങൾ പഠിച്ചോ?',
      },
    ],
  },
  {
    id: 'chat_please_reply_q',
    category: 'chat',
    role: 'opener',
    botCanInitiate: true,
    arabicScript: '',
    labelMl: 'ആരെങ്കിലും ഒന്ന് റിപ്ലൈ തരൂ.',
    suggestedUserReplyIds: ['chat_reply_here_a'],
    showInStudyGroup: true,
    replyPool: [
      {
        arabicScript: '',
        labelMl: 'ഇതാ മറുപടി, എന്താണ് വേണ്ടത്?',
      },
    ],
  },
  {
    id: 'chat_reply_here_a',
    category: 'chat',
    role: 'reply',
    botCanInitiate: false,
    arabicScript: '',
    labelMl: 'ഇതാ മറുപടി, എന്താണ് വേണ്ടത്?',
    showInStudyGroup: true,
    replyPool: [
      {
        arabicScript: 'جَزَاكَ ٱللّٰهُ خَيْرًا',
        labelMl: 'മറുപടിക്ക് നന്ദി! പഠന കാര്യങ്ങൾ സംസാരിക്കാനായിരുന്നു.',
      },
    ],
  },

  // ==================== 3. DIPLOMATIC BOUNDARIES & MODESTY ====================
  {
    id: 'boundary_private_chat_a',
    category: 'boundaries',
    role: 'reply',
    botCanInitiate: false,
    arabicScript: '',
    labelMl: 'ക്ഷമിക്കണം, വ്യക്തിപരമായ ചാറ്റുകൾക്ക് താല്പര്യമില്ല. പഠന കാര്യങ്ങൾ കമ്മ്യൂണിറ്റിയിൽ പങ്കുവെക്കാം.',
    replyPool: [
      {
        arabicScript: 'بَارَكَ ٱللّٰهُ فِيكَ',
        labelMl: 'ശരി, തീർച്ചയായും! പഠന കാര്യങ്ങൾ കമ്മ്യൂണിറ്റിയിൽ പങ്കുവെക്കാം.',
      },
    ],
  },
  {
    id: 'boundary_friend_req_q',
    category: 'boundaries',
    role: 'opener',
    botCanInitiate: false,
    arabicScript: '',
    labelMl: 'Friend Request / Chat Request വന്നിട്ടുണ്ട്.',
    suggestedUserReplyIds: ['boundary_private_chat_a', 'greet_salam_a'],
    replyPool: [
      {
        arabicScript: '',
        labelMl: 'ക്ഷമിക്കണം, വ്യക്തിപരമായ ചാറ്റുകൾക്ക് താല്പര്യമില്ല. പഠന കാര്യങ്ങൾ കമ്മ്യൂണിറ്റിയിൽ പങ്കുവെക്കാം.',
      },
    ],
  },
  {
    id: 'boundary_help_doubt_q',
    category: 'boundaries',
    role: 'opener',
    botCanInitiate: false,
    arabicScript: '',
    labelMl: 'സഹായം / സംശയം ചോദിക്കാനാണ്.',
    suggestedUserReplyIds: ['boundary_private_chat_a', 'chat_here_a'],
    replyPool: [
      {
        arabicScript: '',
        labelMl: 'ക്ഷമിക്കണം, വ്യക്തിപരമായ ചാറ്റുകൾക്ക് താല്പര്യമില്ല. പഠന കാര്യങ്ങൾ കമ്മ്യൂണിറ്റിയിൽ പങ്കുവെക്കാം.',
      },
    ],
  },

  // ==================== 4. GIFTS, COINS & REQUESTS ====================
  {
    id: 'gift_liked_q',
    category: 'gifts',
    role: 'opener',
    botCanInitiate: true,
    arabicScript: '',
    labelMl: 'ഞാൻ അയച്ച സമ്മാനങ്ങൾ ഇഷ്ടപ്പെട്ടോ?',
    suggestedUserReplyIds: ['gift_liked_a'],
    replyPool: [
      {
        arabicScript: 'جَزَاكَ ٱللّٰهُ خَيْرًا',
        labelMl: 'വളരെ ഇഷ്ടപ്പെട്ടു! جَزَاكَ ٱللّٰهُ خَيْرًا, വലിയ സന്തോഷം.',
        meaningMl: 'അല്ലാഹു നിങ്ങൾക്ക് നല്ല പ്രതിഫലം നൽകട്ടെ.',
      },
    ],
  },
  {
    id: 'gift_liked_a',
    category: 'gifts',
    role: 'reply',
    botCanInitiate: false,
    arabicScript: 'جَزَاكَ ٱللّٰهُ خَيْرًا',
    labelMl: 'വളരെ ഇഷ്ടപ്പെട്ടു! جَزَاكَ ٱللّٰهُ خَيْرًا, വലിയ സന്തോഷം.',
    meaningMl: 'അല്ലാഹു നിങ്ങൾക്ക് നല്ല പ്രതിഫലം നൽകട്ടെ.',
    replyPool: [
      {
        arabicScript: 'وَإِيَّاكُمْ, بَارَكَ ٱللّٰهُ فِيكَ',
        labelMl: 'നിങ്ങൾക്കും അപ്രകാരമാകട്ടെ; അല്ലാഹു നിങ്ങളിൽ അനുഗ്രഹം ചൊരിയട്ടെ.',
      },
    ],
  },
  {
    id: 'gift_ask_silver_q',
    category: 'gifts',
    role: 'opener',
    botCanInitiate: true,
    arabicScript: '',
    labelMl: 'എനിക്ക് കുറച്ച് Silver Coin തരുമോ?',
    suggestedUserReplyIds: ['gift_give_silver_a'],
    replyPool: [
      {
        arabicScript: '',
        labelMl: 'തീർച്ചയായും, അയച്ചു തരാം.',
      },
    ],
  },
  {
    id: 'gift_give_silver_a',
    category: 'gifts',
    role: 'reply',
    botCanInitiate: false,
    arabicScript: '',
    labelMl: 'തീർച്ചയായും, അയച്ചു തരാം.',
    replyPool: [
      {
        arabicScript: 'جَزَاكَ ٱللّٰهُ خَيْرًا',
        labelMl: 'വളരെ നന്ദി! വലിയ സഹായമായി.',
      },
    ],
  },
  {
    id: 'gift_ask_gold_q',
    category: 'gifts',
    role: 'opener',
    botCanInitiate: true,
    arabicScript: '',
    labelMl: 'എനിക്ക് കുറച്ച് Gold Coin തരുമോ?',
    suggestedUserReplyIds: ['gift_give_gold_a', 'gift_decline_gold_a'],
    replyPool: [
      {
        arabicScript: '',
        labelMl: 'ഇപ്പോൾ കൈവശമുള്ളതിൽ നിന്ന് പങ്കുവെക്കാം.',
      },
      {
        arabicScript: '',
        labelMl: 'ക്ഷമിക്കണം, ഇപ്പോൾ കരുതിവെച്ചിരിക്കുകയാണ്.',
      },
    ],
  },
  {
    id: 'gift_give_gold_a',
    category: 'gifts',
    role: 'reply',
    botCanInitiate: false,
    arabicScript: '',
    labelMl: 'ഇപ്പോൾ കൈവശമുള്ളതിൽ നിന്ന് പങ്കുവെക്കാം.',
    replyPool: [
      {
        arabicScript: 'جَزَاكَ ٱللّٰهُ خَيْرًا',
        labelMl: 'വളരെ നന്ദി! അല്ലാഹു പ്രതിഫലം നൽകട്ടെ.',
      },
    ],
  },
  {
    id: 'gift_decline_gold_a',
    category: 'gifts',
    role: 'reply',
    botCanInitiate: false,
    arabicScript: '',
    labelMl: 'ക്ഷമിക്കണം, ഇപ്പോൾ കരുതിവെച്ചിരിക്കുകയാണ്.',
    replyPool: [
      {
        arabicScript: '',
        labelMl: 'കുഴപ്പമില്ല, നന്ദി!',
      },
    ],
  },
  {
    id: 'gift_ask_diamond_q',
    category: 'gifts',
    role: 'opener',
    botCanInitiate: true,
    arabicScript: '',
    labelMl: 'എനിക്ക് ഒരു Diamond തരുമോ?',
    suggestedUserReplyIds: ['gift_decline_diamond_a', 'gift_try_diamond_a'],
    replyPool: [
      {
        arabicScript: '',
        labelMl: 'ക്ഷമിക്കണം, ഇപ്പോൾ Diamond ലഭ്യമല്ല.',
      },
      {
        arabicScript: '',
        labelMl: 'ഉള്ളതിൽ നിന്ന് നൽകാൻ ശ്രമിക്കാം.',
      },
    ],
  },
  {
    id: 'gift_decline_diamond_a',
    category: 'gifts',
    role: 'reply',
    botCanInitiate: false,
    arabicScript: '',
    labelMl: 'ക്ഷമിക്കണം, ഇപ്പോൾ Diamond ലഭ്യമല്ല.',
    replyPool: [
      {
        arabicScript: '',
        labelMl: 'കുഴപ്പമില്ല, ശരി!',
      },
    ],
  },
  {
    id: 'gift_try_diamond_a',
    category: 'gifts',
    role: 'reply',
    botCanInitiate: false,
    arabicScript: '',
    labelMl: 'ഉള്ളതിൽ നിന്ന് നൽകാൻ ശ്രമിക്കാം.',
    replyPool: [
      {
        arabicScript: 'جَزَاكَ ٱللّٰهُ خَيْرًا',
        labelMl: 'വളരെ നന്ദി!',
      },
    ],
  },

  // ==================== 5. CHALLENGE & STUDY GROUP ====================
  {
    id: 'challenge_ready_q',
    category: 'challenge',
    role: 'opener',
    botCanInitiate: true,
    arabicScript: '',
    labelMl: 'മത്സരിക്കാൻ ഇപ്പോൾ തയ്യാറുണ്ടോ?',
    suggestedUserReplyIds: ['challenge_ready_yes_a', 'challenge_ready_busy_a'],
    showInStudyGroup: true,
    replyPool: [
      {
        arabicScript: 'إِنْ شَاءَ ٱللّٰهُ',
        labelMl: 'إِنْ شَاءَ ٱللّٰهُ, തയ്യാറാണ്! തുടങ്ങാം.',
        meaningMl: 'അല്ലാഹു ഉദ്ദേശിച്ചാൽ.',
      },
      {
        arabicScript: '',
        labelMl: 'ക്ഷമിക്കണം, ഇപ്പോൾ തിരക്കിലാണ്. പിന്നീട് മത്സരിക്കാം.',
      },
    ],
  },
  {
    id: 'challenge_ready_yes_a',
    category: 'challenge',
    role: 'reply',
    botCanInitiate: false,
    arabicScript: 'إِنْ شَاءَ ٱللّٰهُ',
    labelMl: 'إِنْ شَاءَ ٱللّٰهُ, തയ്യാറാണ്! തുടങ്ങാം.',
    meaningMl: 'അല്ലാഹു ഉദ്ദേശിച്ചാൽ.',
    showInStudyGroup: true,
    replyPool: [
      {
        arabicScript: 'بِسْمِ ٱللّٰهِ',
        labelMl: 'വളരെ നല്ലത്! മത്സര വേദിയിൽ കാണാം.',
      },
    ],
  },
  {
    id: 'challenge_ready_busy_a',
    category: 'challenge',
    role: 'reply',
    botCanInitiate: false,
    arabicScript: '',
    labelMl: 'ക്ഷമിക്കണം, ഇപ്പോൾ തിരക്കിലാണ്. പിന്നീട് മത്സരിക്കാം.',
    showInStudyGroup: true,
    replyPool: [
      {
        arabicScript: 'إِنْ شَاءَ ٱللّٰهُ',
        labelMl: 'ശരി, പിന്നീട് ഫ്രീ ആകുമ്പോൾ മത്സരിക്കാം!',
      },
    ],
  },
  {
    id: 'group_invite_q',
    category: 'challenge',
    role: 'opener',
    botCanInitiate: true,
    arabicScript: '',
    labelMl: 'ഞങ്ങളുടെ പഠന കൂട്ടായ്മയിൽ ചേരാൻ താല്പര്യമുണ്ടോ?',
    suggestedUserReplyIds: ['group_invite_yes_a', 'group_invite_other_a'],
    showInStudyGroup: true,
    replyPool: [
      {
        arabicScript: '',
        labelMl: 'തീർച്ചയായും, ക്ഷണത്തിന് നന്ദി! ജോയിൻ ചെയ്യാം.',
      },
      {
        arabicScript: '',
        labelMl: 'ക്ഷമിക്കണം, ക്ഷണത്തിന് നന്ദി! ഞാൻ നിലവിൽ മറ്റൊരു പഠന കൂട്ടായ്മയിലാണ്.',
      },
    ],
  },
  {
    id: 'group_invite_yes_a',
    category: 'challenge',
    role: 'reply',
    botCanInitiate: false,
    arabicScript: '',
    labelMl: 'തീർച്ചയായും, ക്ഷണത്തിന് നന്ദി! ജോയിൻ ചെയ്യാം.',
    showInStudyGroup: true,
    replyPool: [
      {
        arabicScript: 'مَا شَاءَ ٱللّٰهُ',
        labelMl: 'കൂട്ടായ്മയിലേക്ക് ഹൃദ്യമായ സ്വാഗതം! ഒന്നിച്ച് മുന്നേറാം.',
      },
    ],
  },
  {
    id: 'group_invite_other_a',
    category: 'challenge',
    role: 'reply',
    botCanInitiate: false,
    arabicScript: '',
    labelMl: 'ക്ഷമിക്കണം, ക്ഷണത്തിന് നന്ദി! ഞാൻ നിലവിൽ മറ്റൊരു പഠന കൂട്ടായ്മയിലാണ്.',
    showInStudyGroup: true,
    replyPool: [
      {
        arabicScript: 'بَارَكَ ٱللّٰهُ فِيكَ',
        labelMl: 'കുഴപ്പമില്ല! നിങ്ങളുടെ പഠന കൂട്ടായ്മയ്ക്ക് എല്ലാ ആശംസകളും.',
      },
    ],
  },

  // ==================== 6. FAREWELLS & REPLIES ====================
  {
    id: 'farewell_goodbye',
    category: 'farewells',
    role: 'phrase',
    botCanInitiate: false,
    arabicScript: '',
    labelMl: 'Good Bye',
    suggestedUserReplyIds: ['farewell_goodbye'],
    showInStudyGroup: true,
    replyPool: [
      {
        arabicScript: '',
        labelMl: 'Good Bye',
      },
    ],
  },
  {
    id: 'farewell_see_you',
    category: 'farewells',
    role: 'phrase',
    botCanInitiate: false,
    arabicScript: '',
    labelMl: 'See you later',
    suggestedUserReplyIds: ['farewell_see_you'],
    showInStudyGroup: true,
    replyPool: [
      {
        arabicScript: '',
        labelMl: 'See you later',
      },
    ],
  },
  {
    id: 'farewell_see_later_ml_q',
    category: 'farewells',
    role: 'phrase',
    botCanInitiate: false,
    arabicScript: '',
    labelMl: 'ഇനി പിന്നെ കാണാം',
    suggestedUserReplyIds: ['farewell_see_later_ml_a', 'dua_khair_barakah_reply'],
    showInStudyGroup: true,
    replyPool: [
      {
        arabicScript: '',
        labelMl: 'ശരി, പിന്നെ കാണാം.',
      },
    ],
  },
  {
    id: 'farewell_see_later_ml_a',
    category: 'farewells',
    role: 'reply',
    botCanInitiate: false,
    arabicScript: '',
    labelMl: 'ശരി, പിന്നെ കാണാം.',
    showInStudyGroup: true,
    replyPool: [
      {
        arabicScript: 'إِنْ شَاءَ ٱللّٰهُ',
        labelMl: 'ശരി, അല്ലാഹു അനുഗ്രഹിക്കട്ടെ!',
      },
    ],
  },

  // ==================== 7. COMMUNITY, SCORES & QUIZ COMMENTS ====================
  {
    id: 'comm_good_score_q',
    category: 'community',
    role: 'opener',
    botCanInitiate: true,
    arabicScript: '',
    labelMl: 'നല്ല സ്കോർ! എങ്ങനെ നേടി?',
    suggestedUserReplyIds: ['comm_good_score_a'],
    showInPostComments: true,
    showInStudyGroup: true,
    replyPool: [
      {
        arabicScript: '',
        labelMl: 'തുടർച്ചയായി പരിശീലിച്ചതാണ്.',
      },
    ],
  },
  {
    id: 'comm_good_score_a',
    category: 'community',
    role: 'reply',
    botCanInitiate: false,
    arabicScript: '',
    labelMl: 'തുടർച്ചയായി പരിശീലിച്ചതാണ്.',
    showInPostComments: true,
    showInStudyGroup: true,
    replyPool: [
      {
        arabicScript: 'مَا شَاءَ ٱللّٰهُ',
        labelMl: 'അഭിനന്ദനങ്ങൾ! മുന്നോട്ട് പോകുക.',
      },
    ],
  },
  {
    id: 'comm_congrats_q',
    category: 'community',
    role: 'opener',
    botCanInitiate: true,
    arabicScript: '',
    labelMl: 'അഭിനന്ദനങ്ങൾ! മുന്നോട്ട് പോകുക.',
    suggestedUserReplyIds: ['comm_congrats_a'],
    showInPostComments: true,
    showInStudyGroup: true,
    replyPool: [
      {
        arabicScript: '',
        labelMl: 'വളരെയധികം നന്ദി!',
      },
    ],
  },
  {
    id: 'comm_congrats_a',
    category: 'community',
    role: 'reply',
    botCanInitiate: false,
    arabicScript: '',
    labelMl: 'വളരെയധികം നന്ദി!',
    showInPostComments: true,
    showInStudyGroup: true,
    replyPool: [
      {
        arabicScript: 'بَارَكَ ٱللّٰهُ فِيكَ',
        labelMl: 'എപ്പോഴും സന്തോഷം! കൂടുതൽ വിജയങ്ങൾ ആശംസിക്കുന്നു.',
      },
    ],
  },
  {
    id: 'comm_quiz_answer_q',
    category: 'community',
    role: 'opener',
    botCanInitiate: true,
    arabicScript: '',
    labelMl: 'ഈ ക്വിസിന്റെ ഉത്തരം അറിയാമോ?',
    suggestedUserReplyIds: ['comm_quiz_answer_a', 'comm_quiz_hint_a'],
    showInPostComments: true,
    showInStudyGroup: true,
    replyPool: [
      {
        arabicScript: '',
        labelMl: 'ഉത്തരം പങ്കുവെക്കാം, ശ്രമിച്ചു നോക്കൂ.',
      },
    ],
  },
  {
    id: 'comm_quiz_answer_a',
    category: 'community',
    role: 'reply',
    botCanInitiate: false,
    arabicScript: '',
    labelMl: 'ഉത്തരം പങ്കുവെക്കാം, ശ്രമിച്ചു നോക്കൂ.',
    showInPostComments: true,
    showInStudyGroup: true,
    replyPool: [
      {
        arabicScript: '',
        labelMl: 'നന്ദി! ഒരിക്കൽ കൂടി പരിശോധിക്കാം.',
      },
    ],
  },
  {
    id: 'comm_quiz_hint_q',
    category: 'community',
    role: 'opener',
    botCanInitiate: false,
    arabicScript: '',
    labelMl: 'ഒരു ചെറിയ സൂചന തരാമോ?',
    suggestedUserReplyIds: ['comm_quiz_hint_a'],
    showInPostComments: true,
    showInStudyGroup: true,
    replyPool: [
      {
        arabicScript: '',
        labelMl: 'പാഠത്തിലെ പ്രധാന ആശയം ഓർത്തു നോക്കൂ.',
      },
    ],
  },
  {
    id: 'comm_quiz_hint_a',
    category: 'community',
    role: 'reply',
    botCanInitiate: false,
    arabicScript: '',
    labelMl: 'പാഠത്തിലെ പ്രധാന ആശയം ഓർത്തു നോക്കൂ.',
    showInPostComments: true,
    showInStudyGroup: true,
    replyPool: [
      {
        arabicScript: '',
        labelMl: 'വളരെ നല്ലത്! നന്ദി!',
      },
    ],
  },
  {
    id: 'comm_nice_quiz_q',
    category: 'community',
    role: 'opener',
    botCanInitiate: false,
    arabicScript: '',
    labelMl: 'നല്ലൊരു ക്വിസ് ചോദ്യം!',
    suggestedUserReplyIds: ['comm_nice_quiz_a'],
    showInPostComments: true,
    showInStudyGroup: true,
    replyPool: [
      {
        arabicScript: '',
        labelMl: 'നന്ദി! ഉത്തരം താഴെ കമന്റ് ചെയ്യാം.',
      },
    ],
  },
  {
    id: 'comm_nice_quiz_a',
    category: 'community',
    role: 'reply',
    botCanInitiate: false,
    arabicScript: '',
    labelMl: 'നന്ദി! ഉത്തരം താഴെ കമന്റ് ചെയ്യാം.',
    showInPostComments: true,
    showInStudyGroup: true,
    replyPool: [
      {
        arabicScript: '',
        labelMl: 'വളരെ നല്ലത്!',
      },
    ],
  },

  // ==================== 8. QUICK COMMENT REPLIES ====================
  {
    id: 'qc_correct',
    category: 'quick_comments',
    role: 'phrase',
    botCanInitiate: false,
    arabicScript: '',
    labelMl: 'ശരിയാണ്.',
    showInPostComments: true,
    showInStudyGroup: true,
    replyPool: [{ arabicScript: '', labelMl: 'യോജിക്കുന്നു.' }],
  },
  {
    id: 'qc_agree',
    category: 'quick_comments',
    role: 'phrase',
    botCanInitiate: false,
    arabicScript: '',
    labelMl: 'യോജിക്കുന്നു.',
    showInPostComments: true,
    showInStudyGroup: true,
    replyPool: [{ arabicScript: '', labelMl: 'വളരെ നല്ലത്!' }],
  },
  {
    id: 'qc_very_good',
    category: 'quick_comments',
    role: 'phrase',
    botCanInitiate: false,
    arabicScript: '',
    labelMl: 'വളരെ നല്ലത്!',
    showInPostComments: true,
    showInStudyGroup: true,
    replyPool: [{ arabicScript: '', labelMl: 'നന്ദി!' }],
  },
  {
    id: 'qc_thanks',
    category: 'quick_comments',
    role: 'phrase',
    botCanInitiate: false,
    arabicScript: '',
    labelMl: 'നന്ദി!',
    showInPostComments: true,
    showInStudyGroup: true,
    replyPool: [{ arabicScript: 'وَإِيَّاكُمْ, بَارَكَ ٱللّٰهُ فِيكَ', labelMl: 'എപ്പോഴും സന്തോഷം!' }],
  },
  {
    id: 'qc_check_again',
    category: 'quick_comments',
    role: 'phrase',
    botCanInitiate: false,
    arabicScript: '',
    labelMl: 'ഒരിക്കൽ കൂടി പരിശോധിക്കാം.',
    showInPostComments: true,
    showInStudyGroup: true,
    replyPool: [{ arabicScript: 'إِنْ شَاءَ ٱللّٰهُ', labelMl: 'ശരിയാണ്, നന്നായി പരിശീലിക്കാം!' }],
  },

  // ==================== 9. DUAS, COURTESY & REPLIES ====================
  {
    id: 'dua_include_me_q',
    category: 'duas',
    role: 'opener',
    botCanInitiate: true,
    arabicScript: '',
    labelMl: 'ദുആയിൽ ഉൾപ്പെടുത്തണേ.',
    suggestedUserReplyIds: ['dua_include_me_a', 'dua_khair_barakah_reply'],
    showInStudyGroup: true,
    replyPool: [
      {
        arabicScript: 'إِنْ شَاءَ ٱللّٰهُ',
        labelMl: 'إِنْ شَاءَ ٱللّٰهُ, തീർച്ചയായും ദുആയിൽ ഉൾപ്പെടുത്താം.',
        meaningMl: 'അല്ലാഹു ഉദ്ദേശിച്ചാൽ.',
      },
      {
        arabicScript: 'بَارَكَ ٱللّٰهُ لَكُمْ وَرَزَقَكُمُ ٱلْخَيْرَ',
        labelMl: 'അല്ലാഹു നിങ്ങൾക്ക് ഹൈറും ബറക്കത്തും നൽകട്ടെ',
      },
    ],
  },
  {
    id: 'dua_include_me_a',
    category: 'duas',
    role: 'reply',
    botCanInitiate: false,
    arabicScript: 'إِنْ شَاءَ ٱللّٰهُ',
    labelMl: 'إِنْ شَاءَ ٱللّٰهُ, തീർച്ചയായും ദുആയിൽ ഉൾപ്പെടുത്താം.',
    meaningMl: 'അല്ലാഹു ഉദ്ദേശിച്ചാൽ.',
    showInStudyGroup: true,
    replyPool: [
      {
        arabicScript: 'جَزَاكَ ٱللّٰهُ خَيْرًا',
        labelMl: 'വളരെ നന്ദി! അല്ലാഹു നിങ്ങൾക്കും നല്ല പ്രതിഫലം നൽകട്ടെ.',
      },
    ],
  },
  {
    id: 'dua_pray_for_me_q',
    category: 'duas',
    role: 'opener',
    botCanInitiate: true,
    arabicScript: '',
    labelMl: 'എനിക്ക് വേണ്ടി നിങ്ങളും ദുആ ചെയ്യണേ.',
    suggestedUserReplyIds: ['dua_pray_for_me_a', 'dua_khair_barakah_reply'],
    showInStudyGroup: true,
    replyPool: [
      {
        arabicScript: 'إِنْ شَاءَ ٱللّٰهُ',
        labelMl: 'إِنْ شَاءَ ٱللّٰهُ, തീർച്ചയായും ദുആ ചെയ്യാം.',
        meaningMl: 'അല്ലാഹു ഉദ്ദേശിച്ചാൽ.',
      },
      {
        arabicScript: 'بَارَكَ ٱللّٰهُ لَكُمْ وَرَزَقَكُمُ ٱلْخَيْرَ',
        labelMl: 'അല്ലാഹു നിങ്ങൾക്ക് ഹൈറും ബറക്കത്തും നൽകട്ടെ',
      },
    ],
  },
  {
    id: 'dua_pray_for_me_a',
    category: 'duas',
    role: 'reply',
    botCanInitiate: false,
    arabicScript: 'إِنْ شَاءَ ٱللّٰهُ',
    labelMl: 'إِنْ شَاءَ ٱللّٰهُ, തീർച്ചയായും ദുആ ചെയ്യാം.',
    meaningMl: 'അല്ലാഹു ഉദ്ദേശിച്ചാൽ.',
    showInStudyGroup: true,
    replyPool: [
      {
        arabicScript: 'آمِينَ يَا رَبَّ ٱلْعَالَمِينَ',
        labelMl: 'സർവ്വലോക പരിപാലകനായ അല്ലാഹുവേ, ഉത്തരം നൽകണേ.',
      },
    ],
  },
  {
    id: 'dua_khair_barakah_reply',
    category: 'duas',
    role: 'reply',
    botCanInitiate: false,
    arabicScript: 'بَارَكَ ٱللّٰهُ لَكُمْ وَرَزَقَكُمُ ٱلْخَيْرَ',
    labelMl: 'അല്ലാഹു നിങ്ങൾക്ക് ഹൈറും ബറക്കത്തും നൽകട്ടെ',
    meaningMl: 'അല്ലാഹു നിങ്ങൾക്ക് നന്മയും അനുഗ്രഹവും ചൊരിയട്ടെ.',
    showInPostComments: true,
    showInStudyGroup: true,
    replyPool: [
      {
        arabicScript: 'آمِينَ يَا رَبَّ ٱلْعَالَمِينَ, وَإِيَّاكُمْ',
        labelMl: 'ആമീൻ! അല്ലാഹു നിങ്ങൾക്കും ഹൈറും ബറക്കത്തും നൽകട്ടെ.',
      },
    ],
  },
  {
    id: 'dua_forgive_me_q',
    category: 'duas',
    role: 'opener',
    botCanInitiate: true,
    arabicScript: '',
    labelMl: 'ഞാൻ ചെയ്തതോ പറഞ്ഞതോ ആയ എന്തെങ്കിലും കാര്യങ്ങൾ വിഷമിപ്പിച്ചിട്ടുണ്ടെങ്കിൽ പൊരുത്തപ്പെട്ട് തരണേ.',
    suggestedUserReplyIds: ['dua_forgive_me_a'],
    showInStudyGroup: true,
    replyPool: [
      {
        arabicScript: 'عَفَا اللّٰهُ عَنَّا وَعَنْكُمْ',
        labelMl: 'عَفَا اللّٰهُ عَنَّا وَعَنْكُمْ, യാതൊരു വിഷമവുമില്ല.',
        meaningMl: 'അല്ലാഹു നമുക്കും നിങ്ങൾക്കും മാപ്പ് നൽകി പൊരുത്തപ്പെടട്ടെ.',
      },
    ],
  },
  {
    id: 'dua_forgive_me_a',
    category: 'duas',
    role: 'reply',
    botCanInitiate: false,
    arabicScript: 'عَفَا اللّٰهُ عَنَّا وَعَنْكُمْ',
    labelMl: 'عَفَا اللّٰهُ عَنَّا وَعَنْكُمْ, യാതൊരു വിഷമവുമില്ല.',
    meaningMl: 'അല്ലാഹു നമുക്കും നിങ്ങൾക്കും മാപ്പ് നൽകി പൊരുത്തപ്പെടട്ടെ.',
    showInStudyGroup: true,
    replyPool: [
      {
        arabicScript: 'آمِينَ يَا رَبَّ ٱلْعَالَمِينَ',
        labelMl: 'വളരെ നന്ദി! അല്ലാഹു നമ്മെ എല്ലാവരെയും അനുഗ്രഹിക്കട്ടെ.',
      },
    ],
  },
  {
    id: 'dua_mutual_forgive_q',
    category: 'duas',
    role: 'opener',
    botCanInitiate: false,
    arabicScript: '',
    labelMl: 'ഞാൻ പൊരുത്തപ്പെടുത്തിയാൽ എനിക്കും നിങ്ങളും പൊരുത്തപ്പെട്ടു തരണേ.',
    suggestedUserReplyIds: ['dua_mutual_forgive_a'],
    showInStudyGroup: true,
    replyPool: [
      {
        arabicScript: 'إِنْ شَاءَ ٱللّٰهُ',
        labelMl: 'إِنْ شَاءَ ٱللّٰهُ, തീർച്ചയായും പൊരുത്തപ്പെട്ടു തരാം.',
        meaningMl: 'അല്ലാഹു ഉദ്ദേശിച്ചാൽ.',
      },
    ],
  },
  {
    id: 'dua_mutual_forgive_a',
    category: 'duas',
    role: 'reply',
    botCanInitiate: false,
    arabicScript: 'إِنْ شَاءَ ٱللّٰهُ',
    labelMl: 'إِنْ شَاءَ ٱللّٰهُ, തീർച്ചയായും പൊരുത്തപ്പെട്ടു തരാം.',
    meaningMl: 'അല്ലാഹു ഉദ്ദേശിച്ചാൽ.',
    showInStudyGroup: true,
    replyPool: [
      {
        arabicScript: 'جَزَاكَ ٱللّٰهُ خَيْرًا',
        labelMl: 'അല്ലാഹു നിങ്ങൾക്ക് നല്ല പ്രതിഫലം നൽകട്ടെ.',
      },
    ],
  },
  {
    id: 'dua_mashallah',
    category: 'duas',
    role: 'phrase',
    botCanInitiate: false,
    arabicScript: 'مَا شَاءَ ٱللّٰهُ',
    labelMl: 'മാഷാ അല്ലാഹ്',
    meaningMl: 'അല്ലാഹു ഉദ്ദേശിച്ചത് / എത്ര മനോഹരം.',
    showInPostComments: true,
    showInStudyGroup: true,
    replyPool: [
      {
        arabicScript: 'جَزَاكَ ٱللّٰهُ خَيْرًا',
        labelMl: 'വളരെ നന്ദി! അല്ലാഹു നിങ്ങൾക്ക് നല്ല പ്രതിഫലം നൽകട്ടെ.',
      },
    ],
  },
  {
    id: 'dua_alhamdulillah',
    category: 'duas',
    role: 'phrase',
    botCanInitiate: false,
    arabicScript: 'ٱلْحَمْدُ لِلّٰهِ',
    labelMl: 'അൽഹംദുലില്ലാഹ്',
    meaningMl: 'എല്ലാ സ്തുതിയും നന്ദിയും അല്ലാഹുവിനാണ്.',
    showInPostComments: true,
    showInStudyGroup: true,
    replyPool: [
      {
        arabicScript: 'ٱلْحَمْدُ لِلّٰهِ',
        labelMl: 'എല്ലാ സ്തുതിയും അല്ലാഹുവിനാണ്!',
      },
    ],
  },
  {
    id: 'dua_inshallah',
    category: 'duas',
    role: 'phrase',
    botCanInitiate: false,
    arabicScript: 'إِنْ شَاءَ ٱللّٰهُ',
    labelMl: 'ഇൻഷാ അല്ലാഹ്',
    meaningMl: 'അല്ലാഹു ഉദ്ദേശിച്ചാൽ.',
    showInPostComments: true,
    showInStudyGroup: true,
    replyPool: [
      {
        arabicScript: 'آمِينَ يَا رَبَّ ٱلْعَالَمِينَ',
        labelMl: 'അല്ലാഹു ഉത്തരം നൽകട്ടെ.',
      },
    ],
  },
  {
    id: 'dua_ameen',
    category: 'duas',
    role: 'phrase',
    botCanInitiate: false,
    arabicScript: 'آمِينَ يَا رَبَّ ٱلْعَالَمِينَ',
    labelMl: 'ആമീൻ യാ റബ്ബൽ ആലമീൻ',
    meaningMl: 'സർവ്വലോക പരിപാലകനായ അല്ലാഹുവേ, ഉത്തരം നൽകണേ.',
    showInPostComments: true,
    showInStudyGroup: true,
    replyPool: [
      {
        arabicScript: 'تَقَبَّلَ ٱللّٰهُ مِنَّا وَمِنْكُمْ',
        labelMl: 'നമ്മിൽ നിന്നും നിങ്ങളിൽ നിന്നും അല്ലാഹു സ്വീകരിക്കട്ടെ.',
      },
    ],
  },
  {
    id: 'dua_jazakallah_q',
    category: 'duas',
    role: 'opener',
    botCanInitiate: false,
    arabicScript: 'جَزَاكَ ٱللّٰهُ خَيْرًا / جَزَاكُمُ ٱللّٰهُ خَيْرًا',
    labelMl: 'ജസാക്കല്ലാഹു ഖൈറൻ',
    meaningMl: 'അല്ലാഹു നിങ്ങൾക്ക് നല്ല പ്രതിഫലം നൽകട്ടെ.',
    suggestedUserReplyIds: ['dua_waiyyakum_a', 'dua_khair_barakah_reply'],
    showInPostComments: true,
    showInStudyGroup: true,
    replyPool: [
      {
        arabicScript: 'وَإِيَّاكُمْ, بَارَكَ ٱللّٰهُ فِيكَ',
        labelMl: 'നിങ്ങൾക്കും അപ്രകാരമാകട്ടെ; അല്ലാഹു നിങ്ങളിൽ അനുഗ്രഹം ചൊരിയട്ടെ.',
      },
    ],
  },
  {
    id: 'dua_waiyyakum_a',
    category: 'duas',
    role: 'reply',
    botCanInitiate: false,
    arabicScript: 'وَإِيَّاكُمْ, بَارَكَ ٱللّٰهُ فِيكَ',
    labelMl: 'വ ഇയ്യാക്കും, ബാറക്കല്ലാഹു ഫീക്ക',
    meaningMl: 'നിങ്ങൾക്കും അപ്രകാരമാകട്ടെ; അല്ലാഹു നിങ്ങളിൽ അനുഗ്രഹം ചൊരിയട്ടെ.',
    showInPostComments: true,
    showInStudyGroup: true,
    replyPool: [
      {
        arabicScript: 'آمِينَ يَا رَبَّ ٱلْعَالَمِينَ',
        labelMl: 'സർവ്വലോക പരിപാലകനായ അല്ലാഹുവേ, ഉത്തരം നൽകണേ.',
      },
    ],
  },
  {
    id: 'dua_taqabbalallah',
    category: 'duas',
    role: 'phrase',
    botCanInitiate: false,
    arabicScript: 'تَقَبَّلَ ٱللّٰهُ مِنَّا وَمِنْكُمْ',
    labelMl: 'തഖബ്ബലല്ലാഹു മിന്നാ വമിൻക്കും',
    meaningMl: 'നമ്മിൽ നിന്നും നിങ്ങളിൽ നിന്നും അല്ലാഹു സ്വീകരിക്കട്ടെ.',
    showInPostComments: true,
    showInStudyGroup: true,
    replyPool: [
      {
        arabicScript: 'آمِينَ يَا رَبَّ ٱلْعَالَمِينَ',
        labelMl: 'ആമീൻ! അല്ലാഹു നമ്മുടെ സൽകർമ്മങ്ങൾ സ്വീകരിക്കട്ടെ.',
      },
    ],
  },
  {
    id: 'dua_afiyah',
    category: 'duas',
    role: 'phrase',
    botCanInitiate: false,
    arabicScript: 'اللَّهُ يُعْطِيكَ الْعَافِيَةَ',
    labelMl: 'അല്ലാഹു യുഅ്തീക്കൽ ആഫിയ',
    meaningMl: 'അല്ലാഹു നിങ്ങൾക്ക് ആരോഗ്യവും സൗഖ്യവും നൽകട്ടെ.',
    showInPostComments: true,
    showInStudyGroup: true,
    replyPool: [
      {
        arabicScript: 'آمِينَ, وَإِيَّاكُمْ',
        labelMl: 'ആമീൻ! നിങ്ങൾക്കും അല്ലാഹു ആരോഗ്യവും സൗഖ്യവും നൽകട്ടെ.',
      },
    ],
  },
  // ==================== 10. GROUP CHAT SUGGESTIONS ====================
  {
    id: 'grp_salam_all',
    category: 'group_chat',
    role: 'opener',
    botCanInitiate: false,
    arabicScript: 'السَّلَامُ عَلَيْكُمْ وَرَحْمَةُ ٱللّٰهِ',
    labelMl: 'ഗ്രൂപ്പിലെ എല്ലാവർക്കും അസ്സലാമു അലൈക്കും! സുഖമല്ലേ?',
    suggestedUserReplyIds: ['greet_salam_a', 'grp_alhamdulillah_all'],
    showInStudyGroup: true,
    replyPool: [
      {
        arabicScript: 'وَعَلَيْكُمُ ٱلسَّلَامُ',
        labelMl: 'വഅലൈക്കുമുസ്സലാം! എല്ലാവർക്കും സുഖം അൽഹംദുലില്ലാഹ്.',
      },
    ],
  },
  {
    id: 'grp_alhamdulillah_all',
    category: 'group_chat',
    role: 'reply',
    botCanInitiate: false,
    arabicScript: 'ٱلْحَمْدُ لِلّٰهِ',
    labelMl: 'അൽഹംദുലില്ലാഹ്, എല്ലാം നല്ലപോലെ പോകുന്നു!',
    showInStudyGroup: true,
    replyPool: [
      {
        arabicScript: 'مَا شَاءَ ٱللّٰهُ',
        labelMl: 'മാഷാ അല്ലാഹ്! സന്തോഷം.',
      },
    ],
  },
  {
    id: 'grp_today_lesson_check',
    category: 'group_chat',
    role: 'opener',
    botCanInitiate: false,
    arabicScript: '',
    labelMl: 'ഇന്നത്തെ പാഠം ആരൊക്കെ പൂർത്തിയാക്കി? എത്ര സ്കോർ കിട്ടി?',
    suggestedUserReplyIds: ['grp_done_today', 'grp_studying_now'],
    showInStudyGroup: true,
    replyPool: [
      {
        arabicScript: 'ٱلْحَمْدُ لِلّٰهِ',
        labelMl: 'ഞാൻ ഇന്നത്തെ പാഠം 100% സ്കോറോടെ പൂർത്തിയാക്കി!',
      },
    ],
  },
  {
    id: 'grp_done_today',
    category: 'group_chat',
    role: 'reply',
    botCanInitiate: false,
    arabicScript: 'ٱلْحَمْدُ لِلّٰهِ',
    labelMl: 'ഞാൻ ഇന്നത്തെ പാഠം പൂർത്തിയാക്കി! അടുത്തത് ഉടനെ തുടങ്ങാം.',
    showInStudyGroup: true,
    replyPool: [
      {
        arabicScript: 'مَا شَاءَ ٱللّٰهُ',
        labelMl: 'മാഷാ അല്ലാഹ്! മികച്ച മുന്നേറ്റം.',
      },
    ],
  },
  {
    id: 'grp_studying_now',
    category: 'group_chat',
    role: 'reply',
    botCanInitiate: false,
    arabicScript: 'إِنْ شَاءَ ٱللّٰهُ',
    labelMl: 'ഇപ്പോൾ പഠിച്ചുകൊണ്ടിരിക്കുകയാണ്, ഉടൻ പൂർത്തിയാക്കാം!',
    showInStudyGroup: true,
    replyPool: [
      {
        arabicScript: 'بَارَكَ ٱللّٰهُ فِيكَ',
        labelMl: 'എല്ലാ ആശംസകളും! നന്നായി പഠിക്കൂ.',
      },
    ],
  },
  {
    id: 'grp_quiz_together',
    category: 'group_chat',
    role: 'opener',
    botCanInitiate: false,
    arabicScript: '',
    labelMl: 'നമുക്കൊരുമിച്ച് ഗ്രൂപ്പ് ക്വിസ് റിവിഷൻ തുടങ്ങിയാലോ?',
    suggestedUserReplyIds: ['grp_count_me_in', 'grp_later_inshallah'],
    showInStudyGroup: true,
    replyPool: [
      {
        arabicScript: 'إِنْ شَاءَ ٱللّٰهُ',
        labelMl: 'തീർച്ചയായും! ഞാനും തയ്യാറാണ്.',
      },
    ],
  },
  {
    id: 'grp_count_me_in',
    category: 'group_chat',
    role: 'reply',
    botCanInitiate: false,
    arabicScript: 'إِنْ شَاءَ ٱللّٰهُ',
    labelMl: 'തീർച്ചയായും! ഞാനും കൂടെയുണ്ട്, തുടങ്ങാം!',
    showInStudyGroup: true,
    replyPool: [
      {
        arabicScript: 'بَارَكَ ٱللّٰهُ فِيكُمْ',
        labelMl: 'അടിപൊളി ടീം സ്പിരിറ്റ്!',
      },
    ],
  },
  {
    id: 'grp_later_inshallah',
    category: 'group_chat',
    role: 'reply',
    botCanInitiate: false,
    arabicScript: 'إِنْ شَاءَ ٱللّٰهُ',
    labelMl: 'കുറച്ച് കഴിഞ്ഞ് വരാം ഇൻഷാ അല്ലാഹ്.',
    showInStudyGroup: true,
    replyPool: [
      {
        arabicScript: '',
        labelMl: 'ശരി, സൗകര്യം പോലെ വരൂ!',
      },
    ],
  },
  {
    id: 'grp_voted_poll',
    category: 'group_chat',
    role: 'reply',
    botCanInitiate: false,
    arabicScript: '',
    labelMl: 'പോളിന് വോട്ട് ചെയ്തു ✓ നല്ലൊരു നിർദ്ദേശം!',
    showInStudyGroup: true,
    replyPool: [
      {
        arabicScript: 'جَزَاكَ ٱللّٰهُ خَيْرًا',
        labelMl: 'വോട്ട് ചെയ്തതിന് നന്ദി!',
      },
    ],
  },
  {
    id: 'grp_team_mubarak',
    category: 'group_chat',
    role: 'phrase',
    botCanInitiate: false,
    arabicScript: 'مَا شَاءَ ٱللّٰهُ تَبَارَكَ ٱللّٰهُ',
    labelMl: 'നമ്മുടെ ഗ്രൂപ്പിന് മികച്ച മുന്നേറ്റം! എല്ലാവർക്കും അഭിനന്ദനങ്ങൾ!',
    showInStudyGroup: true,
    replyPool: [
      {
        arabicScript: 'ٱلْحَمْدُ لِلّٰهِ',
        labelMl: 'എല്ലാവരുടെയും സഹകരണം കൊണ്ടാണ് ഈ വിജയം!',
      },
    ],
  },
  {
    id: 'grp_doubt_hint_reply',
    category: 'group_chat',
    role: 'reply',
    botCanInitiate: false,
    arabicScript: '',
    labelMl: 'നല്ല സംശയം! പാഠത്തിലെ പ്രധാന ആശയം ഒരിക്കൽ കൂടി നോക്കൂ, ഉത്തരം എളുപ്പം കിട്ടും.',
    showInStudyGroup: true,
    replyPool: [
      {
        arabicScript: 'جَزَاكَ ٱللّٰهُ خَيْرًا',
        labelMl: 'സഹായത്തിന് വളരെ നന്ദി!',
      },
    ],
  },
  {
    id: 'grp_joined_happy',
    category: 'group_chat',
    role: 'reply',
    botCanInitiate: false,
    arabicScript: 'جَزَاكَ ٱللّٰهُ خَيْرًا',
    labelMl: 'ക്ഷണത്തിന് നന്ദി! ഞാനും ഇപ്പോൾ ചേർന്നു / ഫോളോ ചെയ്തു ✓',
    showInStudyGroup: true,
    replyPool: [
      {
        arabicScript: 'أَهْلًا وَسَهْلًا',
        labelMl: 'സ്വാഗതം! ഒരുമിച്ച് പഠിച്ചു മുന്നേറാം.',
      },
    ],
  },
  // ==================== POLL DISCUSSION CHIPS ====================
  {
    id: 'poll_choice_a',
    category: 'poll_discussion',
    role: 'reply',
    botCanInitiate: false,
    arabicScript: 'بِإِذْنِ ٱللّٰهِ',
    labelMl: 'A ആയിരിക്കും ശരി',
    meaningMl: 'ഓപ്ഷൻ A ശരിയാകാനാണ് സാധ്യത',
    showInStudyGroup: true,
    showInPostComments: true,
    replyPool: [
      {
        arabicScript: 'مَا شَاءَ ٱللّٰهُ',
        labelMl: 'നല്ല നിരീക്ഷണം! നമുക്ക് ഒരുമിച്ച് പരിശോധിക്കാം.',
      },
    ],
  },
  {
    id: 'poll_choice_b',
    category: 'poll_discussion',
    role: 'reply',
    botCanInitiate: false,
    arabicScript: 'وَٱللّٰهُ أَعْلَمُ',
    labelMl: 'B ആയിരിക്കും ശരി',
    meaningMl: 'ഓപ്ഷൻ B ആണ് കൂടുതൽ യോജിക്കുന്നത്',
    showInStudyGroup: true,
    showInPostComments: true,
    replyPool: [
      {
        arabicScript: 'جَزَاكَ ٱللّٰهُ خَيْرًا',
        labelMl: 'മികച്ച അഭിപ്രായം! ബാക്കി കൂട്ടുകാരുടെ വോട്ടും നോക്കാം.',
      },
    ],
  },
  {
    id: 'poll_choice_c',
    category: 'poll_discussion',
    role: 'reply',
    botCanInitiate: false,
    arabicScript: 'بِتَوْفِيقِ ٱللّٰهِ',
    labelMl: 'C ആയിരിക്കും ശരി',
    meaningMl: 'ഓപ്ഷൻ C ശരിയാണെന്ന് തോന്നുന്നു',
    showInStudyGroup: true,
    showInPostComments: true,
    replyPool: [
      {
        arabicScript: 'بَارَكَ ٱللّٰهُ فِيكَ',
        labelMl: 'നല്ല ഉത്തരം! പാഠഭാഗത്ത് നിന്ന് ഒരിക്കൽ കൂടി ഉറപ്പിക്കാം.',
      },
    ],
  },
  {
    id: 'poll_choice_d',
    category: 'poll_discussion',
    role: 'reply',
    botCanInitiate: false,
    arabicScript: 'بِإِذْنِ ٱللّٰهِ',
    labelMl: 'D ആയിരിക്കും ശരി',
    meaningMl: 'ഓപ്ഷൻ D ആകാനാണ് കൂടുതൽ സാധ്യത',
    showInStudyGroup: true,
    showInPostComments: true,
    replyPool: [
      {
        arabicScript: 'ٱلْحَمْدُ لِلّٰهِ',
        labelMl: 'ഉത്തരം പങ്കുവെച്ചതിന് നന്ദി!',
      },
    ],
  },
  {
    id: 'poll_good_question',
    category: 'poll_discussion',
    role: 'phrase',
    botCanInitiate: false,
    arabicScript: 'جَزَاكَ ٱللّٰهُ خَيْرًا',
    labelMl: 'നല്ല ചോദ്യം!',
    meaningMl: 'വളരെ ചിന്തിപ്പിക്കുന്ന പോൾ ചോദ്യം!',
    showInStudyGroup: true,
    showInPostComments: true,
    replyPool: [
      {
        arabicScript: 'وَإِيَّاكُمْ',
        labelMl: 'സന്തോഷം! എല്ലാവരും വോട്ട് ചെയ്ത് ചർച്ചയിൽ പങ്കെടുക്കൂ.',
      },
    ],
  },
];

/**
 * Legacy preset ID mapping so any old stored messages continue to resolve cleanly.
 */
const LEGACY_PRESET_MAP: Record<string, string> = {
  salam: 'greet_salam_q',
  salam_full: 'greet_salam_q',
  jummah_salam: 'greet_salam_q',
  dua_request: 'dua_include_me_q',
  salawat_reminder: 'dua_ameen',
  study_together: 'greet_how_are_you_q',
  match_invite: 'challenge_ready_q',
  mubarak: 'comm_congrats_q',
  jazakallah: 'dua_jazakallah_q',
};

export function findCuratedQuickMessage(presetId?: string): CuratedQuickMessageItemDef {
  if (!presetId) return CURATED_QUICK_MESSAGES[0];
  const resolvedId = LEGACY_PRESET_MAP[presetId] || presetId;
  return CURATED_QUICK_MESSAGES.find((m) => m.id === resolvedId) || CURATED_QUICK_MESSAGES[0];
}

/**
 * Returns ONLY valid openers that a bot is allowed to send FIRST when initiating a conversation.
 * Strictly filters out every reply (e.g. NEVER "Wa Alaikum Assalam" first!) and honors
 * time-of-day windows for Good Morning / Good Night.
 */
export function getValidBotInitiationPool(nowDate = new Date()): CuratedQuickMessageItemDef[] {
  const hour = nowDate.getHours();
  return CURATED_QUICK_MESSAGES.filter((item) => {
    if (!item.botCanInitiate) return false;
    if (item.botTimeWindow === 'morning') return hour >= 5 && hour < 12;
    if (item.botTimeWindow === 'night') return hour >= 20 || hour < 4;
    return true;
  });
}

/**
 * Picks a natural, etiquette-correct opener for a bot initiating a chat.
 * Weighted slightly toward authentic Islamic Salam first (~35% chance) so greetings feel genuinely warm!
 */
export function pickBotInitiationMessage(presetIndex?: number): CuratedQuickMessageItemDef {
  const pool = getValidBotInitiationPool();
  if (pool.length === 0) return CURATED_QUICK_MESSAGES[0];
  if (typeof presetIndex === 'number') {
    return pool[Math.abs(presetIndex) % pool.length];
  }
  if (Math.random() < 0.35) {
    return findCuratedQuickMessage('greet_salam_q');
  }
  return pool[Math.floor(Math.random() * pool.length)];
}

/**
 * Picks a natural 2–3 message conversational burst for a bot initiating a chat
 * (e.g. Salam -> "How are you?" -> optional study check-in), strictly using valid openers!
 */
export function pickBotMultiMessageBurst(seedIndex?: number): CuratedQuickMessageItemDef[] {
  const salam = findCuratedQuickMessage('greet_salam_q');
  const howAreYou = findCuratedQuickMessage('greet_how_are_you_q');
  const pool = getValidBotInitiationPool().filter(
    (item) => item.id !== 'greet_salam_q' && item.id !== 'greet_how_are_you_q'
  );
  const pickFollowup = (offset: number) => {
    if (pool.length === 0) return howAreYou;
    const idx =
      typeof seedIndex === 'number'
        ? Math.abs(seedIndex + offset) % pool.length
        : Math.floor(Math.random() * pool.length);
    return pool[idx];
  };

  const roll = typeof seedIndex === 'number' ? (seedIndex % 10) / 10 : Math.random();
  if (roll < 0.45) {
    // 2 messages: Salam + How are you?
    return [salam, howAreYou];
  }
  if (roll < 0.8) {
    // 3 messages: Salam + How are you? + friendly study/dua follow-up
    return [salam, howAreYou, pickFollowup(2)];
  }
  // 2 messages: Salam + direct topic opener
  return [salam, pickFollowup(1)];
}

const ACTION_CONTEXT_REPLY_IDS: Record<string, string[]> = {
  action_doubt: ['grp_doubt_hint_reply', 'dua_jazakallah_q', 'grp_studying_now'],
  action_quiz_question: ['grp_doubt_hint_reply', 'grp_count_me_in', 'dua_jazakallah_q'],
  action_clan_invite: ['grp_joined_happy', 'grp_count_me_in', 'grp_later_inshallah'],
  action_group_link: ['grp_joined_happy', 'grp_count_me_in', 'dua_jazakallah_q'],
  action_channel_follow: ['grp_joined_happy', 'dua_jazakallah_q', 'grp_team_mubarak'],
  action_page_follow: ['grp_joined_happy', 'dua_jazakallah_q', 'grp_team_mubarak'],
  action_page_like: ['grp_joined_happy', 'dua_jazakallah_q', 'grp_team_mubarak'],
  action_page_share: ['grp_joined_happy', 'dua_jazakallah_q'],
  action_contact_card: ['dua_jazakallah_q', 'greet_salam_q', 'grp_joined_happy'],
  action_chat_poll: ['grp_voted_poll', 'grp_count_me_in', 'dua_jazakallah_q'],
  action_payment: ['dua_jazakallah_q', 'dua_waiyyakum_a', 'grp_alhamdulillah_all'],
  action_coin_gift: ['dua_jazakallah_q', 'dua_waiyyakum_a', 'grp_alhamdulillah_all'],
  action_sticker: ['greet_salam_a', 'dua_jazakallah_q', 'grp_team_mubarak'],
};

/**
 * Given a tagged or latest incoming message's presetId (or actionKind), returns the exact
 * curated reply items to surface in the "Smart Suggested Replies" bar right above the keyboard!
 */
export function getSuggestedUserRepliesForPreset(presetId?: string): CuratedQuickMessageItemDef[] {
  if (!presetId) return [];
  const actionMapped = ACTION_CONTEXT_REPLY_IDS[presetId];
  if (actionMapped) {
    return actionMapped
      .map((id) => CURATED_QUICK_MESSAGES.find((m) => m.id === id))
      .filter((m): m is CuratedQuickMessageItemDef => Boolean(m));
  }
  const item = findCuratedQuickMessage(presetId);
  if (!item.suggestedUserReplyIds || item.suggestedUserReplyIds.length === 0) {
    // Fallback sensible replies for general messages
    return ['dua_jazakallah_q', 'grp_alhamdulillah_all', 'dua_inshallah']
      .map((id) => CURATED_QUICK_MESSAGES.find((m) => m.id === id))
      .filter((m): m is CuratedQuickMessageItemDef => Boolean(m));
  }
  return item.suggestedUserReplyIds
    .map((id) => CURATED_QUICK_MESSAGES.find((m) => m.id === id))
    .filter((m): m is CuratedQuickMessageItemDef => Boolean(m));
}

/**
 * Curated Community Post & Quiz Comment Presets (grouped cleanly for Post Comment Keyboards
 * AND used by bots commenting on user-published posts).
 */
export type PostCommentContext = 'gift' | 'quiz' | 'poll' | 'achievement' | 'general';

export interface PostCommentItem {
  id: string;
  text: string;
  arabicScript?: string;
  meaningMl?: string;
}

export interface PostCommentCategoryGroup {
  id: 'quick_comments' | 'community' | 'poll_discussion' | 'duas';
  labelMl: string;
  items: PostCommentItem[];
}

const POLL_DISCUSSION_COMMENT_ITEMS: PostCommentItem[] = [
  { id: 'poll_cmt_a', text: 'A ആയിരിക്കും ശരി' },
  { id: 'poll_cmt_b', text: 'B ആയിരിക്കും ശരി' },
  { id: 'poll_cmt_c', text: 'C ആയിരിക്കും ശരി' },
  { id: 'poll_cmt_d', text: 'D ആയിരിക്കും ശരി' },
  { id: 'poll_cmt_good', text: 'നല്ല ചോദ്യം!' },
];

const POST_DUA_ITEMS: PostCommentItem[] = CURATED_QUICK_MESSAGES.filter(
  (m) => m.category === 'duas' && m.showInPostComments
).map((m) => ({
  id: m.id,
  text: m.arabicScript
    ? `${m.arabicScript} (${m.meaningMl || m.labelMl})`
    : m.labelMl,
  arabicScript: m.arabicScript || undefined,
  meaningMl: m.meaningMl || m.labelMl,
}));

const GIFT_COMMENT_ITEMS: PostCommentItem[] = [
  {
    id: 'gift_c_barakah',
    text: 'മനോഹരമായ സമ്മാനം! അല്ലാഹു നിങ്ങൾക്ക് ഹൈറും ബറക്കത്തും നൽകട്ടെ.',
  },
  {
    id: 'gift_c_reward',
    text: 'വലിയ സന്തോഷം! സ്നേഹസമ്മാനത്തിന് അല്ലാഹു നല്ല പ്രതിഫലം നൽകട്ടെ.',
  },
  {
    id: 'gift_c_brotherhood',
    text: 'മാഷാ അല്ലാഹ്! ഈ സൗഹൃദവും സ്നേഹവും എപ്പോഴും നിലനിൽക്കട്ടെ.',
  },
  {
    id: 'gift_c_wish',
    text: 'വളരെ നല്ല സമ്മാനം! നിങ്ങൾക്ക് ആശംസകൾ.',
  },
  {
    id: 'gift_c_ameen',
    text: 'ആമീൻ! എല്ലാവർക്കും സന്തോഷവും സമാധാനവും ഉണ്ടാകട്ടെ.',
  },
];

const QUIZ_COMMENT_ITEMS: PostCommentItem[] = [
  { id: 'quiz_c_nice', text: 'നല്ലൊരു ക്വിസ് ചോദ്യം!' },
  { id: 'quiz_c_solved', text: 'ഞാൻ ശരിയായ ഉത്തരം കണ്ടെത്തി!' },
  { id: 'quiz_c_ask', text: 'ഈ ക്വിസിന്റെ ഉത്തരം അറിയാമോ?' },
  { id: 'quiz_c_knowledge', text: 'വളരെ ഉപകാരപ്രദമായ അറിവ് പങ്കുവെച്ചതിന് നന്ദി!' },
  { id: 'quiz_c_more', text: 'ഇനിയും ഇതുപോലുള്ള നല്ല ക്വിസുകൾ ഇടാമോ?' },
];

const ACHIEVEMENT_COMMENT_ITEMS: PostCommentItem[] = [
  { id: 'ach_c_great', text: 'വളരെ നല്ലത്! അഭിനന്ദനങ്ങൾ! മുന്നോട്ട് പോകുക.' },
  { id: 'ach_c_score', text: 'നല്ല സ്കോർ! എങ്ങനെ നേടി?' },
  { id: 'ach_c_practice', text: 'തുടർച്ചയായി പരിശീലിച്ചതിന്റെ വിജയം!' },
  { id: 'ach_c_next', text: 'അടുത്ത ലെവലിൽ വേഗം എത്താൻ ആശംസകൾ!' },
  { id: 'ach_c_proud', text: 'മാഷാ അല്ലാഹ്! വലിയ അഭിമാനം തോന്നുന്നു.' },
];

const GENERAL_COMMENT_ITEMS: PostCommentItem[] = [
  { id: 'gen_c_nice', text: 'വളരെ നല്ലത്! സന്തോഷം.' },
  { id: 'gen_c_welcome', text: 'സ്വാഗതം! എപ്പോഴും നന്മയിൽ മുന്നേറട്ടെ.' },
  { id: 'gen_c_congrats', text: 'അഭിനന്ദനങ്ങൾ! മുന്നോട്ട് പോകുക.' },
  { id: 'gen_c_thanks', text: 'നല്ല കാര്യം പങ്കുവെച്ചതിന് നന്ദി.' },
  { id: 'gen_c_dua', text: 'അല്ലാഹു അനുഗ്രഹിക്കട്ടെ.' },
];

export const POST_COMMENT_CATEGORIES: PostCommentCategoryGroup[] = [
  {
    id: 'quick_comments',
    labelMl: 'വേഗ മറുപടി',
    items: GENERAL_COMMENT_ITEMS,
  },
  {
    id: 'poll_discussion',
    labelMl: 'പോൾ ചർച്ച',
    items: POLL_DISCUSSION_COMMENT_ITEMS,
  },
  {
    id: 'community',
    labelMl: 'കമ്മ്യൂണിറ്റി & ക്വിസ്',
    items: QUIZ_COMMENT_ITEMS,
  },
  {
    id: 'duas',
    labelMl: 'ദുആ & ആശംസ',
    items: POST_DUA_ITEMS,
  },
];

export function detectPostCommentContext(
  post?: {
    kind?: string;
    headlineMl?: string;
    detailMl?: string;
    quizQuestion?: string;
    quizId?: string;
    pollOptions?: unknown[];
  } | null
): PostCommentContext {
  if (!post) return 'general';
  const kind = (post.kind || '').toLowerCase();
  const combined = `${post.headlineMl || ''} ${post.detailMl || ''}`.toLowerCase();

  if (kind === 'poll' || (Array.isArray(post.pollOptions) && post.pollOptions.length > 0)) {
    return 'poll';
  }
  if (kind.includes('quiz') || Boolean(post.quizQuestion) || Boolean(post.quizId)) {
    return 'quiz';
  }
  if (
    kind === 'gift' ||
    combined.includes('സമ്മാനം') ||
    combined.includes('സമ്മാന') ||
    combined.includes('ഗിഫ്റ്റ്') ||
    combined.includes('ഹദിയ') ||
    combined.includes('gift')
  ) {
    return 'gift';
  }
  if (
    kind === 'achievement' ||
    kind === 'badge' ||
    combined.includes('സ്കോർ') ||
    combined.includes('പൂർത്തിയാക്കി') ||
    combined.includes('വിജയിച്ചു') ||
    combined.includes('ബാഡ്ജ്') ||
    combined.includes('ലെവൽ') ||
    combined.includes('xp')
  ) {
    return 'achievement';
  }
  return 'general';
}

export function getPostCommentContextLabelMl(context: PostCommentContext): string {
  switch (context) {
    case 'gift':
      return '🎁 സമ്മാന പോസ്റ്റിന് അനുയോജ്യമായ കമന്റുകൾ';
    case 'poll':
      return '📊 പോൾ ചർച്ചയും വോട്ടെടുപ്പ് മറുപടികളും';
    case 'quiz':
      return '🧠 ക്വിസ് പോസ്റ്റിന് അനുയോജ്യമായ കമന്റുകൾ';
    case 'achievement':
      return '🏆 നേട്ട പോസ്റ്റിന് അനുയോജ്യമായ കമന്റുകൾ';
    default:
      return '💬 പോസ്റ്റിന് അനുയോജ്യമായ കമന്റുകൾ & ദുആ';
  }
}

export function getPostCommentCategoriesForContext(
  context: PostCommentContext
): PostCommentCategoryGroup[] {
  if (context === 'gift') {
    return [
      { id: 'quick_comments', labelMl: 'സമ്മാന ആശംസ', items: GIFT_COMMENT_ITEMS },
      { id: 'duas', labelMl: 'ദുആ & നന്ദി', items: POST_DUA_ITEMS },
    ];
  }
  if (context === 'poll') {
    return [
      { id: 'poll_discussion', labelMl: 'പോൾ ചർച്ച', items: POLL_DISCUSSION_COMMENT_ITEMS },
      { id: 'community', labelMl: 'ക്വിസ് ചർച്ച', items: QUIZ_COMMENT_ITEMS },
      { id: 'quick_comments', labelMl: 'അഭിനന്ദനം', items: GENERAL_COMMENT_ITEMS },
      { id: 'duas', labelMl: 'ദുആ & ആശംസ', items: POST_DUA_ITEMS },
    ];
  }
  if (context === 'quiz') {
    return [
      { id: 'poll_discussion', labelMl: 'പോൾ ചർച്ച', items: POLL_DISCUSSION_COMMENT_ITEMS },
      { id: 'community', labelMl: 'ക്വിസ് മറുപടി', items: QUIZ_COMMENT_ITEMS },
      { id: 'quick_comments', labelMl: 'അഭിനന്ദനം', items: GENERAL_COMMENT_ITEMS },
      { id: 'duas', labelMl: 'ദുആ & ആശംസ', items: POST_DUA_ITEMS },
    ];
  }
  if (context === 'achievement') {
    return [
      { id: 'quick_comments', labelMl: 'അഭിനന്ദനം', items: ACHIEVEMENT_COMMENT_ITEMS },
      { id: 'duas', labelMl: 'ദുആ & ആശംസ', items: POST_DUA_ITEMS },
    ];
  }
  return [
    { id: 'quick_comments', labelMl: 'വേഗ മറുപടി', items: GENERAL_COMMENT_ITEMS },
    { id: 'poll_discussion', labelMl: 'പോൾ ചർച്ച', items: POLL_DISCUSSION_COMMENT_ITEMS },
    { id: 'duas', labelMl: 'ദുആ & ആശംസ', items: POST_DUA_ITEMS },
  ];
}

const CONTEXTUAL_BOT_POST_COMMENTS: Record<PostCommentContext, string[]> = {
  gift: [
    'مَا شَاءَ ٱللّٰهُ — മനോഹരമായ സമ്മാനം! അല്ലാഹു നിങ്ങൾക്ക് ഹൈറും ബറക്കത്തും നൽകട്ടെ.',
    'വലിയ സന്തോഷം! സ്നേഹസമ്മാനത്തിന് അല്ലാഹു നല്ല പ്രതിഫലം നൽകട്ടെ.',
    'جَزَاكَ ٱللّٰهُ خَيْرًا — ഈ സൗഹൃദവും സ്നേഹവും എപ്പോഴും നിലനിൽക്കട്ടെ.',
    'بَارَكَ ٱللّٰهُ فِيكَ — വളരെ നല്ല സമ്മാനം! ആശംസകൾ.',
    'تَقَبَّلَ ٱللّٰهُ مِنَّا وَمِنْكُمْ — സന്തോഷവും സമാധാനവും ഉണ്ടാകട്ടെ.',
  ],
  poll: [
    'നല്ല ചോദ്യം! എല്ലാവരും വോട്ട് ചെയ്ത് പങ്കെടുക്കൂ.',
    'مَا شَاءَ ٱللّٰهُ — മികച്ച പോൾ! ഞാൻ എന്റെ വോട്ട് രേഖപ്പെടുത്തി.',
    'جَزَاكَ ٱللّٰهُ خَيْرًا — പാഠഭാഗം വീണ്ടും ഓർക്കാൻ സഹായിക്കുന്ന ചോദ്യം.',
  ],
  quiz: [
    'നല്ലൊരു ക്വിസ് ചോദ്യം! വളരെ ഉപകാരപ്രദമായ അറിവ്.',
    'مَا شَاءَ ٱللّٰهُ — നല്ല അറിവ് പങ്കുവെച്ചതിന് നന്ദി!',
    'جَزَاكَ ٱللّٰهُ خَيْرًا — ഇനിയും ഇതുപോലുള്ള ക്വിസുകൾ ഇടാമോ?',
    'വളരെ നല്ല ക്വിസ്! ഞാൻ ഉത്തരം കണ്ടെത്തി.',
  ],
  achievement: [
    'مَا شَاءَ ٱللّٰهُ — എത്ര മനോഹരം! അഭിനന്ദനങ്ങൾ! മുന്നോട്ട് പോകുക.',
    'നല്ല സ്കോർ! എങ്ങനെ നേടി?',
    'ٱلْحَمْدُ لِلّٰهِ — തുടർച്ചയായി പരിശീലിച്ചതിന്റെ വിജയം!',
    'അഭിനന്ദനങ്ങൾ! അടുത്ത ലെവലിൽ വേഗം എത്താൻ ആശംസകൾ.',
    'بَارَكَ ٱللّٰهُ فِيكَ — വലിയ അഭിമാനം തോന്നുന്നു!',
  ],
  general: [
    'مَا شَاءَ ٱللّٰهُ — വളരെ നല്ലത്! സന്തോഷം.',
    'جَزَاكَ ٱللّٰهُ خَيْرًا — നല്ല കാര്യം പങ്കുവെച്ചതിന് നന്ദി.',
    'تَقَبَّلَ ٱللّٰهُ مِنَّا وَمِنْكُمْ — അല്ലാഹു അനുഗ്രഹിക്കട്ടെ.',
    'അഭിനന്ദനങ്ങൾ! എപ്പോഴും നന്മയിൽ മുന്നേറട്ടെ.',
  ],
};

export function pickBotCommentForPostContext(
  context: PostCommentContext,
  seed?: number
): string {
  const pool = CONTEXTUAL_BOT_POST_COMMENTS[context] || CONTEXTUAL_BOT_POST_COMMENTS.general;
  if (typeof seed === 'number') {
    return pool[Math.abs(seed) % pool.length];
  }
  return pool[Math.floor(Math.random() * pool.length)];
}

/** Flat preset list used by legacy callers */
export const WALL_PRESET_DUA_REPLIES_V2: string[] = [
  ...CONTEXTUAL_BOT_POST_COMMENTS.general,
  ...CONTEXTUAL_BOT_POST_COMMENTS.achievement,
];
