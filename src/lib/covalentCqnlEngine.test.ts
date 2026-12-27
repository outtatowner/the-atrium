import assert from 'node:assert/strict';
import test from 'node:test';
import {
  A01U_0,
  A01U_1,
  A01U_ILL,
  A01U_U,
  COO_COUPON_COMMIT,
  COO_DRUM_BIAS_LOCK,
  COO_WHEEL_STEP,
  MAZUR_FLAG_BAN3_FAULT,
  MAZUR_POWER_IDLE,
  Q16_BAN3,
  Q16_E,
  Q16_HALF_PI,
  Q16_ONE,
  Q16_PI,
  a01uAnd,
  a01uNorm,
  a01uNot,
  a01uOr,
  applyAtriumEvent,
  createInitialCovalentEngine,
  createMazurState,
  createQuireState,
  createSevenOrders,
  cqnlIdentityOk,
  dispatchCooNibble,
  evaluate2nnBlend,
  mortonDecode3D,
  mortonEncode3D,
  q16Abs,
  q16CordicSinCos,
  q16Sqrt,
  quadbitFoldAnd,
  quadbitFoldOr,
  quadbitGet,
  quadbitSet,
  recommendNextAtriumStop,
  runCovalentEngineSelftest,
  setMazurPower,
  stepMazurTick,
  stepSevenOrders,
} from './covalentCqnlEngine';

test('Q16.16 substrate identity, CORDIC, and integer sqrt', () => {
  assert.equal(cqnlIdentityOk(), true);
  const c0 = q16CordicSinCos(0);
  const c90 = q16CordicSinCos(Q16_HALF_PI);
  assert.ok(q16Abs(c0.cos - Q16_ONE) < 256);
  assert.ok(q16Abs(c0.sin) < 256);
  assert.ok(q16Abs(c90.sin - Q16_ONE) < 256);
  assert.ok(q16Abs(q16Sqrt(4 * Q16_ONE) - 2 * Q16_ONE) <= 4);
});

test('Atomic (0|1|U) Kleene laws and 16-lane quadbit word folds', () => {
  assert.equal(a01uNorm(A01U_ILL), A01U_U);
  for (const a of [A01U_0, A01U_1, A01U_U]) {
    assert.equal(a01uNot(a01uNot(a)), a);
    for (const b of [A01U_0, A01U_1, A01U_U]) {
      assert.equal(a01uNot(a01uAnd(a, b)), a01uOr(a01uNot(a), a01uNot(b)));
      assert.equal(a01uNot(a01uOr(a, b)), a01uAnd(a01uNot(a), a01uNot(b)));
    }
  }
  let word = 0;
  word = quadbitSet(word, 0, A01U_1);
  word = quadbitSet(word, 1, A01U_U);
  assert.equal(quadbitGet(word, 0), A01U_1);
  assert.equal(quadbitGet(word, 1), A01U_U);
  assert.equal(quadbitFoldOr(word, 2), A01U_1);
  assert.equal(quadbitFoldAnd(word, 2), A01U_U);
});

test('Mazur autonomous system obeys BAN3 rail and IDLE halt', () => {
  let m = createMazurState();
  for (let i = 0; i < 10; i++) {
    m = stepMazurTick(m, 0x0000c000); // deliberately above BAN3
  }
  assert.ok(q16Abs(m.sievedSignalQ16) <= Q16_BAN3);
  assert.ok(q16Abs(m.character.dynamismQ16) <= Q16_BAN3);
  assert.ok((m.flags & MAZUR_FLAG_BAN3_FAULT) !== 0);

  const engine = setMazurPower(createInitialCovalentEngine(), MAZUR_POWER_IDLE);
  assert.equal(engine.mazur.powerMode, MAZUR_POWER_IDLE);
});

test('7-order kinematic jet converges smoothly inside BAN3', () => {
  let jet = createSevenOrders(0x00006000);
  const initial = q16Abs(jet.phi[0]);
  for (let i = 0; i < 24; i++) {
    jet = stepSevenOrders(jet);
    assert.ok(q16Abs(jet.lastControlQ16) <= Q16_BAN3);
  }
  assert.ok(q16Abs(jet.phi[0]) < initial);
});

test('Wieczorek Coo-Coo quire, 2-NN blend, and 3D Morton roundtrip', () => {
  const q0 = createQuireState();
  const q1 = dispatchCooNibble(q0, COO_DRUM_BIAS_LOCK | COO_WHEEL_STEP | COO_COUPON_COMMIT);
  assert.equal(q1.commits, q0.commits + 1);
  assert.notEqual(q1.state44Lo, q0.state44Lo);

  const snapped = evaluate2nnBlend(Q16_PI);
  assert.equal(snapped.snapped, true);
  assert.equal(snapped.keyA, 'π');

  const blended = evaluate2nnBlend(Q16_E + 0x00002200);
  assert.equal(blended.snapped, false);
  assert.equal(blended.partitionSumQ16, Q16_ONE);

  const code = mortonEncode3D(13, 29, 71);
  assert.deepEqual(mortonDecode3D(code), { x: 13, y: 29, z: 71 });
});

test('Whole-app events update channels, triad, lanes, and guide recommendation', () => {
  let state = createInitialCovalentEngine();
  assert.equal(quadbitGet(state.atomicWord, 14), A01U_U); // formal_v open
  assert.equal(quadbitGet(state.atomicWord, 15), A01U_U); // silicon_a open

  const rec1 = recommendNextAtriumStop(state, 'student');
  assert.equal(rec1.target, 'story');

  state = applyAtriumEvent(state, { kind: 'open_story' });
  assert.equal(quadbitGet(state.atomicWord, 2), A01U_1);
  assert.equal(state.currentZone, 'Narrated Story');

  const rec2 = recommendNextAtriumStop(state, 'student');
  assert.equal(rec2.target, '3d');

  const report = runCovalentEngineSelftest();
  assert.equal(report.failures, 0);
  assert.equal(report.passed, report.total);
});
