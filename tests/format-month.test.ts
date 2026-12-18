import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatRange } from '../src/lib/format.ts';

test('month-only range, same month', () => {
  assert.equal(formatRange('2027-03', '2027-03'), 'březen 2027');
});

test('month-only range, same year', () => {
  assert.equal(formatRange('2027-03', '2027-04'), 'březen – duben 2027');
});

test('month-only range across years', () => {
  assert.equal(formatRange('2026-12', '2027-01'), 'prosinec 2026 – leden 2027');
});

test('full dates are unchanged', () => {
  assert.equal(formatRange('2027-03-03', '2027-03-12'), '3. 3. – 12. 3. 2027');
  assert.equal(formatRange('2027-03-03', '2027-03-03'), '3. 3. 2027');
});
