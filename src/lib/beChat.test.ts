import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialBe100State } from './be100Caretaker';
import { createInitialCovalentEngine } from './covalentCqnlEngine';
import {
  appendChatMessage,
  buildBeWayfinderContext,
  buildLocalBeFallbackReply,
  createInitialBeChatMessages,
  extractSuggestedAction,
  parseBeChatMessages,
  toWayfinderHistory,
} from './beChat';

test('creates initial welcome message across all supported locales', () => {
  for (const locale of ['EN', 'PL', 'NP', 'CQNL'] as const) {
    const msgs = createInitialBeChatMessages('student', locale);
    assert.equal(msgs.length, 1);
    assert.equal(msgs[0].role, 'be');
    assert.equal(msgs[0].locale, locale);
    assert.ok(msgs[0].text.length > 20);
  }
});

test('parseBeChatMessages recovers safely from corrupt JSON and filters invalid stops', () => {
  const fallback = parseBeChatMessages('{not-valid', 'kid', 'PL');
  assert.equal(fallback.length, 1);
  assert.equal(fallback[0].locale, 'PL');

  const valid = parseBeChatMessages(
    JSON.stringify([
      {
        id: 'm1',
        role: 'be',
        text: 'hello',
        lens: 'student',
        locale: 'EN',
        timestamp: '2026-12-27T00:00:00.000Z',
        recommendedStops: [
          { destinationId: 'cqnl-concept-3d', reason: 'good', firstStep: 'try' },
          { destinationId: 'invented-fake-id', reason: 'bad', firstStep: 'skip' },
        ],
      },
    ]),
    'student',
    'EN'
  );
  assert.equal(valid.length, 1);
  assert.equal(valid[0].recommendedStops?.length, 1);
  assert.equal(valid[0].recommendedStops?.[0].destinationId, 'cqnl-concept-3d');
});

test('buildBeWayfinderContext exposes live BE <> kernel telemetry honestly', () => {
  const be = createInitialBe100State('EN');
  const eng = createInitialCovalentEngine();
  const ctx = buildBeWayfinderContext(be, eng, ['cqnl-concept-3d']);

  assert.equal(ctx.zone, 'Atrium Lobby');
  assert.equal(ctx.tick, be.tick);
  assert.equal(ctx.savedCount, 1);
  assert.equal(ctx.par, 1);
  assert.equal(ctx.totalZones, 12);
  assert.ok(ctx.hashHex.startsWith('0x'));
});

test('local fallback reply routes kernel, skeptic, and art queries with real Atrium stops', () => {
  const be = createInitialBe100State('EN');
  const eng = createInitialCovalentEngine();

  const kernelReply = buildLocalBeFallbackReply(
    'Show me your current kernel state and CCI',
    'engineer',
    be,
    eng,
    []
  );
  assert.equal(kernelReply.source, 'be_kernel_local');
  assert.ok(kernelReply.text.includes('CCI='));
  assert.ok(kernelReply.stamp && kernelReply.stamp.par === 1);

  const skepticReply = buildLocalBeFallbackReply(
    'I am skeptical. Show me your flaws and open proofs.',
    'researcher',
    be,
    eng,
    []
  );
  assert.ok(skepticReply.recommendedStops?.some((s) => s.destinationId === 'cqnl-special-cases'));
  assert.equal(skepticReply.suggestedAction?.target, 'walk');

  const untopiaAction = extractSuggestedAction('Can I rescue Miles in UnTopia?', [], eng, 'student');
  assert.equal(untopiaAction.target, 'untopia');
});

test('appendChatMessage caps history and toWayfinderHistory skips opening greeting', () => {
  let msgs = createInitialBeChatMessages('student', 'EN');
  for (let i = 0; i < 45; i++) {
    msgs = appendChatMessage(msgs, {
      id: `u-${i}`,
      role: i % 2 === 0 ? 'user' : 'be',
      text: `msg ${i}`,
      lens: 'student',
      locale: 'EN',
      timestamp: '2026-12-27T00:00:00.000Z',
    });
  }
  assert.equal(msgs.length, 40);
  const hist = toWayfinderHistory(msgs, 6);
  assert.equal(hist.length, 6);
  assert.equal(hist[5].text, 'msg 44');
});
