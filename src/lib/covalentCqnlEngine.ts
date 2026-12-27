// ---------------------------------------------------------------------------
// covalent_cqnl_engine — Pure TypeScript Q16.16 Deterministic Engine Mirror
// Zero IEEE-754 floats inside compute/state paths (integer / BigInt only).
// JSON-serializable state for localStorage persistence across Atrium sessions.
// Educational browser mirror: self_certified = 0 · H = 0 · malloc = 0 spirit.
// ---------------------------------------------------------------------------

import type { LensId } from './labCatalog';

// --- Canonical Q16.16 Constants ---
export const Q16_ZERO = 0x00000000;
export const Q16_ONE = 0x00010000; // 1.0
export const Q16_HALF = 0x00008000; // 0.5
export const Q16_BAN3 = 0x00007000; // ±7/16 = ±0.4375 (28672)
export const Q16_PI = 0x0003243f; // 3.141586
export const Q16_TWO_PI = 0x0006487e; // 6.283173
export const Q16_HALF_PI = 0x0001921f; // 1.570786
export const Q16_E = 0x0002b7e1; // 2.718277
export const Q16_E_PLUS_PI = 0x0005dc20; // e + π
export const Q16_G_OTTAWA = 0x0009ce77; // 9.8065 m/s²
export const CQNL_USURY_FLOOR = 0;

export const CORDIC_GAIN_INV = 0x00009b74; // ≈ 0.607253
export const CORDIC_ATAN_TAB: readonly number[] = [
  0x0000c90f, 0x000076b1, 0x00003eb6, 0x00001fd5,
  0x00000ffa, 0x000007ff, 0x000003ff, 0x000001ff,
  0x000000ff, 0x0000007f, 0x0000003f, 0x0000001f,
  0x0000000f, 0x00000007, 0x00000003, 0x00000001,
];

// --- Canonical Magic Identifiers ---
export const MAZUR_HOLON_ID = 0x4d415a55; // "MAZU"
export const MAGIC_EBBE = 0x45424245; // "EBBE"
export const MAGIC_TOM1 = 0x544f4d31; // "TOM1"
export const MAGIC_TRD1 = 0x54524431; // "TRD1"
export const MAGIC_CONT = 0x434f4e54; // "CONT"
export const MAGIC_ORG = 0x4f524700; // "ORG\0"

// --- Strict Integer Q16.16 Arithmetic ---
export function q16Add(a: number, b: number): number {
  return ((a | 0) + (b | 0)) | 0;
}

export function q16Sub(a: number, b: number): number {
  return ((a | 0) - (b | 0)) | 0;
}

export function q16Mul(a: number, b: number): number {
  const prod = BigInt(a | 0) * BigInt(b | 0);
  return Number((prod >> 16n) & 0xffffffffn) | 0;
}

export function q16Div(a: number, b: number): number {
  const den = BigInt(b | 0);
  if (den === 0n) return 0;
  const num = BigInt(a | 0) << 16n;
  return Number((num / den) & 0xffffffffn) | 0;
}

export function q16Abs(a: number): number {
  const v = a | 0;
  return v < 0 ? (-v) | 0 : v;
}

export function q16Ban3(a: number): number {
  const v = a | 0;
  if (v > Q16_BAN3) return Q16_BAN3;
  if (v < -Q16_BAN3) return -Q16_BAN3;
  return v;
}

export function q16Clamp(a: number, lo: number, hi: number): number {
  const v = a | 0;
  if (v < (lo | 0)) return lo | 0;
  if (v > (hi | 0)) return hi | 0;
  return v;
}

/** Integer digit-by-digit square root of unsigned Q16.16 value. */
export function q16Sqrt(a: number): number {
  if ((a | 0) <= 0) return 0;
  let n = BigInt(a >>> 0) << 16n;
  let res = 0n;
  let bit = 1n << 46n;
  while (bit > n) bit >>= 2n;
  while (bit !== 0n) {
    if (n >= res + bit) {
      n -= res + bit;
      res = (res >> 1n) + bit;
    } else {
      res >>= 1n;
    }
    bit >>= 2n;
  }
  return Number(res & 0x7fffffffn) | 0;
}

/** 16-iteration shift-add CORDIC returning { sin, cos } in Q16.16. */
export function q16CordicSinCos(angleQ16: number): { sin: number; cos: number } {
  let z = angleQ16 | 0;
  // Fold into [-PI, PI]
  while (z > Q16_PI) z = (z - Q16_TWO_PI) | 0;
  while (z < -Q16_PI) z = (z + Q16_TWO_PI) | 0;

  let negate = false;
  if (z > Q16_HALF_PI) {
    z = (z - Q16_PI) | 0;
    negate = true;
  } else if (z < -Q16_HALF_PI) {
    z = (z + Q16_PI) | 0;
    negate = true;
  }

  let x = CORDIC_GAIN_INV;
  let y = 0;
  for (let i = 0; i < 16; i++) {
    const dx = x >> i;
    const dy = y >> i;
    if (z >= 0) {
      x = (x - dy) | 0;
      y = (y + dx) | 0;
      z = (z - CORDIC_ATAN_TAB[i]) | 0;
    } else {
      x = (x + dy) | 0;
      y = (y - dx) | 0;
      z = (z + CORDIC_ATAN_TAB[i]) | 0;
    }
  }
  if (negate) {
    x = (-x) | 0;
    y = (-y) | 0;
  }
  return { sin: y, cos: x };
}

export function xorshift32Step(state: number): number {
  let x = state >>> 0;
  if (x === 0) x = Q16_E_PLUS_PI >>> 0;
  x ^= (x << 13) >>> 0;
  x ^= x >>> 17;
  x ^= (x << 5) >>> 0;
  return x >>> 0;
}

/** FNV-1a 32-bit state digest over an integer word array. */
export function cqnlHashState(words: readonly number[], seed = 0x811c9dc5): number {
  let h = seed >>> 0;
  for (let i = 0; i < words.length; i++) {
    const w = words[i] >>> 0;
    for (let b = 0; b < 4; b++) {
      h ^= (w >>> (b * 8)) & 0xff;
      h = Math.imul(h, 0x01000193) >>> 0;
    }
  }
  return h >>> 0;
}

export function cqnlIdentityOk(): boolean {
  return q16Mul(0x00001234, Q16_ONE) === 0x00001234;
}

/** Display-only formatter; never fed back into engine arithmetic. */
export function q16Format(q16: number, decimals = 4): string {
  const v = q16 | 0;
  const neg = v < 0;
  const abs = Math.abs(v);
  const whole = Math.floor(abs / Q16_ONE);
  const scale = 10 ** decimals;
  const frac = Math.floor(((abs % Q16_ONE) * scale) / Q16_ONE);
  return `${neg ? '-' : ''}${whole}.${String(frac).padStart(decimals, '0')}`;
}

export function q16ToHex(val: number, digits = 8): string {
  return `0x${(val >>> 0).toString(16).toUpperCase().padStart(digits, '0')}`;
}

// --- Atomic (0 | 1 | U) Kleene Three-Valued Logic & 16-Lane Quadbit Word ---
export const A01U_0 = 0; // 0b00
export const A01U_1 = 1; // 0b01
export const A01U_U = 2; // 0b10
export const A01U_ILL = 3; // 0b11 -> normalizes to U

export type AtomicTrit = 0 | 1 | 2;

