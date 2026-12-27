import { RotateCcw, Wand2, X } from 'lucide-react';
import { ProjectionMode, RotationAngles } from '../../game/types';

interface ViewPopoverProps {
  open: boolean;
  angles: RotationAngles;
  projection: ProjectionMode;
  selectedColorName: string;
  selectedColorHex: string;
  selectedRemaining: number;
  onClose: () => void;
  onChangeAngle: (plane: keyof RotationAngles, value: number) => void;
  onChangeProjection: (mode: ProjectionMode) => void;
  onFillChannel: () => void;
  onResetView: () => void;
  onResetPuzzle: () => void;
}

const PLANES: { key: keyof RotationAngles; label: string }[] = [
  { key: 'xy', label: 'XY' },
  { key: 'xz', label: 'XZ' },
  { key: 'yz', label: 'YZ' },
  { key: 'xw', label: 'XW' },
  { key: 'yw', label: 'YW' },
  { key: 'zw', label: 'ZW' },
];

export function ViewPopover({
  open,
  angles,
  projection,
  selectedColorName,
  selectedColorHex,
  selectedRemaining,
  onClose,
  onChangeAngle,
  onChangeProjection,
  onFillChannel,
  onResetView,
  onResetPuzzle,
}: ViewPopoverProps) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-label="4D View Controls"
      className="fixed top-16 right-3 sm:right-5 z-[60] w-[280px] rounded-xl bg-[#0c111b] border border-[#222c3f] shadow-[0_20px_50px_rgba(0,0,0,0.65)] p-4 text-xs"
    >
      <div className="flex items-center justify-between mb-3">
        <span className="text-[13px] font-semibold text-[#eef2f6]">View controls</span>
        <button
          type="button"
          aria-label="Close view controls"
          onClick={onClose}
          className="w-7 h-7 rounded-md flex items-center justify-center text-[#7c8aa1] hover:text-[#eef2f6] hover:bg-[#161e2e] cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[#080b12] border border-[#1a2232] mb-4">
        {(['perspective', 'isometric'] as ProjectionMode[]).map((mode) => {
          const active = projection === mode;
          return (
            <button
              key={mode}
              type="button"
              aria-pressed={active}
              onClick={() => onChangeProjection(mode)}
              className={`py-1.5 px-2 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                active ? 'bg-[#1c2638] text-[#f8fafc]' : 'text-[#7c8aa1] hover:text-[#cbd5e1]'
              }`}
            >
              {mode === 'perspective' ? 'Perspective' : 'Isometric'}
            </button>
          );
        })}
      </div>

      <div className="space-y-2.5 mb-4">
        {PLANES.map(({ key, label }) => {
          const deg = Math.round(((angles[key] * 180) / Math.PI) % 360);
          return (
            <label key={key} className="flex items-center gap-3">
              <span className="w-6 font-mono text-[11px] font-semibold text-[#8b98ad] shrink-0">
                {label}
              </span>
              <input
                type="range"
                min={0}
                max={Math.PI * 2}
                step={0.01}
                value={angles[key]}
                aria-label={`${label} rotation`}
                onChange={(e) => onChangeAngle(key, parseFloat(e.target.value))}
                className="plane-slider flex-1"
              />
              <span className="w-9 text-right font-mono tabular-nums text-[11px] text-[#cbd5e1] shrink-0">
                {deg}°
              </span>
            </label>
          );
        })}
      </div>

      <div className="h-px bg-[#19202e] mb-3" />

      <div className="space-y-2">
        <button
          type="button"
          disabled={selectedRemaining === 0}
          onClick={onFillChannel}
          className="w-full h-9 px-3 rounded-lg bg-[#141c2b] hover:bg-[#1c2639] disabled:opacity-40 disabled:cursor-not-allowed border border-[#243045] text-[#eef2f6] font-medium flex items-center justify-between transition-colors cursor-pointer"
        >
          <span className="flex items-center gap-2 truncate">
            <Wand2 className="w-3.5 h-3.5 shrink-0" style={{ color: selectedColorHex }} />
            <span className="truncate">Fill {selectedColorName}</span>
          </span>
          <span className="font-mono tabular-nums text-[11px] text-[#8b98ad]">
            {selectedRemaining}
          </span>
        </button>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onResetView}
            className="h-8 px-2.5 rounded-lg bg-[#0d121d] hover:bg-[#161f30] border border-[#1d2638] text-[#cbd5e1] font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3 h-3" />
            Reset view
          </button>
          <button
            type="button"
            onClick={onResetPuzzle}
            className="h-8 px-2.5 rounded-lg bg-[#1d1216] hover:bg-[#2a161c] border border-[#3c1f27] text-[#fda4af] font-medium flex items-center justify-center transition-colors cursor-pointer whitespace-nowrap"
          >
            Clear board
          </button>
        </div>
      </div>
    </div>
  );
}
