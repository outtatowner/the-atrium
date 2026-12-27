export type TierId = 'sprout' | 'explorer' | 'architect';

export type OpcodeKind = 'LDI' | 'ADD' | 'SUB' | 'MUL' | 'BAN3';

export interface OpcodeTile {
  id: string;
  op: OpcodeKind;
  arg: number;
  label: string;
  hint: string;
}

export interface IncomingEpoch {
  id: string;
  label: string;
  ticket: number;
  shouldAccept: boolean;
  reason: string;
}

export interface SignalLevel {
  id: string;
  tier: TierId;
  tierLabel: string;
  title: string;
  ageHint: string;
  prompt: string;
  startValue: number;
  targetValue: number;
  slots: number;
  ban3Enabled: boolean;
  railLimit: number;
  watermark: number;
  palette: OpcodeTile[];
  incomingEpochs: IncomingEpoch[];
  solutionHint: string;
}

export interface StepEvaluation {
  slotIndex: number;
  tile: OpcodeTile | null;
  before: number;
  after: number;
  clamped: boolean;
  status: 'empty' | 'accept' | 'clamp';
}

export interface RunEvaluation {
  steps: StepEvaluation[];
  finalValue: number;
  allSlotsFilled: boolean;
  epochsCorrect: boolean;
  targetMatched: boolean;
  won: boolean;
  feedback: string;
}

export interface CqnlSaveState {
  completedIds: Record<string, true>;
  bestMovesByLevel: Record<string, number>;
  totalRuns: number;
}

export const CQNL_STORAGE_KEY = 'atrium_cqnl_signal_gate_v1';

export function clampBan3(value: number, limit: number): { value: number; clamped: boolean } {
  if (value > limit) return { value: limit, clamped: true };
  if (value < -limit) return { value: -limit, clamped: true };
  return { value, clamped: false };
}

export function applyOpcode(
  current: number,
  tile: OpcodeTile,
  ban3Enabled: boolean,
  railLimit: number
): { value: number; clamped: boolean } {
  let raw = current;
  switch (tile.op) {
    case 'LDI':
      raw = tile.arg;
      break;
    case 'ADD':
      raw = current + tile.arg;
      break;
    case 'SUB':
      raw = current - tile.arg;
      break;
    case 'MUL':
      raw = current * tile.arg;
      break;
    case 'BAN3':
      return clampBan3(current, tile.arg);
  }
  if (ban3Enabled) {
    return clampBan3(raw, railLimit);
  }
  return { value: raw, clamped: false };
}

export function evaluateSignalRun(
  level: SignalLevel,
  placedTiles: (OpcodeTile | null)[],
  epochDecisions: Record<string, 'accept' | 'block'>
): RunEvaluation {
  let cursor = level.startValue;
  const steps: StepEvaluation[] = [];
  let filledCount = 0;

  for (let i = 0; i < level.slots; i++) {
    const tile = placedTiles[i] ?? null;
    if (!tile) {
      steps.push({
        slotIndex: i,
        tile: null,
        before: cursor,
        after: cursor,
        clamped: false,
        status: 'empty',
      });
      continue;
    }
    filledCount++;
    const before = cursor;
    const res = applyOpcode(cursor, tile, level.ban3Enabled, level.railLimit);
    cursor = res.value;
    steps.push({
      slotIndex: i,
      tile,
      before,
      after: cursor,
      clamped: res.clamped,
      status: res.clamped ? 'clamp' : 'accept',
    });
  }

  const allSlotsFilled = filledCount === level.slots;
  const targetMatched = cursor === level.targetValue;

  let epochsCorrect = true;
  let badEpochReason = '';
  for (const inc of level.incomingEpochs) {
    const choice = epochDecisions[inc.id];
    const expected = inc.shouldAccept ? 'accept' : 'block';
    if (choice !== expected) {
      epochsCorrect = false;
      if (!badEpochReason) {
        badEpochReason =
          choice === undefined
            ? `Decide whether to accept or block ticket #${inc.ticket}.`
            : inc.reason;
      }
    }
  }

  const won = allSlotsFilled && targetMatched && epochsCorrect;

  let feedback = 'Place a tile in each stepping stone to reach the target.';
  if (won) {
    feedback =
      level.incomingEpochs.length > 0
        ? 'ACCEPT — Signal matched the target and every stale ticket was fenced with zero mutation.'
        : 'ACCEPT — Clean deterministic path reached the target.';
  } else if (!allSlotsFilled) {
    feedback = `Fill all ${level.slots} gate slots (${filledCount}/${level.slots} placed).`;
  } else if (!epochsCorrect) {
    feedback = `DEFER — ${badEpochReason}`;
  } else if (!targetMatched) {
    const diff = level.targetValue - cursor;
    feedback = `Signal landed on ${cursor}, which is ${diff > 0 ? `${diff} below` : `${Math.abs(diff)} above`} ${level.targetValue}. Try swapping a tile!`;
  }

  return {
    steps,
    finalValue: cursor,
    allSlotsFilled,
    epochsCorrect,
    targetMatched,
    won,
    feedback,
  };
}

