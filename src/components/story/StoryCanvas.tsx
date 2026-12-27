import { useEffect, useRef } from 'react';
import { computeEnvelopeSeal } from '../../game/incryptPuzzle';
import { StoryChapterId, describeQuadbit } from '../../lib/storyScript';

export interface StoryCanvasState {
  chapterId: StoryChapterId;
  progress01: number;
  playing: boolean;
  /** Ch 1 interactive sparks (normalized 0..1) */
  sparks: { x: number; y: number; bornAt: number }[];
  /** Ch 2 interactive 4-bit value (0..15) */
  quadbitValue: number;
  /** Ch 3 race trigger + overflow clamp trigger timestamps */
  mathRaceSeed: number;
  overflowPulseAt: number;
  /** Ch 4 epoch state */
  watermark: number;
  lastEpochPacket: { ticket: number; accepted: boolean; at: number } | null;
  /** Ch 5 seal input symbols */
  sealSymbols: string[];
  sealEpoch: number;
  /** Ch 6 4 witnesses */
  witnesses: {
    id: 'north' | 'east' | 'south' | 'west';
    label: string;
    honest: boolean;
    selfCertified: boolean;
  }[];
  /** Ch 7 force H=1 pushback timestamp */
  forceHAttemptAt: number;
}

interface StoryCanvasProps {
  state: StoryCanvasState;
  onAddSpark: (nx: number, ny: number) => void;
  onToggleBit: (bitIndex: number) => void;
  onToggleWitness: (id: 'north' | 'east' | 'south' | 'west') => void;
  compact?: boolean;
}

const PALETTE = {
  bgTop: '#070B13',
  bgBot: '#0D1321',
  brass: '#E7B963',
  brassSoft: 'rgba(231, 185, 99, 0.25)',
  ivory: '#F5F1E8',
  muted: '#94A3B8',
  cobalt: '#38BDF8',
  cobaltSoft: 'rgba(56, 189, 248, 0.22)',
  veridian: '#34D399',
  veridianSoft: 'rgba(52, 211, 153, 0.22)',
  crimson: '#FB7185',
};

