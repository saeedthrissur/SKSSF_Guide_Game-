/**
 * Vending Machine Placements & Proximity Registry
 * Registers dynamic Fresh Mart / station booths plus public off-road placements.
 */

import { MAHALLU_LANDMARKS } from '../../../utils/mahalluLoopRoute';
import { RAILWAY_WORLD_SPEC } from '../../../utils/mahalluLoopRoute';
import { minDistanceToAnyRoad } from '../../../utils/mahalluLoopRoute';
import { ELEVATED_TRANSIT_STATIONS } from '../../infrastructure/metro/metroSpecs';

export interface PlacedVendingMachineSpec {
  id: string;
  x: number;
  y: number;
  z: number;
  rotY: number;
  locationMl: string;
  locationAr: string;
  /** Optional scene group tag; e.g. supermarket interior hides outside */
  attachGroup?: 'world' | 'supermarket_interior';
}

const dynamicVendingMachines: PlacedVendingMachineSpec[] = [];

export function resetDynamicVendingMachines(): void {
  dynamicVendingMachines.length = 0;
}

export function registerVendingMachineSpot(spec: PlacedVendingMachineSpec): void {
  for (const existing of dynamicVendingMachines) {
    if (Math.hypot(existing.x - spec.x, existing.z - spec.z) < 4.0) return;
  }
  dynamicVendingMachines.push(spec);
}

