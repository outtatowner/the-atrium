import type { FaceId } from './atriumWalk';
import type { LabId, LensId } from './labCatalog';

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface Vec4 {
  x: number;
  y: number;
  z: number;
  w: number;
}

export interface Rotation4D {
  xy: number;
  xw: number;
  yw: number;
  zw: number;
}

export type HwaWing = 'cqnl' | 'core' | 'incrypt';

export type HwaArchetype =
  | 'tesseract'
  | 'ruler'
  | 'epoch_gates'
  | 'ban3_rail'
  | 'ledger_arch'
  | 'avalanche_drum'
  | 'quorum_ring'
  | 'holon_corridor'
  | 'lineage_obelisk';

export interface HwaConceptNode {
  id: string;
  code: string;
  title: string;
  shortTitle: string;
  wing: HwaWing;
  lab: LabId | 'joint';
  archetype: HwaArchetype;
  position: Vec3;
  wCoord: number; // 4th-dimension native coordinate in [-1, 1]
  tSlot: number; // Preferred epoch slice [0..5]
  collisionRadius: number;
  colorHex: string;
  accentHex: string;
  faceId?: FaceId;
  roomId?: string;
  arcadeGame?: 'signal' | 'quorum' | 'covalent' | 'untopia';
  invariant: string;
  summaryByLens: Record<LensId, string>;
}

export interface HwaConduitEdge {
  from: string;
  to: string;
  arcHeight: number;
  colorHex: string;
  label: string;
}

export interface VolumetricSliceState {
  t: number;
  epoch: number;
  watermark: number;
  quorumHonest: number;
  quorumTotal: number;
  quorumStatus: 'ACCEPT' | 'PAUSE (FAIL-CLOSED)';
  ban3Clamped: boolean;
  angles: Rotation4D;
  sliceLabel: string;
}

export interface AtriumBounds {
  halfWidth: number;
  halfDepth: number;
}

export const ATRIUM_WALK_BOUNDS: AtriumBounds = {
  halfWidth: 18.2,
  halfDepth: 15.8,
};

export const EYE_HEIGHT = 1.72;

