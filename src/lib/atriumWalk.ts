import { clampBan3, isFreshTicket } from '../game/cqnlPuzzle';
import { computeEnvelopeSeal } from '../game/incryptPuzzle';
import { LAB_URLS, LabId, LensId } from './labCatalog';

export type FaceId =
  | 'cqnl-exact-math'
  | 'cqnl-epoch-fence'
  | 'cqnl-honest-gates'
  | 'incrypt-avalanche'
  | 'incrypt-quorum'
  | 'incrypt-lineage';

export type FaceState = 'atrium' | 'questioned' | 'breached';

export interface AdaptiveFaceVoice {
  expression: string;
  headline: string;
  message: string;
}

export interface LabFace {
  id: FaceId;
  order: string;
  wingLabel: string;
  lab: LabId;
  labName: string;
  title: string;
  shortTitle: string;
  roomId: string;
  roomTitle: string;
  roomUrl: string;
  arcadeGame: 'signal' | 'quorum' | 'covalent';
  arcadeLabel: string;
  questionPrompt: string;
  breachPrompt: string;
  escalationReason: string;
  voices: Record<LensId, AdaptiveFaceVoice>;
}

export interface FaceActionResult {
  faceId: FaceId;
  state: Exclude<FaceState, 'atrium'>;
  verdict: 'ACCEPT' | 'DEFER' | 'DENY';
  summary: string;
  evidenceLine: string;
  directLabTitle: string;
  directLabUrl: string;
}

export interface WalkProgressState {
  visitedIds: FaceId[];
  states: Partial<Record<FaceId, FaceState>>;
}

export const WALK_STORAGE_KEY = 'atrium_walk_faces_v1';

