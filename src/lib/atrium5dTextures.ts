import * as THREE from 'three';
import { HwaWallArtwork } from './hwaArtCatalog';

function seededRand(seedInit: number): () => number {
  let seed = seedInit;
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

/**
 * Deep cosmic 5D Space Field sky dome texture ("Outside of the Cage").
 */
export function createSpace5DDomeTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 2048;
  const h = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Rich midnight-indigo zenith tapering into slate horizon band
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0.0, '#050914');
  bg.addColorStop(0.32, '#0A152A');
  bg.addColorStop(0.58, '#11223E');
  bg.addColorStop(0.85, '#192B48');
  bg.addColorStop(1.0, '#0D1526');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle CQNL cobalt & Incrypt veridian dimensional nebula washes
  const nebulae = [
    { x: w * 0.28, y: h * 0.34, r: 440, color: 'rgba(27, 94, 168, 0.28)' },
    { x: w * 0.72, y: h * 0.30, r: 480, color: 'rgba(27, 138, 110, 0.24)' },
    { x: w * 0.50, y: h * 0.18, r: 380, color: 'rgba(197, 154, 63, 0.15)' },
    { x: w * 0.14, y: h * 0.48, r: 320, color: 'rgba(56, 189, 248, 0.14)' },
    { x: w * 0.86, y: h * 0.44, r: 360, color: 'rgba(52, 211, 153, 0.13)' },
  ];
  for (const n of nebulae) {
    const g = ctx.createRadialGradient(n.x, n.y, 18, n.x, n.y, n.r);
    g.addColorStop(0, n.color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(n.x - n.r, n.y - n.r, n.r * 2, n.r * 2);
  }

  // Faint golden 5D coordinate meridian arcs
  ctx.strokeStyle = 'rgba(231, 185, 99, 0.11)';
  ctx.lineWidth = 1.6;
  for (let i = 1; i <= 5; i++) {
    ctx.beginPath();
    ctx.ellipse(w / 2, h * 0.46, w * 0.14 * i, h * 0.08 * i, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(94, 162, 239, 0.09)';
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 12; i++) {
    const x = (i / 12) * w;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h * 0.72);
    ctx.stroke();
  }

  // Crisp seeded starfield
  const rand = seededRand(5505);
  for (let i = 0; i < 1400; i++) {
    const sx = rand() * w;
    const sy = rand() * h * 0.88;
    const r = rand() > 0.965 ? 2.1 : rand() > 0.72 ? 1.25 : 0.75;
    const alpha = 0.28 + rand() * 0.72;
    const tint =
      rand() > 0.82
        ? `rgba(244, 210, 128, ${alpha})`
        : rand() > 0.5
          ? `rgba(191, 224, 255, ${alpha})`
          : `rgba(209, 250, 229, ${alpha})`;
    ctx.fillStyle = tint;
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Radial soft-circle sprite texture so THREE.Points stars & motes render as glowing dots instead of squares.
 */
export function createStarGlowTexture(): THREE.CanvasTexture {
  const size = 64;
  const c = size / 2;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(c, c, 0, c, c, c);
  grad.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
  grad.addColorStop(0.28, 'rgba(235, 244, 255, 0.85)');
  grad.addColorStop(0.62, 'rgba(190, 220, 255, 0.22)');
  grad.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * North Apse arched glass window gazing directly out into the 5D Space Field.
 */
export function createApsePortalTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const c = size / 2;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(c, size * 0.65, 24, c, size * 0.65, size * 0.68);
  grad.addColorStop(0.0, '#1C355E');
  grad.addColorStop(0.45, '#0F203B');
  grad.addColorStop(0.85, '#091326');
  grad.addColorStop(1.0, '#050A14');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Subtle dual-lab spectral arcs radiating from the 5D horizon
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.30)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(c, size, 170, Math.PI * 1.05, Math.PI * 1.55);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(52, 211, 153, 0.30)';
  ctx.beginPath();
  ctx.arc(c, size, 170, Math.PI * 1.45, Math.PI * 1.95);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(231, 185, 99, 0.25)';
  ctx.lineWidth = 1.5;
  for (const r of [95, 140, 210, 260]) {
    ctx.beginPath();
    ctx.arc(c, size, r, Math.PI, Math.PI * 2);
    ctx.stroke();
  }

  // Stars & delicate golden coordinate label
  const rand = seededRand(8811);
  for (let i = 0; i < 190; i++) {
    const sx = rand() * size;
    const sy = rand() * size;
    const r = rand() > 0.9 ? 1.8 : 1.0;
    ctx.fillStyle = `rgba(238, 244, 255, ${0.3 + rand() * 0.65})`;
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = 'rgba(231, 185, 99, 0.78)';
  ctx.font = '600 18px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('5D OUTSIDE THE CAGE', c, size * 0.76);
  ctx.fillStyle = 'rgba(191, 224, 255, 0.62)';
  ctx.font = '500 13px "IBM Plex Mono", monospace';
  ctx.fillText('R⁵ → R⁴ → R³ · 32 VERTICES · 80 EDGES', c, size * 0.82);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Generates high-resolution museum gallery mural artwork for each HWA plate.
 */
export function createArtworkMuralTexture(
  art: HwaWallArtwork,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const w = 640;
  const h = 480;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Rich architectural parchment backdrop (warm contrast against stone + dark 5D sky)
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#FAF7F0');
  bg.addColorStop(1, '#EFE8DA');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle top color rule & crisp double border
  ctx.fillStyle = art.accentHex;
  ctx.fillRect(0, 0, w, 12);

  ctx.strokeStyle = 'rgba(24, 26, 31, 0.14)';
  ctx.lineWidth = 2;
  ctx.strokeRect(20, 26, w - 40, h - 46);

  // Header metadata
  ctx.fillStyle = art.accentHex;
  ctx.font = '700 16px "IBM Plex Mono", monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(art.code, 38, 38);

  ctx.fillStyle = '#52565F';
  ctx.font = '500 13px "IBM Plex Mono", monospace';
  ctx.textAlign = 'right';
  ctx.fillText('CLICK TO INSPECT →', w - 38, 40);

  // Artwork title
  ctx.textAlign = 'left';
  ctx.fillStyle = '#181A1F';
  ctx.font = '700 28px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(art.title, 38, 64);

  // Diagram stage card
  const dx = 38;
  const dy = 110;
  const dw = w - 76;
  const dh = 232;
  ctx.fillStyle = '#121C30';
  ctx.beginPath();
  ctx.roundRect(dx, dy, dw, dh, 10);
  ctx.fill();
  ctx.strokeStyle = art.secondaryHex;
  ctx.lineWidth = 2;
  ctx.stroke();

  // Draw bespoke scientific artwork illustration inside the dark blue-slate canvas
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(dx + 2, dy + 2, dw - 4, dh - 4, 8);
  ctx.clip();
  drawMotif(ctx, art.motif, dx, dy, dw, dh, art.accentHex, art.secondaryHex);
  ctx.restore();

  // Invariant bar
  ctx.fillStyle = art.accentHex;
  ctx.font = '600 15px "IBM Plex Mono", monospace';
  ctx.fillText(art.invariant, 38, 358);

  // Compact 3-chip sub-concept & use-case footer strip
  const chipW = (dw - 20) / 3;
  art.useCases.slice(0, 3).forEach((uc, idx) => {
    const cx = dx + idx * (chipW + 10);
    const cy = 388;
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.roundRect(cx, cy, chipW, 56, 6);
    ctx.fill();
    ctx.strokeStyle = 'rgba(24, 26, 31, 0.14)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = art.accentHex;
    ctx.fillRect(cx, cy, 4, 56);

    ctx.fillStyle = '#181A1F';
    ctx.font = '700 12px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(uc.domain, cx + 12, cy + 12, chipW - 18);

    ctx.fillStyle = '#52565F';
    ctx.font = '400 10.5px "IBM Plex Mono", monospace';
    ctx.fillText('Use-case · Click plate', cx + 12, cy + 32, chipW - 18);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function drawMotif(
  ctx: CanvasRenderingContext2D,
  motif: HwaWallArtwork['motif'],
  x: number,
  y: number,
  w: number,
  h: number,
  accent: string,
  secondary: string
) {
  const cx = x + w / 2;
  const cy = y + h / 2;

  // Faint blueprint grid backdrop
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.12)';
  ctx.lineWidth = 1;
  for (let gx = x; gx <= x + w; gx += 32) {
    ctx.beginPath();
    ctx.moveTo(gx, y);
    ctx.lineTo(gx, y + h);
    ctx.stroke();
  }
  for (let gy = y; gy <= y + h; gy += 32) {
    ctx.beginPath();
    ctx.moveTo(x, gy);
    ctx.lineTo(x + w, gy);
    ctx.stroke();
  }

  switch (motif) {
    case 'q16_lattice': {
      // Uniform discrete ticks vs wobbly float curve
      ctx.strokeStyle = 'rgba(248, 113, 113, 0.72)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let i = 0; i <= 40; i++) {
        const px = x + 36 + (i / 40) * (w - 72);
        const py = cy - 42 + Math.sin(i * 0.7) * 9 + (i % 5 === 0 ? 11 : 0);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.fillStyle = '#FCA5A5';
      ctx.font = '600 13px "IBM Plex Mono", monospace';
      ctx.fillText('IEEE-754 FLOAT DRIFT: 0.1 + 0.2 = 0.30000000000000004', x + 36, y + 26);

      // Fixed crisp Q16.16 stepped ruler
      ctx.strokeStyle = '#60A5FA';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x + 36, cy + 48);
      ctx.lineTo(x + w - 36, cy + 48);
      ctx.stroke();
      for (let i = 0; i <= 16; i++) {
        const tx = x + 36 + (i / 16) * (w - 72);
        const tall = i % 4 === 0 ? 28 : 16;
        ctx.strokeStyle = i % 4 === 0 ? secondary : '#93C5FD';
        ctx.lineWidth = i % 4 === 0 ? 3 : 2;
        ctx.beginPath();
        ctx.moveTo(tx, cy + 48 - tall);
        ctx.lineTo(tx, cy + 48 + tall);
        ctx.stroke();
      }
      ctx.fillStyle = '#93C5FD';
      ctx.fillText('Q16.16 EXACT LATTICE: 0.3000 = 0x0000_4CCD (19,661 ticks)', x + 36, y + h - 32);
      break;
    }

    case 'ban3_clamp': {
      // ±7 horizontal amber clamp rails
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 4;
      ctx.setLineDash([10, 6]);
      ctx.beginPath();
      ctx.moveTo(x + 32, y + 48);
      ctx.lineTo(x + w - 32, y + 48);
      ctx.moveTo(x + 32, y + h - 48);
      ctx.lineTo(x + w - 32, y + h - 48);
      ctx.stroke();
      ctx.setLineDash([]);

      // Unclamped wrap arrow (red ghost)
      ctx.strokeStyle = 'rgba(248, 113, 113, 0.55)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(cx - 80, cy);
      ctx.lineTo(cx, y + 22);
      ctx.lineTo(cx + 22, y + h - 22);
      ctx.stroke();

      // Clamped safe curve (bright cyan -> amber pin)
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(x + 36, cy + 42);
      ctx.quadraticCurveTo(cx - 100, cy - 30, cx - 25, y + 52);
      ctx.lineTo(x + w - 42, y + 52);
      ctx.stroke();

      ctx.fillStyle = '#FCD34D';
      ctx.beginPath();
      ctx.arc(cx - 25, y + 52, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = '600 14px "IBM Plex Mono", monospace';
      ctx.fillText('+7 CEILING RAIL · DEFER', x + 40, y + 24);
      ctx.fillText('-7 FLOOR RAIL', x + 40, y + h - 30);
      break;
    }

    case 'avalanche_grid': {
      const cols = 12;
      const rows = 5;
      const cw = 32;
      const startX = cx - (cols * cw) / 2;
      const startY = cy - (rows * cw) / 2 + 6;
      const rand = seededRand(2026);
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const flipped = rand() > 0.48;
          ctx.fillStyle = flipped ? '#34D399' : '#1E293B';
          ctx.strokeStyle = 'rgba(255,255,255,0.22)';
          ctx.lineWidth = 1.5;
          ctx.fillRect(startX + c * cw + 2, startY + r * cw + 2, cw - 4, cw - 4);
          ctx.strokeRect(startX + c * cw + 2, startY + r * cw + 2, cw - 4, cw - 4);
        }
      }
      ctx.fillStyle = '#6EE7B7';
      ctx.font = '600 13px "IBM Plex Mono", monospace';
      ctx.fillText('1-BIT CHANGE → DIFFUSED SEAL PATTERN (~50% BITS FLIP)', x + 48, y + 22);
      ctx.fillStyle = '#CBD5E1';
      ctx.fillText('ATRIUM: FNV-1a PLAY TOY  |  LAB: SHA-256 & HMAC (MALLOC=0)', x + 48, y + h - 28);
      break;
    }

    case 'quorum_mesh': {
      const nodes = [
        { x: cx - 120, y: cy - 58, ok: true, label: 'W1 OK' },
        { x: cx + 120, y: cy - 58, ok: true, label: 'W2 OK' },
        { x: cx + 120, y: cy + 58, ok: true, label: 'W3 OK' },
        { x: cx - 120, y: cy + 58, ok: false, label: 'W4 FAIL' },
      ];
      for (const n of nodes) {
        ctx.strokeStyle = n.ok ? '#34D399' : '#F59E0B';
        ctx.lineWidth = n.ok ? 4 : 2;
        if (!n.ok) ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(n.x, n.y);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = n.ok ? '#10B981' : '#D97706';
        ctx.beginPath();
        ctx.arc(n.x, n.y, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#F8FAFC';
        ctx.font = '700 12px "IBM Plex Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(n.label, n.x, n.y + 34);
      }
      ctx.fillStyle = '#E7B963';
      ctx.beginPath();
      ctx.arc(cx, cy, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#111827';
      ctx.font = '700 14px "IBM Plex Mono", monospace';
      ctx.fillText('3/4', cx, cy + 5);
      ctx.textAlign = 'left';
      ctx.fillStyle = '#6EE7B7';
      ctx.fillText('ACCEPT ≥ 3/4 · SELF_CERTIFIED = 0', x + 40, y + 24);
      break;
    }

    case 'epoch_timeline': {
      const stages = ['ep=1', 'ep=2', 'ep=3', 'ep=4', 'ep=5'];
      stages.forEach((lbl, i) => {
        const px = x + 64 + i * 108;
        const passed = i < 3;
        const active = i === 3;
        ctx.fillStyle = active ? '#38BDF8' : passed ? '#475569' : '#1E3A5F';
        ctx.beginPath();
        ctx.arc(px, cy - 4, 24, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = secondary;
        ctx.lineWidth = active ? 3.5 : 1.5;
        ctx.stroke();

        ctx.fillStyle = '#FFFFFF';
        ctx.font = '700 13px "IBM Plex Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(lbl, px, cy + 1);

        if (i < stages.length - 1) {
          ctx.strokeStyle = '#60A5FA';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(px + 28, cy - 4);
          ctx.lineTo(px + 80, cy - 4);
          ctx.stroke();
        }
      });
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x + 280, y + 40);
      ctx.lineTo(x + 280, y + h - 42);
      ctx.stroke();
      ctx.textAlign = 'left';
      ctx.fillStyle = '#FCD34D';
      ctx.font = '600 13px "IBM Plex Mono", monospace';
      ctx.fillText('← REPLAY BLOCKED (e ≤ wm)', x + 52, y + h - 26);
      ctx.fillStyle = '#93C5FD';
      ctx.fillText('FRESH ACCEPTED (e > wm) →', x + 294, y + 26);
      break;
    }

    case 'gate_ledger': {
      const gates = [
        { k: 'N', ok: true },
        { k: 'E', ok: true },
        { k: 'I', ok: true },
        { k: 'C', ok: true },
        { k: 'R', ok: true },
        { k: 'V', ok: false },
        { k: 'A', ok: false },
      ];
      gates.forEach((g, i) => {
        const px = x + 64 + i * 72;
        ctx.fillStyle = g.ok ? '#10B981' : '#D97706';
        ctx.beginPath();
        ctx.roundRect(px - 22, cy - 36, 44, 72, 8);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '700 22px "IBM Plex Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(g.k, px, cy - 2);
        ctx.font = '600 10px "IBM Plex Mono", monospace';
        ctx.fillText(g.ok ? 'PASS' : 'OPEN', px, cy + 20);
      });
      ctx.textAlign = 'left';
      ctx.fillStyle = '#FCD34D';
      ctx.font = '600 14px "IBM Plex Mono", monospace';
      ctx.fillText('H = N ∧ E ∧ I ∧ C ∧ R ∧ V ∧ A = 0  (HONESTLY OPEN)', x + 40, y + h - 28);
      break;
    }

    case 'wasm_qt_stack': {
      const layers = [
        { label: 'Qt<T> C++17 Moc-Less Templates', w: 420, c: '#38BDF8' },
        { label: '4dOS Epoch Fence · 8 Opcodes', w: 340, c: '#60A5FA' },
        { label: 'Q16.16 Integer Core (NO_FLOAT)', w: 260, c: '#1B4D89' },
        { label: '730 B Freestanding WASM VM', w: 185, c: '#C59A3F' },
      ];
      layers.forEach((l, i) => {
        const ly = y + 36 + i * 44;
        ctx.fillStyle = l.c;
        ctx.beginPath();
        ctx.roundRect(cx - l.w / 2, ly, l.w, 34, 6);
        ctx.fill();
        ctx.fillStyle = i === 3 ? '#111827' : '#FFFFFF';
        ctx.font = '700 13px "IBM Plex Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(l.label, cx, ly + 21);
      });
      ctx.textAlign = 'left';
      break;
    }

    case 'holon_spine': {
      const dims = [
        { lbl: '5D', r: 94, c: 'rgba(110, 231, 183, 0.35)' },
        { lbl: '4D', r: 72, c: 'rgba(56, 189, 248, 0.45)' },
        { lbl: '3D', r: 52, c: 'rgba(231, 185, 99, 0.65)' },
        { lbl: '2D', r: 34, c: 'rgba(52, 211, 153, 0.8)' },
      ];
      for (const d of dims) {
        ctx.strokeStyle = d.c;
        ctx.lineWidth = 3;
        ctx.strokeRect(cx - d.r * 1.4 - 60, cy - d.r, d.r * 2, d.r * 2);
      }
      // Spine wire shooting right to 1D
      ctx.strokeStyle = '#6EE7B7';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(cx - 10, cy);
      ctx.lineTo(x + w - 48, cy);
      ctx.stroke();
      [44, 16, 4].forEach((n, i) => {
        const px = cx + 30 + i * 86;
        ctx.fillStyle = '#10B981';
        ctx.beginPath();
        ctx.arc(px, cy, 18 - i * 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0F172A';
        ctx.font = '700 13px "IBM Plex Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(String(n), px, cy + 5);
      });
      ctx.textAlign = 'left';
      ctx.fillStyle = '#6EE7B7';
      ctx.font = '600 13px "IBM Plex Mono", monospace';
      ctx.fillText('44 : 16 : 4  DIMENSIONAL PROJECTION SPINE', x + 36, y + 26);
      break;
    }

    case 'lineage_strata': {
      const eras = [
        { title: 'CAESAR WHEEL', sub: 'Secrecy ≠ Integrity', c: '#C59A3F', bx: x + 44 },
        { title: '6502 OPCODES', sub: '1-Byte Clarity', c: '#38BDF8', bx: x + 206 },
        { title: 'C11 MALLOC=0', sub: 'Open Provenance', c: '#10B981', bx: x + 368 },
      ];
      eras.forEach((e, i) => {
        ctx.fillStyle = e.c;
        ctx.beginPath();
        ctx.roundRect(e.bx, cy - 48, 146, 96, 10);
        ctx.fill();
        ctx.fillStyle = '#0F172A';
        ctx.font = '700 14px "IBM Plex Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(e.title, e.bx + 73, cy - 6);
        ctx.font = '600 11px "IBM Plex Mono", monospace';
        ctx.fillText(e.sub, e.bx + 73, cy + 18);
        if (i < 2) {
          ctx.fillStyle = '#FAF7F0';
          ctx.font = '700 22px sans-serif';
          ctx.fillText('→', e.bx + 154, cy + 6);
        }
      });
      ctx.textAlign = 'left';
      break;
    }

    case 'charter_commons': {
      // Interlocking equal-radius cobalt + veridian + brass rings
      const rings = [
        { ox: -54, c: '#38BDF8', lbl: 'CQNL' },
        { ox: 54, c: '#34D399', lbl: 'INCRYPT' },
        { ox: 0, c: '#E7B963', lbl: 'ALL' },
      ];
      for (const r of rings) {
        ctx.strokeStyle = r.c;
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.arc(cx + r.ox, cy - 8, 56, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = '#FAF7F0';
      ctx.font = '700 18px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('NO MASTERS · NO SLAVES · ALL ARE WELCOME', cx, y + h - 30);
      ctx.textAlign = 'left';
      void accent;
      break;
    }
  }
}