export const HWA_CONCEPT_NODES: HwaConceptNode[] = [
  {
    id: 'quadbit-core',
    code: 'CORE · 4D',
    title: 'Quadbit Tesseract Core',
    shortTitle: 'Quadbit Core',
    wing: 'core',
    lab: 'joint',
    archetype: 'tesseract',
    position: { x: 0, y: 0, z: 0 },
    wCoord: 0,
    tSlot: 0,
    collisionRadius: 2.3,
    colorHex: '#C59A3F',
    accentHex: '#1B4D89',
    arcadeGame: 'covalent',
    invariant: '4 bits · 16 states · 3D+t live projection',
    summaryByLens: {
      preschool: 'Four tiny switches spin inside the golden frame, making every shape in the hall.',
      kid: 'This glowing 4D cube casts a moving 3D shadow. Slide t below to watch time rotate it!',
      student: 'A tesseract (16 vertices, 32 edges) rotated in XW, YW, and ZW planes shows how 4D structure projects into 3D+t.',
      builder: 'Every room in both labs grows from this one tiny, readable state core—no black boxes hidden underground.',
      engineer: 'Perspective R⁴→R³ projection coupled to the t ∈ [0,5] epoch parameter; zero heap churn per frame.',
      researcher: 'Central 4-cube manifold illustrating continuous W-axis rotation paired with discrete monotone epoch steps.',
    },
  },
  {
    id: 'cqnl-q16',
    code: 'HWA-01 · CQNL',
    title: 'Exact Counting Ruler (Q16.16)',
    shortTitle: 'Q16.16 Ruler',
    wing: 'cqnl',
    lab: 'cqnl',
    archetype: 'ruler',
    position: { x: -8.5, y: 0, z: -5.8 },
    wCoord: -0.75,
    tSlot: 1,
    collisionRadius: 1.5,
    colorHex: '#1B4D89',
    accentHex: '#5EA2EF',
    faceId: 'cqnl-exact-math',
    roomId: 'cqnl-vm-scrubber',
    arcadeGame: 'signal',
    invariant: 'round(x × 2¹⁶) / 2¹⁶ · NO_FLOAT',
    summaryByLens: {
      preschool: 'One steady measuring stick gives the exact same step count every single time.',
      kid: 'Normal computers turn 0.1 + 0.2 into a wiggly answer. This tower locks every notch in place!',
      student: 'Signed Q16.16 integers divide each unit into 65,536 equal ticks so every computer agrees down to the last bit.',
      builder: 'No surprise rounding tails hiding inside art, physics, or money—one shared ruler everywhere.',
      engineer: 'Signed 32-bit fixed-point (Q16.16) registers r0..r7 in the 730-byte freestanding WASM VM.',
      researcher: 'Uniform discrete lattice ℤ/2¹⁶ eliminating IEEE-754 rounding-mode and cross-host libm drift.',
    },
  },
  {
    id: 'cqnl-epoch',
    code: 'HWA-02 · CQNL',
    title: '4dOS Monotone Epoch Gates',
    shortTitle: 'Epoch Gates',
    wing: 'cqnl',
    lab: 'cqnl',
    archetype: 'epoch_gates',
    position: { x: -11.8, y: 0, z: 0.6 },
    wCoord: -0.5,
    tSlot: 2,
    collisionRadius: 1.6,
    colorHex: '#1B4D89',
    accentHex: '#38BDF8',
    faceId: 'cqnl-epoch-fence',
    roomId: 'cqnl-concept-3d',
    arcadeGame: 'signal',
    invariant: 'incoming_epoch > watermark',
    summaryByLens: {
      preschool: 'Tickets only walk forward through these arches—old tickets cannot sneak back in.',
      kid: 'Watch each gate light up in order as t moves forward. Replayed tickets stop cold at the door!',
      student: 'Strict monotone ordering ensures delayed or duplicated packets never overwrite newer committed state.',
      builder: 'An append-only timeline you can always inspect and rewind cleanly.',
      engineer: 'Opcodes 0x5 EPOCH and 0x6 WM reject frames where e ≤ wm with zero register mutation.',
      researcher: 'Fail-closed replay fence: ∀ e ≤ wm ⇒ state′ = state across the 4dOS boundary.',
    },
  },
  {
    id: 'cqnl-ban3',
    code: 'HWA-03 · CQNL',
    title: 'BAN3 Safety Rail (±7)',
    shortTitle: 'BAN3 Rail',
    wing: 'cqnl',
    lab: 'cqnl',
    archetype: 'ban3_rail',
    position: { x: -7.8, y: 0, z: 6.4 },
    wCoord: -0.25,
    tSlot: 1.9,
    collisionRadius: 1.5,
    colorHex: '#2563A8',
    accentHex: '#F59E0B',
    faceId: 'cqnl-exact-math',
    roomId: 'cqnl-vm-scrubber',
    arcadeGame: 'signal',
    invariant: 'clamp(v, -7, +7) · zero wrap-around',
    summaryByLens: {
      preschool: 'Gentle bumpers keep the spinning block safely inside the lane.',
      kid: 'Push too hard and the brass rails catch it softly—never flipping upside down to a negative crash!',
      student: 'Explicit clamping halts overflow surges at ±7 (±0x7000) instead of silently wrapping around.',
      builder: 'Honest guardrails tell you when an input hit the wall rather than faking a wrong number.',
      engineer: 'Bounded signed nibble / Q16.16 saturation rail catching surges with explicit DEFER verdict.',
      researcher: 'Total arithmetic boundary preventing modular wrap-around faults under adversarial deltas.',
    },
  },
  {
    id: 'cqnl-ledger',
    code: 'HWA-04 · CQNL',
    title: 'Honest Gate Ledger (H = 0)',
    shortTitle: 'Gate Ledger',
    wing: 'cqnl',
    lab: 'cqnl',
    archetype: 'ledger_arch',
    position: { x: -3.2, y: 0, z: -9.8 },
    wCoord: -0.9,
    tSlot: 4.5,
    collisionRadius: 1.7,
    colorHex: '#1B4D89',
    accentHex: '#D97706',
    faceId: 'cqnl-honest-gates',
    roomId: 'cqnl-gate-ledger',
    arcadeGame: 'covalent',
    invariant: 'H = N∧E∧I∧C∧R∧V∧A = 0 · self_certified = 0',
    summaryByLens: {
      preschool: 'Five bright lanterns are open, and two amber lanterns stay honest while we still check them.',
      kid: 'Nobody gives themselves a gold star! Until all 7 lamps turn blue-green, the sign stays honest.',
      student: 'In logical AND, even two unrun gates (V & A) keep the whole claim openly provisional at H = 0.',
      builder: 'Showing unfinished work proudly is how real science earns lasting trust.',
      engineer: 'Host tests pass; Lean 4 formal proof (V) and sky130 silicon sign-off (A) remain explicitly NOT_RUN.',
      researcher: 'Non-self-certifying conjunction enforcing datum ≠ factum across release manifests.',
    },
  },
  {
    id: 'incrypt-avalanche',
    code: 'HWA-05 · INCRYPT',
    title: 'Avalanche Seal Drums',
    shortTitle: 'Avalanche Seal',
    wing: 'incrypt',
    lab: 'incrypt',
    archetype: 'avalanche_drum',
    position: { x: 8.5, y: 0, z: -5.8 },
    wCoord: 0.75,
    tSlot: 3.5,
    collisionRadius: 1.5,
    colorHex: '#1B6B56',
    accentHex: '#34D399',
    faceId: 'incrypt-avalanche',
    roomId: 'incrypt-inside-engine',
    arcadeGame: 'quorum',
    invariant: '1-bit flip → scrambled digest',
    summaryByLens: {
      preschool: 'Change one tiny bead and the whole spinning ring flips to a brand-new pattern!',
      kid: 'A sneaky edit cannot hide inside a note—even swapping one letter scrambles the fingerprint.',
      student: 'Cryptographic avalanche spreads tiny input edits evenly across the seal so tampering jumps out immediately.',
      builder: 'Check the seal yourself instead of blindly trusting a padlock icon.',
      engineer: 'Deterministic FNV-1a preview in Atrium; freestanding SHA-256 & HMAC (MALLOC=0) in Incrypt Lab.',
      researcher: 'Strict boundary between educational 32-bit FNV-1a mirror and production cryptographic digests.',
    },
  },
  {
    id: 'incrypt-quorum',
    code: 'HWA-06 · INCRYPT',
    title: 'Witness Quorum Ring (≥ 3/4)',
    shortTitle: 'Quorum Ring',
    wing: 'incrypt',
    lab: 'incrypt',
    archetype: 'quorum_ring',
    position: { x: 11.8, y: 0, z: 0.6 },
    wCoord: 0.5,
    tSlot: 2.9,
    collisionRadius: 1.8,
    colorHex: '#1B6B56',
    accentHex: '#10B981',
    faceId: 'incrypt-quorum',
    roomId: 'incrypt-mesh-sim',
    arcadeGame: 'quorum',
    invariant: 'honest ≥ 3/4 · else FAIL-CLOSED PAUSE',
    summaryByLens: {
      preschool: 'Three of four friends must nod yes before the glowing bridge lights up.',
      kid: 'Watch at t = 3.0! When two relays disagree, the ring turns amber and waits safely instead of guessing.',
      student: 'Supermajority agreement means no single faulty or dishonest relay can dictate what the network accepts.',
      builder: 'No masters, no slaves—trust emerges from independent peers checking the same open seal.',
      engineer: '6-node live wire mesh requiring ≥ 3/4 honest witnesses; self-certified echoes excluded.',
      researcher: 'Fail-closed quorum admission under f < 2 fault budget with explicit self_certified = 0.',
    },
  },
  {
    id: 'incrypt-holon',
    code: 'HWA-07 · INCRYPT',
    title: '44:16:4 Holon Corridor',
    shortTitle: 'Holon Spine',
    wing: 'incrypt',
    lab: 'incrypt',
    archetype: 'holon_corridor',
    position: { x: 7.8, y: 0, z: 6.4 },
    wCoord: 0.25,
    tSlot: 4.0,
    collisionRadius: 1.7,
    colorHex: '#175948',
    accentHex: '#6EE7B7',
    faceId: 'incrypt-lineage',
    roomId: 'incrypt-mesh-sim',
    arcadeGame: 'untopia',
    invariant: '5D → 4D → 3D → 2D → 1D holon spine',
    summaryByLens: {
      preschool: 'Walk down the shrinking golden frames like peering through a friendly telescope.',
      kid: 'Big 5D shapes fold cleanly down into a skinny 1D message line you can tap and scrub.',
      student: 'Dimensional projection compresses high-dimensional relationships onto a compact 44:16:4 routing spine.',
      builder: 'A spatial corridor linking geometric intuition straight to Holon Sleigh and live packet routing.',
      engineer: 'Compact 44:16:4 topology with chiral quotient folding into verifiable 1D spine frames.',
      researcher: 'Structured dimensional reduction preserving provenance invariants along the holon spine.',
    },
  },
  {
    id: 'incrypt-lineage',
    code: 'HWA-08 · INCRYPT',
    title: 'Provenance Obelisk (Caesar → C11)',
    shortTitle: 'Lineage Obelisk',
    wing: 'incrypt',
    lab: 'incrypt',
    archetype: 'lineage_obelisk',
    position: { x: 3.2, y: 0, z: -9.8 },
    wCoord: 0.9,
    tSlot: 5.0,
    collisionRadius: 1.5,
    colorHex: '#1B6B56',
    accentHex: '#E7B963',
    faceId: 'incrypt-lineage',
    roomId: 'incrypt-heart-crypto',
    arcadeGame: 'covalent',
    invariant: 'secrecy ≠ integrity · open lineage',
    summaryByLens: {
      preschool: 'Three stacked blocks show old letter puzzles growing up into modern computer helpers.',
      kid: 'Ancient Caesar shifts, retro 6502 chips, and clean C11 code all stand on the same pillar.',
      student: 'Hiding text alone never proves honesty; modern systems layer seals, epochs, and readable lineage.',
      builder: 'Clear heritage turns intimidating security jargon into ideas anyone can inspect.',
      engineer: 'Historical canon progressing from classical shift ciphers through 1-byte 6502 gates to NO_LIBC C11.',
      researcher: 'Continuous provenance discipline uniting classical cryptography with auditable freestanding runtimes.',
    },
  },
];