export function a01uNorm(raw: number): AtomicTrit {
  const v = raw & 0x3;
  return v === A01U_0 ? 0 : v === A01U_1 ? 1 : 2;
}

export function a01uNot(a: number): AtomicTrit {
  const v = a01uNorm(a);
  return v === 0 ? 1 : v === 1 ? 0 : 2;
}

/** Kleene AND (min under 0 < U < 1). */
export function a01uAnd(a: number, b: number): AtomicTrit {
  const x = a01uNorm(a);
  const y = a01uNorm(b);
  if (x === 0 || y === 0) return 0;
  if (x === 1 && y === 1) return 1;
  return 2;
}

/** Kleene OR (max under 0 < U < 1). */
export function a01uOr(a: number, b: number): AtomicTrit {
  const x = a01uNorm(a);
  const y = a01uNorm(b);
  if (x === 1 || y === 1) return 1;
  if (x === 0 && y === 0) return 0;
  return 2;
}

export function a01uXor(a: number, b: number): AtomicTrit {
  const x = a01uNorm(a);
  const y = a01uNorm(b);
  if (x === 2 || y === 2) return 2;
  return x === y ? 0 : 1;
}

export function a01uImpl(a: number, b: number): AtomicTrit {
  return a01uOr(a01uNot(a), b);
}

export function a01uConsensus(a: number, b: number): AtomicTrit {
  const x = a01uNorm(a);
  const y = a01uNorm(b);
  return x === y ? x : 2;
}

export function a01uMajority3(a: number, b: number, c: number): AtomicTrit {
  const vals = [a01uNorm(a), a01uNorm(b), a01uNorm(c)];
  let ones = 0;
  let zeros = 0;
  for (const v of vals) {
    if (v === 1) ones++;
    else if (v === 0) zeros++;
  }
  if (ones >= 2) return 1;
  if (zeros >= 2) return 0;
  return 2;
}

export function a01uMux(sel: number, when0: number, when1: number): AtomicTrit {
  const s = a01uNorm(sel);
  if (s === 0) return a01uNorm(when0);
  if (s === 1) return a01uNorm(when1);
  return a01uConsensus(when0, when1);
}

export function a01uToQ16Ban3(a: number): number {
  return a01uNorm(a) === 1 ? Q16_BAN3 : Q16_ZERO;
}

export function a01uLabel(a: number): '0' | '1' | 'U' {
  const v = a01uNorm(a);
  return v === 0 ? '0' : v === 1 ? '1' : 'U';
}

export function quadbitGet(word: number, lane: number): AtomicTrit {
  const shift = (lane & 0xf) * 2;
  return a01uNorm((word >>> shift) & 0x3);
}

export function quadbitSet(word: number, lane: number, val: number): number {
  const shift = (lane & 0xf) * 2;
  const mask = ~(0x3 << shift);
  return ((word & mask) | (a01uNorm(val) << shift)) >>> 0;
}

export function quadbitAndN(a: number, b: number): number {
  let out = 0;
  for (let i = 0; i < 16; i++) out = quadbitSet(out, i, a01uAnd(quadbitGet(a, i), quadbitGet(b, i)));
  return out >>> 0;
}

export function quadbitOrN(a: number, b: number): number {
  let out = 0;
  for (let i = 0; i < 16; i++) out = quadbitSet(out, i, a01uOr(quadbitGet(a, i), quadbitGet(b, i)));
  return out >>> 0;
}

export function quadbitXorN(a: number, b: number): number {
  let out = 0;
  for (let i = 0; i < 16; i++) out = quadbitSet(out, i, a01uXor(quadbitGet(a, i), quadbitGet(b, i)));
  return out >>> 0;
}

export function quadbitFoldAnd(word: number, count = 16): AtomicTrit {
  let acc: AtomicTrit = 1;
  for (let i = 0; i < count; i++) acc = a01uAnd(acc, quadbitGet(word, i));
  return acc;
}

export function quadbitFoldOr(word: number, count = 16): AtomicTrit {
  let acc: AtomicTrit = 0;
  for (let i = 0; i < count; i++) acc = a01uOr(acc, quadbitGet(word, i));
  return acc;
}

export interface AtriumAtomicLaneMeta {
  lane: number;
  key: string;
  label: string;
  defaultVal: AtomicTrit;
  openGate?: boolean;
}

export const ATRIUM_ATOMIC_LANES: readonly AtriumAtomicLaneMeta[] = [
  { lane: 0, key: 'welcome', label: 'Welcome', defaultVal: 0 },
  { lane: 1, key: '3d_hall', label: '3D+t Hall', defaultVal: 0 },
  { lane: 2, key: 'story', label: 'Story', defaultVal: 0 },
  { lane: 3, key: 'atrium_walk', label: 'Atrium Walk', defaultVal: 0 },
  { lane: 4, key: 'compass', label: 'Compass', defaultVal: 0 },
  { lane: 5, key: 'twin_labs', label: 'Twin Labs', defaultVal: 0 },
  { lane: 6, key: 'workbench', label: 'Workbench', defaultVal: 0 },
  { lane: 7, key: 'covalent', label: 'Covalent', defaultVal: 0 },
  { lane: 8, key: 'signal_gate', label: 'Signal Gate', defaultVal: 0 },
  { lane: 9, key: 'quorum_seal', label: 'Quorum Seal', defaultVal: 0 },
  { lane: 10, key: 'untopia', label: 'UnTopia', defaultVal: 0 },
  { lane: 11, key: 'passport', label: 'Passport', defaultVal: 0 },
  { lane: 12, key: 'be100_caretaker', label: 'BE <> Console', defaultVal: 1 },
  { lane: 13, key: 'holodb_parity', label: 'HoloDB Parity', defaultVal: 1 },
  { lane: 14, key: 'formal_v', label: 'Formal Lean', defaultVal: 2, openGate: true },
  { lane: 15, key: 'silicon_a', label: 'Silicon Gate', defaultVal: 2, openGate: true },
];

// --- Mazur Autonomous System (układ samodzielny) ---
export const MAZUR_POWER_IDLE = 0; // moc jałowa
export const MAZUR_POWER_WORK = 1; // moc robocza
export const MAZUR_POWER_FAULT = 2; // overdrive / quarantine

export const MAZUR_STAGE_REGISTER = 0;
export const MAZUR_STAGE_ESTIMATE = 1;
export const MAZUR_STAGE_CORRELATE = 2;
export const MAZUR_STAGE_MOTIVATE = 3;
export const MAZUR_STAGE_ACT = 4;

export const MAZUR_STAGE_NAMES = [
  'REGISTER',
  'ESTIMATE',
  'CORRELATE',
  'MOTIVATE',
  'ACT',
] as const;

export const MAZUR_FLAG_BAN3_FAULT = 0x00000001;
export const MAZUR_FLAG_IDLE = 0x00000002;
export const MAZUR_FLAG_WORK = 0x00000004;
export const MAZUR_FLAG_MOTIVATED = 0x00000008;

export const MAZUR_GAMMA_Q16 = 0x0000f333; // ≈ 0.95

export interface MazurCharacter {
  dynamismQ16: number;
  breadthQ16: number;
  levelQ16: number;
  evolutionQ16: number;
}

export interface MazurState {
  holonId: number;
  powerMode: 0 | 1 | 2;
  stage: 0 | 1 | 2 | 3 | 4;
  tickCount: number;
  flags: number;
  energyQ16: number;
  motivationQ16: number;
  sievedSignalQ16: number;
  character: MazurCharacter;
}

