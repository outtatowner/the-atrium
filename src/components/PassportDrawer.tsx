import { ArrowUpRight, CheckCircle2, Circle, Copy, RotateCcw, Trash2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { PassportState, formatPassportItinerary } from '../lib/compass';
import { LAB_DESTINATIONS } from '../lib/labCatalog';

interface PassportDrawerProps {
  open: boolean;
  passport: PassportState;
  onClose: () => void;
  onToggleSave: (id: string) => void;
  onToggleVisited: (id: string) => void;
  onReset: () => void;
}

export function PassportDrawer({
  open,
  passport,
  onClose,
  onToggleSave,
  onToggleVisited,
  onReset,
}: PassportDrawerProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const savedDestinations = LAB_DESTINATIONS.filter((d) => passport.savedIds.includes(d.id));
  const visitedCount = savedDestinations.filter((d) => passport.visitedIds.includes(d.id)).length;

  async function copyItinerary() {
    const text = formatPassportItinerary(passport);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#181A1F]/40 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="passport-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-[#F6F4EF] h-full p-7 flex flex-col justify-between overflow-y-auto atrium-shadow"
        onClick={(e) => e.stopPropagation()}
      >
        <div>
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-[#52565F]">
                Stored only in this browser
              </p>
              <h2
                id="passport-title"
                className="font-display text-2xl font-medium text-[#181A1F] mt-1"
              >
                Discovery Passport
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Discovery Passport"
              className="p-2 -m-2 text-[#52565F] hover:text-[#181A1F] rounded-md cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <p className="mt-2 text-xs text-[#52565F] tabular-nums">
            {savedDestinations.length} saved · {visitedCount} visited · Zero login required
          </p>

          {savedDestinations.length === 0 ? (
            <div className="mt-8 p-6 bg-white rounded-lg hairline-all text-sm text-[#52565F] leading-[1.6]">
              Your passport is empty. Save any stop from the Discovery Compass, the Twin Labs
              directory, or the Wayfinder desk to build your own reading list.
            </div>
          ) : (
            <div className="mt-6 space-y-3">
              {savedDestinations.map((dest) => {
                const isVisited = passport.visitedIds.includes(dest.id);
                const isCqnl = dest.lab === 'cqnl';
                return (
                  <div
                    key={dest.id}
                    className="bg-white rounded-lg p-4 hairline-all"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p
                          className={`text-xs font-semibold ${
                            isCqnl ? 'text-[#1B4D89]' : 'text-[#1B6B56]'
                          }`}
                        >
                          {dest.labName} · <span className="tabular-nums">{dest.minutes} min</span>
                        </p>
                        <h3 className="text-sm font-semibold text-[#181A1F] mt-0.5">
                          {dest.title}
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => onToggleSave(dest.id)}
                        aria-label={`Remove ${dest.title} from Passport`}
                        className="p-1.5 text-[#666B75] hover:text-[#9A3412] rounded cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="mt-3 pt-3 hairline-t flex items-center justify-between gap-3 text-xs">
                      <button
                        type="button"
                        onClick={() => onToggleVisited(dest.id)}
                        className={`inline-flex items-center gap-1.5 font-medium cursor-pointer ${
                          isVisited ? 'text-[#1B6B56]' : 'text-[#52565F] hover:text-[#181A1F]'
                        }`}
                      >
                        {isVisited ? (
                          <CheckCircle2 className="w-4 h-4" />
                        ) : (
                          <Circle className="w-4 h-4" />
                        )}
                        {isVisited ? 'Visited' : 'Mark visited'}
                      </button>
                      <a
                        href={dest.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-[#181A1F] hover:underline underline-offset-4"
                      >
                        Open
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="mt-8 pt-5 hairline-t flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={copyItinerary}
            className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[40px] text-xs font-semibold text-white bg-[#181A1F] rounded-md hover:bg-[#2C303A] transition-colors cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5" />
            {copied ? 'Copied!' : 'Copy Itinerary'}
          </button>

          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] text-xs font-medium text-[#52565F] hover:text-[#181A1F] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>
      </div>
    </div>
  );
}
