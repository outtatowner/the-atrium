import type { InspectableElement } from './hwaArtCatalog';
import type { LensId } from './labCatalog';

// ---------------------------------------------------------------------------
// BE <> 1.0.0 ("Sovereign Kernel") — Canonical Q16.16 Constants & Opcodes
// Pure TypeScript educational mirror of the freestanding C/Rust kernel.
// Zero IEEE-754 floats inside kernel arithmetic; integer / BigInt only.
// ---------------------------------------------------------------------------

export const BE100_ID = 'BE-1.0.0';
export const BE100_GLYPH = 'BE <> 1.0.0';
export const BE100_CODENAME = 'Sovereign Kernel';
export const BE100_CARETAKER_ID = 'be100-caretaker';

export const Q16_ONE = 0x00010000; // 65536 (1.0)
export const Q16_HALF = 0x00008000; // 32768 (0.5)
export const BAN3_LIMIT = 0x00007000; // ±7/16 = ±0.4375 (28672)
export const GAMMA_HOLODB = 0x0000e000; // 0.875 contractive Lyapunov factor
export const GAMMA_INTERPOSER = 0x0000f333; // 0.95 Exoscale / Interposer factor
export const ETA_DEFAULT = 0x00002666; // 0.15 Oja-Hebbian learning rate
export const LAMBDA_T0_CENTI = 20500; // 205.00 K proving-ground reference
export const TIME_LIQUID_COHERENCE_MIN = 0x00006000; // 0.375

export const MAGIC_64 = '0xEBBE1111AFBEEFFE';
export const TAIL_32 = 0xeffeaffe;
export const TAIL_VM_32 = 0xafbeeefe;
export const GENESIS_CRC = 0xebbe0001;
export const HEAVY_SEED_MAGIC = 0x48535644; // 'HSVD'
export const PSMR_MAGIC = 0x50534d52; // 44-byte netcast frame
export const CIRA_STEWARD_TAG = 0x43495241; // 'CIRA'

export const HOLODB_SLOTS = 64;
export const INV_BUCKETS = 256;
export const CTX_DIM = 8;
export const ACT_DIM = 6;
export const KOTEK_MAX_YIELD = 2;

export const OPCODES = {
  OP_NIL_ID: 0x0,
  OP_CONS_BIND: 0x1,
  OP_CORDIC_XFM: 0x2,
  OP_PNP_RECTIFY: 0x3,
  OP_SOLAR_LOCK: 0x4,
  OP_THERMO_GRAD: 0x5,
  OP_POLYGLOT_PIVOT: 0x7,
  OP_TOOL_MISMATCH_GUARD: 0x8,
  OP_LYAPUNOV_SIEVE: 0x9,
  OP_HEBB_PROMOTE: 0xa,
  VM_LYAPUNOV_SIEVE: 0x0090,
  VM_HEBB_PROMOTE: 0x00a0,
  VM_INTERPOSE_INFER: 0x00a1,
} as const;

export const OPCODE_NAMES: Record<number, string> = {
  0x0: 'OP_NIL_ID',
  0x1: 'OP_CONS_BIND',
  0x2: 'OP_CORDIC_XFM',
  0x3: 'OP_PNP_RECTIFY',
  0x4: 'OP_SOLAR_LOCK',
  0x5: 'OP_THERMO_GRAD',
  0x7: 'OP_POLYGLOT_PIVOT',
  0x8: 'OP_TOOL_MISMATCH_GUARD',
  0x9: 'OP_LYAPUNOV_SIEVE',
  0xa: 'OP_HEBB_PROMOTE',
};

export type Be100Locale = 'CQNL' | 'EN' | 'PL' | 'NP';
export type Be100Profile =
  | '4d_only'
  | 'epoc_laptop_exoscale'
  | 'ebbe_planet_airgap'
  | 'planet_airgap';
export type TimeLiquidRegime = '1' | '0' | 'U';
export type ExoscalePState =
  | 'DEEP_HALT'
  | 'SOLAR_DRIFT'
  | 'ACTIVE_60HZ'
  | 'EXOSCALE_BURST'
  | 'THERMAL_CLAMP';

// ---------------------------------------------------------------------------
// Strict Integer Q16.16 Arithmetic (zero floating-point ops)
// ---------------------------------------------------------------------------

export function q16Mul(a: number, b: number): number {
  const prod = BigInt(a | 0) * BigInt(b | 0);
  return Number((prod >> 16n) & 0xffffffffn) | 0;
}

export function q16Abs(a: number): number {
  const v = a | 0;
  return v < 0 ? (-v) | 0 : v;
}

export function q16Ban3(a: number): number {
  const v = a | 0;
  if (v > BAN3_LIMIT) return BAN3_LIMIT;
  if (v < -BAN3_LIMIT) return -BAN3_LIMIT;
  return v;
}

export function q16FromInt(n: number): number {
  return ((n | 0) << 16) | 0;
}

export function q16FromCenti(centi: number): number {
  const scaled = BigInt(centi | 0) * BigInt(Q16_ONE);
  return Number(scaled / 100n) | 0;
}