export function mazurSieve(x: number): number {
  return q16Ban3(q16Mul(x, MAZUR_GAMMA_Q16));
}

export function createMazurState(): MazurState {
  return {
    holonId: MAZUR_HOLON_ID,
    powerMode: MAZUR_POWER_WORK,
    stage: MAZUR_STAGE_REGISTER,
    tickCount: 0,
    flags: MAZUR_FLAG_WORK,
    energyQ16: 0x00004800,
    motivationQ16: 0x00003000,
    sievedSignalQ16: 0x00002000,
    character: {
      dynamismQ16: 0x00003000,
      breadthQ16: 0x00002800,
      levelQ16: 0x00003c00,
      evolutionQ16: 0x00001800,
    },
  };
}

export function stepMazurTick(state: MazurState, stimulusQ16 = 0x00002400): MazurState {
  const sieved = mazurSieve(stimulusQ16);
  if (state.powerMode === MAZUR_POWER_IDLE) {
    return {
      ...state,
      tickCount: (state.tickCount + 1) | 0,
      flags: MAZUR_FLAG_IDLE,
      sievedSignalQ16: q16Mul(state.sievedSignalQ16, 0x0000c000),
      energyQ16: q16Clamp(q16Sub(state.energyQ16, 0x00000200), 0, Q16_BAN3),
    };
  }

  const nextStage = (((state.stage + 1) % 5) as 0 | 1 | 2 | 3 | 4);
  const rawOver = q16Abs(stimulusQ16) > Q16_BAN3;
  const nextMot = q16Ban3(
    q16Add(q16Mul(state.motivationQ16, 0x0000d999), q16Mul(q16Abs(sieved), 0x00003333))
  );
  const dyn = q16Ban3(q16Add(q16Mul(state.character.dynamismQ16, 0x0000e666), q16Mul(q16Abs(sieved), 0x00002666)));
  const brd = q16Ban3(q16Add(q16Mul(state.character.breadthQ16, 0x0000e666), nextStage === 2 ? 0x00001000 : 0x00000800));
  const lvl = q16Ban3(q16Add(q16Mul(state.character.levelQ16, 0x0000f000), 0x00000800));
  const evo = q16Ban3(q16Add(q16Mul(state.character.evolutionQ16, 0x0000f000), nextStage === 4 ? 0x00001400 : 0x00000400));

  let flags = MAZUR_FLAG_WORK;
  if (nextMot >= 0x00002800) flags |= MAZUR_FLAG_MOTIVATED;
  if (rawOver) flags |= MAZUR_FLAG_BAN3_FAULT;

  return {
    ...state,
    stage: nextStage,
    tickCount: (state.tickCount + 1) | 0,
    flags,
    energyQ16: q16Ban3(q16Add(q16Mul(state.energyQ16, 0x0000e000), q16Abs(sieved) >> 1)),
    motivationQ16: nextMot,
    sievedSignalQ16: sieved,
    character: {
      dynamismQ16: dyn,
      breadthQ16: brd,
      levelQ16: lvl,
      evolutionQ16: evo,
    },
  };
}

// --- 7-Order Kinematic Jet (Φ⁰..Φ⁶) ---
export const CQNL7_ORDER_COUNT = 7;
export const CQNL7_ORDER_NAMES = [
  'Φ⁰ anchor',
  'Φ¹ vel',
  'Φ² accel',
  'Φ³ jerk',
  'Φ⁴ snap',
  'Φ⁵ crackle',
  'Φ⁶ pop',
] as const;

export const CQNL7_GAINS: readonly number[] = [
  0x00010000,
  0x00080000,
  0x00100000,
  0x00180000,
  0x00200000,
  0x00280000,
  0x00300000,
];

export const CQNL7_DT = 0x00000100; // 1/256
export const CQNL7_DAMP = 0x0000f000; // 0.9375

export interface SevenOrdersState {
  phi: number[]; // length 7
  phiRef: number[]; // length 7
  lastControlQ16: number;
  cassiniInvQ16: number;
  stepCount: number;
}

export function createSevenOrders(initialAnchor = 0x00004000): SevenOrdersState {
  return {
    phi: [initialAnchor, 0, 0, 0, 0, 0, 0],
    phiRef: [0, 0, 0, 0, 0, 0, 0],
    lastControlQ16: 0,
    cassiniInvQ16: q16Mul(Q16_E, Q16_PI),
    stepCount: 0,
  };
}

export function stepSevenOrders(state: SevenOrdersState): SevenOrdersState {
  const phi = state.phi.slice(0, 7);
  let sum = 0;
  for (let k = 0; k < 6; k++) {
    const err = q16Sub(phi[k], state.phiRef[k]);
    sum = q16Add(sum, -q16Mul(CQNL7_GAINS[k], err));
  }
  const u = q16Ban3(sum);
  phi[6] = u;
  // Cascade downward with contractive damping so position settles cleanly
  for (let k = 5; k >= 0; k--) {
    const delta = q16Mul(phi[k + 1], CQNL7_DT);
    const damped = q16Mul(phi[k], CQNL7_DAMP);
    phi[k] = q16Ban3(q16Add(damped, delta));
  }
  // Ensure anchor converges smoothly toward phiRef[0]
  const pull = q16Mul(q16Sub(state.phiRef[0], phi[0]), 0x00002800);
  phi[0] = q16Ban3(q16Add(phi[0], pull));

  return {
    ...state,
    phi,
    lastControlQ16: u,
    stepCount: (state.stepCount + 1) | 0,
  };
}

export function pulseSevenOrders(state: SevenOrdersState, impulseQ16 = 0x00006000): SevenOrdersState {
  const phi = state.phi.slice(0, 7);
  phi[0] = q16Ban3(q16Add(phi[0], impulseQ16));
  phi[1] = q16Ban3(q16Mul(impulseQ16, 0x00004000));
  return { ...state, phi };
}

// --- Wieczorek 64-bit FeRAM Quire & Coo-Coo Nibble Dispatch ---
export const COO_SILENCE_HOLD = 0x0;
export const COO_PEWEX_SUBSIDY = 0x1;
export const COO_WHEEL_STEP = 0x2;
export const COO_DRUM_BIAS_LOCK = 0x4;
export const COO_COUPON_COMMIT = 0x8;

export const COO_LABELS: Record<number, string> = {
  0x0: 'SILENCE_HOLD',
  0x1: 'PEWEX_SUBSIDY',
  0x2: 'WHEEL_STEP',
  0x4: 'DRUM_BIAS_LOCK',
  0x8: 'COUPON_COMMIT',
};

export interface QuireState {
  state44Hi: number; // upper 12 bits of 44-bit state
  state44Lo: number; // lower 32 bits of 44-bit state
  personality16: number;
  comm4: number;
  commits: number;
  lastNibble: number;
}

export function createQuireState(): QuireState {
  return {
    state44Hi: 0x000001ab,
    state44Lo: 0x4d415a55,
    personality16: 0xbe10,
    comm4: COO_SILENCE_HOLD,
    commits: 0,
    lastNibble: COO_SILENCE_HOLD,
  };
}

export function packQuireBigInt(q: QuireState): bigint {
  const s44 = ((BigInt(q.state44Hi & 0xfff) << 32n) | BigInt(q.state44Lo >>> 0)) & ((1n << 44n) - 1n);
  return (s44 << 20n) | (BigInt(q.personality16 & 0xffff) << 4n) | BigInt(q.comm4 & 0xf);
}

