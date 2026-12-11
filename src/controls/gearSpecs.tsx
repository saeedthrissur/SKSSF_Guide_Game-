import React from "react";
import { ArrowUp, Check, Compass, CornerUpLeft, CornerUpRight, RefreshCw } from "lucide-react";
import type { JeepGearMode } from "../components/AnnouncementJeep3DScene";
import type { NavigationGuidance } from "../utils/mahalluLoopRoute";

export type DrivingTutorialStepId = 'start_engine' | 'free_steer' | 'nav_map' | 'rules_sidebar';

export const DRIVING_TUTORIAL_STEPS: {
  id: DrivingTutorialStepId;
  stepNum: number;
  title: string;
  hint: string;
  target: 'engine' | 'gas' | 'minimap' | 'sidebar';
}[] = [
  {
    id: 'start_engine',
    stepNum: 1,
    title: 'വണ്ടി സ്റ്റാർട്ട് ആക്കാം',
    hint: 'താഴെയുള്ള പച്ച "START" ബട്ടൺ തൊട്ട് ജീപ്പ് ഓൺ ആക്കൂ. ഓൺ ആയാൽ ഡ്രൈവിംഗ് കൺട്രോളുകൾ തെളിയും!',
    target: 'engine',
  },
  {
    id: 'free_steer',
    stepNum: 2,
    title: 'സ്വതന്ത്ര സ്റ്റിയറിംഗ് & റൗണ്ട് എബൗട്ട്',
    hint: 'വളവുകളിൽ വണ്ടി സ്വയം തിരിയില്ല — സ്റ്റിയറിംഗ് തിരിക്കുമ്പോൾ മാത്രം തിരിയും! റൗണ്ട് എബൗട്ടിലും ടി-ജംഗ്ഷനിലും ഇഷ്ടമുള്ള റോഡിലേക്ക് തിരിയാം; ഫുട്പാത്തിൽ കയറിയാൽ ഔട്ട് ആകും.',
    target: 'gas',
  },
  {
    id: 'nav_map',
    stepNum: 3,
    title: 'നാവിഗേഷനും വലിയ പ്രധാന മാപ്പും',
    hint: 'ഇടതു മുകളിലെ ചെറിയ നാവിഗേഷൻ മാപ്പ് ഇനി പോകാത്ത റോഡിലേക്കുള്ള വഴി കാണിക്കും. അതിൽ തൊട്ടാൽ വലിയ പ്രധാന മാപ്പ് തുറന്ന് മുഴുവൻ റൂട്ടും കാണാം!',
    target: 'minimap',
  },
  {
    id: 'rules_sidebar',
    stepNum: 4,
    title: 'ട്രാഫിക് നിയമങ്ങളും സൈഡ് ബാറും',
    hint: 'ചുവപ്പ് സിഗ്നൽ, സ്കൂൾ/ആശുപത്രി (25 km/h & മൈക്ക് OFF) എന്നിവ പാലിച്ച് എല്ലാ റോഡുകളിലും പ്രചരണം എത്തിക്കൂ. ക്യാമറയും സ്റ്റിയറിംഗ് മോഡും സൈഡ് ബാറിലുണ്ട്.',
    target: 'sidebar',
  },
];

export const GEAR_ORDER: JeepGearMode[] = ['P', 'R', 'N', 'D', 'S'];


export function computeDisplayGearLabel(gear: JeepGearMode, speedKmh: number): string {
  const abs = Math.abs(speedKmh);
  if (gear === 'P' || gear === 'R' || gear === 'N') return gear;
  if (gear === 'S') {
    const step = abs < 14 ? 1 : abs < 30 ? 2 : abs < 48 ? 3 : abs < 64 ? 4 : 5;
    return `S${step}`;
  }
  const step = abs < 12 ? 1 : abs < 26 ? 2 : abs < 42 ? 3 : 4;
  return `D${step}`;
}

export function TurnIconBadge({ icon }: { icon: NavigationGuidance['turnIcon'] }) {
  if (icon === 'left') return <CornerUpLeft className="w-3 h-3 text-blue-300 shrink-0" />;
  if (icon === 'right') return <CornerUpRight className="w-3 h-3 text-blue-300 shrink-0" />;
  if (icon === 'roundabout') return <Compass className="w-3 h-3 text-amber-300 shrink-0" />;
  if (icon === 'uturn') return <RefreshCw className="w-3 h-3 text-amber-300 shrink-0" />;
  if (icon === 'done') return <Check className="w-3 h-3 text-emerald-300 shrink-0" />;
  return <ArrowUp className="w-3 h-3 text-blue-300 shrink-0" />;
}

/** Crisp recognizable Masjid Dome + Twin Minarets + Crescent SVG badge for Minimap & Full Map */

