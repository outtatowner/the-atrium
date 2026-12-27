import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  QUADBIT_OPCODES,
  STORY_CHAPTERS,
  describeQuadbit,
  formatStoryTime,
  getActiveBeat,
  getChapterNarrationText,
  getTotalStoryDurationSec,
} from './storyScript';

test('Story script contains 8 complete chapters from quadbit to why it matters', () => {
  assert.equal(STORY_CHAPTERS.length, 8);
  assert.equal(STORY_CHAPTERS[0].id, 'charter');
  assert.equal(STORY_CHAPTERS[1].id, 'quadbit');
  assert.equal(STORY_CHAPTERS[7].id, 'why-it-matters');

  for (const ch of STORY_CHAPTERS) {
    assert.ok(ch.beats.length >= 3, `${ch.id} should have generous narrative beats`);
    assert.ok(ch.durationSec >= 25, `${ch.id} should give unhurried pacing`);
    assert.ok(getChapterNarrationText(ch).length > 220, `${ch.id} narration should be rich`);
    assert.ok(ch.deepNoteCode.length > 0);
    assert.ok(ch.deepNoteBody.length > 50);
  }
});

test('describeQuadbit maps 0x0..0x7 to active CQNL opcodes and fails closed on 0x8..0xF', () => {
  assert.equal(QUADBIT_OPCODES.length, 8);
  const add = describeQuadbit(2);
  assert.equal(add.hex, '0x2');
  assert.deepEqual(add.bits, [0, 0, 1, 0]);
  assert.equal(add.opcode?.name, 'ADD');

  const emit = describeQuadbit(7);
  assert.equal(emit.hex, '0x7');
  assert.deepEqual(emit.bits, [0, 1, 1, 1]);
  assert.equal(emit.opcode?.name, 'EMIT');

  const reserved = describeQuadbit(12);
  assert.equal(reserved.hex, '0xC');
  assert.deepEqual(reserved.bits, [1, 1, 0, 0]);
  assert.equal(reserved.opcode, null);
  assert.match(reserved.statusText, /Reserved/i);
});

test('getActiveBeat maps normalized chapter progress cleanly across beats', () => {
  const ch = STORY_CHAPTERS[0];
  assert.equal(getActiveBeat(ch, 0).index, 0);
  assert.equal(getActiveBeat(ch, 0.5).index, 1);
  assert.equal(getActiveBeat(ch, 0.95).index, 2);
  assert.equal(getActiveBeat(ch, 1.5).index, ch.beats.length - 1);
});

test('Total duration and time formatting are accurate', () => {
  const total = getTotalStoryDurationSec();
  assert.ok(total >= 220 && total <= 320);
  assert.equal(formatStoryTime(0), '0:00');
  assert.equal(formatStoryTime(65), '1:05');
  assert.equal(formatStoryTime(263), '4:23');
});
