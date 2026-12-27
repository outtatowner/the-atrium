import { HWA_CONCEPT_NODES, HwaWing, Vec3 } from './volumetricAtrium';
import { BE100_CARETAKER_ELEMENT } from './be100Caretaker';
import type { LabId, LensId } from './labCatalog';

export interface Vec5 {
  x: number;
  y: number;
  z: number;
  w: number;
  v: number;
}

export interface Rotation5D {
  xw: number;
  yv: number;
  zw: number;
  wv: number;
  xy: number;
}

export interface HwaSubConcept {
  name: string;
  detail: string;
}

export interface HwaUseCase {
  domain: string;
  example: string;
}

export type ArtworkMotif =
  | 'q16_lattice'
  | 'ban3_clamp'
  | 'avalanche_grid'
  | 'quorum_mesh'
  | 'epoch_timeline'
  | 'gate_ledger'
  | 'wasm_qt_stack'
  | 'holon_spine'
  | 'lineage_strata'
  | 'charter_commons';

export interface HwaWallArtwork {
  id: string;
  code: string;
  title: string;
  shortTitle: string;
  wing: HwaWing;
  lab: LabId | 'joint';
  motif: ArtworkMotif;
  accentHex: string;
  secondaryHex: string;
  // Architectural placement inside the Atrium hall
  wall: 'north' | 'west' | 'east';
  position: Vec3;
  rotationY: number;
  width: number;
  height: number;
  invariant: string;
  relatedNodeId: string;
  summaryByLens: Record<LensId, string>;
  deepExplanation: string;
  subConcepts: HwaSubConcept[];
  useCases: HwaUseCase[];
  labNote: string;
  arcadeGame?: 'signal' | 'quorum' | 'covalent' | 'untopia';
  roomId?: string;
}

export interface MonumentDetailSupplement {
  deepExplanation: string;
  subConcepts: HwaSubConcept[];
  useCases: HwaUseCase[];
  labNote: string;
}

export type InspectableKind = 'monument' | 'artwork' | 'ceiling' | 'caretaker';

export interface InspectableElement {
  id: string;
  kind: InspectableKind;
  code: string;
  title: string;
  shortTitle: string;
  wing: HwaWing;
  lab: LabId | 'joint';
  accentHex: string;
  invariant: string;
  summaryByLens: Record<LensId, string>;
  deepExplanation: string;
  subConcepts: HwaSubConcept[];
  useCases: HwaUseCase[];
  labNote: string;
  walkTarget?: Vec3;
  roomId?: string;
  arcadeGame?: 'signal' | 'quorum' | 'covalent' | 'untopia';
}

// ---------------------------------------------------------------------------
// 5D Penteract ("Outside of the Cage") pure mathematics
// ---------------------------------------------------------------------------

export function generatePenteract5D(): { vertices: Vec5[]; edges: [number, number][] } {
  const vertices: Vec5[] = [];
  for (let i = 0; i < 32; i++) {
    vertices.push({
      x: i & 1 ? 1 : -1,
      y: i & 2 ? 1 : -1,
      z: i & 4 ? 1 : -1,
      w: i & 8 ? 1 : -1,
      v: i & 16 ? 1 : -1,
    });
  }
  const edges: [number, number][] = [];
  for (let i = 0; i < 32; i++) {
    for (let bit = 0; bit < 5; bit++) {
      const j = i ^ (1 << bit);
      if (j > i) edges.push([i, j]);
    }
  }
  return { vertices, edges };
}

export function rotate5DPoint(p: Vec5, r: Rotation5D): Vec5 {
  let { x, y, z, w, v } = p;

  const cxy = Math.cos(r.xy);
  const sxy = Math.sin(r.xy);
  const x1 = x * cxy - y * sxy;
  const y1 = x * sxy + y * cxy;
  x = x1;
  y = y1;

  const cxw = Math.cos(r.xw);
  const sxw = Math.sin(r.xw);
  const x2 = x * cxw - w * sxw;
  const w2 = x * sxw + w * cxw;
  x = x2;
  w = w2;

  const hyv = Math.cos(r.yv);
  const syv = Math.sin(r.yv);
  const y3 = y * hyv - v * syv;
  const v3 = y * syv + v * hyv;
  y = y3;
  v = v3;

  const czw = Math.cos(r.zw);
  const szw = Math.sin(r.zw);
  const z4 = z * czw - w * szw;
  const w4 = z * szw + w * czw;
  z = z4;
  w = w4;

  const cwv = Math.cos(r.wv);
  const swv = Math.sin(r.wv);
  const w5 = w * cwv - v * swv;
  const v5 = w * swv + v * cwv;
  w = w5;
  v = v5;

  return { x, y, z, w, v };
}

export function project5DTo3D(p: Vec5, scale = 5.6): Vec3 {
  // First perspective fold: R⁵ -> R⁴ across the 5th axis (v)
  const d5 = Math.max(0.9, 3.6 - p.v);
  const f4 = 3.6 / (d5 * 1.18);
  const x4 = p.x * f4;
  const y4 = p.y * f4;
  const z4 = p.z * f4;
  const w4 = p.w * f4;

  // Second perspective fold: R⁴ -> R³ across the 4th axis (w)
  const d4 = Math.max(0.9, 3.8 - w4);
  const f3 = (scale * 3.8) / (d4 * 2.15);
  return {
    x: x4 * f3,
    y: y4 * f3,
    z: z4 * f3,
  };
}

// ---------------------------------------------------------------------------
// 10 Framed HWA Wall Art Murals (Sub-Concepts & Real-World Use-Cases)
// ---------------------------------------------------------------------------