export const LAB_FACES: LabFace[] = [
  {
    id: 'cqnl-exact-math',
    order: '01',
    wingLabel: 'West Wall · CQNL Lab',
    lab: 'cqnl',
    labName: 'CQNL Lab',
    title: 'Exact Counting',
    shortTitle: 'Counting',
    roomId: 'cqnl-vm-scrubber',
    roomTitle: 'VM & Scrubber',
    roomUrl: LAB_URLS.cqnl,
    arcadeGame: 'signal',
    arcadeLabel: 'Signal Gate',
    questionPrompt: 'Does 0.1 + 0.2 always equal 0.3?',
    breachPrompt: 'Push +10 past the BAN3 ±7 safety rail',
    escalationReason:
      'Enter CQNL Lab’s VM & Scrubber directly to trace signed Q16.16 registers (r0..r7) without floating-point drift.',
    voices: {
      preschool: {
        expression: '1 + 2 = 3',
        headline: 'Same apples, every time',
        message:
          'When you put one apple and two apples together, you always get three—never a tiny extra crumb hiding in the bowl.',
      },
      kid: {
        expression: '0.1 + 0.2 → 0.3000',
        headline: 'Why ordinary computers wobble',
        message:
          'Normal calculators secretly turn 0.1 + 0.2 into 0.30000000000000004. CQNL uses steady whole-number steps so answers stay locked.',
      },
      student: {
        expression: 'round(x × 2¹⁶) / 2¹⁶',
        headline: 'Fixed steps stop rounding drift',
        message:
          'Instead of shifting decimal points inside IEEE-754 floats, Q16.16 stores every number on one uniform integer ruler shared across machines.',
      },
      builder: {
        expression: '0x0001_8000 = 1.5000',
        headline: 'One repeatable ruler everywhere',
        message:
          'Whether a tool runs on a laptop, phone, or tiny chip, exact fixed-point arithmetic guarantees identical results without silent drift.',
      },
      engineer: {
        expression: 'Q16.16 signed s32 · NO_FLOAT',
        headline: 'Deterministic integer arithmetic',
        message:
          'Every register in the 730-byte WASM VM avoids FPU rounding modes and libm divergence, clamping cleanly under explicit BAN3 rails.',
      },
      researcher: {
        expression: 'ℤ / 2¹⁶ · bit-exact across hosts',
        headline: 'Cross-host arithmetic reproducibility',
        message:
          'By banning IEEE-754 representation and implicit wrap-around, state transitions stay strictly deterministic under freestanding execution.',
      },
    },
  },
  {
    id: 'cqnl-epoch-fence',
    order: '02',
    wingLabel: 'West Wall · CQNL Lab',
    lab: 'cqnl',
    labName: 'CQNL Lab',
    title: 'Time & Order',
    shortTitle: 'Order',
    roomId: 'cqnl-concept-3d',
    roomTitle: 'Concept 3D+t',
    roomUrl: LAB_URLS.cqnl,
    arcadeGame: 'signal',
    arcadeLabel: 'Signal Gate',
    questionPrompt: 'Can ticket #4 enter the door twice?',
    breachPrompt: 'Replay old Epoch #2 past watermark #5',
    escalationReason:
      'Enter Concept 3D+t directly to watch a live 4-bit signal walk t0→t5 and trip the 4dOS epoch fence.',
    voices: {
      preschool: {
        expression: 'Ticket 5 > Ticket 3',
        headline: 'New tickets go forward',
        message:
          'Once a ticket has been stamped at the door, an old ticket cannot sneak back in line. Time only walks forward here.',
      },
      kid: {
        expression: 'new ticket > watermark',
        headline: 'A polite gatekeeper for replays',
        message:
          'The gatekeeper writes down the highest ticket seen so far. If an old copy arrives later, the door stays shut and nothing changes inside.',
      },
      student: {
        expression: 't₁ < t₂ < t₃',
        headline: 'Monotone order blocks replay bugs',
        message:
          'Strict inequality (incoming > watermark) guarantees duplicate or delayed messages can never overwrite newer work.',
      },
      builder: {
        expression: 'append-only · no overwrite',
        headline: 'History stays clear and intact',
        message:
          'Rather than quietly erasing yesterday’s state, each step carries an explicit sequence number you can rewind and verify.',
      },
      engineer: {
        expression: 'EPOCH > WM · zero-mutation trap',
        headline: 'Fail-closed monotone fencing',
        message:
          'Opcodes 0x5 EPOCH and 0x6 WM reject any frame where e ≤ wm before register mutation occurs.',
      },
      researcher: {
        expression: '∀ e ≤ wm : state′ = state',
        headline: 'Zero-mutation replay invariant',
        message:
          'The 4dOS epoch fence enforces strict monotonicity at the boundary so delayed or replayed inputs leave committed state unchanged.',
      },
    },
  },
  {
    id: 'cqnl-honest-gates',
    order: '03',
    wingLabel: 'West Wall · CQNL Lab',
    lab: 'cqnl',
    labName: 'CQNL Lab',
    title: 'Honest Boundaries',
    shortTitle: 'Honesty',
    roomId: 'cqnl-gate-ledger',
    roomTitle: 'Gate Ledger',
    roomUrl: LAB_URLS.cqnl,
    arcadeGame: 'covalent',
    arcadeLabel: 'Covalent',
    questionPrompt: 'If 5 of 7 gates pass, does H equal 1?',
    breachPrompt: 'Try flipping self_certified = 1',
    escalationReason:
      'Enter CQNL Lab’s Gate Ledger directly to audit every tested gate alongside the gates openly left at NOT_RUN.',
    voices: {
      preschool: {
        expression: '7 yes doors = 1 promise',
        headline: 'We never pretend a door is open',
        message:
          'If five doors are open and two are still closed, we smile and say honestly: we are still checking those last two!',
      },
      kid: {
        expression: '5/7 ≠ all checked',
        headline: 'Green stickers cannot hide questions',
        message:
          'Every single door has to unlock before a big science promise counts as finished. Unchecked doors stay clearly labeled.',
      },
      student: {
        expression: 'H = N ∧ E ∧ I ∧ C ∧ R ∧ V ∧ A',
        headline: 'One missing proof keeps H at 0',
        message:
          'Logical AND means a single unverified gate makes the whole conjunction false—protecting learners from exaggerated claims.',
      },
      builder: {
        expression: 'datum != factum',
        headline: 'Demos stay distinct from finished chips',
        message:
          'A pretty simulation in your browser is valuable for learning, and honesty means never pretending it is physical silicon sign-off.',
      },
      engineer: {
        expression: 'Gate V: NOT_RUN · Gate A: NOT_RUN',
        headline: 'Explicit unverified proof boundary',
        message:
          'Host checks pass while Lean 4 (V) and sky130 RTL/GDS (A) stay visibly marked NOT_RUN alongside 23 audited Special Cases.',
      },
      researcher: {
        expression: 'H = 0 · self_certified = 0',
        headline: 'Non-self-certifying conjunction',
        message:
          'No artifact may attest to its own soundness. The conjunction fails closed to H = 0 until external formal and physical gates complete.',
      },
    },
  },
  {
    id: 'incrypt-avalanche',
    order: '04',
    wingLabel: 'East Wall · Incrypt Lab',
    lab: 'incrypt',
    labName: 'Incrypt Lab',
    title: 'Fingerprints & Avalanche',
    shortTitle: 'Seals',
    roomId: 'incrypt-inside-engine',
    roomTitle: 'Inside the Engine',
    roomUrl: LAB_URLS.incrypt,
    arcadeGame: 'quorum',
    arcadeLabel: 'Quorum Seal',
    questionPrompt: 'Does changing one word nudge the seal slightly?',
    breachPrompt: 'Quietly alter one byte (0xC8 → 0xC9)',
    escalationReason:
      'Enter Incrypt Lab’s Inside the Engine directly to inspect SHA-256, HMAC, and freestanding C11 source code.',
    voices: {
      preschool: {
        expression: 'SUN LEAF ≠ SUN STAR',
        headline: 'One swapped bead changes the charm',
        message:
          'Every note gets a magic name-tag. Even if only one tiny word changes, the whole name-tag changes so you notice right away.',
      },
      kid: {
        expression: '1 tweak → new seal',
        headline: 'Tiny edits cannot hide',
        message:
          'Flip a single letter in a message and its fingerprint scrambles completely—like snow sliding down a hill after one tap.',
      },
      student: {
        expression: 'H(m) ≠ H(m′) for 1-bit diff',
        headline: 'The avalanche effect protects integrity',
        message:
          'Good cryptographic seals spread every small input change unpredictably across the output digest so tampering stands out immediately.',
      },
      builder: {
        expression: 'seal(msg) → checkable digest',
        headline: 'Check proof instead of guessing',
        message:
          'Rather than trusting a green padlock icon by habit, anyone can recompute the fingerprint locally and verify a message stayed intact.',
      },
      engineer: {
        expression: 'FNV-1a mirror · SHA-256 in lab',
        headline: 'Zero-malloc verifiable wire seals',
        message:
          'The Atrium previews deterministic 32-bit FNV-1a avalanche while Incrypt Lab exposes SHA-256, HMAC, and C11 (MALLOC = 0, NO_FLOAT).',
      },
      researcher: {
        expression: 'avalanche + integrity boundary',
        headline: 'Digest verification without blind trust',
        message:
          'Explicit separation between the Atrium’s educational FNV-1a mirror and the lab’s freestanding SHA-256/HMAC checks keeps claims exact.',
      },
    },
  },
  {
    id: 'incrypt-quorum',
    order: '05',
    wingLabel: 'East Wall · Incrypt Lab',
    lab: 'incrypt',
    labName: 'Incrypt Lab',
    title: 'Shared Agreement',
    shortTitle: 'Quorum',
    roomId: 'incrypt-mesh-sim',
    roomTitle: 'Mesh Sim & Live Wire Proof',
    roomUrl: LAB_URLS.incrypt,
    arcadeGame: 'quorum',
    arcadeLabel: 'Quorum Seal',
    questionPrompt: 'What if only 2 of 4 witnesses agree?',
    breachPrompt: 'Corrupt 2 witnesses and force delivery',
    escalationReason:
      'Enter Incrypt Lab’s Mesh Sim directly to watch six live nodes exchange signed frames and block broken quorums.',
    voices: {
      preschool: {
        expression: '3 of 4 friends agree',
        headline: 'No single boss picks the answer',
        message:
          'When four messengers carry a note, three must match before everyone nods yes. One lonely mix-up cannot fool the group.',
      },
      kid: {
        expression: '3/4 = go · 2/4 = pause',
        headline: 'Safety beats rushing',
        message:
          'If half the witnesses disagree, nobody guesses! Everyone pauses safely until enough honest copies match.',
      },
      student: {
        expression: 'quorum ≥ ⌈3n/4⌉',
        headline: 'Independent checks resist single faults',
        message:
          'Requiring supermajority agreement keeps one noisy or dishonest relay from rewriting what the network accepts.',
      },
      builder: {
        expression: 'no master node · equal voices',
        headline: 'Shared rules replace authority',
        message:
          'Under “no masters, no slaves,” trust emerges from open agreement across peers—never from one privileged server declaring truth.',
      },
      engineer: {
        expression: '6-node mesh · fail-closed ≥ 3/4',
        headline: 'Fault-tolerant frame admission',
        message:
          'Corrupted or stale relays fail individually; if fewer than 3/4 honest frames survive, delivery aborts fail-closed.',
      },
      researcher: {
        expression: 'self_certified = 0 under f < 2',
        headline: 'Fail-closed quorum without self-attest',
        message:
          'Consensus explicitly forbids self-certified relays from counting toward threshold, preserving safety when fault budgets are exceeded.',
      },
    },
  },
  {
    id: 'incrypt-lineage',
    order: '06',
    wingLabel: 'East Wall · Incrypt Lab',
    lab: 'incrypt',
    labName: 'Incrypt Lab',
    title: 'Lineage Without Secrets',
    shortTitle: 'Lineage',
    roomId: 'incrypt-heart-crypto',
    roomTitle: 'Heart of Cryptography & Historical Canon',
    roomUrl: LAB_URLS.incrypt,
    arcadeGame: 'covalent',
    arcadeLabel: 'Covalent',
    questionPrompt: 'Is cryptography just a fancier secret padlock?',
    breachPrompt: 'Strip provenance from an unsigned note',
    escalationReason:
      'Enter Incrypt Lab’s Historical Canon directly to walk from Caesar ciphers to a 1-byte 6502 bank gate to freestanding C11.',
    voices: {
      preschool: {
        expression: 'Old clues → new locks',
        headline: 'Science grows from simple kindness',
        message:
          'Long ago, people learned clever ways to keep letters safe. Every modern computer tool grew out of those simple old ideas.',
      },
      kid: {
        expression: 'Caesar → 6502 → C11',
        headline: 'One thread through time',
        message:
          'Big scary code is really just tiny ancient tricks—like shifting letters and checking a 1-byte gate—stacked carefully together.',
      },
      student: {
        expression: 'cipher → bank gate → provenance',
        headline: 'From hiding text to proving honesty',
        message:
          'Hiding a message is only half the story. Modern verification adds integrity seals, ordered epochs, and open provenance.',
      },
      builder: {
        expression: 'open lineage > black-box padlock',
        headline: 'Clarity invites everyone inside',
        message:
          'A mysterious padlock asks for blind faith. Showing the lineage from Caesar to C11 lets newcomers and veterans share the same table.',
      },
      engineer: {
        expression: '44:16:4 spine · NO_LIBC C11',
        headline: 'Minimal protocols from 8-bit roots',
        message:
          'Historical constraints teach lean design: explicit 1-byte gates scale cleanly to deterministic freestanding verification engines.',
      },
      researcher: {
        expression: '5D → 4D → 3D → 2D → 1D holon',
        headline: 'Dimensional quotient with provenance',
        message:
          'Incrypt couples compact geometric projection along the holon spine with auditable historical lineage and explicit Test Suite assertions.',
      },
    },
  },
];

