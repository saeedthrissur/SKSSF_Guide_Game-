/**
 * Distinct Vehicle Mission Stops & Mission Route Planner
 * Handles routing for Ambulance, Fire Force, JCB Excavator & Rescue Helicopter.
 */

import {
  EDGE_TABLES,
  MAHALLU_LANDMARKS,
  sampleEdgeAtT,
  type MahalluEdgeId,
  type MahalluLandmarkSpec,
  type NavigationGuidance,
} from '../../world/roads/roadNetworkSpecs';
import { queryRoadSurface } from '../../world/roads/roadElevationQueries';
import {
  assembleNavigationPolyline,
  computeFirstJunctionTurn,
  extractRouteTurnMarkers,
  getEdgeSamplePolyline,
  runForwardFirstDijkstra,
} from './bayPlanner';

export type VehicleStopKind =
  | 'newspaper_house'
  | 'parcel_drop'
  | 'notice_stop'
  | 'medicine_pickup'
  | 'medicine_drop'
  | 'fire_ladder'
  | 'flood_drop'
  | 'debris_clear';

export interface VehicleMissionStopSpec {
  id: string;
  labelMl: string;
  shortMl: string;
  actionLabelMl: string;
  doneToastMl: string;
  edgeId: MahalluEdgeId;
  t: number;
  side: 1 | -1;
  x: number;
  z: number;
  propX: number;
  propZ: number;
  facingRad: number;
  radiusM: number;
  kind: VehicleStopKind;
  requiresStop?: boolean;
}

function makeVehicleStop(
  id: string,
  labelMl: string,
  shortMl: string,
  actionLabelMl: string,
  doneToastMl: string,
  edgeId: MahalluEdgeId,
  t: number,
  side: 1 | -1,
  kind: VehicleStopKind,
  opts?: { roadOffsetM?: number; propOffsetM?: number; radiusM?: number; requiresStop?: boolean }
): VehicleMissionStopSpec {
  const s = sampleEdgeAtT(edgeId, t);
  const roadOff = opts?.roadOffsetM ?? 2.8;
  const propOff = opts?.propOffsetM ?? 14.5;
  const x = s.x + s.rx * side * roadOff;
  const z = s.z + s.rz * side * roadOff;
  const propX = s.x + s.rx * side * propOff;
  const propZ = s.z + s.rz * side * propOff;
  const facingRad = Math.atan2(s.x - propX, s.z - propZ);
  return {
    id,
    labelMl,
    shortMl,
    actionLabelMl,
    doneToastMl,
    edgeId,
    t,
    side,
    x,
    z,
    propX,
    propZ,
    facingRad,
    radiusM: opts?.radiusM ?? 9.5,
    kind,
    requiresStop: opts?.requiresStop ?? true,
  };
}

function makeLandmarkStop(
  id: string,
  landmarkId: MahalluLandmarkSpec['id'],
  labelMl: string,
  shortMl: string,
  actionLabelMl: string,
  doneToastMl: string,
  kind: VehicleStopKind,
  opts?: { radiusM?: number; requiresStop?: boolean }
): VehicleMissionStopSpec {
  const lm = MAHALLU_LANDMARKS.find((item) => item.id === landmarkId)!;
  const s = sampleEdgeAtT(lm.edgeId, lm.t);
  return {
    id,
    labelMl,
    shortMl,
    actionLabelMl,
    doneToastMl,
    edgeId: lm.edgeId,
    t: lm.t,
    side: lm.side,
    x: s.x + s.rx * lm.side * 3.0,
    z: s.z + s.rz * lm.side * 3.0,
    propX: lm.x,
    propZ: lm.z,
    facingRad: lm.headingRad,
    radiusM: opts?.radiusM ?? 11.5,
    kind,
    requiresStop: opts?.requiresStop ?? true,
  };
}

export type DistinctVehicleMissionKey =
  | 'ambulance'
  | 'fireforce'
  | 'jcb'
  | 'helicopter';

export const MAHALLU_VEHICLE_MISSION_STOPS: Record<
  DistinctVehicleMissionKey,
  VehicleMissionStopSpec[]
