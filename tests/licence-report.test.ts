import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildLicenceReportEmail, validateLicenceReport } from '../functions/api/_lib/licenceReport.ts';
import { mapJobRow, parseAdminEmails, verifiedLicenceFields } from '../functions/api/_shared.ts';
import type { JobRow } from '../functions/api/_shared.ts';

test('validateLicenceReport: accepts valid payload and trims fields', () => {
  const { errors, values } = validateLicenceReport({
    profileId: ' u-1 ',
    note: '  Jméno v rejstříku má jiné příjmení po svatbě.  ',
    jobId: ' j-42 ',
  });
  assert.deepEqual(errors, {});
  assert.deepEqual(values, {
    profileId: 'u-1',
    note: 'Jméno v rejstříku má jiné příjmení po svatbě.',
    jobId: 'j-42',
  });
});

test('validateLicenceReport: rejects missing profileId, short note, and over-long note', () => {
  const short = validateLicenceReport({ profileId: '', note: 'abc' });
  assert.ok(short.errors.profileId);
  assert.ok(short.errors.note);

  const long = validateLicenceReport({ profileId: 'u-1', note: 'x'.repeat(1001) });
  assert.equal(long.errors.profileId, undefined);
  assert.ok(long.errors.note);
});

test('buildLicenceReportEmail: escapes HTML and links direct registry record or search', () => {
  const verified = buildLicenceReportEmail({
    reporter: { id: 'r-1', name: 'Eva <script>', email: 'eva@example.cz' },
    target: {
      id: 't-1',
      name: 'Jan & Syn',
      licenceNumber: '15.077/91',
      licenceVerified: true,
      licenceCheckResult: 'verified',
      licenceRegistryId: 'bCShJ3Y',
      licenceRegistryName: 'Jan Novák',
      licenceCheckedAt: '2026-11-30 10:00:00',
    },
    note: 'Prosím opravit <img src=x>',
    jobId: 'j-9',
    rrkpBaseUrl: 'https://rrkp.mkcr.cz',
    appUrl: 'https://restaurion.pages.dev',
  });
  assert.ok(verified.subject.includes('Jan & Syn'));
  assert.ok(verified.html.includes('https://rrkp.mkcr.cz/rejstrik/bCShJ3Y'));
  assert.ok(verified.html.includes('https://restaurion.pages.dev/?job=j-9'));
  assert.ok(verified.html.includes('&lt;script&gt;'));
  assert.ok(verified.html.includes('&lt;img src=x&gt;'));

  const unverified = buildLicenceReportEmail({
    reporter: { id: 'r-1', name: 'Eva', email: 'eva@example.cz' },
    target: {
      id: 't-2',
      name: 'Petr',
      licenceNumber: '7690/95',
      licenceVerified: false,
      licenceCheckResult: 'name_mismatch',
      licenceRegistryId: null,
      licenceRegistryName: null,
      licenceCheckedAt: null,
    },
    note: 'Číslo je správně, nesedí jen firma.',
  });
  assert.ok(unverified.html.includes('https://rrkp.mkcr.cz/rejstrik?form[cisloJednaci]=7690%2F95'));
  assert.ok(unverified.html.includes('name_mismatch'));
});

test('parseAdminEmails: splits comma-separated entries cleanly', () => {
  assert.deepEqual(parseAdminEmails({ ADMIN_EMAILS: ' a@b.cz , c@d.cz , ' }), ['a@b.cz', 'c@d.cz']);
  assert.deepEqual(parseAdminEmails({}), []);
});

const baseJobRow: JobRow = {
  id: 'j-1',
  author_id: 'u-1',
  title: 'Test',
  description: '',
  job_type: 'subcontract_needed',
  monument_status: 'craft_work',
  monument_name: null,
  image_url: null,
  photos_json: '[]',
  required_crafts_json: '["kamen"]',
  region: 'Jihomoravský',
  city: 'Brno',
  date_from: '2026-12-01',
  date_to: '2026-12-10',
  budget_note: 'Dohodou',
  reward_type: 'negotiable',
  reward_amount: null,
  reward_currency: null,
  reward_scope: null,
  status: 'active',
  visibility: 'public',
  direct_to: null,
  direct_to_name: null,
  di_id: null,
  di_status: null,
  di_respond_by: null,
  di_contacted_at: null,
  created_at: '2026-11-30 10:00:00',
  expires_at: '2026-12-24',
  a_name: 'Jan Novák',
  a_group: 'licensed',
  a_licence_number: '15.077/91',
  a_licence_verified: 1,
  a_licence_registry_id: 'bCShJ3Y',
  a_licence_registry_name: 'Novák Jan',
  a_licence_scope: '["Malířská díla"]',
  a_licence_checked_at: '2026-11-30 09:00:00',
  a_licence_check_result: 'verified',
  a_email: 'jan@example.cz',
  a_phone: '+420 777 111 222',
  a_portfolio_url: null,
  a_instagram: null,
  a_whatsapp: null,
  a_facebook: null,
  interested_count: 0,
  ended_count: 0,
};

test('mapJobRow: exposes public registry URL/scope for verified poster, hides registryName from anonymous and never exposes licenceNumber', () => {
  const anon = mapJobRow(baseJobRow);
  assert.equal(anon.poster.licenceVerified, true);
  assert.equal(anon.poster.licenceRegistryUrl, 'https://rrkp.mkcr.cz/rejstrik/bCShJ3Y');
  assert.deepEqual(anon.poster.licenceScope, ['Malířská díla']);
  assert.equal(anon.poster.licenceRegistryName, undefined);
  assert.equal('licenceNumber' in anon.poster, false);

  const loggedIn = mapJobRow(baseJobRow, { userId: 'u-2' });
  assert.equal(loggedIn.poster.licenceRegistryName, 'Novák Jan');
  assert.equal(loggedIn.poster.licenceRegistryUrl, 'https://rrkp.mkcr.cz/rejstrik/bCShJ3Y');
});

test('verifiedLicenceFields: unverified carries licenceCheckReason without leaking registry name', () => {
  const f = verifiedLicenceFields({
    licence_number: '7690/95',
    licence_verified: 0,
    licence_check_result: 'name_mismatch',
    licence_registry_name: 'Surma Radomír',
    licence_checked_at: '2026-11-30 08:00:00',
  });
  assert.deepEqual(f, {
    licenceUnverified: true,
    licenceCheckReason: 'name_mismatch',
    licenceCheckedAt: '2026-11-30 08:00:00',
  });
  assert.equal(
    Object.keys(verifiedLicenceFields({ licence_number: '7690/95', licence_verified: 0, licence_check_result: 'unavailable' })).length,
    0
  );
});