export function evaluateFaceAction(
  faceId: FaceId,
  action: 'question' | 'breach'
): FaceActionResult {
  const face = LAB_FACES.find((f) => f.id === faceId) ?? LAB_FACES[0];

  switch (face.id) {
    case 'cqnl-exact-math': {
      if (action === 'question') {
        const floatSum = 0.1 + 0.2;
        const qSumRaw = Math.round(0.1 * 65536) + Math.round(0.2 * 65536);
        const qFormatted = (qSumRaw / 65536).toFixed(4);
        return {
          faceId: face.id,
          state: 'questioned',
          verdict: 'DEFER',
          summary: `No—binary floating point returns ${floatSum}, whereas scaled Q16.16 stays cleanly at ${qFormatted}.`,
          evidenceLine: `float(0.1+0.2) = ${floatSum} · Q16.16 sum = ${qSumRaw}/65536 (${qFormatted})`,
          directLabTitle: `Open ${face.labName} → ${face.roomTitle}`,
          directLabUrl: face.roomUrl,
        };
      }
      const clamped = clampBan3(10, 7);
      return {
        faceId: face.id,
        state: 'breached',
        verdict: 'DEFER',
        summary: `Overflow breach caught! Pushing +10 against the BAN3 ±7 safety rail clamped cleanly at +${clamped.value} with zero wrap-around.`,
        evidenceLine: `input = +10 · limit = ±7 · clamped = ${clamped.clamped} · result = +${clamped.value}`,
        directLabTitle: `Enter ${face.labName} → ${face.roomTitle}`,
        directLabUrl: face.roomUrl,
      };
    }

    case 'cqnl-epoch-fence': {
      if (action === 'question') {
        const fresh = isFreshTicket(4, 4);
        return {
          faceId: face.id,
          state: 'questioned',
          verdict: 'DENY',
          summary: `No—ticket #4 is equal to watermark #4, so strict ordering rejects duplicates (${fresh ? 'allowed' : 'blocked'}).`,
          evidenceLine: `check(4 > 4) = ${fresh} · verdict = DENY · watermark unchanged (#4)`,
          directLabTitle: `Open ${face.labName} → ${face.roomTitle}`,
          directLabUrl: face.roomUrl,
        };
      }
      const fresh = isFreshTicket(2, 5);
      return {
        faceId: face.id,
        state: 'breached',
        verdict: 'DENY',
        summary: `Replay breach caught! Old Epoch #2 was stopped at watermark #5 (${fresh ? 'allowed' : 'blocked'}) with zero state mutation.`,
        evidenceLine: `incoming = #2 · watermark = #5 · check(2 > 5) = ${fresh} · state' = state`,
        directLabTitle: `Enter ${face.labName} → ${face.roomTitle}`,
        directLabUrl: face.roomUrl,
      };
    }

    case 'cqnl-honest-gates': {
      if (action === 'question') {
        const gates = [true, true, true, true, true, false, false];
        const passed = gates.filter(Boolean).length;
        const h = gates.every(Boolean) ? 1 : 0;
        return {
          faceId: face.id,
          state: 'questioned',
          verdict: 'DEFER',
          summary: `No—${passed}/7 passing gates leaves H = ${h}. Two unrun gates (V & A) keep the whole promise openly provisional.`,
          evidenceLine: `N∧E∧I∧C∧R∧V∧A = true∧true∧true∧true∧true∧false∧false = ${h}`,
          directLabTitle: `Open ${face.labName} → ${face.roomTitle}`,
          directLabUrl: face.roomUrl,
        };
      }
      return {
        faceId: face.id,
        state: 'breached',
        verdict: 'DENY',
        summary:
          'Self-certification breach caught! A lab cannot issue its own passing proof badge—self_certified remains locked at 0 and H stays 0.',
        evidenceLine: 'attempt(self_certified = 1) → REJECT · invariant: self_certified = 0 · H = 0',
        directLabTitle: `Enter ${face.labName} → ${face.roomTitle}`,
        directLabUrl: face.roomUrl,
      };
    }

    case 'incrypt-avalanche': {
      if (action === 'question') {
        const a = computeEnvelopeSeal(['SUN', 'LEAF', 'WAVE'], 1);
        const b = computeEnvelopeSeal(['SUN', 'STAR', 'WAVE'], 1);
        let diffChars = 0;
        for (let i = 2; i < a.length; i++) {
          if (a[i] !== b[i]) diffChars++;
        }
        return {
          faceId: face.id,
          state: 'questioned',
          verdict: 'DENY',
          summary: `No—swapping one word scrambled ${diffChars} of 8 hex characters in the deterministic seal.`,
          evidenceLine: `seal(LEAF) = ${a} · seal(STAR) = ${b} · diff = ${diffChars}/8 hex`,
          directLabTitle: `Open ${face.labName} → ${face.roomTitle}`,
          directLabUrl: face.roomUrl,
        };
      }
      const clean = computeEnvelopeSeal(['0x4A', '0x1F', '0xC8'], 12);
      const flipped = computeEnvelopeSeal(['0x4A', '0x1F', '0xC9'], 12);
      return {
        faceId: face.id,
        state: 'breached',
        verdict: 'DENY',
        summary:
          'Tamper breach caught! Flipping a single bit (0xC8 → 0xC9) breaks the seal and triggers fail-closed rejection.',
        evidenceLine: `expected = ${clean} · received = ${flipped} · match = false`,
        directLabTitle: `Enter ${face.labName} → ${face.roomTitle}`,
        directLabUrl: face.roomUrl,
      };
    }

    case 'incrypt-quorum': {
      if (action === 'question') {
        const met = 2 >= 3;
        return {
          faceId: face.id,
          state: 'questioned',
          verdict: 'DEFER',
          summary: `It pauses fail-closed. With only 2 of 4 honest witnesses agreeing (${met ? 'go' : 'wait'}), delivery never guesses.`,
          evidenceLine: `honest = 2/4 · required = 3/4 · quorum_met = ${met}`,
          directLabTitle: `Open ${face.labName} → ${face.roomTitle}`,
          directLabUrl: face.roomUrl,
        };
      }
      return {
        faceId: face.id,
        state: 'breached',
        verdict: 'DENY',
        summary:
          'Quorum breach caught! Even when two relays are corrupted, the Atrium refuses to force delivery or trust self-signed echoes.',
        evidenceLine: 'honest = 2/4 < 3/4 · action = FAIL-CLOSED ABORT · silent_accept = 0',
        directLabTitle: `Enter ${face.labName} → ${face.roomTitle}`,
        directLabUrl: face.roomUrl,
      };
    }

    case 'incrypt-lineage': {
      if (action === 'question') {
        return {
          faceId: face.id,
          state: 'questioned',
          verdict: 'DEFER',
          summary:
            'No—hiding text alone cannot prove who wrote it or stop replays. Integrity seals, ordered epochs, and open lineage complete the rule.',
          evidenceLine: 'secrecy != integrity · integrity + epoch + self_certified=0 → honest trust',
          directLabTitle: `Open ${face.labName} → ${face.roomTitle}`,
          directLabUrl: face.roomUrl,
        };
      }
      return {
        faceId: face.id,
        state: 'breached',
        verdict: 'DENY',
        summary:
          'Provenance breach caught! Stripping signature and epoch leaves an unattributed datum—rejected until provenance is restored.',
        evidenceLine: 'sig = missing · epoch = missing · datum != factum · verdict = DENY',
        directLabTitle: `Enter ${face.labName} → ${face.roomTitle}`,
        directLabUrl: face.roomUrl,
      };
    }
  }
}

