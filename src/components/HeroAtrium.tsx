import { ArrowDown, ArrowRight, Footprints, Gamepad2, Play } from 'lucide-react';
import { useState } from 'react';

const HERO_IMAGE = '/src/assets/images/atrium_hero_hall_1798320495742.jpg';

interface HeroAtriumProps {
  onOpenWelcome: () => void;
  onOpenStory: () => void;
  onOpenVolumetric: () => void;
  onJumpToArcade: () => void;
  onExploreAtrium: () => void;
}

export function HeroAtrium({
  onOpenWelcome,
  onOpenStory,
  onOpenVolumetric,
  onJumpToArcade,
  onExploreAtrium,
}: HeroAtriumProps) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <section
      id="home"
      aria-label="The Atrium entrance"
      className="relative min-h-[calc(100svh-4rem)] flex flex-col justify-between overflow-hidden bg-[#161920] text-[#FAF8F4]"
    >
      {/* Full-bleed architectural atrium photograph */}
      {!imgFailed ? (
        <img
          src={HERO_IMAGE}
          alt="Sunlit limestone atrium hall with arched glass skylights and a central brass-and-glass geometric prism sculpture"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
      ) : (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-br from-[#232833] via-[#1B222C] to-[#11151B]"
        />
      )}

      {/* Calm editorial gradient scrim keeping skylights luminous and copy crisp */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-r from-[#0F1218]/86 via-[#0F1218]/58 to-[#0F1218]/28"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-t from-[#0F1218]/88 via-transparent to-[#0F1218]/32"
      />

      {/* Top breathing spacer */}
      <div className="relative z-10 h-10 md:h-14" aria-hidden="true" />

      {/* Main full-panel entrance copy */}
      <div className="relative z-10 mx-auto w-full max-w-[1200px] px-6 py-10 md:py-16">
        <div className="max-w-[820px]">
          <p className="font-mono text-xs tracking-[0.14em] text-[#E6DFD3] mb-6">
            CQNL Lab · Incrypt Lab · Joint Science Atrium
          </p>
          <h1 className="font-display text-[clamp(2.75rem,5.8vw,4.75rem)] leading-[1.04] tracking-[-0.025em] font-medium text-[#FAF8F4] max-w-[14ch]">
            No masters. No slaves. All are welcome.
          </h1>
          <p className="mt-6 text-[16px] sm:text-[18px] leading-[1.68] text-[#E6E2DA] max-w-[54ch]">
            A sunlit commons where human and AI co-creators open deterministic
            computing, cryptography, and honest verification to every age. New
            here? Begin gently on our Welcome page—or jump straight into the
            playable lab arcade.
          </p>

          <div className="mt-9 flex flex-wrap lg:flex-nowrap items-center gap-3">
            <button
              type="button"
              onClick={onOpenWelcome}
              className="inline-flex items-center gap-2.5 px-6 py-3.5 min-h-[48px] text-sm font-semibold text-[#181A1F] bg-[#F6F4EF] rounded-md hover:bg-white transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              Enter Welcome Page
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onOpenStory}
              className="inline-flex items-center gap-2 px-5 py-3.5 min-h-[48px] text-sm font-semibold text-[#14110B] bg-[#E7B963] hover:bg-[#F2CA7B] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <Play className="w-4 h-4 fill-current" />
              Watch the Story
            </button>

            <button
              type="button"
              onClick={onOpenVolumetric}
              className="inline-flex items-center gap-2 px-5 py-3.5 min-h-[48px] text-sm font-semibold text-[#FAF8F4] bg-[#1B4D89]/85 hover:bg-[#1B4D89] border border-[#93C5FD]/40 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <Footprints className="w-4 h-4" />
              Walk in 3D+t
            </button>

            <button
              type="button"
              onClick={onJumpToArcade}
              className="inline-flex items-center gap-2 px-5 py-3.5 min-h-[48px] text-sm font-medium text-[#FAF8F4] bg-[#181A1F]/45 hover:bg-[#181A1F]/70 border border-white/30 rounded-md backdrop-blur-[2px] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <Gamepad2 className="w-4 h-4" />
              Play the Arcade
            </button>
          </div>
        </div>
      </div>

      {/* Integrated bottom charter strip */}
      <div className="relative z-10 border-t border-white/15 bg-[#0F1218]/45 backdrop-blur-[2px]">
        <div className="mx-auto max-w-[1200px] px-6 py-4 flex flex-wrap items-center justify-between gap-x-8 gap-y-2 text-xs text-[#DFDAD0]">
          <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-x-3 gap-y-1">
            <span>Admission: Free &amp; Open</span>
            <span aria-hidden="true" className="hidden sm:inline">·</span>
            <span>Ages: Pre-School to Researcher</span>
            <span aria-hidden="true" className="hidden sm:inline">·</span>
            <span className="font-mono tabular-nums">self_certified = 0 · H = 0</span>
          </div>

          <button
            type="button"
            onClick={onExploreAtrium}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#FAF8F4] hover:underline underline-offset-4 cursor-pointer whitespace-nowrap"
          >
            Walk the six lab faces below
            <ArrowDown className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </section>
  );
}