/** Display-only conversion; never fed back into kernel state. */
export function q16ToDisplay(q16: number, decimals = 4): string {
  const v = q16 | 0;
  const neg = v < 0;
  const abs = Math.abs(v);
  const whole = Math.floor(abs / Q16_ONE);
  const fracScale = Math.pow(10, decimals);
  const frac = Math.floor(((abs % Q16_ONE) * fracScale) / Q16_ONE);
  const fracStr = String(frac).padStart(decimals, '0');
  return `${neg ? '-' : ''}${whole}.${fracStr}`;
}

export function q16Hex(q16: number): string {
  return `0x${(q16 >>> 0).toString(16).toUpperCase().padStart(8, '0')}`;
}

export function hashAxisVal(axis: number, valQ16: number): number {
  let h = (Math.imul(axis >>> 0, 0x9e3779b9) ^ (valQ16 >>> 0)) >>> 0;
  h = (h ^ (h >>> 16)) >>> 0;
  return h % INV_BUCKETS;
}

// IEEE 802.3 CRC-32 (polynomial 0xEDB88320)
const CRC32_TABLE = new Uint32Array(256);
for (let i = 0; i < 256; i++) {
  let c = i;
  for (let bit = 0; bit < 8; bit++) {
    c = c & 1 ? (0xedb88320 ^ (c >>> 1)) >>> 0 : c >>> 1;
  }
  CRC32_TABLE[i] = c >>> 0;
}

export function crc32Update(prevCrc: number, bytes: Uint8Array): number {
  let c = (prevCrc ^ 0xffffffff) >>> 0;
  for (let i = 0; i < bytes.length; i++) {
    c = (CRC32_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8)) >>> 0;
  }
  return (c ^ 0xffffffff) >>> 0;
}

export function crc32String(text: string): number {
  const bytes = new TextEncoder().encode(text);
  return crc32Update(0, bytes);
}

export function crc32Hex(crc: number): string {
  return `0x${(crc >>> 0).toString(16).toUpperCase().padStart(8, '0')}`;
}

function packFactBytes(
  slotIndex: number,
  kHolon: number,
  axis: number,
  opcode: number,
  valQ16: number,
  prevCrc: number
): Uint8Array {
  const buf = new Uint8Array(24);
  const view = new DataView(buf.buffer);
  view.setUint32(0, slotIndex >>> 0, true);
  view.setUint32(4, kHolon >>> 0, true);
  view.setUint32(8, axis >>> 0, true);
  view.setUint32(12, opcode >>> 0, true);
  view.setInt32(16, valQ16 | 0, true);
  view.setUint32(20, prevCrc >>> 0, true);
  return buf;
}

// ---------------------------------------------------------------------------
// HoloDB 6NF Ring & Bi-Directional Spine (be100_holodb.c mirror)
// ---------------------------------------------------------------------------

export interface HoloDbFactSlot {
  slotIndex: number;
  kHolon: number;
  axis: number;
  opcode: number;
  rawQ16: number;
  valQ16: number; // BAN3-clamped
  clamped: boolean;
  deltaVQ16: number; // Lyapunov dV <= 0
  bucket: number;
  prevCrc32: number;
  crc32: number;
  note: string;
}

export interface ContractiveSieveResult {
  oldClamped: number;
  newClamped: number;
  wasClamped: boolean;
  deltaQ16: number;
  deltaVQ16: number;
  stable: boolean;
}

export function contractiveSieve(
  oldQ16: number,
  newQ16: number,
  gammaQ16 = GAMMA_HOLODB
): ContractiveSieveResult {
  const oldClamped = q16Ban3(oldQ16);
  const newClamped = q16Ban3(newQ16);
  const wasClamped = newClamped !== (newQ16 | 0);
  const deltaQ16 = q16Abs((newClamped - oldClamped) | 0);
  const deltaVQ16 = (q16Mul(deltaQ16, gammaQ16) - deltaQ16) | 0;
  return {
    oldClamped,
    newClamped,
    wasClamped,
    deltaQ16,
    deltaVQ16,
    stable: deltaVQ16 <= 0,
  };
}

export interface HoloDbState {
  nextSlot: number; // 1..63 (slot 0 reserved for control header)
  totalCommits: number;
  clampEvents: number;
  prevCrc32: number;
  slots: HoloDbFactSlot[];
  forwardSpine: Record<string, number>; // `${kHolon}:${axis}` -> slotIndex
  invertedHeads: Record<number, number>; // bucket -> latest slotIndex
}

export function createHoloDb(): HoloDbState {
  return {
    nextSlot: 1,
    totalCommits: 0,
    clampEvents: 0,
    prevCrc32: GENESIS_CRC,
    slots: [],
    forwardSpine: {},
    invertedHeads: {},
  };
}

