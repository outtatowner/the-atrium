import {
  ArrowLeft,
  Check,
  Eye,
  EyeOff,
  Pause,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { formatTime } from '../../game/rules';
import { GameStats, PuzzleDefinition, PuzzleSaveState } from '../../game/types';

interface TopHudProps {
  puzzles: PuzzleDefinition[];
  activePuzzle: PuzzleDefinition;
  saves: Record<string, PuzzleSaveState>;
  stats: GameStats;
  score: number;
  streak: number;
  elapsedSec: number;
  showNumbers: boolean;
  showAura: boolean;
  autoOrbit: boolean;
  muted: boolean;
  viewOpen: boolean;
  onBackToAtrium: () => void;
  onSelectPuzzle: (id: string) => void;
  onToggleNumbers: () => void;
  onToggleAura: () => void;
  onToggleOrbit: () => void;
  onToggleMute: () => void;
  onToggleView: () => void;
  onResetView: () => void;
}

export function TopHud({
  puzzles,
  activePuzzle,
  saves,
  stats,
  score,
  streak,
  elapsedSec,
  showNumbers,
  showAura,
  autoOrbit,
  muted,
  viewOpen,
  onBackToAtrium,
  onSelectPuzzle,
  onToggleNumbers,
  onToggleAura,
  onToggleOrbit,
  onToggleMute,
  onToggleView,
  onResetView,
}: TopHudProps) {
  return (
    <header className="relative z-20 bg-[#080b12] border-b border-[#19202e] shrink-0">
      <div className="flex items-center justify-between gap-2 sm:gap-3 px-2.5 sm:px-5 h-12 sm:h-14">
        {/* Left: Back to Atrium + Brand + Manifold selector */}
        <div className="flex items-center gap-1.5 sm:gap-3 min-w-0">
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              onBackToAtrium();
              e.currentTarget.blur();
            }}
            aria-label="Back to Atrium"
            title="Back to Atrium (Esc)"
            className="h-8 px-2 sm:px-2.5 rounded-md bg-[#0f1522] hover:bg-[#1a2335] border border-[#222d42] text-[#dce4ef] hover:text-white text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00F0FF]"
          >
            <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden sm:inline">Atrium</span>
          </button>

          <span className="hidden sm:inline text-sm font-bold tracking-tight text-[#eef2f6] whitespace-nowrap shrink-0">
            Covalent
          </span>

          {/* Desktop segmented manifold switcher */}
          <nav
            aria-label="Manifold puzzles"
            className="hidden lg:flex items-center gap-0.5 p-0.5 rounded-lg bg-[#0d121d] border border-[#19202e]"
          >
            {puzzles.map((p) => {
              const active = p.id === activePuzzle.id;
              const done = Boolean(saves[p.id]?.completed);
              return (
                <button
                  key={p.id}
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    onSelectPuzzle(p.id);
                    e.currentTarget.blur();
                  }}
                  aria-current={active ? 'true' : undefined}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00F0FF] ${
                    active
                      ? 'bg-[#1a2333] text-[#f8fafc]'
                      : 'text-[#8b98ad] hover:text-[#dce4ef]'
                  }`}
                >
                  <span>{p.shortName}</span>
                  {done && <Check className="w-3 h-3 text-[#00FF41]" aria-label="Completed" />}
                </button>
              );
            })}
          </nav>

          {/* Mobile / tablet compact selector */}
          <select
            aria-label="Select puzzle manifold"
            value={activePuzzle.id}
            onChange={(e) => {
              onSelectPuzzle(e.target.value);
              e.currentTarget.blur();
            }}
            className="lg:hidden h-8 px-2 text-xs font-medium rounded-md bg-[#0f1522] border border-[#232d40] text-[#eef2f6] outline-none cursor-pointer max-w-[116px] sm:max-w-[140px]"
          >
            {puzzles.map((p) => (
              <option key={p.id} value={p.id}>
                {saves[p.id]?.completed ? `${p.shortName} ✓` : p.shortName}
              </option>
            ))}
          </select>
        </div>

        {/* Center: Quiet unboxed live game stats (desktop/tablet) */}
        <div
          className="hidden sm:flex items-center gap-4 lg:gap-5 font-mono tabular-nums text-xs shrink-0"
          data-testid="hud-stats"
        >
          <div className="flex items-baseline gap-1.5">
            <span className="text-[11px] font-sans font-medium text-[#7c8aa1] hidden md:inline">
              Progress
            </span>
            <span className="text-sm font-semibold text-[#f8fafc]" data-testid="stat-percent">
              {stats.percent}%
            </span>
            <span className="text-[11px] text-[#6d7b92] hidden lg:inline" data-testid="stat-counts">
              {stats.alignedCount}/{stats.totalCount}
            </span>
          </div>

          <span className="h-3.5 w-px bg-[#1f293b]" aria-hidden="true" />

          <div className="flex items-baseline gap-1.5">
            <span className="text-[11px] font-sans font-medium text-[#7c8aa1] hidden md:inline">
              Score
            </span>
            <span className="text-sm font-semibold text-[#f8fafc]" data-testid="stat-score">
              {Math.round(score)}
            </span>
            {streak >= 3 && (
              <span className="text-[11px] text-[#FFD700] font-semibold" data-testid="stat-streak">
                ×{streak}
              </span>
            )}
          </div>

          <span className="h-3.5 w-px bg-[#1f293b]" aria-hidden="true" />

          <div className="flex items-baseline gap-1.5">
            <span className="text-[11px] font-sans font-medium text-[#7c8aa1] hidden lg:inline">
              Time
            </span>
            <span className="text-sm font-semibold text-[#cbd5e1]" data-testid="stat-time">
              {formatTime(elapsedSec)}
            </span>
          </div>
        </div>

        {/* Right: Compact square utility controls */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            tabIndex={-1}
            aria-label={showNumbers ? 'Hide numbers' : 'Show numbers'}
            aria-pressed={showNumbers}
            title="Toggle numbers (N)"
            onClick={(e) => {
              onToggleNumbers();
              e.currentTarget.blur();
            }}
            className={`w-8 h-8 rounded-md flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00F0FF] ${
              showNumbers
                ? 'bg-[#1a2333] text-[#eef2f6]'
                : 'text-[#7c8aa1] hover:text-[#eef2f6] hover:bg-[#121926]'
            }`}
          >
            {showNumbers ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
          </button>

          <button
            type="button"
            tabIndex={-1}
            aria-label={showAura ? 'Hide highlight aura' : 'Show highlight aura'}
            aria-pressed={showAura}
            title="Toggle highlight aura (H)"
            onClick={(e) => {
              onToggleAura();
              e.currentTarget.blur();
            }}
            className={`w-8 h-8 rounded-md flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00F0FF] ${
              showAura
                ? 'bg-[#1a2333] text-[#00F0FF]'
                : 'text-[#7c8aa1] hover:text-[#eef2f6] hover:bg-[#121926]'
            }`}
          >
            <Sparkles className="w-4 h-4" />
          </button>

          <button
            type="button"
            tabIndex={-1}
            aria-label={autoOrbit ? 'Pause rotation' : 'Resume rotation'}
            aria-pressed={autoOrbit}
            title="Toggle orbit (Space)"
            onClick={(e) => {
              onToggleOrbit();
              e.currentTarget.blur();
            }}
            className={`w-8 h-8 rounded-md flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00F0FF] ${
              autoOrbit
                ? 'bg-[#1a2333] text-[#eef2f6]'
                : 'text-[#7c8aa1] hover:text-[#eef2f6] hover:bg-[#121926]'
            }`}
          >
            {autoOrbit ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          </button>

          <button
            type="button"
            tabIndex={-1}
            aria-label="Reset camera view"
            title="Reset view (R)"
            onClick={(e) => {
              onResetView();
              e.currentTarget.blur();
            }}
            className="hidden sm:flex w-8 h-8 rounded-md items-center justify-center text-[#7c8aa1] hover:text-[#eef2f6] hover:bg-[#121926] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00F0FF]"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            tabIndex={-1}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            aria-pressed={muted}
            title="Toggle sound (M)"
            onClick={(e) => {
              onToggleMute();
              e.currentTarget.blur();
            }}
            className={`w-8 h-8 rounded-md flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00F0FF] ${
              muted
                ? 'text-[#7c8aa1] hover:text-[#eef2f6] hover:bg-[#121926]'
                : 'bg-[#1a2333] text-[#eef2f6]'
            }`}
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          <button
            type="button"
            tabIndex={-1}
            aria-label="View controls"
            aria-expanded={viewOpen}
            title="4D view controls"
            onClick={(e) => {
              onToggleView();
              e.currentTarget.blur();
            }}
            className={`w-8 h-8 rounded-md flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00F0FF] ${
              viewOpen
                ? 'bg-[#1a2333] text-[#00F0FF]'
                : 'text-[#7c8aa1] hover:text-[#eef2f6] hover:bg-[#121926]'
            }`}
          >
            <SlidersHorizontal className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Mobile compact stats row (no overlap at 390px) */}
      <div className="sm:hidden flex items-center justify-center gap-4 h-8 px-3 border-t border-[#141a26] font-mono tabular-nums text-[11px]">
        <span className="text-[#f8fafc] font-semibold">
          {stats.percent}%{' '}
          <span className="text-[#6d7b92] font-normal">
            {stats.alignedCount}/{stats.totalCount}
          </span>
        </span>
        <span className="h-3 w-px bg-[#1f293b]" aria-hidden="true" />
        <span className="text-[#f8fafc] font-semibold">
          {Math.round(score)}
          <span className="text-[#6d7b92] font-sans font-normal ml-1">pts</span>
        </span>
        <span className="h-3 w-px bg-[#1f293b]" aria-hidden="true" />
        <span className="text-[#cbd5e1]">{formatTime(elapsedSec)}</span>
      </div>
    </header>
  );
}
