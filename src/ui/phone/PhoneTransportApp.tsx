/**
 * Dedicated Smartphone "Transport" (ട്രാൻസ്പോർട്ട്) App
 *
 * Upgraded with:
 *  - Live Search input + Category filter chips (All, Transit/KSRTC/Metro/Monorail/Trains,
 *    Cars/Jeeps/Taxis, Water Vessels, Aircraft/Helicopter, Non-Lethal Service & Defense Exploration)
 *  - Expanded enclosed vehicle catalog (5+ car classes, jeeps, KSRTC buses, taxis, boats,
 *    ships, Seaplane, Private Jet, Cargo Plane, Airliner, and unarmed non-lethal defense vehicles)
 *  - STRICT EXCLUSIONS: Zero farm tractors, harvesters, cement mixers, JCBs/excavators,
 *    goods lorries, giant quarry dump trucks, or unenclosed quad bikes!
 *  - Strictly aniconic, zero weapons/attacks, & 100% free.
 */
import React, { useMemo, useState } from 'react';
import {
  Anchor,
  Bus,
  Car,
  Compass,
  MapPin,
  Navigation,
  Plane,
  Search,
  Shield,
  TrainFront,
  TramFront,
  X,
} from 'lucide-react';
import {
  ELEVATED_TRANSIT_STATIONS,
  findNearestElevatedStation,
  type ElevatedStationSpec,
} from '../../world/infrastructure/metro/metroSpecs';
import { STATION_PLATFORM_ZONES } from '../../world/infrastructure/elevation/walkableElevation';
import type { DispatchServiceKind } from './phoneTypes';

export type TransportVehicleActionId =
  | 'sedan_family'
  | 'suv_tourer'
  | 'ev_hatch'
  | 'executive_van'
  | 'compact_city'
  | 'skssf_jeep'
  | 'highland_jeep'
  | 'car_taxi'
  | 'auto_taxi'
  | 'ksrtc_fast'
  | 'ksrtc_super'
  | 'ambulance'
  | 'fireforce'
  | 'vande_bharat_train'
  | 'rescue_boat'
  | 'water_metro'
  | 'ocean_container'
  | 'ocean_cruise'
  | 'ocean_yacht'
  | 'naval_patrol_unarmed'
  | 'helicopter'
  | 'seaplane'
  | 'private_jet'
  | 'cargo_plane'
  | 'passenger_airliner'
  | 'military_tank_unarmed'
  | 'military_jeep_unarmed'
  | 'military_plane_unarmed';

type TransportCategoryId = 'all' | 'transit' | 'cars' | 'water' | 'air' | 'service';

interface TransportCatalogEntry {
  id: TransportVehicleActionId;
  category: Exclude<TransportCategoryId, 'all'>;
  nameMl: string;
  nameEn: string;
  subtitleMl: string;
  badgeClass: string;
  dispatchKind?: DispatchServiceKind;
}

