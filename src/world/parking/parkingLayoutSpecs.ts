/**
 * Pure TypeScript Layout Specs for Aligned Building Parking Lots
 * & Doorless Open House Garage Areas (no Three.js imports).
 */
import {
  MAHALLU_LANDMARKS,
  RAILWAY_WORLD_SPEC,
  minDistanceToAnyRoad,
  sampleEdgeAtT,
} from '../../utils/mahalluLoopRoute';
import { ORGANIZATION_OFFICE_SPECS } from '../buildings/organization-offices/organizationOffices3D';
import { SERVICE_STATION_SPECS } from '../service-stations/stationsRegistry';
import { ELEVATED_TRANSIT_STATIONS } from '../infrastructure/metro/metroSpecs';
import { WATERSIDE_HOUSE_SPECS } from '../procedural/watersideHouses3D';

export interface ParkingLotSpec {
  id: string;
  labelMl: string;
  category: 'landmark' | 'office' | 'service' | 'railway' | 'metro' | 'monorail';
  x: number;
  z: number;
  headingRad: number;
  slots: number;
  slotWidthM: number;
  slotDepthM: number;
}

export interface OpenHouseGarageSpec {
  id: string;
  x: number;
  z: number;
  headingRad: number;
  widthM: number;
  depthM: number;
}

export function buildBuildingParkingLots(): ParkingLotSpec[] {
  const lots: ParkingLotSpec[] = [];

  // 1. Mahallu Landmarks (aligned laterally with >= 6.0m clearance from every building wall!)
  const landmarkLateralMap: Record<string, number> = {
    masjid: 14.2,
    madrasa: 14.0,
    auditorium: -14.0,
    supermarket: 13.4,
    hospital: 13.4,
    school: 13.6,
    fire_station: 13.0,
    general_madrasa: 12.8,
    sahachari_center: 12.4,
    skssf_office: 12.2,
    samastha_office: 12.2,
    library: 12.0,
    construction_site: 12.2,
  };
  for (const lm of MAHALLU_LANDMARKS) {
    if (lm.id === 'petrol_pump') continue;
    const lateral = landmarkLateralMap[lm.id] ?? 13.5;
    const front = 8.5;
    const fwdX = Math.sin(lm.headingRad);
    const fwdZ = Math.cos(lm.headingRad);
    const rightX = Math.cos(lm.headingRad);
    const rightZ = -Math.sin(lm.headingRad);
    lots.push({
      id: `park_lm_${lm.id}`,
      labelMl: `${lm.shortMl} പാർക്കിംഗ്`,
      category: 'landmark',
      x: lm.x + fwdX * front + rightX * lateral,
      z: lm.z + fwdZ * front + rightZ * lateral,
      headingRad: lm.headingRad,
      slots: lm.id === 'auditorium' || lm.id === 'masjid' || lm.id === 'hospital' || lm.id === 'school' ? 3 : 2,
      slotWidthM: 3.1,
      slotDepthM: 5.4,
    });
  }

  // 2. Organization Offices (5 offices)
  for (const office of ORGANIZATION_OFFICE_SPECS) {
    const s = sampleEdgeAtT(office.edgeId, office.t);
    const ox = s.x + s.rx * office.side * office.offsetM;
    const oz = s.z + s.rz * office.side * office.offsetM;
    const headingRad = Math.atan2(s.x - ox, s.z - oz);
    const fwdX = Math.sin(headingRad);
    const fwdZ = Math.cos(headingRad);
    const rightX = Math.cos(headingRad);
    const rightZ = -Math.sin(headingRad);
    lots.push({
      id: `park_org_${office.id}`,
      labelMl: `${office.titleMl} പാർക്കിംഗ്`,
      category: 'office',
      x: ox + fwdX * 7.5 + rightX * 10.2,
      z: oz + fwdZ * 7.5 + rightZ * 10.2,
      headingRad,
      slots: 2,
      slotWidthM: 3.0,
      slotDepthM: 5.2,
    });
  }

  // 3. Road Service Stations (customer bays)
  for (const st of SERVICE_STATION_SPECS) {
    if (st.marineOnly) continue;
    const fwdX = Math.sin(st.headingRad);
    const fwdZ = Math.cos(st.headingRad);
    const rightX = Math.cos(st.headingRad);
    const rightZ = -Math.sin(st.headingRad);
    lots.push({
      id: `park_svc_${st.id}`,
      labelMl: `${st.nameMl} പാർക്കിംഗ്`,
      category: 'service',
      x: st.x + fwdX * 7.0 + rightX * 9.8,
      z: st.z + fwdZ * 7.0 + rightZ * 9.8,
      headingRad: st.headingRad,
      slots: 2,
      slotWidthM: 3.1,
      slotDepthM: 5.4,
    });
  }

  // 4. Railway Passenger Stations A (East) & B (South) — dedicated multi-slot commuter lots
  for (const rst of RAILWAY_WORLD_SPEC.stations) {
    if (rst.id === 'station_north') {
      lots.push({
        id: 'park_rail_station_north',
        labelMl: 'ഈസ്റ്റ് റെയിൽവേ സ്റ്റേഷൻ പാർക്കിംഗ്',
        category: 'railway',
        x: rst.buildingX - 18,
        z: rst.buildingZ + 22,
        headingRad: -Math.PI * 0.5,
        slots: 6,
        slotWidthM: 3.0,
        slotDepthM: 5.5,
      });
    } else {
      lots.push({
        id: 'park_rail_station_south',
        labelMl: 'സൗത്ത് റെയിൽവേ സ്റ്റേഷൻ പാർക്കിംഗ്',
        category: 'railway',
        x: rst.buildingX + 24,
        z: rst.buildingZ - 14,
        headingRad: Math.PI,
        slots: 6,
        slotWidthM: 3.0,
        slotDepthM: 5.5,
      });
    }
  }

  // 5. Elevated Metro & Monorail Stations (commuter parking pads clear of lift doors & tracks)
  for (const mst of ELEVATED_TRANSIT_STATIONS) {
    const shiftX = mst.x >= 0 ? -16 : 16;
    const shiftZ = mst.z >= 0 ? -14 : 14;
    const px = mst.x + shiftX;
    const pz = mst.z + shiftZ;
    if (minDistanceToAnyRoad(px, pz) < 7.0) continue;
    lots.push({
      id: `park_transit_${mst.id}`,
      labelMl: `${mst.nameMl} പാർക്കിംഗ്`,
      category: mst.lineId === 'metro' ? 'metro' : 'monorail',
      x: px,
      z: pz,
      headingRad: Math.atan2(-shiftX, -shiftZ),
      slots: 3,
      slotWidthM: 3.0,
      slotDepthM: 5.2,
    });
  }

  return lots;
}

