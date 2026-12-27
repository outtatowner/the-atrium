import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildTrigCache,
  computeAutoFitScale,
  hitTestFacet,
  pointInPolygon,
  polygonArea,
  projectFacets,
  rotate4D,
  wrapAngle,
} from './math4d';
import { COLOR_CHANNELS, PUZZLES } from './puzzles';
import {
  applyAutofillChannel,
  applyFacetMove,
  BASE_POINTS,
  COMPLETION_BONUS,
  computeStats,
  createEmptySaveState,
  findNextIncompleteColor,
  formatTime,
  MISMATCH_PENALTY,
  resetRunPreservingBest,
} from './rules';

test('all 5 canonical manifolds are generated with valid facets and color IDs', () => {
  assert.equal(PUZZLES.length, 5);
  assert.equal(COLOR_CHANNELS.length, 8);
  const expectedCounts: Record<string, number> = {
    klein_resonator: 930,
    hyper_mandala: 216,
    mobius_spiral: 240,
    tesseract_field: 240,
    reflection_lotus: 224,
  };

  for (const puzzle of PUZZLES) {
    assert.equal(puzzle.facets.length, expectedCounts[puzzle.id]);
    assert.ok(puzzle.maxRadius > 0);
    const seen = new Set<string>();
    for (const facet of puzzle.facets) {
      assert.equal(seen.has(facet.id), false, `Duplicate facet id ${facet.id} in ${puzzle.id}`);
      seen.add(facet.id);
      assert.ok(facet.colorId >= 1 && facet.colorId <= 8);
      assert.ok(facet.vertices.length >= 3);
    }
  }
});

test('4D rotation preserves Euclidean vector norm across all 6 planes', () => {
  const trig = buildTrigCache({ xy: 0.7, xz: 1.1, yz: 0.3, xw: 0.9, yw: 0.4, zw: 1.3 });
  const v = { x: 12, y: -34, z: 56, w: -78 };
  const [rx, ry, rz, rw] = rotate4D(v, trig);
  const origNorm = Math.hypot(v.x, v.y, v.z, v.w);
  const rotNorm = Math.hypot(rx, ry, rz, rw);
  assert.ok(Math.abs(origNorm - rotNorm) < 1e-6);
});

test('auto-fit projection keeps vertices inside viewport bounds', () => {
  const puzzle = PUZZLES[0]; // Klein Resonator
  const width = 1440;
  const height = 760;
  const autoFitScale = computeAutoFitScale(puzzle.maxRadius, width, height);
  const projected = projectFacets(puzzle.facets, puzzle.maxRadius, puzzle.defaultAngles, {
    width,
    height,
    zoom: 1,
    panX: 0,
    panY: 0,
    projection: 'perspective',
    autoFitScale,
  });

  assert.equal(projected.length, puzzle.facets.length);
  for (const f of projected) {
    for (const pt of f.points) {
      assert.ok(Number.isFinite(pt.x) && Number.isFinite(pt.y));
      assert.ok(pt.x > 0 && pt.x < width, `x out of bounds: ${pt.x}`);
      assert.ok(pt.y > 0 && pt.y < height, `y out of bounds: ${pt.y}`);
    }
  }
  // Sorted back-to-front by depth
  for (let i = 1; i < projected.length; i++) {
    assert.ok(projected[i].depth >= projected[i - 1].depth);
  }
});

test('polygon area, point-in-polygon, and painter-order hit-testing work accurately', () => {
  const square = [
    { x: 0, y: 0 },
    { x: 10, y: 0 },
    { x: 10, y: 10 },
    { x: 0, y: 10 },
  ];
  assert.equal(polygonArea(square), 100);
  assert.equal(pointInPolygon(5, 5, square), true);
  assert.equal(pointInPolygon(15, 5, square), false);

  const back = {
    id: 'back',
    colorId: 1,
    points: square,
    centroidX: 5,
    centroidY: 5,
    depth: -10,
    area: 100,
    minSpan: 10,
  };
  const front = { ...back, id: 'front', depth: 10 };
  assert.equal(hitTestFacet(5, 5, [back, front])?.id, 'front');
  assert.equal(hitTestFacet(50, 50, [back, front]), null);
});

