import { ArrowRight, RotateCcw, X } from 'lucide-react';
import { formatTime } from '../../game/rules';

interface CompletionModalProps {
  open: boolean;
  puzzleName: string;
  nextPuzzleName: string;
  score: number;
  elapsedSec: number;
  accuracy: number;
  onNextPuzzle: () => void;
  onReplay: () => void;
  onClose: () => void;
}

export function CompletionModal({
  open,
  puzzleName,
  nextPuzzleName,
  score,
  elapsedSec,
  accuracy,
  onNextPuzzle,
  onReplay,
  onClose,
}: CompletionModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-[#04060a]/60"
      role="dialog"
      aria-modal="true"
      aria-label="Puzzle complete"
    >
      <div className="relative w-full max-w-sm rounded-2xl bg-[#0b101a]/95 border border-[#243045] shadow-[0_24px_70px_rgba(0,0,0,0.75)] p-6 text-center">
        <button
          type="button"
          aria-label="Inspect finished manifold"
          onClick={onClose}
          className="absolute top-3.5 right-3.5 w-7 h-7 rounded-md flex items-center justify-center text-[#7c8aa1] hover:text-[#eef2f6] hover:bg-[#161e2e] cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
        <p className="text-xs font-medium text-[#00FF41] mb-1">Manifold aligned</p>
        <h2 className="font-display text-xl font-medium tracking-tight text-[#f8fafc] mb-5">
          {puzzleName}
        </h2>

        <div className="grid grid-cols-3 gap-3 py-4 mb-6 border-y border-[#1a2232]">
          <div>
            <div className="font-mono tabular-nums text-lg font-bold text-[#f8fafc]">
              {Math.round(score)}
            </div>
            <div className="text-[11px] text-[#7c8aa1] mt-0.5">Score</div>
          </div>
          <div>
            <div className="font-mono tabular-nums text-lg font-bold text-[#f8fafc]">
              {formatTime(elapsedSec)}
            </div>
            <div className="text-[11px] text-[#7c8aa1] mt-0.5">Time</div>
          </div>
          <div>
            <div className="font-mono tabular-nums text-lg font-bold text-[#f8fafc]">
              {accuracy}%
            </div>
            <div className="text-[11px] text-[#7c8aa1] mt-0.5">Accuracy</div>
          </div>
        </div>

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onNextPuzzle}
            className="w-full h-11 px-4 rounded-lg bg-[#00F0FF] hover:bg-[#3bf3ff] text-[#05070b] text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <span>Next: {nextPuzzleName}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onReplay}
            className="w-full h-10 px-4 rounded-lg bg-[#121926] hover:bg-[#1a2335] border border-[#222d42] text-[#dce4ef] text-sm font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Replay
          </button>
        </div>
      </div>
    </div>
  );
}