const TRANSPORT_CATALOG: readonly TransportCatalogEntry[] = [
  // Cars (5+ enclosed classes), Jeeps & Taxis
  { id: 'sedan_family', category: 'cars', nameMl: 'സെഡാൻ ഫാമിലി കാർ', nameEn: 'Family Sedan', subtitleMl: 'നഗര-ഹൈവേ യാത്രയ്ക്ക് ക്ലോസ്ഡ് സെഡാൻ', badgeClass: 'bg-sky-500/20 text-sky-200 border-sky-400/40' },
  { id: 'suv_tourer', category: 'cars', nameMl: 'SUV ടൂറർ കാർ', nameEn: 'SUV Tourer', subtitleMl: 'മലയോര റോഡിനും കുടുംബയാത്രയ്ക്കും', badgeClass: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40' },
  { id: 'ev_hatch', category: 'cars', nameMl: 'ഇലക്ട്രിക് EV കാർ', nameEn: 'Electric EV Car', subtitleMl: 'ശബ്ദരഹിത ഇക്കോ-ഫ്രണ്ട്‌ലി കാർ', badgeClass: 'bg-teal-500/20 text-teal-200 border-teal-400/40' },
  { id: 'compact_city', category: 'cars', nameMl: 'കോംപാക്റ്റ് ഹാച്ച്ബാക്ക്', nameEn: 'Compact Hatchback', subtitleMl: 'ചെറുറോഡുകളിലും കവലകളിലും വേഗത', badgeClass: 'bg-cyan-500/20 text-cyan-200 border-cyan-400/40' },
  { id: 'executive_van', category: 'cars', nameMl: 'എക്സിക്യൂട്ടീവ് ടൂറിസ്റ്റ് വാൻ', nameEn: 'Executive Van', subtitleMl: 'ഗ്രൂപ്പ് പഠനയാത്രയ്ക്ക് വലിയ വാൻ', badgeClass: 'bg-indigo-500/20 text-indigo-200 border-indigo-400/40' },
  { id: 'skssf_jeep', category: 'cars', nameMl: 'അനൗൺസ്‌മെന്റ് ജീപ്പ്', nameEn: 'Announcement Jeep', subtitleMl: 'മഹല്ല് റോഡ് അനൗൺസ്‌മെന്റ് ജീപ്പ്', badgeClass: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40', dispatchKind: 'skssf_jeep' },
  { id: 'highland_jeep', category: 'cars', nameMl: '4×4 മലയോര ജീപ്പ്', nameEn: '4x4 Highland Jeep', subtitleMl: 'കുന്നിൻചെരിവുകളിലും ചുരത്തിലും', badgeClass: 'bg-lime-500/20 text-lime-200 border-lime-400/40' },
  { id: 'car_taxi', category: 'cars', nameMl: 'കാർ ടാക്സി (സൗജന്യം)', nameEn: 'Car Taxi', subtitleMl: 'നിങ്ങളുടെ അരികിലേക്ക് ടാക്സി വിളിക്കൂ', badgeClass: 'bg-amber-500/20 text-amber-200 border-amber-400/40', dispatchKind: 'car_taxi' },
  { id: 'auto_taxi', category: 'cars', nameMl: 'ഓട്ടോ ടാക്സി (സൗജന്യം)', nameEn: 'Auto Taxi', subtitleMl: 'മഞ്ഞ-കറുപ്പ് 3-ചക്ര ഓപ്പൺ ഓട്ടോറിക്ഷ', badgeClass: 'bg-yellow-500/20 text-yellow-200 border-yellow-400/40', dispatchKind: 'auto_taxi' },

  // Transit: KSRTC Buses & Trains
  { id: 'ksrtc_fast', category: 'transit', nameMl: 'KSRTC ഫാസ്റ്റ് പാസഞ്ചർ ബസ്', nameEn: 'KSRTC Fast Bus', subtitleMl: 'ഓരോ 2 കി.മീ. ബസ് സ്റ്റോപ്പിലും നിർത്തും · ഡ്രൈവ് / ഓട്ടോ-റൈഡ്', badgeClass: 'bg-rose-500/20 text-rose-200 border-rose-400/40', dispatchKind: 'kerala_bus' },
  { id: 'ksrtc_super', category: 'transit', nameMl: 'KSRTC സൂപ്പർ ഫാസ്റ്റ് ബസ്', nameEn: 'KSRTC Super Fast', subtitleMl: 'ഹൈവേ എക്സ്പ്രസ് ബസ് സർവീസ്', badgeClass: 'bg-orange-500/20 text-orange-200 border-orange-400/40', dispatchKind: 'kerala_bus' },
  { id: 'vande_bharat_train', category: 'transit', nameMl: 'വന്ദേ ഭാരത് & പാസഞ്ചർ ട്രെയിൻ', nameEn: 'Vande Bharat Express', subtitleMl: 'ഡ്യുവൽ പ്ലാറ്റ്‌ഫോം എക്സ്പ്രസ് റെയിൽവേ', badgeClass: 'bg-sky-500/20 text-sky-200 border-sky-400/40' },

  // Water Vessels (Boats, Water Metro, Ships, Unarmed Naval)
  { id: 'rescue_boat', category: 'water', nameMl: 'സ്പീഡ് ബോട്ട്', nameEn: 'Speed Boat', subtitleMl: 'നദി, കനാൽ, കടൽ യാത്ര (വെള്ളത്തിൽ മാത്രം)', badgeClass: 'bg-blue-500/20 text-blue-200 border-blue-400/40' },
  { id: 'water_metro', category: 'water', nameMl: 'വാട്ടർ മെട്രോ കാറ്റമറാൻ', nameEn: 'Water Metro Ferry', subtitleMl: 'ഇലക്ട്രിക് ജലയാന സർവീസ്', badgeClass: 'bg-teal-500/20 text-teal-200 border-teal-400/40', dispatchKind: 'shuttle_boat' },
  { id: 'ocean_container', category: 'water', nameMl: 'ഓഷ്യൻ കണ്ടെയ്നർ കപ്പൽ', nameEn: 'Container Ship', subtitleMl: '7 ഭൂഖണ്ഡങ്ങളിലേക്ക് കടൽ യാത്ര', badgeClass: 'bg-cyan-500/20 text-cyan-200 border-cyan-400/40' },
  { id: 'ocean_cruise', category: 'water', nameMl: 'ക്രൂയിസ് ലൈനർ കപ്പൽ', nameEn: 'Cruise Liner', subtitleMl: 'ഫാമിലി ടൂറിസ്റ്റ് കടൽ കപ്പൽ', badgeClass: 'bg-sky-500/20 text-sky-200 border-sky-400/40' },
  { id: 'ocean_yacht', category: 'water', nameMl: 'ലക്ഷ്വറി യാച്ച്', nameEn: 'Luxury Yacht', subtitleMl: 'തീരദേശ യാത്രാ യാച്ച്', badgeClass: 'bg-indigo-500/20 text-indigo-200 border-indigo-400/40' },
  { id: 'naval_patrol_unarmed', category: 'water', nameMl: 'നേവൽ റെസ്ക്യൂ കപ്പൽ (ആയുധരഹിതം)', nameEn: 'Unarmed Naval Rescue Ship', subtitleMl: 'സമുദ്ര പര്യവേക്ഷണ & സുരക്ഷാ കപ്പൽ (ആയുധങ്ങളില്ല)', badgeClass: 'bg-slate-600/35 text-slate-100 border-slate-400/50' },

  // Air Vehicles
  { id: 'helicopter', category: 'air', nameMl: 'റെസ്ക്യൂ ഹെലികോപ്റ്റർ (റോപ്പ് ബോർഡിംഗ്)', nameEn: 'Overhead Helicopter', subtitleMl: 'നേരിട്ട് മുകളിലേക്ക് വന്ന് റോപ്പ് വഴി കയറാം', badgeClass: 'bg-violet-500/20 text-violet-200 border-violet-400/40', dispatchKind: 'shuttle_helicopter' },
  { id: 'seaplane', category: 'air', nameMl: 'ആംഫിബിയസ് സീപ്ലെയിൻ', nameEn: 'Seaplane', subtitleMl: 'കടലിൽ നിന്ന് പറന്നുയരുന്ന ജലവിമാനം', badgeClass: 'bg-cyan-500/20 text-cyan-200 border-cyan-400/40' },
  { id: 'private_jet', category: 'air', nameMl: 'പ്രൈവറ്റ് ജെറ്റ്', nameEn: 'Private Jet', subtitleMl: 'വേഗമേറിയ എയർപോർട്ട് ജെറ്റ് യാത്ര', badgeClass: 'bg-amber-500/20 text-amber-200 border-amber-400/40' },
  { id: 'cargo_plane', category: 'air', nameMl: 'കാർഗോ ട്രാൻസ്പോർട്ട് വിമാനം', nameEn: 'Cargo Plane', subtitleMl: 'ദുരിതാശ്വാസ സാമഗ്രി വിമാനം', badgeClass: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40' },
  { id: 'passenger_airliner', category: 'air', nameMl: 'പാസഞ്ചർ എയർലൈനർ', nameEn: 'Passenger Airliner', subtitleMl: 'വലിയ അന്താരാഷ്ട്ര യാത്രാവിമാനം', badgeClass: 'bg-sky-500/20 text-sky-200 border-sky-400/40' },

  // Civic Service & Non-Lethal Defense Exploration (Zero weapons/attacks)
  { id: 'ambulance', category: 'service', nameMl: 'സഹചാരി ആംബുലൻസ്', nameEn: 'Ambulance', subtitleMl: 'എമർജൻസി മെഡിക്കൽ സേവനം', badgeClass: 'bg-rose-500/20 text-rose-200 border-rose-400/40', dispatchKind: 'ambulance' },
  { id: 'fireforce', category: 'service', nameMl: 'ഫയർ ഫോഴ്സ് റെസ്ക്യൂ', nameEn: 'Fire Force', subtitleMl: 'അഗ്നിരക്ഷാ & ജലപീരങ്കി സേവനം', badgeClass: 'bg-red-500/20 text-red-200 border-red-400/40', dispatchKind: 'fireforce' },
  { id: 'military_tank_unarmed', category: 'service', nameMl: 'ആർമേഡ് എക്സ്പ്ലോറർ ടാങ്ക് (ആയുധരഹിതം)', nameEn: 'Unarmed Explorer Tank', subtitleMl: 'മിലിട്ടറി ബേസ് പ്രദർശന & പര്യവേക്ഷണ വാഹനം (വെടിവെപ്പില്ല)', badgeClass: 'bg-olive-600/25 bg-emerald-900/50 text-lime-200 border-lime-400/40' },
  { id: 'military_jeep_unarmed', category: 'service', nameMl: 'ബേസ് ടാക്റ്റിക്കൽ ജീപ്പ് (ആയുധരഹിതം)', nameEn: 'Unarmed Base Jeep', subtitleMl: 'മിലിട്ടറി ക്യാമ്പ് പര്യവേക്ഷണ 4×4 ജീപ്പ്', badgeClass: 'bg-emerald-900/50 text-emerald-200 border-emerald-400/40' },
  { id: 'military_plane_unarmed', category: 'service', nameMl: 'ബേസ് റീക്കൺ വിമാനം (ആയുധരഹിതം)', nameEn: 'Unarmed Recon Plane', subtitleMl: 'ആകാശ നിരീക്ഷണ വിമാനം (ആയുധങ്ങളില്ല)', badgeClass: 'bg-slate-700/60 text-sky-200 border-sky-400/40' },
];

export const VehicleTypeIcon: React.FC<{ id: TransportVehicleActionId; className?: string }> = ({
  id,
  className = 'w-6 h-6 shrink-0',
}) => {
  switch (id) {
    case 'auto_taxi':
      // Authentic 3-Wheel Open-Sided Yellow-Black Auto-Taxi (1 front wheel + open side + curved yellow canopy!)
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <path d="M7 11 C7 8 10 7 15 7 L22 7 C24.5 7 26 9 26 12 L26 21 L22 21 L22 14 L12 14 L12 21 L6 21 L7 15 Z" fill="#facc15" stroke="#fde047" strokeWidth="1.2" />
          <path d="M6 17 L12 17 L12 21 L26 21 L26 23 L6 23 Z" fill="#0f172a" />
          <rect x="7" y="10" width="4.5" height="5" rx="1" fill="#38bdf8" opacity="0.8" />
          <circle cx="9.5" cy="24" r="3" fill="#1e293b" stroke="#facc15" strokeWidth="1.4" />
          <circle cx="22.5" cy="24" r="3" fill="#1e293b" stroke="#facc15" strokeWidth="1.4" />
        </svg>
      );
    case 'helicopter':
      // Distinct Helicopter with overhead main rotor + tail boom & tail rotor + landing skids
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <line x1="4" y1="7" x2="28" y2="7" stroke="#c4b5fd" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="16" y1="7" x2="16" y2="12" stroke="#94a3b8" strokeWidth="2" />
          <path d="M9 14 C9 12 12 11 17 11 C21 11 23 13 24 16 L24 19 C24 20.5 22 21 19 21 L12 21 C10 21 9 19.5 9 18 Z" fill="#8b5cf6" />
          <path d="M17 12.5 L22.5 13.5 L22.5 17 L17 17 Z" fill="#38bdf8" />
          <line x1="9" y1="16" x2="3" y2="15" stroke="#a78bfa" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="3" y1="12" x2="3" y2="18" stroke="#e2e8f0" strokeWidth="1.6" strokeLinecap="round" />
          <line x1="11" y1="24" x2="24" y2="24" stroke="#cbd5e1" strokeWidth="1.8" strokeLinecap="round" />
          <line x1="14" y1="21" x2="13" y2="24" stroke="#cbd5e1" strokeWidth="1.5" />
          <line x1="20" y1="21" x2="21" y2="24" stroke="#cbd5e1" strokeWidth="1.5" />
        </svg>
      );
    case 'seaplane':
      // High-Wing Floatplane with Twin Pontoons
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <line x1="5" y1="11" x2="27" y2="11" stroke="#22d3ee" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M6 17 L23 15 L27 17 L23 19 L6 18 Z" fill="#f8fafc" />
          <path d="M6 17 L4 12 L8 15 Z" fill="#06b6d4" />
          <path d="M9 23 L24 23 L26 24.5 L8 24.5 Z" fill="#0284c7" />
          <line x1="13" y1="18.5" x2="13" y2="23" stroke="#94a3b8" strokeWidth="1.4" />
          <line x1="20" y1="18.5" x2="20" y2="23" stroke="#94a3b8" strokeWidth="1.4" />
        </svg>
      );
    case 'private_jet':
    case 'cargo_plane':
    case 'passenger_airliner':
    case 'military_plane_unarmed':
      // Swept-Wing Aircraft
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <path d="M4 17 L24 15 C27 15 29 16 29 17 C29 18 27 19 24 19 L4 18 Z" fill="#e2e8f0" />
          <path d="M12 16 L17 7 L20 7 L17 16 Z" fill="#38bdf8" />
          <path d="M12 18 L17 25 L20 25 L17 18 Z" fill="#0284c7" />
          <path d="M5 17 L3 11 L6 11 L8 16 Z" fill="#f59e0b" />
        </svg>
      );
    case 'ksrtc_fast':
    case 'ksrtc_super':
      // KSRTC Bus
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <rect x="3" y="9" width="26" height="13" rx="2.5" fill={id === 'ksrtc_fast' ? '#dc2626' : '#ea580c'} />
          <rect x="5" y="11" width="22" height="5" rx="1" fill="#bae6fd" />
          <rect x="3" y="17.5" width="26" height="2" fill="#facc15" />
          <circle cx="9" cy="23.5" r="2.6" fill="#0f172a" stroke="#e2e8f0" strokeWidth="1.2" />
          <circle cx="23" cy="23.5" r="2.6" fill="#0f172a" stroke="#e2e8f0" strokeWidth="1.2" />
        </svg>
      );
    case 'vande_bharat_train':
      // Aerodynamic Vande Bharat Express Bullet Train with Pantograph
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <path d="M9 10 L13 6 L17 10" stroke="#94a3b8" strokeWidth="1.4" />
          <path d="M3 11 L21 11 C25 11 29 15 29 19 L29 21 L3 21 Z" fill="#f8fafc" />
          <path d="M3 18 L28.5 18 L28.5 20.5 L3 20.5 Z" fill="#f97316" />
          <path d="M6 13 L23 13 L25.5 16 L6 16 Z" fill="#0f172a" />
          <line x1="2" y1="23.5" x2="30" y2="23.5" stroke="#64748b" strokeWidth="1.6" />
        </svg>
      );
    case 'rescue_boat':
    case 'water_metro':
    case 'ocean_yacht':
      // Boat / Water Metro / Yacht
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <path d="M4 18 L28 18 L24 23 L7 23 Z" fill={id === 'water_metro' ? '#14b8a6' : '#38bdf8'} />
          <path d="M9 18 L12 12 L21 12 L23 18 Z" fill="#f8fafc" />
          <rect x="13" y="13.5" width="7" height="2.6" rx="0.6" fill="#0284c7" />
          <path d="M3 25.5 Q9 23.5 16 25.5 T29 25.5" stroke="#38bdf8" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case 'ocean_container':
    case 'ocean_cruise':
    case 'naval_patrol_unarmed':
      // Ocean Ship / Cruise / Unarmed Rescue Vessel
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <path d="M3 18 L29 18 L25 23.5 L6 23.5 Z" fill={id === 'naval_patrol_unarmed' ? '#64748b' : '#0284c7'} />
          <rect x="6" y="13" width="6" height="5" rx="0.6" fill="#f97316" />
          <rect x="13" y="13" width="6" height="5" rx="0.6" fill="#10b981" />
          <rect x="20" y="9" width="5" height="9" rx="0.8" fill="#f8fafc" />
          <path d="M3 26 Q10 24 16 26 T29 26" stroke="#38bdf8" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case 'ambulance':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <rect x="4" y="10" width="20" height="12" rx="2" fill="#f8fafc" />
          <path d="M24 13 L28 15 L28 22 L24 22 Z" fill="#e2e8f0" />
          <rect x="13" y="8" width="4" height="2" rx="0.8" fill="#ef4444" />
          <path d="M12 13 V19 M9 16 H15" stroke="#ef4444" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="9.5" cy="23.5" r="2.5" fill="#0f172a" stroke="#cbd5e1" strokeWidth="1.2" />
          <circle cx="23.5" cy="23.5" r="2.5" fill="#0f172a" stroke="#cbd5e1" strokeWidth="1.2" />
        </svg>
      );
    case 'fireforce':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <rect x="3" y="11" width="25" height="11" rx="2" fill="#dc2626" />
          <line x1="5" y1="9" x2="21" y2="9" stroke="#facc15" strokeWidth="2.2" strokeLinecap="round" />
          <rect x="21" y="13" width="5" height="4" rx="0.6" fill="#bae6fd" />
          <circle cx="9" cy="23.5" r="2.6" fill="#0f172a" stroke="#fca5a5" strokeWidth="1.2" />
          <circle cx="23" cy="23.5" r="2.6" fill="#0f172a" stroke="#fca5a5" strokeWidth="1.2" />
        </svg>
      );
    case 'military_tank_unarmed':
      // Unarmed Tracked Explorer Tank with Radar Dome (ZERO gun barrel!)
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <rect x="5" y="18" width="22" height="6" rx="3" fill="#365314" stroke="#a3e635" strokeWidth="1.3" />
          <path d="M7 18 L10 13 L22 13 L25 18 Z" fill="#4d7c0f" />
          <circle cx="16" cy="11" r="2.6" fill="#84cc16" />
          <line x1="16" y1="6.5" x2="16" y2="9" stroke="#d9f99d" strokeWidth="1.6" />
        </svg>
      );
    case 'car_taxi':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <rect x="13" y="8" width="6" height="2.4" rx="0.8" fill="#facc15" />
          <path d="M5 17 L9 11 L22 11 L26 17 L28 18 L28 22 L4 22 L4 18 Z" fill="#f8fafc" />
          <rect x="4" y="17.5" width="24" height="2" fill="#facc15" />
          <circle cx="9.5" cy="23.5" r="2.5" fill="#0f172a" stroke="#facc15" strokeWidth="1.2" />
          <circle cx="22.5" cy="23.5" r="2.5" fill="#0f172a" stroke="#facc15" strokeWidth="1.2" />
        </svg>
      );
    case 'skssf_jeep':
    case 'highland_jeep':
    case 'suv_tourer':
    case 'military_jeep_unarmed':
      // Boxy 4x4 Jeep / SUV
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <path d="M5 12 L21 12 L23 16 L27 16.5 L27 22 L5 22 Z" fill={id === 'military_jeep_unarmed' ? '#4d7c0f' : '#10b981'} />
          <rect x="7" y="13.5" width="5" height="3.5" rx="0.6" fill="#bae6fd" />
          <rect x="14" y="13.5" width="6" height="3.5" rx="0.6" fill="#bae6fd" />
          <circle cx="10" cy="23.5" r="2.8" fill="#0f172a" stroke="#cbd5e1" strokeWidth="1.3" />
          <circle cx="22.5" cy="23.5" r="2.8" fill="#0f172a" stroke="#cbd5e1" strokeWidth="1.3" />
        </svg>
      );
    case 'executive_van':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <path d="M4 11 L23 11 L28 16 L28 22 L4 22 Z" fill="#6366f1" />
          <rect x="6" y="13" width="6" height="4" rx="0.6" fill="#c7d2fe" />
          <rect x="14" y="13" width="6" height="4" rx="0.6" fill="#c7d2fe" />
          <circle cx="9.5" cy="23.5" r="2.5" fill="#0f172a" stroke="#c7d2fe" strokeWidth="1.2" />
          <circle cx="22.5" cy="23.5" r="2.5" fill="#0f172a" stroke="#c7d2fe" strokeWidth="1.2" />
        </svg>
      );
    case 'ev_hatch':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <path d="M5 17 L9 12 L21 12 L26 17 L28 18 L28 22 L4 22 L4 18 Z" fill="#14b8a6" />
          <path d="M16.5 13 L13.5 17 H16 L15 20.5 L18.5 16 H16 Z" fill="#fef08a" />
          <circle cx="9.5" cy="23.5" r="2.5" fill="#0f172a" stroke="#99f6e4" strokeWidth="1.2" />
          <circle cx="22.5" cy="23.5" r="2.5" fill="#0f172a" stroke="#99f6e4" strokeWidth="1.2" />
        </svg>
      );
    default:
      // Family Sedan / Compact Hatchback
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <path d="M4 17 L9 12 L21 12 L25 17 L28 18 L28 22 L4 22 Z" fill="#38bdf8" />
          <path d="M10 13.5 L20 13.5 L22.5 16.5 L8 16.5 Z" fill="#0f172a" />
          <circle cx="9.5" cy="23.5" r="2.5" fill="#0f172a" stroke="#e2e8f0" strokeWidth="1.2" />
          <circle cx="22.5" cy="23.5" r="2.5" fill="#0f172a" stroke="#e2e8f0" strokeWidth="1.2" />
        </svg>
      );
  }
};

