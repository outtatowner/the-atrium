import { Play } from 'lucide-react';
import { useMemo } from 'react';
import {
  STORY_CHAPTERS,
  formatStoryTime,
  getTotalStoryDurationSec,
} from '../lib/storyScript';
import { StoryCanvas, StoryCanvasState } from './story/StoryCanvas';

interface StoryShowcaseBandProps {
  onOpenStory: () => void;
}

const PREVIEW_STATE: StoryCanvasState = {
  chapterId: 'why-it-matters',
  progress01: 0.4,
  playing: true,
  sparks: [],
  quadbitValue: 2,
  mathRaceSeed: 0,
  overflowPulseAt: 0,
  watermark: 4,
  lastEpochPacket: null,
  sealSymbols: ['SUN', 'LEAF', 'WAVE'],
  sealEpoch: 1,
  witnesses: [
    { id: 'north', label: 'North', honest: true, selfCertified: false },
    { id: 'east', label: 'East', honest: false, selfCertified: false },
    { id: 'south', label: 'South', honest: true, selfCertified: false },
    { id: 'west', label: 'West', honest: true, selfCertified: false },
  ],
  forceHAttemptAt: 0,
};

export function StoryShowcaseBand({ onOpenStory }: StoryShowcaseBandProps) {
  const totalSec = useMemo(() => getTotalStoryDurationSec(), []);

  return (
    <section
      id="story"
      aria-label="Narrated animation screening room"
      className="scroll-mt-16 bg-[#0A0F1A] text-[#F5F1E8] border-b border-white/10"
    >
      <div className="mx-auto max-w-[1200px] px-6 py-10 md:py-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-7">
          <p className="font-mono text-[11px] tracking-[0.14em] uppercase text-[#E7B963]">
            Narrated Feature · 8 Interactive Chapters · {formatStoryTime(totalSec)}
          </p>
          <h2 className="mt-2 font-display text-[clamp(1.7rem,2.8vw,2.45rem)] leading-[1.12] font-medium text-white">
            From Quadbit to You.
          </h2>
          <p className="mt-3 text-sm sm:text-[15px] leading-[1.68] text-[#CBD5E1] max-w-[58ch]">
            Pull up a seat for a few quiet minutes. This narrated, interactive story guides you from
            four tiny binary switches—through exact counting, replay fences, avalanche seals, and
            honest boundaries—all the way to why these rules protect your savings, messages, art,
            and peace of mind.
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3">
            <button
              type="button"
              onClick={onOpenStory}
              className="inline-flex items-center gap-2 px-5 py-3 min-h-[44px] rounded-md bg-[#E7B963] hover:bg-[#F2CA7B] text-[#14110B] text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              <Play className="w-4 h-4 fill-current" />
              Watch Narrated Story
            </button>

            <span className="font-mono text-[11px] text-[#94A3B8]">
              {STORY_CHAPTERS.length} chapters · Voice narration + live captions
            </span>
          </div>
        </div>

        <div className="lg:col-span-5">
          <button
            type="button"
            onClick={onOpenStory}
            aria-label="Open From Quadbit to You narrated animation"
            className="group relative block w-full h-[220px] sm:h-[240px] rounded-xl overflow-hidden border border-[#E7B963]/35 bg-[#060910] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E7B963]"
          >
            <StoryCanvas
              state={PREVIEW_STATE}
              compact
              onAddSpark={() => {}}
              onToggleBit={() => {}}
              onToggleWitness={() => {}}
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#060910]/85 via-transparent to-transparent" />
            <div className="pointer-events-none absolute bottom-3 left-3.5 right-3.5 flex items-center justify-between gap-2">
              <span className="font-mono text-[10px] text-[#E5E0D5]">
                Click any scene to play along
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#E7B963] text-[#14110B] text-[11px] font-semibold group-hover:translate-x-0.5 transition-transform">
                <Play className="w-3 h-3 fill-current" />
                Enter
              </span>
            </div>
          </button>
        </div>
      </div>
    </section>
  );
}
