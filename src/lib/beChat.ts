import {
  BE100_GLYPH,
  Be100CaretakerState,
  Be100Locale,
  POLYGLOT_ROM,
  q16Hex,
} from './be100Caretaker';
import {
  ATRIUM_ATOMIC_LANES,
  CovalentCaretakerEngineState,
  GuideTarget,
  MAZUR_POWER_WORK,
  a01uLabel,
  q16ToHex,
  quadbitFoldAnd,
  quadbitFoldOr,
  quadbitGet,
  recommendNextAtriumStop,
} from './covalentCqnlEngine';
import { LAB_DESTINATIONS, LENS_OPTIONS, LensId } from './labCatalog';

export type BeChatRole = 'user' | 'be';
export type BeChatSource = 'wayfinder_live' | 'be_kernel_local';

export interface BeChatStop {
  destinationId: string;
  reason: string;
  firstStep: string;
}

export interface BeChatAction {
  label: string;
  target: GuideTarget;
}

export interface BeChatStamp {
  tick: number;
  zone: string;
  cci: number;
  par: number;
  xqr: number;
  hashHex: string;
  mazur: 'WORK' | 'IDLE';
  foldOr: string;
  foldAnd: string;
}

export interface BeChatMessage {
  id: string;
  role: BeChatRole;
  text: string;
  greeting?: string;
  recommendedStops?: BeChatStop[];
  followUpQuestion?: string;
  suggestedAction?: BeChatAction;
  source?: BeChatSource;
  stamp?: BeChatStamp;
  lens: LensId;
  locale: Be100Locale;
  timestamp: string;
}

export interface BeWayfinderContextPayload {
  zone: string;
  tick: number;
  seq: number;
  regime: string;
  mazurMode: 'WORK' | 'IDLE';
  visitedZones: number;
  totalZones: number;
  cci: number;
  par: number;
  xqr: number;
  maskedCount: number;
  activeAction: string;
  foldOr: string;
  foldAnd: string;
  hashHex: string;
  locale: Be100Locale;
  savedCount: number;
  lastEvent: string;
}

export interface BeWayfinderHistoryItem {
  role: 'user' | 'assistant';
  text: string;
}

export const BE_CHAT_STARTER_PROMPTS: readonly string[] = [
  'I am new here — what should I look at first in The Atrium?',
  'Show me your current kernel state and honesty boundaries.',
  'I am skeptical of AI science claims. Show me your open flaws.',
  'I am an artist wondering why exact math matters to my work.',
  'Suggest a 15-minute walk covering CQNL Lab and Incrypt Lab.',
];

export const BE_CHAT_MAX_MESSAGES = 40;

const VALID_DEST_IDS = new Set(LAB_DESTINATIONS.map((d) => d.id));

export function buildBeChatStamp(
  beState: Be100CaretakerState,
  engineState: CovalentCaretakerEngineState
): BeChatStamp {
  return {
    tick: beState.tick,
    zone: engineState.currentZone,
    cci: beState.metrics.cci,
    par: beState.metrics.par,
    xqr: beState.metrics.xqr,
    hashHex: q16ToHex(engineState.stateHash),
    mazur: engineState.mazur.powerMode === MAZUR_POWER_WORK ? 'WORK' : 'IDLE',
    foldOr: a01uLabel(quadbitFoldOr(engineState.atomicWord, 12)),
    foldAnd: a01uLabel(quadbitFoldAnd(engineState.atomicWord, 12)),
  };
}

