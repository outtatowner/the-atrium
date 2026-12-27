import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { isMuted, playChime, playCompletionChord, playMismatch, setMuted } from '../../game/audio';
import { COLOR_MAP, getPuzzleById, PUZZLES } from '../../game/puzzles';
import {
  applyAutofillChannel,
  applyFacetMove,
  computeStats,
  createEmptySaveState,
  findNextIncompleteColor,
  loadAllSaves,
  persistAllSaves,
  resetRunPreservingBest,
} from '../../game/rules';
import { ProjectionMode, PuzzleSaveState, RotationAngles } from '../../game/types';
import { CompletionModal } from './CompletionModal';
import { ManifoldCanvas, ManifoldCanvasHandle } from './ManifoldCanvas';
import { PaletteDock } from './PaletteDock';
import { TopHud } from './TopHud';
import { ViewPopover } from './ViewPopover';

interface CovalentArcadeModalProps {
  open: boolean;
  initialPuzzleId?: string;
  onClose: () => void;
}

export function CovalentArcadeModal({
  open,
  initialPuzzleId,
  onClose,
}: CovalentArcadeModalProps) {
  const [saves, setSaves] = useState<Record<string, PuzzleSaveState>>(() => loadAllSaves());
  const [activePuzzleId, setActivePuzzleId] = useState<string>(initialPuzzleId ?? PUZZLES[0].id);
  const [selectedColorId, setSelectedColorId] = useState<number>(() => {
    const first = getPuzzleById(initialPuzzleId ?? PUZZLES[0].id);
    const initialStats = computeStats(first, loadAllSaves()[first.id] ?? createEmptySaveState());
    return findNextIncompleteColor(initialStats.remainingByColor, 8) ?? 1;
  });

  const [showNumbers, setShowNumbers] = useState<boolean>(true);
  const [showAura, setShowAura] = useState<boolean>(true);
  const [autoOrbit, setAutoOrbit] = useState<boolean>(false);
  const [projection, setProjection] = useState<ProjectionMode>('perspective');
  const [muted, setMutedState] = useState<boolean>(() => isMuted());
  const [viewOpen, setViewOpen] = useState<boolean>(false);
  const [flashColorId, setFlashColorId] = useState<number | null>(null);
  const [showCompletionModal, setShowCompletionModal] = useState<boolean>(false);

  const activePuzzle = useMemo(() => getPuzzleById(activePuzzleId), [activePuzzleId]);
  const [angles, setAngles] = useState<RotationAngles>(() => ({ ...activePuzzle.defaultAngles }));

  const activeSave = useMemo(
    () => saves[activePuzzle.id] ?? createEmptySaveState(),
    [saves, activePuzzle.id]
  );
  const stats = useMemo(() => computeStats(activePuzzle, activeSave), [activePuzzle, activeSave]);

  const canvasRef = useRef<ManifoldCanvasHandle>(null);
  const flashTimerRef = useRef<number | null>(null);
  const selectedColorRef = useRef(selectedColorId);
  selectedColorRef.current = selectedColorId;
  const savesRef = useRef(saves);
  savesRef.current = saves;

  // Sync optional initial puzzle id when modal opens
  useEffect(() => {
    if (!open || !initialPuzzleId) return;
    const next = getPuzzleById(initialPuzzleId);
    setActivePuzzleId(next.id);
    setAngles({ ...next.defaultAngles });
    setShowCompletionModal(false);
    setViewOpen(false);
    const loaded = loadAllSaves();
    savesRef.current = loaded;
    setSaves(loaded);
    const nextStats = computeStats(next, loaded[next.id] ?? createEmptySaveState());
    const nextColor = findNextIncompleteColor(nextStats.remainingByColor, 8);
    if (nextColor !== null) setSelectedColorId(nextColor);
  }, [open, initialPuzzleId]);

  // Isolate body scroll & expose arcade state only while fullscreen cabinet is open
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.body.dataset.state = showCompletionModal ? 'gameover' : 'playing';
    document.body.dataset.puzzle = activePuzzle.id;
    document.body.dataset.progress = String(stats.percent);
    document.body.dataset.selectedColor = String(selectedColorId);

    return () => {
      document.body.style.overflow = prevOverflow;
      delete document.body.dataset.state;
      delete document.body.dataset.puzzle;
      delete document.body.dataset.progress;
      delete document.body.dataset.selectedColor;
    };
  }, [open, showCompletionModal, activePuzzle.id, stats.percent, selectedColorId]);

  // Persist progress smoothly to localStorage
  useEffect(() => {
    persistAllSaves(saves);
  }, [saves]);

  // Elapsed gameplay timer (ticks only while open & incomplete)
  useEffect(() => {
    if (!open || stats.isComplete || showCompletionModal) return;
    const id = window.setInterval(() => {
      setSaves((prev) => {
        const cur = prev[activePuzzle.id] ?? createEmptySaveState();
        if (cur.completed) return prev;
        return {
          ...prev,
          [activePuzzle.id]: {
            ...cur,
            elapsedSec: cur.elapsedSec + 1,
          },
        };
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [open, activePuzzle.id, stats.isComplete, showCompletionModal]);

  const triggerFlash = useCallback((colorId: number) => {
    setFlashColorId(colorId);
    if (flashTimerRef.current !== null) {
      window.clearTimeout(flashTimerRef.current);
    }
    flashTimerRef.current = window.setTimeout(() => {
      setFlashColorId(null);
      flashTimerRef.current = null;
    }, 420);
  }, []);

  const selectPuzzle = useCallback((id: string) => {
    const next = getPuzzleById(id);
    setActivePuzzleId(next.id);
    setShowCompletionModal(false);
    setViewOpen(false);
    setAngles({ ...next.defaultAngles });

    const nextStats = computeStats(next, savesRef.current[next.id] ?? createEmptySaveState());
    if ((nextStats.remainingByColor[selectedColorRef.current] ?? 0) === 0) {
      const auto = findNextIncompleteColor(nextStats.remainingByColor, selectedColorRef.current);
      if (auto !== null) setSelectedColorId(auto);
    }
  }, []);

  const handleSelectColor = useCallback((colorId: number) => {
    setSelectedColorId(colorId);
    const channel = COLOR_MAP[colorId];
    if (channel) {
      playChime(channel.frequency, 0);
    }
  }, []);

  const handleAttemptFacet = useCallback(
    (facetId: string, isDragPaint: boolean): 'matched' | 'mismatch' | 'already-aligned' => {
      const cur = savesRef.current[activePuzzle.id] ?? createEmptySaveState();
      const result = applyFacetMove(activePuzzle, cur, facetId, selectedColorRef.current);
      if (result.kind === 'already-aligned') {
        return 'already-aligned';
      }

      const nextSaves = {
        ...savesRef.current,
        [activePuzzle.id]: result.nextState,
      };
      savesRef.current = nextSaves;
      setSaves(nextSaves);

      if (result.kind === 'matched') {
        const cadence = activePuzzle.cadence;
        const alignedCount = Object.keys(result.nextState.aligned).length;
        const targetFreq =
          cadence.length > 0
            ? cadence[(alignedCount - 1) % cadence.length]
            : COLOR_MAP[result.targetColorId]?.frequency ?? 440;
        playChime(targetFreq, result.nextState.streak);

        if (result.justCompleted) {
          playCompletionChord(activePuzzle.cadence);
          window.setTimeout(() => setShowCompletionModal(true), 450);
        } else if (result.channelCleared && !isDragPaint) {
          const nextStats = computeStats(activePuzzle, result.nextState);
          const nextColor = findNextIncompleteColor(
            nextStats.remainingByColor,
            selectedColorRef.current
          );
          if (nextColor !== null) setSelectedColorId(nextColor);
        }
      } else {
        playMismatch();
        triggerFlash(result.targetColorId);
      }

      return result.kind;
    },
    [activePuzzle, triggerFlash]
  );

  const handleFillChannel = useCallback(() => {
    const colorId = selectedColorRef.current;
    const channel = COLOR_MAP[colorId];
    const cur = savesRef.current[activePuzzle.id] ?? createEmptySaveState();
    const result = applyAutofillChannel(activePuzzle, cur, colorId);
    if (result.filledIds.length === 0) return;

    const nextSaves = {
      ...savesRef.current,
      [activePuzzle.id]: result.nextState,
    };
    savesRef.current = nextSaves;
    setSaves(nextSaves);

    if (channel) {
      playChime(channel.frequency, 2);
      canvasRef.current?.triggerBurstIds(result.filledIds, channel.hex);
    }

    if (result.justCompleted) {
      playCompletionChord(activePuzzle.cadence);
      setViewOpen(false);
      window.setTimeout(() => setShowCompletionModal(true), 450);
    } else {
      const nextStats = computeStats(activePuzzle, result.nextState);
      const nextColor = findNextIncompleteColor(nextStats.remainingByColor, colorId);
      if (nextColor !== null) setSelectedColorId(nextColor);
    }
  }, [activePuzzle]);

  const handleResetPuzzle = useCallback(() => {
    const cur = savesRef.current[activePuzzle.id] ?? createEmptySaveState();
    const nextSaves = {
      ...savesRef.current,
      [activePuzzle.id]: resetRunPreservingBest(cur),
    };
    savesRef.current = nextSaves;
    setSaves(nextSaves);
    setShowCompletionModal(false);
    setViewOpen(false);
    const firstStats = computeStats(activePuzzle, createEmptySaveState());
    const nextColor = findNextIncompleteColor(firstStats.remainingByColor, 8);
    if (nextColor !== null) setSelectedColorId(nextColor);
  }, [activePuzzle]);

  const handleResetView = useCallback(() => {
    canvasRef.current?.resetCamera();
    setAngles({ ...activePuzzle.defaultAngles });
  }, [activePuzzle.defaultAngles]);

  const handleChangeAngle = useCallback((plane: keyof RotationAngles, value: number) => {
    setAutoOrbit(false);
    setAngles((prev) => ({ ...prev, [plane]: value }));
    canvasRef.current?.setAngle(plane, value);
  }, []);

  const handleToggleMute = useCallback(() => {
    setMutedState((prev) => {
      const next = !prev;
      setMuted(next);
      return next;
    });
  }, []);

  const nextPuzzle = useMemo(() => {
    const idx = PUZZLES.findIndex((p) => p.id === activePuzzle.id);
    return PUZZLES[(idx + 1) % PUZZLES.length];
  }, [activePuzzle.id]);

  // Scoped keyboard shortcuts — active ONLY while Covalent cabinet is open
  useEffect(() => {
    if (!open) return;

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'SELECT' || target.tagName === 'TEXTAREA')
      ) {
        return;
      }

      if (e.key >= '1' && e.key <= '8') {
        const num = Number(e.key);
        if ((stats.totalByColor[num] ?? 0) > 0) {
          handleSelectColor(num);
        }
        return;
      }

      const k = e.key.toLowerCase();
      if (k === 'h') {
        setShowAura((v) => !v);
      } else if (k === 'n') {
        setShowNumbers((v) => !v);
      } else if (k === 'o' || e.key === ' ') {
        e.preventDefault();
        setAutoOrbit((v) => !v);
      } else if (k === 'm') {
        handleToggleMute();
      } else if (k === 'r') {
        handleResetView();
      } else if (e.key === 'Escape') {
        if (viewOpen) setViewOpen(false);
        else if (showCompletionModal) setShowCompletionModal(false);
        else onClose();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    open,
    stats.totalByColor,
    handleSelectColor,
    handleToggleMute,
    handleResetView,
    viewOpen,
    showCompletionModal,
    onClose,
  ]);

  if (!open) return null;

  const activeColor = COLOR_MAP[selectedColorId] ?? COLOR_MAP[1];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Covalent 4D Spectral Geometry Arcade"
      className="fixed inset-0 z-50 h-[100dvh] w-[100dvw] flex flex-col bg-[#05070b] text-[#eef2f6] overflow-hidden select-none touch-none font-sans"
    >
      <TopHud
        puzzles={PUZZLES}
        activePuzzle={activePuzzle}
        saves={saves}
        stats={stats}
        score={activeSave.score}
        streak={activeSave.streak}
        elapsedSec={activeSave.elapsedSec}
        showNumbers={showNumbers}
        showAura={showAura}
        autoOrbit={autoOrbit}
        muted={muted}
        viewOpen={viewOpen}
        onBackToAtrium={onClose}
        onSelectPuzzle={selectPuzzle}
        onToggleNumbers={() => setShowNumbers((v) => !v)}
        onToggleAura={() => setShowAura((v) => !v)}
        onToggleOrbit={() => setAutoOrbit((v) => !v)}
        onToggleMute={handleToggleMute}
        onToggleView={() => setViewOpen((v) => !v)}
        onResetView={handleResetView}
      />

      <div className="relative flex-1 min-h-0 overflow-hidden">
        <ManifoldCanvas
          ref={canvasRef}
          puzzle={activePuzzle}
          aligned={activeSave.aligned}
          selectedColorId={selectedColorId}
          showNumbers={showNumbers}
          showAura={showAura}
          autoOrbit={autoOrbit}
          isComplete={stats.isComplete}
          projection={projection}
          onAttemptFacet={handleAttemptFacet}
          onAnglesChange={setAngles}
        />

        <p className="pointer-events-none absolute bottom-3 left-4 hidden sm:block text-[11px] text-[#5e6c82]">
          Click to align · Drag to orbit · Shift-drag to pan · Scroll to zoom · Esc to return
        </p>

        <ViewPopover
          open={viewOpen}
          angles={angles}
          projection={projection}
          selectedColorName={activeColor.shortName}
          selectedColorHex={activeColor.hex}
          selectedRemaining={stats.remainingByColor[selectedColorId] ?? 0}
          onClose={() => setViewOpen(false)}
          onChangeAngle={handleChangeAngle}
          onChangeProjection={setProjection}
          onFillChannel={handleFillChannel}
          onResetView={handleResetView}
          onResetPuzzle={handleResetPuzzle}
        />
      </div>

      <PaletteDock
        selectedColorId={selectedColorId}
        remainingByColor={stats.remainingByColor}
        totalByColor={stats.totalByColor}
        flashColorId={flashColorId}
        onSelectColor={handleSelectColor}
      />

      <CompletionModal
        open={showCompletionModal}
        puzzleName={activePuzzle.name}
        nextPuzzleName={nextPuzzle.shortName}
        score={activeSave.score}
        elapsedSec={activeSave.elapsedSec}
        accuracy={stats.accuracy}
        onNextPuzzle={() => selectPuzzle(nextPuzzle.id)}
        onReplay={handleResetPuzzle}
        onClose={() => setShowCompletionModal(false)}
      />
    </div>
  );
}
