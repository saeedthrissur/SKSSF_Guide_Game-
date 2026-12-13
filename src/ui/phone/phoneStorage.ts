/**
 * LocalStorage Persistence for the Player's Personal In-Game Smartphone OS
 * Manages:
 *  - Separated Gallery Albums ("ക്യാമറ" Camera & "ചാറ്റ്" Chat)
 *  - 3D-Audio-Only Sound Recordings
 *  - 100% Free Booked Tickets (Bus / Train / Flight)
 *  - 4-Season Weather Preference (Monsoon / Winter / Summer / Spring)
 *  - Alarms & Unified Peer Chat / Sighting Threads
 */

import type {
  FreeDigitalTicket,
  PhoneAlarmItem,
  PhoneCalendarTaskItem,
  PhoneChatMessage,
  PhoneChatThread,
  PhoneGalleryItem,
  WeatherSeason,
  WorldAudioRecording,
} from './phoneTypes';

const KEYS = {
  GALLERY: 'skssf_phone_gallery_v1',
  RECORDINGS: 'skssf_phone_world_audio_v1',
  TICKETS: 'skssf_phone_free_tickets_v1',
  WEATHER: 'skssf_phone_weather_season_v1',
  ALARMS: 'skssf_phone_alarms_v1',
  CALENDAR_TASKS: 'skssf_phone_calendar_tasks_v1',
  PEER_THREADS: 'skssf_phone_peer_threads_v1',
  MESSAGES: 'skssf_phone_messages_v1',
} as const;

function safeReadJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWriteJson(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota errors gracefully; trim gallery if needed
  }
}

/* ==================== 4-SEASON WEATHER ==================== */

export function loadWeatherSeason(): WeatherSeason {
  try {
    const raw = window.localStorage.getItem(KEYS.WEATHER);
    if (raw === 'monsoon' || raw === 'winter' || raw === 'summer' || raw === 'spring') {
      return raw;
    }
  } catch {
    // Ignore
  }
  return 'summer';
}

export function saveWeatherSeason(season: WeatherSeason): void {
  try {
    window.localStorage.setItem(KEYS.WEATHER, season);
  } catch {
    // Ignore
  }
}

/* ==================== GALLERY ("ക്യാമറ" & "ചാറ്റ്") ==================== */

export function loadPhoneGallery(): PhoneGalleryItem[] {
  return safeReadJson<PhoneGalleryItem[]>(KEYS.GALLERY, []);
}

export function addGalleryItem(item: PhoneGalleryItem): PhoneGalleryItem[] {
  const existing = loadPhoneGallery();
  // Keep latest 36 items to avoid hitting LocalStorage dataURL quota
  const next = [item, ...existing].slice(0, 36);
  safeWriteJson(KEYS.GALLERY, next);
  return next;
}

export function deleteGalleryItem(itemId: string): PhoneGalleryItem[] {
  const next = loadPhoneGallery().filter((it) => it.id !== itemId);
  safeWriteJson(KEYS.GALLERY, next);
  return next;
}

/* ==================== 3D-AUDIO-ONLY SOUND RECORDINGS ==================== */

const DEFAULT_WORLD_AUDIO: WorldAudioRecording[] = [
  {
    id: 'wa_seed_waterfall',
    titleMl: 'കുന്നുമ്മൽ വെള്ളച്ചാട്ടം — 3D ശബ്ദം',
    locationNameMl: 'കുന്നുമ്മൽ',
    ambienceKind: 'waterfall',
    durationSec: 14,
    createdAtMs: Date.now() - 86400_000,
  },
  {
    id: 'wa_seed_rain',
    titleMl: 'മലബാർ മഴത്തുള്ളി — 3D ശബ്ദം',
    locationNameMl: 'താഴത്തങ്ങാടി',
    ambienceKind: 'rain',
    durationSec: 18,
    createdAtMs: Date.now() - 43200_000,
  },
];

export function loadWorldAudioRecordings(): WorldAudioRecording[] {
  const stored = safeReadJson<WorldAudioRecording[] | null>(KEYS.RECORDINGS, null);
  if (!stored) {
    safeWriteJson(KEYS.RECORDINGS, DEFAULT_WORLD_AUDIO);
    return DEFAULT_WORLD_AUDIO;
  }
  return stored;
}

export function saveWorldAudioRecording(rec: WorldAudioRecording): WorldAudioRecording[] {
  const existing = loadWorldAudioRecordings();
  const next = [rec, ...existing].slice(0, 24);
  safeWriteJson(KEYS.RECORDINGS, next);
  return next;
}

export function deleteWorldAudioRecording(id: string): WorldAudioRecording[] {
  const next = loadWorldAudioRecordings().filter((r) => r.id !== id);
  safeWriteJson(KEYS.RECORDINGS, next);
  return next;
}

/* ==================== 100% FREE TICKETS ==================== */

export function loadFreeTickets(): FreeDigitalTicket[] {
  return safeReadJson<FreeDigitalTicket[]>(KEYS.TICKETS, []);
}