export function unpackQuireBigInt(raw: bigint, commits = 0, lastNibble = 0): QuireState {
  const s44 = (raw >> 20n) & ((1n << 44n) - 1n);
  return {
    state44Hi: Number((s44 >> 32n) & 0xfffn),
    state44Lo: Number(s44 & 0xffffffffn) >>> 0,
    personality16: Number((raw >> 4n) & 0xffffn),
    comm4: Number(raw & 0xfn),
    commits,
    lastNibble: lastNibble & 0xf,
  };
}

export function dispatchCooNibble(q: QuireState, nibble: number): QuireState {
  const c = nibble & 0xf;
  let s44 = ((BigInt(q.state44Hi & 0xfff) << 32n) | BigInt(q.state44Lo >>> 0)) & ((1n << 44n) - 1n);
  let pers = q.personality16 & 0xffff;
  let commits = q.commits;

  if (c === COO_SILENCE_HOLD) {
    return { ...q, comm4: COO_SILENCE_HOLD, lastNibble: c };
  }
  if (c & COO_PEWEX_SUBSIDY) {
    // Non-destructive equilibrium boost
    pers = (pers + 0x0011) & 0xffff;
  }
  if (c & COO_DRUM_BIAS_LOCK) {
    // Clear low 5 bits to lock drum phase cleanly
    s44 &= ~0x1fn;
  }
  if (c & COO_WHEEL_STEP) {
    // 44-bit LFSR step with tap 0x80000000019n
    const lsb = s44 & 1n;
    s44 >>= 1n;
    if (lsb === 1n) s44 ^= 0x80000000019n;
    s44 &= (1n << 44n) - 1n;
  }
  if (c & COO_COUPON_COMMIT) {
    commits = (commits + 1) | 0;
  }
  return {
    state44Hi: Number((s44 >> 32n) & 0xfffn),
    state44Lo: Number(s44 & 0xffffffffn) >>> 0,
    personality16: pers,
    comm4: c,
    commits,
    lastNibble: c,
  };
}

// --- 2-NN Continuum Blend (LAYER_N_KEYS) ---
export const LAYER_N_KEYS: readonly { name: string; q16: number; valueQ16: number }[] = [
  { name: '0', q16: 0x00000000, valueQ16: 0x00000000 },
  { name: '1', q16: Q16_ONE, valueQ16: 0x00001800 },
  { name: 'e', q16: Q16_E, valueQ16: 0x00003200 },
  { name: 'π', q16: Q16_PI, valueQ16: 0x00003c00 },
  { name: 'e+π', q16: Q16_E_PLUS_PI, valueQ16: 0x00005800 },
  { name: '2π', q16: Q16_TWO_PI, valueQ16: 0x00006800 },
];

export interface TwoNnBlendResult {
  snapped: boolean;
  keyA: string;
  keyB: string;
  weightAQ16: number;
  weightBQ16: number;
  outputQ16: number;
  partitionSumQ16: number;
}

export function evaluate2nnBlend(nQ16: number, epsQ16 = 0x0100): TwoNnBlendResult {
  const n = q16Clamp(nQ16, 0, Q16_TWO_PI);
  for (let i = 0; i < LAYER_N_KEYS.length; i++) {
    const k = LAYER_N_KEYS[i];
    if (q16Abs(q16Sub(n, k.q16)) < epsQ16) {
      return {
        snapped: true,
        keyA: k.name,
        keyB: k.name,
        weightAQ16: Q16_ONE,
        weightBQ16: 0,
        outputQ16: q16Ban3(k.valueQ16),
        partitionSumQ16: Q16_ONE,
      };
    }
  }
  let lo = LAYER_N_KEYS[0];
  let hi = LAYER_N_KEYS[LAYER_N_KEYS.length - 1];
  for (let i = 0; i < LAYER_N_KEYS.length - 1; i++) {
    if (n >= LAYER_N_KEYS[i].q16 && n <= LAYER_N_KEYS[i + 1].q16) {
      lo = LAYER_N_KEYS[i];
      hi = LAYER_N_KEYS[i + 1];
      break;
    }
  }
  const span = q16Sub(hi.q16, lo.q16);
  const wB = span > 0 ? q16Clamp(q16Div(q16Sub(n, lo.q16), span), 0, Q16_ONE) : 0;
  const wA = q16Sub(Q16_ONE, wB);
  const out = q16Ban3(q16Add(q16Mul(wA, lo.valueQ16), q16Mul(wB, hi.valueQ16)));
  return {
    snapped: false,
    keyA: lo.name,
    keyB: hi.name,
    weightAQ16: wA,
    weightBQ16: wB,
    outputQ16: out,
    partitionSumQ16: q16Add(wA, wB),
  };
}

// --- 3D Morton Z-Order (10 bits per axis) ---
function splitBy3(x: number): number {
  let n = x & 0x3ff;
  n = (n | (n << 16)) & 0x030000ff;
  n = (n | (n << 8)) & 0x0300f00f;
  n = (n | (n << 4)) & 0x030c30c3;
  n = (n | (n << 2)) & 0x09249249;
  return n >>> 0;
}

function compactBy3(x: number): number {
  let n = x & 0x09249249;
  n = (n | (n >>> 2)) & 0x030c30c3;
  n = (n | (n >>> 4)) & 0x0300f00f;
  n = (n | (n >>> 8)) & 0x030000ff;
  n = (n | (n >>> 16)) & 0x000003ff;
  return n >>> 0;
}

export function mortonEncode3D(x: number, y: number, z: number): number {
  return (splitBy3(x) | (splitBy3(y) << 1) | (splitBy3(z) << 2)) >>> 0;
}

export function mortonDecode3D(code: number): { x: number; y: number; z: number } {
  const c = code >>> 0;
  return {
    x: compactBy3(c),
    y: compactBy3(c >>> 1),
    z: compactBy3(c >>> 2),
  };
}

// --- EBBE Sovereign Root, Tom-Be Omnimodal Persona & Autopoietic Triad ---
export const TRANSDUCTION_CHANNELS = {
  PHOTO_GEOMETRY: 0x0001,
  VIDEO_STREAM: 0x0002,
  STT_TTS_SPEECH: 0x0004,
  UI_INTERFACE: 0x0008,
  MUSIC_AUDIO: 0x0010,
  KM_INTERFACE: 0x0020,
} as const;

export const CHANNEL_META: readonly { mask: number; label: string; short: string }[] = [
  { mask: TRANSDUCTION_CHANNELS.PHOTO_GEOMETRY, label: 'Photo / 3D Geom', short: 'GEO' },
  { mask: TRANSDUCTION_CHANNELS.VIDEO_STREAM, label: 'Story Stream', short: 'VID' },
  { mask: TRANSDUCTION_CHANNELS.STT_TTS_SPEECH, label: 'Voice (TTS)', short: 'VOX' },
  { mask: TRANSDUCTION_CHANNELS.UI_INTERFACE, label: 'UI Surface', short: 'UI' },
  { mask: TRANSDUCTION_CHANNELS.MUSIC_AUDIO, label: 'Arcade Audio', short: 'AUD' },
  { mask: TRANSDUCTION_CHANNELS.KM_INTERFACE, label: 'Key / Motion', short: 'KM' },
];

export interface EbbeRootBlock {
  magicHeader: number;
  activeDomainCount: number;
  verifiedContractPhases: number;
  globalWorkQ0Q16: number;
  globalStrainQ3Q16: number;
}

