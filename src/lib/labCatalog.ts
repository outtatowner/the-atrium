export type LabId = 'cqnl' | 'incrypt';

export type LensId =
  | 'preschool'
  | 'kid'
  | 'student'
  | 'builder'
  | 'engineer'
  | 'researcher';

export type CuriosityId =
  | 'visuals'
  | 'secrets'
  | 'numbers'
  | 'history'
  | 'honesty'
  | 'code';

export interface LensOption {
  id: LensId;
  label: string;
  shortLabel: string;
  audience: string;
  toneSummary: string;
}

export interface CuriosityOption {
  id: CuriosityId;
  label: string;
  prompt: string;
  description: string;
}

export interface LabDestination {
  id: string;
  lab: LabId;
  labName: string;
  title: string;
  navPath: string;
  url: string;
  minutes: number;
  summary: string;
  tags: CuriosityId[];
  bestForLenses: LensId[];
  lensNotes: Record<LensId, string>;
  firstTry: string;
  whatIsInside: string[];
  mirrorLinks?: { label: string; url: string }[];
}

export const LAB_URLS = {
  cqnl: 'https://cqnl-lab.ai.studio/',
  incrypt: 'https://incrypt-lab.ai.studio/',
  cqnlGithub: 'https://github.com/outtatowner/CQNL-Lab.git',
  cqnlLlms: 'https://cqnl-lab.ai.studio/llms.txt',
  cqnlLlmsFull: 'https://cqnl-lab.ai.studio/llms-full.txt',
  cqnlManifest: 'https://cqnl-lab.ai.studio/release-manifest.json',
  cqnlChecksums: 'https://cqnl-lab.ai.studio/SHA256SUMS.txt',
  cqnlHolon: 'https://cqnl-lab.ai.studio/cqnl-holon.html',
  incryptLlms: 'https://incrypt-lab.ai.studio/llms.txt',
} as const;

export const LENS_OPTIONS: LensOption[] = [
  {
    id: 'preschool',
    label: 'Pre-School',
    shortLabel: 'Early',
    audience: 'Ages 3–6 & families reading together',
    toneSummary: 'Pictures, rhythm, simple counting, and clear yes-or-no rules.',
  },
  {
    id: 'kid',
    label: 'Curious Kid',
    shortLabel: 'Kid',
    audience: 'Ages 7–12 & hands-on explorers',
    toneSummary: 'Watch glowing signals move, break a rule on purpose, and see it catch mistakes.',
  },
  {
    id: 'student',
    label: 'Student',
    shortLabel: 'Student',
    audience: 'High school, college & self-taught learners',
    toneSummary: 'Connect everyday apps to real fixed-point arithmetic, hashing, and networking.',
  },
  {
    id: 'builder',
    label: 'Builder',
    shortLabel: 'Builder',
    audience: 'Makers, designers, artists & curious generalists',
    toneSummary: 'See why old software hides silent faults and how clean rules keep work trustworthy.',
  },
  {
    id: 'engineer',
    label: 'Engineer',
    shortLabel: 'Engineer',
    audience: 'Systems, C++, Qt, embedded & security engineers',
    toneSummary: 'Inspect 4-bit opcodes, Q16.16 WASM, moc-less Qt<T>, SHA-256, and ISA quirks directly.',
  },
  {
    id: 'researcher',
    label: 'Researcher',
    shortLabel: 'Researcher',
    audience: 'Formal-methods, cryptography & computer-architecture peers',
    toneSummary: 'Audit every disclosed failure mode, release hash, and honest unverified boundary.',
  },
];

