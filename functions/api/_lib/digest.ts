// Denní souhrn notifikací e-mailem. Spouští ho plánovaný Worker (workers/digest); Pages Functions
// neumí Cron Triggers. Přihlašovací kódy se posílají hned jinde, tady je jen souhrn.

import { DAILY_EMAIL_BUDGET, emailsSentToday, escapeHtml, resendConfigured, sendEmailViaResend } from '../_shared.ts';
import type { Env } from '../_shared.ts';
import { runLicenceCheck } from './rrkp.ts';

export const LOGIN_CODE_RESERVE = 10;

export interface DigestCandidate {
  profileId: string;
  email: string;
  oldestUnread: string;
}

/** Nejstarší nepřečtené první; zbytek se přenese na další den sám (emailed_at zůstane NULL). */
export function pickDigestRecipients<T extends { oldestUnread: string }>(rows: T[], budget: number): T[] {
  if (budget <= 0) return [];
  return [...rows].sort((a, b) => a.oldestUnread.localeCompare(b.oldestUnread)).slice(0, budget);
}

/** Event types that never go into the e-mail digest (D41, D43). `job_removed` (D46) does go in, with its reason. */
export const NON_DIGEST_TYPES = ['contacted', 'no_deal', 'reopened'];
const NON_DIGEST_SQL = NON_DIGEST_TYPES.map((t) => `'${t}'`).join(', ');

const LABELS: Record<string, string> = {
  job_match: 'Nová zakázka pro vás',
  interest: 'Někdo projevil zájem o vaši zakázku',
  accepted: 'Zadavatel vás přijal',
  declined: 'Zadavatel vybral jiného řemeslníka',
  withdrawn: 'Řemeslník odstoupil od zakázky',
  job_closed: 'Zakázka byla ukončena',
  invited: 'Nová poptávka pro vás',
  invite_accepted: 'Řemeslník potvrdil vaši poptávku',
  invite_declined: 'Řemeslník vaši poptávku odmítl',
  invite_cancelled: 'Poptávka byla zrušena',
  job_removed: 'Správce odstranil váš inzerát',
};

interface NotificationRow {
  id: string;
  type: string;
  title: string | null;
  reason?: string | null;
}

export function buildDigestHtml(items: NotificationRow[], appUrl: string): string {
  const list = items
    .map((n) => {
      if (n.type === 'job_removed') {
        return `<li style="margin-bottom:6px;"><b>${escapeHtml(LABELS.job_removed)}</b>${n.title ? ` „${escapeHtml(n.title)}“` : ''}.${n.reason?.trim() ? ` Důvod: ${escapeHtml(n.reason)}` : ''}</li>`;
      }
      const extra =
        n.reason?.trim() && (n.type === 'job_closed' || n.type === 'declined' || n.type === 'invite_cancelled' || n.type === 'invite_declined' || n.type === 'withdrawn')
          ? ` – Zpráva: ${escapeHtml(n.reason.trim())}`
          : '';
      return `<li style="margin-bottom:6px;"><b>${escapeHtml(LABELS[n.type] ?? n.type)}</b>${n.title ? `: ${escapeHtml(n.title)}` : ''}${extra}</li>`;
    })
    .join('');
  const link = `${appUrl}/?profil=1`;
  return `
    <div style="font-family: sans-serif; color: #111111; max-width: 520px; margin: 0 auto; border: 2px solid #111111; border-radius: 16px; padding: 24px; background: #FFFDF7;">
      <div style="background: #FEF08A; border: 2px solid #111111; border-radius: 10px; padding: 8px 14px; display: inline-block; font-weight: 800; font-size: 12px; margin-bottom: 16px;">
        RESTAURION – DENNÍ SOUHRN
      </div>
      <h2 style="margin: 0 0 12px 0; font-size: 20px;">Máte nové upozornění</h2>
      <ul style="padding-left: 18px; margin: 0 0 16px 0;">${list}</ul>
      <p style="margin: 0 0 12px 0;"><a href="${escapeHtml(appUrl)}/" style="color:#111111;font-weight:800;">Otevřít Restaurion</a></p>
      <p style="font-size: 13px; color: #444;"><a href="${escapeHtml(link)}" style="color:#444;">Nastavení upozornění / Teď nepřijímám zakázky</a></p>
    </div>`;
}