export function buildBeWayfinderContext(
  beState: Be100CaretakerState,
  engineState: CovalentCaretakerEngineState,
  savedIds: string[]
): BeWayfinderContextPayload {
  const visitedZones = ATRIUM_ATOMIC_LANES.slice(0, 12).filter(
    (m) => quadbitGet(engineState.atomicWord, m.lane) === 1
  ).length;
  const stamp = buildBeChatStamp(beState, engineState);
  const activeEval =
    beState.lastInfer.evaluations[beState.lastInfer.chosenActionId];
  return {
    zone: engineState.currentZone,
    tick: beState.tick,
    seq: engineState.seq,
    regime: beState.regime,
    mazurMode: stamp.mazur,
    visitedZones,
    totalZones: 12,
    cci: beState.metrics.cci,
    par: beState.metrics.par,
    xqr: beState.metrics.xqr,
    maskedCount: beState.lastInfer.maskedCount,
    activeAction: activeEval?.mnemonic ?? 'ACT_0',
    foldOr: stamp.foldOr,
    foldAnd: stamp.foldAnd,
    hashHex: stamp.hashHex,
    locale: beState.locale,
    savedCount: savedIds.length,
    lastEvent: engineState.lastEventLabel,
  };
}

export function toWayfinderHistory(
  messages: BeChatMessage[],
  limit = 6
): BeWayfinderHistoryItem[] {
  return messages
    .filter((m) => m.id !== 'be-welcome-0' && m.text.trim().length > 0)
    .slice(-limit)
    .map((m) => ({
      role: m.role === 'user' ? 'user' : 'assistant',
      text: m.text.slice(0, 420),
    }));
}

export function createInitialBeChatMessages(
  lens: LensId,
  locale: Be100Locale
): BeChatMessage[] {
  const lensLabel = LENS_OPTIONS.find((l) => l.id === lens)?.label ?? 'Student';
  const rom = POLYGLOT_ROM[locale];

  const greetingByLocale: Record<Be100Locale, string> = {
    EN: `${BE100_GLYPH} is here with the Wayfinder desk.`,
    PL: `${BE100_GLYPH} jest tutaj razem z punktem Wayfinder.`,
    NP: `${BE100_GLYPH} Wayfinder डेस्कसँग यहाँ छ।`,
    CQNL: `${BE100_GLYPH} · WAYFINDER_LINK = 1 · H = 0.`,
  };

  const bodyByLocale: Record<Be100Locale, string> = {
    EN: `Ask me anything in plain language—about CQNL Lab, Incrypt Lab, the Arcade, your current calling, or my live kernel state. I adapt to your ${lensLabel} lens, track where we are in The Atrium, and never hide an unproven gate (self_certified = 0, H = 0).`,
    PL: `Zapytaj mnie o cokolwiek prostym językiem — o CQNL Lab, Incrypt Lab, salon gier, Twój cel albo mój bieżący stan jądra. Dostosowuję się do soczewki ${lensLabel} i zawsze jasno zaznaczam nieudowodnione bramki (self_certified = 0, H = 0).`,
    NP: `सरल भाषामा जे पनि सोध्नुहोस्—CQNL Lab, Incrypt Lab, आर्केड, वा मेरो हालको कर्नेल अवस्थाबारे। म तपाईंको ${lensLabel} लेन्सअनुसार जवाफ दिन्छु र अपुष्ट सीमाहरू स्पष्ट राख्छु (self_certified = 0, H = 0)।`,
    CQNL: `LENS=${lensLabel.toUpperCase()} · Q16.16 · BAN3=±0x7000 · datum != factum. Query any lab stop, invariant, or live Atrium zone.`,
  };

  return [
    {
      id: 'be-welcome-0',
      role: 'be',
      greeting: greetingByLocale[locale],
      text: bodyByLocale[locale],
      followUpQuestion: rom.charterLine,
      source: 'be_kernel_local',
      lens,
      locale,
      timestamp: new Date().toISOString(),
    },
  ];
}

