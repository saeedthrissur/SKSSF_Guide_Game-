import * as THREE from 'three';
import { attachBuildingSignageSuite3D } from '../shared/buildingSignageSuite3D';
import type { LandmarkBuildContext } from '../buildingContext';

const TAU = Math.PI * 2;

/**
 * Builds the Traditional-Modern Kerala Juma Masjid exterior architecture:
 * Sanctuary hall, pillared arched verandah, ribbed emerald main dome + twin mini-domes,
 * and tall minaret with 4 directional Azan loudspeaker cones.
 */
export function buildMasjidExterior3D(ctx: LandmarkBuildContext): void {
  const { group: g, materials } = ctx;
  const { whiteStuccoMat, terracottaMat, rbEmeraldMat, rbGoldMat } = materials;

  const warmGlowWinMat = new THREE.MeshStandardMaterial({
    color: 0xfef9c3,
    emissive: 0xfde047,
    emissiveIntensity: 0.32,
    roughness: 0.22,
  });
  const darkTeakMat = new THREE.MeshStandardMaterial({ color: 0x5c2d0c, roughness: 0.62 });

  // Main two-level sanctuary prayer hall
  const hall = new THREE.Mesh(new THREE.BoxGeometry(13.6, 5.6, 11.4), whiteStuccoMat);
  hall.position.set(-0.6, 3.0, -0.8);
  g.add(hall);
  // Decorative emerald parapet frieze & upper gallery balustrade
  const frieze = new THREE.Mesh(new THREE.BoxGeometry(14.2, 0.55, 12.0), rbEmeraldMat);
  frieze.position.set(-0.6, 5.85, -0.8);
  g.add(frieze);
  const upperParapet = new THREE.Mesh(new THREE.BoxGeometry(13.8, 0.85, 11.6), whiteStuccoMat);
  upperParapet.position.set(-0.6, 6.45, -0.8);
  g.add(upperParapet);

  // Pillared Arched Front Portico (വരാന്ത)
  const porticoFloor = new THREE.Mesh(new THREE.BoxGeometry(13.4, 0.45, 3.0), whiteStuccoMat);
  porticoFloor.position.set(-0.6, 0.42, 6.15);
  g.add(porticoFloor);
  const porticoRoof = new THREE.Mesh(new THREE.BoxGeometry(13.8, 0.48, 3.2), rbEmeraldMat);
  porticoRoof.position.set(-0.6, 4.2, 6.15);
  g.add(porticoRoof);
  for (const px of [-6.4, -3.5, -0.6, 2.3, 5.2]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 3.6, 12), whiteStuccoMat);
    col.position.set(px, 2.35, 7.35);
    g.add(col);
  }
  for (const ax of [-4.95, -2.05, 0.85, 3.75]) {
    const arc = new THREE.Mesh(
      new THREE.TorusGeometry(1.38, 0.16, 8, 18, Math.PI),
      rbEmeraldMat
    );
    arc.position.set(ax, 3.05, 7.35);
    g.add(arc);
  }

  // Carved teak entrance doors & warm illuminated arched prayer hall windows
  const mainDoor = new THREE.Mesh(new THREE.BoxGeometry(2.6, 3.1, 0.24), darkTeakMat);
  mainDoor.position.set(-0.6, 2.0, 4.92);
  g.add(mainDoor);
  for (const wx of [-4.8, -2.8, 1.6, 3.6]) {
    const winBg = new THREE.Mesh(new THREE.BoxGeometry(1.35, 2.1, 0.18), rbEmeraldMat);
    winBg.position.set(wx, 2.45, 4.92);
    g.add(winBg);
    const winGlass = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.8, 0.22), warmGlowWinMat);
    winGlass.position.set(wx, 2.45, 4.95);
    g.add(winGlass);
  }
  // Side facade windows (visible during 360° aerial drone orbit)
  for (const sideX of [-7.42, 6.22]) {
    for (const wz of [-4.0, -1.2, 1.6]) {
      const sw = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.0, 1.35), warmGlowWinMat);
      sw.position.set(sideX, 2.6, wz);
      g.add(sw);
    }
  }

  // Traditional Tiered Kerala Terracotta Slope + Grand Ribbed Emerald Main Dome & Twin Side Mini-Domes
  const roof = new THREE.Mesh(new THREE.ConeGeometry(9.8, 2.8, 4), terracottaMat);
  roof.position.set(-0.6, 7.55, -0.8);
  roof.rotation.y = Math.PI / 4;
  g.add(roof);
  const domeDrum = new THREE.Mesh(new THREE.CylinderGeometry(2.75, 2.9, 1.35, 20), whiteStuccoMat);
  domeDrum.position.set(-0.6, 8.2, -0.8);
  g.add(domeDrum);
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(2.85, 24, 16, 0, TAU, 0, Math.PI / 2),
    rbEmeraldMat
  );
  dome.position.set(-0.6, 8.85, -0.8);
  g.add(dome);
  const domeSpire = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.45, 10), rbGoldMat);
  domeSpire.position.set(-0.6, 12.25, -0.8);
  g.add(domeSpire);
  for (const dx of [-5.8, 4.6]) {
    const smDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.98, 0.7, 14), whiteStuccoMat);
    smDrum.position.set(dx, 7.1, 4.1);
    g.add(smDrum);
    const smDome = new THREE.Mesh(
      new THREE.SphereGeometry(0.95, 16, 12, 0, TAU, 0, Math.PI / 2),
      rbEmeraldMat
    );
    smDome.position.set(dx, 7.45, 4.1);
    g.add(smDome);
    const smFin = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.55, 8), rbGoldMat);
    smFin.position.set(dx, 8.65, 4.1);
    g.add(smFin);
  }

  // Tall Detailed White & Emerald Minaret with Azan Speaker Balcony & Crown
  const minBase = new THREE.Mesh(new THREE.BoxGeometry(2.5, 2.4, 2.5), whiteStuccoMat);
  minBase.position.set(6.9, 1.3, 3.1);
  g.add(minBase);
  const minaret = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 1.18, 12.8, 16), whiteStuccoMat);
  minaret.position.set(6.9, 7.4, 3.1);
  g.add(minaret);
  for (const my of [5.4, 9.2]) {
    const mRing = new THREE.Mesh(new THREE.CylinderGeometry(1.16, 1.16, 0.32, 16), rbEmeraldMat);
    mRing.position.set(6.9, my, 3.1);
    g.add(mRing);
  }
  const balcony = new THREE.Mesh(new THREE.CylinderGeometry(1.62, 1.38, 0.72, 16), rbEmeraldMat);
  balcony.position.set(6.9, 12.1, 3.1);
  g.add(balcony);
  const balconyTop = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.92, 2.1, 14), whiteStuccoMat);
  balconyTop.position.set(6.9, 13.4, 3.1);
  g.add(balconyTop);
  const minDome = new THREE.Mesh(new THREE.ConeGeometry(1.18, 2.4, 16), rbGoldMat);
  minDome.position.set(6.9, 15.5, 3.1);
  g.add(minDome);

  // 4 Azan Loudspeaker Cones facing all 4 Mahallu directions
  for (let h = 0; h < 4; h++) {
    const ang = (h / 4) * TAU;
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.55, 10), whiteStuccoMat);
    horn.position.set(6.9 + Math.cos(ang) * 1.45, 12.6, 3.1 + Math.sin(ang) * 1.45);
    horn.rotation.z = -Math.PI / 2;
    horn.rotation.y = -ang;
    g.add(horn);
  }

  attachBuildingSignageSuite3D({
    group: g,
    texturesToDispose: ctx.texturesToDispose,
    maxAnisotropy: ctx.maxAnisotropy,
    nameMl: 'മഹല്ല് ജുമാ മസ്ജിദ്',
    detailsMl: 'ജുമാ മസ്ജിദ് · പ്രാർത്ഥനാ സമയം',
    icon: 'masjid',
    centerZ: -0.8,
    halfWidthX: 6.85,
    halfDepthZ: 5.75,
    sideBoardY: 3.9,
    gateBoardX: 5.2,
    gateBoardZ: 8.6,
  });
}
