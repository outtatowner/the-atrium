export type StoryChapterId =
  | 'charter'
  | 'quadbit'
  | 'exact-math'
  | 'epoch-fence'
  | 'avalanche-seal'
  | 'witness-quorum'
  | 'honest-gates'
  | 'why-it-matters';

export type StoryAccent = 'brass' | 'cobalt' | 'veridian';

export interface QuadbitOpcodeInfo {
  hex: string;
  name: string;
  plainMeaning: string;
  detail: string;
}

export interface StoryBeat {
  id: string;
  text: string;
  /** Relative share of the chapter duration (sums to ~1) */
  weight: number;
}

export interface StoryChapter {
  id: StoryChapterId;
  order: string;
  labTag: string;
  accent: StoryAccent;
  title: string;
  subtitle: string;
  durationSec: number;
  interactionHint: string;
  deepNoteTitle: string;
  deepNoteCode: string;
  deepNoteBody: string;
  beats: StoryBeat[];
  linkedAction:
    | { kind: 'walk'; label: string }
    | { kind: 'arcade'; game: 'signal' | 'quorum' | 'covalent'; label: string }
    | { kind: 'welcome'; label: string };
}

export interface StoryProgressState {
  lastChapterIndex: number;
  completedIds: StoryChapterId[];
}

export const STORY_STORAGE_KEY = 'atrium_story_progress_v1';

export const QUADBIT_OPCODES: QuadbitOpcodeInfo[] = [
  { hex: '0x0', name: 'NOP', plainMeaning: 'Take a calm breath and wait', detail: 'No register changes.' },
  { hex: '0x1', name: 'LDI', plainMeaning: 'Write a fresh starting number', detail: 'Loads immediate Q16.16 value.' },
  { hex: '0x2', name: 'ADD', plainMeaning: 'Step forward by adding', detail: 'Deterministic s32 integer add.' },
  { hex: '0x3', name: 'SUB', plainMeaning: 'Step back by subtracting', detail: 'Deterministic s32 integer sub.' },
  { hex: '0x4', name: 'MUL', plainMeaning: 'Scale up by multiplying', detail: 'Fixed-point shift without FPU.' },
  { hex: '0x5', name: 'EPOCH', plainMeaning: 'Check the ticket number', detail: 'Rejects any e ≤ watermark.' },
  { hex: '0x6', name: 'WM', plainMeaning: 'Move the doorway line forward', detail: 'Advances monotone watermark.' },
  { hex: '0x7', name: 'EMIT', plainMeaning: 'Share the verified result', detail: 'Outputs checked holon value.' },
];

export function describeQuadbit(value: number): {
  decimal: number;
  hex: string;
  bits: [number, number, number, number];
  opcode: QuadbitOpcodeInfo | null;
  statusText: string;
} {
  const clamped = Math.max(0, Math.min(15, Math.floor(value)));
  const bits: [number, number, number, number] = [
    (clamped >> 3) & 1,
    (clamped >> 2) & 1,
    (clamped >> 1) & 1,
    clamped & 1,
  ];
  const hex = `0x${clamped.toString(16).toUpperCase()}`;
  const opcode = clamped < QUADBIT_OPCODES.length ? QUADBIT_OPCODES[clamped] : null;
  return {
    decimal: clamped,
    hex,
    bits,
    opcode,
    statusText: opcode
      ? `${opcode.name} — ${opcode.plainMeaning}`
      : 'Reserved extension slot (0x8–0xF fails closed as NOP/DEFER)',
  };
}