/** Maže staré rate-limit události a prošlé přihlašovací kódy. Běží i bez nastaveného Resendu. */
export async function cleanupOldRows(db: NonNullable<Env['DB']>): Promise<void> {
  await db.prepare(`DELETE FROM rate_limit_events WHERE created_at < datetime('now', '-2 days')`).run();
  await db.prepare(`DELETE FROM login_codes WHERE expires_at < datetime('now', '-1 day')`).run();
}

/** Profiles per recheck run: 1 list + up to 5 detail requests each stays within the 50-subrequest cap (5 × 6 = 30). */
export const RECHECK_BATCH = 5;

/** D49: up to 5 profiles whose licence was never checked or not for 30 days (never-checked first); catches revoked permits.
 *  Runs from its own cron (workers/digest/index.ts), not from runDigest. Never throws. */
export async function recheckLicences(env: Env): Promise<void> {
  if (!env.DB) return;
  try {
    const due = await env.DB
      .prepare(
        `SELECT id FROM profiles WHERE licence_number IS NOT NULL AND licence_number <> ''
           AND (licence_checked_at IS NULL OR licence_checked_at < datetime('now', '-30 days'))
         ORDER BY licence_checked_at IS NOT NULL, licence_checked_at LIMIT ${RECHECK_BATCH}`
      )
      .all<{ id: string }>();
    for (const r of due.results) {
      try {
        await runLicenceCheck(env.DB, r.id, env);
      } catch (err) {
        console.error('Opakovaná kontrola licence selhala:', err);
      }
    }
  } catch (err) {
    console.error('Výběr profilů k opakované kontrole licence selhal:', err);
  }
}

/** Vrací počet odeslaných souhrnů. Nejdřív úklid; bez RESEND_API_KEY a RESEND_FROM pak nic neposílá. */
export async function runDigest(env: Env): Promise<number> {
  if (!env.DB) return 0;
  const db = env.DB;
  await cleanupOldRows(db);
  if (!resendConfigured(env)) return 0;
  const appUrl = (env.APP_URL || 'https://restaurion.cz').replace(/\/$/, '');

  const budget = DAILY_EMAIL_BUDGET - (await emailsSentToday(db)) - LOGIN_CODE_RESERVE;
  if (budget <= 0) return 0;

  const rows = await db
    .prepare(
      `SELECT p.id AS profileId, p.email AS email, MIN(n.created_at) AS oldestUnread
       FROM profiles p JOIN notifications n ON n.profile_id = p.id
       WHERE p.email_digest = 1 AND p.consent_at IS NOT NULL AND n.read_at IS NULL AND n.emailed_at IS NULL
         AND n.type NOT IN (${NON_DIGEST_SQL})
       GROUP BY p.id, p.email ORDER BY oldestUnread ASC LIMIT ?`
    )
    .bind(budget)
    .all<DigestCandidate>();

  let count = 0;
  for (const r of pickDigestRecipients(rows.results, budget)) {
    const items = await db
      .prepare(
        // D68: the digest carries only the title, so a confidential listing needs no redaction here.
        `SELECT n.id, n.type, n.reason, j.title FROM notifications n LEFT JOIN jobs j ON j.id = n.job_id AND (j.visibility IN ('public', 'direct') OR n.type IN ('job_closed', 'job_removed'))
         WHERE n.profile_id = ? AND n.read_at IS NULL AND n.emailed_at IS NULL AND n.type NOT IN (${NON_DIGEST_SQL}) ORDER BY n.created_at LIMIT 50`
      )
      .bind(r.profileId)
      .all<NotificationRow>();
    if (items.results.length === 0) continue;

    const ok = await sendEmailViaResend(env, {
      to: r.email,
      kind: 'digest',
      profileId: r.profileId,
      subject: `Restaurion: ${items.results.length} nových upozornění`,
      html: buildDigestHtml(items.results, appUrl),
    });
    if (!ok) continue;
    const ids = items.results.map((i) => i.id);
    await db
      .prepare(`UPDATE notifications SET emailed_at = datetime('now') WHERE id IN (${ids.map(() => '?').join(',')})`)
      .bind(...ids)
      .run();
    count++;
  }
  return count;
}
