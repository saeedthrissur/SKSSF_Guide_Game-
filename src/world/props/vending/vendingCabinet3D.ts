/**
 * 3D Interactive Vending Machine Cabinet & Dispense Animation Handle
 * Renders crisp multilingual canvas fronts and motorized dispense flap/item pop feedback.
 */

import * as THREE from 'three';
import { drawCenteredCanvasText } from '../../infrastructure/textures/flagTextures';
import { MAHALLU_LANDMARKS } from '../../../utils/mahalluLoopRoute';
import { getAllVendingMachineSpots } from './vendingPlacementsRegistry';

export interface VendingDispenseAnimHandle {
  triggerDispense: (machineId: string, itemColorHex: number) => void;
  update: (dt: number, elapsed: number) => void;
  texturesToDispose: THREE.Texture[];
}

export function makeVendingFrontTexture(
  texturesToDispose: THREE.Texture[],
  maxAnisotropy = 4
): THREE.CanvasTexture {
  const vc = document.createElement('canvas');
  vc.width = 512;
  vc.height = 768;
  const vctx = vc.getContext('2d')!;
  vctx.fillStyle = '#064e3b';
  vctx.fillRect(0, 0, 512, 768);
  vctx.fillStyle = '#10b981';
  vctx.fillRect(16, 16, 480, 122);
  vctx.strokeStyle = '#fde047';
  vctx.lineWidth = 8;
  vctx.strokeRect(12, 12, 488, 744);
  drawCenteredCanvasText(vctx, 'آلَةُ بَيْعٍ · مَجَّانًا', 26, 486, 56, {
    maxFontSize: 38,
    minFontSize: 20,
    fontWeight: '900',
    fontFamily: '"Amiri", "Noto Naskh Arabic", system-ui, sans-serif',
    fillStyle: '#ffffff',
  });
  drawCenteredCanvasText(vctx, '100% സൗജന്യ വെൻഡിംഗ് · FREE', 26, 486, 108, {
    maxFontSize: 24,
    minFontSize: 14,
    fontWeight: '900',
    fontFamily: '"Noto Sans Malayalam", system-ui, sans-serif',
    fillStyle: '#fef08a',
  });

  vctx.fillStyle = '#0f172a';
  vctx.fillRect(36, 156, 440, 424);
  const rows = [
    { y: 210, label: '💧 عَصِيرٌ وَمَاءٌ · പാനീയം (0%)' },
    { y: 310, label: '🍪 حَلْوَى وَفَوَاكِهُ · സ്നാക്സ്' },
    { y: 410, label: '☂️ مِظَلَّةٌ وَمِصْبَاحٌ · കുട & ടോർച്ച്' },
    { y: 510, label: '✨ تَنْشِيطٌ · റിഫ്രഷ് പാക്ക്' },
  ];
  for (const r of rows) {
    vctx.fillStyle = '#1e293b';
    vctx.fillRect(48, r.y - 36, 416, 74);
    drawCenteredCanvasText(vctx, r.label, 58, 454, r.y, {
      maxFontSize: 24,
      minFontSize: 14,
      fontWeight: '800',
      fontFamily: '"Amiri", "Noto Sans Malayalam", system-ui, sans-serif',
      fillStyle: '#e2e8f0',
    });
  }
  vctx.fillStyle = '#fbbf24';
  vctx.fillRect(96, 616, 320, 76);
  drawCenteredCanvasText(vctx, 'مَجَّانًا · 100% സൗജന്യം', 104, 408, 654, {
    maxFontSize: 30,
    minFontSize: 16,
    fontWeight: '900',
    fontFamily: '"Amiri", "Noto Sans Malayalam", system-ui, sans-serif',
    fillStyle: '#0f172a',
  });
  const vTex = new THREE.CanvasTexture(vc);
  vTex.colorSpace = THREE.SRGBColorSpace;
  vTex.anisotropy = maxAnisotropy;
  texturesToDispose.push(vTex);
  return vTex;
}

interface MachineAnimNode {
  id: string;
  flapPivot: THREE.Group;
  dropItem: THREE.Mesh;
  dropMat: THREE.MeshStandardMaterial;
  beaconRing: THREE.Mesh;
  timer: number;
}

/**
 * Builds interactive 3D vending machine groups with motorized dispenser hatch + popping product mesh
 * so picking any item triggers crisp mechanical feedback directly in the 3D scene!
 */
