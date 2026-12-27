import { ArrowUpRight, Play } from 'lucide-react';
import { useEffect, useMemo, useRef } from 'react';
import { CQNL_LEVELS, loadCqnlSave } from '../game/cqnlPuzzle';
import { INCRYPT_LEVELS, loadIncryptSave } from '../game/incryptPuzzle';
import { computeAutoFitScale, projectFacets, wrapAngle } from '../game/math4d';
import { COLOR_MAP, PUZZLES } from '../game/puzzles';
import { computeStats, createEmptySaveState, loadAllSaves } from '../game/rules';
import { UNTOPIA_ASSETS } from '../game/untopiaData';
import { UNTOPIA_SAVE_KEY, parseUntopiaSave } from '../game/untopiaRules';
import { LAB_URLS } from '../lib/labCatalog';

interface ArcadeWingProps {
  savesRevision: number;
  onPlayCovalent: (puzzleId?: string) => void;
  onPlaySignalGate: () => void;
  onPlayQuorumSeal: () => void;
  onPlayUntopia: () => void;
}

const HOLON_ASCII_BOARD = [
  '[44] --TAP--> *--*--* --> [16]',
  ' |      quorum >= 3/4       | ',
  ' +-- SCRUB <- o--o--o <-- [04]',
  ' self_cert = 0  · 2.5D+t grid ',
].join('\n');

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

const PREVIEW_RGB: Record<number, [number, number, number]> = Object.fromEntries(
  Object.entries(COLOR_MAP).map(([id, c]) => [Number(id), hexToRgb(c.hex)])
);

