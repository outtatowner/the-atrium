import {
  ArrowLeft,
  ArrowRight,
  Check,
  HelpCircle,
  Lock,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { isMuted, playChime, playCompletionChord, playMismatch, setMuted } from '../../game/audio';
import { TierId } from '../../game/cqnlPuzzle';
import {
  computeEnvelopeSeal,
  evaluateQuorumLevel,
  INCRYPT_LEVELS,
  IncryptSaveState,
  loadIncryptSave,
  persistIncryptSave,
} from '../../game/incryptPuzzle';

interface QuorumSealModalProps {
  open: boolean;
  onClose: () => void;
}

const TIER_TABS: { id: TierId; label: string }[] = [
  { id: 'sprout', label: 'Sprout' },
  { id: 'explorer', label: 'Explorer' },
  { id: 'architect', label: 'Architect' },
];

export function QuorumSealModal({ open, onClose }: QuorumSealModalProps) {
  const [save, setSave] = useState<IncryptSaveState>(() => loadIncryptSave());
  const [activeIndex, setActiveIndex] = useState(0);
  const [decisions, setDecisions] = useState<Record<string, 'accept' | 'reject'>>({});
  const [submitted, setSubmitted] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [toySymbols, setToySymbols] = useState<string[]>([...INCRYPT_LEVELS[0].canonicalSymbols]);
  const [muted, setMutedState] = useState<boolean>(() => isMuted());

  const level = INCRYPT_LEVELS[activeIndex] ?? INCRYPT_LEVELS[0];

  const evaluation = useMemo(
    () => evaluateQuorumLevel(level, decisions),
    [level, decisions]
  );

  const toySeal = useMemo(
    () => computeEnvelopeSeal(toySymbols, level.expectedEpoch),
    [toySymbols, level.expectedEpoch]
  );
  const toyMatchesCanonical = toySeal === evaluation.expectedSeal;

  useEffect(() => {
    persistIncryptSave(save);
  }, [save]);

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
    const next = INCRYPT_LEVELS[idx] ?? INCRYPT_LEVELS[0];
    setActiveIndex(idx);
    setDecisions({});
    setSubmitted(false);
    setShowHint(false);
    setToySymbols([...next.canonicalSymbols]);
  }, []);

  const jumpToTier = useCallback(
    (tier: TierId) => {
      const idx = INCRYPT_LEVELS.findIndex((l) => l.tier === tier);
      if (idx >= 0) loadLevel(idx);
    },
    [loadLevel]
  );

  const handleSetDecision = (relayId: string, verdict: 'accept' | 'reject') => {
    setDecisions((prev) => ({ ...prev, [relayId]: verdict }));
    setSubmitted(false);
    playChime(verdict === 'accept' ? 440 : 280, 0);
  };

  const handleCycleToySymbol = (slotIdx: number) => {
    const palette = level.symbolPalette;
    const cur = toySymbols[slotIdx];
    const nextIdx = (palette.indexOf(cur) + 1) % palette.length;
    const next = [...toySymbols];
    next[slotIdx] = palette[nextIdx];
    setToySymbols(next);
    playChime(320 + nextIdx * 45, 0);
  };

  const handleVerify = () => {
    setSubmitted(true);
    if (evaluation.won) {
      playCompletionChord([293.66, 369.99, 440, 587.33]);
      setSave((prev) => ({
        completedIds: { ...prev.completedIds, [level.id]: true },
        totalVerified: prev.totalVerified + 1,
      }));
    } else {
      playMismatch();
    }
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
  const trustedCount = Object.values(decisions).filter((d) => d === 'accept').length;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Quorum Seal — Incrypt Trust & Tamper Puzzle"
      className="fixed inset-0 z-50 h-[100dvh] w-[100dvw] flex flex-col bg-[#061410] text-[#ECF7F3] font-sans overflow-hidden"
    >
      {/* Top Bar */}
      <header className="bg-[#081C17] border-b border-[#193B31] px-3 sm:px-5 h-14 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <button
            type="button"
            onClick={onClose}
            aria-label="Back to Atrium"
            className="h-8 px-2.5 rounded-md bg-[#0E2B23] hover:bg-[#154034] border border-[#225244] text-[#D8EFE7] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Atrium</span>
          </button>
          <span className="font-display text-base font-medium text-white whitespace-nowrap truncate">
            Quorum Seal
          </span>
          <span className="hidden md:inline font-mono text-[11px] text-[#7DD5B8]">
            Incrypt Lab · {completedCount}/{INCRYPT_LEVELS.length} cleared
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <div className="hidden sm:flex items-center gap-0.5 p-0.5 rounded-lg bg-[#040E0B] border border-[#193B31]">
            {TIER_TABS.map((tab) => {
              const active = level.tier === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => jumpToTier(tab.id)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    active ? 'bg-[#1B6B56] text-white' : 'text-[#89BAA9] hover:text-white'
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
            className="w-8 h-8 rounded-md bg-[#0E2B23] hover:bg-[#154034] border border-[#225244] flex items-center justify-center text-[#D8EFE7] cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Main Stage */}
      <main className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 sm:py-5">
        <div className="mx-auto max-w-[1000px] space-y-4">
          {/* Level Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {INCRYPT_LEVELS.map((l, idx) => {
              const active = idx === activeIndex;
              const done = Boolean(save.completedIds[l.id]);
              return (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => loadLevel(idx)}
                  className={`px-3 py-1 rounded-md text-xs font-mono tabular-nums inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 whitespace-nowrap border ${
                    active
                      ? 'bg-[#1B6B56] border-[#34D399]/60 text-white'
                      : done
                        ? 'bg-[#0C2E24] border-[#34D399]/35 text-[#8EE6C2]'
                        : 'bg-[#09201A] border-[#193B31] text-[#89BAA9] hover:text-white'
                  }`}
                >
                  <span>{idx + 1}</span>
                  <span className="hidden md:inline font-sans">{l.tierLabel}</span>
                  {done && <Check className="w-3 h-3" />}
                </button>
              );
            })}
          </div>

          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-[#193B31] pb-4">
            <div>
              <p className="font-mono text-[11px] text-[#7DD5B8] tracking-wide">
                Level {activeIndex + 1} · {level.tierLabel} ({level.ageHint}) · Quorum ≥ {level.minQuorum}/4
              </p>
              <h1 className="mt-1 font-display text-2xl sm:text-[1.75rem] leading-tight font-medium text-white">
                {level.title}
              </h1>
              <p className="mt-1.5 text-sm text-[#B7DDD0] max-w-[62ch] leading-[1.55]">
                {level.prompt}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowHint((h) => !h)}
              className="self-start sm:self-auto inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#0E2B23] hover:bg-[#154034] border border-[#225244] text-xs font-medium text-[#D8EFE7] cursor-pointer whitespace-nowrap"
            >
              <HelpCircle className="w-3.5 h-3.5" />
              {showHint ? 'Hide Hint' : 'Hint'}
            </button>
          </div>

          {showHint && (
            <div className="p-3.5 rounded-lg bg-[#0C2B22] border border-[#2C7A63] text-xs sm:text-sm text-[#D8F3EA] leading-[1.55]">
              {level.hint}
            </div>
          )}

          {/* Canonical Expected Seal Strip + Quorum Gauge */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-stretch">
            <div className="md:col-span-8 rounded-xl bg-[#09211A] border border-[#245747] p-4 flex flex-col justify-between gap-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-[11px] text-[#F5C451] tracking-wide">
                  Expected Canonical Message · Epoch #{level.expectedEpoch}
                </span>
                <span className="font-mono text-[11px] text-[#7DD5B8]">
                  self_certified = 0 required
                </span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  {level.canonicalSymbols.map((sym, i) => (
                    <span
                      key={i}
                      className="px-2.5 py-1 rounded-md bg-[#0D2E25] border border-[#2A6351] font-mono text-sm font-semibold text-white"
                    >
                      {sym}
                    </span>
                  ))}
                </div>
                <div className="text-right">
                  <span className="block font-mono text-[10px] text-[#89BAA9]">TARGET SEAL</span>
                  <span className="font-mono text-base font-bold text-[#F5C451]">
                    {evaluation.expectedSeal}
                  </span>
                </div>
              </div>
            </div>

            <div className="md:col-span-4 rounded-xl bg-[#09211A] border border-[#1E473B] p-4 flex flex-col items-center justify-center text-center">
              <span className="font-mono text-[10px] text-[#89BAA9] tracking-wide">
                TRUSTED WITNESSES
              </span>
              <p className="mt-0.5 font-mono tabular-nums text-2xl font-bold text-white">
                {trustedCount} / 4
              </p>
              <span
                className={`mt-0.5 text-xs font-medium ${
                  trustedCount >= level.minQuorum ? 'text-[#34D399]' : 'text-[#F5C451]'
                }`}
              >
                {trustedCount >= level.minQuorum ? 'Quorum reached' : `Need ${level.minQuorum}/4 to deliver`}
              </span>
            </div>
          </div>

          {/* 4-Node Witness Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {level.relays.map((relay) => {
              const seal = evaluation.relaySeals[relay.id];
              const v = evaluation.verdicts[relay.id];
              const choice = decisions[relay.id];
              const sealDiffers = seal !== evaluation.expectedSeal;

              return (
                <article
                  key={relay.id}
                  className={`rounded-xl p-4 border transition-colors ${
                    choice === 'accept'
                      ? 'bg-[#0C2C23] border-[#34D399]/70'
                      : choice === 'reject'
                        ? 'bg-[#28141A] border-[#FB7185]/65'
                        : 'bg-[#081C17] border-[#1A3F34]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="font-display text-lg leading-tight font-medium text-white">
                        {relay.label} Witness
                      </h2>
                      <p className="font-mono text-[11px] text-[#89BAA9] mt-0.5 tabular-nums">
                        Epoch #{relay.epoch} · self_certified = {relay.selfCertified ? '1' : '0'}
                      </p>
                    </div>
                    <span
                      className={`font-mono text-xs font-semibold ${
                        relay.selfCertified || sealDiffers ? 'text-[#F5C451]' : 'text-[#7DD5B8]'
                      }`}
                    >
                      {seal}
                    </span>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-2">
                    {relay.symbols.map((sym, i) => {
                      const differs = sym !== level.canonicalSymbols[i];
                      return (
                        <span
                          key={i}
                          className={`px-2.5 py-1 rounded-md font-mono text-xs font-semibold border ${
                            differs
                              ? 'bg-[#3A1721] border-[#FB7185]/60 text-[#FECDD3]'
                              : 'bg-[#04100C] border-[#1B4035] text-[#D8F3EA]'
                          }`}
                        >
                          {sym}
                        </span>
                      );
                    })}
                  </div>

                  <div className="mt-3 pt-3 border-t border-[#18382F] flex items-center justify-between gap-3">
                    <span className="text-[11px] text-[#89BAA9]">
                      {submitted ? (v.correct ? 'Verdict verified' : relay.note) : 'Compare seal & flags'}
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        aria-pressed={choice === 'accept'}
                        onClick={() => handleSetDecision(relay.id, 'accept')}
                        className={`px-3 py-1.5 rounded-md text-xs font-semibold border cursor-pointer ${
                          choice === 'accept'
                            ? 'bg-[#155E4B] border-[#34D399] text-white'
                            : 'bg-[#0B221B] border-[#214C3F] text-[#A9D5C6] hover:text-white'
                        }`}
                      >
                        Trust
                      </button>
                      <button
                        type="button"
                        aria-pressed={choice === 'reject'}
                        onClick={() => handleSetDecision(relay.id, 'reject')}
                        className={`px-3 py-1.5 rounded-md text-xs font-semibold border cursor-pointer ${
                          choice === 'reject'
                            ? 'bg-[#4C1A26] border-[#FB7185] text-[#FFE4E6]'
                            : 'bg-[#0B221B] border-[#214C3F] text-[#A9D5C6] hover:text-white'
                        }`}
                      >
                        Block
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Status & Action Footer */}
          <div
            role="status"
            aria-live="polite"
            className={`rounded-xl px-4 py-3.5 sm:px-5 border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
              submitted && evaluation.won
                ? 'bg-[#0C2F25] border-[#34D399]/70 text-[#D1FAE5]'
                : submitted && !evaluation.won
                  ? 'bg-[#2C141B] border-[#FB7185]/60 text-[#FFE4E6]'
                  : 'bg-[#081C17] border-[#1A3F34] text-[#C8E4DA]'
            }`}
          >
            <div className="flex items-start gap-3">
              {submitted && evaluation.won ? (
                <ShieldCheck className="w-5 h-5 text-[#34D399] shrink-0 mt-0.5" />
              ) : submitted ? (
                <ShieldAlert className="w-5 h-5 text-[#FB7185] shrink-0 mt-0.5" />
              ) : (
                <Lock className="w-5 h-5 text-[#7DD5B8] shrink-0 mt-0.5" />
              )}
              <p className="text-sm leading-[1.5]">
                {evaluation.feedback}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setDecisions({});
                  setSubmitted(false);
                }}
                className="h-9 px-3.5 rounded-md bg-[#0E2B23] hover:bg-[#154034] border border-[#225244] text-xs font-medium text-[#D8EFE7] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset
              </button>

              {submitted && evaluation.won && activeIndex < INCRYPT_LEVELS.length - 1 ? (
                <button
                  type="button"
                  onClick={() => loadLevel(activeIndex + 1)}
                  className="h-9 px-5 rounded-md bg-[#34D399] hover:bg-[#4EE3AC] text-[#041410] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  Next Level
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleVerify}
                  className="h-9 px-5 rounded-md bg-[#34D399] hover:bg-[#4EE3AC] text-[#041410] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Lock className="w-3.5 h-3.5" />
                  Lock Seal
                </button>
              )}
            </div>
          </div>

          {/* Interactive Avalanche Sandbox Toy */}
          <section
            aria-label="Try tampering sandbox"
            className="rounded-xl bg-[#071914] border border-[#1B4035] px-4 py-3.5 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="flex flex-wrap items-center gap-3">
              <p className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#7DD5B8]">
                <Sparkles className="w-3.5 h-3.5" />
                Avalanche Toy · Click a word to swap:
              </p>
              <div className="flex flex-wrap gap-2">
                {toySymbols.map((sym, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => handleCycleToySymbol(i)}
                    className="px-2.5 py-1 rounded-md bg-[#0E2B23] hover:bg-[#164236] border border-[#2B6654] font-mono text-xs font-semibold text-white cursor-pointer"
                  >
                    {sym}
                  </button>
                ))}
              </div>
            </div>
            <div className="sm:text-right flex sm:flex-col items-baseline sm:items-end gap-2 sm:gap-0">
              <span className="font-mono text-[10px] text-[#89BAA9] uppercase tracking-wide">Live Seal</span>
              <span
                className={`font-mono text-sm font-bold ${
                  toyMatchesCanonical ? 'text-[#34D399]' : 'text-[#FB7185]'
                }`}
              >
                {toySeal}
              </span>
              <span className="text-[11px] text-[#89BAA9]">
                {toyMatchesCanonical ? 'Matches expected' : 'Changed!'}
              </span>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