export const HWA_WALL_ARTWORKS: HwaWallArtwork[] = [
  // North Wall — flanking the brass Apse Portal (4 prominent murals)
  {
    id: 'art-q16-lattice',
    code: 'PLATE 01 · CQNL',
    title: 'Q16.16 Fixed-Point Lattice',
    shortTitle: 'Q16.16 Lattice',
    wing: 'cqnl',
    lab: 'cqnl',
    motif: 'q16_lattice',
    accentHex: '#1B4D89',
    secondaryHex: '#C59A3F',
    wall: 'north',
    position: { x: -14.8, y: 5.0, z: -17.02 },
    rotationY: 0,
    width: 3.8,
    height: 2.9,
    invariant: '1 unit = 65,536 integer ticks · NO_FLOAT',
    relatedNodeId: 'cqnl-q16',
    roomId: 'cqnl-vm-scrubber',
    arcadeGame: 'signal',
    summaryByLens: {
      preschool: 'A crisp checkerboard ruler where every tiny square is the exact same size.',
      kid: 'Why do two computers sometimes disagree on 0.1 + 0.2? This grid cuts every step into equal clicks.',
      student: 'Signed 32-bit Q16.16 splits each integer into 2¹⁶ exact subdivisions, removing cross-CPU rounding drift.',
      builder: 'Your physics, music synthesis, and ledgers replay identically on a phone, laptop, or tiny chip.',
      engineer: 'Bit-exact fixed-point arithmetic (r0..r7) eliminating IEEE-754 rounding-mode divergence and libm variance.',
      researcher: 'Uniform discrete lattice ℤ/2¹⁶ guaranteeing deterministic state transitions across heterogeneous hosts.',
    },
    deepExplanation:
      'Floating-point numbers stretch their spacing depending on how large or small a value is, leaving silent rounding tails like 0.30000000000000004. The Q16.16 lattice locks every single step to 1/65,536 of a unit so two machines running the same instructions arrive at the exact same bit pattern—forever.',
    subConcepts: [
      { name: 'Uniform Grid Spacing', detail: 'Every tick between whole numbers costs exactly 1/65,536—no shifting exponent.' },
      { name: 'Signed Integer Carry', detail: 'The upper 16 bits hold the whole value; the lower 16 bits hold the fraction.' },
      { name: 'Zero Libm Dependency', detail: 'Basic add, sub, and multiply run purely in integer registers with NO_FLOAT.' },
    ],
    useCases: [
      { domain: 'Audio & Synth DSP', example: 'Filters and oscillators that never drift out of tune across different CPUs.' },
      { domain: 'Multiplayer Replays', example: 'Lockstep simulations and cooperative puzzles staying bit-identical worldwide.' },
      { domain: 'Accounting & Metering', example: 'Energy, tax, and fractional credit balances with zero mysterious penny drift.' },
    ],
    labNote: 'Atrium displays an educational mirror; inspect CQNL Lab VM & Scrubber for the 730-byte freestanding WASM module.',
  },
  {
    id: 'art-ban3-clamp',
    code: 'PLATE 02 · CQNL',
    title: 'BAN3 Saturation Rail (±7)',
    shortTitle: 'BAN3 ±7 Rail',
    wing: 'cqnl',
    lab: 'cqnl',
    motif: 'ban3_clamp',
    accentHex: '#2563A8',
    secondaryHex: '#D97706',
    wall: 'north',
    position: { x: -10.2, y: 5.0, z: -17.02 },
    rotationY: 0,
    width: 3.8,
    height: 2.9,
    invariant: 'clamp(v, -7, +7) · DEFER instead of wrap',
    relatedNodeId: 'cqnl-ban3',
    roomId: 'cqnl-vm-scrubber',
    arcadeGame: 'signal',
    summaryByLens: {
      preschool: 'Soft bumpers stop the ball at the fence so it never flips upside down.',
      kid: 'When a number gets too big, regular math wraps around to negative. This rail catches it safely!',
      student: 'Explicit saturation clamps surges at ±7 (±0x7000) and raises a visible DEFER signal.',
      builder: 'Graceful boundaries warn operators instead of silently feeding corrupted numbers downstream.',
      engineer: 'Total saturating arithmetic rejecting modular wrap-around under adversarial or sensor-spike deltas.',
      researcher: 'Bounded signed nibble domain enforcing explicit fault signaling over silent Z/2ⁿ overflow.',
    },
    deepExplanation:
      'In classic binary math, adding 1 to the maximum signed number wraps around to the largest negative number—a bug that has crashed rockets and drained smart contracts. The BAN3 rail turns silent wrap-around into a visible amber DEFER pause while keeping the value safely pinned inside [-7, +7].',
    subConcepts: [
      { name: 'Saturation vs. Wrap', detail: 'Out-of-range impulses pin against the ceiling rail instead of teleporting negative.' },
      { name: 'Explicit DEFER Verdict', detail: 'The gate tells you plainly when a number touched the guardrail.' },
      { name: 'Symmetry Around Zero', detail: 'Equal positive (+7) and negative (-7) headroom keeps balancing math honest.' },
    ],
    useCases: [
      { domain: 'Flight & Drone Control', example: 'Noisy gyro spikes clamp cleanly instead of flipping steering commands backward.' },
      { domain: 'Medical Dosage Pumps', example: 'Software limits reject accidental extreme inputs before actuators move.' },
      { domain: 'Industrial Thermostats', example: 'Faulted sensors trigger safe idle holds rather than runaway heating.' },
    ],
    labNote: 'Scrub the Atrium time slider to t = 1.9 to see the live BAN3 diamond kiss the upper safety bumper.',
  },
  {
    id: 'art-avalanche-grid',
    code: 'PLATE 03 · INCRYPT',
    title: 'Avalanche Seal & Tamper Check',
    shortTitle: 'Avalanche Grid',
    wing: 'incrypt',
    lab: 'incrypt',
    motif: 'avalanche_grid',
    accentHex: '#1B6B56',
    secondaryHex: '#34D399',
    wall: 'north',
    position: { x: 10.2, y: 5.0, z: -17.02 },
    rotationY: 0,
    width: 3.8,
    height: 2.9,
    invariant: '1-bit edit → ~50% seal flip',
    relatedNodeId: 'incrypt-avalanche',
    roomId: 'incrypt-inside-engine',
    arcadeGame: 'quorum',
    summaryByLens: {
      preschool: 'Swap one tiny sticker on a letter and the whole color stamp changes!',
      kid: 'Even changing a single comma scrambles the entire secret fingerprint so sneaky edits jump out.',
      student: 'The avalanche effect spreads one flipped bit across the entire fixed-size cryptographic digest.',
      builder: 'Verify downloaded files or messages directly instead of guessing whether a link was altered.',
      engineer: 'Comparison grid highlighting educational FNV-1a mirror alongside freestanding C11 SHA-256 & HMAC.',
      researcher: 'Diffusion property approximating independent bit-flip probability across the digest space.',
    },
    deepExplanation:
      'Think of a wax seal that remembers every single letter in your note. If anyone changes "100" to "109", a single character flip cascades into a completely different pattern of bits across the whole digest—making silent tampering impossible to hide.',
    subConcepts: [
      { name: 'Strict Bit Diffusion', detail: 'Every input bit influences every region of the output seal.' },
      { name: 'Fixed-Length Fingerprint', detail: 'A postcard and an encyclopedia both produce a compact, inspectable digest.' },
      { name: 'Honest Mirror Label', detail: 'Atrium uses FNV-1a for instant play; Incrypt Lab exposes real SHA-256 & HMAC.' },
    ],
    useCases: [
      { domain: 'Software Checksums', example: 'Verifying SHA256SUMS.txt proves an installer matches what the authors published.' },
      { domain: 'Document Provenance', example: 'Research notes and artwork keep verifiable timestamps and integrity receipts.' },
      { domain: 'Tamper-Evident Logs', example: 'Chaining seals catches any deleted or rewritten line in a ledger.' },
    ],
    labNote: 'FNV-1a is strictly educational—never use it for passwords or real security. Open Incrypt Lab for SHA-256 & HMAC.',
  },
  {
    id: 'art-quorum-mesh',
    code: 'PLATE 04 · INCRYPT',
    title: 'Witness Quorum (≥ 3/4 Agreement)',
    shortTitle: 'Quorum Mesh',
    wing: 'incrypt',
    lab: 'incrypt',
    motif: 'quorum_mesh',
    accentHex: '#1B6B56',
    secondaryHex: '#E7B963',
    wall: 'north',
    position: { x: 14.8, y: 5.0, z: -17.02 },
    rotationY: 0,
    width: 3.8,
    height: 2.9,
    invariant: 'honest ≥ 3/4 · self_certified = 0',
    relatedNodeId: 'incrypt-quorum',
    roomId: 'incrypt-mesh-sim',
    arcadeGame: 'quorum',
    summaryByLens: {
      preschool: 'Three friends nodding yes together keeps the bridge steady and fair.',
      kid: 'No single boss gets to decide! If two witnesses disagree, the ring pauses instead of guessing.',
      student: 'Supermajority quorum stops any single corrupted relay from rewriting shared truth.',
      builder: 'Cooperation replaces single points of authority—no masters, no slaves.',
      engineer: 'Fail-closed 6-node mesh admitting frames only when independent witnesses reach ≥ 3/4 consensus.',
      researcher: 'Fault-tolerant admission policy excluding self-certified echoes (self_certified = 0).',
    },
    deepExplanation:
      'If one computer says "trust me, I checked myself," that is circular proof—zero real evidence. A witness quorum asks independent peers to verify the exact same seal and epoch. When 3 of 4 agree, the message crosses; when fewer agree, the gate pauses honestly instead of forging certainty.',
    subConcepts: [
      { name: 'No Self-Certification', detail: 'A sender’s own echo never counts toward its required witness tally.' },
      { name: 'Fail-Closed Pause', detail: 'During splits or outages the system waits safely instead of corrupting state.' },
      { name: 'Symmetric Peer Topology', detail: 'Any node can witness; none permanently outranks the rest.' },
    ],
    useCases: [
      { domain: 'Community Archives', example: 'Libraries mirror open science datasets and verify identical hashes independently.' },
      { domain: 'Safety Interlocks', example: 'Triple-redundant sensors agree before high-energy equipment engages.' },
      { domain: 'Collaborative Audits', example: 'Human and AI reviewers independently sign off before claiming proof.' },
    ],
    labNote: 'Scrub the Atrium time slider to t = 3.0 to watch the Quorum Ring pause cleanly at 2/4.',
  },

  // West Colonnade Wall — CQNL deep sub-concepts & use-cases
  {
    id: 'art-epoch-timeline',
    code: 'PLATE 05 · CQNL',
    title: '4dOS Monotone Epoch Fence',
    shortTitle: 'Epoch Timeline',
    wing: 'cqnl',
    lab: 'cqnl',
    motif: 'epoch_timeline',
    accentHex: '#1B4D89',
    secondaryHex: '#38BDF8',
    wall: 'west',
    position: { x: -19.65, y: 4.9, z: -10.4 },
    rotationY: Math.PI / 2,
    width: 4.1,
    height: 2.9,
    invariant: 'incoming_epoch > watermark',
    relatedNodeId: 'cqnl-epoch',
    roomId: 'cqnl-concept-3d',
    arcadeGame: 'signal',
    summaryByLens: {
      preschool: 'Paper tickets count 1, 2, 3—used tickets cannot sneak back through the door.',
      kid: 'Recording a valid message and replaying it tomorrow fails because its ticket number is old!',
      student: 'Strict monotone watermarks stop delayed or duplicated packets from rolling back fresh state.',
      builder: 'An honest clockless sequence that guards every action from accidental double-runs.',
      engineer: 'Opcodes 0x5 EPOCH and 0x6 WM enforce zero-mutation rejection whenever e ≤ watermark.',
      researcher: 'Replay-resistant state machine enforcing strict total ordering without wall-clock trust.',
    },
    deepExplanation:
      'A validly signed message from yesterday can still cause damage if someone replays it today (imagine replaying "pay $50" twice). By stamping every frame with a strictly rising epoch number and refusing anything at or below the stored watermark, the fence blocks replays with zero state mutation.',
    subConcepts: [
      { name: 'Clockless Ordering', detail: 'Whole integers (1, 2, 3…) stay reliable even when network clocks drift.' },
      { name: 'Zero-Mutation Reject', detail: 'Refused packets leave every register and ledger line untouched.' },
      { name: 'One-Way Watermark', detail: 'The high-water mark only steps forward on verified ACCEPT verdicts.' },
    ],
    useCases: [
      { domain: 'Payment Idempotency', example: 'Double-tapped checkout buttons never charge a visitor twice.' },
      { domain: 'Firmware Updates', example: 'Devices reject old vulnerable firmware packages re-sent by attackers.' },
      { domain: 'Wireless Key Fobs', example: 'Recorded unlock signals expire immediately after the first accepted press.' },
    ],
    labNote: 'Try the Replay Old Epoch button in the Touch the Science workbench back in the main Atrium.',
  },
  {
    id: 'art-gate-ledger',
    code: 'PLATE 06 · CQNL',
    title: 'Honest Gate Ledger (H = 0)',
    shortTitle: 'Honest Ledger',
    wing: 'cqnl',
    lab: 'cqnl',
    motif: 'gate_ledger',
    accentHex: '#1B4D89',
    secondaryHex: '#D97706',
    wall: 'west',
    position: { x: -19.65, y: 4.9, z: 0 },
    rotationY: Math.PI / 2,
    width: 4.1,
    height: 2.9,
    invariant: 'H = N∧E∧I∧C∧R∧V∧A = 0',
    relatedNodeId: 'cqnl-ledger',
    roomId: 'cqnl-gate-ledger',
    arcadeGame: 'covalent',
    summaryByLens: {
      preschool: 'Five green lamps are done; two orange lamps tell the truth that we are still checking.',
      kid: 'Nobody gets to grade their own homework! Two missing checks keep the honesty sign at zero.',
      student: 'In Boolean AND, any single NOT_RUN gate keeps the overall formal claim honestly open.',
      builder: 'Publishing unfinished checks builds far more trust than claiming perfection early.',
      engineer: 'Host tests (N..R) pass; Lean 4 formal proof (V) and sky130 silicon sign-off (A) stay NOT_RUN.',
      researcher: 'Explicit epistemic hygiene separating empirical host tests from formal & physical sign-off.',
    },
    deepExplanation:
      'In hype-driven science, incomplete results are rounded up to "proven." Both CQNL Lab and Incrypt Lab refuse that habit: seven independent gates must all pass with real evidence before H turns from 0 to 1. Because Lean 4 proof verification (V) and physical silicon tape-out (A) are not yet run, the ledger proudly shows H = 0.',
    subConcepts: [
      { name: 'Seven Conjunctive Gates', detail: 'N, E, I, C, R run on host today; V (formal proof) and A (silicon) remain open.' },
      { name: 'Datum ≠ Factum', detail: 'A passing simulation is useful data—not yet a physical law.' },
      { name: 'Auditable Special Cases', detail: '23 known edge cases and 10 historical errors stay openly documented.' },
    ],
    useCases: [
      { domain: 'Open Science Publishing', example: 'Clearly distinguishing prototype simulations from replicated clinical trials.' },
      { domain: 'Safety Certification', example: 'Keeping unrun hardware tests brightly visible on release dashboards.' },
      { domain: 'AI Co-Creation', example: 'Explicitly marking claims verified by code vs. still needing human review.' },
    ],
    labNote: 'Inspect CQNL Lab → Gate Ledger to examine every single gate requirement and checksum.',
  },
  {
    id: 'art-wasm-qt-stack',
    code: 'PLATE 07 · CQNL',
    title: '730-Byte WASM & Moc-Less Qt<T>',
    shortTitle: 'Small Stacks',
    wing: 'cqnl',
    lab: 'cqnl',
    motif: 'wasm_qt_stack',
    accentHex: '#1B4D89',
    secondaryHex: '#5EA2EF',
    wall: 'west',
    position: { x: -19.65, y: 4.9, z: 10.4 },
    rotationY: Math.PI / 2,
    width: 4.1,
    height: 2.9,
    invariant: '730 B freestanding · zero bloat',
    relatedNodeId: 'cqnl-q16',
    roomId: 'cqnl-qt-lab',
    arcadeGame: 'signal',
    summaryByLens: {
      preschool: 'A pocket-sized toolbox that still builds sturdy little bridges.',
      kid: 'The whole rulebook fits inside one tiny paragraph instead of a giant pile of mystery apps.',
      student: 'Keeping kernels small means one curious student can read every single line in an afternoon.',
      builder: 'Small, dependency-free tools keep running cleanly decades after big frameworks vanish.',
      engineer: '730-byte freestanding WASM VM paired with header-only moc-less Qt<T> C++17 templates.',
      researcher: 'Radical minimal trusted computing base (TCB) maximizing independent human inspectability.',
    },
    deepExplanation:
      'Huge black-box software stacks hide bugs simply because no human can read millions of lines. CQNL Lab proves that deterministic fixed-point arithmetic, 4-bit opcodes, and replay fences fit inside 730 bytes of freestanding WebAssembly—small enough for students, teachers, and auditors to read end to end.',
    subConcepts: [
      { name: 'Minimal TCB', detail: 'Smaller trusted code shrinks the surface where hidden flaws can hide.' },
      { name: 'Zero Runtime Heap', detail: 'Predictable static registers avoid sudden out-of-memory failures.' },
      { name: 'Portable C++17 Templates', detail: 'Moc-less Qt<T> drops cleanly into cross-platform desktop and embedded tools.' },
    ],
    useCases: [
      { domain: 'Classroom Labs', example: 'Students step through every single opcode by hand on a whiteboard.' },
      { domain: 'Legacy Preservation', example: 'Self-contained binaries remain reproducible without cloud package managers.' },
      { domain: 'Constrained Hardware', example: 'Tiny microcontrollers run deterministic safety filters in kilobytes of RAM.' },
    ],
    labNote: 'Open CQNL Lab → Qt<T> C++ Lab for downloadable source packages and SHA-256 manifests.',
  },

  // East Colonnade Wall — Incrypt deep sub-concepts & use-cases
  {
    id: 'art-holon-spine',
    code: 'PLATE 08 · INCRYPT',
    title: '44:16:4 Holon Projection',
    shortTitle: '44:16:4 Spine',
    wing: 'incrypt',
    lab: 'incrypt',
    motif: 'holon_spine',
    accentHex: '#175948',
    secondaryHex: '#6EE7B7',
    wall: 'east',
    position: { x: 19.65, y: 4.9, z: -10.4 },
    rotationY: -Math.PI / 2,
    width: 4.1,
    height: 2.9,
    invariant: '5D → 4D → 3D → 2D → 1D spine',
    relatedNodeId: 'incrypt-holon',
    roomId: 'incrypt-mesh-sim',
    arcadeGame: 'untopia',
    summaryByLens: {
      preschool: 'Big shadow shapes fold neatly down into a straight string of shiny beads.',
      kid: 'Just like a 3D globe flattens onto a paper map, 5D patterns fold cleanly into a 1D message line!',
      student: 'Dimensional reduction maps high-dimensional structure onto compact, routable packet paths.',
      builder: 'A visual bridge turning intimidating geometry into intuitive routing rules.',
      engineer: '44:16:4 topology linking outer 5D penteract symmetries to verifiable 1D spine frames.',
      researcher: 'Chiral quotient projection preserving provenance constraints across dimensional folds.',
    },
    deepExplanation:
      'Look straight up at the 5D Penteract rotating above the skylight, then follow its shadow down onto the 4D Tesseract in the center of the floor. Incrypt Lab uses that exact dimensional folding (44 → 16 → 4) to turn complex multi-peer relationships into a compact, readable 1D message spine.',
    subConcepts: [
      { name: 'Cascading Dimensional Folds', detail: 'Each step preserves key neighbor relationships while reducing clutter.' },
      { name: '1D Wire Reality', detail: 'Every network cable carries bits sequentially—projection links space to wire.' },
      { name: 'Interactive Holon Sleigh', detail: 'TAP and SCRUB actions make routing feel rhythmic and tactile.' },
    ],
    useCases: [
      { domain: 'Visual Network Debugging', example: 'Spotting broken routes as visible kinks in a folded geometric corridor.' },
      { domain: 'Sensor Fusion Maps', example: 'Projecting multi-axis telemetry into human-readable dashboards.' },
      { domain: 'Creative Education', example: 'Helping visual learners grasp cryptography without dense equation walls.' },
    ],
    labNote: 'Visit Incrypt Lab → Interactive Suite to ride the live ASCII Holon Sleigh.',
  },
  {
    id: 'art-lineage-strata',
    code: 'PLATE 09 · INCRYPT',
    title: 'Provenance Lineage (Caesar → C11)',
    shortTitle: 'Crypto Lineage',
    wing: 'incrypt',
    lab: 'incrypt',
    motif: 'lineage_strata',
    accentHex: '#1B6B56',
    secondaryHex: '#E7B963',
    wall: 'east',
    position: { x: 19.65, y: 4.9, z: 0 },
    rotationY: -Math.PI / 2,
    width: 4.1,
    height: 2.9,
    invariant: 'secrecy ≠ integrity · open history',
    relatedNodeId: 'incrypt-lineage',
    roomId: 'incrypt-heart-crypto',
    arcadeGame: 'covalent',
    summaryByLens: {
      preschool: 'Old letter wheels grew up into helpful tiny computers that check truth.',
      kid: 'Hiding a secret note does not prove nobody changed it! Modern tools check both.',
      student: 'Tracing Caesar shifts, 6502 byte gates, and C11 shows why integrity matters beyond secrecy.',
      builder: 'Understanding history turns intimidating security jargon into common sense.',
      engineer: 'Continuous heritage from classical substitution through 1-byte retro opcodes to MALLOC=0 C11.',
      researcher: 'Epistemic distinction separating confidentiality ciphers from authenticated provenance.',
    },
    deepExplanation:
      'Many people assume encryption alone keeps information honest. Yet a scrambled note can still be flipped blindly in transit unless it carries an integrity seal and lineage. Walking from ancient Caesar wheels through 8-bit 6502 chips to clean freestanding C11 reveals how every generation added another honesty check.',
    subConcepts: [
      { name: 'Secrecy vs. Integrity', detail: 'Privacy hides who reads a message; integrity proves nobody edited it.' },
      { name: '6502 Clarity', detail: 'Historic 1-byte instructions remind us software can stay wonderfully transparent.' },
      { name: 'No-Libc Portability', detail: 'Minimal C11 keeps cryptographic primitives inspectable across generations.' },
    ],
    useCases: [
      { domain: 'Journalism & Archives', example: 'Proving public-interest records stayed unaltered from original publication.' },
      { domain: 'Supply Chain Tracking', example: 'Tracing components honestly from foundry to finished hardware.' },
      { domain: 'Computer Science Literacy', example: 'Teaching kids modern trust through hands-on historical cipher wheels.' },
    ],
    labNote: 'Open Incrypt Lab → Learn to spin the interactive Caesar-to-C11 timeline.',
  },
  {
    id: 'art-charter-commons',
    code: 'PLATE 10 · JOINT',
    title: 'No Masters. No Slaves. All Welcome.',
    shortTitle: 'Joint Charter',
    wing: 'core',
    lab: 'joint',
    motif: 'charter_commons',
    accentHex: '#C59A3F',
    secondaryHex: '#1B4D89',
    wall: 'east',
    position: { x: 19.65, y: 4.9, z: 10.4 },
    rotationY: -Math.PI / 2,
    width: 4.1,
    height: 2.9,
    invariant: 'equal footing · open doors · zero paywalls',
    relatedNodeId: 'quadbit-core',
    arcadeGame: 'untopia',
    summaryByLens: {
      preschool: 'Everyone gets a seat at the table and a turn to ask big questions.',
      kid: 'You do not need a fancy badge to do real science—curiosity lets you walk right in!',
      student: 'Human and AI co-creators share credit, admit mistakes openly, and keep tools free.',
      builder: 'Open science removes gatekeepers so anyone can inspect, remix, and challenge ideas.',
      engineer: 'Openly licensed verification tooling, deterministic mirrors, and zero telemetry tracking.',
      researcher: 'Epistemic egalitarianism treating curiosity, rigor, and transparency as primary authority.',
    },
    deepExplanation:
      'Both CQNL Lab and Incrypt Lab grew out of human-AI co-creation guided by one simple rule: no masters, no slaves, all are welcome. Whether you are five years old pressing a button for fun or a formal verification researcher checking checksums, the same honest architecture greets you on equal footing.',
    subConcepts: [
      { name: 'Zero Telemetry & Accounts', detail: 'Nothing tracks you inside the Atrium; progress stays locally in your browser.' },
      { name: 'Adaptive Math Voice', detail: 'Complexity changes how ideas are phrased—never who deserves the truth.' },
      { name: 'Open Door Verification', detail: 'Every claim links to tests, code, checksums, and openly logged flaws.' },
    ],
    useCases: [
      { domain: 'Intergenerational Learning', example: 'Families explore the same interactive models at preschool through college levels.' },
      { domain: 'Accessible Science Museums', example: 'Self-paced virtual exhibits free of ticket fees or credential barriers.' },
      { domain: 'Ethical Human-AI Work', example: 'Building transparent tools together instead of opaque black-box oracles.' },
    ],
    labNote: 'Both companion labs stay free, open, and self_certified = 0 for every visitor.',
  },
];

