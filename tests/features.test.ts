import assert from 'node:assert/strict';
import test from 'node:test';
import {
  BASE_FEATURE_FLAGS,
  mergeFeatureFlags,
  parseFeatureFlags,
} from '../src/lib/featureFlags.ts';

test('parseFeatureFlags returns defaults for missing or malformed JSON', () => {
  assert.deepEqual(parseFeatureFlags(null), BASE_FEATURE_FLAGS);
  assert.deepEqual(parseFeatureFlags(''), BASE_FEATURE_FLAGS);
  assert.deepEqual(parseFeatureFlags('{not-json'), BASE_FEATURE_FLAGS);
  assert.deepEqual(parseFeatureFlags('[]'), BASE_FEATURE_FLAGS);
});

test('parseFeatureFlags reads known booleans and ignores unknown or non-boolean fields', () => {
  const parsed = parseFeatureFlags(
    JSON.stringify({
      splitJobFilters: true,
      busyDaysWarning: 'yes',
      unknownFlag: true,
    })
  );
  assert.deepEqual(parsed, {
    splitJobFilters: true,
    busyDaysWarning: false,
  });
});

test('mergeFeatureFlags merges valid partial updates and preserves untouched flags', () => {
  const step1 = mergeFeatureFlags(BASE_FEATURE_FLAGS, { splitJobFilters: true });
  assert.equal(step1.ok, true);
  if (step1.ok) {
    assert.deepEqual(step1.next, { splitJobFilters: true, busyDaysWarning: false });
    const step2 = mergeFeatureFlags(step1.next, { busyDaysWarning: true });
    assert.equal(step2.ok, true);
    if (step2.ok) {
      assert.deepEqual(step2.next, { splitJobFilters: true, busyDaysWarning: true });
    }
  }
});

test('mergeFeatureFlags rejects empty, non-object, unknown keys and non-boolean values', () => {
  assert.equal(mergeFeatureFlags(BASE_FEATURE_FLAGS, null).ok, false);
  assert.equal(mergeFeatureFlags(BASE_FEATURE_FLAGS, []).ok, false);
  assert.equal(mergeFeatureFlags(BASE_FEATURE_FLAGS, {}).ok, false);
  assert.equal(mergeFeatureFlags(BASE_FEATURE_FLAGS, { nope: true }).ok, false);
  assert.equal(mergeFeatureFlags(BASE_FEATURE_FLAGS, { splitJobFilters: 'true' }).ok, false);
});