export function bookFreeTicket(ticket: FreeDigitalTicket): FreeDigitalTicket[] {
  const existing = loadFreeTickets();
  const next = [ticket, ...existing].slice(0, 20);
  safeWriteJson(KEYS.TICKETS, next);
  return next;
}

export function cancelFreeTicket(id: string): FreeDigitalTicket[] {
  const next = loadFreeTickets().filter((t) => t.id !== id);
  safeWriteJson(KEYS.TICKETS, next);
  return next;
}

/* ==================== ALARMS ==================== */

const DEFAULT_ALARMS: PhoneAlarmItem[] = [
  { id: 'al_fajr', timeHHMM: '05:15', labelMl: 'സുബ്ഹി പഠന സമയം', enabled: true },
  { id: 'al_study', timeHHMM: '19:30', labelMl: 'പഠന കൂട്ടായ്മ റിവിഷൻ', enabled: true },
];

export function loadPhoneAlarms(): PhoneAlarmItem[] {
  const stored = safeReadJson<PhoneAlarmItem[] | null>(KEYS.ALARMS, null);
  if (!stored) {
    safeWriteJson(KEYS.ALARMS, DEFAULT_ALARMS);
    return DEFAULT_ALARMS;
  }
  return stored;
}

export function savePhoneAlarms(alarms: PhoneAlarmItem[]): void {
  safeWriteJson(KEYS.ALARMS, alarms);
}

/* ==================== CALENDAR TASKS (ടാസ്ക്കുകൾ) ==================== */

const DEFAULT_CALENDAR_TASKS: PhoneCalendarTaskItem[] = [
  {
    id: 'task_seed_1',
    titleMl: 'അൽബിർ പൂന്തോട്ടം സന്ദർശിക്കുക',
    dueDateIso: '2026-02-19',
    completed: false,
    createdAtMs: Date.now() - 86400_000,
  },
  {
    id: 'task_seed_2',
    titleMl: 'മഹല്ല് വായനശാല & മസ്ജിദ് റോഡ് യാത്ര',
    dueDateIso: '2026-02-20',
    completed: false,
    createdAtMs: Date.now() - 43200_000,
  },
  {
    id: 'task_seed_3',
    titleMl: 'എയർപോർട്ട് & തുറമുഖ പ്രദേശം കാണുക',
    dueDateIso: '2026-02-21',
    completed: false,
    createdAtMs: Date.now() - 21600_000,
  },
];

export function loadCalendarTasks(): PhoneCalendarTaskItem[] {
  const stored = safeReadJson<PhoneCalendarTaskItem[] | null>(KEYS.CALENDAR_TASKS, null);
  if (!stored) {
    safeWriteJson(KEYS.CALENDAR_TASKS, DEFAULT_CALENDAR_TASKS);
    return DEFAULT_CALENDAR_TASKS;
  }
  return stored;
}

export function saveCalendarTasks(tasks: PhoneCalendarTaskItem[]): void {
  safeWriteJson(KEYS.CALENDAR_TASKS, tasks);
}

/* ==================== PEER CHATS & MESSAGES ==================== */

const DEFAULT_PEER_THREADS: PhoneChatThread[] = [
  {
    id: 'peer_salman',
    kind: 'peer',
    titleMl: 'സൽമാൻ മലബാർ',
    subtitleMl: 'KL-11-SK-1420 · സഹചാരി വാൻ',
    unreadCount: 1,
    peerPlate: 'KL-11-SK-1420',
    peerVehicleMl: 'സഹചാരി വാൻ',
    isFriend: false,
  },
  {
    id: 'peer_rashid',
    kind: 'peer',
    titleMl: 'റാഷിദ് പൊന്മല',
    subtitleMl: 'KL-10-SM-2088 · മലബാർ കാർ',
    unreadCount: 1,
    peerPlate: 'KL-10-SM-2088',
    peerVehicleMl: 'മലബാർ കാർ',
    isFriend: true,
  },
  {
    id: 'peer_irfan',
    kind: 'peer',
    titleMl: 'ഇർഫാൻ കുന്നുമ്മൽ',
    subtitleMl: 'KL-57-AB-4410 · ലോക്കൽ ബസ്',
    unreadCount: 0,
    peerPlate: 'KL-57-AB-4410',
    peerVehicleMl: 'ലോക്കൽ ബസ്',
    isFriend: true,
  },
];

