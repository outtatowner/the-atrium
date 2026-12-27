import { GameStats, MoveResult, PuzzleDefinition, PuzzleSaveState } from './types';

export const STORAGE_KEY = 'covalent_game_saves_v1';
export const BASE_POINTS = 10;
export const AUTOFILL_POINTS_PER_FACET = 5;
export const MISMATCH_PENALTY = 5;
export const COMPLETION_BONUS = 1000;
export const MAX_STREAK_BONUS = 15;

export function createEmptySaveState(): PuzzleSaveState {
  return {
    aligned: {},
    score: 0,
    streak: 0,
    bestStreak: 0,
    hits: 0,
    misses: 0,
    elapsedSec: 0,
    completed: false,
  };
}

export function resetRunPreservingBest(prev: PuzzleSaveState): PuzzleSaveState {
  return {
    aligned: {},
    score: 0,
    streak: 0,
    bestStreak: 0,
    hits: 0,
    misses: 0,
    elapsedSec: 0,
    completed: false,
    bestScore: prev.bestScore,
    bestTimeSec: prev.bestTimeSec,
    bestAccuracy: prev.bestAccuracy,
  };
}

export function computeStats(puzzle: PuzzleDefinition, save: PuzzleSaveState): GameStats {
  const remainingByColor: Record<number, number> = {};
  const totalByColor: Record<number, number> = {};
  let alignedCount = 0;

  for (let i = 1; i <= 8; i++) {
    remainingByColor[i] = 0;
    totalByColor[i] = 0;
  }

  const facets = puzzle.facets;
  for (let i = 0; i < facets.length; i++) {
    const f = facets[i];
    totalByColor[f.colorId] = (totalByColor[f.colorId] || 0) + 1;
    if (save.aligned[f.id]) {
      alignedCount++;
    } else {
      remainingByColor[f.colorId] = (remainingByColor[f.colorId] || 0) + 1;
    }
  }

  const totalCount = facets.length;
  const percent = totalCount > 0 ? Math.round((alignedCount / totalCount) * 100) : 0;
  const attempts = save.hits + save.misses;
  const accuracy = attempts > 0 ? Math.round((save.hits / attempts) * 100) : 100;
  const isComplete = totalCount > 0 && alignedCount >= totalCount;

  return {
    alignedCount,
    totalCount,
    percent,
    remainingByColor,
    totalByColor,
    accuracy,
    isComplete,
  };
}

export function applyFacetMove(
  puzzle: PuzzleDefinition,
  save: PuzzleSaveState,
  facetId: string,
  selectedColorId: number
): MoveResult {
  const facet = puzzle.facets.find((f) => f.id === facetId);
  if (!facet || save.aligned[facetId]) {
    return {
      kind: 'already-aligned',
      nextState: save,
      justCompleted: false,
      targetColorId: facet?.colorId ?? selectedColorId,
      pointsDelta: 0,
      channelCleared: false,
    };
  }

  if (facet.colorId !== selectedColorId) {
    const nextScore = Math.max(0, save.score - MISMATCH_PENALTY);
    return {
      kind: 'mismatch',
      nextState: {
        ...save,
        score: nextScore,
        streak: 0,
        misses: save.misses + 1,
      },
      justCompleted: false,
      targetColorId: facet.colorId,
      pointsDelta: nextScore - save.score,
      channelCleared: false,
    };
  }

  const nextStreak = save.streak + 1;
  const streakBonus = Math.min(MAX_STREAK_BONUS, Math.floor(nextStreak / 3) * 3);
  const nextAligned: Record<string, true> = { ...save.aligned, [facetId]: true };

  let alignedCount = 0;
  let remainingInChannel = 0;
  for (let i = 0; i < puzzle.facets.length; i++) {
    const f = puzzle.facets[i];
    if (nextAligned[f.id]) {
      alignedCount++;
    } else if (f.colorId === selectedColorId) {
      remainingInChannel++;
    }
  }

  const justCompleted = !save.completed && alignedCount === puzzle.facets.length;
  const pointsDelta = BASE_POINTS + streakBonus + (justCompleted ? COMPLETION_BONUS : 0);
  const nextScore = save.score + pointsDelta;
  const nextHits = save.hits + 1;
  const nextAttempts = nextHits + save.misses;
  const nextAccuracy = Math.round((nextHits / nextAttempts) * 100);

  const nextState: PuzzleSaveState = {
    ...save,
    aligned: nextAligned,
    score: nextScore,
    streak: nextStreak,
    bestStreak: Math.max(save.bestStreak, nextStreak),
    hits: nextHits,
    completed: save.completed || justCompleted,
    bestScore: justCompleted ? Math.max(save.bestScore ?? 0, nextScore) : save.bestScore,
    bestTimeSec: justCompleted
      ? save.bestTimeSec === undefined
        ? save.elapsedSec
        : Math.min(save.bestTimeSec, save.elapsedSec)
      : save.bestTimeSec,
    bestAccuracy: justCompleted
      ? Math.max(save.bestAccuracy ?? 0, nextAccuracy)
      : save.bestAccuracy,
  };

  return {
    kind: 'matched',
    nextState,
    justCompleted,
    targetColorId: facet.colorId,
    pointsDelta,
    channelCleared: remainingInChannel === 0,
  };
}

