import assert from 'node:assert/strict';
import test from 'node:test';
import { mapJobRow } from '../functions/api/_shared.ts';
import type { JobRow, JobViewer } from '../functions/api/_shared.ts';
import { validateNewJob } from '../functions/api/_lib/validate.ts';
import { MAX_PRIVATE_DETAILS, redactJob } from '../src/lib/confidential.ts';

const SECRETS = {
  city: 'Tajneměstice',
  monument: 'Zámek Tajemný',
  poster: 'Jaroslav Skrytý',
  email: 'skryty@example.test',
  phone: '+420 777 123 456',
  photo: '/api/photos/jobs/j1/secret-photo.png',
  details: 'TAJNE-PODROBNOSTI-123',
  registryName: 'Registrovaný Jaroslav',
  registryId: 'REG-98765',
};

const baseRow = {
  id: 'j1', author_id: 'u1', title: 'Restaurování oltáře', description: 'Veřejný popis', job_type: 'subcontract_needed',
  monument_status: 'cultural_monument', monument_name: SECRETS.monument, image_url: SECRETS.photo,
  photos_json: JSON.stringify([{ id: 'p1', url: SECRETS.photo, position: 0, created_at: 'x' }]),
  required_crafts_json: '["kámen"]', region: 'Praha', city: SECRETS.city, date_from: '2030-05-14', date_to: '2030-06-20',
  budget_note: '', reward_type: null, reward_amount: null, reward_currency: null, reward_scope: null, status: 'active',
  visibility: 'public', direct_to: null, direct_to_name: null, di_id: null, di_status: null, di_respond_by: null,
  di_contacted_at: null, created_at: '2030-01-01 00:00:00', expires_at: null, a_name: SECRETS.poster, a_group: 'licensed',
  a_licence_number: '15.077/91', a_licence_verified: 1, a_licence_registry_id: SECRETS.registryId,
  a_licence_registry_name: SECRETS.registryName, a_licence_check_result: 'verified',
  a_email: SECRETS.email, a_phone: SECRETS.phone, a_portfolio_url: null, a_instagram: null, a_whatsapp: null, a_facebook: null,
  interested_count: 0, confidential: 1, private_details: SECRETS.details,
} as unknown as JobRow;

const eng = (status: string, initiatedBy: string) => ({ id: 'e1', status, initiatedBy }) as unknown as NonNullable<JobViewer['engagement']>;
const viewers: Record<string, JobViewer | undefined> = {
  anonymous: undefined,
  'logged in, no engagement': { userId: 'u2' },
  'worker-initiated pending': { userId: 'u2', engagement: eng('pending', 'worker') },
};
const fullViewers: Record<string, JobViewer> = {
  accepted: { userId: 'u2', engagement: eng('accepted', 'worker') },
  'poster-initiated pending': { userId: 'u2', engagement: eng('pending', 'poster') },
  author: { userId: 'u1' },
};

test('confidential row is redacted for anonymous, plain and worker-initiated pending viewers', () => {
  for (const [name, viewer] of Object.entries(viewers)) {
    const job = mapJobRow(baseRow, viewer);
    assert.deepEqual(job.poster, { id: '', name: 'Restaurátor', group: 'licensed', licenceVerified: true }, name);
    assert.equal(job.city, '', name);
    assert.equal(job.dateFrom, '2030-05', name);
    assert.equal(job.dateTo, '2030-06', name);
    assert.equal(job.redacted, true, name);
    assert.equal(job.confidential, true, name);
    assert.equal(job.hasPrivateDetails, true, name);
    for (const k of ['monumentName', 'photos', 'imageUrl', 'posterContact', 'privateDetails', 'directTo'] as const) {
      assert.equal(k in job, false, `${name}: ${k}`);
    }
    const json = JSON.stringify(job);
    for (const [k, v] of Object.entries(SECRETS)) assert.equal(json.includes(v), false, `${name} leaks ${k}`);
  }
});