export const HWA_CONDUIT_EDGES: HwaConduitEdge[] = [
  { from: 'cqnl-q16', to: 'quadbit-core', arcHeight: 2.1, colorHex: '#1B4D89', label: 'exact ticks' },
  { from: 'cqnl-epoch', to: 'quadbit-core', arcHeight: 2.6, colorHex: '#2563A8', label: 'epoch > wm' },
  { from: 'cqnl-ban3', to: 'quadbit-core', arcHeight: 2.0, colorHex: '#D97706', label: '±7 rail' },
  { from: 'cqnl-ledger', to: 'cqnl-q16', arcHeight: 1.8, colorHex: '#1B4D89', label: 'H = 0 audit' },
  { from: 'quadbit-core', to: 'incrypt-avalanche', arcHeight: 2.1, colorHex: '#1B6B56', label: 'sealed frame' },
  { from: 'quadbit-core', to: 'incrypt-quorum', arcHeight: 2.6, colorHex: '#10B981', label: '3/4 ring' },
  { from: 'quadbit-core', to: 'incrypt-holon', arcHeight: 2.0, colorHex: '#175948', label: '44:16:4' },
  { from: 'incrypt-lineage', to: 'incrypt-avalanche', arcHeight: 1.8, colorHex: '#C59A3F', label: 'provenance' },
  { from: 'cqnl-ledger', to: 'incrypt-lineage', arcHeight: 2.3, colorHex: '#C59A3F', label: 'joint charter' },
];