export function createInitialWalkProgress(): WalkProgressState {
  return {
    visitedIds: [LAB_FACES[0].id],
    states: {},
  };
}

export function loadWalkProgress(): WalkProgressState {
  if (typeof window === 'undefined') return createInitialWalkProgress();
  try {
    const raw = window.localStorage.getItem(WALK_STORAGE_KEY);
    if (!raw) return createInitialWalkProgress();
    const parsed = JSON.parse(raw) as Partial<WalkProgressState>;
    const validIds = new Set<string>(LAB_FACES.map((f) => f.id));
    const visitedIds = Array.isArray(parsed.visitedIds)
      ? parsed.visitedIds.filter((id): id is FaceId => typeof id === 'string' && validIds.has(id))
      : [];
    const states: Partial<Record<FaceId, FaceState>> = {};
    if (parsed.states && typeof parsed.states === 'object') {
      for (const [k, v] of Object.entries(parsed.states)) {
        if (validIds.has(k) && (v === 'atrium' || v === 'questioned' || v === 'breached')) {
          states[k as FaceId] = v;
        }
      }
    }
    return {
      visitedIds: visitedIds.length > 0 ? Array.from(new Set(visitedIds)) : [LAB_FACES[0].id],
      states,
    };
  } catch {
    return createInitialWalkProgress();
  }
}

export function persistWalkProgress(progress: WalkProgressState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(WALK_STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors
  }
}

export function summarizeWalkProgress(progress: WalkProgressState): {
  visited: number;
  questioned: number;
  breached: number;
  total: number;
} {
  let questioned = 0;
  let breached = 0;
  for (const face of LAB_FACES) {
    const st = progress.states[face.id];
    if (st === 'questioned') questioned++;
    else if (st === 'breached') breached++;
  }
  return {
    visited: progress.visitedIds.length,
    questioned,
    breached,
    total: LAB_FACES.length,
  };
}