export function parseBeChatMessages(
  raw: string | null,
  fallbackLens: LensId,
  fallbackLocale: Be100Locale
): BeChatMessage[] {
  if (!raw) return createInitialBeChatMessages(fallbackLens, fallbackLocale);
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      const cleaned = parsed
        .filter(
          (m): m is BeChatMessage =>
            Boolean(m) &&
            typeof m.id === 'string' &&
            (m.role === 'user' || m.role === 'be') &&
            typeof m.text === 'string'
        )
        .slice(-BE_CHAT_MAX_MESSAGES)
        .map((m) => ({
          ...m,
          recommendedStops: Array.isArray(m.recommendedStops)
            ? m.recommendedStops.filter(
                (s) => s && typeof s.destinationId === 'string' && VALID_DEST_IDS.has(s.destinationId)
              )
            : undefined,
        }));
      if (cleaned.length > 0) return cleaned;
    }
  } catch {
    // Fall back safely on corrupt localStorage
  }
  return createInitialBeChatMessages(fallbackLens, fallbackLocale);
}

export function appendChatMessage(
  messages: BeChatMessage[],
  next: BeChatMessage
): BeChatMessage[] {
  return [...messages, next].slice(-BE_CHAT_MAX_MESSAGES);
}

export function extractSuggestedAction(
  question: string,
  stops: BeChatStop[],
  engineState: CovalentCaretakerEngineState,
  lens: LensId
): BeChatAction {
  const q = question.toLowerCase();

  if (q.includes('3d') || q.includes('tesseract') || q.includes('penteract') || q.includes('walk inside') || q.includes('hall')) {
    return { label: 'Enter 3D+t Atrium', target: '3d' };
  }
  if (q.includes('untopia') || q.includes('miles') || q.includes('kairos') || q.includes('rescue')) {
    return { label: 'Play UnTopia', target: 'untopia' };
  }
  if (q.includes('covalent') || q.includes('artist') || q.includes('art') || q.includes('color') || q.includes('music')) {
    return { label: 'Play Covalent (4D)', target: 'covalent' };
  }
  if (q.includes('signal gate') || q.includes('opcode') || q.includes('ban3') || q.includes('overflow') || q.includes('0.1')) {
    return { label: 'Play Signal Gate', target: 'signal' };
  }
  if (q.includes('quorum') || q.includes('witness') || q.includes('tamper') || q.includes('seal') || q.includes('hash')) {
    return { label: 'Play Quorum Seal', target: 'quorum' };
  }
  if (q.includes('story') || q.includes('narrat') || q.includes('quadbit to you') || q.includes('video')) {
    return { label: 'Watch From Quadbit to You', target: 'story' };
  }
  if (q.includes('why') || q.includes('balance') || q.includes('schedule') || q.includes('self[]')) {
    return { label: 'Visit Atrium Walk', target: 'walk' };
  }
  if (q.includes('passport') || q.includes('saved')) {
    return { label: 'Open My Passport', target: 'passport' };
  }
  if (q.includes('welcome') || q.includes('new here') || q.includes('kid') || q.includes('child') || q.includes('start')) {
    return { label: 'Open Welcome Guide', target: 'welcome' };
  }
  if (stops.some((s) => s.destinationId === 'cqnl-special-cases')) {
    return { label: 'Walk the Six Lab Faces', target: 'walk' };
  }
  if (stops.some((s) => s.destinationId === 'incrypt-mesh-sim')) {
    return { label: 'Play Quorum Seal', target: 'quorum' };
  }

  const rec = recommendNextAtriumStop(engineState, lens);
  return { label: rec.label, target: rec.target };
}

