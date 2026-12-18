// D68: confidential listing ("Důvěrná poptávka"). The ONE redaction rule, pure and shared by the server job mapper
// (functions/api/_shared.ts mapJobRow) and the form preview "Takhle to uvidí ostatní". It is an allowlist: a PublicJob
// field that is not copied in redactJob never reaches a viewer who may not see the listing in full.

import type { MyEngagement, PublicJob } from '../types/api.ts';

/** Shown instead of the poster's name on a redacted listing. */
export const CONFIDENTIAL_POSTER_NAME = 'Restaurátor';

/** Max length of "Podrobnosti pro přijatého" (shared by the server validation and the form). */
export const MAX_PRIVATE_DETAILS = 2000;

/** Default of the switch in the form: on for jobs. Offers ("Nabízím se") are never confidential (D74). */
export function defaultConfidential(jobType: PublicJob['jobType']): boolean {
  return jobType !== 'craftsman_available';
}

/**
 * Who sees a listing in full (confidential details and privateDetails): its author, the invited person of a direct
 * listing, and a worker whose engagement the poster accepted or started himself (an invitation reveals the poster anyway).
 * D71 (several invitees of one direct listing) must add its invitees here.
 */
export function seesFullListing(
  listing: { authorId: string; directTo?: string | null },
  viewer?: { userId: string; engagement?: Pick<MyEngagement, 'status' | 'initiatedBy'> }
): boolean {
  if (!viewer) return false;
  if (viewer.userId === listing.authorId) return true;
  if (listing.directTo && viewer.userId === listing.directTo) return true;
  const e = viewer.engagement;
  return !!e && (e.status === 'accepted' || e.initiatedBy === 'poster');
}

/** 'YYYY-MM-DD' → 'YYYY-MM'. */
export function monthOf(isoDate: string): string {
  return isoDate.slice(0, 7);
}

/** True for a redacted month-only date ('YYYY-MM'). */
export function isMonthOnly(date: string): boolean {
  return /^\d{4}-\d{2}$/.test(date);
}

/** The reduced view of a confidential listing. Input: the full listing as its author would get it. */
export function redactJob(job: PublicJob): PublicJob {
  const verified = job.poster.licenceVerified === true;
  return {
    id: job.id,
    title: job.title,
    description: job.description,
    jobType: job.jobType,
    monumentStatus: job.monumentStatus,
    crafts: job.crafts,
    region: job.region,
    city: '',
    dateFrom: monthOf(job.dateFrom),
    dateTo: monthOf(job.dateTo),
    budgetNote: job.budgetNote,
    ...(job.reward ? { reward: job.reward } : {}),
    status: job.status,
    visibility: job.visibility,
    createdAt: job.createdAt,
    poster: {
      id: '',
      name: CONFIDENTIAL_POSTER_NAME,
      group: verified ? 'licensed' : 'unlicensed',
      ...(verified ? { licenceVerified: true as const } : {}),
    },
    interestedCount: job.interestedCount,
    confidential: true,
    redacted: true,
    ...(job.privateDetails || job.hasPrivateDetails ? { hasPrivateDetails: true as const } : {}),
    // Viewer-specific fields that say nothing about the poster or the object.
    ...(job.isMine !== undefined ? { isMine: job.isMine } : {}),
    ...(job.myEngagement ? { myEngagement: job.myEngagement } : {}),
    ...(job.myInvites ? { myInvites: job.myInvites } : {}),
    // myBusyDays is left out: a day count from the real dates would let a worker narrow them by trying blocks.
  };
}
