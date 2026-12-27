import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  LAB_FACES,
  evaluateFaceAction,
  summarizeWalkProgress,
} from './atriumWalk';
import { LENS_OPTIONS } from './labCatalog';

test('Atrium Walk defines 6 balanced lab faces covering all 6 equality lenses', () => {
  assert.equal(LAB_FACES.length, 6);
  const cqnlCount = LAB_FACES.filter((f) => f.lab === 'cqnl').length;
  const incryptCount = LAB_FACES.filter((f) => f.lab === 'incrypt').length;
  assert.equal(cqnlCount, 3);
  assert.equal(incryptCount, 3);

  for (const face of LAB_FACES) {
    for (const lens of LENS_OPTIONS) {
      const voice = face.voices[lens.id];
      assert.ok(voice.expression.length > 0, `${face.id}/${lens.id} missing expression`);
      assert.ok(voice.headline.length > 0, `${face.id}/${lens.id} missing headline`);
      assert.ok(voice.message.length > 0, `${face.id}/${lens.id} missing message`);
    }
  }
});

test('Questioning and breaching any face returns fail-closed evidence and direct lab escalation', () => {
  for (const face of LAB_FACES) {
    const q = evaluateFaceAction(face.id, 'question');
    assert.equal(q.state, 'questioned');
    assert.ok(q.evidenceLine.length > 0);
    assert.equal(q.directLabUrl, face.roomUrl);

    const b = evaluateFaceAction(face.id, 'breach');
    assert.equal(b.state, 'breached');
    assert.ok(b.verdict === 'DENY' || b.verdict === 'DEFER');
    assert.ok(b.directLabTitle.includes(face.labName));
    assert.equal(b.directLabUrl, face.roomUrl);
  }
});

test('Exact counting and avalanche face evaluations compute real deterministic results', () => {
  const mathQ = evaluateFaceAction('cqnl-exact-math', 'question');
  assert.match(mathQ.evidenceLine, /0\.3000/);

  const mathB = evaluateFaceAction('cqnl-exact-math', 'breach');
  assert.match(mathB.evidenceLine, /result = \+7/);

  const avQ = evaluateFaceAction('incrypt-avalanche', 'question');
  assert.match(avQ.evidenceLine, /diff = [1-8]\/8 hex/);

  const avB = evaluateFaceAction('incrypt-avalanche', 'breach');
  assert.match(avB.evidenceLine, /match = false/);
});

test('summarizeWalkProgress counts visited, questioned, and breached faces accurately', () => {
  const summary = summarizeWalkProgress({
    visitedIds: ['cqnl-exact-math', 'cqnl-epoch-fence', 'incrypt-quorum'],
    states: {
      'cqnl-exact-math': 'questioned',
      'incrypt-quorum': 'breached',
    },
  });
  assert.deepEqual(summary, {
    visited: 3,
    questioned: 1,
    breached: 1,
    total: 6,
  });
});
