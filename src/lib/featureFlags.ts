import type { FeatureFlags } from '../types/api.ts';

export type FeatureFlagKey = keyof FeatureFlags;

export const FEATURE_FLAG_KEYS: readonly FeatureFlagKey[] = ['splitJobFilters', 'busyDaysWarning'] as const;

export const BASE_FEATURE_FLAGS: FeatureFlags = {
  splitJobFilters: false,
  busyDaysWarning: false,
};

export const FEATURE_FLAGS_SETTING_KEY = 'feature_flags';

/** Parses a stored JSON string from site_settings and merges known boolean flags over defaults. */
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
  const allowed = new Set<string>(FEATURE_FLAG_KEYS);
  const next: FeatureFlags = { ...current };
  for (const [key, value] of entries) {
    if (!allowed.has(key)) {
      return { ok: false, error: `Neznámý feature switch: ${key}.` };
    }
    if (typeof value !== 'boolean') {
      return { ok: false, error: `Hodnota pro ${key} musí být boolean.` };
    }
    next[key as FeatureFlagKey] = value;
  }
  return { ok: true, next };
}
