/**
 * Player's Personal In-Game Smartphone OS Modal Shell (Section 24 Overhaul)
 *
 * Authentic Smartphone Experience:
 *  - Top Status Bar (World Clock, Signal, Wi-Fi synced to quick toggle, Weather Icon, Live Battery %)
 *  - Pull-Down Quick Toggles Shade (Wi-Fi, Mobile Data, GPS Share, Sound, Flashlight)
 *  - Minimal Home Screen (Large Clock, Date, Compact Weather Widget + Bottom 3-App Dock:
 *    ഫോൺ · കോൺടാക്റ്റുകൾ · മെസ്സേജുകൾ with live numeric unread badge)
 *  - Swipe Gestures + Desktop Tap Buttons:
 *      • Swipe Left / Pull Up -> App Drawer (All 20+ Apps + 1:1 Mirrored Ilm Wall & ChatHub)
 *      • Swipe Right -> News (أَخْبَارٌ)
 *      • Pull Down -> Quick Toggles Shade
 *  - Gentle Battery Warning (NEVER hard-locks phone!) + 1-Tap GPS Pin to 3D Mobile Shop
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  BatteryCharging,
  BatteryFull,
  BatteryLow,
  BatteryMedium,
  Bus,
  Calculator,
  Calendar,
  Camera,
  ChevronDown,
  ChevronLeft,
  ChevronUp,
  Clock,
  CloudFog,
  CloudRain,
  Compass,
  Flashlight,
  Flower2,
  Globe2,
  Grid,
  History,
  Home,
  Image,
  Map,
  MapPin,
  MessageCircle,
  MessageSquare,
  Mic,
  Newspaper,
  Phone,
  Signal,
  Smartphone,
  Sparkles,
  Sun,
  Ticket,
  TrainFront,
  Users,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import type { VisitedPlaceTimelineEntry } from '../../storage/visitedPlacesTimelineStore';
import { MOBILE_SHOP_LANDMARK_SPEC } from '../../world/buildings/mobile-shop/manifest';
import { loadCuratedQuickMessages, saveCuratedQuickMessages, type CuratedQuickMessageItem } from '../../social/chat/curatedChatStore';
import { getChatDisappearingTtlMs } from '../../social/chat/chatPreferencesStore';
import { proceduralAvatarIdFromString } from '../../utils/profileAvatar';
import { clampToPostLaunchTimestamp } from '../../utils/malayalamDate';
import { PhoneDialerApp } from './PhoneDialerApp';
import { PhoneContactsApp } from './PhoneContactsApp';
import { PhoneTransportApp, type TransportVehicleActionId } from './PhoneTransportApp';
import { PhoneCameraApp, PhoneGalleryApp, PhoneWorldAudioRecorderApp } from './PhoneMediaApps';
import { PhoneMessagesApp } from './PhoneMessagesApp';
import {
  PhoneChatHubMirrorApp,
  PhoneIlmWallMirrorApp,
  PhoneNewsApp,
} from './PhoneMirrorsApp';
import {
  PhoneCompassApp,
  PhoneMiniMapApp,
  PhoneTimelineApp,
  PhoneWeatherApp,
} from './PhoneNavigationApps';
import {
  PhoneCalculatorApp,
  PhoneCalendarApp,
  PhoneCertificatesApp,
  PhoneClockApp,
  PhoneCommunityPreviewApp,
  PhoneTicketBookingApp,
  PhoneTimetableApp,
} from './PhoneUtilityApps';
import {
  drainPhoneBattery,
  loadPeerThreads,
  loadPhoneBattery,
  loadPhoneQuickToggles,
  PHONE_BATTERY_UPDATED_EVENT,
  PHONE_THREADS_UPDATED_EVENT,
  pushSpottedPeerMessageToPhone,
  savePhoneQuickToggles,
} from './phoneStorage';
import type {
  CameraOrientation,
  DispatchServiceKind,
  PhoneAppId,
  PhoneQuickToggles,
  SpottedNearbyPeer,
  WeatherSeason,
} from './phoneTypes';

export interface SmartphoneOSModalProps {
  open: boolean;
  onClose: () => void;
  playerNameMl: string;
  currentLocationMl: string;
  playerX: number;
  playerZ: number;
  headingRad: number;
  worldClockText: string;
  worldDateLabelMl: string;
  worldMinutesOfDay: number;
  worldIsoDate: string;
  onSetWorldTimeMinutes: (totalMinutes: number) => void;
  onSetWorldDate: (isoDate: string) => void;
  weatherSeason: WeatherSeason;
  onChangeWeatherSeason: (season: WeatherSeason) => void;
  visitedTimeline: VisitedPlaceTimelineEntry[];
  spottedNearbyPeers: SpottedNearbyPeer[];
  earnedCertificatesMl: string[];
  onCapture3DSnapshot: (orientation: CameraOrientation) => string;
  onAdjustCameraAngle?: (deltaYawDeg: number, deltaPitchDeg: number, reset?: boolean) => void;
  externalRecordingSec?: number | null;
  onStartWalkVideoRecording?: (orientation: CameraOrientation) => void;
  onStopWalkVideoRecording?: () => void;
  onExpandFullMap: () => void;
  onOpen3DGlobe?: () => void;
  onOpenWorldHub?: () => void;
  onOpenFleetDrawer?: () => void;
  onSelectTransportVehicle?: (actionId: TransportVehicleActionId) => void;
  onSetGpsRoute: (x: number, z: number, labelMl: string, mode: 'walking' | 'driving' | 'transit') => void;
  onDispatchServiceVehicle: (kind: DispatchServiceKind) => void;
  onStartMeetingHallPan: (tierTitleMl: string) => void;
  onNotifyToast: (msgMl: string) => void;
}

interface HomeAppIconDef {
  id: PhoneAppId;
  labelMl: string;
  icon: React.FC<{ className?: string }>;
  bgClass: string;
}

const ALL_DRAWER_APPS: readonly HomeAppIconDef[] = [
  { id: 'dialer', labelMl: 'ഫോൺ', icon: Phone, bgClass: 'from-emerald-500 to-teal-600' },
  { id: 'contacts', labelMl: 'കോൺടാക്റ്റ്', icon: Users, bgClass: 'from-cyan-500 to-blue-700' },
  { id: 'messages', labelMl: 'മെസ്സേജ്', icon: MessageSquare, bgClass: 'from-sky-500 to-blue-600' },
  { id: 'news', labelMl: 'أَخْبَارٌ വാർത്ത', icon: Newspaper, bgClass: 'from-amber-500 to-orange-700' },
  { id: 'wall_mirror', labelMl: 'ഇൽമ് വാൾ', icon: Sparkles, bgClass: 'from-emerald-600 to-teal-800' },
  { id: 'chat_mirror', labelMl: 'കമ്മ്യൂണിറ്റി ചാറ്റ്', icon: MessageCircle, bgClass: 'from-teal-500 to-emerald-700' },
  { id: 'camera', labelMl: '360° ക്യാമറ', icon: Camera, bgClass: 'from-slate-600 to-slate-800' },
  { id: 'gallery', labelMl: 'ഗാലറി', icon: Image, bgClass: 'from-pink-500 to-rose-600' },
  { id: 'recorder', labelMl: '3D ശബ്ദം', icon: Mic, bgClass: 'from-red-500 to-orange-600' },
  { id: 'map', labelMl: 'മാപ്പ്', icon: Map, bgClass: 'from-emerald-600 to-green-700' },
  { id: 'timeline', labelMl: 'ടൈംലൈൻ', icon: History, bgClass: 'from-cyan-500 to-sky-600' },
  { id: 'compass', labelMl: 'കോമ്പസ്', icon: Compass, bgClass: 'from-indigo-500 to-slate-700' },
  { id: 'weather', labelMl: 'കാലാവസ്ഥ', icon: Sun, bgClass: 'from-amber-400 to-orange-500' },
  { id: 'transport', labelMl: 'ട്രാൻസ്പോർട്ട്', icon: TrainFront, bgClass: 'from-teal-500 to-cyan-600' },
  { id: 'timetable', labelMl: 'ടൈംടേബിൾ', icon: Bus, bgClass: 'from-teal-500 to-emerald-700' },
  { id: 'tickets', labelMl: 'ടിക്കറ്റ്', icon: Ticket, bgClass: 'from-violet-500 to-purple-700' },
  { id: 'certificates', labelMl: 'സർട്ടിഫിക്കറ്റ്', icon: Award, bgClass: 'from-amber-500 to-yellow-600' },
  { id: 'community', labelMl: 'കൂട്ടായ്മ', icon: Smartphone, bgClass: 'from-emerald-500 to-cyan-600' },
  { id: 'calendar', labelMl: 'കലണ്ടർ', icon: Calendar, bgClass: 'from-rose-500 to-pink-700' },
  { id: 'clock', labelMl: 'ക്ലോക്ക്', icon: Clock, bgClass: 'from-slate-700 to-indigo-800' },
  { id: 'calculator', labelMl: 'കാൽക്കുലേറ്റർ', icon: Calculator, bgClass: 'from-orange-500 to-amber-700' },
];

export const SmartphoneOSModal: React.FC<SmartphoneOSModalProps> = ({
  open,
  onClose,
  playerNameMl,
  currentLocationMl,
  playerX,
  playerZ,
  headingRad,
  worldClockText,
  worldDateLabelMl,
  worldMinutesOfDay,
  worldIsoDate,
  onSetWorldTimeMinutes,
  onSetWorldDate,
  weatherSeason,
  onChangeWeatherSeason,
  visitedTimeline,
  spottedNearbyPeers,
  earnedCertificatesMl,
  onCapture3DSnapshot,
  onAdjustCameraAngle,
  externalRecordingSec = null,
  onStartWalkVideoRecording,
  onStopWalkVideoRecording,
  onExpandFullMap,
  onOpen3DGlobe,
  onOpenWorldHub,
  onOpenFleetDrawer,
  onSelectTransportVehicle,
  onSetGpsRoute,
  onDispatchServiceVehicle,
  onStartMeetingHallPan,
  onNotifyToast,
}) => {
  const [activeApp, setActiveApp] = useState<PhoneAppId>('home');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [quickPanelOpen, setQuickPanelOpen] = useState(false);
  const [batteryPct, setBatteryPct] = useState<number>(() => loadPhoneBattery());
  const [quickToggles, setQuickToggles] = useState<PhoneQuickToggles>(() => loadPhoneQuickToggles());
  const [threadTick, setThreadTick] = useState(0);

  const swipeStartRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const syncBat = () => setBatteryPct(loadPhoneBattery());
    const syncThreads = () => setThreadTick((t) => t + 1);
    window.addEventListener(PHONE_BATTERY_UPDATED_EVENT, syncBat);
    window.addEventListener(PHONE_THREADS_UPDATED_EVENT, syncThreads);
    return () => {
      window.removeEventListener(PHONE_BATTERY_UPDATED_EVENT, syncBat);
      window.removeEventListener(PHONE_THREADS_UPDATED_EVENT, syncThreads);
    };
  }, []);

  // Gentle realistic battery drain while Phone OS is open (stops cleanly at 5%, never hard-locks)
  useEffect(() => {
    if (!open) return;
    const drainDelta = activeApp === 'camera' ? 2 : 1;
    const timer = window.setInterval(() => {
      setBatteryPct(drainPhoneBattery(drainDelta));
    }, 18_000);
    return () => window.clearInterval(timer);
  }, [open, activeApp]);

  const unreadMessagesCount = useMemo(() => {
    void threadTick;
    return loadPeerThreads().reduce((sum, t) => sum + (t.unreadCount || 0), 0);
  }, [threadTick]);

  const unreadMissedCallsCount = spottedNearbyPeers.length > 0 ? 1 : 0;

  if (!open) return null;

  const WeatherStatusIcon =
    weatherSeason === 'monsoon'
      ? CloudRain
      : weatherSeason === 'winter'
      ? CloudFog
      : weatherSeason === 'spring'
      ? Flower2
      : Sun;

  const BatteryIcon =
    batteryPct <= 25
      ? BatteryLow
      : batteryPct <= 60
      ? BatteryMedium
      : BatteryFull;

  const handleToggleQuick = (key: keyof PhoneQuickToggles) => {
    const next = { ...quickToggles, [key]: !quickToggles[key] };
    setQuickToggles(savePhoneQuickToggles(next));
  };

  const handleRouteAndClose = (
    x: number,
    z: number,
    labelMl: string,
    mode: 'walking' | 'driving' | 'transit'
  ) => {
    onSetGpsRoute(x, z, labelMl, mode);
    onClose();
  };

  const handleOpenApp = (appId: PhoneAppId) => {
    setDrawerOpen(false);
    setQuickPanelOpen(false);
    setActiveApp(appId);
  };

  const handleSendSpottedToChat = (peer: SpottedNearbyPeer, snapshotDataUrl: string) => {
    pushSpottedPeerMessageToPhone({
      peer,
      playerNameMl,
      locationMl: currentLocationMl,
      snapshotDataUrl,
    });
    // Also mirror sighting into ChatHub safe quick messages store
    try {
      const now = clampToPostLaunchTimestamp(Date.now());
      const ttlMs = getChatDisappearingTtlMs();
      const existing = loadCuratedQuickMessages();
      const entry: CuratedQuickMessageItem = {
        id: `spot_chat_${now}`,
        peerUserId: peer.id,
        peerName: peer.learnerNameMl,
        peerAvatarId: proceduralAvatarIdFromString(peer.id),
        presetId: 'action_text_note',
        sentLabelMl: `📸 ${currentLocationMl} ഭാഗത്ത് വെച്ച് ${peer.learnerNameMl} (${peer.plateNumber} · ${peer.vehicleLabelMl}) ദൃശ്യം കണ്ടു!`,
        sentArabic: 'اَلسَّلَامُ عَلَيْكُمْ وَرَحْمَةُ اللّٰهِ',
        sentAt: now,
        expiresAt: now + ttlMs,
        replyScheduledAt: now + 35_000,
        willReply: true,
        actionKind: 'text_note',
        actionBadgeMl: '📸 3D സ്പോട്ട്',
        locationMl: currentLocationMl,
      };
      saveCuratedQuickMessages([...existing, entry]);
    } catch {
      // Ignore storage fallback
    }
    onNotifyToast(`📨 ${peer.learnerNameMl}-ന്റെ പ്രൈവറ്റ് ചാറ്റിലേക്ക് 3D ചിത്രം & ലൊക്കേഷൻ അയച്ചു!`);
  };

  const handleViewportPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    swipeStartRef.current = { x: e.clientX, y: e.clientY };
  };

  const handleViewportPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const start = swipeStartRef.current;
    swipeStartRef.current = null;
    if (!start || activeApp !== 'home') return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    if (Math.abs(dx) > Math.abs(dy)) {
      if (dx < -48) {
        setDrawerOpen(true);
      } else if (dx > 48) {
        handleOpenApp('news');
      }
    } else if (dy < -48) {
      setDrawerOpen(true);
    } else if (dy > 48 && start.y < 210) {
      setQuickPanelOpen(true);
    }
  };

  return (
    <div
      data-hud-block
      className="fixed inset-0 z-[165] bg-slate-950/60 flex items-center justify-center sm:justify-end p-2 sm:p-3"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {/* Responsive Handheld Smartphone Bezel */}
      <div
        className={`w-full max-w-[360px] h-[min(640px,94dvh)] landscape:max-w-[370px] landscape:h-[94dvh] rounded-[26px] bg-slate-900 border-4 border-slate-700 shadow-2xl flex flex-col overflow-hidden ring-1 relative ${
          quickToggles.flashlight ? 'ring-amber-300 shadow-amber-400/20' : 'ring-emerald-400/35'
        }`}
      >
        {/* Top Status Bar (Click or Pull Down for Quick Toggles) */}
        <button
          type="button"
          onClick={() => setQuickPanelOpen((v) => !v)}
          className="px-3.5 py-1.5 bg-slate-950 border-b border-slate-800 flex items-center justify-between text-[10.5px] font-black text-slate-200 shrink-0 cursor-pointer hover:bg-slate-900"
          title="ക്വിക്ക് ടോഗിൾ തുറക്കാൻ തൊടൂ"
        >
          <span className="tabular-nums flex items-center gap-1">
            <span>{worldClockText}</span>
            <ChevronDown className="w-3 h-3 text-slate-400" />
          </span>
          <div className="w-12 h-2.5 rounded-full bg-slate-800 border border-slate-700" aria-hidden="true" />
          <div className="flex items-center gap-1.5">
            {quickToggles.wifi ? (
              <Wifi className="w-3.5 h-3.5 text-sky-300" />
            ) : (
              <WifiOff className="w-3.5 h-3.5 text-slate-500" />
            )}
            <Signal className={`w-3.5 h-3.5 ${quickToggles.mobileData ? 'text-emerald-300' : 'text-slate-500'}`} />
            <WeatherStatusIcon className="w-3.5 h-3.5 text-amber-300" />
            <span
              className={`inline-flex items-center gap-0.5 tabular-nums ${
                batteryPct <= 25 ? 'text-amber-400' : 'text-emerald-300'
              }`}
            >
              <BatteryIcon className="w-4 h-4" />
              <span>{batteryPct}%</span>
            </span>
          </div>
        </button>

        {/* Gentle Non-Blocking Low Battery Prompt (Never Hard-Locks Phone) */}
        {batteryPct <= 25 && (
          <div className="px-2.5 py-1.5 bg-amber-950/90 border-b border-amber-500/50 flex items-center justify-between gap-2 shrink-0">
            <span className="text-[9.5px] font-black text-amber-200 leading-tight">
              📱 ബാറ്ററി കുറവാണ്! മൊബൈൽ ഷോപ്പിൽ പോയി 100% ചാർജ് ചെയ്യാം
            </span>
            <button
              type="button"
              onClick={() =>
                handleRouteAndClose(
                  MOBILE_SHOP_LANDMARK_SPEC.roadAnchorX,
                  MOBILE_SHOP_LANDMARK_SPEC.roadAnchorZ,
                  MOBILE_SHOP_LANDMARK_SPEC.nameMl,
                  'driving'
                )
              }
              className="px-2 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-[9px] font-black shrink-0 cursor-pointer flex items-center gap-1"
            >
              <BatteryCharging className="w-3 h-3" />
              <span>GPS</span>
            </button>
          </div>
        )}

        {/* Active App Viewport + Swipe Area */}
        <div
          onPointerDown={handleViewportPointerDown}
          onPointerUp={handleViewportPointerUp}
          className="flex-1 min-h-0 overflow-hidden bg-slate-950 relative"
        >
          {/* Quick Toggles Pull-Down Shade */}
          {quickPanelOpen && (
            <div className="absolute inset-x-0 top-0 z-30 bg-slate-900 border-b-2 border-emerald-500/50 p-3 shadow-2xl space-y-2.5">
              <div className="flex items-center justify-between text-xs font-black text-emerald-300">
                <span>⚡ ക്വിക്ക് ടോഗിൾസ് (Quick Toggles)</span>
                <button
                  type="button"
                  onClick={() => setQuickPanelOpen(false)}
                  className="p-1 rounded-lg bg-slate-800 text-slate-300 cursor-pointer"
                >
                  <ChevronUp className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-5 gap-1.5">
                {(
                  [
                    { key: 'wifi', label: 'Wi-Fi', Icon: quickToggles.wifi ? Wifi : WifiOff },
                    { key: 'mobileData', label: 'ഡാറ്റ', Icon: Signal },
                    { key: 'locationShare', label: 'GPS', Icon: MapPin },
                    { key: 'soundEnabled', label: 'ശബ്ദം', Icon: quickToggles.soundEnabled ? Volume2 : VolumeX },
                    { key: 'flashlight', label: 'വെളിച്ചം', Icon: Flashlight },
                  ] as const
                ).map(({ key, label, Icon }) => {
                  const active = quickToggles[key];
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => handleToggleQuick(key)}
                      className={`py-2 px-1 rounded-xl border flex flex-col items-center gap-1 cursor-pointer ${
                        active
                          ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200'
                          : 'bg-slate-950 border-slate-700 text-slate-400'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      <span className="text-[9px] font-black">{label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Slide/Pull-Up Full App Drawer Overlay */}
          {drawerOpen && (
            <div className="absolute inset-0 z-20 bg-slate-950 p-3 flex flex-col overflow-hidden">
              <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-800 shrink-0">
                <div>
                  <div className="text-xs font-black text-emerald-300">📱 എല്ലാ ആപ്പുകളും (App Drawer)</div>
                  <div className="text-[9.5px] text-slate-400">
                    ഇൽമ് വാൾ &amp; കമ്മ്യൂണിറ്റി ചാറ്റ് 1:1 സിങ്ക്
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
                  aria-label="ഡ്രോയർ അടയ്ക്കുക"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto grid grid-cols-4 gap-x-2 gap-y-3 content-start pb-2">
                {ALL_DRAWER_APPS.map((app) => {
                  const Icon = app.icon;
                  return (
                    <button
                      key={app.id}
                      type="button"
                      onClick={() => handleOpenApp(app.id)}
                      className="flex flex-col items-center gap-1 cursor-pointer active:scale-95 transition-transform"
                    >
                      <div
                        className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${app.bgClass} border border-white/25 shadow-lg flex items-center justify-center text-white`}
                      >
                        <Icon className="w-5 h-5" />
                      </div>
                      <span className="text-[9px] font-extrabold text-slate-200 leading-tight text-center truncate w-full">
                        {app.labelMl}
                      </span>
                    </button>
                  );
                })}
                {onOpen3DGlobe && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpen3DGlobe();
                    }}
                    className="flex flex-col items-center gap-1 cursor-pointer active:scale-95"
                  >
                    <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-sky-500 to-indigo-700 border border-white/25 shadow-lg flex items-center justify-center text-white">
                      <Globe2 className="w-5 h-5" />
                    </div>
                    <span className="text-[9px] font-extrabold text-slate-200 text-center truncate w-full">
                      3D ഗ്ലോബ്
                    </span>
                  </button>
                )}
                {onOpenFleetDrawer && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenFleetDrawer();
                    }}
                    className="flex flex-col items-center gap-1 cursor-pointer active:scale-95"
                  >
                    <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-600 border border-white/25 shadow-lg flex items-center justify-center text-white">
                      <Bus className="w-5 h-5" />
                    </div>
                    <span className="text-[9px] font-extrabold text-slate-200 text-center truncate w-full">
                      ഫ്ലീറ്റ് ഹബ്
                    </span>
                  </button>
                )}
                {onOpenWorldHub && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenWorldHub();
                    }}
                    className="flex flex-col items-center gap-1 cursor-pointer active:scale-95"
                  >
                    <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-500 to-sky-700 border border-white/25 shadow-lg flex items-center justify-center text-white">
                      <Compass className="w-5 h-5" />
                    </div>
                    <span className="text-[9px] font-extrabold text-slate-200 text-center truncate w-full">
                      ലോക ഹബ്
                    </span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* MINIMAL SMARTPHONE HOME SCREEN */}
          {activeApp === 'home' && !drawerOpen && (
            <div className="h-full bg-gradient-to-b from-emerald-950/85 via-slate-950 to-slate-950 p-4 flex flex-col justify-between">
              {/* Top Minimal Clock, Date & Location Header */}
              <div className="pt-2 text-center space-y-1">
                <div className="text-4xl font-black tracking-tight tabular-nums text-white">
                  {worldClockText}
                </div>
                <div className="text-xs font-black text-emerald-300">{worldDateLabelMl}</div>
                <div className="text-[10.5px] font-bold text-slate-300">
                  📍 {currentLocationMl} · {playerNameMl}
                </div>
              </div>

              {/* Minimal Compact Weather + Quick Gesture Pills */}
              <div className="space-y-3">
                <button
                  type="button"
                  onClick={() => handleOpenApp('weather')}
                  className="w-full rounded-2xl bg-slate-900 border border-emerald-500/35 hover:border-emerald-400 p-3.5 flex items-center justify-between gap-3 cursor-pointer shadow-lg"
                >
                  <div className="flex items-center gap-3 min-w-0 text-left">
                    <div className="w-11 h-11 rounded-2xl bg-amber-500/15 border border-amber-400/40 flex items-center justify-center shrink-0">
                      <WeatherStatusIcon className="w-6 h-6 text-amber-300" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-black text-white truncate">
                        {weatherSeason === 'monsoon'
                          ? 'മഴക്കാലം · 24°C'
                          : weatherSeason === 'winter'
                          ? 'മഞ്ഞുകാലം · 18°C'
                          : weatherSeason === 'spring'
                          ? 'പൂക്കാലം · 26°C'
                          : 'തെളിഞ്ഞ വെയിൽ · 32°C'}
                      </div>
                      <div className="text-[10px] text-slate-400 truncate">
                        കാലാവസ്ഥ &amp; ഹിസ്റ്ററി ലോഗ് കാണാൻ തൊടൂ
                      </div>
                    </div>
                  </div>
                  <span className="text-xs font-black text-emerald-300 shrink-0">തുറക്കൂ →</span>
                </button>

                {/* Desktop-Friendly Swipe Shortcuts */}
                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleOpenApp('news')}
                    className="py-2 px-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[10px] font-black text-amber-200 flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Newspaper className="w-3.5 h-3.5 shrink-0" />
                    <span>أَخْبَارٌ</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDrawerOpen(true)}
                    className="py-2 px-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/60 text-[10px] font-black text-emerald-200 flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Grid className="w-3.5 h-3.5 shrink-0" />
                    <span>ആപ്പുകൾ</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setQuickPanelOpen(true)}
                    className="py-2 px-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[10px] font-black text-sky-200 flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Wifi className="w-3.5 h-3.5 shrink-0" />
                    <span>ടോഗിൾ</span>
                  </button>
                </div>

                <div className="text-center text-[9.5px] font-bold text-slate-400">
                  ←/↑ സ്വൈപ്പ്: ആപ്പ് ഡ്രോയർ · → സ്വൈപ്പ്: أَخْبَارٌ · ↓: ടോഗിൾ
                </div>
              </div>

              {/* Minimal Bottom 3-App Dock (ഫോൺ · കോൺടാക്റ്റുകൾ · മെസ്സേജുകൾ) */}
              <div className="rounded-2xl bg-slate-900 border border-slate-700/80 p-2.5 grid grid-cols-3 gap-2 shadow-xl">
                <button
                  type="button"
                  onClick={() => handleOpenApp('dialer')}
                  className="relative flex flex-col items-center gap-1 py-1 rounded-xl hover:bg-slate-800 cursor-pointer"
                >
                  <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 border border-white/25 flex items-center justify-center text-white shadow">
                    <Phone className="w-5 h-5" />
                  </div>
                  {unreadMissedCallsCount > 0 && (
                    <span className="absolute top-0.5 right-4 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 border border-white text-[9.5px] font-black text-white flex items-center justify-center tabular-nums">
                      {unreadMissedCallsCount}
                    </span>
                  )}
                  <span className="text-[10px] font-black text-slate-100">ഫോൺ</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleOpenApp('contacts')}
                  className="flex flex-col items-center gap-1 py-1 rounded-xl hover:bg-slate-800 cursor-pointer"
                >
                  <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-cyan-500 to-blue-700 border border-white/25 flex items-center justify-center text-white shadow">
                    <Users className="w-5 h-5" />
                  </div>
                  <span className="text-[10px] font-black text-slate-100">കോൺടാക്റ്റ്</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleOpenApp('messages')}
                  className="relative flex flex-col items-center gap-1 py-1 rounded-xl hover:bg-slate-800 cursor-pointer"
                >
                  <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-sky-500 to-blue-600 border border-white/25 flex items-center justify-center text-white shadow">
                    <MessageSquare className="w-5 h-5" />
                  </div>
                  {unreadMessagesCount > 0 && (
                    <span className="absolute top-0.5 right-4 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 border border-white text-[9.5px] font-black text-white flex items-center justify-center tabular-nums">
                      {unreadMessagesCount}
                    </span>
                  )}
                  <span className="text-[10px] font-black text-slate-100">മെസ്സേജ്</span>
                </button>
              </div>
            </div>
          )}

          {activeApp === 'dialer' && (
            <PhoneDialerApp
              currentLocationMl={currentLocationMl}
              onDispatchServiceVehicle={onDispatchServiceVehicle}
            />
          )}

          {activeApp === 'contacts' && (
            <PhoneContactsApp
              spottedNearbyPeers={spottedNearbyPeers}
              onCallEmergencyOrService={onDispatchServiceVehicle}
              onOpenMessagesWithThread={() => handleOpenApp('messages')}
              onNotifyToast={onNotifyToast}
            />
          )}

          {activeApp === 'messages' && (
            <PhoneMessagesApp
              playerNameMl={playerNameMl}
              currentLocationMl={currentLocationMl}
              playerX={playerX}
              playerZ={playerZ}
              spottedNearbyPeers={spottedNearbyPeers}
              earnedCertificatesMl={earnedCertificatesMl}
              onCapture3DSnapshot={onCapture3DSnapshot}
              onSetGpsRoute={handleRouteAndClose}
              onStartMeetingHallPan={(tierTitle) => {
                onStartMeetingHallPan(tierTitle);
              }}
              onNotifyToast={onNotifyToast}
            />
          )}

          {activeApp === 'news' && (
            <PhoneNewsApp
              worldClockText={worldClockText}
              currentLocationMl={currentLocationMl}
              onSetGpsRoute={handleRouteAndClose}
            />
          )}

          {activeApp === 'wall_mirror' && (
            <PhoneIlmWallMirrorApp
              playerNameMl={playerNameMl}
              currentLocationMl={currentLocationMl}
              onNotifyToast={onNotifyToast}
            />
          )}

          {activeApp === 'chat_mirror' && (
            <PhoneChatHubMirrorApp
              playerNameMl={playerNameMl}
              currentLocationMl={currentLocationMl}
              onClosePhone={onClose}
              onNotifyToast={onNotifyToast}
            />
          )}

          {activeApp === 'camera' && (
            <PhoneCameraApp
              currentLocationMl={currentLocationMl}
              playerX={playerX}
              playerZ={playerZ}
              spottedNearbyPeers={spottedNearbyPeers}
              onCapture3DSnapshot={onCapture3DSnapshot}
              onAdjustCameraAngle={onAdjustCameraAngle}
              externalRecordingSec={externalRecordingSec}
              onStartWalkVideoRecording={onStartWalkVideoRecording}
              onStopWalkVideoRecording={onStopWalkVideoRecording}
              onSendSpottedToChat={handleSendSpottedToChat}
              onNotifyToast={onNotifyToast}
            />
          )}

          {activeApp === 'gallery' && <PhoneGalleryApp onNotifyToast={onNotifyToast} />}

          {activeApp === 'recorder' && (
            <PhoneWorldAudioRecorderApp
              currentLocationMl={currentLocationMl}
              weatherSeason={weatherSeason}
              onNotifyToast={onNotifyToast}
            />
          )}

          {activeApp === 'map' && (
            <PhoneMiniMapApp
              playerX={playerX}
              playerZ={playerZ}
              headingRad={headingRad}
              currentLocationMl={currentLocationMl}
              onExpandFullMap={() => {
                onClose();
                onExpandFullMap();
              }}
              onSetGpsRoute={handleRouteAndClose}
            />
          )}

          {activeApp === 'timeline' && (
            <PhoneTimelineApp
              visitedTimeline={visitedTimeline}
              onSetGpsRoute={handleRouteAndClose}
            />
          )}

          {activeApp === 'compass' && (
            <PhoneCompassApp headingRad={headingRad} currentLocationMl={currentLocationMl} />
          )}

          {activeApp === 'weather' && (
            <PhoneWeatherApp
              weatherSeason={weatherSeason}
              currentLocationMl={currentLocationMl}
              onChangeWeatherSeason={onChangeWeatherSeason}
            />
          )}

          {activeApp === 'transport' && (
            <PhoneTransportApp
              playerX={playerX}
              playerZ={playerZ}
              onSetGpsRoute={handleRouteAndClose}
              onDispatchServiceVehicle={onDispatchServiceVehicle}
              onSelectTransportVehicle={onSelectTransportVehicle}
              onNotifyToast={onNotifyToast}
              onClosePhone={onClose}
            />
          )}

          {activeApp === 'timetable' && <PhoneTimetableApp onSetGpsRoute={handleRouteAndClose} />}

          {activeApp === 'tickets' && <PhoneTicketBookingApp onNotifyToast={onNotifyToast} />}

          {activeApp === 'certificates' && (
            <PhoneCertificatesApp
              playerNameMl={playerNameMl}
              earnedCertificatesMl={earnedCertificatesMl}
            />
          )}

          {activeApp === 'community' && <PhoneCommunityPreviewApp />}

          {activeApp === 'calendar' && (
            <PhoneCalendarApp
              worldDateLabelMl={worldDateLabelMl}
              worldClockText={worldClockText}
              worldIsoDate={worldIsoDate}
              onSetWorldDate={onSetWorldDate}
              onNotifyToast={onNotifyToast}
            />
          )}

          {activeApp === 'clock' && (
            <PhoneClockApp
              worldClockText={worldClockText}
              worldMinutesOfDay={worldMinutesOfDay}
              onSetWorldTimeMinutes={onSetWorldTimeMinutes}
              onNotifyToast={onNotifyToast}
            />
          )}

          {activeApp === 'calculator' && <PhoneCalculatorApp />}
        </div>

        {/* Bottom Android-Style Navigation Bar */}
        <div className="px-6 py-2 bg-slate-950 border-t border-slate-800 flex items-center justify-between shrink-0">
          <button
            type="button"
            onClick={() => {
              if (drawerOpen) setDrawerOpen(false);
              else if (quickPanelOpen) setQuickPanelOpen(false);
              else if (activeApp === 'home') onClose();
              else setActiveApp('home');
            }}
            aria-label="പിന്നിലേക്ക്"
            className="min-w-[48px] min-h-[36px] rounded-xl hover:bg-slate-800 text-slate-300 flex items-center justify-center cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={() => {
              setDrawerOpen(false);
              setQuickPanelOpen(false);
              setActiveApp('home');
            }}
            aria-label="ഹോം"
            className="min-w-[48px] min-h-[36px] rounded-xl hover:bg-slate-800 text-emerald-300 flex items-center justify-center cursor-pointer"
          >
            <Home className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="ഫോൺ അടയ്ക്കുക"
            className="min-w-[48px] min-h-[36px] rounded-xl hover:bg-slate-800 text-rose-300 flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
};
