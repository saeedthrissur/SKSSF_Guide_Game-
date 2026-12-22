import * as THREE from 'three';
import type React from 'react';
import {
  buildAniconicTrafficMesh,
  type TrafficMeshBundle,
} from '../../vehicles';
import { buildWaterwaysAndMarineWorld, type WaterwaysAndMarineBundle } from '../infrastructure/waterways';
import { buildAirportAndRailwayWorld, type AirportAndRailwayBundle } from '../buildings/airport/airportRailwayWorld3D';
import {
  buildElevatedMetroAndMonorailWorld,
  getPlacedTransitLiftZones,
  type ElevatedMetroWorldBundle,
} from '../infrastructure/metro';
import {
  buildRoadCleanupHazards3D,
  type RoadCleanupHazardsBundle,
} from '../infrastructure/roads/roadCleanupHazards3D';
import {
  buildWaterMetroAndCoastalWorld3D,
  type WaterMetroWorldBundle,
} from '../infrastructure/waterways/waterMetroWorld3D';
import {
  buildPedestrianSkywalks3D,
  type SkywalksWorldBundle,
} from '../infrastructure/roads/skywalksWorld3D';
import { getPlacedSkywalkLifts } from '../infrastructure/roads/skywalkRegistry';
import {
  buildAlBayanTownshipWorld3D,
  type AlBayanTownship3DHandle,
} from '../districts/al-bayan-township/alBayanTownshipWorld3D';
import {
  buildInterStateScenery3D,
  type InterStateSceneryBundle,
} from '../regions/interStateScenery3D';
import {
  buildHistoryScrollsWorld3D,
  type HistoryScrollsWorldBundle,
} from '../infrastructure/roads/historyScrollsWorld3D';
import {
  buildWorldUpgrades2026World3D,
  type WorldUpgrades2026Bundle,
} from '../props/worldUpgrades2026World3D';
import {
  attachVendingMachinesToScene,
  type VendingDispenseAnimHandle,
} from '../props/vendingMachines3D';
import {
  buildWorldContinents3D,
  type WorldContinents3DBundle,
} from '../globe/worldContinents3D';
import {
  buildMechanicalRobotHelper3D,
  type MechanicalRobotHelperBundle,
} from '../../vehicles/helpers/robotHelper3D';
import {
  buildServiceStationsWorld3D,
  type ServiceStationsWorldBundle,
} from '../service-stations/serviceStationsWorld3D';
import { buildFarmingHub3D } from '../farming-hub/farmingHub3D';
import { buildQuarryHub3D } from '../quarry-hub/quarryHub3D';
import { buildBillboardsWorld3D } from '../billboards/billboards3D';
import { buildRoadSignsWorld3D } from '../road-signs/roadSigns3D';
import { createMobileShopMesh } from '../buildings/mobile-shop';
import { buildIrcHighwayWorld3D } from '../highway/ircHighwayWorld3D';
import { buildWatersideHouses3D } from '../procedural/watersideHouses3D';
import { buildTransportStandsWorld3D } from '../stands/transportStandsWorld3D';
import {
  buildActiveEarthSandbox3D,
  type ActiveEarthSandboxHandle,
} from '../sandbox/terrainPhysicsWorld3D';
import {
  buildHouseBuilderWorld3D,
  type HouseBuilderWorldHandle,
} from '../house-builder/houseBuilderWorld3D';
import { buildTeaShopWorld3D } from '../tea-shop/teaShopWorld3D';
import { buildParkingGaragesWorld3D } from '../parking/manifest';
import type { ChunkStreamManager } from '../streaming/ChunkStreamManager';
import type { GraphicsRuntimeProfile } from '../../storage/prefs/graphicsModePrefs';
import type { KeralaBusLiveryId } from '../../vehicles/land/kairali-buses/busSpecs';