test('confidential row is full for accepted, poster-initiated pending, author and direct_to viewers', () => {
  const direct = { ...baseRow, visibility: 'direct', direct_to: 'u3', direct_to_name: 'Pozvaný' } as JobRow;
  const cases: [string, JobRow, JobViewer][] = [
    ...Object.entries(fullViewers).map(([n, v]) => [n, baseRow, v] as [string, JobRow, JobViewer]),
    ['direct_to', direct, { userId: 'u3' }],
  ];
  for (const [name, row, viewer] of cases) {
    const job = mapJobRow(row, viewer);
    assert.equal(job.redacted, undefined, name);
    assert.equal(job.confidential, true, name);
    assert.equal(job.privateDetails, SECRETS.details, name);
    assert.equal(job.hasPrivateDetails, undefined, name);
    assert.equal(job.city, SECRETS.city, name);
    assert.equal(job.monumentName, SECRETS.monument, name);
    assert.equal(job.dateFrom, '2030-05-14', name);
    assert.equal(job.poster.name, SECRETS.poster, name);
    assert.equal(job.posterContact?.email, SECRETS.email, name);
  }
});

test('non-confidential row: privateDetails only for full viewers, others get hasPrivateDetails and still see the place', () => {
  const row = { ...baseRow, confidential: 0 } as JobRow;
  for (const [name, viewer] of Object.entries(viewers)) {
    const job = mapJobRow(row, viewer);
    assert.equal(job.privateDetails, undefined, name);
    assert.equal(job.hasPrivateDetails, true, name);
    assert.equal(job.city, SECRETS.city, name);
    assert.equal(job.confidential, undefined, name);
    assert.equal(job.redacted, undefined, name);
  }
  for (const [name, viewer] of Object.entries(fullViewers)) {
    const job = mapJobRow(row, viewer);
    assert.equal(job.privateDetails, SECRETS.details, name);
    assert.equal(job.hasPrivateDetails, undefined, name);
  }
  assert.equal(mapJobRow({ ...row, private_details: '' } as JobRow).hasPrivateDetails, undefined);
});

test('validateNewJob: confidential defaults to false, must be boolean; privateDetails max length', () => {
  const body = {
    title: 'Restaurování oltáře', jobType: 'subcontract_needed', monumentStatus: 'cultural_monument', crafts: ['kámen'],
    region: 'Praha', city: 'Praha', dateFrom: '2099-01-01', dateTo: '2099-01-05',
  };
  const ok = validateNewJob(body);
  assert.equal(ok.errors.confidential, undefined);
  assert.equal(ok.values.confidential, false);
  assert.equal(ok.values.privateDetails, '');
  assert.equal(validateNewJob({ ...body, confidential: true }).values.confidential, true);
  assert.equal(validateNewJob({ ...body, confidential: 'yes' }).errors.confidential, 'Neplatná hodnota.');
  assert.equal(validateNewJob({ ...body, privateDetails: 'x'.repeat(MAX_PRIVATE_DETAILS + 1) }).errors.privateDetails !== undefined, true);
  assert.equal(validateNewJob({ ...body, privateDetails: 'x'.repeat(MAX_PRIVATE_DETAILS) }).errors.privateDetails, undefined);
});

test('validateNewJob: an offer is never confidential (D74)', () => {
  const offer = {
    title: 'Nabízím štukatérské práce', jobType: 'craftsman_available', crafts: ['kámen'], region: 'Praha', city: 'Praha',
    dateFrom: '2099-03-01', dateTo: '2099-03-10', confidential: true,
  };
  assert.equal(validateNewJob(offer).values.confidential, false);
});

test('redactJob: output keys are a subset of the allowlist', () => {
  const allowed = new Set([
    'id', 'title', 'description', 'jobType', 'monumentStatus', 'crafts', 'region', 'city', 'dateFrom', 'dateTo', 'budgetNote',
    'reward', 'status', 'visibility', 'createdAt', 'poster', 'interestedCount', 'confidential', 'redacted', 'hasPrivateDetails',
    'isMine', 'myEngagement', 'myInvites', 'myBusyDays',
  ]);
  const full = mapJobRow(baseRow, { userId: 'u1', engagement: undefined, busyDays: 2, invites: [] });
  const redacted = redactJob({ ...full, reward: { type: 'fixed', amount: 1, currency: 'CZK' } });
  for (const k of Object.keys(redacted)) assert.equal(allowed.has(k), true, k);
});