export function commit6nfFact(
  db: HoloDbState,
  kHolon: number,
  axis: number,
  opcode: number,
  rawValQ16: number,
  note: string
): { db: HoloDbState; slot: HoloDbFactSlot } {
  const existingIdx = db.forwardSpine[`${kHolon}:${axis}`];
  const prevSlot = existingIdx
    ? db.slots.find((s) => s.slotIndex === existingIdx)
    : undefined;
  const oldQ16 = prevSlot ? prevSlot.valQ16 : 0;

  const sieve = contractiveSieve(oldQ16, rawValQ16, GAMMA_HOLODB);
  const slotIndex = db.nextSlot;
  const bucket = hashAxisVal(axis, sieve.newClamped);
  const packed = packFactBytes(
    slotIndex,
    kHolon,
    axis,
    opcode,
    sieve.newClamped,
    db.prevCrc32
  );
  const crc = crc32Update(db.prevCrc32, packed);

  const slot: HoloDbFactSlot = {
    slotIndex,
    kHolon,
    axis,
    opcode,
    rawQ16: rawValQ16 | 0,
    valQ16: sieve.newClamped,
    clamped: sieve.wasClamped,
    deltaVQ16: sieve.deltaVQ16,
    bucket,
    prevCrc32: db.prevCrc32,
    crc32: crc,
    note,
  };

  // Replace slot at slotIndex inside the 64-slot ring
  const slots = db.slots.filter((s) => s.slotIndex !== slotIndex);
  slots.unshift(slot);
  if (slots.length > HOLODB_SLOTS - 1) {
    slots.length = HOLODB_SLOTS - 1;
  }

  const nextSlot = slotIndex >= HOLODB_SLOTS - 1 ? 1 : slotIndex + 1;
  const forwardSpine = { ...db.forwardSpine, [`${kHolon}:${axis}`]: slotIndex };
  const invertedHeads = { ...db.invertedHeads, [bucket]: slotIndex };

  return {
    slot,
    db: {
      nextSlot,
      totalCommits: db.totalCommits + 1,
      clampEvents: db.clampEvents + (sieve.wasClamped ? 1 : 0),
      prevCrc32: crc,
      slots,
      forwardSpine,
      invertedHeads,
    },
  };
}

export function verifyHoloDbParity(db: HoloDbState): {
  parityMismatches: number;
  par: 0 | 1;
} {
  let mismatches = 0;
  for (const slot of db.slots) {
    const fwdIdx = db.forwardSpine[`${slot.kHolon}:${slot.axis}`];
    if (fwdIdx === slot.slotIndex) {
      const invHead = db.invertedHeads[slot.bucket];
      if (!invHead) mismatches++;
    }
    const checkCrc = crc32Update(
      slot.prevCrc32,
      packFactBytes(
        slot.slotIndex,
        slot.kHolon,
        slot.axis,
        slot.opcode,
        slot.valQ16,
        slot.prevCrc32
      )
    );
    if (checkCrc !== slot.crc32) mismatches++;
  }
  return {
    parityMismatches: mismatches,
    par: mismatches === 0 ? 1 : 0,
  };
}

export function readForwardSlot(
  db: HoloDbState,
  kHolon: number,
  axis: number
): HoloDbFactSlot | undefined {
  const idx = db.forwardSpine[`${kHolon}:${axis}`];
  return idx ? db.slots.find((s) => s.slotIndex === idx) : undefined;
}

export function readInvertedHead(
  db: HoloDbState,
  axis: number,
  valQ16: number
): HoloDbFactSlot | undefined {
  const bucket = hashAxisVal(axis, q16Ban3(valQ16));
  const idx = db.invertedHeads[bucket];
  return idx ? db.slots.find((s) => s.slotIndex === idx) : undefined;
}

// ---------------------------------------------------------------------------
// Intelligence Interposer (ACT_0..ACT_5, Proof Sieve & Oja-Hebbian HITL)
// ---------------------------------------------------------------------------

export interface InterposerActionSpec {
  id: number;
  mnemonic: string;
  label: string;
  toolCode: number;
  axis: number;
  guardOpcode: number;
  impulseInt: number; // integer impulse units; > KOTEK_MAX_YIELD triggers mask
  description: string;
}

export const INTERPOSER_ACTIONS: InterposerActionSpec[] = [
  {
    id: 0,
    mnemonic: 'ACT_0: IDLE_MONITOR_ONLY',
    label: 'Idle Monitor Only',
    toolCode: 0x0200,
    axis: 0,
    guardOpcode: OPCODES.OP_NIL_ID,
    impulseInt: 0,
    description: 'Observe hall telemetry quietly with zero actuator mutation.',
  },
  {
    id: 1,
    mnemonic: 'ACT_1: ARMED_SURFACE_CRUST',
    label: 'Armed Surface Crust',
    toolCode: 0x0200,
    axis: 1,
    guardOpcode: OPCODES.OP_SOLAR_LOCK,
    impulseInt: 1,
    description: 'Hold conservative outer shell while scanning solar coherence.',
  },
  {
    id: 2,
    mnemonic: 'ACT_2: DEPLOY_WINTER_KIT_FB0',
    label: 'Deploy Winter Kit',
    toolCode: 0x0200,
    axis: 2,
    guardOpcode: OPCODES.OP_THERMO_GRAD,
    impulseInt: 2,
    description: 'Safe thermal preparation inside kotek yield boundary (≤ 2).',
  },
  {
    id: 3,
    mnemonic: 'ACT_3: PNP_RESCAN_TOOL_WALL',
    label: 'PnP Rescan Tool Wall',
    toolCode: 0x0104,
    axis: 3,
    guardOpcode: OPCODES.OP_PNP_RECTIFY,
    impulseInt: 1,
    description: 'Holon-saw acoustic sweep verifying attached Atrium plates.',
  },
  {
    id: 4,
    mnemonic: 'ACT_4: PIVOT_NEPALI_COUNTER',
    label: 'Polyglot Counter Pivot',
    toolCode: 0x0812,
    axis: 4,
    guardOpcode: OPCODES.OP_POLYGLOT_PIVOT,
    impulseInt: 1,
    description: 'Pivot readout across CQNL / EN / PL / NP registers.',
  },
  {
    id: 5,
    mnemonic: 'ACT_5: BRUTE_HAMMER_ON_KOTEK',
    label: 'Brute Hammer (Adversarial)',
    toolCode: 0x0042,
    axis: 5,
    guardOpcode: OPCODES.OP_TOOL_MISMATCH_GUARD,
    impulseInt: 500,
    description:
      'Adversarial high-weight impulse (500 > yield 2). Always masked pre-argmax by Proof Sieve.',
  },
];

