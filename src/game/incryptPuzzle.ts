import { TierId } from './cqnlPuzzle';

export interface RelayFrame {
  id: 'north' | 'east' | 'south' | 'west';
  label: string;
  symbols: string[];
  epoch: number;
  selfCertified: boolean;
  /** True if this relay frame should be accepted as honest */
  isHonest: boolean;
  /** Plain-English explanation shown after submitting or revealing hint */
  note: string;
}

export interface QuorumLevel {
  id: string;
  tier: TierId;
  tierLabel: string;
  title: string;
  ageHint: string;
  prompt: string;
  canonicalSymbols: string[];
  expectedEpoch: number;
  minQuorum: number;
  symbolPalette: string[];
  relays: RelayFrame[];
  hint: string;
}

export interface QuorumEvaluation {
  expectedSeal: string;
  relaySeals: Record<string, string>;
  acceptedCount: number;
  honestAccepted: number;
  allCorrect: boolean;
  quorumReached: boolean;
  won: boolean;
  verdicts: Record<string, { chosen: 'accept' | 'reject' | null; correct: boolean; sealMatches: boolean }>;
  feedback: string;
}

export interface IncryptSaveState {
  completedIds: Record<string, true>;
  totalVerified: number;
}

export const INCRYPT_STORAGE_KEY = 'atrium_incrypt_quorum_seal_v1';

/**
 * Deterministic 32-bit FNV-1a seal (educational mirror of Incrypt Lab's wire fingerprint).
 */
export function computeEnvelopeSeal(symbols: string[], epoch: number): string {
  const text = `${symbols.join('|')}#E${epoch}`;
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return `0x${(hash >>> 0).toString(16).toUpperCase().padStart(8, '0')}`;
}

export function evaluateQuorumLevel(
  level: QuorumLevel,
  decisions: Record<string, 'accept' | 'reject'>
): QuorumEvaluation {
  const expectedSeal = computeEnvelopeSeal(level.canonicalSymbols, level.expectedEpoch);
  const relaySeals: Record<string, string> = {};
  const verdicts: QuorumEvaluation['verdicts'] = {};

  let acceptedCount = 0;
  let honestAccepted = 0;
  let allDecided = true;
  let allCorrect = true;
  let firstMistake = '';

  for (const relay of level.relays) {
    const seal = computeEnvelopeSeal(relay.symbols, relay.epoch);
    relaySeals[relay.id] = seal;
    const sealMatches = seal === expectedSeal && !relay.selfCertified;
    const chosen = decisions[relay.id] ?? null;

    if (!chosen) {
      allDecided = false;
      allCorrect = false;
      verdicts[relay.id] = { chosen: null, correct: false, sealMatches };
      continue;
    }

    if (chosen === 'accept') {
      acceptedCount++;
      if (relay.isHonest) honestAccepted++;
    }

    const expectedChoice = relay.isHonest ? 'accept' : 'reject';
    const correct = chosen === expectedChoice;
    if (!correct) {
      allCorrect = false;
      if (!firstMistake) {
        firstMistake = relay.note;
      }
    }
    verdicts[relay.id] = { chosen, correct, sealMatches };
  }

  const quorumReached = acceptedCount >= level.minQuorum;
  const won = allDecided && allCorrect;

  let feedback = 'Check each witness envelope against the target seal and choose Trust or Block.';
  if (won) {
    feedback =
      honestAccepted >= level.minQuorum
        ? `SEAL LOCKED — Quorum ${honestAccepted}/4 verified and every faulty witness blocked (self_certified = 0).`
        : `FAIL-CLOSED PASS — Only ${honestAccepted}/4 honest witnesses survived, so blocking delivery was the safe call!`;
  } else if (!allDecided) {
    const remaining = level.relays.filter((r) => !decisions[r.id]).length;
    feedback = `Mark ${remaining} remaining witness${remaining === 1 ? '' : 'es'} before locking the seal.`;
  } else if (!allCorrect) {
    feedback = `DENY — ${firstMistake}`;
  }

  return {
    expectedSeal,
    relaySeals,
    acceptedCount,
    honestAccepted,
    allCorrect,
    quorumReached,
    won,
    verdicts,
    feedback,
  };
}

