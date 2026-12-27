import {
  ArrowLeft,
  ArrowRight,
  Check,
  HelpCircle,
  Play,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { isMuted, playChime, playCompletionChord, playMismatch, setMuted } from '../../game/audio';
import {
  CQNL_LEVELS,
  CqnlSaveState,
  evaluateSignalRun,
  loadCqnlSave,
  OpcodeTile,
  persistCqnlSave,
  TierId,
} from '../../game/cqnlPuzzle';

interface SignalGateModalProps {
  open: boolean;
  onClose: () => void;
}

const TIER_TABS: { id: TierId; label: string; ages: string }[] = [
  { id: 'sprout', label: 'Sprout', ages: '4–8' },
  { id: 'explorer', label: 'Explorer', ages: '8–14' },
  { id: 'architect', label: 'Architect', ages: '14+' },
];

export function SignalGateModal({ open, onClose }: SignalGateModalProps) {
  const [save, setSave] = useState<CqnlSaveState>(() => loadCqnlSave());
  const [activeIndex, setActiveIndex] = useState(0);
  const [placed, setPlaced] = useState<(OpcodeTile | null)[]>(() =>
    Array(CQNL_LEVELS[0].slots).fill(null)
  );
  const [epochDecisions, setEpochDecisions] = useState<Record<string, 'accept' | 'block'>>({});
  const [showHint, setShowHint] = useState(false);
  const [pulseIndex, setPulseIndex] = useState<number | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [muted, setMutedState] = useState<boolean>(() => isMuted());

  const level = CQNL_LEVELS[activeIndex] ?? CQNL_LEVELS[0];

  const evaluation = useMemo(
    () => evaluateSignalRun(level, placed, epochDecisions),
    [level, placed, epochDecisions]
  );

  useEffect(() => {
    persistCqnlSave(save);
  }, [save]);

  // Body scroll lock & Escape handler while open
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT')) return;
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  const loadLevel = useCallback((idx: number) => {
    const next = CQNL_LEVELS[idx] ?? CQNL_LEVELS[0];
    setActiveIndex(idx);
    setPlaced(Array(next.slots).fill(null));
    setEpochDecisions({});
    setShowHint(false);
    setPulseIndex(null);
    setSubmitted(false);
  }, []);

  const jumpToTier = useCallback(
    (tier: TierId) => {
      const idx = CQNL_LEVELS.findIndex((l) => l.tier === tier);
      if (idx >= 0) loadLevel(idx);
    },
    [loadLevel]
  );

  const usedTileIds = useMemo(
    () => new Set(placed.filter((t): t is OpcodeTile => t !== null).map((t) => t.id)),
    [placed]
  );

  const handlePlaceTile = (tile: OpcodeTile) => {
    if (usedTileIds.has(tile.id)) return;
    const emptyIdx = placed.findIndex((slot) => slot === null);
    if (emptyIdx === -1) return;
    const next = [...placed];
    next[emptyIdx] = tile;
    setPlaced(next);
    setSubmitted(false);
    playChime(330 + emptyIdx * 66, 0);
  };

  const handleRemoveSlot = (slotIdx: number) => {
    if (!placed[slotIdx]) return;
    const next = [...placed];
    next[slotIdx] = null;
    setPlaced(next);
    setSubmitted(false);
    playChime(240, 0);
  };

  const handleReset = () => {
    setPlaced(Array(level.slots).fill(null));
    setEpochDecisions({});
    setPulseIndex(null);
    setSubmitted(false);
  };

  const handleRun = () => {
    setSubmitted(true);
    setSave((prev) => ({ ...prev, totalRuns: prev.totalRuns + 1 }));

    // Gentle stepping pulse across slots
    let step = 0;
    setPulseIndex(0);
    const interval = window.setInterval(() => {
      step++;
      if (step < level.slots) {
        setPulseIndex(step);
        playChime(320 + step * 70, step);
      } else {
        window.clearInterval(interval);
        setPulseIndex(null);
        if (evaluation.won) {
          playCompletionChord([264, 330, 396, 528]);
          setSave((prev) => ({
            ...prev,
            completedIds: { ...prev.completedIds, [level.id]: true },
            bestMovesByLevel: {
              ...prev.bestMovesByLevel,
              [level.id]: level.slots,
            },
          }));
        } else {
          playMismatch();
        }
      }
    }, 180);
  };

  const handleToggleMute = () => {
    setMutedState((prev) => {
      const next = !prev;
      setMuted(next);
      return next;
    });
  };

  if (!open) return null;

  const completedCount = Object.keys(save.completedIds).length;
  const isCompleted = Boolean(save.completedIds[level.id]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Signal Gate — CQNL Logic & Epoch Puzzle"
      className="fixed inset-0 z-50 h-[100dvh] w-[100dvw] flex flex-col bg-[#06101E] text-[#EEF3FA] font-sans overflow-hidden"
    >
      {/* Top Bar */}
      <header className="bg-[#081526] border-b border-[#1A2D47] px-3 sm:px-5 h-14 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <button
            type="button"
            onClick={onClose}
            aria-label="Back to Atrium"
            className="h-8 px-2.5 rounded-md bg-[#0E2038] hover:bg-[#163052] border border-[#243E61] text-[#DCE7F5] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Atrium</span>
          </button>
          <span className="font-display text-base font-medium text-white whitespace-nowrap truncate">
            Signal Gate
          </span>
          <span className="hidden md:inline font-mono text-[11px] text-[#7FB5EC]">
            CQNL Lab · {completedCount}/{CQNL_LEVELS.length} cleared
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <div className="hidden sm:flex items-center gap-0.5 p-0.5 rounded-lg bg-[#050C17] border border-[#1A2D47]">
            {TIER_TABS.map((tab) => {
              const active = level.tier === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => jumpToTier(tab.id)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    active ? 'bg-[#1B4D89] text-white' : 'text-[#8FA8C8] hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={handleToggleMute}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            className="w-8 h-8 rounded-md bg-[#0E2038] hover:bg-[#163052] border border-[#243E61] flex items-center justify-center text-[#DCE7F5] cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Scrollable Stage */}
      <main className="flex-1 overflow-y-auto px-4 sm:px-6 py-6 sm:py-8">
        <div className="mx-auto max-w-[980px] space-y-6">
          {/* Level Selector Row */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {CQNL_LEVELS.map((l, idx) => {
              const active = idx === activeIndex;
              const done = Boolean(save.completedIds[l.id]);
              return (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => loadLevel(idx)}
                  className={`px-3 py-1.5 rounded-md text-xs font-mono tabular-nums inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 whitespace-nowrap border ${
                    active
                      ? 'bg-[#1B4D89] border-[#38BDF8]/60 text-white'
                      : done
                        ? 'bg-[#0C2621] border-[#34D399]/35 text-[#8EE6C2]'
                        : 'bg-[#0A1A2E] border-[#1A2D47] text-[#90A8C8] hover:text-white'
                  }`}
                >
                  <span>{idx + 1}</span>
                  <span className="hidden md:inline font-sans">{l.tierLabel}</span>
                  {done && <Check className="w-3 h-3" />}
                </button>
              );
            })}
          </div>

          {/* Level Header */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#1A2D47] pb-5">
            <div>
              <p className="font-mono text-[11px] text-[#7FB5EC] tracking-wide">
                Level {activeIndex + 1} · {level.tierLabel} ({level.ageHint})
                {level.ban3Enabled ? ` · BAN3 ±${level.railLimit} Safety Rail ON` : ''}
              </p>
              <h1 className="mt-1 font-display text-2xl sm:text-3xl font-medium text-white">
                {level.title}
              </h1>
              <p className="mt-2 text-sm text-[#B4C7E0] max-w-[60ch] leading-[1.6]">
                {level.prompt}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowHint((h) => !h)}
              className="self-start sm:self-auto inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#0E2038] hover:bg-[#163052] border border-[#243E61] text-xs font-medium text-[#DCE7F5] cursor-pointer whitespace-nowrap"
            >
              <HelpCircle className="w-3.5 h-3.5" />
              {showHint ? 'Hide Hint' : 'Hint'}
            </button>
          </div>

          {showHint && (
            <div className="p-4 rounded-lg bg-[#0D213B] border border-[#2E5E96] text-xs sm:text-sm text-[#DCE9F9] leading-[1.6]">
              {level.solutionHint}
            </div>
          )}

          {/* Stepping-Stone Pipeline */}
          <section
            aria-label="Signal stepping stones"
            className="rounded-xl bg-[#09182C] border border-[#1B3150] p-5 sm:p-7"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
              <span className="font-mono text-xs text-[#8FA8C8]">
                t0 → t{level.slots} · Click any placed gate to remove it
              </span>
              <div className="flex items-center gap-3 font-mono tabular-nums text-xs">
                <span className="text-[#8FA8C8]">
                  Current:{' '}
                  <strong className="text-white text-sm">{evaluation.finalValue}</strong>
                </span>
                <span className="text-[#4B6587]">/</span>
                <span className="text-[#F5C451]">
                  Target: <strong className="text-sm">{level.targetValue}</strong>
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4">
              {/* Start node */}
              <div className="min-w-[84px] rounded-lg bg-[#0F2440] border border-[#2B4B75] px-4 py-3 text-center">
                <p className="font-mono text-[10px] text-[#8FA8C8]">START t0</p>
                <p className="mt-1 font-mono tabular-nums text-2xl font-bold text-white">
                  {level.startValue}
                </p>
              </div>

              {evaluation.steps.map((step, i) => {
                const activePulse = pulseIndex === i;
                return (
                  <div key={step.slotIndex} className="flex items-center gap-3 sm:gap-4">
                    <ArrowRight
                      className={`w-4 h-4 shrink-0 ${
                        activePulse ? 'text-[#38BDF8]' : 'text-[#3B5980]'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => handleRemoveSlot(i)}
                      aria-label={
                        step.tile
                          ? `Gate ${i + 1}: ${step.tile.label}, click to remove`
                          : `Gate ${i + 1}: empty`
                      }
                      className={`min-w-[116px] rounded-lg px-4 py-3 text-center transition-all cursor-pointer border ${
                        activePulse
                          ? 'bg-[#173A63] border-[#38BDF8] shadow-[0_0_0_2px_rgba(56,189,248,0.35)]'
                          : step.status === 'clamp'
                            ? 'bg-[#2A200C] border-[#F5C451]/70 text-[#FDE68A]'
                            : step.tile
                              ? 'bg-[#0D2A42] border-[#38BDF8]/60 hover:border-white'
                              : 'bg-[#06101E] border-dashed border-[#2C476B] text-[#6B86AA]'
                      }`}
                    >
                      <p className="font-mono text-[10px] text-[#8FA8C8]">
                        GATE t{i + 1}
                      </p>
                      <p className="mt-1 font-mono text-sm font-semibold text-white">
                        {step.tile ? step.tile.label : 'Empty'}
                      </p>
                      <p className="mt-1 font-mono tabular-nums text-[11px] text-[#9BC4F0]">
                        {step.tile
                          ? step.clamped
                            ? `→ ${step.after} (clamped)`
                            : `→ ${step.after}`
                          : `= ${step.after}`}
                      </p>
                    </button>
                  </div>
                );
              })}

              <ArrowRight className="w-4 h-4 text-[#3B5980] shrink-0" />

              {/* Target node */}
              <div
                className={`min-w-[92px] rounded-lg px-4 py-3 text-center border transition-colors ${
                  evaluation.targetMatched && evaluation.allSlotsFilled
                    ? 'bg-[#0B2E24] border-[#34D399]'
                    : 'bg-[#1B1810] border-[#F5C451]/60'
                }`}
              >
                <p className="font-mono text-[10px] text-[#D7C48B]">TARGET</p>
                <p className="mt-1 font-mono tabular-nums text-2xl font-bold text-[#F5C451]">
                  {level.targetValue}
                </p>
              </div>
            </div>

            {/* Tile Tray */}
            <div className="mt-7 pt-6 border-t border-[#1A2D47]">
              <p className="font-mono text-[11px] text-[#8FA8C8] mb-3">
                4-bit Opcode Tiles (click to place in the next open gate)
              </p>
              <div className="flex flex-wrap gap-2.5">
                {level.palette.map((tile) => {
                  const used = usedTileIds.has(tile.id);
                  return (
                    <button
                      key={tile.id}
                      type="button"
                      disabled={used}
                      onClick={() => handlePlaceTile(tile)}
                      className={`px-4 py-2.5 rounded-lg border text-left transition-colors ${
                        used
                          ? 'bg-[#06101E] border-[#152438] text-[#455B78] cursor-not-allowed opacity-55'
                          : 'bg-[#102642] border-[#2A4C78] hover:border-[#38BDF8] hover:bg-[#163459] text-white cursor-pointer'
                      }`}
                    >
                      <span className="block font-mono text-sm font-semibold">{tile.label}</span>
                      <span className="block text-[11px] text-[#98B4D4] mt-0.5">{tile.hint}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Optional Epoch Fence Screening */}
          {level.incomingEpochs.length > 0 && (
            <section
              aria-label="Epoch gate ticket check"
              className="rounded-xl bg-[#09182C] border border-[#1B3150] p-5 sm:p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <h2 className="font-display text-lg font-medium text-white">
                  Epoch Gatekeeper
                </h2>
                <span className="font-mono text-xs text-[#7FB5EC]">
                  Current watermark: #{level.watermark} · Accept only &gt; #{level.watermark}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {level.incomingEpochs.map((inc) => {
                  const decision = epochDecisions[inc.id];
                  return (
                    <div
                      key={inc.id}
                      className="rounded-lg bg-[#06101E] border border-[#1E3554] p-4 flex items-center justify-between gap-4"
                    >
                      <div>
                        <p className="font-mono text-sm font-semibold text-white">{inc.label}</p>
                        <p className="text-[11px] text-[#8FA8C8] mt-0.5">
                          Compare #{inc.ticket} vs watermark #{level.watermark}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          aria-pressed={decision === 'accept'}
                          onClick={() => {
                            setEpochDecisions((prev) => ({ ...prev, [inc.id]: 'accept' }));
                            setSubmitted(false);
                          }}
                          className={`px-3 py-1.5 rounded-md text-xs font-semibold border cursor-pointer ${
                            decision === 'accept'
                              ? 'bg-[#0E3A2E] border-[#34D399] text-[#A7F3D0]'
                              : 'bg-[#0B1C33] border-[#213B5E] text-[#A6BCD6] hover:text-white'
                          }`}
                        >
                          Accept
                        </button>
                        <button
                          type="button"
                          aria-pressed={decision === 'block'}
                          onClick={() => {
                            setEpochDecisions((prev) => ({ ...prev, [inc.id]: 'block' }));
                            setSubmitted(false);
                          }}
                          className={`px-3 py-1.5 rounded-md text-xs font-semibold border cursor-pointer ${
                            decision === 'block'
                              ? 'bg-[#3D1521] border-[#FB7185] text-[#FECDD3]'
                              : 'bg-[#0B1C33] border-[#213B5E] text-[#A6BCD6] hover:text-white'
                          }`}
                        >
                          Block
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Feedback + Action Bar */}
          <div
            role="status"
            aria-live="polite"
            className={`rounded-xl p-4 sm:p-5 border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
              submitted && evaluation.won
                ? 'bg-[#0A2B22] border-[#34D399]/70 text-[#D1FAE5]'
                : submitted && !evaluation.won
                  ? 'bg-[#2E141C] border-[#FB7185]/60 text-[#FFE4E6]'
                  : 'bg-[#09182C] border-[#1B3150] text-[#CBD8E8]'
            }`}
          >
            <div className="flex items-start gap-3">
              {submitted && evaluation.won ? (
                <ShieldCheck className="w-5 h-5 text-[#34D399] shrink-0 mt-0.5" />
              ) : submitted ? (
                <ShieldAlert className="w-5 h-5 text-[#FB7185] shrink-0 mt-0.5" />
              ) : null}
              <p className="text-sm leading-[1.55]">
                {submitted ? evaluation.feedback : isCompleted ? 'Level cleared! Replay anytime or try the next stepping-stone puzzle.' : evaluation.feedback}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleReset}
                className="h-10 px-3.5 rounded-md bg-[#0E2038] hover:bg-[#163052] border border-[#243E61] text-xs font-medium text-[#DCE7F5] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset
              </button>

              {submitted && evaluation.won && activeIndex < CQNL_LEVELS.length - 1 ? (
                <button
                  type="button"
                  onClick={() => loadLevel(activeIndex + 1)}
                  className="h-10 px-5 rounded-md bg-[#34D399] hover:bg-[#4EE3AC] text-[#041410] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  Next Level
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleRun}
                  className="h-10 px-5 rounded-md bg-[#38BDF8] hover:bg-[#5CCBFA] text-[#041222] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  Run Signal
                </button>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
