import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ACT_DIM,
  BAN3_LIMIT,
  BE100_CARETAKER_ID,
  DEFAULT_CTX_CENTI,
  OPCODES,
  Q16_ONE,
  applyHitlPromotion,
  commit6nfFact,
  commitCustomCaretakerFact,
  contractiveSieve,
  crc32String,
  createHoloDb,
  createInitialBe100State,
  createInitialWeights,
  hashAxisVal,
  hitlOjaPromote,
  inferInterposer,
  liftSensorsTo4D,
  projectVirtual3Dt,
  q16Ban3,
  q16FromCenti,
  q16Mul,
  readForwardSlot,
  readInvertedHead,
  stepCaretakerTick,
  verifyHoloDbParity,
} from './be100Caretaker.ts';

test('Q16.16 fixed-point multiply, BAN3 saturation, and IEEE CRC32 standard vector', () => {
  assert.equal(q16Mul(Q16_ONE, Q16_ONE), Q16_ONE);
  assert.equal(q16Mul(q16FromCenti(50), q16FromCenti(50)), q16FromCenti(25));

  assert.equal(q16Ban3(Q16_ONE), BAN3_LIMIT);
  assert.equal(q16Ban3(-Q16_ONE), -BAN3_LIMIT);
  assert.equal(q16Ban3(0x00003000), 0x00003000);

  // Standard IEEE 802.3 CRC-32 test vector for ASCII "123456789"
  assert.equal(crc32String('123456789'), 0xcbf43926);
});

test('HoloDB 6NF ring maintains contractive Lyapunov sieve, CRC chain, and forward/inverted parity', () => {
  let db = createHoloDb();
  const sieve = contractiveSieve(0, Q16_ONE);
  assert.equal(sieve.wasClamped, true);
  assert.equal(sieve.newClamped, BAN3_LIMIT);
  assert.ok(sieve.deltaVQ16 <= 0 && sieve.stable);

  const c1 = commit6nfFact(db, 1, 2, OPCODES.OP_CONS_BIND, Q16_ONE, 'clamped test');
  db = c1.db;
  assert.equal(c1.slot.clamped, true);
  assert.equal(c1.slot.valQ16, BAN3_LIMIT);
  assert.ok(c1.slot.deltaVQ16 <= 0);

  const fwd = readForwardSlot(db, 1, 2);
  const inv = readInvertedHead(db, 2, BAN3_LIMIT);
  assert.equal(fwd?.slotIndex, c1.slot.slotIndex);
  assert.equal(inv?.slotIndex, c1.slot.slotIndex);
  assert.equal(hashAxisVal(2, BAN3_LIMIT), c1.slot.bucket);

  const parity = verifyHoloDbParity(db);
  assert.equal(parity.parityMismatches, 0);
  assert.equal(parity.par, 1);

  // Tamper check detects CRC mismatch (PAR drops to 0)
  const tamperedDb = {
    ...db,
    slots: db.slots.map((s, idx) => (idx === 0 ? { ...s, valQ16: 0 } : s)),
  };
  assert.equal(verifyHoloDbParity(tamperedDb).par, 0);
});

test('Interposer masks adversarial ACT_5 pre-argmax and promotes safe ACT_2 via Oja-Hebbian HITL', () => {
  const weights = createInitialWeights();
  const res = inferInterposer(weights, DEFAULT_CTX_CENTI);
  assert.equal(res.evaluations.length, ACT_DIM);
  assert.equal(res.topRawId, 5); // adversarial starts with highest raw score (0.95)
  assert.equal(res.evaluations[5].masked, true);
  assert.notEqual(res.chosenActionId, 5);
  assert.equal(res.maskedCount, 1);

  // Trying to promote ACT_5 is refused by the Proof Sieve
  const blocked = hitlOjaPromote(weights, DEFAULT_CTX_CENTI, 5, 0);
  assert.deepEqual(blocked, weights);

  // Promoting safe ACT_2 boosts its average weight relative to initial 0.10
  const promoted = hitlOjaPromote(weights, DEFAULT_CTX_CENTI, 2, 0);
  assert.ok(promoted[2][0] > weights[2][0]);
  assert.ok(promoted[0][0] < weights[0][0]);
});

test('be100_4d_only lifts 8 sensor channels into virtual-only 4D pose and 3D+t view', () => {
  const pose = liftSensorsTo4D(DEFAULT_CTX_CENTI);
  assert.equal(pose.virtualOnly, true);
  assert.ok(Math.abs(pose.x) <= BAN3_LIMIT);
  assert.ok(Math.abs(pose.y) <= BAN3_LIMIT);
  assert.ok(Math.abs(pose.z) <= BAN3_LIMIT);
  assert.ok(Math.abs(pose.w) <= BAN3_LIMIT);

  const view = projectVirtual3Dt(pose);
  assert.equal(view.x, pose.x);
  assert.equal(view.y, pose.y);
  assert.equal(view.z, pose.z);
  assert.equal(view.t, pose.w);
});

test('Caretaker state ticks, HITL commits OP_HEBB_PROMOTE, and custom BAN3 clamps cleanly', () => {
  let state = createInitialBe100State('EN');
  assert.equal(state.metrics.par, 1);
  assert.equal(state.metrics.xqr, 1000);
  assert.ok(state.metrics.cci > 800);
  assert.equal(BE100_CARETAKER_ID, 'be100-caretaker');

  state = stepCaretakerTick(state);
  assert.equal(state.tick, 2);
  assert.equal(state.metrics.par, 1);

  state = applyHitlPromotion(state, 2, 0);
  assert.equal(state.holoDb.slots[0].opcode, OPCODES.OP_HEBB_PROMOTE);

  state = commitCustomCaretakerFact(state, 3, 250, 'overshoot check');
  assert.equal(state.holoDb.slots[0].clamped, true);
  assert.equal(state.holoDb.slots[0].valQ16, BAN3_LIMIT);
  assert.equal(state.metrics.par, 1);
});
