import type { Jeep2DPose } from '../../../components/AnnouncementJeep3DScene';
import type { VisitedPlaceTimelineEntry } from '../../../storage/visitedPlacesTimelineStore';
import type { NavigationGuidance } from '../../../utils/mahalluLoopRoute';
import type { GpsTravelMode } from '../../../world/regions/malabarPlacesRegistry';

export type MapDestinationAction = 'pin' | 'auto_travel' | 'spawn';

export interface CustomMapDestinationSelection {
  x: number;
  z: number;
  labelMl: string;
  mode: GpsTravelMode;
  startAutoRide?: boolean;
  action?: MapDestinationAction;
}

export interface PinnedTargetState {
  x: number;
  z: number;
  labelMl: string;
  subtitleMl?: string;
}

export interface FullMainMapModalProps {
  jeepPose: Jeep2DPose;
  coveredBits: boolean[];
  drivenWithoutMicBits: boolean[];
  rivalSegmentColors?: Record<number, string>;
  rivalPositions?: Array<{ id: string; x: number; z: number; colorHex: string; label: string }>;
  showRoadCoverage?: boolean;
  missedMicCount: number;
  completedBays: string[];
  nextTargetPoint?: { x: number; z: number } | null;
  activeCustomDestination?: { x: number; z: number; labelMl: string; mode: GpsTravelMode } | null;
  visitedTimeline?: VisitedPlaceTimelineEntry[];
  onClearTimeline?: () => void;
  azanActive: boolean;
  masjidGateOpen?: boolean;
  madrasaGateOpen?: boolean;
  freeRoam?: boolean;
  coveragePct: number;
  navigationOn: boolean;
  navGuidance: NavigationGuidance;
  trafficClockSec: number;
  onToggleNavigation: () => void;
  onSelectCustomDestination?: (dest: CustomMapDestinationSelection | null) => void;
  onOpen3DGlobe?: () => void;
  pinAutoRidePromptMl?: string | null;
  onClose: () => void;
}