export interface StagedWorldTarget {
  waterwaysAndMarine: WaterwaysAndMarineBundle | null;
  airportAndRail: AirportAndRailwayBundle | null;
  elevatedMetro: ElevatedMetroWorldBundle | null;
  roadCleanupHazards: RoadCleanupHazardsBundle | null;
  waterMetroWorld: WaterMetroWorldBundle | null;
  skywalksWorld: SkywalksWorldBundle | null;
  alBayanTownship: AlBayanTownship3DHandle | null;
  interStateScenery: InterStateSceneryBundle | null;
  historyScrollsWorld: HistoryScrollsWorldBundle | null;
  worldUpgrades2026: WorldUpgrades2026Bundle | null;
  vendingMachines: VendingDispenseAnimHandle | null;
  worldContinents3D: WorldContinents3DBundle | null;
  robotHelper: MechanicalRobotHelperBundle | null;
  serviceStations: ServiceStationsWorldBundle | null;
  activeEarthSandbox: ActiveEarthSandboxHandle | null;
  houseBuilder: HouseBuilderWorldHandle | null;
  teaShopCenter: { x: number; z: number } | null;
  placedHouseCoords: Array<{ x: number; z: number }>;
  treeMeshes: { mesh: THREE.InstancedMesh; seeds: { x: number; y: number; z: number; scale: number; rot: number }[] }[];
  supermarketInteriorGroup: THREE.Group | null;
  landmarkGates: Array<{ leftPivot: THREE.Group; rightPivot: THREE.Group }>;
}

export type StagedTrafficKind =
  | 'jeep'
  | 'ambulance'
  | 'fireforce'
  | 'jcb'
  | 'van'
  | 'bus'
  | 'car_taxi'
  | 'auto_taxi';

export interface StagedTrafficSeed {
  id: string;
  kind: StagedTrafficKind;
  colorHex: number;
  driverPeerName?: string;
  busLiveryId?: KeralaBusLiveryId;
}

export interface StagedWorldLoaderParams {
  scene: THREE.Scene;
  world: StagedWorldTarget;
  maxAnisotropy: number;
  texturesToDispose: THREE.Texture[];
  chunkStreamer: ChunkStreamManager;
  trafficVehiclesRef: React.MutableRefObject<StagedTrafficSeed[]>;
  trafficMeshMap: Map<string, TrafficMeshBundle>;
  getActiveProfile: () => GraphicsRuntimeProfile;
  shouldDisableCollectibles: () => boolean;
  isDisposed: () => boolean;
  setLoadStage: (stage: { pct: number; labelMl: string } | null) => void;
  recordDiagnosticEvent: (kind: 'three_raf', err: unknown, ctx?: Record<string, unknown>) => void;
}

export interface StagedWorldLoaderHandle {
  cancelTimers: () => void;
}

/**
 * Breathable 6-Micro-Stage World Boot Pipeline (Stages 2a -> 3b) so GPU VRAM,
 * WebGL shader compiles, and JS GC never spike on preview/mobile Safari.
 */
