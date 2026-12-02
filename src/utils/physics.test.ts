import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateCuboidVolume,
  calculateDensity,
  calculateDisplacedVolume,
  calculateMass,
  calculateProblemPoints,
  calculateVolume,
  checkInequalityAnswer,
  checkLayerOrder,
  formatAzNumber,
  isAnswerCorrect,
  moveLayer,
  parseDecimalInput,
} from './physics';

test('parseDecimalInput accepts both comma and dot decimals and rejects invalid inputs', () => {
  assert.equal(parseDecimalInput('0,8'), 0.8);
  assert.equal(parseDecimalInput('19.3'), 19.3);
  assert.equal(parseDecimalInput('  179,2  '), 179.2);
  assert.equal(parseDecimalInput('20'), 20);
  assert.equal(parseDecimalInput(''), null);
  assert.equal(parseDecimalInput('abc'), null);
  assert.equal(parseDecimalInput('12,3,4'), null);
});

test('formatAzNumber formats with Azerbaijani decimal comma', () => {
  assert.equal(formatAzNumber(8.96, 2), '8,96');
  assert.equal(formatAzNumber(100, 2), '100,00');
  assert.equal(formatAzNumber(0.8), '0,8');
});

test('density, mass, volume, displacement and cuboid formulas match textbook values', () => {
  // Activity 2 samples
  assert.equal(calculateDisplacedVolume(50, 52), 2);
  assert.equal(calculateDensity(17.92, 2), 8.96); // Mis mismar
  assert.equal(calculateDensity(5.4, 2), 2.7); // Alüminium mismar
  assert.equal(calculateDensity(38.6, 2), 19.3); // Qızıl parça
  assert.equal(calculateDensity(5.0, 2), 2.5); // Şüşə kürə

  // Problem 1: Etil spirti
  assert.equal(calculateDensity(160, 200), 0.8);

  // Problem 2: Qızıl bilərzik
  assert.equal(calculateDensity(38.6, 2), 19.3);

  // Problem 3: Mis kuboid (5 x 2 x 2 sm)
  const cuboidV = calculateCuboidVolume(5, 2, 2);
  assert.equal(cuboidV, 20);
  assert.equal(calculateMass(8.96, cuboidV), 179.2);

  // Problem 4: Table (Su, Buz, Gümüş)
  assert.equal(calculateDensity(150, 150), 1);
  assert.equal(calculateMass(0.92, 50), 46);
  assert.equal(calculateVolume(210, 10.5), 20);
});

test('isAnswerCorrect handles comma/dot tolerances cleanly', () => {
  assert.equal(isAnswerCorrect('0,8', 0.8), true);
  assert.equal(isAnswerCorrect('0.80', 0.8), true);
  assert.equal(isAnswerCorrect('179,2', 179.2), true);
  assert.equal(isAnswerCorrect('180', 179.2), false);
  assert.equal(isAnswerCorrect('', 1), false);
});

test('liquid layer ordering and inequality validation', () => {
  assert.equal(checkLayerOrder(['C', 'A', 'B']), true);
  assert.equal(checkLayerOrder(['A', 'B', 'C']), false);
  assert.deepEqual(moveLayer(['A', 'B', 'C'], 2, -1), ['A', 'C', 'B']);
  assert.equal(checkInequalityAnswer('B>A>C'), true);
  assert.equal(checkInequalityAnswer('C>A>B'), false);
});

test('problem points award bonus when hint is unused', () => {
  assert.deepEqual(calculateProblemPoints(false), { base: 10, bonus: 5, total: 15 });
  assert.deepEqual(calculateProblemPoints(true), { base: 10, bonus: 0, total: 10 });
});