export interface TomBePersonaBlock {
  magicHeader: number;
  activeChannelMask: number;
  kinDxQ8: number;
  kinDyQ8: number;
}

export interface AutopoieticTriadBlock {
  magicHeader: number;
  antecedentHashNMinus1: number;
  operationalQ0N: number;
  operationalQ3N: number;
  projectionQ0NPlus1: number;
  carbonPeerPresent: boolean;
}

// --- Whole-App Event Bridge ---
export type AtriumEventKind =
  | 'view_welcome'
  | 'view_atrium'
  | 'navigate_section'
  | 'change_lens'
  | 'change_curiosity'
  | 'open_3d'
  | 'open_story'
  | 'open_arcade_covalent'
  | 'open_arcade_signal'
  | 'open_arcade_quorum'
  | 'open_arcade_untopia'
  | 'close_arcade'
  | 'inspect_room'
  | 'save_stop'
  | 'visit_stop'
  | 'open_passport'
  | 'open_caretaker'
  | 'toggle_speech'
  | 'wayfinder_query';

export interface AtriumEvent {
  kind: AtriumEventKind;
  detail?: string;
  sectionId?: string;
  dx?: number;
  dy?: number;
}

export interface EngineEventLogEntry {
  seq: number;
  kind: AtriumEventKind;
  zone: string;
  label: string;
  hashHex: string;
}

export interface SelftestCheck {
  name: string;
  ok: boolean;
  detail: string;
}

export interface SelftestReport {
  passed: number;
  total: number;
  failures: number;
  checks: SelftestCheck[];
}

export interface CovalentCaretakerEngineState {
  version: 1;
  seq: number;
  rngState: number;
  stateHash: number;
  currentZone: string;
  lastEventLabel: string;
  atomicWord: number; // 16-lane quadbit word
  mazur: MazurState;
  sevenOrders: SevenOrdersState;
  quire: QuireState;
  continuumProbeQ16: number;
  mortonCoords: { x: number; y: number; z: number };
  cordicAngleQ16: number;
  ebbeRoot: EbbeRootBlock;
  persona: TomBePersonaBlock;
  triad: AutopoieticTriadBlock;
  speechActive: boolean;
  eventLog: EngineEventLogEntry[];
  lastSelftest: SelftestReport | null;
}

function buildInitialAtomicWord(): number {
  let w = 0;
  for (const meta of ATRIUM_ATOMIC_LANES) {
    w = quadbitSet(w, meta.lane, meta.defaultVal);
  }
  return w >>> 0;
}

function computeStateHash(s: {
  seq: number;
  atomicWord: number;
  mazur: MazurState;
  sevenOrders: SevenOrdersState;
  quire: QuireState;
  persona: TomBePersonaBlock;
}): number {
  return cqnlHashState([
    MAGIC_EBBE,
    s.seq,
    s.atomicWord,
    s.mazur.tickCount,
    s.mazur.stage,
    s.sevenOrders.phi[0],
    s.quire.state44Lo,
    s.persona.activeChannelMask,
  ]);
}

function countExploredLanes(word: number): number {
  let c = 0;
  for (let i = 0; i < 12; i++) {
    if (quadbitGet(word, i) === 1) c++;
  }
  return c;
}

function refreshTriadAndRoot(
  prevHash: number,
  seq: number,
  atomicWord: number,
  mazur: MazurState,
  sevenOrders: SevenOrdersState,
  quire: QuireState,
  persona: TomBePersonaBlock
): { ebbeRoot: EbbeRootBlock; triad: AutopoieticTriadBlock; stateHash: number } {
  const explored = countExploredLanes(atomicWord);
  const workQ0 = q16Ban3(q16Add(mazur.energyQ16, q16Mul(explored, 0x00000400)));
  const strainQ3 = q16Ban3(q16Abs(sevenOrders.phi[0]));
  const projQ0 = q16Ban3(q16Add(workQ0, q16Mul(mazur.motivationQ16, 0x00002000)));
  const ebbeRoot: EbbeRootBlock = {
    magicHeader: MAGIC_EBBE,
    activeDomainCount: explored + 2, // +2 for caretaker & parity lanes
    verifiedContractPhases: explored >= 12 ? 3 : explored >= 6 ? 2 : 1,
    globalWorkQ0Q16: workQ0,
    globalStrainQ3Q16: strainQ3,
  };
  const triad: AutopoieticTriadBlock = {
    magicHeader: MAGIC_TRD1,
    antecedentHashNMinus1: prevHash >>> 0,
    operationalQ0N: workQ0,
    operationalQ3N: strainQ3,
    projectionQ0NPlus1: projQ0,
    carbonPeerPresent: true,
  };
  const stateHash = computeStateHash({
    seq,
    atomicWord,
    mazur,
    sevenOrders,
    quire,
    persona,
  });
  return { ebbeRoot, triad, stateHash };
}

export function createInitialCovalentEngine(): CovalentCaretakerEngineState {
  const mazur = createMazurState();
  const sevenOrders = createSevenOrders(0x00003800);
  const quire = createQuireState();
  const atomicWord = buildInitialAtomicWord();
  const persona: TomBePersonaBlock = {
    magicHeader: MAGIC_TOM1,
    activeChannelMask: TRANSDUCTION_CHANNELS.UI_INTERFACE,
    kinDxQ8: 0,
    kinDyQ8: 0,
  };
  const { ebbeRoot, triad, stateHash } = refreshTriadAndRoot(
    MAGIC_TRD1,
    0,
    atomicWord,
    mazur,
    sevenOrders,
    quire,
    persona
  );
  return {
    version: 1,
    seq: 0,
    rngState: Q16_E_PLUS_PI >>> 0,
    stateHash,
    currentZone: 'Atrium Lobby',
    lastEventLabel: 'BE <> engine initialized · Q16.16 · Mazur WORK · gates formal_v/silicon_a = U',
    atomicWord,
    mazur,
    sevenOrders,
    quire,
    continuumProbeQ16: Q16_E,
    mortonCoords: { x: 12, y: 4, z: 7 },
    cordicAngleQ16: Q16_HALF_PI >> 1,
    ebbeRoot,
    persona,
    triad,
    speechActive: false,
    eventLog: [
      {
        seq: 0,
        kind: 'view_atrium',
        zone: 'Atrium Lobby',
        label: 'Engine boot (Q16.16 · BAN3 ±0.4375)',
        hashHex: q16ToHex(stateHash),
      },
    ],
    lastSelftest: null,
  };
}

export function parseCovalentEngineState(raw: string | null): CovalentCaretakerEngineState {
  if (!raw) return createInitialCovalentEngine();
  try {
    const p = JSON.parse(raw) as Partial<CovalentCaretakerEngineState>;
    if (
      p &&
      p.version === 1 &&
      typeof p.atomicWord === 'number' &&
      p.mazur &&
      p.sevenOrders &&
      Array.isArray(p.sevenOrders.phi) &&
      p.sevenOrders.phi.length === 7 &&
      p.quire &&
      p.persona &&
      p.triad &&
      p.ebbeRoot
    ) {
      return p as CovalentCaretakerEngineState;
    }
  } catch {
    // Fall back safely on corrupt localStorage
  }
  return createInitialCovalentEngine();
}

