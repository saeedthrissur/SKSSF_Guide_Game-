/**
 * Core Types for the Player's Personal In-Game Smartphone OS (Step 6)
 * Strictly Aniconic & Family-Friendly — zero human faces/figures, zero external mic/file upload.
 */

export type PhoneAppId =
  | 'home'
  | 'dialer'
  | 'contacts'
  | 'messages'
  | 'news'
  | 'wall_mirror'
  | 'chat_mirror'
  | 'camera'
  | 'gallery'
  | 'recorder'
  | 'map'
  | 'timeline'
  | 'compass'
  | 'weather'
  | 'timetable'
  | 'transport'
  | 'tickets'
  | 'certificates'
  | 'community'
  | 'calendar'
  | 'clock'
  | 'calculator';

export interface PhoneQuickToggles {
  wifi: boolean;
  mobileData: boolean;
  locationShare: boolean;
  soundEnabled: boolean;
  flashlight: boolean;
}

export interface WeatherHistoryEntry {
  id: string;
  season: WeatherSeason;
  seasonLabelMl: string;
  locationMl: string;
  hijriDateMl: string;
  gregorianDateMl: string;
  tempText: string;
  recordedAtIso: string;
}

export type WeatherSeason = 'monsoon' | 'winter' | 'summer' | 'spring';

export type GalleryAlbum = 'camera' | 'chat';

export type GalleryMediaKind = 'photo' | 'video';

export type CameraOrientation = 'portrait' | 'landscape';

export interface PhoneGalleryItem {
  id: string;
  album: GalleryAlbum;
  kind: GalleryMediaKind;
  orientation: CameraOrientation;
  /** Data URL of live 3D canvas snapshot (or poster frame for captured video clip) */
  dataUrl: string;
  /** Automatic game location caption e.g. "മലബാർ സെൻട്രൽ — ദൃശ്യം" */
  captionMl: string;
  locationNameMl: string;
  worldX: number;
  worldZ: number;
  createdAtMs: number;
  /** Optional duration in seconds for 3D captured video clips */
  durationSec?: number;
  /** Optional spotted peer vehicle info */
  spottedPeerPlate?: string;
  spottedPeerName?: string;
}

export interface WorldAudioRecording {
  id: string;
  titleMl: string;
  locationNameMl: string;
  ambienceKind: 'rain' | 'waterfall' | 'masjid' | 'river' | 'town';
  durationSec: number;
  createdAtMs: number;
}

export type FreeTicketMode = 'bus' | 'train' | 'flight';

export interface FreeDigitalTicket {
  id: string;
  mode: FreeTicketMode;
  fromMl: string;
  toMl: string;
  departureTime: string;
  seatNo: string;
  serviceNameMl: string;
  bookedAtMs: number;
  pnrCode: string;
}

export interface PhoneAlarmItem {
  id: string;
  timeHHMM: string;
  labelMl: string;
  enabled: boolean;
}

export interface PhoneCalendarTaskItem {
  id: string;
  titleMl: string;
  dueDateIso: string;
  completed: boolean;
  createdAtMs: number;
}

export interface ProgressiveVoicePayload {
  id: string;
  role: 'question' | 'answer' | 'announcement';
  speakerNameMl: string;
  durationSec: number;
  /** Full Arabic tashkeel / transliteration transcript revealed on `🎙️ -> أَ /അ` */
  transcriptArabicOrMl: string;
  /** Malayalam meaning revealed on `أَ -> അ` */
  meaningMl: string;
  /** Optional pre-loaded Gemini TTS clip key if available */
  clipId?: string;
}

export interface SharedGameFilePayload {
  id: string;
  category: 'certificate' | 'voice_note' | 'textbook' | 'world_audio';
  titleMl: string;
  subtitleMl: string;
}

export interface SharedGameLocationPayload {
  labelMl: string;
  x: number;
  z: number;
  mode?: 'walking' | 'driving' | 'transit';
}

export interface PhoneChatMessage {
  id: string;
  threadId: string;
  senderId: string;
  senderNameMl: string;
  senderRoleMl?: string;
  isMe: boolean;
  textMl?: string;
  timestampMs: number;
  media?: {
    kind: GalleryMediaKind;
    dataUrl: string;
    captionMl: string;
    locationNameMl: string;
    orientation: CameraOrientation;
    durationSec?: number;
    savedToChatAlbum?: boolean;
  };
  voiceNote?: ProgressiveVoicePayload;
  sharedFile?: SharedGameFilePayload;
  sharedLocation?: SharedGameLocationPayload;
  /** Optional peer friend request action embedded on peer sighting threads */
  friendRequestPending?: boolean;
  friendRequestAccepted?: boolean;
  /** Optional structured meeting report block */
  meetingReport?: CommitteeMeetingMinutes;
}

export interface PhoneChatThread {
  id: string;
  kind: 'peer' | 'committee';
  titleMl: string;
  subtitleMl: string;
  unreadCount: number;
  committeeTierId?: CommitteeTierId;
  peerPlate?: string;
  peerVehicleMl?: string;
  isFriend?: boolean;
}

export type CommitteeTierId =
  | 'unit'
  | 'mekhala'
  | 'district'
  | 'state'
  | 'national'
  | 'global_sic';

export interface CommitteeOfficeBearers {
  ameerMl: string;
  ameenMl: string;
  hafeezMl: string;
  appointedAtIso: string;
}

export interface CommitteeHandoverLog {
  id: string;
  tierId: CommitteeTierId;
  roleTitleMl: string;
  outgoingNameMl: string;
  incomingNameMl: string;
  reasonMl: string;
  recordedAtIso: string;
}

export interface CommitteeMeetingMinutes {
  meetingNo: number;
  tierId: CommitteeTierId;
  tierTitleMl: string;
  dateLabelMl: string;
  ameerMl: string;
  ameenMl: string;
  hafeezMl: string;
  attendanceListMl: string[];
  discussionsMl: string[];
  activityReportMl: string;
  incomeTotalInr: number;
  expenseTotalInr: number;
  balanceInr: number;
  ledgerBreakdownMl: string[];
  handoverNoteMl?: string;
}

export type DispatchServiceKind =
  | 'ambulance'
  | 'fireforce'
  | 'sahachari'
  | 'skssf_jeep'
  | 'kerala_bus'
  | 'jcb'
  | 'crane'
  | 'car_taxi'
  | 'auto_taxi'
  | 'boat_ferry'
  | 'shuttle_vanchi'
  | 'shuttle_boat'
  | 'shuttle_ship'
  | 'shuttle_helicopter'
  | 'shuttle_airplane'
  | 'shuttle_metro'
  | 'shuttle_monorail';

export interface SpottedNearbyPeer {
  id: string;
  learnerNameMl: string;
  plateNumber: string;
  vehicleLabelMl: string;
  distanceM: number;
  x: number;
  z: number;
}
