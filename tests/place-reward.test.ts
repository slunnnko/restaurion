import test from 'node:test';
import assert from 'node:assert/strict';
import { containsWord, formatRewardText, placeLabel, rewardScopeItems } from '../src/lib/format.ts';
import { rewardColumns, validateReward } from '../functions/api/_lib/validate.ts';
import type { FieldErrors } from '../functions/api/_lib/validate.ts';

test('placeLabel: city already in the monument name is not repeated', () => {
  assert.equal(placeLabel('Zámek Litomyšl, sgrafita', 'Litomyšl'), 'Zámek Litomyšl, sgrafita');
  assert.equal(placeLabel('Zamek LITOMYSL', 'Litomyšl'), 'Zamek LITOMYSL');
});

test('placeLabel: city is appended otherwise; no monument gives the city', () => {
  assert.equal(placeLabel('Kaple sv. Jana', 'Olomouc'), 'Kaple sv. Jana, Olomouc');
  assert.equal(placeLabel(undefined, 'Brno'), 'Brno');
  assert.equal(placeLabel('  ', 'Brno'), 'Brno');
  assert.equal(placeLabel('Kaple', ''), 'Kaple');
});

test('rewardScopeItems: one item per line, trimmed, empty dropped', () => {
  assert.deepEqual(rewardScopeItems(' A \n\n B\r\nC '), ['A', 'B', 'C']);
});

test('rewardScopeItems: a single line is split by semicolons', () => {
  assert.deepEqual(rewardScopeItems('A; B ;; C'), ['A', 'B', 'C']);
  assert.deepEqual(rewardScopeItems('A; B\nC'), ['A; B', 'C']);
});

test('rewardScopeItems: empty input gives no items', () => {
  assert.deepEqual(rewardScopeItems(undefined), []);
  assert.deepEqual(rewardScopeItems(' \n '), []);
});

test('placeLabel: the city must match as a whole word', () => {
  assert.equal(placeLabel('Mostárna', 'Most'), 'Mostárna, Most');
  assert.equal(placeLabel('Kostel v Mostě', 'Most'), 'Kostel v Mostě, Most');
  assert.equal(placeLabel('Radnice Aš', 'Aš'), 'Radnice Aš');
  assert.equal(placeLabel('Kaple Vašek', 'Aš'), 'Kaple Vašek, Aš');
  assert.equal(placeLabel('Pražský hrad', 'Praha'), 'Pražský hrad, Praha');
  assert.equal(placeLabel('Hrad Praha', 'Praha'), 'Hrad Praha');
});

test('containsWord: diacritics and case are ignored, punctuation is a boundary', () => {
  assert.equal(containsWord('Zámek Litomyšl, sgrafita', 'LITOMYSL'), true);
  assert.equal(containsWord('Mostárna', 'Most'), false);
  assert.equal(containsWord('Zámek (Litomyšl)', 'Litomyšl'), true);
});

test('rewardScopeItems: multi-line input splits by lines only; a single line has one item', () => {
  assert.deepEqual(rewardScopeItems('A; B\nC; D'), ['A; B', 'C; D']);
  assert.deepEqual(rewardScopeItems('Jen jedna věta.'), ['Jen jedna věta.']);
});

test('formatRewardText: piecework reads "úkolově", EUR keeps the symbol', () => {
  assert.equal(formatRewardText('piecework', 800, 'CZK'), '800 Kč úkolově');
  assert.equal(formatRewardText('piecework', 20, 'EUR'), '20 € úkolově');
  assert.equal(formatRewardText('piecework', null, 'CZK'), 'Dohodou');
});

test('validateReward: piecework needs an amount and a 20+ char scope; stored as fixed + flag', () => {
  const bad: FieldErrors = {};
  validateReward({ rewardType: 'piecework', rewardAmount: 800, rewardScope: 'krátké' }, bad);
  assert.ok(bad.rewardScope);
  const ok: FieldErrors = {};
  const r = validateReward({ rewardType: 'piecework', rewardAmount: 800, rewardCurrency: 'CZK', rewardScope: 'za 1 m² zlacení, materiál ano' }, ok);
  assert.deepEqual(ok, {});
  assert.equal(r.type, 'piecework');
  assert.deepEqual(rewardColumns(r), { type: 'fixed', piecework: 1 });
  assert.deepEqual(rewardColumns({ ...r, type: 'fixed' }), { type: 'fixed', piecework: 0 });
  assert.deepEqual(rewardColumns({ ...r, type: 'hourly' }), { type: 'hourly', piecework: 0 });
});
