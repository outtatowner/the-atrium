import { ArrowUpRight, Bookmark, BookmarkCheck, CheckCircle2, Circle, X } from 'lucide-react';
import { useEffect } from 'react';
import { LabDestination, LensId } from '../lib/labCatalog';

interface DestinationModalProps {
  destination: LabDestination | null;
  lens: LensId;
  isSaved: boolean;
  isVisited: boolean;
  onClose: () => void;
  onToggleSave: (id: string) => void;
  onToggleVisited: (id: string) => void;
}

export function DestinationModal({
  destination,
  lens,
  isSaved,
  isVisited,
  onClose,
  onToggleSave,
  onToggleVisited,
}: DestinationModalProps) {
  useEffect(() => {
    if (!destination) return;
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [destination, onClose]);

  if (!destination) return null;
  const isCqnl = destination.lab === 'cqnl';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#181A1F]/45 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dest-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl bg-white rounded-xl p-7 md:p-8 atrium-shadow max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="text-xs text-[#52565F]">
            <span className={`font-semibold ${isCqnl ? 'text-[#1B4D89]' : 'text-[#1B6B56]'}`}>
              {destination.labName}
            </span>
            <span className="mx-2" aria-hidden="true">·</span>
            <span className="tabular-nums">{destination.minutes} min</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close room details"
            className="p-2 -m-2 text-[#52565F] hover:text-[#181A1F] rounded-md cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <h3
          id="dest-modal-title"
          className="font-display text-2xl sm:text-3xl font-medium text-[#181A1F] mt-2"
        >
          {destination.title}
        </h3>

        <p className="mt-1 font-mono text-xs text-[#666B75]">
          Where to find it: {destination.navPath}
        </p>

        <p className="mt-4 text-sm leading-[1.68] text-[#181A1F]">
          {destination.lensNotes[lens]}
        </p>

        <p className="mt-3 text-sm leading-[1.65] text-[#52565F]">
          {destination.summary}
        </p>

        <div className="mt-5 pt-4 hairline-t">
          <p className="text-xs font-semibold text-[#181A1F] mb-2">Inside this room</p>
          <ul className="space-y-1.5 text-sm text-[#52565F]">
            {destination.whatIsInside.map((item) => (
              <li key={item} className="flex items-start gap-2">
                <span className="text-[#666B75] select-none" aria-hidden="true">—</span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-5 pt-4 hairline-t">
          <p className="text-xs font-semibold text-[#181A1F]">First tiny experiment</p>
          <p className="mt-1 text-sm text-[#52565F]">{destination.firstTry}</p>
        </div>

        {destination.mirrorLinks && destination.mirrorLinks.length > 0 && (
          <div className="mt-5 pt-4 hairline-t flex flex-wrap items-center gap-3 text-xs">
            <span className="font-semibold text-[#52565F]">Direct artifacts:</span>
            {destination.mirrorLinks.map((link) => (
              <a
                key={link.url}
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#1B4D89] hover:underline underline-offset-4"
              >
                {link.label}
              </a>
            ))}
          </div>
        )}

        <div className="mt-7 pt-5 hairline-t flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onToggleSave(destination.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                isSaved
                  ? 'bg-[#ECE8E0] text-[#181A1F]'
                  : 'bg-[#F6F4EF] text-[#52565F] hover:text-[#181A1F]'
              }`}
            >
              {isSaved ? <BookmarkCheck className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
              {isSaved ? 'Saved' : 'Save'}
            </button>
            <button
              type="button"
              onClick={() => onToggleVisited(destination.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                isVisited
                  ? 'bg-[#E8F3EF] text-[#1B6B56]'
                  : 'bg-[#F6F4EF] text-[#52565F] hover:text-[#181A1F]'
              }`}
            >
              {isVisited ? <CheckCircle2 className="w-4 h-4" /> : <Circle className="w-4 h-4" />}
              {isVisited ? 'Visited' : 'Mark visited'}
            </button>
          </div>

          <a
            href={destination.url}
            target="_blank"
            rel="noopener noreferrer"
            className={`inline-flex items-center gap-1.5 px-5 py-2.5 min-h-[40px] text-xs font-semibold text-white rounded-md transition-colors whitespace-nowrap ${
              isCqnl
                ? 'bg-[#1B4D89] hover:bg-[#153D6E]'
                : 'bg-[#1B6B56] hover:bg-[#145342]'
            }`}
          >
            Open {destination.labName}
            <ArrowUpRight className="w-4 h-4" />
          </a>
        </div>
      </div>
    </div>
  );
}