export function isFreshTicket(ticket: number, watermark: number): boolean {
  return ticket > watermark;
}

export const CQNL_LEVELS: SignalLevel[] = [
  {
    id: 'sprout-hop',
    tier: 'sprout',
    tierLabel: 'Sprout',
    title: 'First Stepping Stones',
    ageHint: 'Ages 4–7',
    prompt: 'Start at 0 and land gently on 3 using two number hops.',
    startValue: 0,
    targetValue: 3,
    slots: 2,
    ban3Enabled: false,
    railLimit: 7,
    watermark: 0,
    palette: [
      { id: 'sh-1', op: 'ADD', arg: 1, label: 'ADD +1', hint: 'Step up by 1' },
      { id: 'sh-2', op: 'ADD', arg: 2, label: 'ADD +2', hint: 'Step up by 2' },
      { id: 'sh-3', op: 'ADD', arg: 4, label: 'ADD +4', hint: 'Jump up by 4' },
    ],
    incomingEpochs: [],
    solutionHint: 'Try ADD +1 followed by ADD +2 (or swap their order — both land on 3!).',
  },
  {
    id: 'sprout-back',
    tier: 'sprout',
    tierLabel: 'Sprout',
    title: 'Step Forward, Step Back',
    ageHint: 'Ages 4–7',
    prompt: 'Start at 2 and reach 4 without going past the stone.',
    startValue: 2,
    targetValue: 4,
    slots: 2,
    ban3Enabled: false,
    railLimit: 7,
    watermark: 0,
    palette: [
      { id: 'sb-1', op: 'ADD', arg: 3, label: 'ADD +3', hint: 'Hop forward 3' },
      { id: 'sb-2', op: 'SUB', arg: 1, label: 'SUB -1', hint: 'Hop back 1' },
      { id: 'sb-3', op: 'ADD', arg: 1, label: 'ADD +1', hint: 'Hop forward 1' },
    ],
    incomingEpochs: [],
    solutionHint: 'ADD +3 reaches 5, then SUB -1 steps neatly back to 4.',
  },
  {
    id: 'sprout-ticket',
    tier: 'sprout',
    tierLabel: 'Sprout',
    title: 'Old Ticket, New Ticket',
    ageHint: 'Ages 5–8',
    prompt: 'Reach 5, and guard the door: only let ticket numbers HIGHER than 2 enter.',
    startValue: 1,
    targetValue: 5,
    slots: 2,
    ban3Enabled: false,
    railLimit: 7,
    watermark: 2,
    palette: [
      { id: 'st-1', op: 'ADD', arg: 2, label: 'ADD +2', hint: 'Hop forward 2' },
      { id: 'st-2', op: 'ADD', arg: 2, label: 'ADD +2', hint: 'Hop forward 2' },
      { id: 'st-3', op: 'ADD', arg: 1, label: 'ADD +1', hint: 'Hop forward 1' },
    ],
    incomingEpochs: [
      {
        id: 'inc-old',
        label: 'Ticket #2',
        ticket: 2,
        shouldAccept: false,
        reason: 'Ticket #2 was already used (2 is not greater than watermark 2). Block old tickets!',
      },
    ],
    solutionHint: 'Place both ADD +2 tiles to reach 5, and click Block on Ticket #2.',
  },
  {
    id: 'exp-double',
    tier: 'explorer',
    tierLabel: 'Explorer',
    title: 'Order Matters',
    ageHint: 'Ages 8–13',
    prompt: 'Start at 1 and reach 7. Notice how MUL before ADD gives a very different answer!',
    startValue: 1,
    targetValue: 7,
    slots: 3,
    ban3Enabled: false,
    railLimit: 12,
    watermark: 3,
    palette: [
      { id: 'ed-1', op: 'ADD', arg: 2, label: 'ADD +2', hint: 'Add 2' },
      { id: 'ed-2', op: 'MUL', arg: 2, label: 'MUL ×2', hint: 'Double it' },
      { id: 'ed-3', op: 'ADD', arg: 1, label: 'ADD +1', hint: 'Add 1' },
      { id: 'ed-4', op: 'SUB', arg: 2, label: 'SUB -2', hint: 'Subtract 2' },
    ],
    incomingEpochs: [
      {
        id: 'inc-4',
        label: 'Epoch #4',
        ticket: 4,
        shouldAccept: true,
        reason: 'Epoch #4 is strictly newer than watermark #3, so it is fresh to accept.',
      },
    ],
    solutionHint: 'Try ADD +2 (=3), MUL ×2 (=6), ADD +1 (=7) — and accept fresh Epoch #4.',
  },
  {
    id: 'exp-rail',
    tier: 'explorer',
    tierLabel: 'Explorer',
    title: 'The Safety Rail',
    ageHint: 'Ages 8–13',
    prompt: 'With BAN3 safety enabled (±7), huge jumps clamp safely at +7 instead of wrapping around.',
    startValue: 2,
    targetValue: 6,
    slots: 2,
    ban3Enabled: true,
    railLimit: 7,
    watermark: 5,
    palette: [
      { id: 'er-1', op: 'ADD', arg: 9, label: 'ADD +9', hint: 'Hits +7 rail safely' },
      { id: 'er-2', op: 'SUB', arg: 1, label: 'SUB -1', hint: 'Step down 1' },
      { id: 'er-3', op: 'ADD', arg: 2, label: 'ADD +2', hint: 'Step up 2' },
    ],
    incomingEpochs: [
      {
        id: 'inc-replay',
        label: 'Epoch #3',
        ticket: 3,
        shouldAccept: false,
        reason: 'Epoch #3 is older than watermark #5 — replay attacks must be blocked!',
      },
    ],
    solutionHint: 'ADD +9 safely clamps at +7, then SUB -1 lands exactly on 6. Block Epoch #3.',
  },
  {
    id: 'exp-reset',
    tier: 'explorer',
    tierLabel: 'Explorer',
    title: 'Fresh Load (LDI)',
    ageHint: 'Ages 9–14',
    prompt: 'You start at a noisy value of -5. Use LDI to load a clean number, then reach 4.',
    startValue: -5,
    targetValue: 4,
    slots: 3,
    ban3Enabled: true,
    railLimit: 7,
    watermark: 6,
    palette: [
      { id: 'ex-1', op: 'LDI', arg: 3, label: 'LDI 3', hint: 'Reset register to 3' },
      { id: 'ex-2', op: 'MUL', arg: 2, label: 'MUL ×2', hint: 'Double register' },
      { id: 'ex-3', op: 'SUB', arg: 2, label: 'SUB -2', hint: 'Subtract 2' },
      { id: 'ex-4', op: 'ADD', arg: 1, label: 'ADD +1', hint: 'Add 1' },
    ],
    incomingEpochs: [],
    solutionHint: 'LDI 3 (=3), MUL ×2 (=6), SUB -2 (=4).',
  },
  {
    id: 'arch-ban3-floor',
    tier: 'architect',
    tierLabel: 'Architect',
    title: 'Negative Rail Clamp',
    ageHint: 'Teens & Adults',
    prompt: 'Reach -5 under a strict BAN3 ±7 ceiling and screen both incoming epoch packets.',
    startValue: 3,
    targetValue: -5,
    slots: 3,
    ban3Enabled: true,
    railLimit: 7,
    watermark: 10,
    palette: [
      { id: 'ab-1', op: 'SUB', arg: 12, label: 'SUB -12', hint: 'Clamps at -7 floor' },
      { id: 'ab-2', op: 'ADD', arg: 4, label: 'ADD +4', hint: 'Add 4' },
      { id: 'ab-3', op: 'SUB', arg: 2, label: 'SUB -2', hint: 'Subtract 2' },
      { id: 'ab-4', op: 'LDI', arg: -1, label: 'LDI -1', hint: 'Load -1' },
    ],
    incomingEpochs: [
      {
        id: 'inc-10',
        label: 'Epoch #10',
        ticket: 10,
        shouldAccept: false,
        reason: 'Equal to watermark #10 — stale duplicate must be denied (zero mutation).',
      },
      {
        id: 'inc-11',
        label: 'Epoch #11',
        ticket: 11,
        shouldAccept: true,
        reason: 'Strictly greater than watermark #10 — fresh epoch advances cleanly.',
      },
    ],
    solutionHint: 'SUB -12 clamps to -7, ADD +4 gives -3, SUB -2 lands on -5. Block #10, accept #11.',
  },
  {
    id: 'arch-exact-clamp',
    tier: 'architect',
    tierLabel: 'Architect',
    title: 'Zero-Wrap Boundary',
    ageHint: 'Teens & Adults',
    prompt: 'Hit exactly 2 using an explicit BAN3 ±4 clamp gate midway through the pipeline.',
    startValue: 1,
    targetValue: 2,
    slots: 3,
    ban3Enabled: true,
    railLimit: 7,
    watermark: 18,
    palette: [
      { id: 'ae-1', op: 'ADD', arg: 6, label: 'ADD +6', hint: 'Jump to +7' },
      { id: 'ae-2', op: 'BAN3', arg: 4, label: 'BAN3 ±4', hint: 'Clamp range to [-4, +4]' },
      { id: 'ae-3', op: 'SUB', arg: 2, label: 'SUB -2', hint: 'Subtract 2' },
      { id: 'ae-4', op: 'MUL', arg: 2, label: 'MUL ×2', hint: 'Double value' },
    ],
    incomingEpochs: [
      {
        id: 'inc-19',
        label: 'Epoch #19',
        ticket: 19,
        shouldAccept: true,
        reason: 'Fresh epoch (#19 > #18) is safe to admit.',
      },
      {
        id: 'inc-14',
        label: 'Epoch #14',
        ticket: 14,
        shouldAccept: false,
        reason: 'Delayed packet (#14 < #18) fails closed with zero state mutation.',
      },
    ],
    solutionHint: 'ADD +6 (=7), BAN3 ±4 (clamps to 4), SUB -2 (=2). Accept #19, block #14.',
  },
];

export function createEmptyCqnlSave(): CqnlSaveState {
  return {
    completedIds: {},
    bestMovesByLevel: {},
    totalRuns: 0,
  };
}

export function loadCqnlSave(): CqnlSaveState {
  if (typeof window === 'undefined') return createEmptyCqnlSave();
  try {
    const raw = window.localStorage.getItem(CQNL_STORAGE_KEY);
    if (!raw) return createEmptyCqnlSave();
    const parsed = JSON.parse(raw) as Partial<CqnlSaveState>;
    return {
      completedIds: parsed.completedIds && typeof parsed.completedIds === 'object' ? parsed.completedIds : {},
      bestMovesByLevel:
        parsed.bestMovesByLevel && typeof parsed.bestMovesByLevel === 'object'
          ? parsed.bestMovesByLevel
          : {},
      totalRuns: typeof parsed.totalRuns === 'number' && Number.isFinite(parsed.totalRuns) ? parsed.totalRuns : 0,
    };
  } catch {
    return createEmptyCqnlSave();
  }
}

export function persistCqnlSave(save: CqnlSaveState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CQNL_STORAGE_KEY, JSON.stringify(save));
  } catch {
    // Ignore storage quota errors
  }
}