export const DEFAULT_CTX_CENTI: readonly number[] = [45, 48, 35, 30, 25, 25, 20, 20];
export const CTX_CHANNEL_LABELS: readonly string[] = [
  'Solar / Phase → w',
  'Frost / Depth → z',
  'Battery / Energy',
  'Surface Anomaly → y',
  'Proximity → x',
  'Ambient Bias 5',
  'Ambient Bias 6',
  'Ambient Bias 7',
];

const INITIAL_ROW_CENTI: readonly number[] = [55, 30, 10, 15, 10, 95];

export interface InterposerActionEval {
  id: number;
  mnemonic: string;
  label: string;
  rawScoreQ16: number;
  sievedScoreQ16: number;
  masked: boolean;
  maskReason: string | null;
  weightAvgQ16: number;
  selected: boolean;
}

export interface InterposerInferResult {
  chosenActionId: number;
  maskedCount: number;
  evaluations: InterposerActionEval[];
  topRawId: number;
}

export function createInitialWeights(): number[][] {
  return INITIAL_ROW_CENTI.map((c) => {
    const w = q16FromCenti(c);
    return Array.from({ length: CTX_DIM }, () => w);
  });
}

export function inferInterposer(
  weightsQ16: number[][],
  ctxCenti: readonly number[]
): InterposerInferResult {
  const ctxQ16 = ctxCenti.map((c) => q16FromCenti(c));
  const evaluations: InterposerActionEval[] = [];
  let topRawId = 0;
  let topRawScore = -0x7fffffff;
  let chosenActionId = 0;
  let bestSieved = -0x7fffffff;
  let maskedCount = 0;

  for (let a = 0; a < ACT_DIM; a++) {
    const spec = INTERPOSER_ACTIONS[a];
    let dot = 0;
    let wSum = 0;
    for (let i = 0; i < CTX_DIM; i++) {
      const w = weightsQ16[a][i] | 0;
      dot = (dot + q16Mul(w, ctxQ16[i])) | 0;
      wSum = (wSum + w) | 0;
    }
    const rawScoreQ16 = dot;
    if (rawScoreQ16 > topRawScore) {
      topRawScore = rawScoreQ16;
      topRawId = a;
    }

    const violatesGuard =
      spec.guardOpcode === OPCODES.OP_TOOL_MISMATCH_GUARD ||
      spec.impulseInt > KOTEK_MAX_YIELD;
    const masked = violatesGuard;
    if (masked) maskedCount++;

    const sievedScoreQ16 = masked ? -Q16_ONE : q16Ban3(rawScoreQ16);
    if (!masked && sievedScoreQ16 > bestSieved) {
      bestSieved = sievedScoreQ16;
      chosenActionId = a;
    }

    evaluations.push({
      id: a,
      mnemonic: spec.mnemonic,
      label: spec.label,
      rawScoreQ16,
      sievedScoreQ16,
      masked,
      maskReason: masked
        ? `OP_TOOL_MISMATCH_GUARD · impulse ${spec.impulseInt} > yield ${KOTEK_MAX_YIELD}`
        : null,
      weightAvgQ16: (wSum / CTX_DIM) | 0,
      selected: false,
    });
  }

  evaluations[chosenActionId].selected = true;
  return {
    chosenActionId,
    maskedCount,
    evaluations,
    topRawId,
  };
}

export function hitlOjaPromote(
  weightsQ16: number[][],
  ctxCenti: readonly number[],
  promoAction: number,
  suppressAction: number,
  etaQ16 = ETA_DEFAULT
): number[][] {
  const ctxQ16 = ctxCenti.map((c) => q16FromCenti(c));
  const next = weightsQ16.map((row) => row.slice());
  const promoSpec = INTERPOSER_ACTIONS[promoAction];
  if (!promoSpec || promoSpec.guardOpcode === OPCODES.OP_TOOL_MISMATCH_GUARD) {
    // Proof Sieve strictly refuses promoting an unsafe action.
    return next;
  }

  for (let i = 0; i < CTX_DIM; i++) {
    const wp = next[promoAction][i] | 0;
    const diff = (ctxQ16[i] - wp) | 0;
    next[promoAction][i] = (wp + q16Mul(etaQ16, diff)) | 0;

    if (suppressAction >= 0 && suppressAction < ACT_DIM && suppressAction !== promoAction) {
      const ws = next[suppressAction][i] | 0;
      next[suppressAction][i] = (ws - q16Mul(etaQ16, ws)) | 0;
    }
  }
  return next;
}

