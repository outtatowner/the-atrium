import { ArrowUpRight, Bookmark, BookmarkCheck, CheckCircle2, Circle } from 'lucide-react';
import { buildGuidedJourney } from '../lib/compass';
import {
  CURIOSITY_OPTIONS,
  CuriosityId,
  LENS_OPTIONS,
  LabDestination,
  LensId,
} from '../lib/labCatalog';

interface DiscoveryCompassProps {
  lens: LensId;
  curiosity: CuriosityId;
  savedIds: string[];
  visitedIds: string[];
  onChangeLens: (lens: LensId) => void;
  onChangeCuriosity: (curiosity: CuriosityId) => void;
  onToggleSave: (destinationId: string) => void;
  onToggleVisited: (destinationId: string) => void;
  onInspect: (destination: LabDestination) => void;
}

export function DiscoveryCompass({
  lens,
  curiosity,
  savedIds,
  visitedIds,
  onChangeLens,
  onChangeCuriosity,
  onToggleSave,
  onToggleVisited,
  onInspect,
}: DiscoveryCompassProps) {
  const journey = buildGuidedJourney(lens, curiosity);
  const activeLens = LENS_OPTIONS.find((l) => l.id === lens)!;

  return (
    <section id="compass" className="scroll-mt-16 py-16 md:py-20 hairline-b">
      <div className="mx-auto max-w-[1200px] px-6">
        <div className="max-w-2xl">
          <p className="text-xs font-medium tracking-[0.12em] text-[#8F5414] mb-3">
            02. Discovery Compass
          </p>
          <h2 className="font-display text-[clamp(1.75rem,3vw,2.5rem)] leading-[1.15] font-medium text-[#181A1F]">
            Tell the Atrium how you like to learn.
          </h2>
          <p className="mt-3 text-[15px] leading-[1.65] text-[#52565F]">
            No quiz, no grades, no prerequisites. Pick a comfort level and whatever sparks your
            curiosity today, and the lobby will arrange a calm three-stop walk across both labs.
          </p>
        </div>

        {/* Step 1: All-ages lens segmented selector */}
        <div className="mt-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-3">
            <label
              id="lens-group-label"
              className="text-sm font-semibold text-[#181A1F]"
            >
              Step 1 — Choose your reading lens
            </label>
            <p className="text-xs text-[#52565F]">
              {activeLens.audience} · {activeLens.toneSummary}
            </p>
          </div>

          <div
            role="radiogroup"
            aria-labelledby="lens-group-label"
            className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-1.5 p-1.5 bg-[#ECE8E0] rounded-lg"
          >
            {LENS_OPTIONS.map((option) => {
              const selected = option.id === lens;
              return (
                <button
                  key={option.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => onChangeLens(option.id)}
                  className={`px-3 py-2.5 min-h-[40px] rounded-md text-xs font-semibold transition-all whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#1B4D89] ${
                    selected
                      ? 'bg-white text-[#181A1F] shadow-sm'
                      : 'text-[#52565F] hover:text-[#181A1F] hover:bg-white/50'
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Step 2: Curiosity cards */}
        <div className="mt-9">
          <p className="text-sm font-semibold text-[#181A1F] mb-3">
            Step 2 — What pulled you through the door?
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {CURIOSITY_OPTIONS.map((option) => {
              const active = option.id === curiosity;
              return (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onChangeCuriosity(option.id)}
                  className={`text-left p-5 rounded-lg transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4D89] ${
                    active
                      ? 'bg-white ring-1 ring-[#181A1F] atrium-shadow'
                      : 'bg-[#FFFFFF]/70 hairline-all hover:bg-white'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <span className="text-sm font-semibold text-[#181A1F]">
                      {option.label}
                    </span>
                    <span className="text-xs font-medium text-[#52565F] shrink-0">
                      {active ? 'Selected' : 'Pick'}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs leading-[1.55] text-[#52565F]">
                    {option.description}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Computed 3-stop itinerary */}
        <div className="mt-12 pt-8 hairline-t" data-testid="guided-itinerary">
          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-3 mb-7">
            <div>
              <p className="text-xs font-medium text-[#52565F]">
                Your Suggested Itinerary · <span className="tabular-nums">{journey.totalMinutes} min</span> total
              </p>
              <h3 className="font-display text-2xl font-medium text-[#181A1F] mt-1">
                {journey.headline}
              </h3>
            </div>
            <p className="text-xs text-[#666B75]">
              Works 100% locally — zero tracking, zero account needed
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
            {journey.stops.map((stop) => {
              const d = stop.destination;
              const isCqnl = d.lab === 'cqnl';
              const isSaved = savedIds.includes(d.id);
              const isVisited = visitedIds.includes(d.id);
              return (
                <article
                  key={d.id}
                  className="flex flex-col justify-between bg-white rounded-xl p-6 hairline-all"
                >
                  <div>
                    <div className="flex items-center justify-between gap-3 text-xs text-[#52565F]">
                      <span className="font-mono tabular-nums font-medium">
                        0{stop.order} · {stop.roleLabel}
                      </span>
                      <span
                        className={`font-semibold ${
                          isCqnl ? 'text-[#1B4D89]' : 'text-[#1B6B56]'
                        }`}
                      >
                        {d.labName}
                      </span>
                    </div>

                    <h4 className="font-display text-xl font-medium text-[#181A1F] mt-3 leading-snug">
                      {d.title}
                    </h4>

                    <p className="mt-1 text-xs text-[#666B75] tabular-nums">
                      {d.navPath} · {d.minutes} min
                    </p>

                    <p className="mt-4 text-sm leading-[1.6] text-[#181A1F]">
                      {stop.noteForVisitor}
                    </p>

                    <div className="mt-4 pt-3 hairline-t">
                      <p className="text-xs font-semibold text-[#52565F]">Try this first</p>
                      <p className="mt-1 text-xs leading-[1.55] text-[#52565F]">{d.firstTry}</p>
                    </div>
                  </div>

                  <div className="mt-6 pt-4 hairline-t flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onToggleSave(d.id)}
                        aria-label={
                          isSaved ? `Remove ${d.title} from Passport` : `Save ${d.title} to Passport`
                        }
                        className={`inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                          isSaved
                            ? 'bg-[#ECE8E0] text-[#181A1F]'
                            : 'text-[#52565F] hover:bg-[#F6F4EF] hover:text-[#181A1F]'
                        }`}
                      >
                        {isSaved ? (
                          <BookmarkCheck className="w-3.5 h-3.5" />
                        ) : (
                          <Bookmark className="w-3.5 h-3.5" />
                        )}
                        {isSaved ? 'Saved' : 'Save'}
                      </button>

                      <button
                        type="button"
                        onClick={() => onToggleVisited(d.id)}
                        aria-label={
                          isVisited ? `Mark ${d.title} unvisited` : `Mark ${d.title} visited`
                        }
                        className={`inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                          isVisited
                            ? 'bg-[#E8F3EF] text-[#1B6B56]'
                            : 'text-[#52565F] hover:bg-[#F6F4EF] hover:text-[#181A1F]'
                        }`}
                      >
                        {isVisited ? (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        ) : (
                          <Circle className="w-3.5 h-3.5" />
                        )}
                        {isVisited ? 'Visited' : 'Mark done'}
                      </button>
                    </div>

                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => onInspect(d)}
                        className="text-xs font-medium text-[#52565F] hover:text-[#181A1F] underline underline-offset-4 cursor-pointer whitespace-nowrap"
                      >
                        Details
                      </button>
                      <a
                        href={d.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`inline-flex items-center gap-1 text-xs font-semibold hover:underline underline-offset-4 whitespace-nowrap ${
                          isCqnl ? 'text-[#1B4D89]' : 'text-[#1B6B56]'
                        }`}
                      >
                        Open Lab
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
