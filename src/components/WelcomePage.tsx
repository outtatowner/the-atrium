import { ArrowLeft, ArrowRight, Compass, Gamepad2, MessageSquareText, Play } from 'lucide-react';
import { LENS_OPTIONS, LensId } from '../lib/labCatalog';

interface WelcomePageProps {
  lens: LensId;
  onChangeLens: (lens: LensId) => void;
  onOpenStory: () => void;
  onEnterFullAtrium: (targetSectionId?: string) => void;
  onLaunchArcadeGame: (game: 'covalent' | 'signal' | 'quorum') => void;
}

export function WelcomePage({
  lens,
  onChangeLens,
  onOpenStory,
  onEnterFullAtrium,
  onLaunchArcadeGame,
}: WelcomePageProps) {
  const activeLens = LENS_OPTIONS.find((l) => l.id === lens) ?? LENS_OPTIONS[1];

  return (
    <div className="flex-1 bg-[#F6F4EF] text-[#181A1F]">
      {/* Warm Editorial Welcome Header */}
      <section className="pt-12 pb-14 md:pt-16 md:pb-20 hairline-b">
        <div className="mx-auto max-w-[1120px] px-6">
          <button
            type="button"
            onClick={() => onEnterFullAtrium()}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#52565F] hover:text-[#181A1F] transition-colors cursor-pointer mb-8"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Full Atrium
          </button>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-end">
            <div className="lg:col-span-8">
              <p className="text-xs font-medium tracking-[0.14em] text-[#8F5414] mb-4">
                Welcome · First Visit Guide
              </p>
              <h1 className="font-display text-[clamp(2.4rem,4.6vw,3.9rem)] leading-[1.08] tracking-[-0.02em] font-medium text-[#181A1F]">
                Pull up a chair. You belong here.
              </h1>
              <p className="mt-5 text-[16px] leading-[1.7] text-[#52565F] max-w-[58ch]">
                Whether you are exploring with a young child, studying computer
                science, making art, or checking assembly proofs—The Atrium keeps
                every door open without exams, accounts, or jargon walls. No
                masters. No slaves. All are welcome.
              </p>
            </div>
            <div className="lg:col-span-4 lg:text-right">
              <p className="font-mono text-xs text-[#52565F] tabular-nums">
                Zero logins · Zero paywalls
              </p>
              <p className="font-mono text-xs text-[#52565F] tabular-nums mt-1">
                self_certified = 0 · H = 0
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Step 1: Pick your comfortable reading lens */}
      <section className="py-14 md:py-16 hairline-b bg-[#ECE8E0]/40">
        <div className="mx-auto max-w-[1120px] px-6">
          <div className="flex flex-wrap items-baseline justify-between gap-4 mb-7">
            <div>
              <p className="text-xs font-medium tracking-[0.12em] text-[#1B4D89] mb-2">
                Step 1 · Optional
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-medium text-[#181A1F]">
                How should we explain things today?
              </h2>
            </div>
            <p className="text-xs text-[#52565F] max-w-[40ch]">
              {activeLens.toneSummary}
            </p>
          </div>

          <div
            role="radiogroup"
            aria-label="Choose your reading lens"
            className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5"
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
                  className={`text-left p-4 rounded-xl transition-colors cursor-pointer hairline-all focus-visible:outline-2 focus-visible:outline-[#1B4D89] ${
                    selected
                      ? 'bg-[#181A1F] text-white'
                      : 'bg-white text-[#181A1F] hover:bg-[#ECE8E0]'
                  }`}
                >
                  <span className="block text-sm font-semibold">{option.label}</span>
                  <span
                    className={`block text-[11px] leading-[1.45] mt-1 ${
                      selected ? 'text-[#DFDAD0]' : 'text-[#666B75]'
                    }`}
                  >
                    {option.audience.split('&')[0].trim()}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Step 2: Three friendly starting doors */}
      <section className="py-14 md:py-16 hairline-b">
        <div className="mx-auto max-w-[1120px] px-6">
          <div className="mb-10 rounded-xl bg-[#0A0F1A] text-[#F5F1E8] px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border border-[#E7B963]/30">
            <div>
              <p className="font-mono text-[10px] tracking-[0.14em] uppercase text-[#E7B963]">
                Start by watching · 8 interactive chapters
              </p>
              <p className="mt-1 font-display text-xl font-medium text-white">
                From Quadbit to You — Narrated Atrium Story
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenStory}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-[#E7B963] hover:bg-[#F2CA7B] text-[#14110B] text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              Watch the Story
            </button>
          </div>

          <p className="text-xs font-medium tracking-[0.12em] text-[#8F5414] mb-2">
            Step 2 · Choose a Door
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-medium text-[#181A1F] mb-8">
            Where would you like to begin?
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
            {/* Door 1: Play First */}
            <article className="bg-white rounded-xl p-6 md:p-7 hairline-all atrium-shadow flex flex-col">
              <div className="w-10 h-10 rounded-lg bg-[#EBF1F8] text-[#1B4D89] flex items-center justify-center">
                <Gamepad2 className="w-5 h-5" />
              </div>
              <p className="mt-5 font-mono text-[11px] text-[#1B4D89]">Door 01 · Hands-On Play</p>
              <h3 className="mt-1 font-display text-2xl font-medium text-[#181A1F]">
                Start in the Arcade
              </h3>
              <p className="mt-3 text-sm leading-[1.65] text-[#52565F]">
                No reading required. Hop numbers across silicon stepping stones in{' '}
                <strong className="font-semibold text-[#181A1F]">Signal Gate</strong>, spot
                tampered messages in{' '}
                <strong className="font-semibold text-[#181A1F]">Quorum Seal</strong>, or paint 4D
                manifolds in <strong className="font-semibold text-[#181A1F]">Covalent</strong>.
              </p>

              <div className="pt-6 mt-auto flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => onLaunchArcadeGame('signal')}
                  className="w-full py-2.5 px-4 rounded-md bg-[#1B4D89] hover:bg-[#153E70] text-white text-xs font-semibold flex items-center justify-between cursor-pointer transition-colors"
                >
                  <span>Play Signal Gate (CQNL)</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onLaunchArcadeGame('quorum')}
                  className="w-full py-2.5 px-4 rounded-md bg-[#E8F3EF] hover:bg-[#D5EAE2] text-[#1B6B56] text-xs font-semibold flex items-center justify-between cursor-pointer transition-colors"
                >
                  <span>Play Quorum Seal (Incrypt)</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onLaunchArcadeGame('covalent')}
                  className="w-full py-2.5 px-4 rounded-md bg-[#F6F4EF] hover:bg-[#ECE8E0] text-[#181A1F] text-xs font-semibold flex items-center justify-between cursor-pointer transition-colors"
                >
                  <span>Play Covalent (4D Geometry)</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </article>

            {/* Door 2: Guided Walk */}
            <article className="bg-white rounded-xl p-6 md:p-7 hairline-all atrium-shadow flex flex-col">
              <div className="w-10 h-10 rounded-lg bg-[#F7EFE3] text-[#8F5414] flex items-center justify-center">
                <Compass className="w-5 h-5" />
              </div>
              <p className="mt-5 font-mono text-[11px] text-[#8F5414]">Door 02 · Atrium Walk</p>
              <h3 className="mt-1 font-display text-2xl font-medium text-[#181A1F]">
                Walk the Six Lab Faces
              </h3>
              <p className="mt-3 text-sm leading-[1.65] text-[#52565F]">
                Your math voice is now set to{' '}
                <strong className="font-semibold text-[#181A1F]">{activeLens.label}</strong>. Walk
                both labs safely inside the Atrium—and only step directly into a lab when you
                question or breach a face.
              </p>

              <div className="pt-6 mt-auto flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => onEnterFullAtrium('atrium-walk')}
                  className="w-full py-3 px-4 rounded-md bg-[#181A1F] hover:bg-[#2C303A] text-white text-xs font-semibold flex items-center justify-between cursor-pointer transition-colors"
                >
                  <span>Begin the Atrium Walk</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onEnterFullAtrium('compass')}
                  className="w-full py-2.5 px-4 rounded-md bg-[#F6F4EF] hover:bg-[#ECE8E0] hairline-all text-[#181A1F] text-xs font-medium flex items-center justify-between cursor-pointer transition-colors"
                >
                  <span>Or build a 3-Stop Compass path</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </article>

            {/* Door 3: Ask the Wayfinder */}
            <article className="bg-white rounded-xl p-6 md:p-7 hairline-all atrium-shadow flex flex-col">
              <div className="w-10 h-10 rounded-lg bg-[#E8F3EF] text-[#1B6B56] flex items-center justify-center">
                <MessageSquareText className="w-5 h-5" />
              </div>
              <p className="mt-5 font-mono text-[11px] text-[#1B6B56]">Door 03 · Open Desk</p>
              <h3 className="mt-1 font-display text-2xl font-medium text-[#181A1F]">
                Ask Any Question
              </h3>
              <p className="mt-3 text-sm leading-[1.65] text-[#52565F]">
                Prefer to describe what you are curious about in your own words? Visit the Wayfinder
                desk in the center of the atrium for a warm, tailored answer pointing straight to
                real lab rooms.
              </p>

              <div className="pt-6 mt-auto">
                <button
                  type="button"
                  onClick={() => onEnterFullAtrium('wayfinder')}
                  className="w-full py-3 px-4 rounded-md bg-[#F6F4EF] hover:bg-[#ECE8E0] hairline-all text-[#181A1F] text-xs font-semibold flex items-center justify-between cursor-pointer transition-colors"
                >
                  <span>Go to Wayfinder Desk</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* Plain-English Promise */}
      <section className="py-14 md:py-16">
        <div className="mx-auto max-w-[1120px] px-6 grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="pt-4 hairline-t">
            <h3 className="font-display text-lg font-medium text-[#181A1F]">
              Built together, shared openly
            </h3>
            <p className="mt-2 text-sm leading-[1.65] text-[#52565F]">
              Human and AI co-created CQNL Lab and Incrypt Lab to invite everyone—young learners,
              skeptics, teachers, and engineers—into the same clear room.
            </p>
          </div>
          <div className="pt-4 hairline-t">
            <h3 className="font-display text-lg font-medium text-[#181A1F]">
              Honest about what is proven
            </h3>
            <p className="mt-2 text-sm leading-[1.65] text-[#52565F]">
              Neither lab hides behind green checkmarks. Every unverified gate stays marked open (
              <span className="font-mono text-[#181A1F]">H = 0</span>,{' '}
              <span className="font-mono text-[#181A1F]">self_certified = 0</span>), and edge cases
              stay visible.
            </p>
          </div>
          <div className="pt-4 hairline-t">
            <h3 className="font-display text-lg font-medium text-[#181A1F]">
              Your pace, your browser
            </h3>
            <p className="mt-2 text-sm leading-[1.65] text-[#52565F]">
              Your Passport stops, reading lens, and arcade puzzle scores stay right on your own
              device—no sign-ups, no ads, no tracking.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