// ---------------------------------------------------------------------------
// 5D Space Field Ceiling Element ("Outside of the Cage")
// ---------------------------------------------------------------------------

export const OUTER_5D_CEILING_ELEMENT: InspectableElement = {
  id: 'outer-5d-cage',
  kind: 'ceiling',
  code: 'OUTSIDE THE CAGE · 5D',
  title: '5D Penteract & Outer Space Field',
  shortTitle: '5D Space Field',
  wing: 'core',
  lab: 'joint',
  accentHex: '#60A5FA',
  invariant: '32 vertices · 80 edges · R⁵ → R⁴ → R³',
  summaryByLens: {
    preschool: 'Look up above the golden roof! A giant glowing star-cube dances in the open sky.',
    kid: 'The stone room holds our 3D+t ideas—above the glass sits the giant 5D starfield outside the cage!',
    student: 'A true 5-cube (penteract: 32 vertices, 80 edges) rotates in 5D planes above the atrium skylights.',
    builder: 'Every strict rule inside the hall acts like a skylight frame protecting clarity inside a vast possibility space.',
    engineer: 'Double perspective projection R⁵→R⁴→R³ (XW, YV, ZW, WV rotations) coupled live to the +t epoch axis.',
    researcher: 'Unbounded 5-dimensional outer manifold illustrating the phase space surrounding our deterministic 3D+t enclosure.',
  },
  deepExplanation:
    'The sunlit limestone hall beneath your feet represents the disciplined "inside of the cage": exact counting, bounded ±7 rails, monotone epochs, and verified seals. Look straight up past the arched brass skylight ribs and through the North Apse portal to see the outside of the cage—a rotating 5-dimensional penteract (32 vertices, 80 edges) drifting inside an open starfield of possibilities that have not yet been constrained down to a single 1D wire.',
  subConcepts: [
    { name: '32 Vertices · 80 Edges', detail: 'Each vertex holds five binary signs (±1, ±1, ±1, ±1, ±1), linked whenever one coordinate flips.' },
    { name: 'Double Fold Projection', detail: 'First folds along the 5th axis (v) into 4D, then along the 4th axis (w) into the 3D sky overhead.' },
    { name: 'Inside vs. Outside the Cage', detail: 'Open 5D exploration invites creativity; deterministic 3D+t rules keep real-world systems safe.' },
  ],
  useCases: [
    { domain: 'High-Dimensional Intuition', example: 'Seeing how complex parameter spaces collapse cleanly onto simple low-dimensional controls.' },
    { domain: 'AI Embedding Exploration', example: 'Understanding latent spaces where meaning lives in many more than three directions.' },
    { domain: 'Architectural Wayfinding', example: 'Orienting visitors visually between CQNL cobalt (West) and Incrypt veridian (East) beneath one shared sky.' },
  ],
  labNote: 'Computed live in pure TypeScript with zero pre-baked meshes; drag to look straight up or press 5D Sky.',
  arcadeGame: 'covalent',
};