export function generateTesseract4D(): { vertices: Vec4[]; edges: [number, number][] } {
  const vertices: Vec4[] = [];
  for (let i = 0; i < 16; i++) {
    vertices.push({
      x: i & 1 ? 1 : -1,
      y: i & 2 ? 1 : -1,
      z: i & 4 ? 1 : -1,
      w: i & 8 ? 1 : -1,
    });
  }
  const edges: [number, number][] = [];
  for (let i = 0; i < 16; i++) {
    for (let bit = 0; bit < 4; bit++) {
      const j = i ^ (1 << bit);
      if (j > i) edges.push([i, j]);
    }
  }
  return { vertices, edges };
}

export function rotate4DPoint(v: Vec4, angles: Rotation4D): Vec4 {
  let { x, y, z, w } = v;

  const cxy = Math.cos(angles.xy);
  const sxy = Math.sin(angles.xy);
  const x1 = x * cxy - y * sxy;
  const y1 = x * sxy + y * cxy;
  x = x1;
  y = y1;

  const cxw = Math.cos(angles.xw);
  const sxw = Math.sin(angles.xw);
  const x2 = x * cxw - w * sxw;
  const w2 = x * sxw + w * cxw;
  x = x2;
  w = w2;

  const cyw = Math.cos(angles.yw);
  const syw = Math.sin(angles.yw);
  const y3 = y * cyw - w * syw;
  const w3 = y * syw + w * cyw;
  y = y3;
  w = w3;

  const czw = Math.cos(angles.zw);
  const szw = Math.sin(angles.zw);
  const z4 = z * czw - w * szw;
  const w4 = z * szw + w * czw;
  z = z4;
  w = w4;

  return { x, y, z, w };
}