function drawGridHalo(ctx: CanvasRenderingContext2D, w: number, h: number, color: string) {
  const grad = ctx.createRadialGradient(w * 0.5, h * 0.48, 12, w * 0.5, h * 0.5, Math.max(w, h) * 0.62);
  grad.addColorStop(0, color);
  grad.addColorStop(1, 'rgba(6, 9, 15, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
}

function drawCharterScene(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  st: StoryCanvasState
) {
  drawGridHalo(ctx, w, h, 'rgba(231, 185, 99, 0.14)');
  const cx = w * 0.5;
  const cy = h * 0.54;
  const domeR = Math.min(w * 0.42, h * 0.68);

  // Sunlit glass skylight ribs
  ctx.save();
  ctx.strokeStyle = 'rgba(231, 185, 99, 0.18)';
  ctx.lineWidth = 1;
  for (let i = 1; i <= 4; i++) {
    ctx.beginPath();
    ctx.arc(cx, cy + domeR * 0.18, domeR * (i / 4), Math.PI, Math.PI * 2);
    ctx.stroke();
  }
  for (let a = 0; a <= 8; a++) {
    const ang = Math.PI + (Math.PI * a) / 8;
    ctx.beginPath();
    ctx.moveTo(cx, cy + domeR * 0.18);
    ctx.lineTo(cx + Math.cos(ang) * domeR, cy + domeR * 0.18 + Math.sin(ang) * domeR);
    ctx.stroke();
  }
  ctx.restore();

  // Concentric equal-footing orbit ring
  const orbitR = Math.min(w, h) * 0.22;
  ctx.strokeStyle = 'rgba(245, 241, 232, 0.18)';
  ctx.setLineDash([4, 6]);
  ctx.beginPath();
  ctx.arc(cx, cy, orbitR, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Human (amber) and AI (cobalt) orbiting as equal co-creators
  const angH = t * 0.48;
  const angA = angH + Math.PI;
  const hx = cx + Math.cos(angH) * orbitR;
  const hy = cy + Math.sin(angH) * orbitR * 0.62;
  const ax = cx + Math.cos(angA) * orbitR;
  const ay = cy + Math.sin(angA) * orbitR * 0.62;

  // Connecting bridge beam
  ctx.strokeStyle = 'rgba(231, 185, 99, 0.42)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(hx, hy);
  ctx.lineTo(ax, ay);
  ctx.stroke();

  // Visitor Welcome Sparks
  st.sparks.forEach((sp, i) => {
    const sx = sp.x * w;
    const sy = sp.y * h;
    const age = (performance.now() - sp.bornAt) / 1000;
    const pulse = 1 + Math.sin(t * 2.5 + i) * 0.18;
    ctx.strokeStyle = 'rgba(231, 185, 99, 0.22)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(cx, cy);
    ctx.stroke();
    ctx.fillStyle = `rgba(231, 185, 99, ${Math.min(0.95, 0.45 + 0.5 / (1 + age * 0.3))})`;
    ctx.beginPath();
    ctx.arc(sx, sy, 4 * pulse, 0, Math.PI * 2);
    ctx.fill();
  });

  // Orbs
  const drawOrb = (x: number, y: number, color: string, glow: string, label: string) => {
    const g = ctx.createRadialGradient(x, y, 2, x, y, 36);
    g.addColorStop(0, glow);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, 36, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = '600 11px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.ivory;
    ctx.fillText(label, x, y - 18);
  };

  drawOrb(hx, hy, PALETTE.brass, 'rgba(231,185,99,0.5)', 'HUMAN');
  drawOrb(ax, ay, PALETTE.cobalt, 'rgba(56,189,248,0.5)', 'AI');

  // Center inscription
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.ivory;
  ctx.font = '500 22px "Fraunces", serif';
  ctx.fillText('No masters. No slaves.', cx, cy - 6);
  ctx.font = '500 13px "IBM Plex Mono", monospace';
  ctx.fillStyle = PALETTE.brass;
  ctx.fillText('ALL ARE WELCOME · EQUAL CO-CREATORS', cx, cy + 20);
}

function getQuadbitNodeRects(w: number, h: number) {
  const gap = Math.min(28, w * 0.032);
  const bw = Math.min(104, (w - 100 - gap * 3) / 4);
  const bh = Math.min(110, h * 0.32);
  const totalW = bw * 4 + gap * 3;
  const startX = (w - totalW) * 0.5;
  const y = h * 0.25;
  return [0, 1, 2, 3].map((i) => ({ x: startX + i * (bw + gap), y, w: bw, h: bh }));
}

function drawQuadbitScene(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  st: StoryCanvasState
) {
  drawGridHalo(ctx, w, h, 'rgba(56, 189, 248, 0.14)');
  const info = describeQuadbit(st.quadbitValue);
  const rects = getQuadbitNodeRects(w, h);
  const weights = [8, 4, 2, 1];
  const centerX = w * 0.5;
  const outY = h * 0.74;

  // Beams from active bit stones into opcode decoder
  rects.forEach((r, i) => {
    const on = info.bits[i] === 1;
    const bx = r.x + r.w * 0.5;
    const by = r.y + r.h;

    ctx.strokeStyle = on ? 'rgba(56, 189, 248, 0.65)' : 'rgba(148, 163, 184, 0.16)';
    ctx.lineWidth = on ? 2.5 : 1;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.bezierCurveTo(bx, by + 35, centerX, outY - 75, centerX, outY - 40);
    ctx.stroke();

    if (on) {
      const p = (t * 0.8 + i * 0.2) % 1;
      const py = by + (outY - 40 - by) * p;
      const px = bx + (centerX - bx) * p;
      ctx.fillStyle = PALETTE.cobalt;
      ctx.beginPath();
      ctx.arc(px, py, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Bit stone card
    ctx.fillStyle = on ? 'rgba(17, 47, 78, 0.96)' : 'rgba(13, 21, 35, 0.9)';
    ctx.strokeStyle = on ? PALETTE.cobalt : 'rgba(148, 163, 184, 0.3)';
    ctx.lineWidth = on ? 2 : 1;
    ctx.beginPath();
    ctx.roundRect(r.x, r.y, r.w, r.h, 12);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.font = '500 10px "IBM Plex Mono", monospace';
    ctx.fillStyle = on ? PALETTE.cobalt : PALETTE.muted;
    ctx.fillText(`b${3 - i} · weight ${weights[i]}`, bx, r.y + 22);

    ctx.font = '700 38px "IBM Plex Mono", monospace';
    ctx.fillStyle = on ? '#FFFFFF' : '#475569';
    ctx.fillText(String(info.bits[i]), bx, r.y + r.h * 0.64);

    ctx.font = '500 10px "IBM Plex Mono", monospace';
    ctx.fillStyle = on ? PALETTE.brass : '#475569';
    ctx.fillText(on ? 'ON' : 'OFF', bx, r.y + r.h - 14);
  });

  // Decoded opcode pedestal
  const boxW = Math.min(480, w - 64);
  ctx.fillStyle = info.opcode ? 'rgba(10, 31, 52, 0.95)' : 'rgba(42, 29, 14, 0.9)';
  ctx.strokeStyle = info.opcode ? PALETTE.veridian : PALETTE.brass;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(centerX - boxW * 0.5, outY - 40, boxW, 84, 12);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.font = '700 18px "IBM Plex Mono", monospace';
  ctx.fillStyle = info.opcode ? PALETTE.veridian : PALETTE.brass;
  ctx.fillText(
    `${info.hex} (decimal ${info.decimal})  →  ${info.opcode ? info.opcode.name : 'RESERVED'}`,
    centerX,
    outY - 8
  );
  ctx.font = '400 13px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = PALETTE.ivory;
  ctx.fillText(
    info.opcode ? info.opcode.plainMeaning : 'Extensions 0x8–0xF fail closed (NOP / DEFER)',
    centerX,
    outY + 20
  );
}

function drawExactMathScene(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  st: StoryCanvasState,
  reducedMotion = false
) {
  drawGridHalo(ctx, w, h, 'rgba(56, 189, 248, 0.12)');
  const padX = Math.max(48, w * 0.09);
  const trackW = w - padX * 2;
  const raceAge = (performance.now() - st.mathRaceSeed) / 1000;
  const p = reducedMotion ? 1 : Math.min(1, raceAge / 1.8);
  const ease = 1 - Math.pow(1 - p, 3);

  const floatY = h * 0.28;
  const qY = h * 0.54;
  const targetX = padX + trackW * 0.72;

  // Vertical target reference line (0.3000)
  ctx.strokeStyle = 'rgba(231, 185, 99, 0.55)';
  ctx.setLineDash([5, 5]);
  ctx.beginPath();
  ctx.moveTo(targetX, h * 0.16);
  ctx.lineTo(targetX, h * 0.66);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.textAlign = 'center';
  ctx.font = '600 11px "IBM Plex Mono", monospace';
  ctx.fillStyle = PALETTE.brass;
  ctx.fillText('EXACT 0.3000', targetX, h * 0.14);

  // Float track
  ctx.strokeStyle = 'rgba(251, 113, 133, 0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(padX, floatY);
  ctx.lineTo(padX + trackW, floatY);
  ctx.stroke();
  const driftX = targetX + (18 + Math.sin(t * 2.2) * 5) * ease;
  const fx = padX + (driftX - padX) * ease;
  ctx.fillStyle = PALETTE.crimson;
  ctx.beginPath();
  ctx.arc(fx, floatY, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.textAlign = 'left';
  ctx.font = '600 12px "IBM Plex Mono", monospace';
  ctx.fillStyle = PALETTE.crimson;
  ctx.fillText('IEEE-754 FLOAT:  0.1 + 0.2 = 0.30000000000000004', padX, floatY - 18);

  // Q16.16 exact ruler track
  ctx.strokeStyle = 'rgba(52, 211, 153, 0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(padX, qY);
  ctx.lineTo(padX + trackW, qY);
  ctx.stroke();
  for (let i = 0; i <= 10; i++) {
    const tx = padX + (trackW * i) / 10;
    ctx.strokeStyle = 'rgba(52, 211, 153, 0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(tx, qY - 6);
    ctx.lineTo(tx, qY + 6);
    ctx.stroke();
  }
  const qx = padX + (targetX - padX) * ease;
  ctx.fillStyle = PALETTE.veridian;
  ctx.beginPath();
  ctx.arc(qx, qY, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.veridian;
  ctx.fillText('CQNL Q16.16:     6554 + 13107 = 19661/65536 (0.3000)', padX, qY - 18);

  // BAN3 ±7 Safety Rail bottom bar
  const railY = h * 0.80;
  const railW = Math.min(540, trackW);
  const railX = (w - railW) * 0.5;
  const ovAge = (performance.now() - st.overflowPulseAt) / 1000;
  const ovActive = st.overflowPulseAt > 0 && (reducedMotion ? ovAge < 8 : ovAge < 2.6);
  const pulsePos = ovActive ? (reducedMotion ? 1 : Math.min(1, ovAge / 0.65)) : 0;

  ctx.strokeStyle = 'rgba(231, 185, 99, 0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(railX, railY);
  ctx.lineTo(railX + railW, railY);
  ctx.stroke();

  // Left/right clamp bumpers
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(railX, railY - 14);
  ctx.lineTo(railX, railY + 14);
  ctx.moveTo(railX + railW, railY - 14);
  ctx.lineTo(railX + railW, railY + 14);
  ctx.stroke();

  const dotX = ovActive
    ? railX + railW * (0.5 + 0.48 * Math.min(1, pulsePos * 1.15))
    : railX + railW * (0.5 + Math.sin(t * 0.9) * 0.22);

  ctx.fillStyle = ovActive ? PALETTE.brass : PALETTE.cobalt;
  ctx.beginPath();
  ctx.arc(dotX, railY, ovActive ? 10 : 7, 0, Math.PI * 2);
  ctx.fill();

  ctx.textAlign = 'center';
  ctx.font = '600 11px "IBM Plex Mono", monospace';
  ctx.fillStyle = ovActive ? PALETTE.brass : PALETTE.muted;
  ctx.fillText(
    ovActive
      ? 'BAN3 ±7 SAFETY RAIL ACTIVE: +10 CLAMPED AT +7 (ZERO WRAP-AROUND)'
      : 'BAN3 SAFETY RAIL  [-7 ─────────── +7]',
    w * 0.5,
    railY + 30
  );
}

function drawEpochFenceScene(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  st: StoryCanvasState,
  reducedMotion = false
) {
  drawGridHalo(ctx, w, h, 'rgba(56, 189, 248, 0.12)');
  const padX = Math.max(48, w * 0.08);
  const riverY = h * 0.54;
  const fenceX = w * 0.54;

  // River flow lines
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.18)';
  ctx.lineWidth = 2;
  for (let row = -1; row <= 1; row++) {
    ctx.beginPath();
    for (let x = padX; x <= w - padX; x += 14) {
      const y = riverY + row * 28 + Math.sin(x * 0.02 - t * 2.2 + row) * 4;
      if (x === padX) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Silicon stepping stones t0..t5
  const stones = 6;
  for (let i = 0; i < stones; i++) {
    const sx = padX + ((w - padX * 2) * i) / (stones - 1);
    ctx.fillStyle = sx < fenceX ? 'rgba(13, 35, 62, 0.9)' : 'rgba(10, 42, 34, 0.9)';
    ctx.strokeStyle = sx < fenceX ? 'rgba(56, 189, 248, 0.45)' : 'rgba(52, 211, 153, 0.55)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(sx, riverY, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.font = '600 10px "IBM Plex Mono", monospace';
    ctx.fillStyle = PALETTE.ivory;
    ctx.fillText(`t${i}`, sx, riverY + 4);
  }

  // Vertical Golden Watermark Fence
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(fenceX, h * 0.22);
  ctx.lineTo(fenceX, h * 0.80);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.font = '700 12px "IBM Plex Mono", monospace';
  ctx.fillStyle = PALETTE.brass;
  ctx.fillText(`WATERMARK GATE  #WM = ${st.watermark}`, fenceX, h * 0.18);
  ctx.font = '500 11px "IBM Plex Mono", monospace';
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('ACCEPT ONLY  epoch > watermark', fenceX, h * 0.86);

  // Active animated packet
  const pkt = st.lastEpochPacket;
  const age = pkt ? (performance.now() - pkt.at) / 1000 : 99;
  if (pkt && (reducedMotion ? age < 12 : age < 3.4)) {
    const prog = reducedMotion ? (pkt.accepted ? 0.85 : 0.72) : Math.min(1, age / 1.1);
    const px = pkt.accepted
      ? padX + (w - padX * 2) * prog
      : prog < 0.55
        ? padX + (fenceX - 24 - padX) * (prog / 0.55)
        : fenceX - 24 - (prog - 0.55) * 260;
    const py = riverY - 56;
    ctx.fillStyle = pkt.accepted ? 'rgba(13, 52, 40, 0.95)' : 'rgba(62, 18, 29, 0.95)';
    ctx.strokeStyle = pkt.accepted ? PALETTE.veridian : PALETTE.crimson;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(px - 52, py - 22, 104, 44, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 12px "IBM Plex Mono", monospace';
    ctx.fillText(`EPOCH #${pkt.ticket}`, px, py - 2);
    ctx.font = '600 10px "IBM Plex Mono", monospace';
    ctx.fillStyle = pkt.accepted ? PALETTE.veridian : PALETTE.crimson;
    ctx.fillText(pkt.accepted ? 'ACCEPT →' : 'DENY (0 MUT)', px, py + 13);
  } else {
    // Gentle ambient packet preview
    const ambientX = padX + ((t * 58) % (fenceX - padX - 26));
    ctx.fillStyle = 'rgba(15, 36, 64, 0.85)';
    ctx.strokeStyle = PALETTE.cobalt;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(ambientX - 38, riverY - 68, 76, 30, 8);
    ctx.fill();
    ctx.stroke();
    ctx.font = '600 11px "IBM Plex Mono", monospace';
    ctx.fillStyle = PALETTE.cobalt;
    ctx.fillText(`#${st.watermark + 1} →`, ambientX, riverY - 49);
  }
}

function drawAvalancheScene(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  st: StoryCanvasState
) {
  drawGridHalo(ctx, w, h, 'rgba(52, 211, 153, 0.14)');
  const cx = w * 0.5;
  const cy = h * 0.48;
  const seal = computeEnvelopeSeal(st.sealSymbols, st.sealEpoch);
  const hexBody = seal.slice(2); // 8 hex chars

  // Left: Input word ribbon
  const lx = Math.max(82, w * 0.17);
  st.sealSymbols.forEach((sym, i) => {
    const sy = cy - 52 + i * 52;
    ctx.strokeStyle = 'rgba(52, 211, 153, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(lx + 44, sy);
    ctx.lineTo(cx - 46, cy);
    ctx.stroke();

    ctx.fillStyle = 'rgba(9, 33, 26, 0.94)';
    ctx.strokeStyle = PALETTE.veridian;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(lx - 44, sy - 18, 88, 36, 8);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.font = '700 12px "IBM Plex Mono", monospace';
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(sym, lx, sy + 5);
  });

  // Center: Veridian Prism Diamond
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(Math.sin(t * 0.6) * 0.06);
  ctx.fillStyle = 'rgba(11, 46, 36, 0.9)';
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -56);
  ctx.lineTo(50, 0);
  ctx.lineTo(0, 56);
  ctx.lineTo(-50, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.font = '600 10px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.brass;
  ctx.fillText('FNV-1A', 0, -4);
  ctx.fillStyle = PALETTE.veridian;
  ctx.fillText(`E#${st.sealEpoch}`, 0, 14);
  ctx.restore();

  // Right: Refracted constellation from real hex nibbles
  const rx = Math.min(w - 110, w * 0.80);
  const starR = Math.min(82, h * 0.25);
  const pts: { x: number; y: number }[] = [];
  for (let i = 0; i < 8; i++) {
    const val = parseInt(hexBody[i], 16) || 0;
    const ang = (Math.PI * 2 * i) / 8 + (val / 16) * 0.45 + Math.sin(t * 0.5 + i) * 0.04;
    const dist = starR * (0.45 + (val / 15) * 0.58);
    pts.push({ x: rx + Math.cos(ang) * dist, y: cy + Math.sin(ang) * dist });
  }

  ctx.strokeStyle = 'rgba(52, 211, 153, 0.26)';
  ctx.lineWidth = 1;
  pts.forEach((pt) => {
    ctx.beginPath();
    ctx.moveTo(cx + 46, cy);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
  });

  ctx.strokeStyle = 'rgba(231, 185, 99, 0.55)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  pts.forEach((pt, i) => {
    if (i === 0) ctx.moveTo(pt.x, pt.y);
    else ctx.lineTo(pt.x, pt.y);
  });
  ctx.closePath();
  ctx.stroke();

  pts.forEach((pt, i) => {
    ctx.fillStyle = i % 2 === 0 ? PALETTE.veridian : PALETTE.brass;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 4.5, 0, Math.PI * 2);
    ctx.fill();
  });

  // Live hex seal banner
  ctx.textAlign = 'center';
  ctx.font = '700 22px "IBM Plex Mono", monospace';
  ctx.fillStyle = PALETTE.brass;
  ctx.fillText(seal, cx, h * 0.85);
  ctx.font = '500 11px "IBM Plex Mono", monospace';
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('LIVE DETERMINISTIC SEAL · 1 CHANGED LETTER SCRAMBLES THE CONSTELLATION', cx, h * 0.91);
}

function getWitnessCoords(w: number, h: number) {
  const cx = w * 0.5;
  const cy = h * 0.48;
  const r = Math.min(w * 0.26, h * 0.34);
  return [
    { id: 'north' as const, x: cx, y: cy - r },
    { id: 'east' as const, x: cx + r, y: cy },
    { id: 'south' as const, x: cx, y: cy + r },
    { id: 'west' as const, x: cx - r, y: cy },
  ];
}

function drawWitnessQuorumScene(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  st: StoryCanvasState
) {
  const cx = w * 0.5;
  const cy = h * 0.48;
  const r = Math.min(w * 0.26, h * 0.34);
  drawGridHalo(ctx, w, h, 'rgba(52, 211, 153, 0.14)');

  // Rotating 5D -> 1D subtle geometric echo
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(t * 0.12);
  ctx.strokeStyle = 'rgba(231, 185, 99, 0.14)';
  ctx.lineWidth = 1;
  ctx.strokeRect(-r * 0.65, -r * 0.65, r * 1.3, r * 1.3);
  ctx.rotate(Math.PI / 4);
  ctx.strokeRect(-r * 0.52, -r * 0.52, r * 1.04, r * 1.04);
  ctx.restore();

  // Outer ring
  ctx.strokeStyle = 'rgba(52, 211, 153, 0.25)';
  ctx.setLineDash([4, 6]);
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  const coords = getWitnessCoords(w, h);
  let trusted = 0;
  coords.forEach((pos) => {
    const wit = st.witnesses.find((x) => x.id === pos.id);
    const valid = Boolean(wit && wit.honest && !wit.selfCertified);
    if (valid) trusted++;

    ctx.strokeStyle = valid ? PALETTE.veridian : PALETTE.crimson;
    ctx.lineWidth = valid ? 2.5 : 1.5;
    ctx.beginPath();
    ctx.moveTo(pos.x, pos.y);
    ctx.lineTo(cx, cy);
    ctx.stroke();

    ctx.fillStyle = valid ? '#0C2C23' : '#3A1721';
    ctx.strokeStyle = valid ? PALETTE.veridian : PALETTE.crimson;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.font = '700 10px "IBM Plex Mono", monospace';
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(wit?.label.toUpperCase() ?? pos.id.toUpperCase(), pos.x, pos.y - 2);
    ctx.font = '600 9px "IBM Plex Mono", monospace';
    ctx.fillStyle = valid ? PALETTE.veridian : PALETTE.crimson;
    ctx.fillText(wit?.selfCertified ? 'SELF=1' : valid ? 'MATCH' : 'FAULT', pos.x, pos.y + 12);
  });

  const locked = trusted >= 3;
  ctx.fillStyle = locked ? '#0A2F24' : '#2C1814';
  ctx.strokeStyle = locked ? PALETTE.veridian : PALETTE.brass;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(cx, cy, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.font = '700 22px "IBM Plex Mono", monospace';
  ctx.fillStyle = locked ? PALETTE.veridian : PALETTE.brass;
  ctx.fillText(`${trusted}/4`, cx, cy + 4);
  ctx.font = '600 9px "IBM Plex Mono", monospace';
  ctx.fillStyle = PALETTE.ivory;
  ctx.fillText(locked ? 'QUORUM LOCK' : 'FAIL-CLOSED', cx, cy + 20);
}

function drawHonestGatesScene(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  st: StoryCanvasState,
  reducedMotion = false
) {
  drawGridHalo(ctx, w, h, 'rgba(231, 185, 99, 0.14)');
  const gates = [
    { key: 'N', open: true, note: 'Numeric' },
    { key: 'E', open: true, note: 'Epoch' },
    { key: 'I', open: true, note: 'Integ' },
    { key: 'C', open: true, note: 'Codec' },
    { key: 'R', open: true, note: 'Replay' },
    { key: 'V', open: false, note: 'Lean 4' },
    { key: 'A', open: false, note: 'sky130' },
  ];

  const padX = Math.max(40, w * 0.08);
  const gap = 12;
  const gw = Math.min(82, (w - padX * 2 - gap * 6) / 7);
  const gh = Math.min(126, h * 0.34);
  const totalW = gw * 7 + gap * 6;
  const startX = (w - totalW) * 0.5;
  const baseY = h * 0.72;

  const pushAge = (performance.now() - st.forceHAttemptAt) / 1000;
  const shaking = st.forceHAttemptAt > 0 && (reducedMotion ? pushAge < 10 : pushAge < 1.8);
  const shakeX =
    shaking && !reducedMotion ? Math.sin(pushAge * 40) * 6 * (1 - pushAge / 1.8) : 0;

  gates.forEach((g, i) => {
    const gx = startX + i * (gw + gap);
    ctx.fillStyle = g.open ? 'rgba(11, 44, 34, 0.92)' : 'rgba(22, 18, 12, 0.65)';
    ctx.strokeStyle = g.open ? PALETTE.veridian : PALETTE.brass;
    ctx.lineWidth = g.open ? 2 : 1.5;
    if (!g.open) ctx.setLineDash([5, 4]);

    ctx.beginPath();
    ctx.moveTo(gx, baseY);
    ctx.lineTo(gx, baseY - gh + gw * 0.5);
    ctx.arc(gx + gw * 0.5, baseY - gh + gw * 0.5, gw * 0.5, Math.PI, Math.PI * 2);
    ctx.lineTo(gx + gw, baseY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.textAlign = 'center';
    ctx.font = '700 22px "Fraunces", serif';
    ctx.fillStyle = g.open ? '#FFFFFF' : PALETTE.brass;
    ctx.fillText(g.key, gx + gw * 0.5, baseY - gh * 0.44);

    ctx.font = gw < 54 ? '600 9px "IBM Plex Mono", monospace' : '500 10px "IBM Plex Mono", monospace';
    ctx.fillStyle = g.open ? PALETTE.veridian : PALETTE.brass;
    ctx.fillText(g.open ? 'PASS' : gw < 54 ? 'OPEN' : 'NOT_RUN', gx + gw * 0.5, baseY - 14);

    ctx.font = gw < 54 ? '500 8px "IBM Plex Mono", monospace' : '500 10px "IBM Plex Mono", monospace';
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(g.note, gx + gw * 0.5, baseY + 18);
  });

  // Overhead Conjunction Meter H = 0
  ctx.textAlign = 'center';
  ctx.font = '700 32px "IBM Plex Mono", monospace';
  ctx.fillStyle = shaking ? PALETTE.crimson : PALETTE.brass;
  ctx.fillText('H = 0', w * 0.5 + shakeX, h * 0.22);
  ctx.font = '500 12px "IBM Plex Mono", monospace';
  ctx.fillStyle = PALETTE.ivory;
  ctx.fillText(
    shaking
      ? 'HONESTY INVARIANT: 5/7 CANNOT FORCE H = 1 (self_certified = 0)'
      : 'H = N ∧ E ∧ I ∧ C ∧ R ∧ V ∧ A   ·   datum != factum',
    w * 0.5,
    h * 0.29 + Math.sin(t * 2) * 1.2
  );
}

function drawWhyItMattersScene(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  compact = false
) {
  drawGridHalo(ctx, w, h, 'rgba(231, 185, 99, 0.20)');
  const cx = w * 0.5;
  const cy = compact ? h * 0.42 : h * 0.50;
  const r = compact ? Math.min(w * 0.22, h * 0.25) : Math.min(w * 0.30, h * 0.34);

  const lifeNodes = [
    { label: 'Your Savings', color: PALETTE.cobalt },
    { label: 'Family Messages', color: PALETTE.veridian },
    { label: 'Health Records', color: PALETTE.brass },
    { label: 'Creative Art', color: PALETTE.cobalt },
    { label: 'Shared Learning', color: PALETTE.veridian },
    { label: 'Your Agency', color: PALETTE.brass },
  ];

  // Outer skylight wheel
  ctx.strokeStyle = 'rgba(231, 185, 99, 0.26)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();

  lifeNodes.forEach((node, i) => {
    const ang = -Math.PI * 0.5 + (Math.PI * 2 * i) / lifeNodes.length + t * 0.08;
    const nx = cx + Math.cos(ang) * r;
    const ny = cy + Math.sin(ang) * r;

    ctx.strokeStyle = 'rgba(245, 241, 232, 0.16)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(nx, ny);
    ctx.stroke();

    ctx.fillStyle = node.color;
    ctx.beginPath();
    ctx.arc(nx, ny, compact ? 5.5 : 7, 0, Math.PI * 2);
    ctx.fill();

    if (!compact) {
      ctx.textAlign = 'center';
      ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = PALETTE.ivory;
      ctx.fillText(node.label, nx, ny + (ny < cy ? -14 : 20));
    }
  });

  // Glowing center atrium heart
  const core = ctx.createRadialGradient(cx, cy, 4, cx, cy, compact ? 46 : 62);
  core.addColorStop(0, 'rgba(231, 185, 99, 0.42)');
  core.addColorStop(1, 'rgba(231, 185, 99, 0)');
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(cx, cy, compact ? 46 : 62, 0, Math.PI * 2);
  ctx.fill();

  ctx.textAlign = 'center';
  ctx.font = compact ? '500 19px "Fraunces", serif' : '500 22px "Fraunces", serif';
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText('Stay Awhile', cx, cy + 2);
  ctx.font = '500 10px "IBM Plex Mono", monospace';
  ctx.fillStyle = PALETTE.brass;
  ctx.fillText('THE ATRIUM', cx, cy + 18);
}

export function StoryCanvas({
  state,
  onAddSpark,
  onToggleBit,
  onToggleWitness,
  compact = false,
}: StoryCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stateRef = useRef(state);
  stateRef.current = state;
  const redrawRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const motionQuery =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    let prefersReducedMotion = Boolean(motionQuery?.matches);

    let width = 800;
    let height = 420;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let rafId = 0;
    const start = performance.now();

    const drawFrame = (now: number) => {
      const t = prefersReducedMotion ? 1.2 : (now - start) / 1000;
      const st = stateRef.current;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const bg = ctx.createLinearGradient(0, 0, 0, height);
      bg.addColorStop(0, PALETTE.bgTop);
      bg.addColorStop(1, PALETTE.bgBot);
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      try {
        switch (st.chapterId) {
          case 'charter':
            drawCharterScene(ctx, width, height, t, st);
            break;
          case 'quadbit':
            drawQuadbitScene(ctx, width, height, t, st);
            break;
          case 'exact-math':
            drawExactMathScene(ctx, width, height, t, st, prefersReducedMotion);
            break;
          case 'epoch-fence':
            drawEpochFenceScene(ctx, width, height, t, st, prefersReducedMotion);
            break;
          case 'avalanche-seal':
            drawAvalancheScene(ctx, width, height, t, st);
            break;
          case 'witness-quorum':
            drawWitnessQuorumScene(ctx, width, height, t, st);
            break;
          case 'honest-gates':
            drawHonestGatesScene(ctx, width, height, t, st, prefersReducedMotion);
            break;
          case 'why-it-matters':
            drawWhyItMattersScene(ctx, width, height, t, compact);
            break;
        }
      } catch (err) {
        console.error('StoryCanvas draw error:', err);
      }
    };

    const tick = (now: number) => {
      drawFrame(now);
      if (!prefersReducedMotion) {
        rafId = requestAnimationFrame(tick);
      } else {
        rafId = 0;
      }
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const nextWidth = Math.max(260, Math.floor(rect.width));
      const nextHeight = Math.max(180, Math.floor(rect.height));
      const nextDpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetBufferW = Math.floor(nextWidth * nextDpr);
      const targetBufferH = Math.floor(nextHeight * nextDpr);

      width = nextWidth;
      height = nextHeight;
      dpr = nextDpr;

      if (canvas.width !== targetBufferW || canvas.height !== targetBufferH) {
        canvas.width = targetBufferW;
        canvas.height = targetBufferH;
      }
      // Always repaint immediately after resizing because changing canvas
      // dimensions clears the backing buffer (even under reduced motion).
      drawFrame(performance.now());
    };

    redrawRef.current = () => {
      drawFrame(performance.now());
    };

    const onMotionChange = (e: MediaQueryListEvent) => {
      prefersReducedMotion = e.matches;
      cancelAnimationFrame(rafId);
      rafId = 0;
      if (prefersReducedMotion) {
        drawFrame(performance.now());
      } else {
        rafId = requestAnimationFrame(tick);
      }
    };

    resize();
    if (!prefersReducedMotion) {
      rafId = requestAnimationFrame(tick);
    }

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    motionQuery?.addEventListener?.('change', onMotionChange);

    return () => {
      redrawRef.current = null;
      cancelAnimationFrame(rafId);
      ro.disconnect();
      motionQuery?.removeEventListener?.('change', onMotionChange);
    };
  }, [compact]);

  // Repaint immediately on every chapter switch or interactive state update
  // so reduced-motion mode stays synchronized with controls and captions.
  useEffect(() => {
    redrawRef.current?.();
  }, [state, compact]);

  function handleCanvasClick(e: React.MouseEvent<HTMLCanvasElement>) {
    if (compact) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const st = stateRef.current;

    if (st.chapterId === 'charter') {
      onAddSpark(x / rect.width, y / rect.height);
    } else if (st.chapterId === 'quadbit') {
      const bitRects = getQuadbitNodeRects(rect.width, rect.height);
      const hitIdx = bitRects.findIndex(
        (r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h
      );
      if (hitIdx >= 0) onToggleBit(3 - hitIdx);
    } else if (st.chapterId === 'witness-quorum') {
      const coords = getWitnessCoords(rect.width, rect.height);
      const hit = coords.find((c) => Math.hypot(x - c.x, y - c.y) <= 32);
      if (hit) onToggleWitness(hit.id);
    }
  }

  return (
    <canvas
      ref={canvasRef}
      onClick={handleCanvasClick}
      aria-label={`Interactive animated illustration for chapter ${state.chapterId}`}
      className={`block w-full h-full bg-[#070B13] ${compact ? '' : 'cursor-pointer'}`}
    />
  );
}