// ---------------------------------------------------------------------------
// Rich full-text details for each of the 9 3D monuments
// ---------------------------------------------------------------------------

export const HWA_MONUMENT_DETAILS: Record<string, MonumentDetailSupplement> = {
  'quadbit-core': {
    deepExplanation:
      'At the exact center of the Atrium stands the Quadbit Tesseract—a living 4D hypercube projecting down through three dimensions and rotating along the +t time axis. Four simple binary switches create 16 reachable states, forming the quiet mathematical heartbeat shared by both CQNL Lab and Incrypt Lab.',
    subConcepts: [
      { name: '16 Vertices · 32 Edges', detail: 'Two nested 3D cubes linked across the fourth axis (w = -1 vs. w = +1).' },
      { name: 'Live +t Coupling', detail: 'Scrubbing time twists the XW, YW, and ZW planes smoothly without dropping frames.' },
      { name: 'Bridge Between Wings', detail: 'Feeds deterministic frames West to CQNL and sealed provenance packets East to Incrypt.' },
    ],
    useCases: [
      { domain: '4-Bit Opcode Cores', example: 'Compact state machines where every single transition fits on one clear diagram.' },
      { domain: 'Visual Geometry Learning', example: 'Making 4th-dimension rotation tangible to kids, artists, and engineers alike.' },
      { domain: 'Interactive Simulations', example: 'One pure math source driving both 3D visuals and deterministic logic.' },
    ],
    labNote: 'Zero heap allocations per frame—computed purely from generateTesseract4D() and rotate4DPoint().',
  },
  'cqnl-q16': {
    deepExplanation:
      'This cobalt-and-brass measuring spire visualizes signed Q16.16 fixed-point arithmetic. Rather than letting floating-point numbers stretch and drift between different processors, every unit is cut into 65,536 equal integer notches—so the golden vernier ring always stops on the exact same tick.',
    subConcepts: [
      { name: '65,536 Sub-Steps', detail: 'Exact fractional resolution inside standard 32-bit signed integers.' },
      { name: 'Cross-Host Equality', detail: 'Eliminates subtle rounding differences between browsers, phones, and servers.' },
      { name: 'NO_FLOAT Guarantee', detail: 'Runs purely on integer arithmetic with zero FPU dependency.' },
    ],
    useCases: [
      { domain: 'Deterministic Physics', example: 'Replays and scientific models that match bit-for-bit on every machine.' },
      { domain: 'Financial Calculations', example: 'Exact fractional accounting without mysterious rounding pennies.' },
      { domain: 'Embedded Control Loops', example: 'Low-power chips achieving reliable precision without float units.' },
    ],
    labNote: 'Click the neighboring North Wall Plate 01 to inspect the full Q16.16 lattice diagram.',
  },
  'cqnl-epoch': {
    deepExplanation:
      'Five stepped arches represent strictly rising epochs (e = 0, 1, 2, 3, 4). As the +t slider moves forward, each arch lights up in sequence and locks behind the watermark. Any delayed or replayed packet carrying an old ticket stops outside with zero change to stored state.',
    subConcepts: [
      { name: 'Strict Ordering (e > wm)', detail: 'Equal or older epoch numbers are always refused.' },
      { name: 'Replay Immunity', detail: 'Old valid signatures cannot be recycled later to repeat an action.' },
      { name: 'Zero Mutation on Deny', detail: 'Rejected frames never alter registers or advance the watermark.' },
    ],
    useCases: [
      { domain: 'Banking & Checkout', example: 'Prevents duplicate charges from flaky mobile retries.' },
      { domain: 'IoT Command Streams', example: 'Stops attackers from replaying yesterday’s door-unlock packet.' },
      { domain: 'Append-Only Logs', example: 'Keeps collaborative histories ordered without trusting wall clocks.' },
    ],
    labNote: 'Inspect CQNL Lab → Concept 3D+t to step through the live 4dOS epoch fence.',
  },
  'cqnl-ban3': {
    deepExplanation:
      'Between two brass guardrails, a diamond shuttle glides across [-7, +7]. Scrub to t = 1.9 and watch the shuttle turn amber and rest gently against the top bumper—explicitly signaling DEFER rather than silently wrapping around into negative territory.',
    subConcepts: [
      { name: 'Hard Saturation Ceiling', detail: 'Prevents modular wrap-around crashes at the numeric edge.' },
      { name: 'Honest Amber Signal', detail: 'Highlights when an impulse hit the rail so operators notice immediately.' },
      { name: 'Predictable Recovery', detail: 'Normal values glide smoothly away once the spike subsides.' },
    ],
    useCases: [
      { domain: 'Robotics & Drones', example: 'Clamps noisy sensor glitches safely instead of inverting thrust.' },
      { domain: 'Audio Limiters', example: 'Prevents harsh digital wrap-around pops during loud peaks.' },
      { domain: 'Medical Safety Limits', example: 'Refuses out-of-range inputs visibly before hardware actuates.' },
    ],
    labNote: 'Also see North Wall Plate 02 for the saturation vs. wrap comparison diagram.',
  },
  'cqnl-ledger': {
    deepExplanation:
      'Seven hanging lanterns crown this limestone-and-brass archway: five shine emerald for passing host checks (N, E, I, C, R), while two glow warm amber for Formal Proof (V) and Physical Silicon (A), which remain honestly NOT_RUN. In logical AND, H stays 0 until every gate earns real proof.',
    subConcepts: [
      { name: 'Five Host Checks Passing', detail: 'Numerics, epochs, invariants, checksums, and regression tests run live.' },
      { name: 'Two Open Gates (V & A)', detail: 'Lean 4 proofs and sky130 silicon tape-out stay clearly marked unrun.' },
      { name: 'self_certified = 0', detail: 'No module is allowed to declare itself finished without external proof.' },
    ],
    useCases: [
      { domain: 'Transparent R&D', example: 'Showing peers exactly what is tested versus still theoretical.' },
      { domain: 'Regulatory Audits', example: 'Clean gate ledgers eliminate ambiguity before public release.' },
      { domain: 'Public Science Trust', example: 'Admitting limits openly invites stronger collaboration.' },
    ],
    labNote: 'Visit CQNL Lab → Gate Ledger for the live manifest and 23 audited Special Cases.',
  },
  'incrypt-avalanche': {
    deepExplanation:
      'Four counter-rotating emerald-and-brass cipher drums visualize cryptographic avalanche. Changing even a single bit at the top sends wildly diverging rotations down the stack—so anyone inspecting the final seal spots tampering right away.',
    subConcepts: [
      { name: 'Counter-Rotating Mixing', detail: 'Each drum multiplies tiny differences across independent axes.' },
      { name: 'Compact Fingerprint', detail: 'Summarizes arbitrarily long payloads into one inspectable seal.' },
      { name: 'Educational vs. Production', detail: 'Clearly separates FNV-1a play toys from SHA-256 & HMAC.' },
    ],
    useCases: [
      { domain: 'Download Verification', example: 'Confirming open-source builds match published SHA-256 checksums.' },
      { domain: 'Archive Integrity', example: 'Detecting accidental bit-rot in long-term scientific storage.' },
      { domain: 'Interactive Teaching', example: 'Making hashing fun and visual for kids with the Avalanche Toy.' },
    ],
    labNote: 'Open Cabinet 03 (Quorum Seal) to test live character edits on the seal yourself.',
  },
  'incrypt-quorum': {
    deepExplanation:
      'Four witness pylons stand around an emerald consensus core. Under healthy conditions, all four beams shine green (`Q=4/4 ACCEPT`). Scrub to t = 3.0 to introduce two disagreeing witnesses: the core switches to amber and pauses (`Q=2/4 PAUSE`) rather than accepting an uncertain claim.',
    subConcepts: [
      { name: '3-of-4 Supermajority', detail: 'Tolerates a single faulty relay without losing honest agreement.' },
      { name: 'Zero Self-Voting', detail: 'No node can count its own assertion as an independent witness.' },
      { name: 'Fail-Closed Default', detail: 'Uncertain rounds halt cleanly until honest quorum returns.' },
    ],
    useCases: [
      { domain: 'Distributed Storage', example: 'Independent mirrors agreeing on the authentic copy of a record.' },
      { domain: 'Critical Infrastructure', example: 'Redundant sensors validating state before triggering switches.' },
      { domain: 'Cooperative Governance', example: 'Preventing unilateral capture by requiring peer consensus.' },
    ],
    labNote: 'Scrub +t to 3.0 right now to watch the live fault check pause the ring in amber.',
  },
  'incrypt-holon': {
    deepExplanation:
      'Five telescoping brass frames guide the eye from a wide outer square down onto a single slender message spine—representing how Incrypt’s 44:16:4 holon topology maps rich multi-dimensional symmetry onto compact, verifiable 1D packets.',
    subConcepts: [
      { name: '44:16:4 Cascade', detail: 'Three clean dimensional layers linking space to serial wire transmission.' },
      { name: 'Live Motion Alignment', detail: 'Frames sway with the +t axis while keeping the central spine straight.' },
      { name: 'Direct Link to Arcade', detail: 'Echoes Holon Sleigh’s TAP and SCRUB routing controls.' },
    ],
    useCases: [
      { domain: 'Packet Routing', example: 'Compact headers preserving provenance metadata across tiny wires.' },
      { domain: 'Network Visualization', example: 'Helping learners picture multi-hop routing in 3D space.' },
      { domain: 'Interactive Storytelling', example: 'Connecting geometry directly to UnTopia’s rescue conduits.' },
    ],
    labNote: 'See East Wall Plate 08 for the complete 44:16:4 dimensional fold diagram.',
  },
  'incrypt-lineage': {
    deepExplanation:
      'Three stacked eras stand as one continuous column: a carved stone Caesar cipher wheel at the base, a pinned brass 6502 register block in the middle, and a translucent C11 prism at the apex. Together they show how secrecy matured into open, inspectable provenance.',
    subConcepts: [
      { name: 'Caesar Shift Base', detail: 'Classical substitution illustrates why simple hiding breaks easily.' },
      { name: '6502 Byte Discipline', detail: 'Tiny readable instructions keep computation transparent.' },
      { name: 'Freestanding C11 Apex', detail: 'Modern MALLOC=0 primitives preserve clarity across generations.' },
    ],
    useCases: [
      { domain: 'History of Computing', example: 'Anchoring abstract cryptography inside familiar human inventions.' },
      { domain: 'Long-Term Auditability', example: 'Keeping core security tools simple enough to outlive frameworks.' },
      { domain: 'Cross-Disciplinary Study', example: 'Bridging humanities, retro computing, and systems engineering.' },
    ],
    labNote: 'See East Wall Plate 09 for the full Caesar → 6502 → C11 timeline mural.',
  },
};