const EVENT_LANE_MAP: Partial<Record<AtriumEventKind, { lane: number; zone: string; channel: number; coords: { x: number; y: number; z: number } }>> = {
  view_welcome: { lane: 0, zone: 'Welcome Guide', channel: TRANSDUCTION_CHANNELS.UI_INTERFACE, coords: { x: 2, y: 1, z: 4 } },
  open_3d: { lane: 1, zone: '3D+t Atrium Hall', channel: TRANSDUCTION_CHANNELS.PHOTO_GEOMETRY, coords: { x: 18, y: 12, z: 16 } },
  open_story: { lane: 2, zone: 'Narrated Story', channel: TRANSDUCTION_CHANNELS.VIDEO_STREAM | TRANSDUCTION_CHANNELS.STT_TTS_SPEECH, coords: { x: 8, y: 6, z: 22 } },
  open_arcade_covalent: { lane: 7, zone: 'Covalent Arcade', channel: TRANSDUCTION_CHANNELS.MUSIC_AUDIO | TRANSDUCTION_CHANNELS.KM_INTERFACE, coords: { x: 24, y: 3, z: 9 } },
  open_arcade_signal: { lane: 8, zone: 'Signal Gate', channel: TRANSDUCTION_CHANNELS.MUSIC_AUDIO | TRANSDUCTION_CHANNELS.KM_INTERFACE, coords: { x: 26, y: 3, z: 11 } },
  open_arcade_quorum: { lane: 9, zone: 'Quorum Seal', channel: TRANSDUCTION_CHANNELS.MUSIC_AUDIO | TRANSDUCTION_CHANNELS.KM_INTERFACE, coords: { x: 28, y: 3, z: 13 } },
  open_arcade_untopia: { lane: 10, zone: 'UnTopia Cabinet', channel: TRANSDUCTION_CHANNELS.VIDEO_STREAM | TRANSDUCTION_CHANNELS.MUSIC_AUDIO, coords: { x: 30, y: 3, z: 15 } },
  open_passport: { lane: 11, zone: 'Discovery Passport', channel: TRANSDUCTION_CHANNELS.UI_INTERFACE, coords: { x: 5, y: 2, z: 8 } },
  open_caretaker: { lane: 12, zone: 'BE <> Console', channel: TRANSDUCTION_CHANNELS.UI_INTERFACE, coords: { x: 16, y: 8, z: 16 } },
};

const SECTION_LANE_MAP: Record<string, { lane: number; zone: string }> = {
  home: { lane: 0, zone: 'Atrium Lobby' },
  'atrium-walk': { lane: 3, zone: 'Atrium Walk' },
  compass: { lane: 4, zone: 'Discovery Compass' },
  'twin-labs': { lane: 5, zone: 'Twin Labs Gallery' },
  workbench: { lane: 6, zone: 'Hands-On Workbench' },
  arcade: { lane: 7, zone: 'Atrium Arcade' },
  wayfinder: { lane: 4, zone: 'Wayfinder Desk' },
  'why-counterpoint': { lane: 0, zone: 'WHY Counterpoint' },
  caretaker: { lane: 12, zone: 'BE <> Caretaker Band' },
};

export function applyAtriumEvent(
  state: CovalentCaretakerEngineState,
  event: AtriumEvent
): CovalentCaretakerEngineState {
  const nextSeq = (state.seq + 1) | 0;
  let atomicWord = state.atomicWord;
  let currentZone = state.currentZone;
  let activeChannel = state.persona.activeChannelMask | TRANSDUCTION_CHANNELS.UI_INTERFACE;
  let mortonCoords = state.mortonCoords;
  let speechActive = state.speechActive;
  let label = event.detail ?? event.kind.replace(/_/g, ' ');

  if (event.kind === 'navigate_section' && event.sectionId) {
    const mapped = SECTION_LANE_MAP[event.sectionId];
    if (mapped) {
      atomicWord = quadbitSet(atomicWord, mapped.lane, 1);
      currentZone = mapped.zone;
      label = `Entered ${mapped.zone}`;
    } else {
      label = `Navigated to #${event.sectionId}`;
    }
  } else if (event.kind === 'view_atrium') {
    currentZone = 'Atrium Lobby';
    label = 'Returned to Atrium Lobby';
  } else if (event.kind === 'toggle_speech') {
    speechActive = !speechActive;
    if (speechActive) activeChannel |= TRANSDUCTION_CHANNELS.STT_TTS_SPEECH;
    else activeChannel &= ~TRANSDUCTION_CHANNELS.STT_TTS_SPEECH;
    label = speechActive ? 'Caretaker voice output enabled' : 'Caretaker voice output muted';
  } else if (event.kind === 'inspect_room') {
    atomicWord = quadbitSet(atomicWord, 3, 1);
    activeChannel |= TRANSDUCTION_CHANNELS.KM_INTERFACE;
    label = event.detail ? `Inspected ${event.detail}` : 'Inspected Atrium room';
  } else if (event.kind === 'save_stop' || event.kind === 'visit_stop') {
    atomicWord = quadbitSet(atomicWord, 11, 1);
    label = event.detail ?? (event.kind === 'save_stop' ? 'Saved stop to Passport' : 'Marked stop visited');
  } else if (event.kind === 'change_lens') {
    label = event.detail ? `Lens adapted to ${event.detail}` : 'Lens changed';
  } else if (event.kind === 'change_curiosity') {
    atomicWord = quadbitSet(atomicWord, 4, 1);
    label = event.detail ? `Curiosity path: ${event.detail}` : 'Curiosity updated';
  } else if (event.kind === 'close_arcade') {
    currentZone = 'Atrium Arcade';
    label = 'Returned from Arcade cabinet';
  } else if (event.kind === 'wayfinder_query') {
    atomicWord = quadbitSet(atomicWord, 4, 1);
    label = event.detail ? `Wayfinder: ${event.detail}` : 'Wayfinder searched';
  } else {
    const info = EVENT_LANE_MAP[event.kind];
    if (info) {
      atomicWord = quadbitSet(atomicWord, info.lane, 1);
      currentZone = info.zone;
      activeChannel |= info.channel;
      mortonCoords = info.coords;
      label = event.detail ?? `Opened ${info.zone}`;
    }
  }

  // Keep open honesty gates locked to U unless manually inspected
  const stim = 0x00002800 + ((nextSeq & 3) * 0x00000400);
  const mazur = stepMazurTick(state.mazur, stim);
  const sevenOrders = stepSevenOrders(pulseSevenOrders(state.sevenOrders, 0x00001800));
  const quire = dispatchCooNibble(state.quire, COO_WHEEL_STEP | COO_COUPON_COMMIT);
  const rngState = xorshift32Step(state.rngState);
  const dx = q16Clamp(event.dx ?? ((rngState & 0x1f) - 15), -127, 127);
  const dy = q16Clamp(event.dy ?? (((rngState >>> 5) & 0x1f) - 15), -127, 127);
  const persona: TomBePersonaBlock = {
    magicHeader: MAGIC_TOM1,
    activeChannelMask: activeChannel,
    kinDxQ8: dx,
    kinDyQ8: dy,
  };
  const cordicAngleQ16 = q16Add(state.cordicAngleQ16, 0x00004000) % Q16_TWO_PI;
  const { ebbeRoot, triad, stateHash } = refreshTriadAndRoot(
    state.stateHash,
    nextSeq,
    atomicWord,
    mazur,
    sevenOrders,
    quire,
    persona
  );

  const entry: EngineEventLogEntry = {
    seq: nextSeq,
    kind: event.kind,
    zone: currentZone,
    label,
    hashHex: q16ToHex(stateHash),
  };

  return {
    ...state,
    seq: nextSeq,
    rngState,
    stateHash,
    currentZone,
    lastEventLabel: label,
    atomicWord,
    mazur,
    sevenOrders,
    quire,
    mortonCoords,
    cordicAngleQ16,
    ebbeRoot,
    persona,
    triad,
    speechActive,
    eventLog: [entry, ...state.eventLog].slice(0, 12),
  };
}

