import assert from 'node:assert/strict';
import test from 'node:test';
import { STORY_NODES, UNTOPIA_ASSETS } from './untopiaData';
import {
  applyAtriumSafeguard,
  applyCalamityResolution,
  applyStoryChoice,
  createInitialUntopiaSave,
  getActiveStoryNode,
  restartNextCycle,
} from './untopiaRules';

test('all 5 original visual assets are wired into UnTopia scenes', () => {
  const usedImages = new Set<string>();
  for (const node of Object.values(STORY_NODES)) {
    usedImages.add(node.sceneImage);
    usedImages.add(node.sceneSpeakerPortrait);
  }
  for (const asset of Object.values(UNTOPIA_ASSETS)) {
    assert.ok(usedImages.has(asset), `Expected asset ${asset} to be referenced in STORY_NODES`);
  }
});

test('Atrium safeguards apply once per cycle and lower debt/surveillance cleanly', () => {
  const init = createInitialUntopiaSave();
  const patched = applyAtriumSafeguard(init, 'q16_patch');
  assert.equal(patched.applied, true);
  assert.equal(patched.nextState.character.debt, init.character.debt - 14);
  assert.match(patched.nextState.character.lastSeal, /^0x[0-9A-F]{8}$/);

  const duplicate = applyAtriumSafeguard(patched.nextState, 'q16_patch');
  assert.equal(duplicate.applied, false);
  assert.equal(duplicate.nextState.character.debt, patched.nextState.character.debt);
});

test('applyStoryChoice clamps stats, grants items, and tracks peer_harmonized victory', () => {
  let state = createInitialUntopiaSave();
  const terminalChoice = STORY_NODES.act1_terminal_contact.choices[0];
  state = { ...state, currentNodeId: 'act1_terminal_contact' };
  const afterShard = applyStoryChoice(state, terminalChoice, 0.99);
  assert.ok(afterShard.nextState.character.inventory.some((i) => i.id === 'transceiver_shard'));

  const winChoice = STORY_NODES.act5_apex_siphon.choices[0]; // peer_harmonized
  const winResult = applyStoryChoice(
    { ...afterShard.nextState, currentNodeId: 'act5_apex_siphon' },
    winChoice,
    0.99
  );
  assert.equal(winResult.nextState.currentNodeId, 'ending_peer_harmonized');
  assert.equal(winResult.nextState.savedMilesCount, 1);
  assert.equal(winResult.nextState.bestEnding, 'peer_harmonized');
});

test('foreclosure triggers cleanly without mutating STORY_NODES', () => {
  const init = createInitialUntopiaSave();
  const depleted = applyCalamityResolution(init, {
    text: 'Test collapse',
    consequence: 'Hits 0 vitality',
    statChanges: { vitality: -100, debt: 0, entropy: 0, paranoia: 0 },
  });
  assert.equal(depleted.nextState.currentNodeId, 'ending_foreclosed_vitality');
  assert.equal(getActiveStoryNode(depleted.nextState.currentNodeId).endingType, 'foreclosed');
  assert.equal('ending_foreclosed' in STORY_NODES, false);

  const next = restartNextCycle(depleted.nextState);
  assert.equal(next.character.cycleNumber, init.character.cycleNumber + 1);
  assert.equal(next.character.usedSafeguards.length, 0);
  assert.equal(next.currentNodeId, 'act1_intro');
});