export function buildLocalBeFallbackReply(
  question: string,
  lens: LensId,
  beState: Be100CaretakerState,
  engineState: CovalentCaretakerEngineState,
  savedIds: string[]
): BeChatMessage {
  const q = question.toLowerCase();
  const stamp = buildBeChatStamp(beState, engineState);
  const ctx = buildBeWayfinderContext(beState, engineState, savedIds);
  const activeEval =
    beState.lastInfer.evaluations[beState.lastInfer.chosenActionId];

  let greeting = `${BE100_GLYPH} local kernel reply (Wayfinder mirror).`;
  let text = '';
  let stops: BeChatStop[] = [];
  let followUp = 'Want to inspect my Engine or HoloDB 6NF tabs, or ask about another room?';

  if (
    q.includes('kernel') ||
    q.includes('status') ||
    q.includes('state') ||
    q.includes('tick') ||
    q.includes('holodb') ||
    q.includes('cci') ||
    q.includes('par') ||
    q.includes('mazur')
  ) {
    greeting = `Live kernel snapshot at tick #${beState.tick}.`;
    text = `Zone: ${ctx.zone} (${ctx.visitedZones}/12 visited). Mazur pipeline is ${stamp.mazur}, atomic (0|1|U) folds are OR=${stamp.foldOr} / AND=${stamp.foldAnd}, CCI=${beState.metrics.cci}/1000, PAR=${beState.metrics.par}, XQR=${beState.metrics.xqr}/1000, and ${beState.lastInfer.maskedCount} unsafe action(s) are masked (active: ${activeEval?.mnemonic ?? 'ACT_0'}, state hash ${q16Hex(engineState.stateHash)}). Both formal_v and silicon_a remain U — I never claim unproven sign-off (H = 0, self_certified = 0).`;
    stops = [
      {
        destinationId: 'cqnl-gate-ledger',
        reason: 'See the exact honesty gates that keep formal_v and silicon_a marked open.',
        firstStep: 'Compare proved host checks against NOT_RUN external gates.',
      },
      {
        destinationId: 'cqnl-special-cases',
        reason: 'Review every disclosed edge case alongside the Proof Sieve.',
        firstStep: 'Inspect how unsafe impulses get blocked before mutation.',
      },
    ];
    followUp = 'Try changing a sensor slider in Interposer or committing an overshoot fact in HoloDB 6NF.';
  } else if (
    q.includes('skeptic') ||
    q.includes('flaw') ||
    q.includes('bug') ||
    q.includes('honest') ||
    q.includes('limit') ||
    q.includes('proof') ||
    q.includes('lean')
  ) {
    greeting = 'Good — skepticism keeps science honest.';
    text = `Both labs publish their open limits right at the door: self_certified = 0, H = 0, and datum != factum. Gate V (Lean 4 proofs) and Gate A (physical sky130 silicon sign-off) are explicitly NOT_RUN; everything running in your browser is an educational simulation mirror.`;
    stops = [
      {
        destinationId: 'cqnl-special-cases',
        reason: 'Publishes 23 audited Special Cases and 10 Errors-to-Fixes comparisons in plain view.',
        firstStep: 'Open one Special Case and read what failed before the patch.',
      },
      {
        destinationId: 'incrypt-inside-engine',
        reason: 'Lets you verify frame seals and watch single-bit changes invalidate tags immediately.',
        firstStep: 'Flip a single character and verify the seal fails closed.',
      },
    ];
    followUp = 'Would you like to test the Proof Sieve against ACT_5: BRUTE_HAMMER_ON_KOTEK?';
  } else if (
    q.includes('c++') ||
    q.includes('qt') ||
    q.includes('wasm') ||
    q.includes('code') ||
    q.includes('embed')
  ) {
    greeting = 'Straight to the engineering workbench.';
    text = `CQNL Lab packages deterministic Q16.16 integer logic in a compact freestanding WASM build and moc-less Qt<T> C++17 bundles with SHA-256 manifests. Incrypt Lab pairs that with replay-fenced framing and witness quorum checks.`;
    stops = [
      {
        destinationId: 'cqnl-qt-lab',
        reason: 'Inspect moc-less Qt<T> C++17 architecture and tiny freestanding footprints.',
        firstStep: 'Review the manifest files and build notes.',
      },
      {
        destinationId: 'cqnl-ide-chip',
        reason: 'Explore the 4-bit opcode layout and conceptual silicon stack.',
        firstStep: 'Step one opcode from instruction word to gate verdict.',
      },
      {
        destinationId: 'incrypt-heart-crypto',
        reason: 'See compact integrity verification running under tight memory bounds.',
        firstStep: 'Compare classic cipher limits against modern sealed frames.',
      },
    ];
    followUp = 'Want to step the live Q16.16 engine in my Engine tab?';
  } else if (
    q.includes('artist') ||
    q.includes('art') ||
    q.includes('music') ||
    q.includes('creative') ||
    q.includes('why')
  ) {
    greeting = 'Welcome, maker — exact rules protect creative freedom.';
    text = `Deterministic math is not meant to flatten art; it stops hidden rounding drift, opaque splits, and black-box tampering so your rhythm and authorship stay yours. Try pairing Covalent’s 4D color-and-sound manifolds with the Atrium’s honest seals.`;
    stops = [
      {
        destinationId: 'cqnl-concept-3d',
        reason: 'Shows math as living motion and clean geometry before equations.',
        firstStep: 'Step through the 6-stage visual journey at your own tempo.',
      },
      {
        destinationId: 'incrypt-interactive-suite',
        reason: 'Turns packet routing and quorum balance into tactile rhythm play.',
        firstStep: 'Try Holon Sleigh and feel how steady timing holds a seal together.',
      },
    ];
    followUp = 'Which calling in section 07 (Why) feels closest to your day right now?';
  } else if (
    q.includes('kid') ||
    q.includes('9') ||
    q.includes('child') ||
    q.includes('game') ||
    q.includes('play') ||
    q.includes('fun') ||
    q.includes('new here') ||
    q.includes('start')
  ) {
    greeting = 'Glad you walked through the door — no homework required.';
    text = `Start where your hands can play right away: watch the glowing signal cross Signal Gate without overflowing, catch a sneaky tampered envelope in Quorum Seal, or explore the 3D+t hall where the pillars move through time.`;
    stops = [
      {
        destinationId: 'cqnl-concept-3d',
        reason: 'A bright visual walk showing how four little switches keep numbers honest.',
        firstStep: 'Tap “OVFL” and watch the light stop safely instead of breaking.',
      },
      {
        destinationId: 'incrypt-mesh-sim',
        reason: 'Six friendly witnesses check sealed notes together.',
        firstStep: 'Break one message on purpose and watch the ring reject it.',
      },
    ];
    followUp = 'Would you rather play an Arcade cabinet or walk into the 3D+t hall first?';
  } else {
    const rec = recommendNextAtriumStop(engineState, lens);
    greeting = `${BE100_GLYPH} is listening (local Wayfinder mirror).`;
    text = `I cannot reach the live Wayfinder language service right now, so I answered directly from my local deterministic kernel (${ctx.visitedZones}/12 Atrium zones visited, tick #${beState.tick}, PAR=${beState.metrics.par}). Right now your best next stop is ${rec.label}: ${rec.reason}`;
    stops = [
      {
        destinationId: 'cqnl-concept-3d',
        reason: 'Visual foundation for deterministic Q16.16 counting and epoch fencing.',
        firstStep: 'Open Concept 3D+t and watch the t0 → t5 signal path.',
      },
      {
        destinationId: 'incrypt-mesh-sim',
        reason: 'Shows why witnesses verify messages together rather than trusting one voice.',
        firstStep: 'Inspect a live frame and check how tampering fails closed.',
      },
    ];
    followUp = 'Ask about kernel state, open flaws, C++/Qt code, games, or any calling.';
  }

  return {
    id: `be-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    role: 'be',
    greeting,
    text,
    recommendedStops: stops,
    followUpQuestion: followUp,
    suggestedAction: extractSuggestedAction(question, stops, engineState, lens),
    source: 'be_kernel_local',
    stamp,
    lens,
    locale: beState.locale,
    timestamp: new Date().toISOString(),
  };
}