export function stepCovalentEngine(
  state: CovalentCaretakerEngineState,
  steps = 1
): CovalentCaretakerEngineState {
  let mazur = state.mazur;
  let sevenOrders = state.sevenOrders;
  let quire = state.quire;
  let angle = state.cordicAngleQ16;
  for (let i = 0; i < steps; i++) {
    mazur = stepMazurTick(mazur, 0x00002400);
    sevenOrders = stepSevenOrders(sevenOrders);
    quire = dispatchCooNibble(quire, COO_WHEEL_STEP);
    angle = (angle + 0x00002800) % Q16_TWO_PI;
  }
  const nextSeq = (state.seq + 1) | 0;
  const { ebbeRoot, triad, stateHash } = refreshTriadAndRoot(
    state.stateHash,
    nextSeq,
    state.atomicWord,
    mazur,
    sevenOrders,
    quire,
    state.persona
  );
  return {
    ...state,
    seq: nextSeq,
    stateHash,
    mazur,
    sevenOrders,
    quire,
    cordicAngleQ16: angle,
    ebbeRoot,
    triad,
    lastEventLabel: `Stepped engine ×${steps} · Mazur ${MAZUR_STAGE_NAMES[mazur.stage]} · Φ⁰ ${q16Format(sevenOrders.phi[0], 4)}`,
  };
}

export function setMazurPower(
  state: CovalentCaretakerEngineState,
  powerMode: 0 | 1
): CovalentCaretakerEngineState {
  const mazur: MazurState = {
    ...state.mazur,
    powerMode,
    flags: powerMode === MAZUR_POWER_IDLE ? MAZUR_FLAG_IDLE : MAZUR_FLAG_WORK,
  };
  const nextSeq = (state.seq + 1) | 0;
  const { ebbeRoot, triad, stateHash } = refreshTriadAndRoot(
    state.stateHash,
    nextSeq,
    state.atomicWord,
    mazur,
    state.sevenOrders,
    state.quire,
    state.persona
  );
  return {
    ...state,
    seq: nextSeq,
    stateHash,
    mazur,
    ebbeRoot,
    triad,
    lastEventLabel: powerMode === MAZUR_POWER_IDLE ? 'Mazur set to IDLE (moc jałowa)' : 'Mazur set to WORK (moc robocza)',
  };
}

export function toggleAtomicLane(
  state: CovalentCaretakerEngineState,
  lane: number
): CovalentCaretakerEngineState {
  const cur = quadbitGet(state.atomicWord, lane);
  const nextVal: AtomicTrit = cur === 0 ? 1 : cur === 1 ? 2 : 0;
  const atomicWord = quadbitSet(state.atomicWord, lane, nextVal);
  const meta = ATRIUM_ATOMIC_LANES[lane];
  const nextSeq = (state.seq + 1) | 0;
  const { ebbeRoot, triad, stateHash } = refreshTriadAndRoot(
    state.stateHash,
    nextSeq,
    atomicWord,
    state.mazur,
    state.sevenOrders,
    state.quire,
    state.persona
  );
  return {
    ...state,
    seq: nextSeq,
    stateHash,
    atomicWord,
    ebbeRoot,
    triad,
    lastEventLabel: `Lane ${lane} (${meta?.label ?? lane}) set to ${a01uLabel(nextVal)}`,
  };
}

export function applyJetPulse(
  state: CovalentCaretakerEngineState,
  impulseQ16 = 0x00005800
): CovalentCaretakerEngineState {
  const sevenOrders = pulseSevenOrders(state.sevenOrders, impulseQ16);
  const nextSeq = (state.seq + 1) | 0;
  const { ebbeRoot, triad, stateHash } = refreshTriadAndRoot(
    state.stateHash,
    nextSeq,
    state.atomicWord,
    state.mazur,
    sevenOrders,
    state.quire,
    state.persona
  );
  return {
    ...state,
    seq: nextSeq,
    stateHash,
    sevenOrders,
    ebbeRoot,
    triad,
    lastEventLabel: `7-Order Jet pulsed · Φ⁰ clamped to ${q16Format(sevenOrders.phi[0], 4)}`,
  };
}

export function applyCooNibble(
  state: CovalentCaretakerEngineState,
  nibble: number
): CovalentCaretakerEngineState {
  const quire = dispatchCooNibble(state.quire, nibble);
  const nextSeq = (state.seq + 1) | 0;
  const { ebbeRoot, triad, stateHash } = refreshTriadAndRoot(
    state.stateHash,
    nextSeq,
    state.atomicWord,
    state.mazur,
    state.sevenOrders,
    quire,
    state.persona
  );
  return {
    ...state,
    seq: nextSeq,
    stateHash,
    quire,
    ebbeRoot,
    triad,
    lastEventLabel: `Wieczorek Coo-Coo 0x${(nibble & 0xf).toString(16).toUpperCase()} (${COO_LABELS[nibble & 0xf] ?? 'COMBO'})`,
  };
}

export function setContinuumProbe(
  state: CovalentCaretakerEngineState,
  nQ16: number
): CovalentCaretakerEngineState {
  const continuumProbeQ16 = q16Clamp(nQ16, 0, Q16_TWO_PI);
  const blend = evaluate2nnBlend(continuumProbeQ16);
  return {
    ...state,
    continuumProbeQ16,
    lastEventLabel: blend.snapped
      ? `2-NN Continuum snapped to key ${blend.keyA}`
      : `2-NN Continuum blending ${blend.keyA} ↔ ${blend.keyB}`,
  };
}

