import { ArrowUpRight, Bookmark, BookmarkCheck, Loader2, Send } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { LAB_DESTINATIONS, LENS_OPTIONS, LabDestination, LensId } from '../lib/labCatalog';

interface WayfinderStop {
  destinationId: string;
  reason: string;
  firstStep: string;
}

interface WayfinderReply {
  greeting: string;
  answer: string;
  recommendedStops: WayfinderStop[];
  followUpQuestion: string;
  lens: LensId;
}

interface WayfinderDeskProps {
  lens: LensId;
  savedIds: string[];
  onToggleSave: (destinationId: string) => void;
  onInspect: (destination: LabDestination) => void;
}

const STARTER_PROMPTS = [
  'I am 9 and love puzzles and games — where should I start?',
  'I am skeptical of science claims made with AI. Show me your flaws.',
  'I teach networking to college students. Suggest a 20-minute lab walk.',
  'I write C++ and Qt. What is actually new here for me?',
];

export function WayfinderDesk({
  lens,
  savedIds,
  onToggleSave,
  onInspect,
}: WayfinderDeskProps) {
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reply, setReply] = useState<WayfinderReply | null>(null);

  const activeLens = LENS_OPTIONS.find((l) => l.id === lens)!;

  async function askWayfinder(text: string) {
    const trimmed = text.trim();
    if (!trimmed) {
      setError('Type a short question or pick one of the prompts below.');
      return;
    }
    setQuestion(trimmed);
    setLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/guide', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: trimmed, lens }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setReply(null);
        setError(
          typeof data?.error === 'string'
            ? data.error
            : 'Could not reach the Atrium Wayfinder right now.'
        );
        return;
      }
      setReply(data as WayfinderReply);
    } catch {
      setReply(null);
      setError(
        'Could not connect to the Wayfinder desk right now. The Discovery Compass above still works completely offline.'
      );
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    void askWayfinder(question);
  }

  return (
    <section id="wayfinder" className="scroll-mt-16 py-16 md:py-20 hairline-b">
      <div className="mx-auto max-w-[1200px] px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          <div className="lg:col-span-5">
            <p className="text-xs font-medium tracking-[0.12em] text-[#8F5414] mb-3">
              06. Ask the Wayfinder
            </p>
            <h2 className="font-display text-[clamp(1.75rem,3vw,2.5rem)] leading-[1.15] font-medium text-[#181A1F]">
              Bring any question. No background required.
            </h2>
            <p className="mt-4 text-[15px] leading-[1.68] text-[#52565F]">
              Think of this as the open welcome desk in the middle of the hall. Tell us what you
              care about, how much time you have, or what sounds confusing—the Wayfinder will answer
              at your current <strong className="font-semibold text-[#181A1F]">{activeLens.label}</strong>{' '}
              lens and point straight to real rooms inside CQNL Lab and Incrypt Lab.
            </p>

            <div className="mt-7">
              <p className="text-xs font-semibold text-[#52565F] mb-2.5">Or start with one of these</p>
              <div className="flex flex-col gap-2">
                {STARTER_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    disabled={loading}
                    onClick={() => void askWayfinder(prompt)}
                    className="text-left px-4 py-2.5 text-sm text-[#181A1F] bg-white hairline-all rounded-md hover:bg-[#ECE8E0]/60 transition-colors cursor-pointer disabled:opacity-60"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <form
              onSubmit={handleSubmit}
              className="bg-white rounded-xl p-6 md:p-7 hairline-all atrium-shadow"
            >
              <label
                htmlFor="wayfinder-input"
                className="block text-sm font-semibold text-[#181A1F]"
              >
                What are you curious about today?
              </label>
              <p className="mt-1 text-xs text-[#666B75]">
                Responding with the {activeLens.label} lens (change anytime in Step 1 above).
              </p>

              <textarea
                id="wayfinder-input"
                rows={3}
                maxLength={600}
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Example: I am an artist curious how math can stay honest without feeling cold..."
                className="mt-4 w-full px-4 py-3 text-sm leading-[1.6] text-[#181A1F] bg-[#F6F4EF] rounded-lg hairline-all resize-y focus:outline-2 focus:outline-[#1B4D89]"
              />

              <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
                <span className="text-xs text-[#666B75] tabular-nums">
                  {question.length} / 600 characters
                </span>
                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[42px] text-xs font-semibold text-white bg-[#181A1F] rounded-md hover:bg-[#2C303A] transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Finding your path…
                    </>
                  ) : (
                    <>
                      <Send className="w-3.5 h-3.5" />
                      Guide Me
                    </>
                  )}
                </button>
              </div>

              {!reply && !error && !loading && (
                <div className="mt-6 pt-5 hairline-t flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#666B75]">
                  <span>Replies map strictly to verified rooms in both labs.</span>
                  <span className="font-mono whitespace-nowrap shrink-0">store: false · self_certified = 0</span>
                </div>
              )}

              {error && (
                <div
                  role="alert"
                  className="mt-5 p-4 rounded-lg bg-[#FAF0EB] text-sm text-[#7C2D12] leading-[1.55]"
                >
                  {error}
                </div>
              )}

              {reply && (
                <div className="mt-6 pt-6 hairline-t" aria-live="polite">
                  <p className="font-display text-lg font-medium text-[#181A1F]">
                    {reply.greeting}
                  </p>
                  <p className="mt-2.5 text-sm leading-[1.68] text-[#52565F]">
                    {reply.answer}
                  </p>

                  {reply.recommendedStops.length > 0 && (
                    <div className="mt-5 divide-y divide-[#181A1F]/10 hairline-t hairline-b">
                      {reply.recommendedStops.map((stop) => {
                        const dest = LAB_DESTINATIONS.find((d) => d.id === stop.destinationId);
                        if (!dest) return null;
                        const isSaved = savedIds.includes(dest.id);
                        const isCqnl = dest.lab === 'cqnl';
                        return (
                          <div key={dest.id} className="py-4">
                            <div className="flex flex-wrap items-baseline justify-between gap-2">
                              <span className="text-sm font-semibold text-[#181A1F]">
                                {dest.title}
                              </span>
                              <span
                                className={`text-xs font-semibold ${
                                  isCqnl ? 'text-[#1B4D89]' : 'text-[#1B6B56]'
                                }`}
                              >
                                {dest.labName} · {dest.minutes} min
                              </span>
                            </div>
                            <p className="mt-1 text-xs leading-[1.6] text-[#52565F]">
                              {stop.reason}
                            </p>
                            <p className="mt-1 text-xs leading-[1.55] text-[#181A1F]">
                              First step: {stop.firstStep}
                            </p>
                            <div className="mt-2.5 flex flex-wrap items-center gap-4 text-xs">
                              <button
                                type="button"
                                onClick={() => onToggleSave(dest.id)}
                                className="inline-flex items-center gap-1 font-medium text-[#52565F] hover:text-[#181A1F] cursor-pointer"
                              >
                                {isSaved ? (
                                  <BookmarkCheck className="w-3.5 h-3.5" />
                                ) : (
                                  <Bookmark className="w-3.5 h-3.5" />
                                )}
                                {isSaved ? 'Saved in Passport' : 'Save to Passport'}
                              </button>
                              <button
                                type="button"
                                onClick={() => onInspect(dest)}
                                className="font-medium text-[#52565F] hover:text-[#181A1F] underline underline-offset-4 cursor-pointer"
                              >
                                Details
                              </button>
                              <a
                                href={dest.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className={`inline-flex items-center gap-1 font-semibold hover:underline underline-offset-4 ${
                                  isCqnl ? 'text-[#1B4D89]' : 'text-[#1B6B56]'
                                }`}
                              >
                                Open Lab
                                <ArrowUpRight className="w-3.5 h-3.5" />
                              </a>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {reply.followUpQuestion && (
                    <p className="mt-4 font-display italic text-sm text-[#52565F]">
                      {reply.followUpQuestion}
                    </p>
                  )}
                </div>
              )}
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
