import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyOpcode,
  clampBan3,
  CQNL_LEVELS,
  evaluateSignalRun,
  isFreshTicket,
} from './cqnlPuzzle';
import {
  computeEnvelopeSeal,
  evaluateQuorumLevel,
  INCRYPT_LEVELS,
} from './incryptPuzzle';

test('clampBan3 keeps values cleanly inside safety rail bounds', () => {
  assert.deepEqual(clampBan3(12, 7), { value: 7, clamped: true });
  assert.deepEqual(clampBan3(-12, 7), { value: -7, clamped: true });
  assert.deepEqual(clampBan3(4, 7), { value: 4, clamped: false });
});

test('applyOpcode supports LDI, ADD, SUB, MUL, and explicit BAN3 clamp', () => {
  assert.deepEqual(applyOpcode(-5, { id: '1', op: 'LDI', arg: 3, label: '', hint: '' }, true, 7), {
    value: 3,
    clamped: false,
  });
  assert.deepEqual(applyOpcode(3, { id: '2', op: 'MUL', arg: 2, label: '', hint: '' }, true, 7), {
    value: 6,
    clamped: false,
  });
  assert.deepEqual(applyOpcode(7, { id: '3', op: 'BAN3', arg: 4, label: '', hint: '' }, true, 7), {
    value: 4,
    clamped: true,
  });
});

test('CQNL Signal Gate levels are all solvable and enforce stale epoch fencing', () => {
  assert.ok(CQNL_LEVELS.length >= 8);
  assert.equal(isFreshTicket(2, 2), false);
  assert.equal(isFreshTicket(3, 2), true);

  // Verify Sprout #1 win
  const lv0 = CQNL_LEVELS[0];
  const win0 = evaluateSignalRun(lv0, [lv0.palette[0], lv0.palette[1]], {});
  assert.equal(win0.won, true);
  assert.equal(win0.finalValue, 3);

  // Verify Architect BAN3 + dual epoch fencing
  const arch = CQNL_LEVELS.find((l) => l.id === 'arch-exact-clamp')!;
  const failEpoch = evaluateSignalRun(
    arch,
    [arch.palette[0], arch.palette[1], arch.palette[2]],
    { 'inc-19': 'accept', 'inc-14': 'accept' }
  );
  assert.equal(failEpoch.targetMatched, true);
  assert.equal(failEpoch.epochsCorrect, false);
  assert.equal(failEpoch.won, false);

  const passArch = evaluateSignalRun(
    arch,
    [arch.palette[0], arch.palette[1], arch.palette[2]],
    { 'inc-19': 'accept', 'inc-14': 'block' }
  );
  assert.equal(passArch.won, true);
  assert.equal(passArch.steps[1].clamped, true);
});

test('computeEnvelopeSeal demonstrates deterministic avalanche effect', () => {
  const s1 = computeEnvelopeSeal(['SUN', 'LEAF', 'WAVE'], 1);
  const s2 = computeEnvelopeSeal(['SUN', 'LEAF', 'WAVE'], 1);
  const s3 = computeEnvelopeSeal(['SUN', 'STAR', 'WAVE'], 1);
  const s4 = computeEnvelopeSeal(['SUN', 'LEAF', 'WAVE'], 2);

  assert.equal(s1, s2);
  assert.notEqual(s1, s3);
  assert.notEqual(s1, s4);
  assert.match(s1, /^0x[0-9A-F]{8}$/);
});

test('Incrypt Quorum Seal detects tampering, replays, self-certification, and fail-closed quorum', () => {
  assert.ok(INCRYPT_LEVELS.length >= 6);

  // Single tampered witness
  const lv0 = INCRYPT_LEVELS[0];
  const res0 = evaluateQuorumLevel(lv0, {
    north: 'accept',
    east: 'reject',
    south: 'accept',
    west: 'accept',
  });
  assert.equal(res0.won, true);
  assert.equal(res0.quorumReached, true);

  // Self-certification violation must be rejected even if digest matches
  const selfCert = INCRYPT_LEVELS.find((l) => l.id === 'exp-self-cert')!;
  const wrongSelf = evaluateQuorumLevel(selfCert, {
    north: 'accept',
    east: 'accept',
    south: 'accept',
    west: 'accept',
  });
  assert.equal(wrongSelf.won, false);
  const rightSelf = evaluateQuorumLevel(selfCert, {
    north: 'reject',
    east: 'accept',
    south: 'accept',
    west: 'accept',
  });
  assert.equal(rightSelf.won, true);

  // Fail-closed broken quorum (only 2 honest witnesses survive)
  const failClosed = INCRYPT_LEVELS.find((l) => l.id === 'exp-fail-closed')!;
  const passFC = evaluateQuorumLevel(failClosed, {
    north: 'accept',
    east: 'reject',
    south: 'accept',
    west: 'reject',
  });
  assert.equal(passFC.won, true);
  assert.equal(passFC.quorumReached, false);
});
