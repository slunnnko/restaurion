import type { FeatureFlags, LicenceBadgeStyle } from '../types/api.ts';

export type BooleanFeatureKey = 'splitJobFilters' | 'busyDaysWarning';

export const FEATURE_FLAG_KEYS: readonly BooleanFeatureKey[] = ['splitJobFilters', 'busyDaysWarning'] as const;

/** D64: allowed styles of the licence mark. */
export const LICENCE_BADGE_STYLES: readonly LicenceBadgeStyle[] = ['pill', 'shield', 'rosette'] as const;

const isLicenceBadgeStyle = (v: unknown): v is LicenceBadgeStyle =>
  typeof v === 'string' && (LICENCE_BADGE_STYLES as readonly string[]).includes(v);

export const BASE_FEATURE_FLAGS: FeatureFlags = {
  splitJobFilters: false,
  busyDaysWarning: false,
  licenceBadge: 'pill',
};

export const FEATURE_FLAGS_SETTING_KEY = 'feature_flags';

/** Parses a stored JSON string from site_settings and merges known flags over defaults. */
export function parseFeatureFlags(
  raw: string | null | undefined,
  defaults: FeatureFlags = BASE_FEATURE_FLAGS
): FeatureFlags {
  const out: FeatureFlags = { ...defaults };
  if (!raw || typeof raw !== 'string') return out;
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return out;
    const obj = parsed as Record<string, unknown>;
    for (const key of FEATURE_FLAG_KEYS) {
      if (typeof obj[key] === 'boolean') out[key] = obj[key];
    }
    if (isLicenceBadgeStyle(obj.licenceBadge)) out.licenceBadge = obj.licenceBadge;
    return out;
  } catch {
    return out;
  }
}

/** Validates an admin PUT patch and merges it onto the current feature flags. */
export function mergeFeatureFlags(
  current: FeatureFlags,
  patch: unknown
): { ok: true; next: FeatureFlags } | { ok: false; error: string } {
  if (!patch || typeof patch !== 'object' || Array.isArray(patch)) {
    return { ok: false, error: 'Chybí objekt features.' };
  }
  const entries = Object.entries(patch as Record<string, unknown>);
  if (entries.length === 0) {
    return { ok: false, error: 'Vyber alespoň jeden feature switch.' };
  }
  const allowed = new Set<string>([...FEATURE_FLAG_KEYS, 'licenceBadge']);
  const next: FeatureFlags = { ...current };
  for (const [key, value] of entries) {
    if (!allowed.has(key)) {
      return { ok: false, error: `Neznámý feature switch: ${key}.` };
    }
    if (key === 'licenceBadge') {
      if (!isLicenceBadgeStyle(value)) {
        return { ok: false, error: 'Hodnota pro licenceBadge musí být pill, shield nebo rosette.' };
      }
      next.licenceBadge = value;
      continue;
    }
    if (typeof value !== 'boolean') {
      return { ok: false, error: `Hodnota pro ${key} musí být boolean.` };
    }
    next[key as BooleanFeatureKey] = value;
  }
  return { ok: true, next };
}
