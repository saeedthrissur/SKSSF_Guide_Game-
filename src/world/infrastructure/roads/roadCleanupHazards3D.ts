/**
 * 3D Road Hazard Props for Viqaya Fallen-Tree Clearance & Fire Force Oil-Spill Washdown Missions (Step 8)
 * Strictly aniconic & lightweight — zero per-frame allocations.
 */
import * as THREE from 'three';
import { ROAD_CLEANUP_MISSIONS } from '../../../missions/rescue-cleanup/roadCleanupMissions';

export interface RoadCleanupHazardsBundle {
  root: THREE.Group;
  update: (params: {
    activeMissionId: string | null;
    clearedSiteIds: readonly string[];
    siteProgressMap: Readonly<Record<string, number>>;
    visualElapsed: number;
  }) => void;
}

export function buildRoadCleanupHazards3D(scene: THREE.Scene): RoadCleanupHazardsBundle {
  const root = new THREE.Group();

  const barkMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.92 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.78 });
  const coneOrangeMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.45 });
  const coneStripeMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    emissive: 0xfef08a,
    emissiveIntensity: 0.45,
    roughness: 0.3,
  });
  const oilMat = new THREE.MeshPhysicalMaterial({
    color: 0x0b1020,
    roughness: 0.08,
    metalness: 0.65,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    transparent: true,
    opacity: 0.92,
  });
  const foamMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    roughness: 0.55,
    transparent: true,
    opacity: 0.85,
  });
  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.85,
    roughness: 0.25,
  });

  const siteEntries: {
    missionId: string;
    siteId: string;
    kind: 'fallen_tree' | 'oil_spill';
    group: THREE.Group;
    hazardCore: THREE.Group;
    foamOverlay?: THREE.Mesh;
    beaconRing: THREE.Mesh;
  }[] = [];

  for (const mission of ROAD_CLEANUP_MISSIONS) {
    for (const site of mission.sites) {
      const grp = new THREE.Group();
      grp.position.set(site.x, 0.05, site.z);
      grp.rotation.y = site.yaw;
      grp.visible = false;

      const hazardCore = new THREE.Group();
      grp.add(hazardCore);

      // Pair of reflective safety cones flanking the hazard
      for (const cx of [-4.2, 4.2]) {
        const cone = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.78, 8), coneOrangeMat);
        cone.position.set(cx, 0.39, 1.9);
        grp.add(cone);
        const band = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.16, 8), coneStripeMat);
        band.position.set(cx, 0.46, 1.9);
        grp.add(band);
      }

      // Elevated glowing amber ring marker for easy visual approach
      const beaconRing = new THREE.Mesh(new THREE.TorusGeometry(4.4, 0.14, 8, 28), beaconMat);
      beaconRing.rotation.x = Math.PI / 2;
      beaconRing.position.y = 0.16;
      grp.add(beaconRing);

      let foamOverlay: THREE.Mesh | undefined;

      if (mission.kind === 'fallen_tree') {
        // Composite fallen coconut/banyan tree trunk + broken branches + leafy crown
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.44, 8.2, 10), barkMat);
        trunk.rotation.z = Math.PI / 2;
        trunk.position.set(0, 0.42, 0);
        trunk.castShadow = true;
        hazardCore.add(trunk);

        const branch1 = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 3.2, 8), barkMat);
        branch1.rotation.set(0.35, 0.4, Math.PI / 2.4);
        branch1.position.set(2.1, 0.78, 0.8);
        hazardCore.add(branch1);

        const branch2 = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.2, 2.8, 8), barkMat);
        branch2.rotation.set(-0.3, -0.35, Math.PI / 2.2);
        branch2.position.set(-1.8, 0.65, -0.7);
        hazardCore.add(branch2);

        for (const [fx, fy, fz, r] of [
          [3.6, 0.95, 0.2, 1.45],
          [2.7, 1.25, 1.1, 1.15],
          [3.1, 0.85, -1.0, 1.2],
          [-2.9, 0.75, -0.4, 0.95],
        ] as const) {
          const foliage = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), leafMat);
          foliage.scale.set(1.25, 0.65, 1.15);
          foliage.position.set(fx, fy, fz);
          hazardCore.add(foliage);
        }
      } else {
        // Shimmering dark oil slick puddles + foam washdown overlay
        const slickMain = new THREE.Mesh(new THREE.CircleGeometry(3.8, 22), oilMat);
        slickMain.rotation.x = -Math.PI / 2;
        slickMain.scale.set(1.35, 0.82, 1);
        slickMain.position.y = 0.04;
        hazardCore.add(slickMain);

        const slickSide = new THREE.Mesh(new THREE.CircleGeometry(2.1, 18), oilMat);
        slickSide.rotation.x = -Math.PI / 2;
        slickSide.position.set(2.4, 0.045, 0.9);
        hazardCore.add(slickSide);

        foamOverlay = new THREE.Mesh(new THREE.CircleGeometry(3.7, 22), foamMat);
        foamOverlay.rotation.x = -Math.PI / 2;
        foamOverlay.scale.set(1.32, 0.8, 1);
        foamOverlay.position.y = 0.065;
        foamOverlay.visible = false;
        grp.add(foamOverlay);
      }

      root.add(grp);
      siteEntries.push({
        missionId: mission.id,
        siteId: site.id,
        kind: mission.kind,
        group: grp,
        hazardCore,
        foamOverlay,
        beaconRing,
      });
    }
  }

  scene.add(root);

  const update: RoadCleanupHazardsBundle['update'] = ({
    activeMissionId,
    clearedSiteIds,
    siteProgressMap,
    visualElapsed,
  }) => {
    for (let i = 0; i < siteEntries.length; i++) {
      const e = siteEntries[i];
      const isActive = activeMissionId === e.missionId;
      const isCleared = clearedSiteIds.includes(e.siteId);
      e.group.visible = isActive && !isCleared;
      if (!e.group.visible) continue;

      const prog = Math.max(0, Math.min(1, siteProgressMap[e.siteId] ?? 0));
      e.beaconRing.scale.setScalar(1 + Math.sin(visualElapsed * 3.5 + i) * 0.045);

      if (e.kind === 'fallen_tree') {
        const remain = Math.max(0.12, 1 - prog * 0.88);
        e.hazardCore.scale.set(remain, remain, remain);
      } else {
        const remain = Math.max(0.15, 1 - prog * 0.85);
        e.hazardCore.scale.set(remain, 1, remain);
        if (e.foamOverlay) {
          e.foamOverlay.visible = prog > 0.04;
          e.foamOverlay.scale.set(0.45 + prog * 0.9, 0.35 + prog * 0.55, 1);
        }
      }
    }
  };

  return { root, update };
}
