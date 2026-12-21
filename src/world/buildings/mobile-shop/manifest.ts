import {
  MAHALLU_LANDMARKS,
  sampleEdgeAtT,
} from '../../../utils/mahalluLoopRoute';
import { resolveSafeLandPlacement } from '../../infrastructure/roads/spatialClearanceGuard';
import { ORGANIZATION_OFFICE_SPECS } from '../organization-offices/organizationOffices3D';

export interface MobileShopLandmarkSpec {
  id: 'mobile_shop_malabar';
  nameMl: string;
  shortLabelMl: string;
  arabicLabel: string;
  x: number;
  z: number;
  headingRad: number;
  rechargeRadiusM: number;
  roadAnchorX: number;
  roadAnchorZ: number;
}

function buildMobileShopSpec(): MobileShopLandmarkSpec {
  const sample = sampleEdgeAtT('c1_outer_n', 0.28);
  const rawX = sample.x + sample.rx * -1 * 22.0;
  const rawZ = sample.z + sample.rz * -1 * 22.0;
  const safe = resolveSafeLandPlacement(rawX, rawZ, 7.5, 'standard_building');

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
    fx += sample.rx * -1 * 6;
    fz += sample.rz * -1 * 6;
  }

  return {
    id: 'mobile_shop_malabar',
    nameMl: 'മൊബൈൽ ഷോപ്പ് · مَحَلُّ الْهَوَاتِفِ',
    shortLabelMl: 'മൊബൈൽ ഷോപ്പ്',
    arabicLabel: 'مَحَلُّ الْهَوَاتِفِ',
    x: Math.round(fx * 10) / 10,
    z: Math.round(fz * 10) / 10,
    headingRad: Math.atan2(sample.x - fx, sample.z - fz),
    rechargeRadiusM: 14.5,
    roadAnchorX: sample.x,
    roadAnchorZ: sample.z,
  };
}

export const MOBILE_SHOP_LANDMARK_SPEC: MobileShopLandmarkSpec = buildMobileShopSpec();
