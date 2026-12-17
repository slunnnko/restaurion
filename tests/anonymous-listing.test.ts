import assert from 'node:assert/strict';
import test from 'node:test';
import { verifyTurnstile } from '../functions/api/_lib/turnstile.ts';
import { listingNameColumns } from '../functions/api/_lib/validate.ts';

// D67: Turnstile check of the anonymous publish step and the "Jméno nebo firma" field.

function fakeFetch(answer: { status?: number; body?: unknown; throws?: boolean }) {
  const calls: { url: string; body: string }[] = [];
  const fn = (async (url: string, init?: RequestInit) => {
    calls.push({ url: String(url), body: String(init?.body ?? '') });
    if (answer.throws) throw new Error('network');
    return new Response(typeof answer.body === 'string' ? answer.body : JSON.stringify(answer.body ?? {}), {
      status: answer.status ?? 200,
    });
  }) as typeof fetch;
  return { fn, calls };
}

test('verifyTurnstile: success true passes and sends secret, token and IP', async () => {
  const f = fakeFetch({ body: { success: true } });
  assert.equal(await verifyTurnstile({ secret: 's3', token: 'tok', ip: '1.2.3.4', url: 'http://ts.test', fetchFn: f.fn }), true);
  assert.equal(f.calls.length, 1);
  assert.equal(f.calls[0].url, 'http://ts.test');
  const form = new URLSearchParams(f.calls[0].body);
  assert.equal(form.get('secret'), 's3');
  assert.equal(form.get('response'), 'tok');
  assert.equal(form.get('remoteip'), '1.2.3.4');
});

test('verifyTurnstile: a missing or non-string token fails without a request', async () => {
  for (const token of [undefined, null, '', '   ', 42, 'x'.repeat(2049)]) {
    const f = fakeFetch({ body: { success: true } });
    assert.equal(await verifyTurnstile({ secret: 's', token, fetchFn: f.fn }), false);
    assert.equal(f.calls.length, 0);
  }
});

test('verifyTurnstile fails closed: success false, HTTP error, bad JSON, network error', async () => {
  for (const answer of [{ body: { success: false } }, { body: { success: 'true' } }, { status: 500, body: { success: true } }, { body: 'not json' }, { throws: true }]) {
    const f = fakeFetch(answer);
    assert.equal(await verifyTurnstile({ secret: 's', token: 'tok', fetchFn: f.fn }), false, JSON.stringify(answer));
  }
});

test('listingNameColumns: two or three words are a person, titles stripped (D52)', () => {
  assert.deepEqual(listingNameColumns(' Jan   Novák '), { first: 'Jan', last: 'Novák', company: '', name: 'Jan Novák' });
  assert.deepEqual(listingNameColumns('Ing. Jan Novák Ph.D.'), { first: 'Jan', last: 'Novák', company: '', name: 'Jan Novák' });
  assert.deepEqual(listingNameColumns('Marie Anna Svobodová'), { first: 'Marie', last: 'Anna Svobodová', company: '', name: 'Marie Anna Svobodová' });
});

test('listingNameColumns: one word, a legal form or four words are a company, stored as typed', () => {
  assert.deepEqual(listingNameColumns('Kamenictví'), { first: '', last: '', company: 'Kamenictví', name: 'Kamenictví' });
  assert.equal(listingNameColumns('Ateliér Novák s.r.o.')?.company, 'Ateliér Novák s.r.o.');
  assert.equal(listingNameColumns('Novák a.s.')?.company, 'Novák a.s.');
  assert.equal(listingNameColumns('Restaurátorský ateliér Praha Smíchov')?.company, 'Restaurátorský ateliér Praha Smíchov');
});

test('listingNameColumns: shorter than 3 characters, empty or too long is refused', () => {
  for (const raw of [undefined, 42, '', '  ', 'Al', 'Ing. Al', 'x'.repeat(81), `${'a'.repeat(41)} Novák`]) {
    assert.equal(listingNameColumns(raw), null, String(raw));
  }
  assert.equal(listingNameColumns('Bob')?.name, 'Bob');
});