export function attachVendingMachinesToScene(params: {
  worldRoot: THREE.Object3D;
  supermarketInteriorGroup?: THREE.Object3D;
  maxAnisotropy?: number;
}): VendingDispenseAnimHandle {
  const { worldRoot, supermarketInteriorGroup, maxAnisotropy = 4 } = params;
  const texturesToDispose: THREE.Texture[] = [];
  const frontTex = makeVendingFrontTexture(texturesToDispose, maxAnisotropy);

  const frontMat = new THREE.MeshStandardMaterial({
    map: frontTex,
    emissive: 0xffffff,
    emissiveIntensity: 0.24,
    roughness: 0.25,
  });
  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0x065f46,
    roughness: 0.38,
    metalness: 0.32,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    roughness: 0.3,
    metalness: 0.45,
  });
  const chuteMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.55,
  });
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0x34d399,
    transparent: true,
    opacity: 0.55,
    side: THREE.DoubleSide,
  });

  const bodyGeo = new THREE.BoxGeometry(1.24, 2.18, 0.86);
  const faceGeo = new THREE.PlaneGeometry(1.14, 1.98);
  const sideStripeGeo = new THREE.BoxGeometry(0.06, 2.08, 0.68);
  const flapGeo = new THREE.BoxGeometry(0.62, 0.26, 0.05);
  const dropGeo = new THREE.CylinderGeometry(0.09, 0.09, 0.24, 10);
  const ringGeo = new THREE.RingGeometry(0.95, 1.15, 24);

  const nodes = new Map<string, MachineAnimNode>();
  const allSpots = getAllVendingMachineSpots();

  const sm = MAHALLU_LANDMARKS.find((l) => l.id === 'supermarket');

  for (const spot of allSpots) {
    const grp = new THREE.Group();
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    body.position.y = 1.09;
    grp.add(body);

    const face = new THREE.Mesh(faceGeo, frontMat);
    face.position.set(0, 1.12, 0.44);
    grp.add(face);

    for (const sx of [-0.63, 0.63]) {
      const stripe = new THREE.Mesh(sideStripeGeo, trimMat);
      stripe.position.set(sx, 1.09, 0);
      grp.add(stripe);
    }

    const flapPivot = new THREE.Group();
    flapPivot.position.set(0, 0.34, 0.45);
    const flap = new THREE.Mesh(flapGeo, chuteMat);
    flap.position.set(0, -0.11, 0);
    flapPivot.add(flap);
    grp.add(flapPivot);

    const dropMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.45,
      roughness: 0.3,
    });
    const dropItem = new THREE.Mesh(dropGeo, dropMat);
    dropItem.position.set(0, 0.25, 0.52);
    dropItem.visible = false;
    grp.add(dropItem);

    const beaconRing = new THREE.Mesh(ringGeo, ringMat);
    beaconRing.rotation.x = -Math.PI * 0.5;
    beaconRing.position.set(0, 0.04, 0.62);
    grp.add(beaconRing);

    if (spot.attachGroup === 'supermarket_interior' && supermarketInteriorGroup && sm) {
      const dx = spot.x - sm.x;
      const dz = spot.z - sm.z;
      const cosH = Math.cos(sm.headingRad);
      const sinH = Math.sin(sm.headingRad);
      const lx = dx * cosH - dz * sinH;
      const lz = dx * sinH + dz * cosH;
      grp.position.set(lx, spot.y, lz);
      grp.rotation.y = spot.rotY - sm.headingRad;
      supermarketInteriorGroup.add(grp);
    } else {
      grp.position.set(spot.x, spot.y, spot.z);
      grp.rotation.y = spot.rotY;
      worldRoot.add(grp);
    }

    nodes.set(spot.id, {
      id: spot.id,
      flapPivot,
      dropItem,
      dropMat,
      beaconRing,
      timer: 0,
    });
  }

  return {
    texturesToDispose,
    triggerDispense: (machineId: string, itemColorHex: number) => {
      const n = nodes.get(machineId);
      if (!n) return;
      n.timer = 2.2;
      n.dropMat.color.setHex(itemColorHex);
      n.dropMat.emissive.setHex(itemColorHex);
      n.dropItem.visible = true;
    },
    update: (dt: number, elapsed: number) => {
      const pulse = 0.96 + Math.sin(elapsed * 3.5) * 0.08;
      for (const n of nodes.values()) {
        n.beaconRing.scale.setScalar(pulse);
        if (n.timer > 0) {
          n.timer = Math.max(0, n.timer - dt);
          const p = 1 - n.timer / 2.2;
          const flapOpen = p < 0.7 ? Math.sin((p / 0.7) * Math.PI) : 0;
          n.flapPivot.rotation.x = -flapOpen * 1.15;
          n.dropItem.position.set(0, 0.22 + Math.sin(p * Math.PI) * 0.28, 0.54 + Math.min(0.24, p * 0.45));
          n.dropItem.rotation.y = elapsed * 4.5;
          n.dropItem.visible = n.timer > 0.05;
        } else {
          n.flapPivot.rotation.x = 0;
          n.dropItem.visible = false;
        }
      }
    },
  };
}