export function startStagedWorldLoader({
  scene,
  world,
  maxAnisotropy,
  texturesToDispose,
  chunkStreamer,
  trafficVehiclesRef,
  trafficMeshMap,
  getActiveProfile,
  shouldDisableCollectibles,
  isDisposed,
  setLoadStage,
  recordDiagnosticEvent,
}: StagedWorldLoaderParams): StagedWorldLoaderHandle {
  const isIosUa =
    typeof navigator !== 'undefined' && /iPhone|iPad|iPod/i.test(navigator.userAgent || '');
  const stageGap = isIosUa ? 260 : 100;
  const stageTimerIds: number[] = [];
  const scheduleStage = (delayMs: number, fn: () => void) => {
    const tid = window.setTimeout(() => {
      if (isDisposed()) return;
      fn();
    }, delayMs);
    stageTimerIds.push(tid);
  };

  // Stage 2a: Waterways & Marine
  scheduleStage(isIosUa ? 220 : 80, () => {
    if (isDisposed()) return;
    setLoadStage({ pct: 48, labelMl: 'പുഴകളും കായലുകളും കടൽത്തീരവും ലോഡ് ചെയ്യുന്നു...' });
    try {
      const waterwaysAndMarine = buildWaterwaysAndMarineWorld(scene);
      for (const tex of waterwaysAndMarine.texturesToDispose) texturesToDispose.push(tex);
      world.waterwaysAndMarine = waterwaysAndMarine;
    } catch (err) {
      recordDiagnosticEvent('three_raf', err, { stage: 'stage2_waterways' });
    }

    // Stage 2b: Airport, Railway, Twin Tunnels, Overbridge & Kunnummal Mountain
    scheduleStage(stageGap, () => {
      if (isDisposed()) return;
      setLoadStage({ pct: 60, labelMl: 'എയർപോർട്ടും റെയിൽവേയും കുന്നുമ്മൽ മലയും ലോഡ് ചെയ്യുന്നു...' });
      try {
        const airportAndRail = buildAirportAndRailwayWorld(scene);
        for (const tex of airportAndRail.texturesToDispose) texturesToDispose.push(tex);
        world.airportAndRail = airportAndRail;
      } catch (err) {
        recordDiagnosticEvent('three_raf', err, { stage: 'stage2_airport_rail' });
      }

      // Stage 2c: Separate Elevated Metro (5 stops) & Monorail (4 stops)
      scheduleStage(stageGap, () => {
        if (isDisposed()) return;
        setLoadStage({ pct: 72, labelMl: 'ഉയരപ്പാത മെട്രോയും മോണോറെയിലും ലോഡ് ചെയ്യുന്നു...' });
        try {
          const elevatedMetro = buildElevatedMetroAndMonorailWorld(scene, world.placedHouseCoords);
          for (const tex of elevatedMetro.texturesToDispose) texturesToDispose.push(tex);
          world.elevatedMetro = elevatedMetro;
          const placedZones = getPlacedTransitLiftZones();
          const pruneDummy = new THREE.Object3D();
          pruneDummy.scale.set(0, 0, 0);
          pruneDummy.updateMatrix();
          for (const tm of world.treeMeshes) {
            let changed = false;
            for (let i = 0; i < tm.seeds.length; i++) {
              const sd = tm.seeds[i];
              const hitsLift = placedZones.some(
                (z) =>
                  Math.hypot(sd.x - z.doorX, sd.z - z.doorZ) < 16.5 ||
                  Math.hypot(sd.x - z.upperDoorX, sd.z - z.upperDoorZ) < 16.5 ||
                  Math.hypot(sd.x - z.station.x, sd.z - z.station.z) < 24.0
              );
              if (hitsLift) {
                sd.scale = 0;
                tm.mesh.setMatrixAt(i, pruneDummy.matrix);
                changed = true;
              }
            }
            if (changed) tm.mesh.instanceMatrix.needsUpdate = true;
          }
        } catch (err) {
          recordDiagnosticEvent('three_raf', err, { stage: 'stage2_elevated_metro' });
        }

        // Stage 2d: Water Metro, Skywalks, Hazards & Tier-Capped Traffic
        scheduleStage(stageGap, () => {
          if (isDisposed()) return;
          setLoadStage({ pct: 82, labelMl: 'വാഹനങ്ങളും ട്രാൻസ്‌പോർട്ട് സംവിധാനങ്ങളും ലോഡ് ചെയ്യുന്നു...' });
          if (!isIosUa) {
            try {
              world.roadCleanupHazards = buildRoadCleanupHazards3D(scene);
            } catch (err) {
              recordDiagnosticEvent('three_raf', err, { stage: 'stage2_road_hazards' });
            }
            try {
              const waterMetroWorld = buildWaterMetroAndCoastalWorld3D();
              scene.add(waterMetroWorld.root);
              for (const tex of waterMetroWorld.texturesToDispose) texturesToDispose.push(tex);
              world.waterMetroWorld = waterMetroWorld;
              chunkStreamer.registerChunk({
                id: 'zone_water_metro_coastal',
                centerX: 25,
                centerZ: 420,
                boundingRadius: 210,
                loadRadius: 270,
                unloadRadius: 340,
                group: waterMetroWorld.root,
              });
            } catch (err) {
              recordDiagnosticEvent('three_raf', err, { stage: 'stage2_water_metro' });
            }
            try {
              const skywalksWorld = buildPedestrianSkywalks3D();
              scene.add(skywalksWorld.root);
              for (const tex of skywalksWorld.texturesToDispose) texturesToDispose.push(tex);
              world.skywalksWorld = skywalksWorld;
              const skyZones = getPlacedSkywalkLifts();
              const pruneDummy = new THREE.Object3D();
              pruneDummy.scale.set(0, 0, 0);
              pruneDummy.updateMatrix();
              for (const tm of world.treeMeshes) {
                let changed = false;
                for (let i = 0; i < tm.seeds.length; i++) {
                  const sd = tm.seeds[i];
                  if (skyZones.some((sz) => Math.hypot(sd.x - sz.doorX, sd.z - sz.doorZ) < 14.0)) {
                    sd.scale = 0;
                    tm.mesh.setMatrixAt(i, pruneDummy.matrix);
                    changed = true;
                  }
                }
                if (changed) tm.mesh.instanceMatrix.needsUpdate = true;
              }
              chunkStreamer.registerChunk({
                id: 'zone_pedestrian_skywalks',
                centerX: 0,
                centerZ: 0,
                boundingRadius: 155,
                loadRadius: 230,
                unloadRadius: 290,
                group: skywalksWorld.root,
              });
            } catch (err) {
              recordDiagnosticEvent('three_raf', err, { stage: 'stage2_skywalks' });
            }
          }
          try {
            const activeProfile = getActiveProfile();
            const maxTraffic = Math.max(0, isIosUa ? Math.min(4, activeProfile.maxTrafficVehicles) : activeProfile.maxTrafficVehicles);
            let spawnedTraffic = 0;
            for (const tv of trafficVehiclesRef.current) {
              if (spawnedTraffic >= maxTraffic) break;
              const bundle = buildAniconicTrafficMesh(
                tv.kind,
                tv.colorHex,
                maxAnisotropy,
                texturesToDispose,
                tv.driverPeerName ?? '',
                tv.busLiveryId
              );
              bundle.group.rotation.order = 'YXZ';
              bundle.group.traverse((obj) => {
                obj.frustumCulled = false;
              });
              scene.add(bundle.group);
              trafficMeshMap.set(tv.id, bundle);
              spawnedTraffic += 1;
            }
          } catch (err) {
            recordDiagnosticEvent('three_raf', err, { stage: 'stage2_traffic' });
          }

          // Stage 3a: Al-Bayan Township District (14 modular distance-streamed compounds)
          scheduleStage(stageGap, () => {
            if (isDisposed()) return;
            setLoadStage({ pct: 92, labelMl: 'അൽ ബയാൻ ടൗൺഷിപ്പ് ജില്ല ലോഡ് ചെയ്യുന്നു...' });
            try {
              const alBayanTownship = buildAlBayanTownshipWorld3D(scene);
              for (const lg of alBayanTownship.landmarkGates) {
                world.landmarkGates.push(lg);
              }
              for (const compChunk of alBayanTownship.compoundChunks) {
                chunkStreamer.registerChunk({
                  id: `albayan_${compChunk.id}`,
                  centerX: compChunk.x,
                  centerZ: compChunk.z,
                  boundingRadius: 26,
                  loadRadius: 280,
                  unloadRadius: 350,
                  group: compChunk.group,
                });
              }
              world.alBayanTownship = alBayanTownship;
            } catch (err) {
              recordDiagnosticEvent('three_raf', err, { stage: 'stage3_albayan_township' });
            }

            if (isIosUa) {
              // iOS Safari safe finish: load only essential transport stands & release loading bar immediately
              scheduleStage(stageGap, () => {
                if (isDisposed()) return;
                try {
                  const stands = buildTransportStandsWorld3D(scene, maxAnisotropy);
                  for (const tex of stands.texturesToDispose) texturesToDispose.push(tex);
                } catch (err) {
                  recordDiagnosticEvent('three_raf', err, { stage: 'stage3_transport_stands_ios' });
                }
                if (!isDisposed()) {
                  setLoadStage(null);
                }
              });
              return;
            }

            // Stage 3b: Inter-State Scenery, History Scrolls, World Upgrades & Vending
            scheduleStage(90, () => {
              if (isDisposed()) return;
              setLoadStage({ pct: 94, labelMl: 'ദൃശ്യങ്ങളും പരിസരങ്ങളും ലോഡ് ചെയ്യുന്നു...' });
              try {
                const interStateScenery = buildInterStateScenery3D();
                scene.add(interStateScenery.root);
                for (const tex of interStateScenery.texturesToDispose) texturesToDispose.push(tex);
                world.interStateScenery = interStateScenery;
              } catch (err) {
                recordDiagnosticEvent('three_raf', err, { stage: 'stage3_interstate_scenery' });
              }
              if (!shouldDisableCollectibles()) {
                try {
                  const historyScrollsWorld = buildHistoryScrollsWorld3D();
                  scene.add(historyScrollsWorld.root);
                  world.historyScrollsWorld = historyScrollsWorld;
                } catch (err) {
                  recordDiagnosticEvent('three_raf', err, { stage: 'stage3_history_scrolls' });
                }
              }
              try {
                const worldUpgrades2026 = buildWorldUpgrades2026World3D(scene);
                for (const tex of worldUpgrades2026.texturesToDispose) texturesToDispose.push(tex);
                world.worldUpgrades2026 = worldUpgrades2026;
              } catch (err) {
                recordDiagnosticEvent('three_raf', err, { stage: 'stage3_world_upgrades_2026' });
              }
              try {
                const vendingMachines = attachVendingMachinesToScene({
                  worldRoot: scene,
                  supermarketInteriorGroup: world.supermarketInteriorGroup ?? undefined,
                  maxAnisotropy,
                });
                for (const tex of vendingMachines.texturesToDispose) texturesToDispose.push(tex);
                world.vendingMachines = vendingMachines;
              } catch (err) {
                recordDiagnosticEvent('three_raf', err, { stage: 'stage3_vending_machines' });
              }

              // Stage 3c: Continents, Helper, Service Stations & Farming Hub
              scheduleStage(90, () => {
                if (isDisposed()) return;
                setLoadStage({ pct: 96, labelMl: 'സർവീസ് സ്റ്റേഷനുകളും കൃഷിയിടവും ലോഡ് ചെയ്യുന്നു...' });
                try {
                  const worldContinents3D = buildWorldContinents3D();
                  scene.add(worldContinents3D.root);
                  world.worldContinents3D = worldContinents3D;
                } catch (err) {
                  recordDiagnosticEvent('three_raf', err, { stage: 'stage3_world_continents_3d' });
                }
                try {
                  world.robotHelper = buildMechanicalRobotHelper3D(scene);
                } catch (err) {
                  recordDiagnosticEvent('three_raf', err, { stage: 'stage3_robot_helper' });
                }
                try {
                  const serviceStations = buildServiceStationsWorld3D(scene, maxAnisotropy);
                  for (const tex of serviceStations.texturesToDispose) texturesToDispose.push(tex);
                  world.serviceStations = serviceStations;
                } catch (err) {
                  recordDiagnosticEvent('three_raf', err, { stage: 'stage3_service_stations' });
                }
                try {
                  const farm = buildFarmingHub3D(scene, maxAnisotropy);
                  for (const tex of farm.texturesToDispose) texturesToDispose.push(tex);
                  const hubPos = farm.root.children[0]?.position;
                  if (hubPos) {
                    chunkStreamer.registerChunk({
                      id: 'hub_farming',
                      centerX: hubPos.x,
                      centerZ: hubPos.z,
                      boundingRadius: 34,
                      loadRadius: 240,
                      unloadRadius: 310,
                      group: farm.root,
                    });
                  }
                } catch (err) {
                  recordDiagnosticEvent('three_raf', err, { stage: 'stage3_farming_hub' });
                }

                // Stage 3d: Quarry, Billboards, Road Signs, Mobile Shop & Highway
                scheduleStage(90, () => {
                  if (isDisposed()) return;
                  setLoadStage({ pct: 98, labelMl: 'ഹൈവേയും സൈൻബോർഡുകളും ലോഡ് ചെയ്യുന്നു...' });
                  try {
                    const quarry = buildQuarryHub3D(scene, maxAnisotropy);
                    for (const tex of quarry.texturesToDispose) texturesToDispose.push(tex);
                    const qPos = quarry.root.children[0]?.position;
                    if (qPos) {
                      chunkStreamer.registerChunk({
                        id: 'hub_quarry',
                        centerX: qPos.x,
                        centerZ: qPos.z,
                        boundingRadius: 36,
                        loadRadius: 240,
                        unloadRadius: 310,
                        group: quarry.root,
                      });
                    }
                  } catch (err) {
                    recordDiagnosticEvent('three_raf', err, { stage: 'stage3_quarry_hub' });
                  }
                  try {
                    const billboards = buildBillboardsWorld3D(scene, maxAnisotropy);
                    for (const tex of billboards.texturesToDispose) texturesToDispose.push(tex);
                  } catch (err) {
                    recordDiagnosticEvent('three_raf', err, { stage: 'stage3_billboards' });
                  }
                  try {
                    const roadSigns = buildRoadSignsWorld3D(scene, maxAnisotropy);
                    for (const tex of roadSigns.texturesToDispose) texturesToDispose.push(tex);
                  } catch (err) {
                    recordDiagnosticEvent('three_raf', err, { stage: 'stage3_road_signs' });
                  }
                  try {
                    const mobileShopGroup = createMobileShopMesh();
                    scene.add(mobileShopGroup);
                    chunkStreamer.registerChunk({
                      id: 'hub_mobile_shop',
                      centerX: mobileShopGroup.position.x,
                      centerZ: mobileShopGroup.position.z,
                      boundingRadius: 18,
                      loadRadius: 220,
                      unloadRadius: 280,
                      group: mobileShopGroup,
                    });
                  } catch (err) {
                    recordDiagnosticEvent('three_raf', err, { stage: 'stage3_mobile_shop' });
                  }
                  try {
                    const ircHighway = buildIrcHighwayWorld3D(scene, maxAnisotropy);
                    for (const tex of ircHighway.texturesToDispose) texturesToDispose.push(tex);
                  } catch (err) {
                    recordDiagnosticEvent('three_raf', err, { stage: 'stage3_irc_highway' });
                  }

                  // Stage 3e: Houses, Transport Stands, Sandbox, Tea Shop & Parking Garages
                  scheduleStage(90, () => {
                    if (isDisposed()) return;
                    try {
                      buildWatersideHouses3D(scene);
                    } catch (err) {
                      recordDiagnosticEvent('three_raf', err, { stage: 'stage3_waterside_houses' });
                    }
                    try {
                      const stands = buildTransportStandsWorld3D(scene, maxAnisotropy);
                      for (const tex of stands.texturesToDispose) texturesToDispose.push(tex);
                    } catch (err) {
                      recordDiagnosticEvent('three_raf', err, { stage: 'stage3_transport_stands' });
                    }
                    try {
                      const earthSandbox = buildActiveEarthSandbox3D(scene, maxAnisotropy);
                      for (const tex of earthSandbox.texturesToDispose) texturesToDispose.push(tex);
                      world.activeEarthSandbox = earthSandbox;
                      chunkStreamer.registerChunk({
                        id: 'hub_earth_sandbox',
                        centerX: earthSandbox.centerX,
                        centerZ: earthSandbox.centerZ,
                        boundingRadius: 26,
                        loadRadius: 220,
                        unloadRadius: 290,
                        group: earthSandbox.root,
                      });
                    } catch (err) {
                      recordDiagnosticEvent('three_raf', err, { stage: 'stage3_earth_sandbox' });
                    }
                    try {
                      const housePlot = buildHouseBuilderWorld3D(scene, maxAnisotropy);
                      for (const tex of housePlot.texturesToDispose) texturesToDispose.push(tex);
                      world.houseBuilder = housePlot;
                      chunkStreamer.registerChunk({
                        id: 'hub_house_builder',
                        centerX: housePlot.centerX,
                        centerZ: housePlot.centerZ,
                        boundingRadius: 24,
                        loadRadius: 220,
                        unloadRadius: 290,
                        group: housePlot.root,
                      });
                    } catch (err) {
                      recordDiagnosticEvent('three_raf', err, { stage: 'stage3_house_builder' });
                    }
                    try {
                      const teaShop = buildTeaShopWorld3D(scene, maxAnisotropy);
                      for (const tex of teaShop.texturesToDispose) texturesToDispose.push(tex);
                      world.teaShopCenter = { x: teaShop.centerX, z: teaShop.centerZ };
                      chunkStreamer.registerChunk({
                        id: 'hub_tea_shop',
                        centerX: teaShop.centerX,
                        centerZ: teaShop.centerZ,
                        boundingRadius: 16,
                        loadRadius: 220,
                        unloadRadius: 280,
                        group: teaShop.root,
                      });
                    } catch (err) {
                      recordDiagnosticEvent('three_raf', err, { stage: 'stage3_tea_shop' });
                    }
                    try {
                      buildParkingGaragesWorld3D(scene, world.placedHouseCoords);
                    } catch (err) {
                      recordDiagnosticEvent('three_raf', err, { stage: 'stage3_parking_garages' });
                    }
                    if (!isDisposed()) {
                      setLoadStage(null);
                    }
                  });
                });
              });
            });
          });
        });
      });
    });
  });

  return {
    cancelTimers: () => {
      for (const tid of stageTimerIds) window.clearTimeout(tid);
    },
  };
}
