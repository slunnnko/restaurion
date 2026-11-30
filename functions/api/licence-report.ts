import {
  DAILY_EMAIL_BUDGET,
  badJson,
  emailsSentToday,
  jsonResponse,
  noDb,
  parseAdminEmails,
  rateLimit,
  readJson,
  requireUser,
  resendConfigured,
  sendEmailViaResend,
} from './_shared.ts';
import type { PagesContext } from './_shared.ts';
import { buildLicenceReportEmail, validateLicenceReport } from './_lib/licenceReport.ts';
import { rrkpBase } from './_lib/rrkp.ts';
import { validationResponse } from './_lib/validate.ts';

/**
 * POST /api/licence-report { profileId, note, jobId? }
 * Authenticated users report a problem with a profile's MK ČR licence verification.
 * Sends an e-mail via Resend to every address in ADMIN_EMAILS (never exposed to the client).
 */
export async function onRequestPost(context: PagesContext): Promise<Response> {
  const { request, env } = context;
  if (!env.DB) return noDb();
  const db = env.DB;

  const auth = await requireUser(request, db);
  if ('response' in auth) return auth.response;

  const body = await readJson<Record<string, unknown>>(request);
  if (!body) return badJson();

  const { errors, values } = validateLicenceReport(body);
  if (Object.keys(errors).length > 0) return validationResponse(errors);

  const ok = await rateLimit(db, 'licence-report', auth.userId, 5, 60);
  if (!ok) {
    return jsonResponse({ error: 'Hlášení můžeš poslat nejvýše 5× za hodinu. Zkus to prosím později.' }, 429);
  }

  const [target, reporter] = await Promise.all([
    db
      .prepare(
        `SELECT id, name, licence_number, licence_verified, licence_check_result, licence_registry_id, licence_registry_name, licence_checked_at
         FROM profiles WHERE id = ? LIMIT 1`
      )
      .bind(values.profileId)
      .first<{
        id: string;
        name: string;
        licence_number: string | null;
        licence_verified: number;
        licence_check_result: string | null;
        licence_registry_id: string | null;
        licence_registry_name: string | null;
        licence_checked_at: string | null;
      }>(),
    db
      .prepare(`SELECT id, name, email FROM profiles WHERE id = ? LIMIT 1`)
      .bind(auth.userId)
      .first<{ id: string; name: string; email: string }>(),
  ]);

  if (!target) {
    return jsonResponse({ error: 'Profil nebyl nalezen.' }, 404);
  }
  if (!reporter) {
    return jsonResponse({ error: 'Pro tuto akci se musíte přihlásit.' }, 401);
  }

  const admins = parseAdminEmails(env);
  if (admins.length === 0) {
    return jsonResponse({ error: 'Kontakt na správce zatím není nastavený.' }, 503);
  }

  const { subject, html } = buildLicenceReportEmail({
    reporter,
    target: {
      id: target.id,
      name: target.name,
      licenceNumber: target.licence_number,
      licenceVerified: Boolean(target.licence_verified),
      licenceCheckResult: target.licence_check_result,
      licenceRegistryId: target.licence_registry_id,
      licenceRegistryName: target.licence_registry_name,
      licenceCheckedAt: target.licence_checked_at,
    },
    note: values.note,
    jobId: values.jobId,
    rrkpBaseUrl: rrkpBase(env),
    appUrl: env.APP_URL,
  });

  if (!resendConfigured(env)) {
    console.log('[dev] licence report', { to: admins, subject, profileId: target.id, reporterId: reporter.id });
    return jsonResponse({ ok: true });
  }

  const sentToday = await emailsSentToday(db);
  if (sentToday + admins.length > DAILY_EMAIL_BUDGET) {
    return jsonResponse({ error: 'Dnešní limit e-mailů je vyčerpán. Zkus to prosím zítra.' }, 503);
  }

  // Log under 'digest' to satisfy email_log CHECK(kind IN ('login_code', 'digest')) without a schema migration
  // while still counting against the shared daily Resend budget.
  const results = await Promise.all(
    admins.map((to) =>
      sendEmailViaResend(env, {
        to,
        kind: 'digest',
        profileId: reporter.id,
        subject,
        html,
      })
    )
  );
  if (!results.some(Boolean)) {
    return jsonResponse({ error: 'Zprávu se nepodařilo odeslat, zkus to prosím znovu.' }, 502);
  }

  return jsonResponse({ ok: true });
}
