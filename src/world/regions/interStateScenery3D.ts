/**
 * Dynamic Inter-State Region Scenery (Step 9)
 *
 * Renders distinct regional architectural & industrial landmarks when the player visits:
 *  - തമിഴകം (Tamizhagam): Spinning Wind Turbine Farm towers + coastal highway portal
 *  - ഗംഗാവാലി (Ganga Valley): North India Rural College Construction Site (JCB/Crane work zone) + Winter Blanket Relief Camp
 *  - ഡെക്കാൻ പീഠഭൂമി (Deccan Plateau): Central University Hostels & TREND Academic Hub
 *
 * Every placement is validated via spatialClearanceGuard (zero road/railway/water obstructions).
 */
import * as THREE from 'three';
import type { InterStateRegionId } from './globeHierarchy';
import {
  computeBuildingDrivewayLink,
  resolveSafeLandPlacement,
} from '../infrastructure/roads/spatialClearanceGuard';
import { drawCenteredCanvasText } from '../infrastructure/textures/flagTextures';

export interface InterStateSceneryBundle {
  root: THREE.Group;
  texturesToDispose: THREE.Texture[];
  update: (activeRegionId: InterStateRegionId, visualElapsed: number) => void;
}

function createRegionalSignTex(titleMl: string, subtitleMl: string, bgHex: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 1024, 256);
  ctx.strokeStyle = '#fef08a';
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, 1004, 236);
  drawCenteredCanvasText(ctx, titleMl, 44, 980, 96, {
    maxFontSize: 58,
    minFontSize: 26,
    fontWeight: '900',
    fontFamily: '"Noto Sans Malayalam", system-ui, sans-serif',
    fillStyle: '#ffffff',
  });
  drawCenteredCanvasText(ctx, subtitleMl, 44, 980, 186, {
    maxFontSize: 38,
    minFontSize: 18,
    fontWeight: '800',
    fontFamily: '"Noto Sans Malayalam", system-ui, sans-serif',
    fillStyle: '#fde68a',
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function buildInterStateScenery3D(): InterStateSceneryBundle {
  const root = new THREE.Group();
  const texturesToDispose: THREE.Texture[] = [];

  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35, metalness: 0.18 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.48, metalness: 0.58 });
  const brickMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.82 });
  const warmStoneMat = new THREE.MeshStandardMaterial({ color: 0xd6c7b2, roughness: 0.78 });
  const tealRoofMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.45 });
  const reliefTentMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.65 });
  const yellowSafetyMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.45 });
  const drivewayMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.9 });

  // ============================================================================
  // 1. TAMIZHAGAM: Spinning Wind Turbine Farm
  // ============================================================================
  const tamizhagamGroup = new THREE.Group();
  const turbineRotors: THREE.Group[] = [];
  const turbineCandidates: readonly [number, number][] = [
    [162, -116], [194, -104], [176, -152], [212, -138], [148, -148],
  ];
  for (const [tx, tz] of turbineCandidates) {
    const safe = resolveSafeLandPlacement(tx, tz, 6.5, 'standard_building');
    if (!safe.valid) continue;

    const turb = new THREE.Group();
    turb.position.set(safe.x, 0, safe.z);

    const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 1.45, 34, 12), whiteMat);
    tower.position.y = 17;
    tower.castShadow = true;
    turb.add(tower);

    const nacelle = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.0, 4.6), whiteMat);
    nacelle.position.set(0, 34.4, 0.5);
    turb.add(nacelle);

    const rotor = new THREE.Group();
    rotor.position.set(0, 34.4, 2.9);
    const hub = new THREE.Mesh(new THREE.ConeGeometry(0.75, 1.5, 10), whiteMat);
    hub.rotation.x = Math.PI / 2;
    rotor.add(hub);
    for (let b = 0; b < 3; b++) {
      const bladeWrap = new THREE.Group();
      bladeWrap.rotation.z = (b * Math.PI * 2) / 3;
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.58, 12.8, 0.16), whiteMat);
      blade.position.y = 6.4;
      bladeWrap.add(blade);
      rotor.add(bladeWrap);
    }
    turb.add(rotor);
    turbineRotors.push(rotor);
    tamizhagamGroup.add(turb);
  }
  root.add(tamizhagamGroup);

  // ============================================================================
  // 2. GANGA VALLEY: Rural College Construction Site + Winter Blanket Relief Camp
  // ============================================================================
  const gangaGroup = new THREE.Group();
  const collegeSafe = resolveSafeLandPlacement(-148, 128, 14, 'standard_building');
  if (collegeSafe.valid) {
    const drive = computeBuildingDrivewayLink(collegeSafe.x, collegeSafe.z);
    const site = new THREE.Group();
    site.position.set(collegeSafe.x, 0, collegeSafe.z);
    site.rotation.y = drive.headingRad;

    // Ground slab + rising brick walls + concrete pillars + scaffolding
    const slab = new THREE.Mesh(new THREE.BoxGeometry(22, 0.5, 16), steelMat);
    slab.position.y = 0.25;
    site.add(slab);

    const lowerWall = new THREE.Mesh(new THREE.BoxGeometry(20, 4.2, 14), brickMat);
    lowerWall.position.y = 2.6;
    site.add(lowerWall);

    for (const px of [-9.5, -3, 3, 9.5]) {
      for (const pz of [-6.5, 6.5]) {
        const col = new THREE.Mesh(new THREE.BoxGeometry(0.55, 9.2, 0.55), warmStoneMat);
        col.position.set(px, 4.8, pz);
        site.add(col);
      }
    }

    const scaffoldBar = new THREE.Mesh(new THREE.BoxGeometry(21, 0.22, 0.22), yellowSafetyMat);
    scaffoldBar.position.set(0, 6.4, 7.6);
    site.add(scaffoldBar);

    const collegeSignTex = createRegionalSignTex(
      'ഗംഗാവാലി ഗ്രാമീണ കോളേജ് നിർമ്മാണം',
      'JCB & CRANE CONSTRUCTION ZONE',
      '#1e3a8a'
    );
    texturesToDispose.push(collegeSignTex);
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(8.5, 2.1),
      new THREE.MeshBasicMaterial({ map: collegeSignTex, side: THREE.DoubleSide })
    );
    sign.position.set(0, 6.5, 8.2);
    site.add(sign);

    if (drive.drivewayLengthM > 2.5) {
      const dw = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.06, drive.drivewayLengthM), drivewayMat);
      dw.position.set(0, 0.04, 8.2 + drive.drivewayLengthM * 0.5);
      site.add(dw);
    }
    gangaGroup.add(site);
  }

  // Winter Blanket & Warm Clothing Relief Camp
  const campSafe = resolveSafeLandPlacement(-124, 162, 10, 'standard_building');
  if (campSafe.valid) {
    const camp = new THREE.Group();
    camp.position.set(campSafe.x, 0, campSafe.z);

    for (const tx of [-5.2, 5.2]) {
      const tentBody = new THREE.Mesh(new THREE.BoxGeometry(6.2, 3.0, 5.4), reliefTentMat);
      tentBody.position.set(tx, 1.5, 0);
      camp.add(tentBody);
      const tentRoof = new THREE.Mesh(new THREE.ConeGeometry(4.6, 2.2, 4), whiteMat);
      tentRoof.rotation.y = Math.PI / 4;
      tentRoof.position.set(tx, 4.1, 0);
      camp.add(tentRoof);
    }

    const reliefSignTex = createRegionalSignTex(
      'ശൈത്യകാല കമ്പിളി & വസ്ത്ര റിലീഫ് ക്യാമ്പ്',
      'WINTER RELIEF · GANGA VALLEY',
      '#0f766e'
    );
    texturesToDispose.push(reliefSignTex);
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(7.6, 1.9),
      new THREE.MeshBasicMaterial({ map: reliefSignTex, side: THREE.DoubleSide })
    );
    sign.position.set(0, 4.8, 3.6);
    camp.add(sign);
    gangaGroup.add(camp);
  }
  root.add(gangaGroup);

  // ============================================================================
  // 3. DECCAN PLATEAU: Central University Hostels & TREND Academic Hub
  // ============================================================================
  const deccanGroup = new THREE.Group();
  const deccanSafe = resolveSafeLandPlacement(138, 146, 15, 'standard_building');
  if (deccanSafe.valid) {
    const drive = computeBuildingDrivewayLink(deccanSafe.x, deccanSafe.z);
    const campus = new THREE.Group();
    campus.position.set(deccanSafe.x, 0, deccanSafe.z);
    campus.rotation.y = drive.headingRad;

    const mainHall = new THREE.Mesh(new THREE.BoxGeometry(22, 11.5, 13), warmStoneMat);
    mainHall.position.y = 5.75;
    mainHall.castShadow = true;
    campus.add(mainHall);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(23, 1.1, 14), tealRoofMat);
    roof.position.y = 12.0;
    campus.add(roof);

    // Hostel wing
    const hostelWing = new THREE.Mesh(new THREE.BoxGeometry(10, 14.5, 9), whiteMat);
    hostelWing.position.set(-14, 7.25, -2);
    campus.add(hostelWing);

    const trendSignTex = createRegionalSignTex(
      'ഡെക്കാൻ സെൻട്രൽ യൂണിവേഴ്സിറ്റി · TREND ഹബ്',
      'UNIVERSITY HOSTELS & ACADEMIC HUB',
      '#065f46'
    );
    texturesToDispose.push(trendSignTex);
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(9.6, 2.3),
      new THREE.MeshBasicMaterial({ map: trendSignTex, side: THREE.DoubleSide })
    );
    sign.position.set(0, 10.2, 6.75);
    campus.add(sign);

    if (drive.drivewayLengthM > 2.5) {
      const dw = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.06, drive.drivewayLengthM), drivewayMat);
      dw.position.set(0, 0.04, 6.8 + drive.drivewayLengthM * 0.5);
      campus.add(dw);
    }
    deccanGroup.add(campus);
  }
  root.add(deccanGroup);

  return {
    root,
    texturesToDispose,
    update(activeRegionId: InterStateRegionId, visualElapsed: number) {
      tamizhagamGroup.visible = activeRegionId === 'tamizhagam';
      gangaGroup.visible = activeRegionId === 'ganga_valley';
      deccanGroup.visible = activeRegionId === 'deccan_plateau';

      if (tamizhagamGroup.visible) {
        for (let i = 0; i < turbineRotors.length; i++) {
          turbineRotors[i].rotation.z = -visualElapsed * (1.85 + (i % 3) * 0.22) - i * 0.9;
        }
      }
    },
  };
}
