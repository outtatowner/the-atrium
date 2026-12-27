import test from 'node:test';
import assert from 'node:assert/strict';
import {
  compareFixedPointPair,
  computeEducationalFrameTag,
  formatQ16Hex,
  verifyWireFrame,
} from './experiments';

test('compareFixedPointPair catches IEEE-754 drift on 0.1 + 0.2', () => {
  const res = compareFixedPointPair(0.1, 0.2, false);
  assert.equal(res.floatExact, false);
  assert.equal(res.verdict, 'ACCEPT');
  assert.equal(res.q16DecimalText, '0.3000');
});

test('compareFixedPointPair enforces BAN3 safety rail when enabled', () => {
  const safe = compareFixedPointPair(0.1, 0.2, true);
  assert.equal(safe.withinBan3, true);
  assert.equal(safe.verdict, 'ACCEPT');

  const outside = compareFixedPointPair(0.3, 0.3, true);
  assert.equal(outside.withinBan3, false);
  assert.equal(outside.floatExact, false);
  assert.equal(outside.verdict, 'DENY');

  const exact = compareFixedPointPair(1.0, 0.5, false);
  assert.equal(exact.floatExact, true);
  assert.equal(exact.floatSumText, '1.5');
});

test('formatQ16Hex formats canonical 1.5000 as 0x0001_8000', () => {
  assert.equal(formatQ16Hex(98304), '0x0001_8000');
});

test('verifyWireFrame accepts fresh untampered frame and advances watermark', () => {
  const res = verifyWireFrame({ payload: 'curiosity', epoch: 4, highWatermark: 3 });
  assert.equal(res.verdict, 'ACCEPT');
  assert.equal(res.nextWatermark, 4);
  assert.equal(res.presentedTagHex, computeEducationalFrameTag('curiosity', 4));
});

test('verifyWireFrame rejects stale epoch replay with zero watermark mutation', () => {
  const res = verifyWireFrame({ payload: 'curiosity', epoch: 3, highWatermark: 3 });
  assert.equal(res.verdict, 'DENY');
  assert.equal(res.nextWatermark, 3);
});

test('verifyWireFrame rejects tampered payload fail-closed', () => {
  const res = verifyWireFrame({
    payload: 'curiosity',
    epoch: 5,
    highWatermark: 4,
    tamperPayload: true,
  });
  assert.equal(res.verdict, 'DENY');
  assert.equal(res.nextWatermark, 4);
});