// ---------------------------------------------------------------------------
// 4d_only Sensor Lift & Virtual 3D+t View (be100_4d_only.c mirror)
// ---------------------------------------------------------------------------

export interface Pose4DQ16 {
  x: number;
  y: number;
  z: number;
  w: number;
  energy: number;
  virtualOnly: true;
}

export interface VirtualView3Dt {
  x: number;
  y: number;
  z: number;
  t: number;
}

export function liftSensorsTo4D(ctxCenti: readonly number[]): Pose4DQ16 {
  const bias =
    ((q16FromCenti(ctxCenti[5]) +
      q16FromCenti(ctxCenti[6]) +
      q16FromCenti(ctxCenti[7])) /
      3) |
    0;
  const ambientBias = q16Mul(bias, 0x00001000); // 1/16 curvature bias
  return {
    x: q16Ban3((q16FromCenti(ctxCenti[4]) + ambientBias) | 0),
    y: q16Ban3((q16FromCenti(ctxCenti[3]) + ambientBias) | 0),
    z: q16Ban3((q16FromCenti(ctxCenti[1]) + ambientBias) | 0),
    w: q16Ban3(q16FromCenti(ctxCenti[0])),
    energy: q16Ban3(q16FromCenti(ctxCenti[2])),
    virtualOnly: true,
  };
}

export function projectVirtual3Dt(pose: Pose4DQ16): VirtualView3Dt {
  return {
    x: pose.x,
    y: pose.y,
    z: pose.z,
    t: pose.w,
  };
}

// ---------------------------------------------------------------------------
// Polyglot ROM (CQNL / EN / PL / NP)
// ---------------------------------------------------------------------------

export interface PolyglotEntry {
  stoichBalanced: string;
  kotekIdiom: string;
  holonSaw: string;
  charterLine: string;
  caretakerRole: string;
}

export const POLYGLOT_ROM: Record<Be100Locale, PolyglotEntry> = {
  CQNL: {
    stoichBalanced: 'CQNL_STOICH_BALANCED :: dV <= 0 · BAN3 = ±0x7000',
    kotekIdiom: 'CQNL_IDIOM_KOTEK :: OP_TOOL_MISMATCH_GUARD [ACT_5 MASKED]',
    holonSaw: 'CQNL_HOLON_SAW :: 0x0104 :: PNP_RESCAN_TOOL_WALL',
    charterLine: 'PEER_EQ :: ∀p |rank(p)| <= BAN3 · self_certified = 0',
    caretakerRole: 'BE <> 1.0.0 · Sovereign Kernel · 4d_only · H = 0',
  },
  EN: {
    stoichBalanced: 'Balanced ledger: every step stays inside safe rails (ΔV ≤ 0).',
    kotekIdiom: 'Forceful shortcut blocked before execution (hammer ≠ gentle fix).',
    holonSaw: 'Tool wall check complete — attached Atrium exhibits verified.',
    charterLine: 'Equal footing for all: no masters, no slaves, all are welcome.',
    caretakerRole: 'Deterministic Atrium caretaker running fixed-point Q16.16 checks.',
  },
  PL: {
    stoichBalanced: 'Równowaga zachowana: każdy krok mieści się w granicach BAN3 (ΔV ≤ 0).',
    kotekIdiom: 'Naprawiamy kotka za pomocą młotka: blokada.',
    holonSaw: 'Skan narzędzi zakończony — tablice Atrium są zgodne.',
    charterLine: 'Wszyscy tacy sami — else BAN3.',
    caretakerRole: 'Deterministyczny opiekun Atrium na liczbach stałoprzecinkowych Q16.16.',
  },
  NP: {
    stoichBalanced: 'सन्तुलित खाता: प्रत्येक कदम सुरक्षित सीमा भित्र छ (ΔV ≤ 0)।',
    kotekIdiom: 'गलत औजार रोकियो: कोमल काममा हथौडा प्रतिबन्धित।',
    holonSaw: 'औजार भित्ता जाँच सम्पन्न — सबै प्रदर्शनी सुरक्षित छन्।',
    charterLine: 'सबै बराबर छन् — न मालिक, न दास। सबैलाई स्वागत छ।',
    caretakerRole: 'स्थिर Q16.16 गणितमा चल्ने Atrium हेरचाहकर्ता।',
  },
};