export const CURIOSITY_OPTIONS: CuriosityOption[] = [
  {
    id: 'visuals',
    label: 'Visual worlds & motion',
    prompt: 'I want to watch ideas move before reading equations.',
    description: 'Interactive 3D+t electron flows, telescoping rings, and living diagrams.',
  },
  {
    id: 'secrets',
    label: 'Secrets, trust & messages',
    prompt: 'I want to see how computers keep messages honest on a wire.',
    description: 'Signed frames, tampering checks, encryption myths, and fail-closed seals.',
  },
  {
    id: 'numbers',
    label: 'Numbers that never drift',
    prompt: 'I want to know why 0.1 + 0.2 surprises computers and how fixed-point stops it.',
    description: 'Deterministic Q16.16 integer math, overflow traps, and replay rules.',
  },
  {
    id: 'history',
    label: 'Old computers & history',
    prompt: 'I want to trace ideas from ancient ciphers to 6502 chips to modern C.',
    description: 'Caesar ciphers, 1-byte bank gates, OSI layers, and computing lineage.',
  },
  {
    id: 'honesty',
    label: 'Honest bugs & open proofs',
    prompt: 'I am skeptical — show me the flaws, edge cases, and what is not proven yet.',
    description: '23 audited Special Cases, 10 exploit comparisons, and strict self_certified = 0.',
  },
  {
    id: 'code',
    label: 'Code I can take home',
    prompt: 'I want standalone WebAssembly, C11, and C++17 bundles to run locally.',
    description: 'Tiny freestanding binaries, moc-less Qt<T> packages, and SHA-256 manifests.',
  },
];