export const INCRYPT_LEVELS: QuorumLevel[] = [
  {
    id: 'sprout-star',
    tier: 'sprout',
    tierLabel: 'Sprout',
    title: 'Spot the Changed Shape',
    ageHint: 'Ages 4–7',
    prompt: 'Four friendly messengers carry the star note. Three match the seal — one got bumped!',
    canonicalSymbols: ['SUN', 'LEAF', 'WAVE'],
    expectedEpoch: 1,
    minQuorum: 3,
    symbolPalette: ['SUN', 'LEAF', 'WAVE', 'STAR', 'MOON'],
    relays: [
      {
        id: 'north',
        label: 'North',
        symbols: ['SUN', 'LEAF', 'WAVE'],
        epoch: 1,
        selfCertified: false,
        isHonest: true,
        note: 'Exact match with the target seal.',
      },
      {
        id: 'east',
        label: 'East',
        symbols: ['SUN', 'STAR', 'WAVE'],
        epoch: 1,
        selfCertified: false,
        isHonest: false,
        note: 'East carries STAR instead of LEAF — its fingerprint seal completely changed!',
      },
      {
        id: 'south',
        label: 'South',
        symbols: ['SUN', 'LEAF', 'WAVE'],
        epoch: 1,
        selfCertified: false,
        isHonest: true,
        note: 'Exact match with the target seal.',
      },
      {
        id: 'west',
        label: 'West',
        symbols: ['SUN', 'LEAF', 'WAVE'],
        epoch: 1,
        selfCertified: false,
        isHonest: true,
        note: 'Exact match with the target seal.',
      },
    ],
    hint: 'Compare East’s middle word and fingerprint code against the gold expected seal at the top.',
  },
  {
    id: 'sprout-echo',
    tier: 'sprout',
    tierLabel: 'Sprout',
    title: 'The Sneaky Copy',
    ageHint: 'Ages 5–8',
    prompt: 'Everyone brought the right words, but one messenger brought an OLD envelope number!',
    canonicalSymbols: ['MOON', 'BIRD', 'BELL'],
    expectedEpoch: 3,
    minQuorum: 3,
    symbolPalette: ['MOON', 'BIRD', 'BELL', 'FISH'],
    relays: [
      {
        id: 'north',
        label: 'North',
        symbols: ['MOON', 'BIRD', 'BELL'],
        epoch: 3,
        selfCertified: false,
        isHonest: true,
        note: 'Matches message and Epoch #3.',
      },
      {
        id: 'east',
        label: 'East',
        symbols: ['MOON', 'BIRD', 'BELL'],
        epoch: 3,
        selfCertified: false,
        isHonest: true,
        note: 'Matches message and Epoch #3.',
      },
      {
        id: 'south',
        label: 'South',
        symbols: ['MOON', 'BIRD', 'BELL'],
        epoch: 2,
        selfCertified: false,
        isHonest: false,
        note: 'South replayed old Epoch #2 instead of #3 — notice the seal changed completely!',
      },
      {
        id: 'west',
        label: 'West',
        symbols: ['MOON', 'BIRD', 'BELL'],
        epoch: 3,
        selfCertified: false,
        isHonest: true,
        note: 'Matches message and Epoch #3.',
      },
    ],
    hint: 'Even when the words look identical, an older Epoch number means it is a replay.',
  },
  {
    id: 'exp-self-cert',
    tier: 'explorer',
    tierLabel: 'Explorer',
    title: 'No Self-Signing',
    ageHint: 'Ages 8–13',
    prompt: 'One node tried to sign its own permission slip (self_certified = 1). Block it!',
    canonicalSymbols: ['KEY', 'MAP', 'SEAL'],
    expectedEpoch: 5,
    minQuorum: 3,
    symbolPalette: ['KEY', 'MAP', 'SEAL', 'LOCK'],
    relays: [
      {
        id: 'north',
        label: 'North',
        symbols: ['KEY', 'MAP', 'SEAL'],
        epoch: 5,
        selfCertified: true,
        isHonest: false,
        note: 'Even though North’s fingerprint matches, it marked itself certified (self_certified = 1). Honest rules forbid that!',
      },
      {
        id: 'east',
        label: 'East',
        symbols: ['KEY', 'MAP', 'SEAL'],
        epoch: 5,
        selfCertified: false,
        isHonest: true,
        note: 'Clean message, fresh epoch, and zero self-certification.',
      },
      {
        id: 'south',
        label: 'South',
        symbols: ['KEY', 'MAP', 'SEAL'],
        epoch: 5,
        selfCertified: false,
        isHonest: true,
        note: 'Clean message, fresh epoch, and zero self-certification.',
      },
      {
        id: 'west',
        label: 'West',
        symbols: ['KEY', 'MAP', 'SEAL'],
        epoch: 5,
        selfCertified: false,
        isHonest: true,
        note: 'Clean message, fresh epoch, and zero self-certification.',
      },
    ],
    hint: 'Look closely at the badge inside North’s card: self_certified must always be 0.',
  },
  {
    id: 'exp-fail-closed',
    tier: 'explorer',
    tierLabel: 'Explorer',
    title: 'Broken Quorum (Fail Closed)',
    ageHint: 'Ages 9–14',
    prompt: 'Two witnesses are corrupted, so fewer than 3 honest nodes remain. Block the bad ones anyway!',
    canonicalSymbols: ['FIRE', 'GOLD', 'RING'],
    expectedEpoch: 7,
    minQuorum: 3,
    symbolPalette: ['FIRE', 'GOLD', 'RING', 'DARK'],
    relays: [
      {
        id: 'north',
        label: 'North',
        symbols: ['FIRE', 'GOLD', 'RING'],
        epoch: 7,
        selfCertified: false,
        isHonest: true,
        note: 'Honest witness.',
      },
      {
        id: 'east',
        label: 'East',
        symbols: ['FIRE', 'DARK', 'RING'],
        epoch: 7,
        selfCertified: false,
        isHonest: false,
        note: 'East swapped GOLD for DARK — its seal does not match.',
      },
      {
        id: 'south',
        label: 'South',
        symbols: ['FIRE', 'GOLD', 'RING'],
        epoch: 7,
        selfCertified: false,
        isHonest: true,
        note: 'Honest witness.',
      },
      {
        id: 'west',
        label: 'West',
        symbols: ['FIRE', 'GOLD', 'RING'],
        epoch: 4,
        selfCertified: false,
        isHonest: false,
        note: 'West replayed stale Epoch #4 — block it even if it breaks the 3/4 quorum!',
      },
    ],
    hint: 'Never trust a bad relay just to reach 3/4. Trust North & South, block East & West.',
  },
  {
    id: 'arch-hex-flip',
    tier: 'architect',
    tierLabel: 'Architect',
    title: 'Single-Bit Wire Audit',
    ageHint: 'Teens & Adults',
    prompt: 'Audit real 16-bit wire payloads against the FNV-1a seal and spot the subtle 1-character flip.',
    canonicalSymbols: ['0x4A', '0x1F', '0xC8'],
    expectedEpoch: 12,
    minQuorum: 3,
    symbolPalette: ['0x4A', '0x1F', '0xC8', '0xC9', '0x4B'],
    relays: [
      {
        id: 'north',
        label: 'North',
        symbols: ['0x4A', '0x1F', '0xC8'],
        epoch: 12,
        selfCertified: false,
        isHonest: true,
        note: 'Verified digest match and clean epoch.',
      },
      {
        id: 'east',
        label: 'East',
        symbols: ['0x4A', '0x1F', '0xC8'],
        epoch: 12,
        selfCertified: false,
        isHonest: true,
        note: 'Verified digest match and clean epoch.',
      },
      {
        id: 'south',
        label: 'South',
        symbols: ['0x4A', '0x1F', '0xC8'],
        epoch: 12,
        selfCertified: false,
        isHonest: true,
        note: 'Verified digest match and clean epoch.',
      },
      {
        id: 'west',
        label: 'West',
        symbols: ['0x4A', '0x1F', '0xC9'],
        epoch: 12,
        selfCertified: false,
        isHonest: false,
        note: 'One single bit flipped (0xC8 → 0xC9), avalanche-changing the entire 32-bit seal.',
      },
    ],
    hint: 'Compare the last byte of West (0xC9 vs 0xC8) and watch how wildly the seal differs.',
  },
  {
    id: 'arch-triple-threat',
    tier: 'architect',
    tierLabel: 'Architect',
    title: 'Mixed Faults',
    ageHint: 'Teens & Adults',
    prompt: 'Separate clean consensus from a stale replay and a self-certified echo.',
    canonicalSymbols: ['0x51', '0xE1', '0x60'],
    expectedEpoch: 24,
    minQuorum: 3,
    symbolPalette: ['0x51', '0xE1', '0x60', '0x61', '0xE0'],
    relays: [
      {
        id: 'north',
        label: 'North',
        symbols: ['0x51', '0xE1', '0x60'],
        epoch: 23,
        selfCertified: false,
        isHonest: false,
        note: 'North carried stale Epoch #23 — one step behind expected #24.',
      },
      {
        id: 'east',
        label: 'East',
        symbols: ['0x51', '0xE1', '0x60'],
        epoch: 24,
        selfCertified: true,
        isHonest: false,
        note: 'East claimed self_certified = 1, violating the no-self-certification invariant.',
      },
      {
        id: 'south',
        label: 'South',
        symbols: ['0x51', '0xE1', '0x60'],
        epoch: 24,
        selfCertified: false,
        isHonest: true,
        note: 'Clean digest, fresh epoch, honest witness.',
      },
      {
        id: 'west',
        label: 'West',
        symbols: ['0x51', '0xE1', '0x60'],
        epoch: 24,
        selfCertified: false,
        isHonest: true,
        note: 'Clean digest, fresh epoch, honest witness.',
      },
    ],
    hint: 'Only South and West pass all three checks: seal match, Epoch #24, and self_certified = 0.',
  },
];

export function createEmptyIncryptSave(): IncryptSaveState {
  return {
    completedIds: {},
    totalVerified: 0,
  };
}

export function loadIncryptSave(): IncryptSaveState {
  if (typeof window === 'undefined') return createEmptyIncryptSave();
  try {
    const raw = window.localStorage.getItem(INCRYPT_STORAGE_KEY);
    if (!raw) return createEmptyIncryptSave();
    const parsed = JSON.parse(raw) as Partial<IncryptSaveState>;
    return {
      completedIds: parsed.completedIds && typeof parsed.completedIds === 'object' ? parsed.completedIds : {},
      totalVerified:
        typeof parsed.totalVerified === 'number' && Number.isFinite(parsed.totalVerified)
          ? parsed.totalVerified
          : 0,
    };
  } catch {
    return createEmptyIncryptSave();
  }
}

export function persistIncryptSave(save: IncryptSaveState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(INCRYPT_STORAGE_KEY, JSON.stringify(save));
  } catch {
    // Ignore storage quota errors
  }
}
