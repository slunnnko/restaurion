import assert from 'node:assert/strict';
import test from 'node:test';
import {
  isEmptyFilterPref,
  prefToTokens,
  profileToFilterPref,
  sameFilterPref,
  sanitizeFilterPref,
  tokensToPref,
} from '../src/lib/defaultFilters.ts';

test('sanitizeFilterPref drops invalid entries, deduplicates and preserves canonical order', () => {
  const pref = sanitizeFilterPref({
    crafts: ['zlacení', 'invalid', 'kámen', 'zlacení', 123],
    regions: ['Jihomoravský kraj', 'Celá ČR', 'Praha', 'Neexistující', 'Praha'],
  });
  assert.deepEqual(pref, {
    crafts: ['kámen', 'zlacení'],
    regions: ['Praha', 'Jihomoravský kraj'],
  });
  assert.equal(isEmptyFilterPref(pref), false);
});

test('prefToTokens and tokensToPref round-trip crafts and regions and ignore city/poster tokens', () => {
  const tokens = [
    { kind: 'craft' as const, value: 'dřevo' },
    { kind: 'region' as const, value: 'Praha' },
    { kind: 'city' as const, value: 'Brno' },
    { kind: 'poster' as const, value: 'Alfa s.r.o.' },
  ];
  const pref = tokensToPref(tokens);
  assert.deepEqual(pref, { crafts: ['dřevo'], regions: ['Praha'] });
  assert.deepEqual(prefToTokens(pref), [
    { kind: 'craft', value: 'dřevo' },
    { kind: 'region', value: 'Praha' },
  ]);
});

test('sameFilterPref ignores input ordering differences', () => {
  assert.equal(
    sameFilterPref(
      { crafts: ['zlacení', 'kámen'], regions: ['Jihomoravský kraj', 'Praha'] },
      { crafts: ['kámen', 'zlacení'], regions: ['Praha', 'Jihomoravský kraj'] }
    ),
    true
  );
  assert.equal(
    sameFilterPref({ crafts: ['kámen'], regions: [] }, { crafts: ['dřevo'], regions: [] }),
    false
  );
});

test('profileToFilterPref maps legacy craft names and multi-region strings, excluding Celá ČR', () => {
  assert.deepEqual(
    profileToFilterPref({ crafts: ['Kameník', 'Truhlář'], region: 'Praha, Středočeský kraj' }),
    { crafts: ['kámen', 'dřevo'], regions: ['Praha', 'Středočeský kraj'] }
  );
  assert.deepEqual(profileToFilterPref({ crafts: ['malba'], region: 'Celá ČR' }), {
    crafts: ['malba'],
    regions: [],
  });
  assert.equal(isEmptyFilterPref(profileToFilterPref(null)), true);
});

test('profileToFilterPref returns an empty pref for a profile without crafts and with only Celá ČR', () => {
  assert.equal(isEmptyFilterPref(profileToFilterPref({ crafts: [], region: 'Celá ČR' })), true);
  assert.deepEqual(profileToFilterPref({ crafts: ['kámen'], region: '' }), { crafts: ['kámen'], regions: [] });
});
