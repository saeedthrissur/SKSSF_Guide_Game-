import type {
  AirportHubSpec,
  InterStateRegionId,
} from '../../../world/regions/globeHierarchy';
import type { SeaPortId } from '../../../vehicles/marine/ocean-ships/oceanNavigation';

export interface InteractiveGlobe3DModalProps {
  open: boolean;
  onClose: () => void;
  activeRegionId: InterStateRegionId;
  playerX?: number;
  playerZ?: number;
  onSelectRegion: (regionId: InterStateRegionId, labelMl?: string) => void;
  onFlyToAirport: (airport: AirportHubSpec) => void;
  onSailToContinentPort?: (portId: SeaPortId) => void;
  onTeleportToCoords?: (x: number, z: number, labelMl: string) => void;
  onOpenFullMap?: () => void;
}

export interface GlobeStateRef {
  targetLat: number;
  targetLon: number;
  curLat: number;
  curLon: number;
  targetZoom: number;
  curZoom: number;
  solarHour: number;
  autoSpin: boolean;
  playerLat: number;
  playerLon: number;
  isDragging: boolean;
  lastPointerX: number;
  lastPointerY: number;
}
