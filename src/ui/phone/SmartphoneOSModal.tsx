/**
 * Player's Personal In-Game Smartphone OS Modal Shell (Step 6)
 *
 * Clean, responsive handheld smartphone interface with:
 *  - Live Status Bar (World Clock, Signal, Weather Icon, Battery)
 *  - 16-App Home Screen Grid with crisp >=44px touch targets
 *  - Seamless routing across all 16 apps (Dialer, Messages/6-Tier Committee, Camera,
 *    Separated Gallery, 3D Audio Recorder, Mini Map, Timeline, Standard Compass,
 *    4-Season Weather, Timetable, Free Tickets, Certificates, Community, Calendar, Clock, Calculator)
 *  - Bottom OS Navigation Bar (Back · Home · Close)
 */

import React, { useState } from 'react';
import {
  Award,
  BatteryFull,
  Bus,
  Calculator,
  Calendar,
  Camera,
  ChevronLeft,
  Clock,
  CloudFog,
  CloudRain,
  Compass,
  Flower2,
  Globe2,
  History,
  Home,
  Image,
  Map,
  MessageSquare,
  Mic,
  Phone,
  Signal,
  Sun,
  Ticket,
  TrainFront,
  Users,
  X,
} from 'lucide-react';
import type { VisitedPlaceTimelineEntry } from '../../storage/visitedPlacesTimelineStore';
import { PhoneDialerApp } from './PhoneDialerApp';
import { PhoneTransportApp, type TransportVehicleActionId } from './PhoneTransportApp';
import { PhoneCameraApp, PhoneGalleryApp, PhoneWorldAudioRecorderApp } from './PhoneMediaApps';
import { PhoneMessagesApp } from './PhoneMessagesApp';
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
import type {
  CameraOrientation,
  DispatchServiceKind,
  PhoneAppId,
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

const HOME_APPS: readonly HomeAppIconDef[] = [
  { id: 'dialer', labelMl: 'ഫോൺ', icon: Phone, bgClass: 'from-emerald-500 to-teal-600' },
  { id: 'messages', labelMl: 'മെസ്സേജ്', icon: MessageSquare, bgClass: 'from-sky-500 to-blue-600' },
  { id: 'camera', labelMl: 'ക്യാമറ', icon: Camera, bgClass: 'from-slate-600 to-slate-800' },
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
  { id: 'community', labelMl: 'കൂട്ടായ്മ', icon: Users, bgClass: 'from-emerald-500 to-cyan-600' },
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

  if (!open) return null;

  const WeatherStatusIcon =
    weatherSeason === 'monsoon'
      ? CloudRain
      : weatherSeason === 'winter'
      ? CloudFog
      : weatherSeason === 'spring'
      ? Flower2
      : Sun;

  const handleRouteAndClose = (
    x: number,
    z: number,
    labelMl: string,
    mode: 'walking' | 'driving' | 'transit'
  ) => {
    onSetGpsRoute(x, z, labelMl, mode);
    onClose();
  };

  return (
    <div
      data-hud-block
      className="fixed inset-0 z-[165] bg-slate-950/55 backdrop-blur-xs flex items-center justify-center sm:justify-end p-2 sm:p-3"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {/* Responsive Handheld Smartphone Bezel (Side-Docked & Unsquashed in Landscape!) */}
      <div className="w-full max-w-[360px] h-[min(640px,94dvh)] landscape:max-w-[370px] landscape:h-[94dvh] rounded-[26px] bg-slate-900 border-4 border-slate-700 shadow-2xl flex flex-col overflow-hidden ring-1 ring-emerald-400/35">
        {/* Compact Top Status Bar */}
        <div className="px-3.5 py-1.5 bg-slate-950 border-b border-slate-800 flex items-center justify-between text-[10.5px] font-black text-slate-200 shrink-0">
          <span className="tabular-nums">{worldClockText}</span>
          <div className="w-14 h-2.5 rounded-full bg-slate-800 border border-slate-700" aria-hidden="true" />
          <div className="flex items-center gap-1.5 text-emerald-300">
            <WeatherStatusIcon className="w-3.5 h-3.5 text-amber-300" />
            <Signal className="w-3.5 h-3.5" />
            <BatteryFull className="w-4 h-4" />
          </div>
        </div>

        {/* Active App Viewport */}
        <div className="flex-1 min-h-0 overflow-hidden bg-slate-950">
          {activeApp === 'home' && (
            <div className="h-full overflow-y-auto bg-gradient-to-b from-emerald-950/60 via-slate-950 to-slate-950 p-3.5 flex flex-col justify-between gap-3">
              {/* Top Compact Location & Weather Widget */}
              <div className="rounded-2xl bg-slate-900/90 border border-emerald-500/35 p-3 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[10px] font-bold text-emerald-300 truncate">
                    {playerNameMl} · മലബാർ സ്മാർട്ട്ഫോൺ
                  </div>
                  <div className="text-sm font-black text-white truncate">📍 {currentLocationMl}</div>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveApp('weather')}
                  className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 flex items-center gap-1.5 text-[10.5px] font-black text-amber-300 shrink-0 cursor-pointer"
                >
                  <WeatherStatusIcon className="w-4 h-4" />
                  <span>
                    {weatherSeason === 'monsoon'
                      ? 'മഴ'
                      : weatherSeason === 'winter'
                      ? 'മഞ്ഞ്'
                      : weatherSeason === 'spring'
                      ? 'പൂക്കാലം'
                      : 'വേനൽ'}
                  </span>
                </button>
              </div>

              {/* 4-Column App Icon Grid + Consolidated Globe & Fleet Launchers */}
              <div className="grid grid-cols-4 gap-x-2 gap-y-2.5">
                {HOME_APPS.map((app) => {
                  const Icon = app.icon;
                  return (
                    <button
                      key={app.id}
                      type="button"
                      onClick={() => setActiveApp(app.id)}
                      className="flex flex-col items-center gap-1 group cursor-pointer active:scale-95 transition-transform"
                    >
                      <div
                        className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${app.bgClass} border border-white/25 shadow-lg flex items-center justify-center text-white`}
                      >
                        <Icon className="w-5 h-5" />
                      </div>
                      <span className="text-[9.5px] font-extrabold text-slate-200 leading-tight text-center truncate w-full">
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
                    className="flex flex-col items-center gap-1 group cursor-pointer active:scale-95 transition-transform"
                  >
                    <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-sky-500 to-indigo-700 border border-white/25 shadow-lg flex items-center justify-center text-white">
                      <Globe2 className="w-5 h-5" />
                    </div>
                    <span className="text-[9.5px] font-extrabold text-slate-200 leading-tight text-center truncate w-full">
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
                    className="flex flex-col items-center gap-1 group cursor-pointer active:scale-95 transition-transform"
                  >
                    <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-600 border border-white/25 shadow-lg flex items-center justify-center text-white">
                      <Bus className="w-5 h-5" />
                    </div>
                    <span className="text-[9.5px] font-extrabold text-slate-200 leading-tight text-center truncate w-full">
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
                    className="flex flex-col items-center gap-1 group cursor-pointer active:scale-95 transition-transform"
                  >
                    <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-500 to-sky-700 border border-white/25 shadow-lg flex items-center justify-center text-white">
                      <Compass className="w-5 h-5" />
                    </div>
                    <span className="text-[9.5px] font-extrabold text-slate-200 leading-tight text-center truncate w-full">
                      ലോക ഹബ്
                    </span>
                  </button>
                )}
              </div>

              <div className="text-center text-[9.5px] font-bold text-slate-400">
                100% സൗജന്യ ട്രാൻസ്പോർട്ട് · 3D ക്യാമറ &amp; ഗ്ലോബ്
              </div>
            </div>
          )}

          {activeApp === 'dialer' && (
            <PhoneDialerApp
              currentLocationMl={currentLocationMl}
              onDispatchServiceVehicle={onDispatchServiceVehicle}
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
            onClick={() => (activeApp === 'home' ? onClose() : setActiveApp('home'))}
            aria-label="പിന്നിലേക്ക്"
            className="min-w-[48px] min-h-[36px] rounded-xl hover:bg-slate-800 text-slate-300 flex items-center justify-center cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={() => setActiveApp('home')}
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
