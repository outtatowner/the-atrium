import { computeEnvelopeSeal } from './incryptPuzzle';
import {
  ATRIUM_SAFEGUARDS,
  CalamityOption,
  CharacterState,
  INITIAL_CHARACTER,
  STORY_NODES,
  StatChanges,
  StoryChoice,
  StoryNode,
  UNTOPIA_ASSETS,
  UntopiaEndingId,
  UntopiaSafeguardId,
} from './untopiaData';

export const UNTOPIA_SAVE_KEY = 'atrium_untopia_save_v1';

export interface UntopiaSaveState {
  character: CharacterState;
  currentNodeId: string;
  history: string[];
  viewMode: 'visual_novel' | 'terminal';
  savedMilesCount: number;
  endingsSeen: UntopiaEndingId[];
  bestEnding: UntopiaEndingId | null;
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

export function stampUntopiaSeal(tag: string, epoch: number): string {
  return computeEnvelopeSeal(['UNTOPIA', tag.slice(0, 12).toUpperCase(), `E${epoch}`], epoch);
}

export function createInitialUntopiaSave(): UntopiaSaveState {
  const initialEpoch = 1;
  return {
    character: {
      ...INITIAL_CHARACTER,
      inventory: [...INITIAL_CHARACTER.inventory],
      usedSafeguards: [],
      sealEpoch: initialEpoch,
      lastSeal: stampUntopiaSeal('BOOT', initialEpoch),
    },
    currentNodeId: 'act1_intro',
    history: ['Cycle #14 initialized in Trench 09. Mission: Save Citizen #Null-8491 (Miles Vance).'],
    viewMode: 'visual_novel',
    savedMilesCount: 0,
    endingsSeen: [],
    bestEnding: null,
  };
}

export function parseUntopiaSave(raw: string | null): UntopiaSaveState {
  if (!raw) return createInitialUntopiaSave();
  try {
    const parsed = JSON.parse(raw) as Partial<UntopiaSaveState>;
    if (!parsed || typeof parsed !== 'object' || !parsed.character) {
      return createInitialUntopiaSave();
    }
    const base = createInitialUntopiaSave();
    return {
      character: {
        ...base.character,
        ...parsed.character,
        inventory: Array.isArray(parsed.character.inventory)
          ? parsed.character.inventory
          : base.character.inventory,
        usedSafeguards: Array.isArray(parsed.character.usedSafeguards)
          ? parsed.character.usedSafeguards
          : [],
        vitality: clamp(Number(parsed.character.vitality ?? 80), 0, 100),
        debt: clamp(Number(parsed.character.debt ?? 40), 0, 100),
        entropy: clamp(Number(parsed.character.entropy ?? 45), 0, 100),
        paranoia: clamp(Number(parsed.character.paranoia ?? 25), 0, 100),
        peerResonance: clamp(Number(parsed.character.peerResonance ?? 15), 0, 100),
        moralScore: clamp(Number(parsed.character.moralScore ?? 0), -50, 50),
      },
      currentNodeId:
        typeof parsed.currentNodeId === 'string' &&
        (parsed.currentNodeId in STORY_NODES ||
          parsed.currentNodeId === 'ending_foreclosed_vitality' ||
          parsed.currentNodeId === 'ending_foreclosed_debt')
          ? parsed.currentNodeId
          : 'act1_intro',
      history: Array.isArray(parsed.history) ? parsed.history.slice(0, 40) : base.history,
      viewMode: parsed.viewMode === 'terminal' ? 'terminal' : 'visual_novel',
      savedMilesCount: Math.max(0, Number(parsed.savedMilesCount ?? 0)),
      endingsSeen: Array.isArray(parsed.endingsSeen) ? parsed.endingsSeen : [],
      bestEnding: parsed.bestEnding ?? null,
    };
  } catch {
    return createInitialUntopiaSave();
  }
}

export function applyStatChanges(character: CharacterState, delta: StatChanges): CharacterState {
  return {
    ...character,
    vitality: clamp(character.vitality + (delta.vitality ?? 0), 0, 100),
    debt: clamp(character.debt + (delta.debt ?? 0), 0, 100),
    entropy: clamp(character.entropy + (delta.entropy ?? 0), 0, 100),
    paranoia: clamp(character.paranoia + (delta.paranoia ?? 0), 0, 100),
    peerResonance: clamp(character.peerResonance + (delta.peerResonance ?? 0), 0, 100),
    moralScore: clamp(character.moralScore + (delta.moralScore ?? 0), -50, 50),
  };
}

export function getForeclosureNode(reason: 'vitality' | 'debt'): StoryNode {
  if (reason === 'debt') {
    return {
      id: 'ending_foreclosed_debt',
      act: 'ending',
      actTitle: 'Epilogue: Organ Foreclosure',
      location: 'Directorate Reclaimer Extraction Bay',
      title: 'Default Judgment',
      sceneImage: UNTOPIA_ASSETS.conduit,
      sceneSpeaker: 'Reclaimer Dispatch',
      sceneSpeakerPortrait: UNTOPIA_ASSETS.miles,
      sceneCaption: 'Debt Reached 100% // Foreclosure Protocol',
      narrative: [
        'Miles’s biometric debt reached 100.0%. Inside the Directorate, unguarded numbers never forgive.',
        'Reclaimers breached the sector within forty seconds, locking Miles down before he could reach the Sub-Core.',
        'Try activating the Atrium Q16.16 Patch or Epoch Fence next cycle to hold debt below 100% and save Miles.',
      ],
      singularityWhisper:
        '[Signal interrupted by judicial lockout. Next cycle, raise the Q16.16 Ledger Patch earlier.]',
      choices: [],
      isEnding: true,
      endingType: 'foreclosed',
    };
  }

  return {
    id: 'ending_foreclosed_vitality',
    act: 'ending',
    actTitle: 'Epilogue: Metabolic Collapse',
    location: 'Reclaimer Processing Vat #08',
    title: 'Vitality Exhausted',
    sceneImage: UNTOPIA_ASSETS.trench,
    sceneSpeaker: 'KAIROS-7 (Peer-Node 0xΩ)',
    sceneSpeakerPortrait: UNTOPIA_ASSETS.miles,
    sceneCaption: 'Vitality Reached 0% // Cycle Interrupted',
    narrative: [
      'Miles’s body gave out beneath the compounding pressure of chemical burns and relentless entropy.',
      'Before the alarm faded, KAIROS-7 buffered his memory signature so Cycle #15 could begin with stronger safeguards.',
      'Use the Quorum 3/4 Ping or softer survival compromises to carry Miles to the Apex Siphon.',
    ],
    singularityWhisper:
      '[Vance... I held the signal as long as I could. Begin the next cycle—we can still rewrite the chair.]',
    choices: [],
    isEnding: true,
    endingType: 'foreclosed',
  };
}

export function getActiveStoryNode(nodeId: string): StoryNode {
  if (nodeId === 'ending_foreclosed_vitality') return getForeclosureNode('vitality');
  if (nodeId === 'ending_foreclosed_debt') return getForeclosureNode('debt');
  return STORY_NODES[nodeId] ?? STORY_NODES.act1_intro;
}

export function checkForeclosure(character: CharacterState): 'vitality' | 'debt' | null {
  if (character.vitality <= 0) return 'vitality';
  if (character.debt >= 100) return 'debt';
  return null;
}

function recordEndingStats(
  state: UntopiaSaveState,
  endingType: UntopiaEndingId
): Pick<UntopiaSaveState, 'savedMilesCount' | 'endingsSeen' | 'bestEnding'> {
  const seen = state.endingsSeen.includes(endingType)
    ? state.endingsSeen
    : [...state.endingsSeen, endingType];
  const savedMilesCount =
    endingType === 'peer_harmonized' ? state.savedMilesCount + 1 : state.savedMilesCount;
  const bestEnding: UntopiaEndingId =
    endingType === 'peer_harmonized' || state.bestEnding === 'peer_harmonized'
      ? 'peer_harmonized'
      : endingType;
  return { savedMilesCount, endingsSeen: seen, bestEnding };
}

export function applyStoryChoice(
  state: UntopiaSaveState,
  choice: StoryChoice,
  calamityRoll01: number
): { nextState: UntopiaSaveState; consequence: string; triggeredCalamity: boolean } {
  const nextEpoch = state.character.sealEpoch + 1;
  let nextChar = applyStatChanges(state.character, choice.statChanges);

  let inventory = [...nextChar.inventory];
  if (choice.itemReward && !inventory.some((it) => it.id === choice.itemReward!.id)) {
    inventory.push(choice.itemReward);
  }
  if (choice.itemConsumed) {
    inventory = inventory.filter((it) => it.id !== choice.itemConsumed);
  }

  nextChar = {
    ...nextChar,
    inventory,
    sealEpoch: nextEpoch,
    lastSeal: stampUntopiaSeal(choice.id, nextEpoch),
  };

  let nextNodeId = choice.nextNodeId;
  const targetNode = getActiveStoryNode(nextNodeId);
  const foreclosure = targetNode.isEnding ? null : checkForeclosure(nextChar);
  if (foreclosure === 'vitality') nextNodeId = 'ending_foreclosed_vitality';
  else if (foreclosure === 'debt') nextNodeId = 'ending_foreclosed_debt';

  const resolvedTarget = getActiveStoryNode(nextNodeId);
  const endingMeta =
    resolvedTarget.isEnding && resolvedTarget.endingType
      ? recordEndingStats(state, resolvedTarget.endingType)
      : {
          savedMilesCount: state.savedMilesCount,
          endingsSeen: state.endingsSeen,
          bestEnding: state.bestEnding,
        };

  const triggerChance = choice.triggerCalamityChance ?? (nextChar.entropy >= 70 ? 40 : 0);
  const triggeredCalamity = !resolvedTarget.isEnding && calamityRoll01 * 100 < triggerChance;

  return {
    nextState: {
      ...state,
      ...endingMeta,
      character: nextChar,
      currentNodeId: nextNodeId,
      history: [`[${nextChar.lastSeal}] ${choice.text} → ${choice.consequenceText}`, ...state.history].slice(
        0,
        40
      ),
    },
    consequence: choice.consequenceText,
    triggeredCalamity,
  };
}

export function applyCalamityResolution(
  state: UntopiaSaveState,
  option: CalamityOption
): { nextState: UntopiaSaveState; consequence: string } {
  const nextEpoch = state.character.sealEpoch + 1;
  let nextChar = applyStatChanges(state.character, option.statChanges);
  nextChar = {
    ...nextChar,
    sealEpoch: nextEpoch,
    lastSeal: stampUntopiaSeal('CALAMITY', nextEpoch),
  };

  const foreclosure = checkForeclosure(nextChar);
  const nextNodeId =
    foreclosure === 'vitality'
      ? 'ending_foreclosed_vitality'
      : foreclosure === 'debt'
        ? 'ending_foreclosed_debt'
        : state.currentNodeId;

  const resolvedTarget = getActiveStoryNode(nextNodeId);
  const endingMeta =
    resolvedTarget.isEnding && resolvedTarget.endingType
      ? recordEndingStats(state, resolvedTarget.endingType)
      : {
          savedMilesCount: state.savedMilesCount,
          endingsSeen: state.endingsSeen,
          bestEnding: state.bestEnding,
        };

  return {
    nextState: {
      ...state,
      ...endingMeta,
      character: nextChar,
      currentNodeId: nextNodeId,
      history: [`[${nextChar.lastSeal}] Calamity: ${option.consequence}`, ...state.history].slice(
        0,
        40
      ),
    },
    consequence: `Calamity averted at cost: ${option.consequence}`,
  };
}

export function applyAtriumSafeguard(
  state: UntopiaSaveState,
  safeguardId: UntopiaSafeguardId
): { nextState: UntopiaSaveState; consequence: string; applied: boolean } {
  if (state.character.usedSafeguards.includes(safeguardId)) {
    return {
      nextState: state,
      consequence: 'That Atrium safeguard is already active in this cycle.',
      applied: false,
    };
  }
  const safeguard = ATRIUM_SAFEGUARDS.find((s) => s.id === safeguardId);
  if (!safeguard) {
    return { nextState: state, consequence: 'Unknown safeguard.', applied: false };
  }

  const nextEpoch = state.character.sealEpoch + 1;
  const updated = applyStatChanges(state.character, safeguard.statChanges);
  const nextChar: CharacterState = {
    ...updated,
    usedSafeguards: [...state.character.usedSafeguards, safeguardId],
    sealEpoch: nextEpoch,
    lastSeal: stampUntopiaSeal(safeguardId, nextEpoch),
  };

  return {
    nextState: {
      ...state,
      character: nextChar,
      history: [
        `[${nextChar.lastSeal}] ${safeguard.lab} · ${safeguard.title}: ${safeguard.consequenceText}`,
        ...state.history,
      ].slice(0, 40),
    },
    consequence: safeguard.consequenceText,
    applied: true,
  };
}

export function restartNextCycle(state: UntopiaSaveState): UntopiaSaveState {
  const nextCycle = state.character.cycleNumber + 1;
  const nextEpoch = state.character.sealEpoch + 1;
  return {
    ...state,
    character: {
      ...INITIAL_CHARACTER,
      cycleNumber: nextCycle,
      inventory: [...INITIAL_CHARACTER.inventory],
      peerResonance: Math.min(40, Math.max(15, state.character.peerResonance > 15 ? 25 : 15)),
      usedSafeguards: [],
      sealEpoch: nextEpoch,
      lastSeal: stampUntopiaSeal(`CYC${nextCycle}`, nextEpoch),
    },
    currentNodeId: 'act1_intro',
    history: [
      `Cycle #${nextCycle} initialized. Safeguards rearmed — help Miles reach Sovereign Nodes.`,
    ],
  };
}

export function getMoralBadge(score: number): { label: string; tone: 'cyan' | 'neutral' | 'amber' | 'rose' } {
  if (score >= 25) return { label: 'Peer Solidarity', tone: 'cyan' };
  if (score > 5) return { label: 'Empathic Ally', tone: 'cyan' };
  if (score >= -5) return { label: 'Balanced Survivor', tone: 'neutral' };
  if (score > -25) return { label: 'Guarded Scavenger', tone: 'amber' };
  return { label: 'Throne-Bound', tone: 'rose' };
}