export function project4DTo3D(v: Vec4, cameraDist = 3.2, scale = 1.65): Vec3 {
  const denom = Math.max(0.65, cameraDist - v.w);
  const factor = (scale * cameraDist) / (denom * 1.45);
  return {
    x: v.x * factor,
    y: v.y * factor,
    z: v.z * factor,
  };
}

const SLICE_LABELS = [
  't0 · Quadbit Seed (4 bits, 16 states)',
  't1 · Q16.16 Lattice & Signed Steps',
  't2 · BAN3 ±7 Safety Rail Active',
  't3 · Quorum Fault Check (2/4 → Pause)',
  't4 · Holon 44:16:4 Projection Locked',
  't5 · Provenance Seal Verified (H = 0 open)',
];

export function evaluateVolumetricSlice(rawT: number): VolumetricSliceState {
  const t = Math.max(0, Math.min(5, rawT));
  const epoch = Math.floor(t + 0.0001);
  const watermark = Math.max(1, epoch);
  const quorumFault = t >= 2.55 && t <= 3.35;
  const ban3Clamped = t >= 1.55 && t <= 2.3;
  return {
    t,
    epoch,
    watermark,
    quorumHonest: quorumFault ? 2 : 4,
    quorumTotal: 4,
    quorumStatus: quorumFault ? 'PAUSE (FAIL-CLOSED)' : 'ACCEPT',
    ban3Clamped,
    angles: {
      xy: t * 0.24,
      xw: t * 0.62,
      yw: t * 0.37,
      zw: t * 0.49,
    },
    sliceLabel: SLICE_LABELS[Math.min(5, Math.max(0, Math.round(t)))],
  };
}