> = {
  ambulance: [
    makeLandmarkStop(
      'amb_pick_med',
      'hospital',
      'ആശുപത്രി ഫാർമസി (മരുന്ന് ശേഖരിക്കൂ)',
      'ആശുപത്രി ഫാർമസി',
      '💊 മരുന്ന് എടുക്കൂ',
      '💊 അടിയന്തര മെഡിക്കൽ സപ്ലൈ & മരുന്നുകൾ ആംബുലൻസിൽ കയറ്റി!',
      'medicine_pickup',
      { radiusM: 12.0 }
    ),
    makeLandmarkStop(
      'amb_drop_sahachari',
      'sahachari_center',
      'സഹചാരി മെഡിക്കൽ ഡെസ്ക്',
      'സഹചാരി',
      '💊 മരുന്ന് നൽകൂ',
      '💊 സഹചാരി സെന്ററിൽ മെഡിക്കൽ കിറ്റ് എത്തിച്ചു!',
      'medicine_drop',
      { radiusM: 12.0 }
    ),
    makeLandmarkStop(
      'amb_drop_albirr',
      'madrasa',
      'അൽബിർ ഫസ്റ്റ്-എയ്ഡ് യൂണിറ്റ്',
      'അൽബിർ',
      '💊 മരുന്ന് നൽകൂ',
      '💊 അൽബിർ മദ്രസയിൽ ഫസ്റ്റ്-എയ്ഡ് മരുന്നുകൾ എത്തിച്ചു!',
      'medicine_drop',
      { radiusM: 12.5 }
    ),
    makeLandmarkStop(
      'amb_drop_school',
      'school',
      'മഹല്ല് സ്കൂൾ മെഡിക്കൽ റൂം',
      'സ്കൂൾ',
      '💊 മരുന്ന് നൽകൂ',
      '💊 സ്കൂൾ മെഡിക്കൽ റൂമിലും മരുന്നുകൾ എത്തിച്ചു! മെഡിക്കൽ മിഷൻ പൂർത്തിയായി!',
      'medicine_drop',
      { radiusM: 12.0 }
    ),
  ],
  fireforce: [
    makeLandmarkStop(
      'ff_blaze_site',
      'auditorium',
      'തീപിടുത്ത മേഖല (ഓഡിറ്റോറിയം ബ്ലോക്ക്)',
      'തീപിടുത്ത കെട്ടിടം',
      '🪜 ലാഡർ ഉയർത്തൂ',
      '🚒 ഫയർ ലാഡർ കെട്ടിടത്തിന്റെ മുകളിൽ സ്ഥാപിച്ചു · തീ നിയന്ത്രണവിധേയമാക്കി!',
      'fire_ladder',
      { radiusM: 15.0, requiresStop: false }
    ),
  ],
  jcb: [
    makeLandmarkStop(
      'jcb_1',
      'construction_site',
      'നിർമ്മാണ സ്ഥലം (മണ്ണ് നീക്കൂ)',
      'നിർമ്മാണ സ്ഥലം',
      '🚜 മണ്ണ് നീക്കൂ',
      '🚜 നിർമ്മാണ സ്ഥലത്തെ റോഡ് തടസ്സം നീക്കി!',
      'debris_clear',
      { radiusM: 12.5 }
    ),
    makeVehicleStop(
      'jcb_2',
      'തെക്കൻ കാന വൃത്തിയാക്കൽ',
      'തെക്കൻ കാന',
      '🚜 കാന നീക്കൂ',
      '🚜 തെക്കൻ റോഡിലെ മണ്ണും തടസ്സവും നീക്കി!',
      'c1_outer_s',
      0.58,
      1,
      'debris_clear',
      { propOffsetM: 7.5, radiusM: 11.5 }
    ),
    makeVehicleStop(
      'jcb_3',
      'സെൻട്രൽ കൾവർട്ട് ക്ലിയറിംഗ്',
      'സെൻട്രൽ റോഡ്',
      '🚜 തടസ്സം നീക്കൂ',
      '🚜 സെൻട്രൽ റോഡ് പൂർണ്ണമായി തുറന്നു!',
      'chord_vert_s',
      0.45,
      -1,
      'debris_clear',
      { propOffsetM: 7.5, radiusM: 11.5 }
    ),
    makeVehicleStop(
      'jcb_4',
      'കിഴക്കൻ ഡ്രെയിനേജ് ക്ലിയറിംഗ്',
      'കിഴക്കൻ കാന',
      '🚜 മണ്ണ് നീക്കൂ',
      '🚜 എല്ലാ റോഡ് തടസ്സങ്ങളും നീക്കി! മിഷൻ പൂർത്തിയായി!',
      'c2_bot_mid',
      0.24,
      -1,
      'debris_clear',
      { propOffsetM: 7.5, radiusM: 11.5 }
    ),
  ],
  helicopter: [
    makeVehicleStop(
      'heli_flood_1',
      'പ്രളയ ബാധിത വീട് 1 (വടക്കൻ താഴ്വര)',
      'പ്രളയ വീട് 1',
      '📦 കിറ്റ് ഇറക്കൂ',
      '📦 വീട് 1-ലേക്ക് ദുരിതാശ്വാസ കിറ്റ് ആകാശത്ത് നിന്ന് ഇറക്കി!',
      'chord_vert_n',
      0.28,
      1,
      'flood_drop',
      { roadOffsetM: 12.5, propOffsetM: 13.0, radiusM: 14.5, requiresStop: false }
    ),
    makeVehicleStop(
      'heli_flood_2',
      'പ്രളയ ബാധിത വീട് 2 (പടിഞ്ഞാറൻ കര)',
      'പ്രളയ വീട് 2',
      '📦 കിറ്റ് ഇറക്കൂ',
      '📦 വീട് 2-ലേക്ക് ഭക്ഷ്യ-മരുന്ന് കിറ്റ് എത്തിച്ചു!',
      'c1_outer_n',
      0.66,
      1,
      'flood_drop',
      { roadOffsetM: 12.5, propOffsetM: 13.0, radiusM: 14.5, requiresStop: false }
    ),
    makeVehicleStop(
      'heli_flood_3',
      'പ്രളയ ബാധിത വീട് 3 (മധ്യ കായൽക്കര)',
      'പ്രളയ വീട് 3',
      '📦 കിറ്റ് ഇറക്കൂ',
      '📦 വീട് 3-ലേക്ക് ദുരിതാശ്വാസ ബോക്സ് ഇറക്കി!',
      'chord_vert_s',
      0.52,
      1,
      'flood_drop',
      { roadOffsetM: 12.5, propOffsetM: 13.0, radiusM: 14.5, requiresStop: false }
    ),
    makeVehicleStop(
      'heli_flood_4',
      'പ്രളയ ബാധിത വീട് 4 (തെക്കൻ ഗ്രാമം)',
      'പ്രളയ വീട് 4',
      '📦 കിറ്റ് ഇറക്കൂ',
      '📦 വീട് 4-ലേക്ക് സഹായ കിറ്റ് സുരക്ഷിതമായി ഇറക്കി!',
      'c1_outer_s',
      0.62,
      1,
      'flood_drop',
      { roadOffsetM: 12.5, propOffsetM: 13.0, radiusM: 14.5, requiresStop: false }
    ),
    makeVehicleStop(
      'heli_flood_5',
      'പ്രളയ ബാധിത വീട് 5 (തീരദേശ വീട്)',
      'പ്രളയ വീട് 5',
      '📦 കിറ്റ് ഇറക്കൂ',
      '📦 എല്ലാ പ്രളയ ബാധിത വീടുകളിലും ദുരിതാശ്വാസ കിറ്റുകൾ എത്തിച്ചു!',
      'c2_bot_mid',
      0.46,
      -1,
      'flood_drop',
      { roadOffsetM: 12.5, propOffsetM: 13.0, radiusM: 14.5, requiresStop: false }
    ),
  ],
};

