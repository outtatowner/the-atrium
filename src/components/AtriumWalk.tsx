import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Gamepad2,
  HelpCircle,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  FaceActionResult,
  FaceId,
  FaceState,
  LAB_FACES,
  WalkProgressState,
  evaluateFaceAction,
  loadWalkProgress,
  persistWalkProgress,
  summarizeWalkProgress,
} from '../lib/atriumWalk';
import { LAB_DESTINATIONS, LENS_OPTIONS, LabDestination, LensId } from '../lib/labCatalog';

interface AtriumWalkProps {
  lens: LensId;
  onChangeLens: (lens: LensId) => void;
  onInspectRoom: (destination: LabDestination) => void;
  onLaunchArcadeGame: (game: 'signal' | 'quorum' | 'covalent') => void;
}

export function AtriumWalk({
  lens,
  onChangeLens,
  onInspectRoom,
  onLaunchArcadeGame,
}: AtriumWalkProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [progress, setProgress] = useState<WalkProgressState>(() => loadWalkProgress());
  const [lastResults, setLastResults] = useState<Partial<Record<FaceId, FaceActionResult>>>({});

  const activeFace = LAB_FACES[activeIndex] ?? LAB_FACES[0];
  const activeLens = LENS_OPTIONS.find((l) => l.id === lens) ?? LENS_OPTIONS[1];
  const voice = activeFace.voices[lens];
  const faceState: FaceState = progress.states[activeFace.id] ?? 'atrium';

  const activeResult = useMemo(() => {
    if (faceState === 'atrium') return null;
    if (lastResults[activeFace.id]?.state === faceState) {
      return lastResults[activeFace.id]!;
    }
    return evaluateFaceAction(activeFace.id, faceState === 'questioned' ? 'question' : 'breach');
  }, [activeFace.id, faceState, lastResults]);

  const summary = useMemo(() => summarizeWalkProgress(progress), [progress]);

  useEffect(() => {
    persistWalkProgress(progress);
  }, [progress]);

  function selectFace(idx: number) {
    const bounded = (idx + LAB_FACES.length) % LAB_FACES.length;
    const target = LAB_FACES[bounded];
    setActiveIndex(bounded);
    setProgress((prev) =>
      prev.visitedIds.includes(target.id)
        ? prev
        : { ...prev, visitedIds: [...prev.visitedIds, target.id] }
    );
  }

  function runFaceAction(action: 'question' | 'breach') {
    const res = evaluateFaceAction(activeFace.id, action);
    setLastResults((prev) => ({ ...prev, [activeFace.id]: res }));
    setProgress((prev) => ({
      visitedIds: prev.visitedIds.includes(activeFace.id)
        ? prev.visitedIds
        : [...prev.visitedIds, activeFace.id],
      states: { ...prev.states, [activeFace.id]: res.state },
    }));
  }

  function restoreFace() {
    setProgress((prev) => ({
      ...prev,
      states: { ...prev.states, [activeFace.id]: 'atrium' },
    }));
  }

  function handleInspectLinkedRoom() {
    const found = LAB_DESTINATIONS.find((d) => d.id === activeFace.roomId);
    if (found) onInspectRoom(found);
  }

  const isCqnl = activeFace.lab === 'cqnl';
  const labAccentText = isCqnl ? 'text-[#1B4D89]' : 'text-[#1B6B56]';
  const labAccentBg = isCqnl ? 'bg-[#1B4D89] hover:bg-[#153D6E]' : 'bg-[#1B6B56] hover:bg-[#145242]';
  const labSoftBg = isCqnl ? 'bg-[#EBF1F8] text-[#1B4D89]' : 'bg-[#E8F3EF] text-[#1B6B56]';
  const labTopBorder = isCqnl ? 'border-t-[#1B4D89]' : 'border-t-[#1B6B56]';

  const panelBorder =
    faceState === 'breached'
      ? 'border-[#A62C3C]/55'
      : faceState === 'questioned'
        ? 'border-[#8F5414]/50'
        : 'border-[#181A1F]/12';

  return (
    <section
      id="atrium-walk"
      aria-label="The Atrium Walk through six lab faces"
      className="scroll-mt-16 py-10 md:py-12 bg-[#F6F4EF] hairline-b"
    >
      <div className="mx-auto max-w-[1200px] px-6">
        {/* Header & Live Walk Summary */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="max-w-[820px]">
            <p className="text-xs font-medium tracking-[0.12em] text-[#8F5414] mb-2">
              01. The Atrium Walk
            </p>
            <h2 className="font-display text-[clamp(1.65rem,2.6vw,2.2rem)] leading-[1.12] font-medium text-[#181A1F]">
              Walk both labs without leaving the atrium—until a face is questioned or breached.
            </h2>
            <p className="mt-2.5 text-sm leading-[1.6] text-[#52565F] max-w-[72ch]">
              Not everyone arrives as an engineer or mathematician, yet all stand equal under no
              masters and no slaves. Math adapts its voice across all six lab faces—challenge any
              face to open that lab directly.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono tabular-nums text-[#52565F] shrink-0 pb-0.5">
            <span>{summary.visited}/{summary.total} walked</span>
            <span aria-hidden="true" className="hidden sm:inline">·</span>
            <span className={summary.questioned > 0 ? 'text-[#8F5414] font-semibold' : ''}>
              {summary.questioned} questioned
            </span>
            <span aria-hidden="true" className="hidden sm:inline">·</span>
            <span className={summary.breached > 0 ? 'text-[#A62C3C] font-semibold' : ''}>
              {summary.breached} breached
            </span>
          </div>
        </div>

        {/* Adaptive Math Voice Selector (Synced to Passport Lens) */}
        <div className="mt-6 pt-4 hairline-t">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 mb-2">
            <span className="text-xs font-semibold text-[#181A1F]">
              Adaptive Math Voice ·{' '}
              <span className="font-normal text-[#52565F]">{activeLens.toneSummary}</span>
            </span>
            <span className="font-mono text-[11px] text-[#666B75]">
              Same invariant · adapted for {activeLens.label}
            </span>
          </div>

          <div
            role="radiogroup"
            aria-label="Adaptive math voice level"
            className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2"
          >
            {LENS_OPTIONS.map((opt) => {
              const selected = opt.id === lens;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => onChangeLens(opt.id)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer hairline-all text-left focus-visible:outline-2 focus-visible:outline-[#1B4D89] ${
                    selected
                      ? 'bg-[#181A1F] text-white'
                      : 'bg-white text-[#52565F] hover:text-[#181A1F] hover:bg-[#ECE8E0]/80'
                  }`}
                >
                  <span className="block font-semibold truncate">{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Six-Face Horizontal Gallery Rail */}
        <div
          role="tablist"
          aria-label="Six lab faces in the atrium"
          className="mt-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2"
        >
          {LAB_FACES.map((face, idx) => {
            const active = idx === activeIndex;
            const st = progress.states[face.id] ?? 'atrium';
            const visited = progress.visitedIds.includes(face.id);
            const railAccent =
              face.lab === 'cqnl' ? 'border-t-[#1B4D89]' : 'border-t-[#1B6B56]';
            const statusText =
              st === 'breached'
                ? 'Breached'
                : st === 'questioned'
                  ? 'Questioned'
                  : visited
                    ? 'Intact'
                    : 'Unvisited';
            const statusColor =
              st === 'breached'
                ? 'text-[#A62C3C]'
                : st === 'questioned'
                  ? 'text-[#8F5414]'
                  : 'text-[#666B75]';

            return (
              <button
                key={face.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => selectFace(idx)}
                className={`text-left px-3 py-2 rounded-lg border border-t-2 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#1B4D89] ${railAccent} ${
                  active
                    ? 'bg-white border-[#181A1F]/30 atrium-shadow'
                    : 'bg-[#ECE8E0]/50 border-[#181A1F]/10 hover:bg-white/80'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] text-[#52565F] tabular-nums">
                    {face.order}
                  </span>
                  <span className={`font-mono text-[10px] font-medium ${statusColor}`}>
                    {statusText}
                  </span>
                </div>
                <span className="block mt-0.5 text-[13px] font-semibold text-[#181A1F] truncate">
                  {face.shortTitle}
                </span>
                <span className="block text-[10px] text-[#666B75] truncate">
                  {face.labName}
                </span>
              </button>
            );
          })}
        </div>

        {/* Active Lab Face Chamber */}
        <article
          role="tabpanel"
          aria-label={`Face ${activeFace.order}: ${activeFace.title}`}
          className={`mt-4 bg-white rounded-xl border border-t-[3px] ${labTopBorder} ${panelBorder} atrium-shadow overflow-hidden`}
        >
          <div className="grid grid-cols-1 lg:grid-cols-12">
            {/* Left Side: Adaptive Face View (Stays Inside Atrium) */}
            <div className="lg:col-span-7 p-5 sm:p-6 lg:border-r lg:border-[#181A1F]/10 flex flex-col justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className={`font-mono text-[11px] font-semibold tracking-wide ${labAccentText}`}>
                    Face {activeFace.order} · {activeFace.wingLabel}
                  </span>
                  <span className="font-mono text-[11px] text-[#666B75]">
                    Atrium View · {activeLens.label} Lens
                  </span>
                </div>

                <h3 className="mt-1.5 font-display text-[clamp(1.55rem,2.4vw,2rem)] leading-[1.15] font-medium text-[#181A1F]">
                  {activeFace.title}
                </h3>

                {/* Adaptive Mathematical Expression Block */}
                <div className="mt-3.5 rounded-lg bg-[#F6F4EF] hairline-all px-4 py-3">
                  <span className="block font-mono text-[10px] uppercase tracking-[0.12em] text-[#666B75]">
                    Math adapts its message
                  </span>
                  <p className={`mt-1 font-mono text-base sm:text-lg font-semibold ${labAccentText}`}>
                    {voice.expression}
                  </p>
                </div>

                <h4 className="mt-4 text-sm sm:text-base font-semibold text-[#181A1F]">
                  {voice.headline}
                </h4>
                <p className="mt-1.5 text-sm leading-[1.65] text-[#52565F] max-w-[60ch]">
                  {voice.message}
                </p>
              </div>

              {/* Calm Navigation Footer */}
              <div className="pt-5 hairline-t flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => selectFace(activeIndex - 1)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-[#F6F4EF] hover:bg-[#ECE8E0] hairline-all text-xs font-medium text-[#181A1F] cursor-pointer whitespace-nowrap"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    Previous
                  </button>
                  <button
                    type="button"
                    onClick={() => selectFace(activeIndex + 1)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-[#F6F4EF] hover:bg-[#ECE8E0] hairline-all text-xs font-medium text-[#181A1F] cursor-pointer whitespace-nowrap"
                  >
                    Next Face
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => onLaunchArcadeGame(activeFace.arcadeGame)}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-xs font-semibold cursor-pointer whitespace-nowrap ${labSoftBg} hover:opacity-90`}
                >
                  <Gamepad2 className="w-3.5 h-3.5" />
                  Play {activeFace.arcadeLabel}
                </button>
              </div>
            </div>

            {/* Right Side: Question / Breach Threshold -> Enter Lab Direct */}
            <div
              className={`lg:col-span-5 p-5 sm:p-6 flex flex-col justify-between gap-3.5 ${
                faceState === 'breached'
                  ? 'bg-[#FDF4F5]'
                  : faceState === 'questioned'
                    ? 'bg-[#FBF7F0]'
                    : 'bg-[#FAF8F4]'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-semibold tracking-wide text-[#52565F]">
                    {faceState === 'breached'
                      ? 'FACE BREACHED · LAB DOOR OPEN'
                      : faceState === 'questioned'
                        ? 'FACE QUESTIONED · LAB DOOR OPEN'
                        : 'FACE INTACT · SAFE IN ATRIUM'}
                  </span>
                  {faceState !== 'atrium' && (
                    <button
                      type="button"
                      onClick={restoreFace}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[#52565F] hover:text-[#181A1F] cursor-pointer whitespace-nowrap"
                    >
                      <RotateCcw className="w-3 h-3" />
                      Restore
                    </button>
                  )}
                </div>

                <p className="mt-1.5 text-xs sm:text-[13px] leading-[1.55] text-[#52565F]">
                  {faceState === 'atrium'
                    ? 'Walk safely without opening the lab. Question an assumption or try breaking a rule to step straight inside.'
                    : activeFace.escalationReason}
                </p>

                {/* Action Triggers */}
                <div className="mt-3.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2">
                  <button
                    type="button"
                    aria-pressed={faceState === 'questioned'}
                    onClick={() => runFaceAction('question')}
                    className={`w-full text-left px-3.5 py-2.5 rounded-lg border transition-colors cursor-pointer flex items-start gap-2.5 ${
                      faceState === 'questioned'
                        ? 'bg-white border-[#8F5414] text-[#181A1F]'
                        : 'bg-white border-[#181A1F]/12 hover:border-[#8F5414]/60 text-[#181A1F]'
                    }`}
                  >
                    <HelpCircle className="w-4 h-4 text-[#8F5414] shrink-0 mt-0.5" />
                    <span className="text-xs leading-[1.4]">
                      <strong className="block font-semibold text-[#8F5414]">
                        Question this face
                      </strong>
                      {activeFace.questionPrompt}
                    </span>
                  </button>

                  <button
                    type="button"
                    aria-pressed={faceState === 'breached'}
                    onClick={() => runFaceAction('breach')}
                    className={`w-full text-left px-3.5 py-2.5 rounded-lg border transition-colors cursor-pointer flex items-start gap-2.5 ${
                      faceState === 'breached'
                        ? 'bg-white border-[#A62C3C] text-[#181A1F]'
                        : 'bg-white border-[#181A1F]/12 hover:border-[#A62C3C]/60 text-[#181A1F]'
                    }`}
                  >
                    <ShieldAlert className="w-4 h-4 text-[#A62C3C] shrink-0 mt-0.5" />
                    <span className="text-xs leading-[1.4]">
                      <strong className="block font-semibold text-[#A62C3C]">
                        Breach this face
                      </strong>
                      {activeFace.breachPrompt}
                    </span>
                  </button>
                </div>

                {/* Live Result & Fail-Closed Evidence */}
                {activeResult && (
                  <div
                    role="status"
                    aria-live="polite"
                    className={`mt-3 rounded-lg p-3 border ${
                      activeResult.state === 'breached'
                        ? 'bg-white border-[#A62C3C]/45'
                        : 'bg-white border-[#8F5414]/45'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span
                        className={`inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold ${
                          activeResult.state === 'breached'
                            ? 'text-[#A62C3C]'
                            : 'text-[#8F5414]'
                        }`}
                      >
                        <ShieldCheck className="w-3.5 h-3.5" />
                        Verdict: {activeResult.verdict}
                      </span>
                      <span className="font-mono text-[10px] text-[#666B75]">
                        fail-closed
                      </span>
                    </div>
                    <p className="text-xs leading-[1.5] text-[#181A1F]">
                      {activeResult.summary}
                    </p>
                    <p className="mt-1.5 font-mono text-[10px] leading-[1.45] text-[#52565F] break-words">
                      {activeResult.evidenceLine}
                    </p>
                  </div>
                )}
              </div>

              {/* Direct Lab Threshold Door */}
              <div className="pt-4 hairline-t flex flex-col gap-2">
                {activeResult ? (
                  <>
                    <a
                      href={activeResult.directLabUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`w-full py-3 px-4 rounded-md text-xs font-semibold text-white flex items-center justify-between gap-2 transition-colors ${labAccentBg}`}
                    >
                      <span>{activeResult.directLabTitle}</span>
                      <ArrowUpRight className="w-4 h-4 shrink-0" />
                    </a>
                    <button
                      type="button"
                      onClick={handleInspectLinkedRoom}
                      className="w-full py-2 px-3 rounded-md text-xs font-medium text-[#52565F] hover:text-[#181A1F] hover:bg-white/80 cursor-pointer transition-colors"
                    >
                      Preview room notes inside Atrium
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={handleInspectLinkedRoom}
                    className="w-full py-2.5 px-4 rounded-md bg-white hover:bg-[#ECE8E0]/60 hairline-all text-xs font-medium text-[#181A1F] flex items-center justify-between gap-2 cursor-pointer transition-colors"
                  >
                    <span>Linked room: {activeFace.roomTitle}</span>
                    <ArrowRight className="w-3.5 h-3.5 text-[#52565F]" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </article>
      </div>
    </section>
  );
}
