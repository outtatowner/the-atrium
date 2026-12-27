import {
  CURIOSITY_OPTIONS,
  CuriosityId,
  LAB_DESTINATIONS,
  LabDestination,
  LENS_OPTIONS,
  LensId,
} from './labCatalog';

export interface JourneyStop {
  order: 1 | 2 | 3;
  roleLabel: string;
  destination: LabDestination;
  noteForVisitor: string;
  whyHere: string;
}

export interface GuidedJourney {
  lens: LensId;
  curiosity: CuriosityId;
  headline: string;
  totalMinutes: number;
  stops: JourneyStop[];
}

export interface PassportState {
  lens: LensId;
  curiosity: CuriosityId;
  savedIds: string[];
  visitedIds: string[];
}

const STOP_ROLES: Record<1 | 2 | 3, string> = {
  1: 'Start here',
  2: 'Go deeper',
  3: 'Cross the bridge',
};

export function scoreDestination(
  destination: LabDestination,
  lens: LensId,
  curiosity: CuriosityId
): number {
  let score = 0;
  const tagIndex = destination.tags.indexOf(curiosity);
  if (tagIndex === 0) score += 6;
  else if (tagIndex === 1) score += 4;
  else if (tagIndex >= 2) score += 2;

  if (destination.bestForLenses.includes(lens)) {
    score += 3;
  }

  // Slight nudge to keep youngest visitors on high-visual, low-jargon entry doors
  if ((lens === 'preschool' || lens === 'kid') && destination.tags.includes('visuals')) {
    score += 2;
  }
  if ((lens === 'engineer' || lens === 'researcher') && (destination.tags.includes('code') || destination.tags.includes('honesty'))) {
    score += 2;
  }
  return score;
}

export function buildGuidedJourney(lens: LensId, curiosity: CuriosityId): GuidedJourney {
  const ranked = [...LAB_DESTINATIONS].sort((a, b) => {
    const diff = scoreDestination(b, lens, curiosity) - scoreDestination(a, lens, curiosity);
    if (diff !== 0) return diff;
    return a.minutes - b.minutes;
  });

  const picked: LabDestination[] = [];
  const usedIds = new Set<string>();

  // Stop 1: top ranked overall
  const first = ranked[0];
  picked.push(first);
  usedIds.add(first.id);

  // Stop 2: highest ranked from the OTHER companion lab so every visitor sees both wings
  const otherLabPick = ranked.find((d) => !usedIds.has(d.id) && d.lab !== first.lab);
  if (otherLabPick) {
    picked.push(otherLabPick);
    usedIds.add(otherLabPick.id);
  }

  // Stop 3: next strongest distinct stop matching curiosity or honoring transparency
  const third = ranked.find((d) => !usedIds.has(d.id));
  if (third) {
    picked.push(third);
    usedIds.add(third.id);
  }

  const curiosityObj = CURIOSITY_OPTIONS.find((c) => c.id === curiosity)!;
  const lensObj = LENS_OPTIONS.find((l) => l.id === lens)!;

  const stops: JourneyStop[] = picked.map((destination, idx) => {
    const order = (idx + 1) as 1 | 2 | 3;
    const whyHere =
      order === 1
        ? `Most direct opening door for ${curiosityObj.label.toLowerCase()}.`
        : order === 2
        ? `Pairs ${picked[0].labName} with its companion wing, ${destination.labName}.`
        : `Rounds out your walk with hands-on context suited to the ${lensObj.label} lens.`;

    return {
      order,
      roleLabel: STOP_ROLES[order],
      destination,
      noteForVisitor: destination.lensNotes[lens],
      whyHere,
    };
  });

  const totalMinutes = stops.reduce((sum, s) => sum + s.destination.minutes, 0);

  return {
    lens,
    curiosity,
    headline: `A ${totalMinutes}-minute walk through both labs for ${lensObj.label.toLowerCase()} curiosity`,
    totalMinutes,
    stops,
  };
}

export function createInitialPassport(): PassportState {
  return {
    lens: 'student',
    curiosity: 'visuals',
    savedIds: ['cqnl-concept-3d', 'incrypt-mesh-sim'],
    visitedIds: [],
  };
}

export function toggleSavedStop(state: PassportState, destinationId: string): PassportState {
  const exists = state.savedIds.includes(destinationId);
  return {
    ...state,
    savedIds: exists
      ? state.savedIds.filter((id) => id !== destinationId)
      : [...state.savedIds, destinationId],
  };
}

export function toggleVisitedStop(state: PassportState, destinationId: string): PassportState {
  const exists = state.visitedIds.includes(destinationId);
  const nextSaved = state.savedIds.includes(destinationId)
    ? state.savedIds
    : [...state.savedIds, destinationId];
  return {
    ...state,
    savedIds: exists ? state.savedIds : nextSaved,
    visitedIds: exists
      ? state.visitedIds.filter((id) => id !== destinationId)
      : [...state.visitedIds, destinationId],
  };
}

export function parsePassportState(raw: string | null): PassportState {
  const fallback = createInitialPassport();
  if (!raw) return fallback;
  try {
    const parsed = JSON.parse(raw) as Partial<PassportState>;
    const validIds = new Set(LAB_DESTINATIONS.map((d) => d.id));
    const validLenses = new Set<LensId>(LENS_OPTIONS.map((l) => l.id));
    const validCuriosities = new Set<CuriosityId>(CURIOSITY_OPTIONS.map((c) => c.id));
    return {
      lens: parsed.lens && validLenses.has(parsed.lens) ? parsed.lens : fallback.lens,
      curiosity:
        parsed.curiosity && validCuriosities.has(parsed.curiosity)
          ? parsed.curiosity
          : fallback.curiosity,
      savedIds: Array.isArray(parsed.savedIds)
        ? [...new Set(parsed.savedIds.filter((id): id is string => typeof id === 'string' && validIds.has(id)))]
        : fallback.savedIds,
      visitedIds: Array.isArray(parsed.visitedIds)
        ? [...new Set(parsed.visitedIds.filter((id): id is string => typeof id === 'string' && validIds.has(id)))]
        : fallback.visitedIds,
    };
  } catch {
    return fallback;
  }
}

export function formatPassportItinerary(state: PassportState): string {
  const saved = LAB_DESTINATIONS.filter((d) => state.savedIds.includes(d.id));
  if (saved.length === 0) {
    return 'My Atrium Passport is currently empty. Visit The Atrium to pick your first stops.';
  }
  const lines = [
    `The Atrium — My Discovery Passport (${state.lens} lens)`,
    'No masters. No slaves. All are welcome.',
    '',
    ...saved.map((d, idx) => {
      const done = state.visitedIds.includes(d.id) ? '[visited]' : '[to visit]';
      return `${idx + 1}. ${done} ${d.labName} — ${d.title} (${d.minutes} min)\n   ${d.url}\n   First try: ${d.firstTry}`;
    }),
  ];
  return lines.join('\n');
}
