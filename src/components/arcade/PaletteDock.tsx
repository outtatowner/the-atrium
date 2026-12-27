import { Check } from 'lucide-react';
import { COLOR_CHANNELS } from '../../game/puzzles';

interface PaletteDockProps {
  selectedColorId: number;
  remainingByColor: Record<number, number>;
  totalByColor: Record<number, number>;
  flashColorId: number | null;
  onSelectColor: (colorId: number) => void;
}

export function PaletteDock({
  selectedColorId,
  remainingByColor,
  totalByColor,
  flashColorId,
  onSelectColor,
}: PaletteDockProps) {
  const activeChannels = COLOR_CHANNELS.filter((c) => (totalByColor[c.id] ?? 0) > 0);

  return (
    <footer
      aria-label="Spectral color channels"
      className="relative z-20 px-2.5 py-2 sm:px-5 sm:py-3 bg-[#080b12] border-t border-[#19202e] shrink-0"
    >
      <div className="max-w-5xl mx-auto grid grid-cols-4 sm:flex sm:flex-wrap sm:justify-center gap-1.5 sm:gap-2">
        {activeChannels.map((channel) => {
          const isSelected = channel.id === selectedColorId;
          const remaining = remainingByColor[channel.id] ?? 0;
          const isCleared = remaining === 0;
          const isFlashing = flashColorId === channel.id;

          return (
            <button
              key={channel.id}
              type="button"
              id={`channel-btn-${channel.id}`}
              aria-label={`Channel ${channel.id}: ${channel.name}, ${isCleared ? 'cleared' : `${remaining} remaining`}`}
              aria-pressed={isSelected}
              onClick={() => onSelectColor(channel.id)}
              className={`relative h-11 sm:h-10 sm:min-w-[104px] px-2.5 rounded-lg border flex items-center justify-between gap-1.5 sm:gap-2 transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 ${
                isFlashing ? 'animate-facet-flash' : ''
              } ${
                isSelected
                  ? 'bg-[#151d2d] text-[#ffffff]'
                  : isCleared
                    ? 'bg-[#090d14] border-[#151b26] text-[#4e5b70] opacity-60 hover:opacity-90'
                    : 'bg-[#0d121d] border-[#1c2536] text-[#c2ccdb] hover:border-[#303d55] hover:text-[#ffffff]'
              }`}
              style={
                isSelected
                  ? {
                      borderColor: channel.hex,
                      boxShadow: `0 0 0 1px ${channel.hex}44`,
                    }
                  : undefined
              }
            >
              <span className="flex items-center gap-1.5 min-w-0">
                <span
                  className="w-5 h-5 rounded-full flex items-center justify-center font-mono text-[11px] font-bold text-[#05070b] shrink-0"
                  style={{ backgroundColor: channel.hex }}
                >
                  {channel.id}
                </span>
                <span className="text-xs font-medium truncate hidden sm:inline">
                  {channel.shortName}
                </span>
              </span>

              {isCleared ? (
                <Check className="w-3.5 h-3.5 text-[#00FF41] shrink-0" aria-hidden="true" />
              ) : (
                <span
                  className={`font-mono tabular-nums text-[11px] font-semibold shrink-0 ${
                    isSelected ? 'text-[#f8fafc]' : 'text-[#7c8aa1]'
                  }`}
                >
                  {remaining}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </footer>
  );
}