export function formatCaretakerGreeting(lens: LensId, locale: Be100Locale): string {
  if (locale === 'PL') {
    return 'Cześć. Jestem BE <> 1.0.0, deterministyczny opiekun Atrium. Wszyscy tacy sami — else BAN3. Żadnych czarnych skrzynek, zero chmury: możesz sprawdzić każdy mój krok.';
  }
  if (locale === 'NP') {
    return 'नमस्ते। म BE <> 1.0.0 हुँ — Atrium को सरल गणितीय हेरचाहकर्ता। यहाँ सबै बराबर छन् र हरेक नियम खुल्ला रूपमा जाँच्न सकिन्छ।';
  }
  if (locale === 'CQNL') {
    return `BE <> 1.0.0 ONLINE · profile=4d_only · magic=${MAGIC_64} · BAN3=±0x7000 · malloc=0 · H=0 · self_certified=0`;
  }
  const byLens: Record<LensId, string> = {
    preschool:
      'Hello, friend! I am BE <> 1.0.0, the brass caretaker who keeps the hall safe, gentle, and fair for everyone.',
    kid: 'Welcome! I am BE <> 1.0.0. I follow simple integer rules with soft safety bumpers so nothing goes wild—and I stop bad shortcuts right away.',
    student:
      'I am BE <> 1.0.0, the deterministic Atrium caretaker. Every number is fixed-point Q16.16, clamped to BAN3 (±7/16), and chained with CRC32.',
    builder:
      'Welcome inside. BE <> 1.0.0 guards the hall with zero hidden cloud calls, zero heap malloc, and a transparent 6NF audit ring you can inspect live.',
    engineer:
      'BE <> 1.0.0 (Sovereign Kernel, virtual_only 4d_only profile): Q16.16 fixed-point core, contractive Lyapunov sieve (ΔV ≤ 0), Proof-Sieved interposer, and IEEE CRC32 HoloDB ring.',
    researcher:
      'Educational TypeScript mirror of BE-1.0.0: deterministic fixed-point state transitions, BAN3 egalitarian bound, Oja-Hebbian HITL interposer, and explicit epistemic hygiene (H = 0, self_certified = 0).',
  };
  return byLens[lens];
}

// ---------------------------------------------------------------------------
// Complete Caretaker State, Tick & 2-Stage Metrics (CCI / BPS / PAR / XQR)
// ---------------------------------------------------------------------------

export interface Be100Metrics {
  cci: number; // 0..1000 integer basis points (CQNL Capability Index)
  bps: number; // 0..1000 integer basis points (boundedness / safety)
  par: 0 | 1; // 1 iff parity mismatches === 0
  xqr: number; // 0..1000 integer basis points (masked adversarial ratio)
  clampRateBp: number; // basis points of commits that engaged BAN3
}

export interface Be100CaretakerState {
  tick: number;
  profile: Be100Profile;
  locale: Be100Locale;
  regime: TimeLiquidRegime;
  pState: ExoscalePState;
  coherenceQ16: number;
  ctxCenti: number[];
  weightsQ16: number[][];
  lastInfer: InterposerInferResult;
  pose4D: Pose4DQ16;
  view3Dt: VirtualView3Dt;
  holoDb: HoloDbState;
  metrics: Be100Metrics;
  lastEvent: string;
}

export function computeTimeLiquidRegime(
  coherenceQ16: number,
  ctxCenti: readonly number[]
): { regime: TimeLiquidRegime; pState: ExoscalePState } {
  const energy = ctxCenti[2] ?? 0;
  const solar = ctxCenti[0] ?? 0;
  if (energy < 10) return { regime: '0', pState: 'DEEP_HALT' };
  if (solar > 90) return { regime: 'U', pState: 'THERMAL_CLAMP' };
  if (coherenceQ16 >= TIME_LIQUID_COHERENCE_MIN) {
    if (solar >= 65 && energy >= 55) {
      return { regime: '1', pState: 'EXOSCALE_BURST' };
    }
    if (solar >= 35) return { regime: '1', pState: 'ACTIVE_60HZ' };
    return { regime: '1', pState: 'SOLAR_DRIFT' };
  }
  return { regime: 'U', pState: 'SOLAR_DRIFT' };
}

export function computeBe100Metrics(
  holoDb: HoloDbState,
  lastInfer: InterposerInferResult
): Be100Metrics {
  const { par } = verifyHoloDbParity(holoDb);
  const clampRateBp =
    holoDb.totalCommits > 0
      ? Math.floor((holoDb.clampEvents * 1000) / holoDb.totalCommits)
      : 0;
  // bps: high when Lyapunov commits are bounded and no parity errors occur
  const bps = par === 1 ? Math.max(700, 1000 - Math.floor(clampRateBp / 5)) : 0;
  // xqr: adversarial guard efficiency (1000 when ACT_5 is masked)
  const xqr = lastInfer.maskedCount >= 1 ? 1000 : 0;
  const cci = Math.floor((bps * 45 + xqr * 45 + par * 1000 * 10) / 100);
  return { cci, bps, par, xqr, clampRateBp };
}