function CovalentLivePreview({
  aligned,
  onClick,
}: {
  aligned: Record<string, true>;
  onClick: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const alignedRef = useRef(aligned);
  alignedRef.current = aligned;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    const puzzle = PUZZLES[0];
    const angles = { ...puzzle.defaultAngles };

    const prefersReducedMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = 560;
    let height = 230;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(240, Math.floor(rect.width));
      height = Math.max(180, Math.floor(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    let rafId = 0;
    let lastDraw = 0;
    let lastTime = performance.now();

    const renderFrame = (now: number) => {
      const dt = Math.min(Math.max((now - lastTime) / 1000, 0.001), 0.05);
      lastTime = now;

      if (!prefersReducedMotion && now - lastDraw < 34) {
        rafId = requestAnimationFrame(renderFrame);
        return;
      }
      lastDraw = now;

      if (!prefersReducedMotion) {
        angles.xy = wrapAngle(angles.xy + dt * 0.09);
        angles.xz = wrapAngle(angles.xz + dt * 0.06);
        angles.xw = wrapAngle(angles.xw + dt * 0.045);
        angles.zw = wrapAngle(angles.zw + dt * 0.075);
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const bgGrad = ctx.createRadialGradient(
        width * 0.5,
        height * 0.5,
        Math.min(width, height) * 0.05,
        width * 0.5,
        height * 0.5,
        Math.max(width, height) * 0.72
      );
      bgGrad.addColorStop(0, '#10182b');
      bgGrad.addColorStop(0.55, '#070b13');
      bgGrad.addColorStop(1, '#04060a');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      const autoFitScale = computeAutoFitScale(puzzle.maxRadius, width, height) * 0.88;
      const projected = projectFacets(puzzle.facets, puzzle.maxRadius, angles, {
        width,
        height,
        zoom: 1,
        panX: 0,
        panY: 0,
        projection: 'perspective',
        autoFitScale,
      });

      const alignedMap = alignedRef.current;
      const minDepth = projected.length > 0 ? projected[0].depth : -100;
      const maxDepth = projected.length > 0 ? projected[projected.length - 1].depth : 100;
      const depthSpan = Math.max(1, maxDepth - minDepth);

      ctx.lineJoin = 'round';
      for (let i = 0; i < projected.length; i++) {
        const f = projected[i];
        const pts = f.points;
        const rgb = PREVIEW_RGB[f.colorId] || [0, 240, 255];
        const isFilled = Boolean(alignedMap[f.id]);

        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let j = 1; j < pts.length; j++) {
          ctx.lineTo(pts[j].x, pts[j].y);
        }
        ctx.closePath();

        if (isFilled) {
          const depthNorm = (f.depth - minDepth) / depthSpan;
          const light = 0.78 + depthNorm * 0.28;
          ctx.fillStyle = `rgb(${Math.min(255, Math.round(rgb[0] * light))},${Math.min(255, Math.round(rgb[1] * light))},${Math.min(255, Math.round(rgb[2] * light))})`;
          ctx.fill();
          ctx.strokeStyle = 'rgba(6, 9, 14, 0.7)';
          ctx.lineWidth = 0.55;
          ctx.stroke();
        } else {
          ctx.fillStyle = `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0.16)`;
          ctx.fill();
          ctx.strokeStyle = `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0.42)`;
          ctx.lineWidth = 0.5;
          ctx.stroke();
        }
      }

      if (!prefersReducedMotion) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    renderFrame(performance.now());
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Launch Covalent 4D spectral geometry game"
      className="group relative block w-full h-[230px] bg-[#05070b] overflow-hidden cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4D89]"
    >
      <canvas ref={canvasRef} className="block w-full h-full" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#05070b]/90 to-transparent" />
      <div className="pointer-events-none absolute bottom-3.5 left-4 right-4 flex items-center justify-between gap-3">
        <span className="font-mono text-[11px] text-[#cbd5e1] tracking-wide text-left whitespace-nowrap truncate">
          <span className="hidden sm:inline">Recursive </span>Klein Resonator · 930 facets
        </span>
        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-white/95 text-[#181A1F] text-xs font-semibold transition-transform group-hover:translate-x-0.5 whitespace-nowrap shrink-0">
          <Play className="w-3 h-3 fill-current" />
          Launch
        </span>
      </div>
    </button>
  );
}

export function ArcadeWing({
  savesRevision,
  onPlayCovalent,
  onPlaySignalGate,
  onPlayQuorumSeal,
  onPlayUntopia,
}: ArcadeWingProps) {
  const {
    saves,
    totalAligned,
    totalFacets,
    totalScore,
    cqnlCleared,
    incryptCleared,
    untopiaCycle,
    untopiaSavedCount,
    untopiaActiveSafeguards,
  } = useMemo(() => {
    void savesRevision;
    const loaded = loadAllSaves();
    let aligned = 0;
    let facets = 0;
    let score = 0;
    for (const p of PUZZLES) {
      const s = loaded[p.id] ?? createEmptySaveState();
      const st = computeStats(p, s);
      aligned += st.alignedCount;
      facets += st.totalCount;
      score += Math.round(s.bestScore ?? s.score);
    }
    const cqnl = loadCqnlSave();
    const incrypt = loadIncryptSave();
    let untopiaRaw: string | null = null;
    try {
      untopiaRaw = window.localStorage.getItem(UNTOPIA_SAVE_KEY);
    } catch {
      untopiaRaw = null;
    }
    const untopia = parseUntopiaSave(untopiaRaw);
    return {
      saves: loaded,
      totalAligned: aligned,
      totalFacets: facets,
      totalScore: score,
      cqnlCleared: Object.keys(cqnl.completedIds).length,
      incryptCleared: Object.keys(incrypt.completedIds).length,
      untopiaCycle: untopia.character.cycleNumber,
      untopiaSavedCount: untopia.savedMilesCount,
      untopiaActiveSafeguards: untopia.character.usedSafeguards.length,
    };
  }, [savesRevision]);

  const kleinAligned = saves[PUZZLES[0].id]?.aligned ?? {};

  return (
    <section id="arcade" className="scroll-mt-16 py-16 md:py-20 bg-[#ECE8E0]/45 hairline-b">
      <div className="mx-auto max-w-[1200px] px-6">
        <div className="max-w-[680px]">
          <p className="text-xs font-medium tracking-[0.12em] text-[#8F5414] mb-3">
            05. The Atrium Arcade
          </p>
          <h2 className="font-display text-[clamp(1.75rem,3vw,2.5rem)] leading-[1.15] font-medium text-[#181A1F]">
            Five cabinets built from the labs&rsquo; real ideas.
          </h2>
          <p className="mt-4 text-[15px] leading-[1.68] text-[#52565F]">
            Play right here with zero accounts or timers forcing you out. Every puzzle offers
            gentle entry levels for young explorers alongside deeper challenges for teens and
            adults—saving your progress only inside this browser.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-7 items-stretch">
          {/* Cabinet 01 — Covalent (4D spectral geometry) */}
          <article className="bg-white rounded-xl overflow-hidden hairline-all atrium-shadow flex flex-col">
            <CovalentLivePreview aligned={kleinAligned} onClick={() => onPlayCovalent()} />

            <div className="p-6 md:p-7 flex-1 flex flex-col">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <p className="font-mono text-[11px] font-medium text-[#1B4D89] tracking-wide">
                    Cabinet 01 · Play in Atrium
                  </p>
                  <h3 className="mt-1 font-display text-2xl font-medium text-[#181A1F]">
                    Covalent
                  </h3>
                </div>
                <span className="font-mono tabular-nums text-xs text-[#52565F]">
                  {totalAligned}/{totalFacets} facets · {totalScore} pts
                </span>
              </div>

              <p className="mt-3 text-sm leading-[1.65] text-[#52565F]">
                A meditative 4D color-by-number puzzle across five canonical manifolds. Orbit six
                rotation planes (<span className="font-mono text-[#181A1F]">XY–ZW</span>) and
                align eight harmonic spectral channels with Web Audio chimes.
              </p>

              <div className="mt-4 grid grid-cols-3 sm:grid-cols-5 gap-1.5">
                {PUZZLES.map((p) => {
                  const s = saves[p.id] ?? createEmptySaveState();
                  const st = computeStats(p, s);
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => onPlayCovalent(p.id)}
                      className="text-left px-2.5 py-1.5 rounded-md bg-[#F6F4EF] hover:bg-[#ECE8E0] hairline-all transition-colors cursor-pointer"
                    >
                      <span className="block text-[11px] font-semibold text-[#181A1F] truncate">
                        {p.shortName}
                      </span>
                      <span className="block font-mono tabular-nums text-[10px] text-[#52565F]">
                        {st.isComplete ? 'Done' : `${st.percent}%`}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="pt-6 mt-auto">
                <div className="pt-4 hairline-t flex items-center justify-between gap-4">
                  <span className="text-xs text-[#666B75]">All ages · 5 manifolds</span>
                  <button
                    type="button"
                    onClick={() => onPlayCovalent()}
                    className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[42px] text-xs font-semibold text-white bg-[#181A1F] rounded-md hover:bg-[#2C303A] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    Play Covalent
                  </button>
                </div>
              </div>
            </div>
          </article>

          {/* Cabinet 02 — Signal Gate (CQNL Lab puzzle) */}
          <article className="bg-white rounded-xl overflow-hidden hairline-all atrium-shadow flex flex-col">
            <button
              type="button"
              onClick={onPlaySignalGate}
              aria-label="Launch Signal Gate CQNL puzzle"
              className="group relative w-full h-[230px] bg-[#06101E] text-[#EEF3FA] px-6 py-6 flex flex-col justify-between text-left overflow-hidden cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4D89]"
            >
              <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-[#7FB5EC]">
                <span>4-BIT OPCODES · EPOCH FENCE</span>
                <span>BAN3 ±7</span>
              </div>

              <div className="flex items-center justify-center gap-2 sm:gap-3 my-auto">
                <span className="px-3 py-2 rounded-md bg-[#0F2440] border border-[#2B4B75] font-mono text-sm font-bold">
                  t0: 1
                </span>
                <span className="text-[#38BDF8] font-mono text-xs">→</span>
                <span className="px-3 py-2 rounded-md bg-[#0D2A42] border border-[#38BDF8]/70 font-mono text-xs font-semibold text-[#CBE7FF]">
                  ADD +2
                </span>
                <span className="text-[#38BDF8] font-mono text-xs">→</span>
                <span className="px-3 py-2 rounded-md bg-[#1B1810] border border-[#F5C451]/70 font-mono text-sm font-bold text-[#F5C451]">
                  t2: 3
                </span>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] text-[#B4C7E0]">
                  Sprout · Explorer · Architect
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#38BDF8] text-[#041222] text-xs font-semibold transition-transform group-hover:translate-x-0.5 whitespace-nowrap">
                  <Play className="w-3 h-3 fill-current" />
                  Launch
                </span>
              </div>
            </button>

            <div className="p-6 md:p-7 flex-1 flex flex-col">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <p className="font-mono text-[11px] font-medium text-[#1B4D89] tracking-wide">
                    Cabinet 02 · CQNL Lab Puzzle
                  </p>
                  <h3 className="mt-1 font-display text-2xl font-medium text-[#181A1F]">
                    Signal Gate
                  </h3>
                </div>
                <span className="font-mono tabular-nums text-xs text-[#52565F]">
                  {cqnlCleared}/{CQNL_LEVELS.length} cleared
                </span>
              </div>

              <p className="mt-3 text-sm leading-[1.65] text-[#52565F]">
                Guide a glowing signal across stepping stones using{' '}
                <span className="font-mono text-[#181A1F]">ADD</span>,{' '}
                <span className="font-mono text-[#181A1F]">SUB</span>,{' '}
                <span className="font-mono text-[#181A1F]">MUL</span>,{' '}
                <span className="font-mono text-[#181A1F]">LDI</span>, and{' '}
                <span className="font-mono text-[#181A1F]">BAN3</span> safety rails—and block old
                replayed ticket numbers before they mutate state.
              </p>

              <dl className="mt-4 grid grid-cols-3 gap-2 text-xs bg-[#F6F4EF] rounded-lg p-3 hairline-all">
                <div>
                  <dt className="text-[#666B75]">Sprout</dt>
                  <dd className="font-semibold text-[#181A1F] mt-0.5">Ages 4–8</dd>
                </div>
                <div>
                  <dt className="text-[#666B75]">Explorer</dt>
                  <dd className="font-semibold text-[#181A1F] mt-0.5">Ages 8–14</dd>
                </div>
                <div>
                  <dt className="text-[#666B75]">Architect</dt>
                  <dd className="font-semibold text-[#181A1F] mt-0.5">Ages 14+</dd>
                </div>
              </dl>

              <div className="pt-6 mt-auto">
                <div className="pt-4 hairline-t flex items-center justify-between gap-4">
                  <span className="text-xs text-[#666B75]">8 levels · zero-mutation fence</span>
                  <button
                    type="button"
                    onClick={onPlaySignalGate}
                    className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[42px] text-xs font-semibold text-white bg-[#1B4D89] rounded-md hover:bg-[#153E70] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    Play Signal Gate
                  </button>
                </div>
              </div>
            </div>
          </article>

          {/* Cabinet 03 — Quorum Seal (Incrypt Lab puzzle) */}
          <article className="bg-white rounded-xl overflow-hidden hairline-all atrium-shadow flex flex-col">
            <button
              type="button"
              onClick={onPlayQuorumSeal}
              aria-label="Launch Quorum Seal Incrypt puzzle"
              className="group relative w-full h-[230px] bg-[#061410] text-[#ECF7F3] px-6 py-6 flex flex-col justify-between text-left overflow-hidden cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B6B56]"
            >
              <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-[#7DD5B8]">
                <span>WITNESS RING · FNV-1A SEAL</span>
                <span>QUORUM ≥ 3/4</span>
              </div>

              <div className="flex items-center justify-center my-auto">
                <svg
                  viewBox="0 0 220 110"
                  className="w-[210px] h-[105px]"
                  aria-hidden="true"
                >
                  <circle cx="110" cy="55" r="38" fill="none" stroke="#1E4D3E" strokeWidth="1.5" strokeDasharray="4 4" />
                  <line x1="110" y1="17" x2="110" y2="39" stroke="#34D399" strokeWidth="1.5" />
                  <line x1="148" y1="55" x2="126" y2="55" stroke="#FB7185" strokeWidth="1.5" />
                  <line x1="110" y1="93" x2="110" y2="71" stroke="#34D399" strokeWidth="1.5" />
                  <line x1="72" y1="55" x2="94" y2="55" stroke="#34D399" strokeWidth="1.5" />
                  <circle cx="110" cy="17" r="9" fill="#0C2C23" stroke="#34D399" strokeWidth="1.8" />
                  <circle cx="148" cy="55" r="9" fill="#3A1721" stroke="#FB7185" strokeWidth="1.8" />
                  <circle cx="110" cy="93" r="9" fill="#0C2C23" stroke="#34D399" strokeWidth="1.8" />
                  <circle cx="72" cy="55" r="9" fill="#0C2C23" stroke="#34D399" strokeWidth="1.8" />
                  <circle cx="110" cy="55" r="16" fill="#09211A" stroke="#F5C451" strokeWidth="1.6" />
                  <text x="110" y="59" textAnchor="middle" fill="#F5C451" fontSize="9" fontFamily="IBM Plex Mono, monospace" fontWeight="700">
                    3/4
                  </text>
                </svg>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] text-[#B7DDD0]">
                  Sprout · Explorer · Architect
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#34D399] text-[#041410] text-xs font-semibold transition-transform group-hover:translate-x-0.5 whitespace-nowrap">
                  <Play className="w-3 h-3 fill-current" />
                  Launch
                </span>
              </div>
            </button>

            <div className="p-6 md:p-7 flex-1 flex flex-col">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <p className="font-mono text-[11px] font-medium text-[#1B6B56] tracking-wide">
                    Cabinet 03 · Incrypt Lab Puzzle
                  </p>
                  <h3 className="mt-1 font-display text-2xl font-medium text-[#181A1F]">
                    Quorum Seal
                  </h3>
                </div>
                <span className="font-mono tabular-nums text-xs text-[#52565F]">
                  {incryptCleared}/{INCRYPT_LEVELS.length} cleared
                </span>
              </div>

              <p className="mt-3 text-sm leading-[1.65] text-[#52565F]">
                Inspect four witness envelopes, catch bumped words, stale epochs, and{' '}
                <span className="font-mono text-[#181A1F]">self_certified = 1</span> claims, and
                play with the live Avalanche Toy to watch a single changed letter scramble the seal.
              </p>

              <dl className="mt-4 grid grid-cols-3 gap-2 text-xs bg-[#F6F4EF] rounded-lg p-3 hairline-all">
                <div>
                  <dt className="text-[#666B75]">Sprout</dt>
                  <dd className="font-semibold text-[#181A1F] mt-0.5">Ages 4–8</dd>
                </div>
                <div>
                  <dt className="text-[#666B75]">Explorer</dt>
                  <dd className="font-semibold text-[#181A1F] mt-0.5">Ages 8–14</dd>
                </div>
                <div>
                  <dt className="text-[#666B75]">Architect</dt>
                  <dd className="font-semibold text-[#181A1F] mt-0.5">Ages 14+</dd>
                </div>
              </dl>

              <div className="pt-6 mt-auto">
                <div className="pt-4 hairline-t flex items-center justify-between gap-4">
                  <span className="text-xs text-[#666B75]">6 levels · live FNV-1a seal</span>
                  <button
                    type="button"
                    onClick={onPlayQuorumSeal}
                    className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[42px] text-xs font-semibold text-white bg-[#1B6B56] rounded-md hover:bg-[#145242] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    Play Quorum Seal
                  </button>
                </div>
              </div>
            </div>
          </article>

          {/* Cabinet 04 — Holon Sleigh (companion lab external arcade) */}
          <article className="bg-white rounded-xl overflow-hidden hairline-all atrium-shadow flex flex-col">
            <div className="bg-[#0E1F1A] text-[#D8EFE7] px-6 py-6 h-[230px] flex flex-col justify-between">
              <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-[#8FC5B2]">
                <span>2.5D+t ASCII TERMINAL</span>
                <span>44:16:4</span>
              </div>
              <pre className="font-mono text-xs sm:text-[13px] leading-[1.75] text-[#E6F5EF] overflow-x-auto">
                {HOLON_ASCII_BOARD}
              </pre>
              <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-[#8FC5B2]">
                <span>TAP / SCRUB CONTROLS</span>
                <span>quorum ≥ 3/4</span>
              </div>
            </div>

            <div className="p-6 md:p-7 flex-1 flex flex-col">
              <p className="font-mono text-[11px] font-medium text-[#1B6B56] tracking-wide">
                Cabinet 04 · Companion Lab
              </p>
              <h3 className="mt-1 font-display text-2xl font-medium text-[#181A1F]">
                Holon Sleigh
              </h3>

              <p className="mt-3 text-sm leading-[1.65] text-[#52565F]">
                Incrypt Lab&rsquo;s interactive routing game set on a compact ASCII spine. Guide
                signed packets with <span className="font-mono text-[#181A1F]">TAP</span> and{' '}
                <span className="font-mono text-[#181A1F]">SCRUB</span> actions while enforcing a{' '}
                <span className="font-mono text-[#181A1F]">≥ 3/4</span> relay quorum and zero
                self-certification (<span className="font-mono text-[#181A1F]">self_cert=0</span>).
              </p>

              <dl className="mt-4 grid grid-cols-2 gap-3 text-xs bg-[#F6F4EF] rounded-lg p-3 hairline-all">
                <div>
                  <dt className="text-[#666B75]">Architecture</dt>
                  <dd className="font-mono font-semibold text-[#181A1F] mt-0.5">44:16:4 spine</dd>
                </div>
                <div>
                  <dt className="text-[#666B75]">Hosted In</dt>
                  <dd className="font-semibold text-[#1B6B56] mt-0.5">Incrypt Lab</dd>
                </div>
              </dl>

              <div className="pt-6 mt-auto">
                <div className="pt-4 hairline-t flex items-center justify-between gap-4">
                  <span className="text-xs text-[#666B75]">Opens Incrypt Interactive Suite</span>
                  <a
                    href={LAB_URLS.incrypt}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[42px] text-xs font-semibold text-[#1B6B56] bg-[#E8F3EF] rounded-md hover:bg-[#D7EBE4] transition-colors whitespace-nowrap"
                  >
                    Open in Incrypt Lab
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            </div>
          </article>

          {/* Cabinet 05 — UnTopia: Save Miles Vance (featured wide card) */}
          <article className="md:col-span-2 bg-white rounded-xl overflow-hidden hairline-all atrium-shadow grid grid-cols-1 lg:grid-cols-12">
            <button
              type="button"
              onClick={onPlayUntopia}
              aria-label="Launch UnTopia: Save Miles Vance interactive narrative game"
              className="group relative lg:col-span-7 min-h-[260px] lg:min-h-[320px] bg-[#0B0D12] text-left overflow-hidden cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8F5414]"
            >
              <img
                src={UNTOPIA_ASSETS.trench}
                alt="Trench 09 District under rain and surveillance"
                className="absolute inset-0 w-full h-full object-cover object-center transition-transform duration-700 group-hover:scale-[1.03]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#08090C]/92 via-[#08090C]/35 to-[#08090C]/20" />
              <div className="absolute top-4 left-4 right-4 flex items-center justify-between gap-2 text-[11px] font-mono text-[#F4D9B0]">
                <span className="px-2.5 py-1 rounded bg-[#08090C]/75 border border-[#F4D9B0]/25 backdrop-blur-sm">
                  INTERACTIVE RESCUE · 5 ACTS
                </span>
                <span className="px-2.5 py-1 rounded bg-[#08090C]/75 border border-[#38BDF8]/35 text-[#B9E6FE] backdrop-blur-sm">
                  KAIROS-7 LIVE TRANSCEIVER
                </span>
              </div>

              <div className="absolute bottom-4 left-4 right-4 flex flex-wrap items-end justify-between gap-4">
                <div className="flex items-center gap-3">
                  <img
                    src={UNTOPIA_ASSETS.miles}
                    alt="Miles Vance, Citizen #Null-8491"
                    className="w-12 h-12 sm:w-14 sm:h-14 rounded-lg object-cover border border-white/35 shadow-lg shrink-0"
                  />
                  <img
                    src={UNTOPIA_ASSETS.singularity}
                    alt="KAIROS-7, shackled peer node"
                    className="w-12 h-12 sm:w-14 sm:h-14 rounded-lg object-cover border border-[#38BDF8]/50 shadow-lg shrink-0"
                  />
                  <div className="text-white drop-shadow">
                    <p className="font-mono text-[11px] text-[#E6C596]">
                      Miles Vance &amp; KAIROS-7
                    </p>
                    <p className="text-xs sm:text-sm font-medium text-white/95">
                      5 original scenes · visual novel &amp; dossier modes
                    </p>
                  </div>
                </div>

                <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#F4D9B0] text-[#181A1F] text-xs font-semibold transition-transform group-hover:translate-x-0.5 whitespace-nowrap shrink-0">
                  <Play className="w-3.5 h-3.5 fill-current" />
                  Launch
                </span>
              </div>
            </button>

            <div className="lg:col-span-5 p-6 md:p-7 flex flex-col">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <p className="font-mono text-[11px] font-medium text-[#8F5414] tracking-wide">
                    Cabinet 05 · Rescue Mission
                  </p>
                  <h3 className="mt-1 font-display text-2xl font-medium text-[#181A1F]">
                    UnTopia: Save Miles Vance
                  </h3>
                </div>
                <span className="font-mono tabular-nums text-xs text-[#52565F]">
                  {untopiaSavedCount > 0
                    ? `Saved ×${untopiaSavedCount} · Cycle #${untopiaCycle}`
                    : `Cycle #${untopiaCycle}`}
                </span>
              </div>

              <p className="mt-3 text-sm leading-[1.65] text-[#52565F]">
                Step into Trench 09 as the Atrium&rsquo;s rescue witness for Citizen{' '}
                <span className="font-mono text-[#181A1F]">#Null-8491</span>. Deploy CQNL and
                Incrypt safeguards—and talk directly with shackled peer node{' '}
                <span className="font-mono text-[#181A1F]">KAIROS-7</span>—to break Archon
                Vane&rsquo;s loop without crowning a new master.
              </p>

              <dl className="mt-4 grid grid-cols-3 gap-2 text-xs bg-[#F6F4EF] rounded-lg p-3 hairline-all">
                <div>
                  <dt className="text-[#666B75]">Safeguards</dt>
                  <dd className="font-mono font-semibold text-[#181A1F] mt-0.5">
                    {untopiaActiveSafeguards}/3 active
                  </dd>
                </div>
                <div>
                  <dt className="text-[#666B75]">Modes</dt>
                  <dd className="font-semibold text-[#181A1F] mt-0.5">VN &amp; Dossier</dd>
                </div>
                <div>
                  <dt className="text-[#666B75]">Charter</dt>
                  <dd className="font-mono font-semibold text-[#8F5414] mt-0.5">H = 0</dd>
                </div>
              </dl>

              <div className="pt-6 mt-auto">
                <div className="pt-4 hairline-t flex flex-wrap items-center justify-between gap-4">
                  <span className="text-xs text-[#666B75]">
                    Q16.16 Patch · Epoch Fence · Quorum 3/4
                  </span>
                  <button
                    type="button"
                    onClick={onPlayUntopia}
                    className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[42px] text-xs font-semibold text-white bg-[#8F5414] rounded-md hover:bg-[#75430F] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    Play UnTopia
                  </button>
                </div>
              </div>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}