function createSeedMessages(): Record<string, PhoneChatMessage[]> {
  const now = Date.now();
  return {
    peer_salman: [
      {
        id: 'msg_seed_salman_1',
        threadId: 'peer_salman',
        senderId: 'peer_salman',
        senderNameMl: 'സൽമാൻ മലബാർ',
        isMe: false,
        textMl: 'اَلسَّلَامُ عَلَيْكُمْ! നിങ്ങളെ ഞാൻ താഴത്തങ്ങാടി റോഡിൽ കണ്ടിരുന്നു. സൗഹൃദ അഭ്യർത്ഥന സ്വീകരിക്കാമോ?',
        timestampMs: now - 420_000,
        friendRequestPending: true,
        friendRequestAccepted: false,
      },
      {
        id: 'msg_seed_salman_loc',
        threadId: 'peer_salman',
        senderId: 'peer_salman',
        senderNameMl: 'സൽമാൻ മലബാർ',
        isMe: false,
        textMl: 'ഞാൻ ഇപ്പോൾ അൽബിർ പ്രീ-സ്കൂൾ പരിസരത്തുണ്ട്.',
        timestampMs: now - 360_000,
        sharedLocation: {
          labelMl: 'അൽബിർ പ്രീ-സ്കൂൾ',
          x: -96,
          z: -86,
          mode: 'driving',
        },
      },
    ],
    peer_rashid: [
      {
        id: 'msg_seed_rashid_q',
        threadId: 'peer_rashid',
        senderId: 'peer_rashid',
        senderNameMl: 'റാഷിദ് പൊന്മല',
        isMe: false,
        timestampMs: now - 900_000,
        voiceNote: {
          id: 'vn_rashid_q1',
          role: 'question',
          speakerNameMl: 'റാഷിദ് പൊന്മല',
          durationSec: 6,
          transcriptArabicOrMl: 'اَلسَّلَامُ عَلَيْكُمْ وَرَحْمَةُ اللّٰهِ — നമ്മുടെ യാത്രയ്ക്ക് മുമ്പ് ചൊല്ലേണ്ട ദിക്ർ ഏതാണ്?',
          meaningMl: 'നിങ്ങൾക്ക് അല്ലാഹുവിന്റെ സമാധാനവും കാരുണ്യവും ഉണ്ടാകട്ടെ — യാത്രയ്ക്ക് മുമ്പ് ചൊല്ലേണ്ട ദിക്ർ ഏതാണ്?',
        },
      },
      {
        id: 'msg_seed_rashid_a',
        threadId: 'peer_rashid',
        senderId: 'peer_rashid',
        senderNameMl: 'മുഹമ്മദ് അമീൻ (പഠന കൂട്ടായ്മ)',
        isMe: false,
        timestampMs: now - 840_000,
        voiceNote: {
          id: 'vn_rashid_a1',
          role: 'answer',
          speakerNameMl: 'മുഹമ്മദ് അമീൻ',
          durationSec: 8,
          transcriptArabicOrMl:
            'بِسْمِ اللّٰهِ ، سُبْحَانَ الَّذِي سَخَّرَ لَنَا هٰذَا وَمَا كُنَّا لَهُ مُقْرِنِينَ',
          meaningMl:
            'അല്ലാഹുവിന്റെ നാമത്തിൽ! ഞങ്ങൾക്ക് ഈ വാഹനത്തെ കീഴ്പ്പെടുത്തി തന്നവൻ എത്ര പരിശുദ്ധൻ! ഞങ്ങൾക്ക് അതിന് കഴിവുണ്ടായിരുന്നില്ല.',
        },
      },
    ],
    peer_irfan: [
      {
        id: 'msg_seed_irfan_1',
        threadId: 'peer_irfan',
        senderId: 'peer_irfan',
        senderNameMl: 'ഇർഫാൻ കുന്നുമ്മൽ',
        isMe: false,
        textMl: 'കുന്നുമ്മൽ വെള്ളച്ചാട്ടത്തിന്റെ ദൃശ്യം ക്യാമറയിൽ പകർത്തി അയക്കാമോ?',
        timestampMs: now - 1_800_000,
      },
    ],
  };
}

export function loadPeerThreads(): PhoneChatThread[] {
  const stored = safeReadJson<PhoneChatThread[] | null>(KEYS.PEER_THREADS, null);
  if (!stored || stored.length === 0) {
    safeWriteJson(KEYS.PEER_THREADS, DEFAULT_PEER_THREADS);
    return DEFAULT_PEER_THREADS;
  }
  return stored;
}

export function savePeerThreads(threads: PhoneChatThread[]): void {
  safeWriteJson(KEYS.PEER_THREADS, threads);
}

export function loadAllPhoneMessages(): Record<string, PhoneChatMessage[]> {
  const stored = safeReadJson<Record<string, PhoneChatMessage[]> | null>(KEYS.MESSAGES, null);
  if (!stored) {
    const seed = createSeedMessages();
    safeWriteJson(KEYS.MESSAGES, seed);
    return seed;
  }
  return stored;
}

export function saveAllPhoneMessages(map: Record<string, PhoneChatMessage[]>): void {
  safeWriteJson(KEYS.MESSAGES, map);
}

export function appendPhoneMessage(threadId: string, msg: PhoneChatMessage): Record<string, PhoneChatMessage[]> {
  const all = loadAllPhoneMessages();
  const prev = all[threadId] ?? [];
  const next = {
    ...all,
    [threadId]: [...prev, msg].slice(-60),
  };
  saveAllPhoneMessages(next);
  return next;
}
