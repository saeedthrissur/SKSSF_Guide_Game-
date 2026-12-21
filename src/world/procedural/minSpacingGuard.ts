/**
 * Minimum Category Spacing Guard & World Layout Auditor
 *
 * Enforces deterministic minimum center-to-center spacing (meters) between
 * duplicate or same-category landmarks/hubs across Malabar, Al-Bayan, and procedural sectors
 * so important civic facilities never cluster unrealistically.
 */

export type SpacingCategory =
  | 'office'
  | 'panchayat_office'
  | 'masjid'
  | 'town'
  | 'airport'
  | 'metro_station'
  | 'waterside_house'
  | 'transport_stand';

export const MIN_CATEGORY_SPACING_M: Readonly<Record<SpacingCategory, number>> = {
  office: 85,
  panchayat_office: 220,
  masjid: 140,
  town: 180,
  airport: 600,
  metro_station: 110,
  waterside_house: 44,
  transport_stand: 95,
};

export interface SpacingCandidate {
  id: string;
  category: SpacingCategory;
  x: number;
  z: number;
}

export interface SpacingViolation {
  category: SpacingCategory;
  firstId: string;
  secondId: string;
  distanceM: number;
  requiredMinM: number;
}

/**
 * Checks whether placing a candidate `(x, z)` of `category` satisfies minimum spacing
 * against all previously placed records of the SAME category.
 */
export function isSpacingCompliant(
  x: number,
  z: number,
  category: SpacingCategory,
  existing: ReadonlyArray<SpacingCandidate>,
  overrideMinM?: number
): boolean {
  const minDist = overrideMinM ?? MIN_CATEGORY_SPACING_M[category];
  const minSq = minDist * minDist;
  for (let i = 0; i < existing.length; i++) {
    const item = existing[i];
    if (item.category !== category) continue;
    const dx = x - item.x;
    const dz = z - item.z;
    if (dx * dx + dz * dz < minSq) return false;
  }
  return true;
}

/**
 * Resolves a greedy non-overlapping subset preserving category minimum spacing.
 */
export function filterSpacingCompliant<T extends SpacingCandidate>(items: ReadonlyArray<T>): T[] {
  const accepted: T[] = [];
  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    if (isSpacingCompliant(item.x, item.z, item.category, accepted)) {
      accepted.push(item);
    }
  }
  return accepted;
}

/**
 * Audits any set of placed entities against `MIN_CATEGORY_SPACING_M` and returns violations.
 */
export function auditWorldSpacingCompliance(
  entries: ReadonlyArray<SpacingCandidate>
): { compliant: boolean; totalChecked: number; violations: SpacingViolation[] } {
  const violations: SpacingViolation[] = [];
  for (let i = 0; i < entries.length; i++) {
    const a = entries[i];
    const req = MIN_CATEGORY_SPACING_M[a.category];
    for (let j = i + 1; j < entries.length; j++) {
      const b = entries[j];
      if (a.category !== b.category) continue;
      const dist = Math.hypot(a.x - b.x, a.z - b.z);
      if (dist < req) {
        violations.push({
          category: a.category,
          firstId: a.id,
          secondId: b.id,
          distanceM: Math.round(dist * 10) / 10,
          requiredMinM: req,
        });
      }
    }
  }
  return {
    compliant: violations.length === 0,
    totalChecked: entries.length,
    violations,
  };
}
