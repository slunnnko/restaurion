/**
 * Feature flags for retired or optional UI elements.
 * Defaults stay off for UI hidden by user decision; opt in via NEXT_PUBLIC_* env vars at build time.
 */
export const FEATURES = {
  /**
   * "V tomto termínu máš X obsazeno" banner on JobCard and NotificationsPanel.
   * Hidden by default after D55 removed "Kdy nemůžu" from the profile settings.
   */
  busyDaysWarning: process.env.NEXT_PUBLIC_SHOW_BUSY_DAYS === '1',
} as const;