export const MISSION_PROGRESSION_ORDER: readonly DistinctVehicleMissionKey[] = [
  'ambulance',
  'fireforce',
  'jcb',
  'helicopter',
];

export function isEmergencyVehicleMission(missionId: string | null | undefined): boolean {
  return missionId === 'helicopter' || missionId === 'fireforce' || missionId === 'ambulance';
}

export function computeNavigationToMissionStop(
  jeepX: number,
  jeepZ: number,
  jeepHeadingRad: number,
  stop: VehicleMissionStopSpec,
  jeepY = 0,
  isFlying = false
): NavigationGuidance {
  const distDirect = Math.round(Math.hypot(jeepX - stop.x, jeepZ - stop.z));
  if (isFlying || distDirect < 18) {
    return {
      allCovered: false,
      pathPoints: [
        { x: jeepX, z: jeepZ },
        { x: stop.x, z: stop.z },
      ],
      targetEdgeNameMl: stop.labelMl,
      instructionMl:
        distDirect <= stop.radiusM
          ? `${stop.shortMl} എത്തി! '${stop.actionLabelMl}' അമർത്തൂ`
          : `${stop.shortMl}-ലേക്ക് (${distDirect}m)`,
      turnIcon: distDirect <= stop.radiusM ? 'done' : 'straight',
      distToNextTurnM: distDirect,
      remainingSegments: 1,
      targetPoint: { x: stop.x, z: stop.z },
      turnMarkers: [],
    };
  }

  const q = queryRoadSurface(jeepX, jeepZ, jeepY, false, false);
  const curEdge = q.edgeId;
  const curT = q.t;
  const curMeta = EDGE_TABLES[curEdge].meta;
  const jfx = -Math.sin(jeepHeadingRad);
  const jfz = -Math.cos(jeepHeadingRad);
  const movingAlongPlusT = jfx * q.sample.tx + jfz * q.sample.tz >= 0;

  if (curEdge === stop.edgeId && (stop.t - curT) * (movingAlongPlusT ? 1 : -1) >= -0.025) {
    const pathPoints = [
      { x: jeepX, z: jeepZ },
      ...getEdgeSamplePolyline(stop.edgeId, curT, stop.t, 12),
      { x: stop.x, z: stop.z },
    ];
    const distM = Math.round(Math.abs(stop.t - curT) * curMeta.length);
    return {
      allCovered: false,
      pathPoints,
      targetEdgeNameMl: stop.labelMl,
      instructionMl: `${stop.shortMl} മുന്നിൽ (${distM}m) · നിർത്തി '${stop.actionLabelMl}' അമർത്തൂ`,
      turnIcon: 'straight',
      distToNextTurnM: distM,
      remainingSegments: 1,
      targetPoint: { x: stop.x, z: stop.z },
      turnMarkers: extractRouteTurnMarkers(pathPoints),
    };
  }

  const { distNode, firstStepFromJeep } = runForwardFirstDijkstra(curEdge, curT, movingAlongPlusT);
  const targetMeta = EDGE_TABLES[stop.edgeId].meta;
  const costStart = distNode[targetMeta.startNode] + stop.t * targetMeta.length;
  const costEnd = distNode[targetMeta.endNode] + (1 - stop.t) * targetMeta.length;
  const entryNode = costStart <= costEnd ? targetMeta.startNode : targetMeta.endNode;
  const entryT = costStart <= costEnd ? 0 : 1;

  const plan = firstStepFromJeep[entryNode];
  const pathPoints = assembleNavigationPolyline(
    jeepX,
    jeepZ,
    plan,
    stop.edgeId,
    entryT,
    stop.t
  );
  pathPoints.push({ x: stop.x, z: stop.z });
  const turnInfo = computeFirstJunctionTurn(plan, curMeta, stop.edgeId, entryT);

  return {
    allCovered: false,
    pathPoints,
    targetEdgeNameMl: stop.labelMl,
    instructionMl: `${stop.shortMl}: ${turnInfo.firstNode.nameMl} (${turnInfo.distToNode}m) · ${turnInfo.turnWord}`,
    turnIcon: turnInfo.turnIcon,
    distToNextTurnM: turnInfo.distToNode,
    remainingSegments: 1,
    targetPoint: { x: stop.x, z: stop.z },
    turnMarkers: extractRouteTurnMarkers(pathPoints),
  };
}