export const LAB_DESTINATIONS: LabDestination[] = [
  {
    id: 'cqnl-concept-3d',
    lab: 'cqnl',
    labName: 'CQNL Lab',
    title: 'Concept 3D+t',
    navPath: 'Top bar → Concept 3D+t',
    url: 'https://cqnl-lab.ai.studio/',
    minutes: 6,
    summary:
      'Watch a 4-bit signal travel left-to-right from t0 to t5 across conceptual sky130 silicon layers and the 4dOS epoch fence.',
    tags: ['visuals', 'numbers'],
    bestForLenses: ['preschool', 'kid', 'student', 'builder'],
    lensNotes: {
      preschool: 'Follow the bright light moving across stepping stones from start to finish.',
      kid: 'Press ADD, MUL, and OVFL to watch the light stop safely when a number gets too big.',
      student: 'Walk the 6-step linear journey linking fixed-point Q16.16 math to ACCEPT, DENY, and DEFER verdicts.',
      builder: 'Compare old overwritten state stacks directly against append-only Q16.16 lineage.',
      engineer: 'Inspect the 730-byte WASM opcode injection (0x0..0x7) mapped onto layered geometry.',
      researcher: 'Examine how conceptual ray algebra separates visualization from GDS/DRC sign-off (datum != factum).',
    },
    firstTry: 'Click “OVFL” inside the mini-terminal and watch the signal refuse to corrupt the result.',
    whatIsInside: [
      '6-step linear guided journey (Quadbit & Q16.16 through Audit & Practice)',
      'Old Stack vs. CQNL Native comparison cards',
      'Live epoc_matrix.wasm electron path stepper',
    ],
  },
  {
    id: 'cqnl-gate-ledger',
    lab: 'cqnl',
    labName: 'CQNL Lab',
    title: 'Gate Ledger',
    navPath: 'Top bar → Gate Ledger',
    url: 'https://cqnl-lab.ai.studio/',
    minutes: 5,
    summary:
      'Inspect the 7-gate conjunction (H = N ∧ E ∧ I ∧ C ∧ R ∧ V ∧ A) showing exactly which claims are tested and which honestly stay unverified.',
    tags: ['honesty', 'numbers'],
    bestForLenses: ['student', 'builder', 'engineer', 'researcher'],
    lensNotes: {
      preschool: 'A checklist that says “I checked this” and never pretends when something is still a question.',
      kid: 'Think of seven locked doors—every single door must open before a big promise counts.',
      student: 'Learn why honest science separates what ran locally from what still needs formal proof.',
      builder: 'See how a single unverified gate keeps overall status openly at H = 0 instead of hiding behind green badges.',
      engineer: 'Audit Gate V (Lean 4) and Gate A (sky130) explicitly marked NOT_RUN alongside checked local gates.',
      researcher: 'Verify strict non-self-certification invariants (self_certified = 0, H = 0) across the conjunction.',
    },
    firstTry: 'Notice why Gate V and Gate A display NOT_RUN rather than simulated pass badges.',
    whatIsInside: [
      'Seven-gate conjunction table (N, E, I, C, R, V, A)',
      'ACCEPT, DENY, and DEFER verdict semantics',
      'Clear boundary between host checks and physical silicon',
    ],
  },
  {
    id: 'cqnl-vm-scrubber',
    lab: 'cqnl',
    labName: 'CQNL Lab',
    title: 'VM & Scrubber',
    navPath: 'Top bar → VM & Scrubber',
    url: 'https://cqnl-lab.ai.studio/',
    minutes: 8,
    summary:
      'Step through the deterministic Q16.16 WebAssembly VM register by register (r0..r7) and watch stale epochs trap with zero state mutation.',
    tags: ['numbers', 'code', 'honesty'],
    bestForLenses: ['kid', 'student', 'engineer', 'researcher'],
    lensNotes: {
      preschool: 'Count up cleanly one step at a time—and rewind if you want to look again.',
      kid: 'Try sending an old ticket number twice and watch the gatekeeper politely block the repeat.',
      student: 'See exact Q16.16 hex and decimal representations side by side as instructions execute.',
      builder: 'Rewind execution state like a tape deck to confirm every step produces the same outcome.',
      engineer: 'Trace 0x1 LDI, 0x2 ADD, 0x4 MUL, 0x5 EPOCH, and 0x6 WM with fail-closed zero-mutation traps.',
      researcher: 'Verify monotone epoch fencing and BAN3 clamping (±0.4375 = ±0x7000) in the 730-byte WASM VM.',
    },
    firstTry: 'Step one instruction forward, trigger an old epoch, and verify registers stay unchanged.',
    whatIsInside: [
      'Registers r0..r7 in exact Q16.16 hex and decimal',
      'Zero-mutation fail-closed trap inspection',
      'Hand-assembled 730-byte WebAssembly v1 runtime',
    ],
  },
  {
    id: 'cqnl-ide-chip',
    lab: 'cqnl',
    labName: 'CQNL Lab',
    title: 'IDE & Chip Lab',
    navPath: 'Top bar → IDE & Chip Lab',
    url: 'https://cqnl-lab.ai.studio/',
    minutes: 10,
    summary:
      'Edit and inspect the 8 active 4-bit opcodes, (. ASM (. LISP ())) holon closures, and conceptual sky130 EPOC slices.',
    tags: ['numbers', 'code', 'history'],
    bestForLenses: ['student', 'engineer', 'researcher'],
    lensNotes: {
      preschool: 'See the tiny building blocks stacked like colored layers inside a computer brain.',
      kid: 'Read a tiny 8-word computer language and see how computers turn short rules into action.',
      student: 'Connect human-readable instructions directly to 4-bit opcodes and layered chip geometry.',
      builder: 'Explore how minimal instruction vocabularies stay readable from top to bottom.',
      engineer: 'Inspect 8 active opcodes (0x0 NOP to 0x7 EMIT) and conceptual EPOC slices without libc or float.',
      researcher: 'Examine L0 → L3 emission mapping (EPOC_CODEBASE_ROOT to HOMOSTAT_SIEBIE) and BAN3 constraints.',
    },
    firstTry: 'Compare the 8-opcode table to typical bloated instruction sets.',
    whatIsInside: [
      '8 active 4-bit opcodes (NOP, LDI, ADD, SUB, MUL, EPOCH, WM, EMIT)',
      'Conceptual sky130 EPOC slice diagrams',
      '(. ASM (. LISP ())) holon notation inspector',
    ],
  },
  {
    id: 'cqnl-native-net',
    lab: 'cqnl',
    labName: 'CQNL Lab',
    title: 'Native Net',
    navPath: 'Top bar → Native Net',
    url: 'https://cqnl-lab.ai.studio/',
    minutes: 7,
    summary:
      'Walk the bridge between the classic OSI L7→L1 networking stack and CQNL interposers and transposers.',
    tags: ['history', 'secrets', 'code'],
    bestForLenses: ['student', 'builder', 'engineer'],
    lensNotes: {
      preschool: 'Watch a letter travel through careful helpers from one friend to another.',
      kid: 'Follow a message wrapping up in neat envelopes so it arrives safely at the right room.',
      student: 'See how textbook OSI layers map onto explicit deterministic interposers and transposers.',
      builder: 'Understand how old software talks safely to new deterministic systems without a total rewrite.',
      engineer: 'Examine OSI L7→L1 boundaries alongside the 10 OS use cases and transposer adapter model.',
      researcher: 'Compare legacy implicit protocol layers against explicit boundary-fenced message transposition.',
    },
    firstTry: 'Match one familiar layer (like HTTP or TCP) to its transposer boundary.',
    whatIsInside: [
      'OSI L7→L1 to Interposer/Transposer mapping',
      '10 OS use cases explained side by side',
      'Old vs. new networking concept comparisons',
    ],
  },
  {
    id: 'cqnl-qt-lab',
    lab: 'cqnl',
    labName: 'CQNL Lab',
    title: 'Qt<T> C++ Lab',
    navPath: 'Top bar → Qt<T> C++ Lab',
    url: 'https://cqnl-lab.ai.studio/',
    minutes: 12,
    summary:
      'Explore moc-less Qt<T> / Qt6 C++17 packages (118 files across 3 MIT bundles), the 4dOS Workstation, and the standalone 5D→1D WASM Holon.',
    tags: ['code', 'visuals'],
    bestForLenses: ['builder', 'engineer', 'researcher'],
    lensNotes: {
      preschool: 'Peek at the toolbox grown-ups use to build clean, snappy windows without extra clutter.',
      kid: 'See a tiny pocket-sized computer screen built from just a few thousand bytes.',
      student: 'Learn how C++17 templates can replace heavy code-generation steps.',
      builder: 'Inspect real portable artifacts you can verify with SHA-256 and run offline.',
      engineer: 'Download cqnl_qt6_mocless_holon_standalone, qt_mocless_T_export, and 4dOS_EPOC_workstation_runtime.',
      researcher: 'Inspect the 6,401-byte native Holon WASM and explicit boundary separating the freestanding core from Qt<T>.',
    },
    firstTry: 'Open the standalone 5D→1D Holon link below or inspect qt-packages-manifest.json.',
    whatIsInside: [
      '3 MIT C++17 bundles (118 files total)',
      'Standalone 6,401-byte 5D→1D native Holon WASM',
      'Slim 3,403-byte O_Ebbe workstation runtime',
    ],
    mirrorLinks: [
      { label: 'Standalone Holon', url: LAB_URLS.cqnlHolon },
      { label: 'Release Manifest', url: LAB_URLS.cqnlManifest },
      { label: 'SHA-256 Sums', url: LAB_URLS.cqnlChecksums },
    ],
  },
  {
    id: 'cqnl-docs-all-ages',
    lab: 'cqnl',
    labName: 'CQNL Lab',
    title: 'Documentation & All-Ages Tutors',
    navPath: 'Top bar → Documentation',
    url: 'https://cqnl-lab.ai.studio/',
    minutes: 10,
    summary:
      'Read 163 indexed holons across 6 sections with 20 interactive quizzes and a 6-level lens spanning Pre-School to Researcher.',
    tags: ['history', 'visuals', 'numbers'],
    bestForLenses: ['preschool', 'kid', 'student', 'builder'],
    lensNotes: {
      preschool: 'Use the Pre-School reading lens so every idea sounds warm, short, and clear.',
      kid: 'Try the 20 quick quizzes to test what you spotted on your walk.',
      student: 'Work through the 4dOS Guide, 6 learning modules, and 4 math transposition stories.',
      builder: 'Browse the 8 new and 12 obsoleted concepts to see the whole mental shift in one place.',
      engineer: 'Jump straight to 06 · MIG for migration notes from C++/Qt/embedded stacks.',
      researcher: 'Cross-reference all 163 indexed sub-components with the plain-text llms-full.txt mirror.',
    },
    firstTry: 'Switch the reading lens inside Documentation to compare the exact same concept at two ages.',
    whatIsInside: [
      '6 sections / 163 sub-components / 20 quizzes',
      '6-level all-ages lenses (Pre-School to Researcher)',
      '4dOS Guide, 4 math transposition stories, and Textbook',
    ],
    mirrorLinks: [
      { label: 'llms.txt', url: LAB_URLS.cqnlLlms },
      { label: 'llms-full.txt', url: LAB_URLS.cqnlLlmsFull },
    ],
  },
  {
    id: 'cqnl-special-cases',
    lab: 'cqnl',
    labName: 'CQNL Lab',
    title: 'Special Cases (23) & Errors to Fixes (10)',
    navPath: 'Documentation → Special Cases / Errors to Fixes',
    url: 'https://cqnl-lab.ai.studio/',
    minutes: 12,
    summary:
      'Every freestanding assembly quirk, AVX2 truncation bug, Verilog MMIO timing hazard, and 10 pre-CQNL exploit comparisons laid bare verbatim.',
    tags: ['honesty', 'code'],
    bestForLenses: ['engineer', 'researcher', 'student'],
    lensNotes: {
      preschool: 'Even smart builders write down their oops-moments so everyone learns together.',
      kid: 'A detective board of 23 tricky puzzles and 10 sneaky computer tricks—all explained out in the open.',
      student: 'See real bugs across x86, ARM, RISC-V, and math side by side with how they get fixed.',
      builder: 'A rare culture of radical honesty: weaknesses are featured up front instead of buried in footnotes.',
      engineer: 'Inspect SC-ISA-01..05, SC-SIMD-01..02, SC-RTL-01..02, and E2F-01..10 exploit comparisons.',
      researcher: 'Audit AVX2 0x70000000*2 wrap, RISC-V64 blt/bltu divergence, and MMIO 0x40009000 hazards.',
    },
    firstTry: 'Start with E2F-01 to see a concrete exploit side by side with its prevention pattern.',
    whatIsInside: [
      '23 audited Special Cases (ISA, SIMD, RTL, Arith, Qt, Sys)',
      '10 Pre-CQNL Exploit → CQNL Prevention comparisons',
      'Honest verification limits for every single case',
    ],
    mirrorLinks: [
      { label: 'Source Repository', url: LAB_URLS.cqnlGithub },
    ],
  },
  {
    id: 'incrypt-mesh-sim',
    lab: 'incrypt',
    labName: 'Incrypt Lab',
    title: 'Mesh Sim & Live Wire Proof',
    navPath: 'Top bar → Mesh Sim',
    url: 'https://incrypt-lab.ai.studio/',
    minutes: 7,
    summary:
      'Watch a 5D penteract project down to a 1D holon spine—then observe six live nodes exchange signed frames where tampering fails closed.',
    tags: ['visuals', 'secrets'],
    bestForLenses: ['preschool', 'kid', 'student', 'builder'],
    lensNotes: {
      preschool: 'Watch the shimmering nested rings turn gently like a glass wind-chime.',
      kid: 'Six glowing friends pass sealed notes—try breaking one note and watch the others say no!',
      student: 'Connect geometric dimensional projection (5D→1D) with real signed message verification.',
      builder: 'See “Live Proof on the Wire” demonstrate why silent corruption is caught immediately.',
      engineer: 'Trace quorum >= 3/4 agreement and fail-closed frame rejection across 6 communicating nodes.',
      researcher: 'Examine the 5D→4D→3D→2D chiral quotient→1D holon spine projection with self_certified = 0.',
    },
    firstTry: 'Click “02 · Live Proof on the Wire” on the main stage and intentionally break one frame.',
    whatIsInside: [
      'Interactive 5D penteract to 1D holon spine canvas',
      '6 live nodes exchanging signed frames',
      'Old World → CQNL Native sparks (Encryption, Email, Money, Accounts)',
    ],
  },
  {
    id: 'incrypt-heart-crypto',
    lab: 'incrypt',
    labName: 'Incrypt Lab',
    title: 'Heart of Cryptography & Historical Canon',
    navPath: 'Top bar → Learn',
    url: 'https://incrypt-lab.ai.studio/',
    minutes: 9,
    summary:
      'Walk from Caesar ciphers to a 1-byte 6502 bank gate to modern C11—and compare how encryption, email, and databases look in CQNL-native apps.',
    tags: ['history', 'secrets', 'visuals'],
    bestForLenses: ['preschool', 'kid', 'student', 'builder'],
    lensNotes: {
      preschool: 'A storybook about how people passed secret letters long before computers existed.',
      kid: 'Try stepping through an old-school 6502 gate that works on just a single byte of memory.',
      student: 'Perfect companion for networking and security courses covering ciphers through modern protocols.',
      builder: 'See why one vague padlock icon hides broken rules—and what honest admission seals look like.',
      engineer: 'Walk legacy protocols alongside freestanding C11 invariants and historical bank-gate logic.',
      researcher: 'Compare classical substitution history against modern provenance chains and zero-float constraints.',
    },
    firstTry: 'Open “03 · Historical Canon” to trace Caesar → 6502 → C11 in one continuous thread.',
    whatIsInside: [
      '01 · Heart of Cryptography (1D ↔ 5D & Old → New)',
      '03 · Historical Canon (Caesar → 6502 1-byte bank gate → C11)',
      'Plain-language textbook reference',
    ],
  },
  {
    id: 'incrypt-inside-engine',
    lab: 'incrypt',
    labName: 'Incrypt Lab',
    title: 'Inside the Engine (SHA-256, HMAC & C Source)',
    navPath: 'Top bar → Labs',
    url: 'https://incrypt-lab.ai.studio/',
    minutes: 11,
    summary:
      'Inspect real SHA-256 digests, HMAC verification, Q16.16 rings, and download the freestanding C11 source code.',
    tags: ['secrets', 'numbers', 'code'],
    bestForLenses: ['student', 'engineer', 'researcher'],
    lensNotes: {
      preschool: 'Every secret box gets a unique fingerprint—change one dot and the fingerprint changes completely.',
      kid: 'Type a tiny tweak into a message and watch its secret fingerprint scramble right away.',
      student: 'Hands-on visual playground for SHA-256, HMAC, and deterministic Q16.16 arithmetic rings.',
      builder: 'Explore how verifiable provenance turns vague trust claims into checkable fingerprints.',
      engineer: 'Inspect the freestanding incrypt C11 implementation (MALLOC = 0, NO_FLOAT, NO_LIBC).',
      researcher: 'Review s32 audit notes, SHA congruence duel metrics, and verified release checksums.',
    },
    firstTry: 'Open “04 · Inside the Engine” to inspect SHA-256 and HMAC side by side.',
    whatIsInside: [
      'Visual SHA-256 and HMAC workbench',
      'Q16.16 modular ring inspection',
      'Downloadable freestanding C source package',
    ],
    mirrorLinks: [
      { label: 'Incrypt llms.txt', url: LAB_URLS.incryptLlms },
    ],
  },
  {
    id: 'incrypt-interactive-suite',
    lab: 'incrypt',
    labName: 'Incrypt Lab',
    title: 'Interactive Suite & Holon Sleigh',
    navPath: 'Top bar → Interactive Suite / Test Suite',
    url: 'https://incrypt-lab.ai.studio/',
    minutes: 8,
    summary:
      'Connect old software concepts to CQNL, run the Test Suite checks, and play the Holon Sleigh 2.5D+t ASCII routing terminal (44:16:4).',
    tags: ['visuals', 'code', 'honesty'],
    bestForLenses: ['kid', 'student', 'builder', 'engineer'],
    lensNotes: {
      preschool: 'Tap along to the beat and help little messages slide safely down their tracks!',
      kid: 'Play Holon Sleigh using TAP (Space) and SCRUB to route messages on beat and reach quorum!',
      student: 'Turn routing, quorum (>= 3/4), and return-scrubbing into something you feel with your hands.',
      builder: 'Bridge legacy tools to CQNL-native patterns through hands-on play and clear pass/fail tests.',
      engineer: 'Run the Test Suite alongside the 44:16:4 ASCII terminal tracking PREV_TAG 0x51E16001.',
      researcher: 'Inspect the self_cert=0, NO_FLOAT Test Suite assertions directly inside the browser.',
    },
    firstTry: 'Tap Space on beat in the Holon Sleigh mini-terminal, then switch to Test Suite.',
    whatIsInside: [
      'Holon Sleigh 2.5D+t ASCII rhythm/routing terminal (44:16:4)',
      'Legacy software bridge guide',
      'Browser-native Test Suite assertions',
    ],
  },
];
