import { mergeHybridRemotePeers, type CommunityPeerProfile } from "../../utils/communityPeersEngine";
import {
  clampToPostLaunchTimestamp,
  formatMalayalamDate as formatPostLaunchMalayalamDate,
} from "../../utils/malayalamDate";
import { computePlayerRank } from "../../utils/rankSystem";
import {
  formatShortUserId,
  getUserBatchFromId,
  type UserBatchId,
} from "./ecosystemCrypto";

export const SYNC_QUEUE_KEY = "skssf_eco_sync_queue_v1";

export interface SyncMutation {
  id: string;
  batch: UserBatchId;
  userId: string;
  ledgerHead: string;
  ts: number;
  kind: 'wallet_delta' | 'profile_update' | 'gift_burn' | 'seasonal_score';
}

export interface SupabasePublicProfilePayload {
  userId: string;
  displayName: string;
  avatarEmblemId?: string;
  district?: string;
  country?: string;
  xp: number;
  completedLessons: number;
  gold: number;
  diamonds: number;
  hideProfile?: boolean;
  hideRegistrationAnnouncement?: boolean;
}

export interface SupabaseStudyCirclePayload {
  circleId: string;
  name: string;
  motto: string;
  creatorUserId: string;
  adminUserIds: string[];
  coAdminUserIds: string[];
  memberCount: number;
}

export interface SyncAdapter {
  readonly mode: 'offline_first' | 'supabase_sharded';
  readonly hybridMode: boolean;
  readonly provider: 'supabase';
  resolveShardName(batch: UserBatchId): string;
  enqueueMutation(mutation: SyncMutation): void;
  getPendingCount(): number;
  flushIfConfigured(): Promise<{ synced: number; offline: boolean }>;
  syncHybridCommunityPeers(): Promise<{ loaded: number; hybrid: boolean }>;
  pushPublicProfile(payload: SupabasePublicProfilePayload): Promise<{ synced: boolean; offline: boolean }>;
  publishRegistrationEvent(payload: {
    userId: string;
    displayName: string;
    placeLabel?: string;
    hiddenByUser?: boolean;
  }): Promise<{ published: boolean; offline: boolean }>;
  syncStudyCircle(payload: SupabaseStudyCirclePayload): Promise<{ synced: boolean; offline: boolean }>;
}

export function resolveBatchShard(batch: UserBatchId): string {
  const normalized = (batch || 'B1').toUpperCase();
  const namedShards: Record<string, string> = {
    B1: 'supabase-shard-b1-kerala-north',
    B2: 'supabase-shard-b2-kerala-central',
    B3: 'supabase-shard-b3-kerala-south',
    B4: 'supabase-shard-b4-global-gcc',
  };
  if (namedShards[normalized]) return namedShards[normalized];
  const m = normalized.match(/^B(\d+)$/);
  if (m) return `supabase-shard-b${m[1]}`;
  return namedShards.B1;
}

function getSupabaseSocketConfig(): { url: string; anonKey: string } | null {
  try {
    const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env;
    const url = (env?.VITE_SUPABASE_URL ?? '').trim().replace(/\/+$/, '');
    const anonKey = (env?.VITE_SUPABASE_ANON_KEY ?? '').trim();
    if (!url || !anonKey) return null;
    return { url, anonKey };
  } catch {
    return null;
  }
}

/**
 * Silent, optional, anonymous visit counter ping for future Supabase socket connection.
 * 100% no-op while VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY are empty; never sends PII or blocks offline UX.
 */
export async function sendAnonymousVisitPing(meta?: {
  batch?: UserBatchId;
  completedLessons?: number;
}): Promise<{ sent: boolean; offline: boolean }> {
  const cfg = getSupabaseSocketConfig();
  if (!cfg) return { sent: false, offline: true };
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return { sent: false, offline: true };
  }
  try {
    const res = await fetch(`${cfg.url}/rest/v1/anonymous_visits`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: cfg.anonKey,
        Authorization: `Bearer ${cfg.anonKey}`,
        Prefer: 'return=minimal',
      },
      body: JSON.stringify({
        app_id: 'APP-SK-GUIDE-2026-A7K9',
        batch: meta?.batch ?? 'B1',
        completed_lessons: typeof meta?.completedLessons === 'number' ? meta.completedLessons : 0,
        visited_at: new Date().toISOString(),
      }),
      keepalive: true,
    });
    return { sent: res.ok, offline: false };
  } catch {
    return { sent: false, offline: true };
  }
}

