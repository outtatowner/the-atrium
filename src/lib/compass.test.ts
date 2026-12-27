import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildGuidedJourney,
  createInitialPassport,
  formatPassportItinerary,
  parsePassportState,
  toggleSavedStop,
  toggleVisitedStop,
} from './compass';
import { LAB_DESTINATIONS } from './labCatalog';

test('buildGuidedJourney always returns 3 distinct stops spanning both labs', () => {
  const journey = buildGuidedJourney('kid', 'visuals');
  assert.equal(journey.stops.length, 3);
  const ids = new Set(journey.stops.map((s) => s.destination.id));
  assert.equal(ids.size, 3);
  const labs = new Set(journey.stops.map((s) => s.destination.lab));
  assert.equal(labs.has('cqnl'), true);
  assert.equal(labs.has('incrypt'), true);
});

test('buildGuidedJourney adapts lens notes for preschool vs researcher', () => {
  const early = buildGuidedJourney('preschool', 'honesty');
  const research = buildGuidedJourney('researcher', 'honesty');
  assert.notEqual(early.stops[0].noteForVisitor, research.stops[0].noteForVisitor);
  assert.ok(early.totalMinutes > 0);
});

test('passport toggleSavedStop and toggleVisitedStop work deterministically', () => {
  let state = createInitialPassport();
  const target = 'cqnl-special-cases';
  assert.equal(state.savedIds.includes(target), false);
  state = toggleSavedStop(state, target);
  assert.equal(state.savedIds.includes(target), true);
  state = toggleVisitedStop(state, target);
  assert.equal(state.visitedIds.includes(target), true);
  state = toggleSavedStop(state, target);
  assert.equal(state.savedIds.includes(target), false);
});

test('parsePassportState filters unknown IDs and handles malformed JSON safely', () => {
  const bad = parsePassportState('{not json');
  assert.ok(bad.savedIds.length > 0);
  const filtered = parsePassportState(
    JSON.stringify({
      lens: 'engineer',
      curiosity: 'code',
      savedIds: ['cqnl-qt-lab', 'nonexistent-room'],
      visitedIds: ['cqnl-qt-lab'],
    })
  );
  assert.equal(filtered.lens, 'engineer');
  assert.deepEqual(filtered.savedIds, ['cqnl-qt-lab']);
  assert.ok(LAB_DESTINATIONS.length >= 10);
});

test('formatPassportItinerary outputs readable summary lines', () => {
  const state = createInitialPassport();
  const text = formatPassportItinerary(state);
  assert.ok(text.includes('The Atrium'));
  assert.ok(text.includes('No masters. No slaves.'));
});
