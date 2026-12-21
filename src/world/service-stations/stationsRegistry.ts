import {
  MAHALLU_LANDMARKS,
  sampleEdgeAtT,
  type MahalluEdgeId,
} from '../../utils/mahalluLoopRoute';
import { resolveSafeLandPlacement } from '../infrastructure/roads/spatialClearanceGuard';
import { ORGANIZATION_OFFICE_SPECS } from '../buildings/organization-offices/organizationOffices3D';

export type ServiceStationKind =
  | 'vehicle_wash'
  | 'paint_shop'
  | 'mechanic_garage'
  | 'ship_drydock';

export interface ServiceStationSpec {
  id: string;
  kind: ServiceStationKind;
  nameMl: string;
  actionLabelMl: string;
  x: number;
  z: number;
  headingRad: number;
  radiusM: number;
  marineOnly?: boolean;
  roadAnchorX?: number;
  roadAnchorZ?: number;
}

export interface PaintSwatchSpec {
  id: string;
  labelMl: string;
  hex: number;
  cssHex: string;
}

export const VEHICLE_PAINT_SWATCHES: readonly PaintSwatchSpec[] = [
  { id: 'emerald', labelMl: 'എമറാൾഡ് പച്ച', hex: 0x047857, cssHex: '#047857' },
  { id: 'royal_blue', labelMl: 'റോയൽ നീല', hex: 0x1d4ed8, cssHex: '#1d4ed8' },
  { id: 'pearl_white', labelMl: 'പേൾ വൈറ്റ്', hex: 0xf8fafc, cssHex: '#f8fafc' },
  { id: 'amber_gold', labelMl: 'ഗോൾഡ് ആംബർ', hex: 0xd97706, cssHex: '#d97706' },
  { id: 'ruby_red', labelMl: 'റൂബി ചുവപ്പ്', hex: 0xbe123c, cssHex: '#be123c' },
  { id: 'sapphire_teal', labelMl: 'സഫയർ ടിൽ', hex: 0x0e7490, cssHex: '#0e7490' },
] as const;

function buildSafeRoadStation(
  id: string,
  kind: Exclude<ServiceStationKind, 'ship_drydock'>,
  nameMl: string,
  actionLabelMl: string,
  edgeId: MahalluEdgeId,
  t: number,
  side: -1 | 1,
  offsetM: number
): ServiceStationSpec {
  const sample = sampleEdgeAtT(edgeId, t);
  const rawX = sample.x + sample.rx * side * offsetM;
  const rawZ = sample.z + sample.rz * side * offsetM;
  const safe = resolveSafeLandPlacement(rawX, rawZ, 7.5, 'standard_building');

  // Guard against touching any landmark or organization office
  let fx = safe.x;
  let fz = safe.z;
  const hitLm = MAHALLU_LANDMARKS.some((lm) => Math.hypot(lm.x - fx, lm.z - fz) < 20);
  const hitOrg = ORGANIZATION_OFFICE_SPECS.some((o) => {
    const os = sampleEdgeAtT(o.edgeId, o.t);
    const ox = os.x + os.rx * o.side * o.offsetM;
    const oz = os.z + os.rz * o.side * o.offsetM;
    return Math.hypot(ox - fx, oz - fz) < 20;
  });
  if (hitLm || hitOrg) {
    fx += sample.rx * side * 6;
    fz += sample.rz * side * 6;
  }

  return {
    id,
    kind,
    nameMl,
    actionLabelMl,
    x: Math.round(fx * 10) / 10,
    z: Math.round(fz * 10) / 10,
    headingRad: Math.atan2(sample.x - fx, sample.z - fz),
    radiusM: 12.5,
    roadAnchorX: sample.x,
    roadAnchorZ: sample.z,
  };
}

export const SERVICE_STATION_SPECS: readonly ServiceStationSpec[] = [
  buildSafeRoadStation(
    'service_vehicle_wash',
    'vehicle_wash',
    'വാഹന വാഷ് സ്റ്റേഷൻ',
    '🧼 വാഹനം വാഷ് ചെയ്യൂ',
    'c1_outer_s',
    0.34,
    1,
    22.5
  ),
  buildSafeRoadStation(
    'service_paint_shop',
    'paint_shop',
    'ഓട്ടോ പെയിന്റ് ബൂത്ത്',
    '🎨 പെയിന്റ് നിറം മാറ്റൂ',
    'c2_outer_right',
    0.36,
    1,
    22.5
  ),
  buildSafeRoadStation(
    'service_mechanic_garage',
    'mechanic_garage',
    'മെക്കാനിക് & EV ഗാരേജ്',
    '🔧 മെക്കാനിക് സർവീസ് & ഫ്യുവൽ',
    'c2_outer_right',
    0.66,
    1,
    22.5
  ),
  {
    id: 'service_ship_drydock',
    kind: 'ship_drydock',
    nameMl: 'കപ്പൽ & ബോട്ട് ഡ്രൈഡോക്ക്',
    actionLabelMl: '⚓ ഡ്രൈഡോക്ക് ഹൾ സർവീസ് & ഫ്യുവൽ',
    x: 214,
    z: 486,
    headingRad: -0.32,
    radiusM: 28,
    marineOnly: true,
  },
];

export function findNearbyServiceStation(
  x: number,
  z: number,
  inWaterOrAirMarine: boolean
): ServiceStationSpec | null {
  let closest: { spec: ServiceStationSpec; dist: number } | null = null;
  for (const st of SERVICE_STATION_SPECS) {
    if (st.marineOnly && !inWaterOrAirMarine) continue;
    if (!st.marineOnly && inWaterOrAirMarine) continue;
    const d = Math.hypot(x - st.x, z - st.z);
    if (d <= st.radiusM && (!closest || d < closest.dist)) {
      closest = { spec: st, dist: d };
    }
  }
  return closest?.spec ?? null;
}