export const ecosystemSyncAdapter: SyncAdapter = {
  get mode(): 'offline_first' | 'supabase_sharded' {
    return getSupabaseSocketConfig() ? 'supabase_sharded' : 'offline_first';
  },
  get hybridMode(): boolean {
    return Boolean(getSupabaseSocketConfig());
  },
  provider: 'supabase',
  resolveShardName: resolveBatchShard,
  enqueueMutation(mutation: SyncMutation) {
    try {
      const raw = localStorage.getItem(SYNC_QUEUE_KEY);
      const list: SyncMutation[] = raw ? JSON.parse(raw) : [];
      const next = [...list.slice(-49), mutation];
      localStorage.setItem(SYNC_QUEUE_KEY, JSON.stringify(next));
    } catch {
      // Offline-safe no-op
    }
  },
  getPendingCount() {
    try {
      const raw = localStorage.getItem(SYNC_QUEUE_KEY);
      const list = raw ? JSON.parse(raw) : [];
      return Array.isArray(list) ? list.length : 0;
    } catch {
      return 0;
    }
  },
  async flushIfConfigured() {
    const cfg = getSupabaseSocketConfig();
    if (!cfg || (typeof navigator !== 'undefined' && navigator.onLine === false)) {
      return { synced: 0, offline: true };
    }
    try {
      const raw = localStorage.getItem(SYNC_QUEUE_KEY);
      const pending: SyncMutation[] = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(pending) || pending.length === 0) {
        return { synced: 0, offline: false };
      }
      const res = await fetch(`${cfg.url}/rest/v1/ecosystem_mutations`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: cfg.anonKey,
          Authorization: `Bearer ${cfg.anonKey}`,
          Prefer: 'return=minimal',
        },
        body: JSON.stringify(
          pending.map((m) => ({
            app_id: 'APP-SK-GUIDE-2026-A7K9',
            shard: resolveBatchShard(m.batch),
            batch: m.batch,
            user_id: m.userId,
            ledger_head: m.ledgerHead,
            kind: m.kind,
            ts: m.ts,
          }))
        ),
      });
      if (!res.ok) return { synced: 0, offline: false };
      localStorage.setItem(SYNC_QUEUE_KEY, JSON.stringify([]));
      return { synced: pending.length, offline: false };
    } catch {
      return { synced: 0, offline: true };
    }
  },
  async pushPublicProfile(payload: SupabasePublicProfilePayload) {
    const cfg = getSupabaseSocketConfig();
    if (!cfg || (typeof navigator !== 'undefined' && navigator.onLine === false)) {
      return { synced: false, offline: true };
    }
    try {
      const res = await fetch(`${cfg.url}/rest/v1/public_learner_profiles`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: cfg.anonKey,
          Authorization: `Bearer ${cfg.anonKey}`,
          Prefer: 'resolution=merge-duplicates,return=minimal',
        },
        body: JSON.stringify({
          app_id: 'APP-SK-GUIDE-2026-A7K9',
          user_id: payload.userId,
          display_name: payload.displayName,
          avatar_emblem_id: payload.avatarEmblemId || null,
          district: payload.district || null,
          country: payload.country || null,
          xp: payload.xp,
          completed_lessons: payload.completedLessons,
          gold: payload.gold,
          diamonds: payload.diamonds,
          hide_profile: Boolean(payload.hideProfile),
          updated_at: new Date().toISOString(),
        }),
      });
      return { synced: res.ok, offline: false };
    } catch {
      return { synced: false, offline: true };
    }
  },
  async publishRegistrationEvent(payload) {
    if (payload.hiddenByUser) return { published: false, offline: false };
    const cfg = getSupabaseSocketConfig();
    if (!cfg || (typeof navigator !== 'undefined' && navigator.onLine === false)) {
      return { published: false, offline: true };
    }
    try {
      const res = await fetch(`${cfg.url}/rest/v1/registration_events`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: cfg.anonKey,
          Authorization: `Bearer ${cfg.anonKey}`,
          Prefer: 'return=minimal',
        },
        body: JSON.stringify({
          app_id: 'APP-SK-GUIDE-2026-A7K9',
          user_id: payload.userId,
          display_name: payload.displayName || 'പഠിതാവ്',
          place_label: payload.placeLabel || null,
          created_at: new Date().toISOString(),
        }),
      });
      return { published: res.ok, offline: false };
    } catch {
      return { published: false, offline: true };
    }
  },
  async syncStudyCircle(payload: SupabaseStudyCirclePayload) {
    const cfg = getSupabaseSocketConfig();
    if (!cfg || (typeof navigator !== 'undefined' && navigator.onLine === false)) {
      return { synced: false, offline: true };
    }
    try {
      const res = await fetch(`${cfg.url}/rest/v1/study_circles`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: cfg.anonKey,
          Authorization: `Bearer ${cfg.anonKey}`,
          Prefer: 'resolution=merge-duplicates,return=minimal',
        },
        body: JSON.stringify({
          app_id: 'APP-SK-GUIDE-2026-A7K9',
          circle_id: payload.circleId,
          name: payload.name,
          motto: payload.motto,
          creator_user_id: payload.creatorUserId,
          admin_user_ids: payload.adminUserIds,
          co_admin_user_ids: payload.coAdminUserIds,
          member_count: payload.memberCount,
          updated_at: new Date().toISOString(),
        }),
      });
      return { synced: res.ok, offline: false };
    } catch {
      return { synced: false, offline: true };
    }
  },
  async syncHybridCommunityPeers() {
    const cfg = getSupabaseSocketConfig();
    if (!cfg || (typeof navigator !== 'undefined' && navigator.onLine === false)) {
      return { loaded: 0, hybrid: false };
    }
    try {
      const res = await fetch(
        `${cfg.url}/rest/v1/public_learner_profiles?select=user_id,display_name,xp,gold,diamonds,completed_lessons,clan_id,privacy&limit=50`,
        {
          headers: {
            apikey: cfg.anonKey,
            Authorization: `Bearer ${cfg.anonKey}`,
          },
        }
      );
      if (!res.ok) return { loaded: 0, hybrid: true };
      const rows = (await res.json()) as Array<Record<string, unknown>>;
      if (!Array.isArray(rows)) return { loaded: 0, hybrid: true };
      const mapped: CommunityPeerProfile[] = rows
        .filter((r) => typeof r.user_id === 'string' && typeof r.display_name === 'string')
        .map((r) => {
          const xp = Math.max(0, Number(r.xp) || 0);
          const lessons = Math.max(0, Math.min(62, Number(r.completed_lessons) || 0));
          const rk = computePlayerRank(xp, lessons);
          const priv = (r.privacy || {}) as Record<string, unknown>;
          return {
            userId: String(r.user_id),
            displayName: String(r.display_name).slice(0, 40),
            country: 'ഇന്ത്യ',
            state: 'കേരളം',
            district: 'മലപ്പുറം',
            villageName: 'കേരളം',
            regionLabel: 'കേരളം',
            avatarEmblemId: 'monogram',
            xp,
            gold: Math.max(0, Number(r.gold) || 0),
            diamonds: Math.max(0, Number(r.diamonds) || 0),
            completedLessons: lessons,
            rankTier: rk.current.tier,
            rankTitleMl: rk.current.titleMl,
            rankTitleEn: rk.current.titleEn,
            gamesPlayed: Math.max(1, Math.round(lessons * 0.8)),
            wins: Math.max(0, Math.round(lessons * 0.6)),
            losses: Math.max(0, Math.round(lessons * 0.2)),
            correctAnswers: Math.max(0, lessons * 3),
            wrongAnswers: Math.max(0, lessons),
            accuracyPct: 75,
            lastActiveText: 'സജീവം (Active)',
            isOnline: false,
            clanId:
              typeof r.clan_id === 'string' && r.clan_id.startsWith('clan_')
                ? (r.clan_id as CommunityPeerProfile['clanId'])
                : 'clan_malabar',
            badgesCount: Math.max(0, Math.floor(lessons / 5)),
            joinedAt: clampToPostLaunchTimestamp(Date.now() - 86_400_000 * 2),
            joinedDateMl: formatPostLaunchMalayalamDate(
              clampToPostLaunchTimestamp(Date.now() - 86_400_000 * 2)
            ),
            timelinePosts: [],
            privacy: {
              showRank: priv.showRank !== false,
              showGold: priv.showGold !== false,
              showDiamonds: priv.showDiamonds !== false,
              showGameStats: priv.showGameStats !== false,
              showLastSeen: priv.showLastSeen !== false,
            },
            joinedMinutesAgo: 15,
            _s: 0,
          };
        });
      mergeHybridRemotePeers(mapped);
      return { loaded: mapped.length, hybrid: true };
    } catch {
      return { loaded: 0, hybrid: true };
    }
  },
};