export function stepWalkerPosition(
  current: Vec3,
  forwardInput: number,
  strafeInput: number,
  yaw: number,
  dt: number,
  obstacles: ReadonlyArray<{ position: Vec3; collisionRadius: number }> = HWA_CONCEPT_NODES,
  bounds: AtriumBounds = ATRIUM_WALK_BOUNDS,
  speed = 6.2
): Vec3 {
  const mag = Math.hypot(forwardInput, strafeInput);
  if (mag < 1e-5 || dt <= 0) {
    return { x: current.x, y: EYE_HEIGHT, z: current.z };
  }
  const f = forwardInput / Math.max(1, mag);
  const s = strafeInput / Math.max(1, mag);

  const forwardX = -Math.sin(yaw);
  const forwardZ = -Math.cos(yaw);
  const rightX = Math.cos(yaw);
  const rightZ = -Math.sin(yaw);

  let nx = current.x + (forwardX * f + rightX * s) * speed * dt;
  let nz = current.z + (forwardZ * f + rightZ * s) * speed * dt;

  // Clamp smoothly to interior limestone walls
  nx = Math.max(-bounds.halfWidth, Math.min(bounds.halfWidth, nx));
  nz = Math.max(-bounds.halfDepth, Math.min(bounds.halfDepth, nz));

  // Push cleanly outside circular HWA monument plinths
  const visitorRadius = 0.55;
  for (let i = 0; i < obstacles.length; i++) {
    const ob = obstacles[i];
    const minDist = ob.collisionRadius + visitorRadius;
    const dx = nx - ob.position.x;
    const dz = nz - ob.position.z;
    const dist = Math.hypot(dx, dz);
    if (dist < minDist) {
      if (dist > 1e-4) {
        const push = minDist / dist;
        nx = ob.position.x + dx * push;
        nz = ob.position.z + dz * push;
      } else {
        nz = ob.position.z + minDist;
      }
    }
  }

  return { x: nx, y: EYE_HEIGHT, z: nz };
}

export function findNearestHwaNode(
  pos: Vec3,
  maxDistance = 4.6
): { node: HwaConceptNode; distance: number } | null {
  let best: HwaConceptNode | null = null;
  let bestDist = maxDistance;
  for (const node of HWA_CONCEPT_NODES) {
    const d = Math.hypot(pos.x - node.position.x, pos.z - node.position.z);
    if (d < bestDist) {
      bestDist = d;
      best = node;
    }
  }
  return best ? { node: best, distance: bestDist } : null;
}

export const CAMERA_PRESETS = [
  {
    id: 'overview',
    label: 'Overview',
    pos: { x: 0, y: 12.2, z: 24.5 },
    target: { x: 0, y: 2.2, z: -0.8 },
    mode: 'orbit' as const,
  },
  {
    id: 'cqnl',
    label: 'West · CQNL',
    pos: { x: -17.6, y: 7.6, z: 13.8 },
    target: { x: -8.6, y: 2.0, z: -0.5 },
    mode: 'orbit' as const,
  },
  {
    id: 'core',
    label: '4D Core',
    pos: { x: 4.5, y: 4.1, z: 9.8 },
    target: { x: 0, y: 3.1, z: 0 },
    mode: 'orbit' as const,
  },
  {
    id: 'incrypt',
    label: 'East · Incrypt',
    pos: { x: 17.6, y: 7.6, z: 13.8 },
    target: { x: 8.6, y: 2.0, z: -0.5 },
    mode: 'orbit' as const,
  },
  {
    id: 'walk',
    label: 'Walk Hall',
    pos: { x: 0, y: EYE_HEIGHT, z: 12.6 },
    target: { x: 0, y: 2.3, z: 0 },
    mode: 'walk' as const,
  },
  {
    id: 'ceiling5d',
    label: '5D Sky',
    pos: { x: 0, y: 3.0, z: 14.0 },
    target: { x: 0, y: 13.8, z: -2.0 },
    mode: 'orbit' as const,
  },
];
