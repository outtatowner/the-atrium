export const Q16_SCALE = 65536; // 2^16
export const BAN3_LIMIT = 0x7000; // ±0.4375 in Q16.16

export type GateVerdict = 'ACCEPT' | 'DENY';

export interface FixedPointComparison {
  label: string;
  aDec: number;
  bDec: number;
  floatSumText: string;
  floatExact: boolean;
  q16A: number;
  q16B: number;
  q16Sum: number;
  q16Hex: string;
  q16DecimalText: string;
  withinBan3: boolean;
  verdict: GateVerdict;
  explanation: string;
}

export interface FrameCheckResult {
  payload: string;
  epoch: number;
  highWatermark: number;
  expectedTagHex: string;
  presentedTagHex: string;
  verdict: GateVerdict;
  reason: string;
  nextWatermark: number;
}

export function toQ16(value: number): number {
  return Math.round(value * Q16_SCALE);
}

export function formatQ16Hex(raw: number): string {
  const unsigned = raw >>> 0;
  const hi = ((unsigned >>> 16) & 0xffff).toString(16).toUpperCase().padStart(4, '0');
  const lo = (unsigned & 0xffff).toString(16).toUpperCase().padStart(4, '0');
  return `0x${hi}_${lo}`;
}

export function compareFixedPointPair(
  aDec: number,
  bDec: number,
  enforceBan3 = false
): FixedPointComparison {
  const floatSum = aDec + bDec;
  const floatSumText = Number(floatSum).toPrecision(17).replace(/\.?0+$/, '');
  const expectedSimple = Math.round((aDec + bDec) * 1e6) / 1e6;
  const floatExact = floatSumText === String(expectedSimple);

  const q16A = toQ16(aDec);
  const q16B = toQ16(bDec);
  const q16Sum = q16A + q16B;
  const overflowed = q16Sum > 0x7fffffff || q16Sum < -0x80000000;
  const withinBan3 = Math.abs(q16Sum) <= BAN3_LIMIT;
  const verdict: GateVerdict = overflowed || (enforceBan3 && !withinBan3) ? 'DENY' : 'ACCEPT';

  const q16DecimalText = (q16Sum / Q16_SCALE).toFixed(4);
  let explanation = '';
  if (overflowed) {
    explanation = 'Sum exceeded signed 32-bit range; fail-closed gate denies silent wraparound.';
  } else if (enforceBan3 && !withinBan3) {
    explanation = 'Value stepped outside the BAN3 safety rail (±0.4375 = ±0x7000); gate denies before drift.';
  } else if (!floatExact) {
    explanation =
      'Binary IEEE-754 floating-point leaves a tiny rounding tail, whereas Q16.16 stays an exact integer count of 1/65536 steps across every computer.';
  } else {
    explanation = 'Both representations land cleanly here; exact integer math guarantees repeatability across machines.';
  }

  return {
    label: `${aDec} + ${bDec}`,
    aDec,
    bDec,
    floatSumText,
    floatExact,
    q16A,
    q16B,
    q16Sum,
    q16Hex: formatQ16Hex(q16Sum),
    q16DecimalText,
    withinBan3,
    verdict,
    explanation,
  };
}

/**
 * Simple deterministic educational FNV-1a 32-bit tag (NOT cryptographic SHA-256).
 * Mirrors the Atrium's honest invariant: datum != factum.
 */
export function computeEducationalFrameTag(payload: string, epoch: number): string {
  let hash = 0x811c9dc5;
  const text = `${epoch}|${payload}`;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return `0x${(hash >>> 0).toString(16).toUpperCase().padStart(8, '0')}`;
}

export function verifyWireFrame(params: {
  payload: string;
  epoch: number;
  highWatermark: number;
  tamperPayload?: boolean;
  replayTag?: string;
}): FrameCheckResult {
  const cleanPayload = params.payload.trim() || 'hello-atrium';
  const expectedTagHex = computeEducationalFrameTag(cleanPayload, params.epoch);
  const effectivePayload = params.tamperPayload
    ? `${cleanPayload.slice(0, -1)}${cleanPayload.slice(-1) === '!' ? '?' : '!'}`
    : cleanPayload;
  const presentedTagHex =
    params.replayTag ?? computeEducationalFrameTag(effectivePayload, params.epoch);

  if (params.epoch <= params.highWatermark) {
    return {
      payload: cleanPayload,
      epoch: params.epoch,
      highWatermark: params.highWatermark,
      expectedTagHex,
      presentedTagHex,
      verdict: 'DENY',
      reason: `Stale epoch ${params.epoch} is not greater than watermark ${params.highWatermark}. Replay rejected with zero state change.`,
      nextWatermark: params.highWatermark,
    };
  }

  if (presentedTagHex !== expectedTagHex) {
    return {
      payload: effectivePayload,
      epoch: params.epoch,
      highWatermark: params.highWatermark,
      expectedTagHex,
      presentedTagHex,
      verdict: 'DENY',
      reason: `Frame tag mismatch (${presentedTagHex} ≠ ${expectedTagHex}). Tampered message rejected fail-closed.`,
      nextWatermark: params.highWatermark,
    };
  }

  return {
    payload: cleanPayload,
    epoch: params.epoch,
    highWatermark: params.highWatermark,
    expectedTagHex,
    presentedTagHex,
    verdict: 'ACCEPT',
    reason: `Fresh epoch ${params.epoch} and matching integrity tag accepted. Watermark advances to ${params.epoch}.`,
    nextWatermark: params.epoch,
  };
}