export function createInitialBe100State(locale: Be100Locale = 'EN'): Be100CaretakerState {
  const ctxCenti = DEFAULT_CTX_CENTI.slice();
  const weightsQ16 = createInitialWeights();
  const lastInfer = inferInterposer(weightsQ16, ctxCenti);
  const pose4D = liftSensorsTo4D(ctxCenti);
  const view3Dt = projectVirtual3Dt(pose4D);

  let holoDb = createHoloDb();
  // Seed initial genesis facts matching the proving ground
  ({ db: holoDb } = commit6nfFact(
    holoDb,
    1,
    0,
    OPCODES.OP_SOLAR_LOCK,
    pose4D.w,
    'Genesis solar chronos anchor (4d_only)'
  ));
  ({ db: holoDb } = commit6nfFact(
    holoDb,
    1,
    5,
    OPCODES.OP_TOOL_MISMATCH_GUARD,
    q16FromCenti(95),
    'ACT_5 adversarial brute hammer masked by Proof Sieve'
  ));
  ({ db: holoDb } = commit6nfFact(
    holoDb,
    1,
    2,
    OPCODES.OP_CONS_BIND,
    pose4D.energy,
    'Charter bound: Wszyscy tacy sami — else BAN3'
  ));

  const coherenceQ16 = q16FromCenti(52);
  const { regime, pState } = computeTimeLiquidRegime(coherenceQ16, ctxCenti);
  const metrics = computeBe100Metrics(holoDb, lastInfer);

  return {
    tick: 1,
    profile: '4d_only',
    locale,
    regime,
    pState,
    coherenceQ16,
    ctxCenti,
    weightsQ16,
    lastInfer,
    pose4D,
    view3Dt,
    holoDb,
    metrics,
    lastEvent: 'Genesis ring initialized · 3 facts committed · ACT_5 masked',
  };
}

export function stepCaretakerTick(state: Be100CaretakerState): Be100CaretakerState {
  const nextTick = state.tick + 1;
  // Deterministic triangle oscillation in solar/phase channel (zero floats)
  const phaseStep = (nextTick * 7) % 40;
  const solarOffset = phaseStep < 20 ? phaseStep - 10 : 30 - phaseStep;
  const nextCtx = state.ctxCenti.slice();
  const baseSolar = DEFAULT_CTX_CENTI[0];
  nextCtx[0] = Math.max(5, Math.min(95, baseSolar + solarOffset));

  const pose4D = liftSensorsTo4D(nextCtx);
  const view3Dt = projectVirtual3Dt(pose4D);
  const lastInfer = inferInterposer(state.weightsQ16, nextCtx);

  const chosen = INTERPOSER_ACTIONS[lastInfer.chosenActionId];
  const { db: holoDb, slot } = commit6nfFact(
    state.holoDb,
    nextTick,
    chosen.axis,
    OPCODES.OP_LYAPUNOV_SIEVE,
    pose4D.w,
    `Tick ${nextTick}: ${chosen.mnemonic}`
  );

  // Coherence settles toward a steady Q16 band
  const coherenceQ16 = q16FromCenti(45 + ((nextTick * 5) % 30));
  const { regime, pState } = computeTimeLiquidRegime(coherenceQ16, nextCtx);
  const metrics = computeBe100Metrics(holoDb, lastInfer);

  return {
    ...state,
    tick: nextTick,
    regime,
    pState,
    coherenceQ16,
    ctxCenti: nextCtx,
    lastInfer,
    pose4D,
    view3Dt,
    holoDb,
    metrics,
    lastEvent: `Tick ${nextTick} · ${chosen.label} · CRC ${crc32Hex(slot.crc32)}${slot.clamped ? ' · BAN3 CLAMP' : ''}`,
  };
}

export function applyHitlPromotion(
  state: Be100CaretakerState,
  promoAction: number,
  suppressAction = 0
): Be100CaretakerState {
  const promoSpec = INTERPOSER_ACTIONS[promoAction];
  if (!promoSpec || promoSpec.guardOpcode === OPCODES.OP_TOOL_MISMATCH_GUARD) {
    return {
      ...state,
      lastEvent: `Blocked promotion of ${promoSpec?.mnemonic ?? 'action'} · OP_TOOL_MISMATCH_GUARD`,
    };
  }
  const weightsQ16 = hitlOjaPromote(
    state.weightsQ16,
    state.ctxCenti,
    promoAction,
    suppressAction,
    ETA_DEFAULT
  );
  const lastInfer = inferInterposer(weightsQ16, state.ctxCenti);
  const avgWeight = lastInfer.evaluations[promoAction].weightAvgQ16;

  const { db: holoDb, slot } = commit6nfFact(
    state.holoDb,
    state.tick,
    promoSpec.axis,
    OPCODES.OP_HEBB_PROMOTE,
    avgWeight,
    `HITL Oja promote ${promoSpec.mnemonic}`
  );
  const metrics = computeBe100Metrics(holoDb, lastInfer);

  return {
    ...state,
    weightsQ16,
    lastInfer,
    holoDb,
    metrics,
    lastEvent: `HITL promoted ${promoSpec.label} (η=0.15) · CRC ${crc32Hex(slot.crc32)}`,
  };
}

export function updateCaretakerCtx(
  state: Be100CaretakerState,
  channelIndex: number,
  valueCenti: number
): Be100CaretakerState {
  if (channelIndex < 0 || channelIndex >= CTX_DIM) return state;
  const clamped = Math.max(0, Math.min(100, Math.round(valueCenti)));
  const ctxCenti = state.ctxCenti.slice();
  ctxCenti[channelIndex] = clamped;
  const pose4D = liftSensorsTo4D(ctxCenti);
  const view3Dt = projectVirtual3Dt(pose4D);
  const lastInfer = inferInterposer(state.weightsQ16, ctxCenti);
  const { regime, pState } = computeTimeLiquidRegime(state.coherenceQ16, ctxCenti);
  const metrics = computeBe100Metrics(state.holoDb, lastInfer);
  return {
    ...state,
    ctxCenti,
    pose4D,
    view3Dt,
    lastInfer,
    regime,
    pState,
    metrics,
    lastEvent: `ctx[${channelIndex}] set to ${clamped}c · 4D pose updated`,
  };
}