/**
 * Generates strictly doorless open garage areas (concrete pad + 4 slim pillars + flat canopy roof;
 * ZERO doors, ZERO shutters, ZERO enclosing walls, ZERO interiors) beside houses.
 */
export function buildOpenHouseGarages(
  placedHouseCoords: ReadonlyArray<{ x: number; z: number }>,
  existingLots: ReadonlyArray<ParkingLotSpec>
): OpenHouseGarageSpec[] {
  const garages: OpenHouseGarageSpec[] = [];

  // All 6 Waterside Kairali houses get an aligned open garage area beside their driveway
  for (const wh of WATERSIDE_HOUSE_SPECS) {
    const yaw = Math.atan2(wh.roadConnectX - wh.x, wh.roadConnectZ - wh.z);
    const rightX = Math.cos(yaw);
    const rightZ = -Math.sin(yaw);
    const gx = wh.x + rightX * 7.2;
    const gz = wh.z + rightZ * 7.2;
    if (minDistanceToAnyRoad(gx, gz) < 6.0) continue;
    garages.push({
      id: `garage_${wh.id}`,
      x: gx,
      z: gz,
      headingRad: yaw,
      widthM: 4.4,
      depthM: 5.6,
    });
  }

  // Sample residential houses from main Mahallu neighborhoods for open doorless garage bays
  const maxNeighborhoodGarages = 18;
  for (let i = 0; i < placedHouseCoords.length && garages.length < WATERSIDE_HOUSE_SPECS.length + maxNeighborhoodGarages; i++) {
    if (i % 3 !== 0) continue;
    const h = placedHouseCoords[i];
    // Try placing open bay offset slightly along +X/-X away from roads and other lots
    const candidateOffsets: ReadonlyArray<[number, number]> = [
      [7.4, 0],
      [-7.4, 0],
      [0, 7.4],
      [0, -7.4],
    ];
    for (const [ox, oz] of candidateOffsets) {
      const gx = h.x + ox;
      const gz = h.z + oz;
      if (minDistanceToAnyRoad(gx, gz) < 8.5) continue;
      const hitsLot = existingLots.some((lot) => Math.hypot(gx - lot.x, gz - lot.z) < 15.0);
      const hitsGarage = garages.some((g) => Math.hypot(gx - g.x, gz - g.z) < 16.0);
      const hitsHouse = placedHouseCoords.some(
        (other, j) => j !== i && Math.hypot(gx - other.x, gz - other.z) < 9.5
      );
      if (hitsLot || hitsGarage || hitsHouse) continue;
      garages.push({
        id: `garage_house_${i}`,
        x: gx,
        z: gz,
        headingRad: Math.atan2(-ox, -oz),
        widthM: 4.2,
        depthM: 5.4,
      });
      break;
    }
  }

  return garages;
}

let _cachedDrivableLots: ParkingLotSpec[] | null = null;

/**
 * Checks whether (x, z) sits on any marked building parking lot, station parking lot,
 * peaceful base tarmac & East gate driveway spur, or harbor staging yard so vehicles
 * parked in legal bays can ALWAYS drive smoothly out onto the road network.
 */
export function isInsideMarkedParkingOrGarage(
  x: number,
  z: number,
  extraPadM = 2.0
): boolean {
  if (!_cachedDrivableLots) {
    _cachedDrivableLots = buildBuildingParkingLots();
  }
  for (let i = 0; i < _cachedDrivableLots.length; i++) {
    const lot = _cachedDrivableLots[i];
    const halfW = lot.slots * lot.slotWidthM * 0.5 + extraPadM;
    const halfD = lot.slotDepthM * 0.5 + extraPadM + 2.2;
    const dx = x - lot.x;
    const dz = z - lot.z;
    if (dx * dx + dz * dz > (halfW + halfD) * (halfW + halfD)) continue;
    const fwdX = Math.sin(lot.headingRad);
    const fwdZ = Math.cos(lot.headingRad);
    const rightX = Math.cos(lot.headingRad);
    const rightZ = -Math.sin(lot.headingRad);
    const lf = dx * fwdX + dz * fwdZ;
    const lr = dx * rightX + dz * rightZ;
    if (Math.abs(lr) <= halfW && Math.abs(lf) <= halfD) return true;
  }
  // Peaceful Unarmed Base tarmac pad (265, -265) + East gatehouse driveway spur -> x=340
  if (x >= 225 && x <= 305 && z >= -299 && z <= -231) return true;
  if (x >= 300 && x <= 345 && z >= -272 && z <= -258) return true;
  // Harbor mobile crane apron
  if (x >= 210 && x <= 258 && z >= 460 && z <= 496) return true;
  // Boat jetty road apron
  if (Math.hypot(x - -248, z - 222) <= 14) return true;
  return false;
}

