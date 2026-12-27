import assert from 'node:assert/strict';
import test from 'node:test';
import {
  HOW_PILLARS,
  WHY_ROLE_PROFILES,
  buildShareableWhyText,
  getWhyRole,
} from './whyCounterpoint';

test('contains all 7 requested roles and 6 HOW pillars', () => {
  const roleIds = WHY_ROLE_PROFILES.map((r) => r.id);
  assert.deepEqual(roleIds, [
    'artist',
    'accountant',
    'hr',
    'scientist',
    'construction',
    'medical',
    'everyone',
  ]);
  const pillarIds = HOW_PILLARS.map((p) => p.id);
  assert.deepEqual(pillarIds, [
    'schedule',
    'remunerate',
    'learn',
    'practice',
    'balance',
    'connect',
  ]);
});

test('all 42 role x HOW counterpoint entries are complete and unique', () => {
  const seenWhy = new Set<string>();
  const seenHow = new Set<string>();
  for (const role of WHY_ROLE_PROFILES) {
    assert.ok(role.coreWhy.length > 20);
    assert.ok(role.closingLine.length > 10);
    for (const pillar of HOW_PILLARS) {
      const entry = role.counterpoints[pillar.id];
      assert.ok(entry.todayHow.length > 20, `${role.id}.${pillar.id}.todayHow too short`);
      assert.ok(entry.atriumWhy.length > 20, `${role.id}.${pillar.id}.atriumWhy too short`);
      assert.ok(entry.principle.length > 3, `${role.id}.${pillar.id}.principle missing`);
      assert.ok(!seenWhy.has(entry.atriumWhy), `Duplicate atriumWhy at ${role.id}.${pillar.id}`);
      assert.ok(!seenHow.has(entry.todayHow), `Duplicate todayHow at ${role.id}.${pillar.id}`);
      seenWhy.add(entry.atriumWhy);
      seenHow.add(entry.todayHow);
    }
  }
  assert.equal(seenWhy.size, 42);
});

test('getWhyRole and buildShareableWhyText produce clean human-readable output', () => {
  const doc = getWhyRole('medical');
  assert.equal(doc.label, 'Doctor / Nurse');
  const txt = buildShareableWhyText('artist');
  assert.ok(txt.includes('WHY for Artist'));
  assert.ok(txt.includes('Schedule'));
  assert.ok(txt.includes('Connect with Other self[]'));
  assert.ok(txt.includes('No masters. No slaves. All are welcome.'));
});