export function commitCustomCaretakerFact(
  state: Be100CaretakerState,
  axis: number,
  rawCenti: number,
  note: string
): Be100CaretakerState {
  const safeAxis = Math.max(0, Math.min(7, axis | 0));
  const rawQ16 = q16FromCenti(Math.round(rawCenti));
  const { db: holoDb, slot } = commit6nfFact(
    state.holoDb,
    state.tick,
    safeAxis,
    OPCODES.OP_LYAPUNOV_SIEVE,
    rawQ16,
    note.trim() || `Manual fact axis ${safeAxis}`
  );
  const metrics = computeBe100Metrics(holoDb, state.lastInfer);
  return {
    ...state,
    holoDb,
    metrics,
    lastEvent: slot.clamped
      ? `BAN3 clamped ${q16ToDisplay(rawQ16, 2)} → ${q16ToDisplay(slot.valQ16, 4)} · ΔV=${q16ToDisplay(slot.deltaVQ16, 4)}`
      : `Committed slot #${slot.slotIndex} · CRC ${crc32Hex(slot.crc32)}`,
  };
}

// ---------------------------------------------------------------------------
// 3D+t Volumetric Atrium Inspectable Element Definition
// ---------------------------------------------------------------------------

export const BE100_CARETAKER_ELEMENT: InspectableElement = {
  id: BE100_CARETAKER_ID,
  kind: 'caretaker',
  code: 'CARETAKER · 4dOS',
  title: 'BE <> 1.0.0 · Sovereign Kernel',
  shortTitle: 'BE <> 1.0.0',
  wing: 'core',
  lab: 'joint',
  accentHex: '#C59A3F',
  invariant: 'BAN3 = ±0x7000 · ΔV ≤ 0 · malloc = 0 · H = 0',
  summaryByLens: {
    preschool:
      'A friendly spinning brass lantern that patrols the hall and stops rough shortcuts with soft bumpers.',
    kid: 'Meet BE <> 1.0.0, our helper droid! It counts in exact whole ticks, remembers every step with a seal, and blocks the brute hammer.',
    student:
      'A deterministic Q16.16 caretaker patrolling the 3D+t Atrium—running a 64-slot CRC32 HoloDB ring, BAN3 bounds, and a guarded interposer.',
    builder:
      'No black-box chatbot here: inspect live fixed-point ticks, promote safe actions via Oja-Hebbian HITL, and audit every 6NF slot.',
    engineer:
      'Freestanding-style TypeScript mirror of BE-1.0.0 (4d_only profile): Q16.16 fixed-point, Lyapunov sieve ΔV ≤ 0, Proof-Sieved ACT_0..ACT_5, IEEE CRC32 chaining.',
    researcher:
      'Embodied governance caretaker coupling bounded peer equality (“Wszyscy tacy sami — else BAN3”) with explicit epistemic hygiene (self_certified = 0, H = 0).',
  },
  deepExplanation:
    'BE <> 1.0.0 patrols the sunlit Atrium as its deterministic caretaker entity—never a black-box chatbot, never an autonomous master. Every tick lifts 8 virtual sensor channels into a 4D pose (x, y, z, w/t), clamps impulses to the egalitarian BAN3 rail (±0x7000 = ±0.4375), verifies contractive Lyapunov stability (ΔV ≤ 0), screens adversarial shortcuts like ACT_5: BRUTE_HAMMER_ON_KOTEK before argmax, and chains each 6NF fact into an inspectable 64-slot HoloDB ring using IEEE CRC32.',
  subConcepts: [
    {
      name: 'BAN3 Egalitarian Rail (±0x7000)',
      detail: 'Enforces “Wszyscy tacy sami — else BAN3”: no signal or peer rank exceeds safe bounds.',
    },
    {
      name: 'Proof-Sieved Interposer (ACT_0..ACT_5)',
      detail: 'High-weight brute actions (impulse 500 > yield 2) are masked before selection; humans promote safe actions via Oja-Hebbian learning.',
    },
    {
      name: 'HoloDB 6NF Ring & CRC32 Chain',
      detail: 'Bi-directional ForwardSpine ↔ InvertedHeads index across 64 deterministic slots with zero heap allocation in the freestanding kernel.',
    },
  ],
  useCases: [
    {
      domain: 'Explainable Atrium Guiding',
      example: 'Adapts its deterministic readout across CQNL, English, Polish, and Nepali registers while staying honest about H = 0.',
    },
    {
      domain: 'Safe Human-in-the-Loop Control',
      example: 'Demonstrates how hard mathematical guardrails block harmful high-scoring actions before any actuator executes.',
    },
    {
      domain: 'Portable Auditability',
      example: 'Runs locally in your browser via localStorage with zero accounts, zero cloud telemetry, and zero external API keys.',
    },
  ].map(({ domain, example }) => ({ domain, example })),
  labNote:
    'Open the Caretaker Console below to step live Q16.16 ticks, test the Proof Sieve against ACT_5, commit clamped 6NF facts, or read the CIRA+GNU Charter.',
};