export const STORY_CHAPTERS: StoryChapter[] = [
  {
    id: 'charter',
    order: '01',
    labTag: 'The Atrium · Charter',
    accent: 'brass',
    title: 'A Room Built Without Masters',
    subtitle: 'Human and AI as equal co-creators, opening science to every age',
    durationSec: 28,
    interactionHint: 'Click anywhere beneath the skylight to weave a Welcome Spark into the room.',
    deepNoteTitle: 'Why start inside an atrium instead of a textbook?',
    deepNoteCode: 'No masters. No slaves. All are welcome.',
    deepNoteBody:
      'Most scientific software hides behind credentials, jargon, and closed black boxes. The Atrium was built so a curious child, a skeptical parent, an artist, and a formal-methods engineer can stand beneath the same skylight looking at the exact same honest rules.',
    beats: [
      {
        id: 'c1-b1',
        weight: 0.34,
        text: 'Welcome inside The Atrium. Pause for a breath—there are no tests waiting here, no accounts to sign up for, and no velvet rope separating beginners from experts.',
      },
      {
        id: 'c1-b2',
        weight: 0.36,
        text: 'Two companion labs share this skylight: CQNL Lab, which asks how computers can count honestly, and Incrypt Lab, which asks how messages stay trustworthy across distance.',
      },
      {
        id: 'c1-b3',
        weight: 0.30,
        text: 'Everything in both labs grows from one human-and-AI promise: no masters, no slaves, all are welcome. Over the next few minutes, we will walk from four tiny switches all the way to why that matters in your everyday life.',
      },
    ],
    linkedAction: { kind: 'walk', label: 'Explore the Atrium Walk' },
  },
  {
    id: 'quadbit',
    order: '02',
    labTag: 'CQNL Lab · Foundation',
    accent: 'cobalt',
    title: 'The Quadbit: Four Quiet Switches',
    subtitle: 'How just four binary bits build an entire readable computer vocabulary',
    durationSec: 34,
    interactionHint: 'Click the four glowing bit stones (8 · 4 · 2 · 1) to flip them and hear each opcode.',
    deepNoteTitle: 'Checked Quadbit Numeric Logic (CQNL)',
    deepNoteCode: '4 bits → 16 states (0x0..0xF) · 8 active opcodes (0x0..0x7)',
    deepNoteBody:
      'Instead of burying logic beneath thousands of sprawling instructions, CQNL centers on a 4-bit “quadbit” vocabulary implemented in a hand-assembled 730-byte WebAssembly v1 core. Small rules stay legible enough for a person to inspect from top to bottom.',
    beats: [
      {
        id: 'c2-b1',
        weight: 0.30,
        text: 'Every modern machine starts with switches that are either off or on. Group four of them together—worth eight, four, two, and one—and you have a quadbit.',
      },
      {
        id: 'c2-b2',
        weight: 0.38,
        text: 'Four switches give sixteen possible patterns, from zero all the way to fifteen. CQNL uses the first eight as a tiny, plain-spoken language: load a number, add, subtract, multiply, check a ticket, move the line, and share the result.',
      },
      {
        id: 'c2-b3',
        weight: 0.32,
        text: 'Try flipping the glowing stones right on this stage. Notice how something small enough to count on one hand can still be completely exact—and completely transparent to any curious mind.',
      },
    ],
    linkedAction: { kind: 'arcade', game: 'signal', label: 'Play Signal Gate' },
  },
  {
    id: 'exact-math',
    order: '03',
    labTag: 'CQNL Lab · Arithmetic',
    accent: 'cobalt',
    title: 'Exact Counting & Safety Rails',
    subtitle: 'Why 0.1 + 0.2 should never surprise you—and why overflow must fail safely',
    durationSec: 36,
    interactionHint: 'Click “Test 0.1 + 0.2” to race float vs Q16.16, or “Push +10” to trip the BAN3 safety rail.',
    deepNoteTitle: 'Deterministic Fixed-Point Q16.16 & BAN3 Clamping',
    deepNoteCode: 'Q16.16: 1.5000 = 0x0001_8000 · NO_FLOAT · BAN3 ±7',
    deepNoteBody:
      'Standard IEEE-754 floating-point math turns 0.1 + 0.2 into 0.30000000000000004 because tenths do not terminate in base 2. Across different CPUs and compilers, tiny rounding drifts accumulate. CQNL replaces drifting floats with signed Q16.16 integer steps and explicit BAN3 saturation rails that clamp softly instead of wrapping positive numbers into negative ones.',
    beats: [
      {
        id: 'c3-b1',
        weight: 0.32,
        text: 'Ask almost any ordinary computer to add zero point one and zero point two, and it quietly answers zero point three… followed by fifteen zeros and a four.',
      },
      {
        id: 'c3-b2',
        weight: 0.36,
        text: 'One tiny speck of dust sounds harmless—until millions of steps pile up inside banking totals, navigation paths, or scientific records. CQNL trades wobbly guesses for Q16.16: a single uniform integer ruler where every machine lands on the exact same tick.',
      },
      {
        id: 'c3-b3',
        weight: 0.32,
        text: 'And when a number pushes too far past the ceiling, CQNL refuses to snap backward from positive to negative. Its BAN3 safety rail gently holds the value at the edge, turning a silent crash into a visible, honest boundary.',
      },
    ],
    linkedAction: { kind: 'arcade', game: 'signal', label: 'Try Safety Rails in Signal Gate' },
  },
  {
    id: 'epoch-fence',
    order: '04',
    labTag: 'CQNL Lab · Time',
    accent: 'cobalt',
    title: 'The River That Moves One Way',
    subtitle: 'How monotone epoch fencing stops old replayed messages before state changes',
    durationSec: 32,
    interactionHint: 'Send a fresh ticket (#6) to advance the watermark, or replay stale ticket (#2) to watch it bounce.',
    deepNoteTitle: '4dOS Monotone Epoch Fencing',
    deepNoteCode: '∀ e ≤ watermark : state′ = state (zero-mutation trap)',
    deepNoteBody:
      'Many real-world attacks do not break math at all—they simply capture yesterday’s valid message and play it back today. CQNL pairs every step with a strictly increasing epoch number and a watermark gate (opcodes 0x5 EPOCH & 0x6 WM). Equal or older tickets are turned away before any register changes.',
    beats: [
      {
        id: 'c4-b1',
        weight: 0.33,
        text: 'Imagine a friendly bridge keeper who writes down the highest ticket number seen today. When ticket five arrives after ticket four, the gate opens smoothly and the chalk line moves up to five.',
      },
      {
        id: 'c4-b2',
        weight: 0.36,
        text: 'Now suppose someone copies yesterday’s ticket number two—or sends ticket five a second time—and tries slipping it through the line. Because it is not strictly greater than the watermark, the fence blocks it instantly without altering anything inside.',
      },
      {
        id: 'c4-b3',
        weight: 0.31,
        text: 'History stays readable and forward-moving. Nothing gets secretly overwritten, and nothing from the past can quietly rewrite your present.',
      },
    ],
    linkedAction: { kind: 'walk', label: 'Inspect Time & Order Face' },
  },
  {
    id: 'avalanche-seal',
    order: '05',
    labTag: 'Incrypt Lab · Integrity',
    accent: 'veridian',
    title: 'One Changed Bead, New Charm',
    subtitle: 'How deterministic seals make silent tampering impossible to hide',
    durationSec: 33,
    interactionHint: 'Click “Swap One Word” or “Flip 0xC8 → 0xC9” to watch the live FNV-1a seal avalanche.',
    deepNoteTitle: 'Avalanche Property & Freestanding C11 Engine',
    deepNoteCode: 'Atrium mirror: 32-bit FNV-1a · Lab engine: SHA-256 & HMAC (MALLOC=0)',
    deepNoteBody:
      'A tiny edit—even flipping one single bit—must scramble the resulting cryptographic digest completely so tampering cannot blend in. The Atrium demonstrates this live with deterministic FNV-1a seals, while Incrypt Lab lets you inspect full SHA-256, HMAC, and freestanding C11 source code with zero dynamic allocation and zero floating-point math.',
    beats: [
      {
        id: 'c5-b1',
        weight: 0.31,
        text: 'Now step across the sunlit hall into Incrypt Lab. Here, exact numbers become fingerprints for messages, recipes, contracts, and memories traveling across noisy wires.',
      },
      {
        id: 'c5-b2',
        weight: 0.37,
        text: 'Think of a charm woven from three words: SUN, LEAF, WAVE. Pass it through a mathematical prism and out shines a unique code. Change just one word—or quietly flip a single invisible bit—and the entire code scrambles like light scattering through cut glass.',
      },
      {
        id: 'c5-b3',
        weight: 0.32,
        text: 'You never have to guess whether a message was bumped in transit, or blindly trust a little padlock icon. Anyone, anywhere, can check the seal directly.',
      },
    ],
    linkedAction: { kind: 'arcade', game: 'quorum', label: 'Play Quorum Seal' },
  },
  {
    id: 'witness-quorum',
    order: '06',
    labTag: 'Incrypt Lab · Consensus',
    accent: 'veridian',
    title: 'No Single Boss Decides Truth',
    subtitle: 'Shared agreement across independent witnesses—and pausing when uncertain',
    durationSec: 34,
    interactionHint: 'Click any witness orb (North, East, South, West) to toggle Trust vs Corrupted, or test self_certified = 1.',
    deepNoteTitle: 'Fail-Closed Quorum & Non-Self-Certification',
    deepNoteCode: 'quorum ≥ 3/4 · self_certified = 0 · 44:16:4 holon spine',
    deepNoteBody:
      'Incrypt Lab projects a 5D penteract down through a chiral quotient to a compact 1D holon spine (44:16:4 topology). Six live nodes pass signed frames where no node may certify its own honesty (self_certified = 0). If corrupted or stale relays drop honest witnesses below 3/4, delivery pauses fail-closed instead of guessing.',
    beats: [
      {
        id: 'c6-b1',
        weight: 0.32,
        text: 'If one single computer declares itself the boss of truth, everyone else has to obey. That breaks our atrium rule: no masters, no slaves.',
      },
      {
        id: 'c6-b2',
        weight: 0.37,
        text: 'So Incrypt gathers independent witnesses in a ring. Three out of four honest copies must match the exact seal and epoch before a message moves forward—and no messenger is ever allowed to sign its own permission slip.',
      },
      {
        id: 'c6-b3',
        weight: 0.31,
        text: 'Try breaking two witnesses right now. Notice how the ring refuses to rush a bad guess. Pausing honestly is always safer than pretending to agree.',
      },
    ],
    linkedAction: { kind: 'arcade', game: 'quorum', label: 'Guard the Ring in Quorum Seal' },
  },
  {
    id: 'honest-gates',
    order: '07',
    labTag: 'Both Labs · Integrity',
    accent: 'brass',
    title: 'The Courage to Say “Not Yet”',
    subtitle: 'Why five green doors never disguise two questions left honestly open',
    durationSec: 32,
    interactionHint: 'Click “Try to Force H = 1” to see why honest science refuses to fake a green checkmark.',
    deepNoteTitle: 'Seven-Gate Conjunction & Disclosed Boundaries',
    deepNoteCode: 'H = N ∧ E ∧ I ∧ C ∧ R ∧ V ∧ A · V, A = NOT_RUN → H = 0',
    deepNoteBody:
      'CQNL Lab tracks seven gates together using logical AND. Local tests pass, yet Gate V (Lean 4 formal verification) and Gate A (sky130 physical silicon) stay openly labeled NOT_RUN—keeping overall H = 0. Alongside that ledger sit 23 audited Special Cases and 10 exploit-to-fix comparisons published verbatim.',
    beats: [
      {
        id: 'c7-b1',
        weight: 0.32,
        text: 'Here is the quiet superpower uniting both labs: honesty about what has not been finished yet. Seven archways stand in a row, and every single one must open before a big promise counts as proven.',
      },
      {
        id: 'c7-b2',
        weight: 0.37,
        text: 'Five gates pass right here in software. Two remain open outlines—formal mathematical proof in Lean 4, and physical silicon fabrication. Rather than slapping green paint over unfinished stone, both labs proudly print H equals zero.',
      },
      {
        id: 'c7-b3',
        weight: 0.31,
        text: 'A demo on your screen is wonderful for learning—datum—yet it is never the same as a finished physical chip—factum. Naming the gap is how real science earns trust.',
      },
    ],
    linkedAction: { kind: 'arcade', game: 'covalent', label: 'Reflect inside Covalent' },
  },
  {
    id: 'why-it-matters',
    order: '08',
    labTag: 'Why It Matters · You',
    accent: 'brass',
    title: 'Why This Matters to Your Life',
    subtitle: 'Your family, your voice, your curiosity—and an invitation to stay awhile',
    durationSec: 34,
    interactionHint: 'Choose where to wander next—the six lab faces, the playable arcade, or the Welcome guide.',
    deepNoteTitle: 'From Caesar Ciphers to Today’s Commons',
    deepNoteCode: 'Caesar → 6502 1-byte bank gate → Q16.16 WASM & C11',
    deepNoteBody:
      'Every thread in this story—from Roman letter-shifts and 1-byte bank gates to modern deterministic WebAssembly—serves one personal stake: keeping the tools that hold your savings, health records, art, and conversations understandable to ordinary people, not locked inside black boxes owned by distant masters.',
    beats: [
      {
        id: 'c8-b1',
        weight: 0.34,
        text: 'So why does a tiny four-bit quadbit or a three-of-four witness ring matter to you personally? Because invisible math runs behind your family messages, your paycheck, your local hospital, the bridges you cross, and the creative work you share.',
      },
      {
        id: 'c8-b2',
        weight: 0.35,
        text: 'When numbers drift silently, when old approvals replay, or when systems ask for blind obedience behind shiny green checkmarks, ordinary people pay the price. Transparent, bounded, honest rules hand agency right back to you.',
      },
      {
        id: 'c8-b3',
        weight: 0.31,
        text: 'Stay awhile inside The Atrium. Walk the six adaptive lab faces, play a quiet round in the arcade, test every rule by hand—and whenever curiosity sparks deeper, step straight through into CQNL Lab or Incrypt Lab. You belong here.',
      },
    ],
    linkedAction: { kind: 'walk', label: 'Walk the Six Lab Faces' },
  },
];