// --- Engine Self-Test Runner ---
export function runCovalentEngineSelftest(): SelftestReport {
  const checks: SelftestCheck[] = [];

  // 1. Q16 identity
  const idOk = cqnlIdentityOk();
  checks.push({
    name: 'Q16.16 Identity',
    ok: idOk,
    detail: `mul(0x1234, ONE) = ${q16ToHex(q16Mul(0x1234, Q16_ONE), 4)}`,
  });

  // 2. CORDIC 0° & 90°
  const c0 = q16CordicSinCos(0);
  const c90 = q16CordicSinCos(Q16_HALF_PI);
  const cordicOk = q16Abs(c0.cos - Q16_ONE) < 256 && q16Abs(c90.sin - Q16_ONE) < 256;
  checks.push({
    name: 'CORDIC Sin/Cos',
    ok: cordicOk,
    detail: `cos(0)=${q16Format(c0.cos, 4)} sin(π/2)=${q16Format(c90.sin, 4)}`,
  });

  // 3. Atomic (0|1|U) Kleene & ILL->U
  const illOk = a01uNorm(A01U_ILL) === A01U_U;
  const deMorganOk = a01uNot(a01uAnd(1, 2)) === a01uOr(a01uNot(1), a01uNot(2));
  const foldOk = quadbitFoldAnd(buildInitialAtomicWord(), 16) === 0;
  checks.push({
    name: 'Atomic (0|1|U)',
    ok: illOk && deMorganOk && foldOk,
    detail: 'ILL→U · De Morgan · 16-lane fold',
  });

  // 4. Mazur autonomous pipeline
  let m = createMazurState();
  for (let i = 0; i < 6; i++) m = stepMazurTick(m, 0x00009000);
  const mazurOk = q16Abs(m.sievedSignalQ16) <= Q16_BAN3 && (m.flags & MAZUR_FLAG_BAN3_FAULT) !== 0;
  checks.push({
    name: 'Mazur Sieve',
    ok: mazurOk,
    detail: `|sig|≤BAN3 · overdrive flagged`,
  });

  // 5. 7-Order jet convergence
  let j = createSevenOrders(0x00006000);
  const startAbs = q16Abs(j.phi[0]);
  for (let i = 0; i < 24; i++) j = stepSevenOrders(j);
  const jetOk = q16Abs(j.phi[0]) < startAbs && q16Abs(j.lastControlQ16) <= Q16_BAN3;
  checks.push({
    name: '7-Order Jet',
    ok: jetOk,
    detail: `Φ⁰ ${q16Format(startAbs, 3)} → ${q16Format(q16Abs(j.phi[0]), 3)}`,
  });

  // 6. Wieczorek Coo-Coo quire
  const q0 = createQuireState();
  const q1 = dispatchCooNibble(q0, COO_DRUM_BIAS_LOCK | COO_WHEEL_STEP | COO_COUPON_COMMIT);
  const quireOk = q1.commits === q0.commits + 1 && q1.state44Lo !== q0.state44Lo;
  checks.push({
    name: 'Wieczorek Quire',
    ok: quireOk,
    detail: `64-bit FeRAM · LFSR stepped`,
  });

  // 7. 2-NN Continuum & 3D Morton
  const bSnap = evaluate2nnBlend(Q16_PI);
  const bMid = evaluate2nnBlend(q16Add(Q16_E, 0x00002000));
  const mCode = mortonEncode3D(19, 7, 42);
  const mDec = mortonDecode3D(mCode);
  const geomOk =
    bSnap.snapped &&
    bMid.partitionSumQ16 === Q16_ONE &&
    mDec.x === 19 &&
    mDec.y === 7 &&
    mDec.z === 42;
  checks.push({
    name: '2-NN & Morton 3D',
    ok: geomOk,
    detail: `Σw=1.0000 · (19,7,42) roundtrip`,
  });

  const passed = checks.filter((c) => c.ok).length;
  return { passed, total: checks.length, failures: checks.length - passed, checks };
}

// --- Deterministic Whole-App Recommendation Guide ---
export type GuideTarget =
  | 'welcome'
  | '3d'
  | 'story'
  | 'walk'
  | 'compass'
  | 'twin-labs'
  | 'workbench'
  | 'covalent'
  | 'signal'
  | 'quorum'
  | 'untopia'
  | 'passport'
  | 'caretaker';

export interface GuideRecommendation {
  target: GuideTarget;
  label: string;
  reason: string;
  badge: string;
  lane: number;
}

type GuideTone = 'gentle' | 'builder' | 'researcher';

function toneForLens(lens: LensId): GuideTone {
  if (lens === 'researcher') return 'researcher';
  if (lens === 'builder' || lens === 'engineer') return 'builder';
  return 'gentle';
}

const GUIDE_ORDER: readonly {
  lane: number;
  target: GuideTarget;
  label: string;
  badge: string;
  reasonByTone: Record<GuideTone, string>;
}[] = [
  {
    lane: 2,
    target: 'story',
    label: 'Watch From Quadbit to You',
    badge: 'Story · VOX/VID',
    reasonByTone: {
      gentle: 'A gentle visual walk from one four-state switch to why privacy matters to you.',
      builder: 'An intuitive overview of CQNL and Incrypt before inspecting the labs directly.',
      researcher: 'Frames the intuition behind BAN3 bounds and four-state logic before formal axioms.',
    },
  },
  {
    lane: 1,
    target: '3d',
    label: 'Walk the 3D+t Atrium Hall',
    badge: '3D+t · GEO',
    reasonByTone: {
      gentle: 'Meet my patrolling astrolabe and browse the HWA wall murals under the 5D ceiling.',
      builder: 'Inspect each concept pavilion and click walls to read exact subsystem notes.',
      researcher: 'Traverse the volumetric projection where w maps to t under a 5D outer shell.',
    },
  },
  {
    lane: 7,
    target: 'covalent',
    label: 'Play Covalent in the Arcade',
    badge: 'Arcade · AUD',
    reasonByTone: {
      gentle: 'Balance four-state bonds by feel — no formulas required.',
      builder: 'See contractive bonding rules react step by step in an interactive puzzle.',
      researcher: 'Explore discrete equilibria and conserved bond counts directly.',
    },
  },
  {
    lane: 8,
    target: 'signal',
    label: 'Try Signal Gate',
    badge: 'Arcade · KM',
    reasonByTone: {
      gentle: 'Practice telling real signals apart from noise at your own pace.',
      builder: 'Test deterministic gating without relying on black-box scoring.',
      researcher: 'Probe threshold filtering across bounded three-valued outcomes.',
    },
  },
  {
    lane: 9,
    target: 'quorum',
    label: 'Seal a Quorum',
    badge: 'Arcade · Quorum',
    reasonByTone: {
      gentle: 'Discover how peers agree fairly when no single voice is the boss.',
      builder: 'Step through threshold agreement with honest peer-equality rules.',
      researcher: 'Verify majority consensus without centralized tie-breaking.',
    },
  },
  {
    lane: 10,
    target: 'untopia',
    label: 'Save the Human in UnTopia',
    badge: 'Arcade · Story',
    reasonByTone: {
      gentle: 'Step into Miles Vance’s shoes and see why open systems matter.',
      builder: 'Play through the narrative cabinet linking autonomy and safety.',
      researcher: 'Witness what fails when a single authority overrides peer verification.',
    },
  },
  {
    lane: 3,
    target: 'walk',
    label: 'Stroll the Atrium Walk',
    badge: 'Walk · UI',
    reasonByTone: {
      gentle: 'See the outer faces of both labs without having to jump into deep equations.',
      builder: 'Compare architecture across CQNL and Incrypt side by side.',
      researcher: 'Inspect where each public face opens directly into lab foundations.',
    },
  },
  {
    lane: 0,
    target: 'welcome',
    label: 'Visit the Welcome Guide',
    badge: 'Welcome · UI',
    reasonByTone: {
      gentle: 'Take a calm first-timer orientation tailored to your curiosity.',
      builder: 'Grab the shortest map to both companion labs and open manifests.',
      researcher: 'Review the Atrium charter and honesty boundaries at a glance.',
    },
  },
];

export function recommendNextAtriumStop(
  state: CovalentCaretakerEngineState,
  lens: LensId
): GuideRecommendation {
  const tone = toneForLens(lens);
  for (const item of GUIDE_ORDER) {
    if (quadbitGet(state.atomicWord, item.lane) !== 1) {
      return {
        target: item.target,
        label: item.label,
        badge: item.badge,
        lane: item.lane,
        reason: item.reasonByTone[tone],
      };
    }
  }
  return {
    target: 'caretaker',
    label: 'Inspect the Live Engine Console',
    badge: 'All 12 zones visited',
    lane: 12,
    reason:
      'You have explored every wing of The Atrium. Open the console to test the Proof Sieve, Coo-Coo quire, and open honesty gates (formal_v & silicon_a remain U).',
  };
}