interface PhoneTransportAppProps {
  playerX: number;
  playerZ: number;
  onSetGpsRoute: (x: number, z: number, labelMl: string, mode: 'walking' | 'driving' | 'transit') => void;
  onDispatchServiceVehicle: (kind: DispatchServiceKind) => void;
  onSelectTransportVehicle?: (actionId: TransportVehicleActionId) => void;
  onNotifyToast: (msgMl: string) => void;
  onClosePhone: () => void;
}

export const PhoneTransportApp: React.FC<PhoneTransportAppProps> = ({
  playerX,
  playerZ,
  onSetGpsRoute,
  onDispatchServiceVehicle,
  onSelectTransportVehicle,
  onNotifyToast,
  onClosePhone,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [category, setCategory] = useState<TransportCategoryId>('all');
  const [stationTab, setStationTab] = useState<'vehicles' | 'metro' | 'monorail' | 'rail'>('vehicles');
  const [locationRevealed, setLocationRevealed] = useState(false);

  const metroStations = useMemo(
    () => ELEVATED_TRANSIT_STATIONS.filter((s) => s.lineId === 'metro'),
    []
  );
  const monoStations = useMemo(
    () => ELEVATED_TRANSIT_STATIONS.filter((s) => s.lineId === 'monorail'),
    []
  );
  const nearestMetro = useMemo(
    () => findNearestElevatedStation(playerX, playerZ, 9999, 'metro'),
    [playerX, playerZ]
  );
  const nearestMono = useMemo(
    () => findNearestElevatedStation(playerX, playerZ, 9999, 'monorail'),
    [playerX, playerZ]
  );

  const filteredVehicles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return TRANSPORT_CATALOG.filter((item) => {
      if (category !== 'all' && item.category !== category) return false;
      if (!q) return true;
      return (
        item.nameMl.toLowerCase().includes(q) ||
        item.nameEn.toLowerCase().includes(q) ||
        item.subtitleMl.toLowerCase().includes(q)
      );
    });
  }, [searchQuery, category]);

  const handleDispatch = (kind: DispatchServiceKind, toastMl: string) => {
    onDispatchServiceVehicle(kind);
    onNotifyToast(toastMl);
    onClosePhone();
  };

  const handleLaunchVehicle = (entry: TransportCatalogEntry) => {
    if (onSelectTransportVehicle) {
      onSelectTransportVehicle(entry.id);
      onClosePhone();
      return;
    }
    if (entry.dispatchKind) {
      handleDispatch(entry.dispatchKind, `🚗 ${entry.nameMl} നിങ്ങളുടെ അരികിലേക്ക് പുറപ്പെട്ടു!`);
    } else {
      onNotifyToast(`🚗 ${entry.nameMl} തിരഞ്ഞെടുത്തു!`);
      onClosePhone();
    }
  };

  const renderStationCard = (st: ElevatedStationSpec) => {
    const dist = Math.round(Math.hypot(st.x - playerX, st.z - playerZ));
    return (
      <div
        key={st.id}
        className="rounded-xl bg-slate-900 border border-slate-800 p-2 flex items-center justify-between gap-2"
      >
        <div className="min-w-0">
          <div className="text-[11px] font-black text-white truncate">{st.shortMl}</div>
          <div className="text-[9.5px] text-slate-400 truncate">
            {st.subtitleMl} · {dist} മീ.
          </div>
        </div>
        <button
          type="button"
          onClick={() => onSetGpsRoute(st.liftX, st.liftZ, st.shortMl, 'transit')}
          className="px-2.5 min-h-[34px] rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[10px] font-black inline-flex items-center gap-1 shrink-0 cursor-pointer"
        >
          <Navigation className="w-3 h-3" />
          <span>റൂട്ട്</span>
        </button>
      </div>
    );
  };

  return (
    <div className="flex flex-col h-full bg-slate-950 text-slate-100 overflow-y-auto p-2.5 space-y-2.5">
      <div>
        <h3 className="text-xs font-black text-white">ട്രാൻസ്പോർട്ട് &amp; വാഹന ഫ്ലീറ്റ്</h3>
        <p className="text-[9.5px] text-slate-400">
          വാഹനങ്ങൾ, KSRTC ബസ്, മെട്രോ, മോണോറെയിൽ, കപ്പലുകൾ &amp; വിമാനങ്ങൾ (100% സൗജന്യം)
        </p>
      </div>

      {/* Live Search Input */}
      <div className="relative">
        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => {
            setSearchQuery(e.target.value);
            if (stationTab !== 'vehicles') setStationTab('vehicles');
          }}
          placeholder="വാഹനം തിരയൂ (ഉദാ: KSRTC, SUV, Jet, Ship, Tank)..."
          className="w-full pl-8 pr-7 py-1.5 rounded-xl bg-slate-900 border border-slate-700 focus:border-emerald-400 outline-none text-[11px] font-bold text-white placeholder:text-slate-500"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            aria-label="തിരച്ചിൽ മായ്ക്കാം"
            className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Top Mode Tabs */}
      <div className="grid grid-cols-4 gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800">
        {(
          [
            { id: 'vehicles', label: 'വാഹനങ്ങൾ' },
            { id: 'metro', label: 'മെട്രോ' },
            { id: 'monorail', label: 'മോണോ' },
            { id: 'rail', label: 'റെയിൽവേ' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setStationTab(t.id)}
            className={`py-1.5 rounded-lg text-[10px] font-black cursor-pointer ${
              stationTab === t.id ? 'bg-emerald-400 text-slate-950' : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Location-First Public Transit Gate (Always requires 1-tap location check before live schedules) */}
      {(stationTab !== 'vehicles' || category === 'transit') && (
        <div className="rounded-xl bg-slate-900 border border-sky-500/45 p-2.5 space-y-2">
          {!locationRevealed ? (
            <div className="space-y-2 text-center">
              <div className="text-[10.5px] font-black text-sky-200">
                അടുത്തുള്ള KSRTC ബസ്, മെട്രോ, മോണോറെയിൽ, ട്രെയിൻ സമയക്രമം കാണാൻ ആദ്യം നിങ്ങളുടെ ലൊക്കേഷൻ പങ്കുവെക്കൂ.
              </div>
              <button
                type="button"
                onClick={() => {
                  setLocationRevealed(true);
                  onNotifyToast('📍 ലൊക്കേഷൻ സ്ഥിരീകരിച്ചു — തത്സമയ ബസ്/മെട്രോ/ട്രെയിൻ വിവരങ്ങൾ ലഭ്യമായി!');
                }}
                className="w-full min-h-[38px] rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-[11px] font-black flex items-center justify-center gap-1.5 cursor-pointer shadow"
              >
                <MapPin className="w-4 h-4 shrink-0" />
                <span>📍 ലൊക്കേഷൻ പരിശോധിക്കുക / പങ്കുവെക്കുക</span>
              </button>
            </div>
          ) : (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[10px] font-black text-emerald-300">
                <span>✅ തത്സമയ പൊതുഗതാഗത വിവരങ്ങൾ</span>
                <button
                  type="button"
                  onClick={() => setLocationRevealed(false)}
                  className="text-[9.5px] text-slate-400 hover:text-white cursor-pointer"
                >
                  മറയ്ക്കാം
                </button>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <div className="rounded-lg bg-slate-950 border border-slate-800 p-1.5">
                  <div className="text-[10px] font-black text-rose-300">🚌 KSRTC ഫാസ്റ്റ് ബസ്</div>
                  <div className="text-[9px] text-slate-300">അടുത്ത ബസ്: 2 മിനിറ്റിനുള്ളിൽ</div>
                </div>
                <div className="rounded-lg bg-slate-950 border border-slate-800 p-1.5">
                  <div className="text-[10px] font-black text-teal-300">🚇 {nearestMetro?.station.shortMl ?? 'മെട്രോ'}</div>
                  <div className="text-[9px] text-slate-300">അടുത്ത ട്രെയിൻ: 4 മിനിറ്റ്</div>
                </div>
                <div className="rounded-lg bg-slate-950 border border-slate-800 p-1.5">
                  <div className="text-[10px] font-black text-amber-300">🚝 {nearestMono?.station.shortMl ?? 'മോണോറെയിൽ'}</div>
                  <div className="text-[9px] text-slate-300">അടുത്ത സർവീസ്: 6 മിനിറ്റ്</div>
                </div>
                <div className="rounded-lg bg-slate-950 border border-slate-800 p-1.5">
                  <div className="text-[10px] font-black text-sky-300">🚄 വന്ദേ ഭാരത് എക്സ്പ്രസ്</div>
                  <div className="text-[9px] text-slate-300">പ്ലാറ്റ്‌ഫോം 1 · 8 മിനിറ്റ്</div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {stationTab === 'vehicles' && (
        <>
          {/* Category Filter Chips */}
          <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
            {(
              [
                { id: 'all', label: 'എല്ലാം', Icon: Compass },
                { id: 'cars', label: 'കാർ/ജീപ്പ്', Icon: Car },
                { id: 'transit', label: 'ബസ്/ട്രെയിൻ', Icon: Bus },
                { id: 'water', label: 'കപ്പൽ/ബോട്ട്', Icon: Anchor },
                { id: 'air', label: 'വിമാനം/ഹെലി', Icon: Plane },
                { id: 'service', label: 'സേവനം/ബേസ്', Icon: Shield },
              ] as const
            ).map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setCategory(id)}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[9.5px] font-black whitespace-nowrap border cursor-pointer shrink-0 ${
                  category === id
                    ? 'bg-sky-400 text-slate-950 border-white'
                    : 'bg-slate-900 text-slate-300 border-slate-700 hover:bg-slate-800'
                }`}
              >
                <Icon className="w-3 h-3 shrink-0" />
                <span>{label}</span>
              </button>
            ))}
          </div>

          {/* Filtered Enclosed Vehicle List */}
          <div className="space-y-1.5">
            {filteredVehicles.length === 0 ? (
              <div className="rounded-xl bg-slate-900 border border-slate-800 p-4 text-center text-[11px] text-slate-400">
                തിരഞ്ഞ വാഹനം കണ്ടെത്തിയില്ല.
              </div>
            ) : (
              filteredVehicles.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => handleLaunchVehicle(v)}
                  className="w-full rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-emerald-400/60 p-2 flex items-center justify-between gap-2 text-left cursor-pointer transition-colors"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-slate-950/90 border border-slate-800 flex items-center justify-center shrink-0">
                      <VehicleTypeIcon id={v.id} className="w-6 h-6" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[11px] font-black text-white truncate">{v.nameMl}</div>
                      <div className="text-[9.5px] text-slate-400 truncate">{v.subtitleMl}</div>
                    </div>
                  </div>
                  <span className={`px-2 py-1 rounded-lg border text-[9px] font-black shrink-0 ${v.badgeClass}`}>
                    കയറൂ
                  </span>
                </button>
              ))
            )}
          </div>
        </>
      )}

      {stationTab === 'metro' && locationRevealed && (
        <div className="space-y-1.5">
          <button
            type="button"
            onClick={() =>
              handleDispatch(
                'shuttle_metro',
                `🚇 ${nearestMetro?.station.shortMl ?? 'മെട്രോ സ്റ്റേഷൻ'} ലക്ഷ്യമാക്കി ടാക്സി പുറപ്പെട്ടു!`
              )
            }
            className="w-full rounded-xl bg-teal-500/20 hover:bg-teal-500/30 border border-teal-400/55 p-2 text-left cursor-pointer flex items-center justify-between gap-2"
          >
            <div className="flex items-center gap-1.5 text-teal-300 font-black text-[11px]">
              <TrainFront className="w-4 h-4 shrink-0" />
              <span>അടുത്തുള്ള മെട്രോയിലേക്ക് ടാക്സി ({nearestMetro?.station.shortMl})</span>
            </div>
          </button>
          {metroStations.map(renderStationCard)}
        </div>
      )}

      {stationTab === 'monorail' && locationRevealed && (
        <div className="space-y-1.5">
          <button
            type="button"
            onClick={() =>
              handleDispatch(
                'shuttle_monorail',
                `🚝 ${nearestMono?.station.shortMl ?? 'മോണോറെയിൽ സ്റ്റേഷൻ'} ലക്ഷ്യമാക്കി ടാക്സി പുറപ്പെട്ടു!`
              )
            }
            className="w-full rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/55 p-2 text-left cursor-pointer flex items-center justify-between gap-2"
          >
            <div className="flex items-center gap-1.5 text-amber-300 font-black text-[11px]">
              <TramFront className="w-4 h-4 shrink-0" />
              <span>അടുത്തുള്ള മോണോറെയിലിലേക്ക് ടാക്സി ({nearestMono?.station.shortMl})</span>
            </div>
          </button>
          {monoStations.map(renderStationCard)}
        </div>
      )}

      {stationTab === 'rail' && locationRevealed && (
        <div className="space-y-1.5">
          <div className="text-[10px] font-bold text-sky-300">
            ഡ്യുവൽ പ്ലാറ്റ്‌ഫോം റെയിൽവേ സ്റ്റേഷനുകൾ (മുകളിലെ പ്ലാറ്റ്‌ഫോമിൽ ATM ടിക്കറ്റ്)
          </div>
          {STATION_PLATFORM_ZONES.map((st) => (
            <div
              key={st.id}
              className="rounded-xl bg-slate-900 border border-slate-800 p-2 flex items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <div className="text-[11px] font-black text-white truncate">{st.nameMl}</div>
                <div className="text-[9.5px] text-slate-400">
                  {Math.round(Math.hypot(st.kioskX - playerX, st.kioskZ - playerZ))} മീ.
                </div>
              </div>
              <button
                type="button"
                onClick={() => onSetGpsRoute(st.kioskX, st.kioskZ, st.nameMl, 'transit')}
                className="px-2.5 min-h-[32px] rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-[10px] font-black cursor-pointer"
              >
                റൂട്ട്
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