/** Static public transit, station, supermarket, and park vending machine locations */
export function buildFixedPublicVendingSpots(): PlacedVendingMachineSpec[] {
  const spots: PlacedVendingMachineSpec[] = [];

  // 1) Supermarket inside & front porch (derived from MAHALLU_LANDMARKS)
  const sm = MAHALLU_LANDMARKS.find((l) => l.id === 'supermarket');
  if (sm) {
    const cosH = Math.cos(sm.headingRad);
    const sinH = Math.sin(sm.headingRad);
    const toWorld = (lx: number, lz: number) => ({
      x: sm.x + lx * cosH + lz * sinH,
      z: sm.z - lx * sinH + lz * cosH,
    });
    const interiorSpot = toWorld(-6.3, 2.2);
    spots.push({
      id: 'vm_supermarket_inside',
      x: interiorSpot.x,
      y: 0.42,
      z: interiorSpot.z,
      rotY: sm.headingRad + Math.PI * 0.5,
      locationMl: 'സൂപ്പർമാർക്കറ്റ് അകവശം',
      locationAr: 'دَاخِلَ السُّوبَرْمَارْكِتِ',
      attachGroup: 'supermarket_interior',
    });
    const porchSpot = toWorld(-5.2, 5.15);
    spots.push({
      id: 'vm_supermarket_porch',
      x: porchSpot.x,
      y: 0.42,
      z: porchSpot.z,
      rotY: sm.headingRad,
      locationMl: 'സൂപ്പർമാർക്കറ്റ് കവാടം',
      locationAr: 'مَدْخَلُ السُّوبَرْمَارْكِتِ',
      attachGroup: 'world',
    });
  }

  // 2) Railway Stations A & B platform plazas
  for (const st of RAILWAY_WORLD_SPEC.stations) {
    const cosH = Math.cos(st.headingRad);
    const sinH = Math.sin(st.headingRad);
    const wx = st.x + 8.6 * cosH + 14.0 * sinH;
    const wz = st.z - 8.6 * sinH + 14.0 * cosH;
    if (minDistanceToAnyRoad(wx, wz) >= 7.5) {
      spots.push({
        id: `vm_rail_${st.id}`,
        x: wx,
        y: 0.08,
        z: wz,
        rotY: st.headingRad - Math.PI * 0.5,
        locationMl: st.nameMl,
        locationAr: 'مَحَطَّةُ الْقِطَارِ',
        attachGroup: 'world',
      });
    }
  }

  // 3) Metro & Monorail Ground Plazas (beside lift lobbies, strictly clear of roads)
  for (let i = 0; i < Math.min(4, ELEVATED_TRANSIT_STATIONS.length); i++) {
    const ms = ELEVATED_TRANSIT_STATIONS[i];
    const yaw = Math.atan2(ms.x - ms.liftX, ms.z - ms.liftZ);
    const candX = ms.liftX - Math.sin(yaw) * 4.5 + Math.cos(yaw) * 3.4;
    const candZ = ms.liftZ - Math.cos(yaw) * 4.5 - Math.sin(yaw) * 3.4;
    if (minDistanceToAnyRoad(candX, candZ) >= 7.2) {
      spots.push({
        id: `vm_transit_${ms.id}`,
        x: candX,
        y: 0.08,
        z: candZ,
        rotY: yaw,
        locationMl: ms.shortMl,
        locationAr: 'مَحَطَّةُ الْمِتْرُو',
        attachGroup: 'world',
      });
    }
  }

  // 4) Key Public Parks & Bus Stops (strictly clear of roads >= 8.5m)
  const publicSpots: Array<{
    id: string;
    x: number;
    z: number;
    rotY: number;
    ml: string;
    ar: string;
  }> = [
    {
      id: 'vm_bus_north',
      x: -17.8,
      z: -158.2,
      rotY: Math.PI * 0.5,
      ml: 'നോർത്ത് ബസ് സ്റ്റോപ്പ് പ്ലാസ',
      ar: 'مَوْقِفُ الْحَافِلَاتِ الشَّمَالِيُّ',
    },
    {
      id: 'vm_bus_central',
      x: 17.8,
      z: -52.2,
      rotY: -Math.PI * 0.5,
      ml: 'മലബാർ സെൻട്രൽ ബസ് സ്റ്റോപ്പ്',
      ar: 'مَوْقِفُ الْحَافِلَاتِ الْمَرْكَزِيُّ',
    },
    {
      id: 'vm_river_park_west',
      x: -241.5,
      z: 49.5,
      rotY: Math.PI * 0.5,
      ml: 'പുഴയോര പാർക്ക് (വടക്ക്)',
      ar: 'حَدِيقَةُ النَّهْرِ',
    },
    {
      id: 'vm_albayan_plaza',
      x: 470.0,
      z: 19.8,
      rotY: -Math.PI * 0.5,
      ml: 'അൽ-ബയാൻ ടൗൺഷിപ്പ് പ്ലാസ',
      ar: 'سَاحَةُ الْبَيَانِ',
    },
    {
      id: 'vm_ksrtc_service_plaza',
      x: 339.5,
      z: -48.0,
      rotY: -Math.PI * 0.5,
      ml: 'കെ.എസ്.ആർ.ടി.സി ടെർമിനൽ · NH-66 സർവീസ് പ്ലാസ',
      ar: 'مَحَطَّةُ الْحَافِلَاتِ · مَجَّانًا',
    },
  ];
  for (const ps of publicSpots) {
    if (minDistanceToAnyRoad(ps.x, ps.z) >= 8.5) {
      spots.push({
        id: ps.id,
        x: ps.x,
        y: 0.08,
        z: ps.z,
        rotY: ps.rotY,
        locationMl: ps.ml,
        locationAr: ps.ar,
        attachGroup: 'world',
      });
    }
  }

  return spots;
}

export function getAllVendingMachineSpots(): PlacedVendingMachineSpec[] {
  return [...buildFixedPublicVendingSpots(), ...dynamicVendingMachines];
}

export function findNearbyVendingMachine(
  x: number,
  z: number,
  y: number,
  maxDist = 3.8
): PlacedVendingMachineSpec | null {
  if (y > 3.5) return null;
  let best: PlacedVendingMachineSpec | null = null;
  let bestD = maxDist;
  for (const vm of getAllVendingMachineSpots()) {
    const d = Math.hypot(x - vm.x, z - vm.z);
    if (d < bestD) {
      bestD = d;
      best = vm;
    }
  }
  return best;
}
