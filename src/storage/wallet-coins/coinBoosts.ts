import type { ActiveBoostInfo } from "./types";
export type { ActiveBoostInfo };

export function getActiveCoinBoost(now = new Date()): ActiveBoostInfo {
  const day = now.getDay(); // 5 = Friday
  const hour = now.getHours(); // 19..20 = 7 PM to 9 PM
  const reasonsMl: string[] = [];
  if (day === 5) reasonsMl.push('വെള്ളിയാഴ്ച ജുമുഅ സ്പെഷ്യൽ (2x)');
  if (hour >= 19 && hour < 21) reasonsMl.push('സായാഹ്ന പഠന സമയം 7–9 PM (2x)');
  return {
    is2xActive: reasonsMl.length > 0,
    reasonsMl,
    multiplier: reasonsMl.length > 0 ? 2 : 1,
  };
}
