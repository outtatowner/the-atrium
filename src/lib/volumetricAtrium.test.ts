import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ATRIUM_WALK_BOUNDS,
  HWA_CONCEPT_NODES,
  HWA_CONDUIT_EDGES,
  evaluateVolumetricSlice,
  findNearestHwaNode,
  generateTesseract4D,
  project4DTo3D,
  rotate4DPoint,
  stepWalkerPosition,
} from './volumetricAtrium.ts';
import {
  HWA_WALL_ARTWORKS,
  OUTER_5D_CEILING_ELEMENT,
  generatePenteract5D,
  getAllInspectableIds,
  project5DTo3D,
  resolveInspectableElement,
  rotate5DPoint,
} from './hwaArtCatalog.ts';

test('tesseract generates 16 unique vertices and 32 edges', () => {
  const t = generateTesseract4D();
  assert.equal(t.vertices.length, 16);
  assert.equal(t.edges.length, 32);
  const rotated = rotate4DPoint(t.vertices[0], { xy: 0.3, xw: 0.7, yw: 0.2, zw: 0.5 });
  const proj = project4DTo3D(rotated);
  assert.ok(Number.isFinite(proj.x) && Number.isFinite(proj.y) && Number.isFinite(proj.z));
});

test('all HWA conduit edges reference valid concept nodes and stay inside atrium bounds', () => {
  const ids = new Set(HWA_CONCEPT_NODES.map((n) => n.id));
  for (const edge of HWA_CONDUIT_EDGES) {
    assert.ok(ids.has(edge.from), `missing from node: ${edge.from}`);
    assert.ok(ids.has(edge.to), `missing to node: ${edge.to}`);
  }
  for (const node of HWA_CONCEPT_NODES) {
    assert.ok(Math.abs(node.position.x) < ATRIUM_WALK_BOUNDS.halfWidth);
    assert.ok(Math.abs(node.position.z) < ATRIUM_WALK_BOUNDS.halfDepth);
  }
});

test('volumetric time slice demonstrates fail-closed quorum pause at t=3.0 and BAN3 clamp at t=1.9', () => {
  const s0 = evaluateVolumetricSlice(0.2);
  assert.equal(s0.quorumHonest, 4);
  assert.equal(s0.quorumStatus, 'ACCEPT');
  assert.equal(s0.ban3Clamped, false);

  const sClamp = evaluateVolumetricSlice(1.9);
  assert.equal(sClamp.ban3Clamped, true);

  const sFault = evaluateVolumetricSlice(3.0);
  assert.equal(sFault.quorumHonest, 2);
  assert.equal(sFault.quorumStatus, 'PAUSE (FAIL-CLOSED)');
});

test('first-person walker stays inside walls and slides around central plinth', () => {
  const wallTry = stepWalkerPosition({ x: 18, y: 1.72, z: 0 }, 0, 1, 0, 1.0);
  assert.ok(wallTry.x <= ATRIUM_WALK_BOUNDS.halfWidth);

  const corePush = stepWalkerPosition({ x: 0, y: 1.72, z: 2.2 }, 1, 0, 0, 0.5);
  const distFromCore = Math.hypot(corePush.x, corePush.z);
  const core = HWA_CONCEPT_NODES.find((n) => n.id === 'quadbit-core')!;
  assert.ok(distFromCore >= core.collisionRadius + 0.54);

  const nearest = findNearestHwaNode({ x: -8.5, y: 1.72, z: -3.2 });
  assert.equal(nearest?.node.id, 'cqnl-q16');
});

test('5D penteract generates 32 vertices and 80 edges and projects cleanly to 3D', () => {
  const p = generatePenteract5D();
  assert.equal(p.vertices.length, 32);
  assert.equal(p.edges.length, 80);
  const r = rotate5DPoint(p.vertices[31], { xy: 0.2, xw: 0.4, yv: 0.6, zw: 0.3, wv: 0.5 });
  const proj = project5DTo3D(r);
  assert.ok(Number.isFinite(proj.x) && Number.isFinite(proj.y) && Number.isFinite(proj.z));
});

test('all 10 HWA wall artworks, ceiling element, and BE-1.0.0 caretaker resolve with full modal details', () => {
  assert.equal(HWA_WALL_ARTWORKS.length, 10);
  const allIds = getAllInspectableIds();
  assert.equal(allIds.length, 21);
  assert.ok(allIds.includes(OUTER_5D_CEILING_ELEMENT.id));
  assert.ok(allIds.includes('be100-caretaker'));

  for (const id of allIds) {
    const el = resolveInspectableElement(id);
    assert.ok(el, `failed to resolve ${id}`);
    assert.ok(el.deepExplanation.length > 40, `missing deepExplanation for ${id}`);
    assert.equal(el.subConcepts.length, 3, `expected 3 subConcepts for ${id}`);
    assert.equal(el.useCases.length, 3, `expected 3 useCases for ${id}`);
  }
});