export function getActiveBeat(
  chapter: StoryChapter,
  progress01: number
): { index: number; beat: StoryBeat } {
  const clamped = Math.max(0, Math.min(0.9999, progress01));
  const totalWeight = chapter.beats.reduce((sum, b) => sum + b.weight, 0) || 1;
  let cursor = 0;
  for (let i = 0; i < chapter.beats.length; i++) {
    const share = chapter.beats[i].weight / totalWeight;
    cursor += share;
    if (clamped < cursor) {
      return { index: i, beat: chapter.beats[i] };
    }
  }
  return {
    index: chapter.beats.length - 1,
    beat: chapter.beats[chapter.beats.length - 1],
  };
}

export function getChapterNarrationText(chapter: StoryChapter): string {
  return chapter.beats.map((b) => b.text).join(' ');
}

export function getTotalStoryDurationSec(): number {
  return STORY_CHAPTERS.reduce((sum, c) => sum + c.durationSec, 0);
}

export function formatStoryTime(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${mins}:${rem.toString().padStart(2, '0')}`;
}

export function createInitialStoryProgress(): StoryProgressState {
  return {
    lastChapterIndex: 0,
    completedIds: [],
  };
}

export function loadStoryProgress(): StoryProgressState {
  if (typeof window === 'undefined') return createInitialStoryProgress();
  try {
    const raw = window.localStorage.getItem(STORY_STORAGE_KEY);
    if (!raw) return createInitialStoryProgress();
    const parsed = JSON.parse(raw) as Partial<StoryProgressState>;
    const validIds = new Set<string>(STORY_CHAPTERS.map((c) => c.id));
    const idx =
      typeof parsed.lastChapterIndex === 'number' &&
      parsed.lastChapterIndex >= 0 &&
      parsed.lastChapterIndex < STORY_CHAPTERS.length
        ? Math.floor(parsed.lastChapterIndex)
        : 0;
    const completedIds = Array.isArray(parsed.completedIds)
      ? parsed.completedIds.filter((id): id is StoryChapterId => validIds.has(id))
      : [];
    return {
      lastChapterIndex: idx,
      completedIds: Array.from(new Set(completedIds)),
    };
  } catch {
    return createInitialStoryProgress();
  }
}

export function persistStoryProgress(progress: StoryProgressState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORY_STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors
  }
}
