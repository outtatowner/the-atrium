import {
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Cpu,
  Play,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { BE100_GLYPH } from '../lib/be100Caretaker';
import {
  ATRIUM_ATOMIC_LANES,
  CHANNEL_META,
  CovalentCaretakerEngineState,
  GuideTarget,
  MAZUR_POWER_WORK,
  MAZUR_STAGE_NAMES,
  a01uLabel,
  q16ToHex,
  quadbitFoldAnd,
  quadbitFoldOr,
  quadbitGet,
  recommendNextAtriumStop,
} from '../lib/covalentCqnlEngine';
import type { LensId } from '../lib/labCatalog';

interface Be100FloatingCaretakerProps {
  visible: boolean;
  lens: LensId;
  engineState: CovalentCaretakerEngineState;
  onGuideNext: (target: GuideTarget) => void;
  onStepEngine: () => void;
  onToggleSpeech: () => void;
  onOpenConsole: () => void;
}

export function Be100FloatingCaretaker({
  visible,
  lens,
  engineState,
  onGuideNext,
  onStepEngine,
  onToggleSpeech,
  onOpenConsole,
}: Be100FloatingCaretakerProps) {
  const [expanded, setExpanded] = useState(false);

  // Stop speech cleanly if hidden or toggled off
  useEffect(() => {
    if ((!visible || !engineState.speechActive) && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }, [visible, engineState.speechActive]);

  if (!visible) return null;

  const rec = recommendNextAtriumStop(engineState, lens);
  const foldAnd = a01uLabel(quadbitFoldAnd(engineState.atomicWord, 12));
  const foldOr = a01uLabel(quadbitFoldOr(engineState.atomicWord, 12));
  const visitedCount = ATRIUM_ATOMIC_LANES.slice(0, 12).filter(
    (m) => quadbitGet(engineState.atomicWord, m.lane) === 1
  ).length;
  const isWork = engineState.mazur.powerMode === MAZUR_POWER_WORK;

  function handleSpeak() {
    onToggleSpeech();
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    if (!engineState.speechActive) {
      const line = `You are at ${engineState.currentZone}. Next I suggest: ${rec.label}. ${rec.reason}`;
      const utter = new SpeechSynthesisUtterance(line);
      utter.rate = 0.96;
      utter.pitch = 1.0;
      window.speechSynthesis.speak(utter);
    }
  }

  return (
    <aside
      aria-label="BE <> Interactive Caretaker"
      className="fixed bottom-16 right-5 z-[45] max-w-[calc(100vw-2.5rem)]"
    >
      {!expanded ? (
        <div className="flex items-center gap-1.5 rounded-lg bg-[#F8F6F1] border border-[#8A6820]/35 shadow-lg px-2.5 py-2 text-[#181A1F]">
          <button
            type="button"
            onClick={() => setExpanded(true)}
            className="flex items-center gap-2 text-left pr-1 cursor-pointer"
            aria-expanded={false}
            aria-label="Expand BE <> Caretaker guide"
          >
            <span className="w-7 h-7 rounded-md bg-[#181A1F] text-[#E6C97A] flex items-center justify-center shrink-0">
              <Cpu className="w-3.5 h-3.5" />
            </span>
            <span className="flex flex-col leading-tight">
              <span className="font-mono text-[11px] font-semibold tracking-wide text-[#181A1F] whitespace-nowrap">
                {BE100_GLYPH} · {isWork ? 'WORK' : 'IDLE'}
              </span>
              <span className="text-[10px] font-mono text-[#52565F] whitespace-nowrap tabular-nums">
                {visitedCount}/12 zones · (0|1|U) {foldOr}/{foldAnd}
              </span>
            </span>
            <ChevronUp className="w-3.5 h-3.5 text-[#52565F] ml-0.5 shrink-0" />
          </button>

          <div className="h-6 w-px bg-[#181A1F]/12 mx-0.5" />

          <button
            type="button"
            onClick={onOpenConsole}
            className="px-2.5 py-1.5 rounded-md bg-[#181A1F] hover:bg-[#2C303A] text-white text-[11px] font-medium whitespace-nowrap transition-colors cursor-pointer"
          >
            Console
          </button>
        </div>
      ) : (
        <div className="w-[336px] max-w-[calc(100vw-2rem)] rounded-xl bg-[#F8F6F1] border border-[#8A6820]/40 shadow-2xl overflow-hidden text-[#181A1F]">
          {/* Header */}
          <div className="px-4 py-3 bg-[#F2EFE8] border-b border-[#181A1F]/12 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-mono text-[11px] font-semibold text-[#8A6820] tracking-wide">
                  {BE100_GLYPH}
                </span>
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#181A1F] text-[#E6C97A]">
                  {isWork ? 'WORK' : 'IDLE'} · {MAZUR_STAGE_NAMES[engineState.mazur.stage]}
                </span>
              </div>
              <p className="mt-0.5 text-[11px] text-[#52565F] truncate">
                Zone: <span className="text-[#181A1F] font-medium">{engineState.currentZone}</span>
              </p>
            </div>
            <button
              type="button"
              onClick={() => setExpanded(false)}
              aria-label="Collapse BE <> Caretaker guide"
              className="p-1.5 rounded-md text-[#52565F] hover:text-[#181A1F] hover:bg-[#181A1F]/8 cursor-pointer"
            >
              <ChevronDown className="w-4 h-4" />
            </button>
          </div>

          {/* Body */}
          <div className="px-4 py-3.5 space-y-3">
            {/* Recommendation Card */}
            <div className="rounded-lg bg-white border border-[#181A1F]/12 p-3 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-mono uppercase tracking-[0.08em] text-[#1B4D89]">
                  Guide Me Next
                </span>
                <span className="text-[10px] font-mono text-[#52565F]">
                  {rec.badge}
                </span>
              </div>
              <p className="text-sm font-semibold text-[#181A1F] leading-snug">
                {rec.label}
              </p>
              <p className="text-xs leading-relaxed text-[#454A54]">
                {rec.reason}
              </p>
              <button
                type="button"
                onClick={() => {
                  onGuideNext(rec.target);
                  setExpanded(false);
                }}
                className="mt-1 w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md bg-[#1B4D89] hover:bg-[#163F71] text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                <span>Go there now</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Active Channels & Live Engine Strip */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[10px] font-mono text-[#52565F] tabular-nums">
                <span>TOM1 channels · {visitedCount}/12 zones</span>
                <span>hash {q16ToHex(engineState.stateHash, 8).slice(0, 8)}</span>
              </div>
              <div className="flex flex-wrap gap-1">
                {CHANNEL_META.map((ch) => {
                  const active = (engineState.persona.activeChannelMask & ch.mask) !== 0;
                  return (
                    <span
                      key={ch.short}
                      className={`px-1.5 py-0.5 text-[10px] font-mono rounded border ${
                        active
                          ? 'bg-[#EFF6F3] border-[#1B6B56]/35 text-[#1B6B56] font-semibold'
                          : 'bg-[#F2EFE8] border-[#181A1F]/10 text-[#6B707B]'
                      }`}
                    >
                      {ch.short}
                    </span>
                  );
                })}
              </div>
              <p className="text-[11px] text-[#52565F] truncate">
                {engineState.lastEventLabel}
              </p>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-2 pt-1 border-t border-[#181A1F]/10">
              <button
                type="button"
                onClick={onStepEngine}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-[#181A1F]/18 bg-white hover:bg-[#F2EFE8] text-[11px] font-medium text-[#181A1F] cursor-pointer"
              >
                <Play className="w-3 h-3" />
                <span>Step</span>
              </button>
              <button
                type="button"
                onClick={handleSpeak}
                aria-label={engineState.speechActive ? 'Mute caretaker speech' : 'Speak current guidance'}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border text-[11px] font-medium cursor-pointer ${
                  engineState.speechActive
                    ? 'border-[#1B6B56]/40 bg-[#EFF6F3] text-[#1B6B56]'
                    : 'border-[#181A1F]/18 bg-white hover:bg-[#F2EFE8] text-[#181A1F]'
                }`}
              >
                {engineState.speechActive ? (
                  <Volume2 className="w-3 h-3" />
                ) : (
                  <VolumeX className="w-3 h-3" />
                )}
                <span>{engineState.speechActive ? 'Speaking' : 'Speak'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setExpanded(false);
                  onOpenConsole();
                }}
                className="ml-auto px-3 py-1.5 rounded-md bg-[#181A1F] hover:bg-[#2C303A] text-white text-[11px] font-semibold cursor-pointer"
              >
                Open Console
              </button>
            </div>
          </div>
        </div>
      )}
    </aside>
  );
}
