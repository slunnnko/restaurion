import type { FeatureFlags } from '@/types/api';
import { BASE_FEATURE_FLAGS } from './featureFlags';

/**
 * Initial/offline default feature flags before GET /api/features responds.
 * Once GET /api/features loads, the server values (D1 site_settings.feature_flags,
 * defaulting to false) are authoritative.
 */
export const FEATURES: FeatureFlags = {
  ...BASE_FEATURE_FLAGS,
  busyDaysWarning: process.env.NEXT_PUBLIC_SHOW_BUSY_DAYS === '1',
};