test('scoring, streaks, mismatches, and completion bonus behave deterministically', () => {
  const puzzle = {
    id: 'mini',
    name: 'Mini',
    shortName: 'Mini',
    maxRadius: 10,
    cadence: [264, 396, 528],
    defaultAngles: { xy: 0, xz: 0, yz: 0, xw: 0, yw: 0, zw: 0 },
    facets: [
      { id: 'f1', colorId: 1, vertices: [{ x: 0, y: 0, z: 0, w: 0 }, { x: 1, y: 0, z: 0, w: 0 }, { x: 0, y: 1, z: 0, w: 0 }] },
      { id: 'f2', colorId: 1, vertices: [{ x: 0, y: 0, z: 0, w: 0 }, { x: 1, y: 0, z: 0, w: 0 }, { x: 0, y: 1, z: 0, w: 0 }] },
      { id: 'f3', colorId: 2, vertices: [{ x: 0, y: 0, z: 0, w: 0 }, { x: 1, y: 0, z: 0, w: 0 }, { x: 0, y: 1, z: 0, w: 0 }] },
    ],
  };

  let state = createEmptySaveState();
  // Mismatch at 0 score floors at 0 and counts miss
  const miss = applyFacetMove(puzzle, state, 'f1', 2);
  assert.equal(miss.kind, 'mismatch');
  assert.equal(miss.nextState.score, 0);
  assert.equal(miss.nextState.misses, 1);
  assert.equal(miss.targetColorId, 1);
  state = miss.nextState;

  // Match f1
  const m1 = applyFacetMove(puzzle, state, 'f1', 1);
  assert.equal(m1.kind, 'matched');
  assert.equal(m1.nextState.score, BASE_POINTS);
  assert.equal(m1.channelCleared, false);
  state = m1.nextState;

  // Match f2 clears channel 1
  const m2 = applyFacetMove(puzzle, state, 'f2', 1);
  assert.equal(m2.kind, 'matched');
  assert.equal(m2.channelCleared, true);
  state = m2.nextState;

  // Mismatch deducts penalty and resets streak
  const miss2 = applyFacetMove(puzzle, state, 'f3', 1);
  assert.equal(miss2.kind, 'mismatch');
  assert.equal(miss2.nextState.score, state.score - MISMATCH_PENALTY);
  assert.equal(miss2.nextState.streak, 0);
  state = miss2.nextState;

  // Final match completes puzzle with completion bonus
  const m3 = applyFacetMove(puzzle, state, 'f3', 2);
  assert.equal(m3.justCompleted, true);
  assert.equal(m3.nextState.completed, true);
  assert.ok(m3.pointsDelta >= BASE_POINTS + COMPLETION_BONUS);
  assert.equal(m3.nextState.bestScore, m3.nextState.score);

  // Replay preserves best metrics
  const reset = resetRunPreservingBest(m3.nextState);
  assert.equal(reset.score, 0);
  assert.equal(reset.completed, false);
  assert.equal(reset.bestScore, m3.nextState.score);
  assert.equal(Object.keys(reset.aligned).length, 0);
});

test('autofill, channel cycling, stats, formatting, and angle wrapping work cleanly', () => {
  const puzzle = PUZZLES[1]; // Hyper-Mandala
  const empty = createEmptySaveState();
  const s0 = computeStats(puzzle, empty);
  assert.equal(s0.alignedCount, 0);
  assert.equal(s0.totalCount, 216);
  assert.equal(s0.percent, 0);

  const filled = applyAutofillChannel(puzzle, empty, 1);
  assert.ok(filled.filledIds.length > 0);
  const s1 = computeStats(puzzle, filled.nextState);
  assert.equal(s1.remainingByColor[1], 0);
  assert.equal(findNextIncompleteColor(s1.remainingByColor, 1), 2);
  assert.equal(formatTime(0), '00:00');
  assert.equal(formatTime(125), '02:05');
  assert.ok(Math.abs(wrapAngle(-Math.PI / 2) - 1.5 * Math.PI) < 1e-6);
});
