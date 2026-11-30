import { escapeHtml } from '../_shared.ts';
import { DEFAULT_RRKP_BASE_URL } from './rrkp.ts';

export const LICENCE_REPORT_NOTE_MIN = 5;
export const LICENCE_REPORT_NOTE_MAX = 1000;

export interface LicenceReportInput {
  profileId: string;
  note: string;
  jobId?: string;
}

export function validateLicenceReport(
  body: Record<string, unknown>
): { errors: Record<string, string>; values: LicenceReportInput } {
  const errors: Record<string, string> = {};
  const profileId = typeof body.profileId === 'string' ? body.profileId.trim() : '';
  const note = typeof body.note === 'string' ? body.note.trim() : '';
  const jobId = typeof body.jobId === 'string' ? body.jobId.trim() : '';

  if (!profileId || profileId.length > 100) {
    errors.profileId = 'Chybí profil, kterého se hlášení týká.';
  }
  const noteLen = [...note].length;
  if (noteLen < LICENCE_REPORT_NOTE_MIN || noteLen > LICENCE_REPORT_NOTE_MAX) {
    errors.note = `Popiš prosím problém (${LICENCE_REPORT_NOTE_MIN}–${LICENCE_REPORT_NOTE_MAX} znaků).`;
  }
  if (jobId.length > 100) {
    errors.jobId = 'Neplatný odkaz na inzerát.';
  }

  return {
    errors,
    values: { profileId, note, ...(jobId ? { jobId } : {}) },
  };
}

export interface LicenceReportEmailData {
  reporter: { id: string; name: string; email: string };
  target: {
    id: string;
    name: string;
    licenceNumber: string | null;
    licenceVerified: boolean;
    licenceCheckResult: string | null;
    licenceRegistryId: string | null;
    licenceRegistryName: string | null;
    licenceCheckedAt: string | null;
  };
  note: string;
  jobId?: string;
  rrkpBaseUrl?: string;
  appUrl?: string;
}

export function buildLicenceReportEmail(data: LicenceReportEmailData): { subject: string; html: string } {
  const base = (data.rrkpBaseUrl || DEFAULT_RRKP_BASE_URL).replace(/\/$/, '');
  const registryUrl = data.target.licenceRegistryId
    ? `${base}/rejstrik/${encodeURIComponent(data.target.licenceRegistryId)}`
    : data.target.licenceNumber
      ? `${base}/rejstrik?form[cisloJednaci]=${encodeURIComponent(data.target.licenceNumber)}`
      : `${base}/rejstrik`;
  const appBase = (data.appUrl || 'https://restaurion.pages.dev').replace(/\/$/, '');
  const jobUrl = data.jobId ? `${appBase}/?job=${encodeURIComponent(data.jobId)}` : null;

  const statusText = data.target.licenceVerified
    ? 'Ověřeno (verified)'
    : data.target.licenceCheckResult || 'Neověřeno';

  const subject = `[Restaurion] Hlášení k ověření licence: ${data.target.name}`;
  const html = `
    <div style="font-family: sans-serif; color: #111111; max-width: 580px; margin: 0 auto; border: 2px solid #111111; border-radius: 16px; padding: 24px; background: #FFFDF7;">
      <div style="background: #FEF08A; border: 2px solid #111111; border-radius: 10px; padding: 6px 12px; display: inline-block; font-weight: 800; font-size: 12px; margin-bottom: 14px;">
        RESTAURION – HLÁŠENÍ K OVĚŘENÍ LICENCE MK ČR
      </div>
      <h2 style="margin: 0 0 12px 0; font-size: 18px;">${escapeHtml(data.target.name)}</h2>
      <p style="margin: 0 0 12px 0; font-size: 14px; white-space: pre-line; background: #FFFFFF; border: 2px solid #111111; border-radius: 12px; padding: 12px;">${escapeHtml(data.note)}</p>
      <table style="width: 100%; border-collapse: collapse; font-size: 13px; margin-bottom: 14px;">
        <tr><td style="padding: 4px 8px 4px 0; font-weight: 700;">Profil:</td><td>${escapeHtml(data.target.name)} (<code>${escapeHtml(data.target.id)}</code>)</td></tr>
        <tr><td style="padding: 4px 8px 4px 0; font-weight: 700;">Číslo povolení:</td><td>${escapeHtml(data.target.licenceNumber ?? 'neuvedeno')}</td></tr>
        <tr><td style="padding: 4px 8px 4px 0; font-weight: 700;">Stav kontroly:</td><td>${escapeHtml(statusText)}</td></tr>
        ${data.target.licenceRegistryName ? `<tr><td style="padding: 4px 8px 4px 0; font-weight: 700;">Jméno v rejstříku:</td><td>${escapeHtml(data.target.licenceRegistryName)}</td></tr>` : ''}
        ${data.target.licenceCheckedAt ? `<tr><td style="padding: 4px 8px 4px 0; font-weight: 700;">Ověřeno dne:</td><td>${escapeHtml(data.target.licenceCheckedAt)}</td></tr>` : ''}
        <tr><td style="padding: 4px 8px 4px 0; font-weight: 700;">Rejstřík MK ČR:</td><td><a href="${escapeHtml(registryUrl)}">${escapeHtml(registryUrl)}</a></td></tr>
        ${jobUrl ? `<tr><td style="padding: 4px 8px 4px 0; font-weight: 700;">Inzerát:</td><td><a href="${escapeHtml(jobUrl)}">${escapeHtml(jobUrl)}</a></td></tr>` : ''}
        <tr><td style="padding: 4px 8px 4px 0; font-weight: 700;">Nahlásil:</td><td>${escapeHtml(data.reporter.name || 'Bez jména')} &lt;${escapeHtml(data.reporter.email)}&gt; (<code>${escapeHtml(data.reporter.id)}</code>)</td></tr>
      </table>
    </div>
  `;
  return { subject, html };
}