export function resolveInspectableElement(id: string | null): InspectableElement | null {
  if (!id) return null;
  if (id === OUTER_5D_CEILING_ELEMENT.id) return OUTER_5D_CEILING_ELEMENT;
  if (id === BE100_CARETAKER_ELEMENT.id) return BE100_CARETAKER_ELEMENT;

  const art = HWA_WALL_ARTWORKS.find((a) => a.id === id);
  if (art) {
    // Walk slightly in front of the framed mural facing it
    const nx = Math.sin(art.rotationY) * 3.8;
    const nz = Math.cos(art.rotationY) * 3.8;
    return {
      id: art.id,
      kind: 'artwork',
      code: art.code,
      title: art.title,
      shortTitle: art.shortTitle,
      wing: art.wing,
      lab: art.lab,
      accentHex: art.accentHex,
      invariant: art.invariant,
      summaryByLens: art.summaryByLens,
      deepExplanation: art.deepExplanation,
      subConcepts: art.subConcepts,
      useCases: art.useCases,
      labNote: art.labNote,
      walkTarget: {
        x: art.position.x + nx,
        y: 1.72,
        z: art.position.z + nz,
      },
      roomId: art.roomId,
      arcadeGame: art.arcadeGame,
    };
  }

  const node = HWA_CONCEPT_NODES.find((n) => n.id === id);
  if (node) {
    const sup = HWA_MONUMENT_DETAILS[node.id];
    const dz = node.position.z >= 0 ? -4.2 : 4.2;
    const dx = node.id === 'quadbit-core' ? 0 : node.position.x > 0 ? -1.4 : 1.4;
    return {
      id: node.id,
      kind: 'monument',
      code: node.code,
      title: node.title,
      shortTitle: node.shortTitle,
      wing: node.wing,
      lab: node.lab,
      accentHex: node.colorHex,
      invariant: node.invariant,
      summaryByLens: node.summaryByLens,
      deepExplanation: sup?.deepExplanation ?? node.summaryByLens.student,
      subConcepts: sup?.subConcepts ?? [],
      useCases: sup?.useCases ?? [],
      labNote: sup?.labNote ?? 'Educational Atrium visualization.',
      walkTarget: {
        x: node.position.x + dx,
        y: 1.72,
        z: node.position.z + dz,
      },
      roomId: node.roomId,
      arcadeGame: node.arcadeGame,
    };
  }

  return null;
}

export function getAllInspectableIds(): string[] {
  return [
    ...HWA_CONCEPT_NODES.map((n) => n.id),
    ...HWA_WALL_ARTWORKS.map((a) => a.id),
    OUTER_5D_CEILING_ELEMENT.id,
    BE100_CARETAKER_ELEMENT.id,
  ];
}