export function applyAutofillChannel(
  puzzle: PuzzleDefinition,
  save: PuzzleSaveState,
  colorId: number
): { nextState: PuzzleSaveState; filledIds: string[]; justCompleted: boolean } {
  const filledIds: string[] = [];
  const nextAligned: Record<string, true> = { ...save.aligned };

  for (let i = 0; i < puzzle.facets.length; i++) {
    const f = puzzle.facets[i];
    if (f.colorId === colorId && !nextAligned[f.id]) {
      nextAligned[f.id] = true;
      filledIds.push(f.id);
    }
  }

  if (filledIds.length === 0) {
    return { nextState: save, filledIds: [], justCompleted: false };
  }

  const alignedCount = Object.keys(nextAligned).length;
  const justCompleted = !save.completed && alignedCount >= puzzle.facets.length;
  const gained = filledIds.length * AUTOFILL_POINTS_PER_FACET + (justCompleted ? COMPLETION_BONUS : 0);
  const nextScore = save.score + gained;
  const nextHits = save.hits + filledIds.length;
  const attempts = nextHits + save.misses;
  const accuracy = attempts > 0 ? Math.round((nextHits / attempts) * 100) : 100;

  return {
    filledIds,
    justCompleted,
    nextState: {
      ...save,
      aligned: nextAligned,
      score: nextScore,
      hits: nextHits,
      completed: save.completed || justCompleted,
      bestScore: justCompleted ? Math.max(save.bestScore ?? 0, nextScore) : save.bestScore,
      bestTimeSec: justCompleted
        ? save.bestTimeSec === undefined
          ? save.elapsedSec
          : Math.min(save.bestTimeSec, save.elapsedSec)
        : save.bestTimeSec,
      bestAccuracy: justCompleted ? Math.max(save.bestAccuracy ?? 0, accuracy) : save.bestAccuracy,
    },
  };
}

export function findNextIncompleteColor(
  remainingByColor: Record<number, number>,
  currentColorId: number
): number | null {
  for (let offset = 1; offset <= 8; offset++) {
    const candidate = ((currentColorId - 1 + offset) % 8) + 1;
    if ((remainingByColor[candidate] || 0) > 0) {
      return candidate;
    }
  }
  return null;
}

export function formatTime(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function loadAllSaves(): Record<string, PuzzleSaveState> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return {};

    const out: Record<string, PuzzleSaveState> = {};
    for (const [id, val] of Object.entries(parsed)) {
      if (val && typeof val === 'object') {
        const v = val as Partial<PuzzleSaveState>;
        out[id] = {
          aligned: v.aligned && typeof v.aligned === 'object' ? v.aligned : {},
          score: typeof v.score === 'number' && Number.isFinite(v.score) ? v.score : 0,
          streak: typeof v.streak === 'number' && Number.isFinite(v.streak) ? v.streak : 0,
          bestStreak:
            typeof v.bestStreak === 'number' && Number.isFinite(v.bestStreak) ? v.bestStreak : 0,
          hits: typeof v.hits === 'number' && Number.isFinite(v.hits) ? v.hits : 0,
          misses: typeof v.misses === 'number' && Number.isFinite(v.misses) ? v.misses : 0,
          elapsedSec:
            typeof v.elapsedSec === 'number' && Number.isFinite(v.elapsedSec) ? v.elapsedSec : 0,
          completed: Boolean(v.completed),
          bestScore: typeof v.bestScore === 'number' ? v.bestScore : undefined,
          bestTimeSec: typeof v.bestTimeSec === 'number' ? v.bestTimeSec : undefined,
          bestAccuracy: typeof v.bestAccuracy === 'number' ? v.bestAccuracy : undefined,
        };
      }
    }
    return out;
  } catch {
    return {};
  }
}

export function persistAllSaves(saves: Record<string, PuzzleSaveState>): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(saves));
  } catch {
    // Ignore storage quota errors
  }
}
