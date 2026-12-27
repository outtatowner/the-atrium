import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Gamepad2,
  Mic,
  MicOff,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { isMuted, playChime, playCompletionChord, setMuted } from '../../game/audio';
import { computeEnvelopeSeal } from '../../game/incryptPuzzle';
import {
  STORY_CHAPTERS,
  StoryProgressState,
  describeQuadbit,
  formatStoryTime,
  getActiveBeat,
  getTotalStoryDurationSec,
  loadStoryProgress,
  persistStoryProgress,
} from '../../lib/storyScript';
import { StoryCanvas, StoryCanvasState } from './StoryCanvas';

interface LivingStoryModalProps {
  open: boolean;
  onClose: () => void;
  onGoToWalk: () => void;
  onLaunchArcade: (game: 'signal' | 'quorum' | 'covalent') => void;
  onOpenWelcome: () => void;
}

const SEAL_WORD_POOL = [
  ['SUN', 'LEAF', 'WAVE'],
  ['SUN', 'STAR', 'WAVE'],
  ['0x4A', '0x1F', '0xC8'],
  ['0x4A', '0x1F', '0xC9'],
];

const INITIAL_WITNESSES: StoryCanvasState['witnesses'] = [
  { id: 'north', label: 'North', honest: true, selfCertified: false },
  { id: 'east', label: 'East', honest: false, selfCertified: false },
  { id: 'south', label: 'South', honest: true, selfCertified: false },
  { id: 'west', label: 'West', honest: true, selfCertified: false },
];

export function LivingStoryModal({
  open,
  onClose,
  onGoToWalk,
  onLaunchArcade,
  onOpenWelcome,
}: LivingStoryModalProps) {
  const [saved, setSaved] = useState<StoryProgressState>(() => loadStoryProgress());
  const [chapterIndex, setChapterIndex] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [voiceOn, setVoiceOn] = useState(true);
  const [chimesMuted, setChimesMuted] = useState<boolean>(() => isMuted());
  const [rate, setRate] = useState<0.9 | 1 | 1.2>(1);
  const [showDeepNote, setShowDeepNote] = useState(false);

  // Interactive per-chapter state
  const [sparks, setSparks] = useState<StoryCanvasState['sparks']>([]);
  const [quadbitValue, setQuadbitValue] = useState(2); // 0x2 ADD
  const [mathRaceSeed, setMathRaceSeed] = useState(() => performance.now());
  const [overflowPulseAt, setOverflowPulseAt] = useState(0);
  const [watermark, setWatermark] = useState(4);
  const [lastEpochPacket, setLastEpochPacket] =
    useState<StoryCanvasState['lastEpochPacket']>(null);
  const [sealVariant, setSealVariant] = useState(0);
  const [witnesses, setWitnesses] = useState<StoryCanvasState['witnesses']>(INITIAL_WITNESSES);
  const [forceHAttemptAt, setForceHAttemptAt] = useState(0);

  const lastSpokenBeatRef = useRef<string>('');
  const chapter = STORY_CHAPTERS[chapterIndex] ?? STORY_CHAPTERS[0];
  const progress01 = Math.min(1, elapsedSec / chapter.durationSec);
  const { index: beatIndex, beat: activeBeat } = useMemo(
    () => getActiveBeat(chapter, progress01),
    [chapter, progress01]
  );

  const totalDurationSec = useMemo(() => getTotalStoryDurationSec(), []);
  const elapsedOverallSec = useMemo(() => {
    let prior = 0;
    for (let i = 0; i < chapterIndex; i++) prior += STORY_CHAPTERS[i].durationSec;
    return prior + Math.min(chapter.durationSec, elapsedSec);
  }, [chapterIndex, elapsedSec, chapter.durationSec]);

  const stopSpeech = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore speech API errors in restricted contexts
      }
    }
  }, []);

  const speakText = useCallback(
    (text: string, speechKey: string) => {
      if (!open || !voiceOn || !playing) return;
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
      if (lastSpokenBeatRef.current === speechKey) return;
      lastSpokenBeatRef.current = speechKey;
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(text);
        utter.rate = Math.min(1.3, Math.max(0.85, rate * 0.96));
        utter.pitch = 1.0;
        const voices = window.speechSynthesis.getVoices();
        const preferred =
          voices.find((v) => /en/i.test(v.lang) && /natural|samantha|daniel|google|aria|ava/i.test(v.name)) ??
          voices.find((v) => /en[-_]US/i.test(v.lang)) ??
          voices.find((v) => /en/i.test(v.lang));
        if (preferred) utter.voice = preferred;
        window.speechSynthesis.speak(utter);
      } catch {
        // Gracefully stay silent if speech synthesis is blocked
      }
    },
    [open, voiceOn, playing, rate]
  );

  // Sync persistence
  useEffect(() => {
    persistStoryProgress(saved);
  }, [saved]);

  // Body scroll lock & initial auto-start chime when opening modal
  useEffect(() => {
    if (!open) {
      stopSpeech();
      setPlaying(false);
      return;
    }
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    setShowDeepNote(false);
    setMathRaceSeed(performance.now());
    lastSpokenBeatRef.current = '';

    return () => {
      document.body.style.overflow = prevOverflow;
      stopSpeech();
    };
  }, [open, stopSpeech]);

  // Narration timer loop (runs smoothly whether speechSynthesis exists or not)
  useEffect(() => {
    if (!open || !playing) return;
    const tickMs = 100;
    const id = window.setInterval(() => {
      setElapsedSec((prev) => {
        const next = prev + (tickMs / 1000) * rate;
        if (next >= chapter.durationSec) {
          setSaved((s) => ({
            lastChapterIndex: Math.min(STORY_CHAPTERS.length - 1, chapterIndex + 1),
            completedIds: s.completedIds.includes(chapter.id)
              ? s.completedIds
              : [...s.completedIds, chapter.id],
          }));
          if (chapterIndex < STORY_CHAPTERS.length - 1) {
            setChapterIndex((idx) => idx + 1);
            lastSpokenBeatRef.current = '';
            playChime(330 + (chapterIndex + 1) * 32, chapterIndex);
            return 0;
          }
          setPlaying(false);
          playCompletionChord([261.63, 329.63, 392.0, 523.25]);
          return chapter.durationSec;
        }
        return next;
      });
    }, tickMs);
    return () => window.clearInterval(id);
  }, [open, playing, rate, chapter.durationSec, chapter.id, chapterIndex]);

  // Trigger speech whenever the active beat changes while playing
  useEffect(() => {
    if (!open || !playing || !voiceOn) {
      if (!playing || !voiceOn) stopSpeech();
      return;
    }
    speakText(activeBeat.text, `${chapter.id}:${activeBeat.id}`);
  }, [open, playing, voiceOn, activeBeat.id, activeBeat.text, chapter.id, speakText, stopSpeech]);

  const jumpToChapter = useCallback(
    (idx: number) => {
      const clamped = Math.max(0, Math.min(STORY_CHAPTERS.length - 1, idx));
      stopSpeech();
      lastSpokenBeatRef.current = '';
      setChapterIndex(clamped);
      setElapsedSec(0);
      setShowDeepNote(false);
      setSaved((s) => ({ ...s, lastChapterIndex: clamped }));
      if (STORY_CHAPTERS[clamped].id === 'exact-math') {
        setMathRaceSeed(performance.now());
      }
      playChime(293.66 + clamped * 28, clamped);
    },
    [stopSpeech]
  );

  // Keyboard shortcuts while open
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT')) return;
      if (e.key === 'Escape') {
        stopSpeech();
        onClose();
      } else if (e.key === ' ') {
        e.preventDefault();
        setPlaying((p) => {
          if (p) stopSpeech();
          return !p;
        });
      } else if (e.key === 'ArrowRight') {
        jumpToChapter(chapterIndex + 1);
      } else if (e.key === 'ArrowLeft') {
        jumpToChapter(chapterIndex - 1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, chapterIndex, jumpToChapter, onClose, stopSpeech]);

  const handleTogglePlay = () => {
    if (chapterIndex === STORY_CHAPTERS.length - 1 && elapsedSec >= chapter.durationSec) {
      jumpToChapter(0);
      setPlaying(true);
      return;
    }
    setPlaying((p) => {
      if (p) stopSpeech();
      else lastSpokenBeatRef.current = '';
      return !p;
    });
  };

  const handleToggleChimes = () => {
    setChimesMuted((prev) => {
      const next = !prev;
      setMuted(next);
      return next;
    });
  };

  const handleToggleVoice = () => {
    setVoiceOn((prev) => {
      if (prev) stopSpeech();
      else lastSpokenBeatRef.current = '';
      return !prev;
    });
  };

  const handleCycleRate = () => {
    setRate((prev) => (prev === 1 ? 1.2 : prev === 1.2 ? 0.9 : 1));
  };

  // Interactive Canvas Callbacks
  const handleAddSpark = useCallback((nx: number, ny: number) => {
    setSparks((prev) => [...prev.slice(-14), { x: nx, y: ny, bornAt: performance.now() }]);
    playChime(392 + Math.round(nx * 180), 0);
  }, []);

  const handleToggleBit = useCallback((bitPos: number) => {
    setQuadbitValue((prev) => {
      const next = prev ^ (1 << bitPos);
      playChime(260 + next * 28, bitPos);
      return next;
    });
  }, []);

  const handleToggleWitness = useCallback((id: 'north' | 'east' | 'south' | 'west') => {
    setWitnesses((prev) =>
      prev.map((w) => {
        if (w.id !== id) return w;
        const nextHonest = !w.honest;
        playChime(nextHonest ? 440 : 220, 0);
        return { ...w, honest: nextHonest, selfCertified: false };
      })
    );
  }, []);

  if (!open) return null;

  const sealSymbols = SEAL_WORD_POOL[sealVariant];
  const sealEpoch = sealVariant >= 2 ? 12 : 1;
  const activeSealHex = computeEnvelopeSeal(sealSymbols, sealEpoch);
  const quadInfo = describeQuadbit(quadbitValue);
  const trustedCount = witnesses.filter((w) => w.honest && !w.selfCertified).length;

  const canvasState: StoryCanvasState = {
    chapterId: chapter.id,
    progress01,
    playing,
    sparks,
    quadbitValue,
    mathRaceSeed,
    overflowPulseAt,
    watermark,
    lastEpochPacket,
    sealSymbols,
    sealEpoch,
    witnesses,
    forceHAttemptAt,
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="From Quadbit to You — Narrated Animation Screening Room"
      className="fixed inset-0 z-50 h-[100dvh] w-[100dvw] flex flex-col bg-[#060910] text-[#F5F1E8] font-sans overflow-hidden"
    >
      {/* Top Screening Room Bar */}
      <header className="h-14 px-3 sm:px-5 bg-[#0A0F1A] border-b border-white/10 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <button
            type="button"
            onClick={() => {
              stopSpeech();
              onClose();
            }}
            aria-label="Back to Atrium"
            className="h-8 px-2.5 rounded-md bg-white/8 hover:bg-white/15 border border-white/15 text-xs font-medium text-[#F5F1E8] inline-flex items-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Atrium</span>
          </button>
          <span className="font-display text-sm sm:text-base font-medium text-white whitespace-nowrap truncate">
            <span className="sm:hidden">Quadbit Story</span>
            <span className="hidden sm:inline">From Quadbit to You</span>
          </span>
          <span className="hidden md:inline font-mono text-[11px] text-[#E7B963] tabular-nums whitespace-nowrap">
            Ch {chapter.order}/{STORY_CHAPTERS.length.toString().padStart(2, '0')} · {chapter.labTag}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setShowDeepNote((d) => !d)}
            aria-pressed={showDeepNote}
            className={`h-8 px-2.5 rounded-md border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              showDeepNote
                ? 'bg-[#E7B963] border-[#E7B963] text-[#14110B]'
                : 'bg-white/8 hover:bg-white/15 border-white/15 text-[#E5E0D5]'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Deep Note</span>
          </button>

          <button
            type="button"
            onClick={handleCycleRate}
            aria-label="Change narration speed"
            className="h-8 px-2 rounded-md bg-white/8 hover:bg-white/15 border border-white/15 font-mono text-[11px] text-[#E5E0D5] cursor-pointer tabular-nums"
          >
            {rate.toFixed(1)}×
          </button>

          <button
            type="button"
            onClick={handleToggleVoice}
            aria-label={voiceOn ? 'Mute voice narration' : 'Enable voice narration'}
            title={voiceOn ? 'Voice narration on' : 'Voice narration off'}
            className={`h-8 px-2 rounded-md border inline-flex items-center gap-1 text-[11px] font-medium cursor-pointer ${
              voiceOn
                ? 'bg-[#173A5A] border-[#38BDF8]/60 text-[#CBEAFE]'
                : 'bg-white/8 border-white/15 text-[#94A3B8]'
            }`}
          >
            {voiceOn ? <Mic className="w-3.5 h-3.5" /> : <MicOff className="w-3.5 h-3.5" />}
            <span className="hidden md:inline">Voice</span>
          </button>

          <button
            type="button"
            onClick={handleToggleChimes}
            aria-label={chimesMuted ? 'Unmute chimes' : 'Mute chimes'}
            title={chimesMuted ? 'Chimes muted' : 'Chimes on'}
            className="w-8 h-8 rounded-md bg-white/8 hover:bg-white/15 border border-white/15 flex items-center justify-center text-[#E5E0D5] cursor-pointer"
          >
            {chimesMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Main Animated Stage */}
      <div className="relative flex-1 min-h-0 flex flex-col">
        <div className="relative flex-1 min-h-0">
          <StoryCanvas
            state={canvasState}
            onAddSpark={handleAddSpark}
            onToggleBit={handleToggleBit}
            onToggleWitness={handleToggleWitness}
          />

          {/* Top-Left Chapter Title Overlay */}
          <div className="pointer-events-none absolute top-4 left-4 right-4 sm:left-6 sm:right-6 flex flex-wrap items-start justify-between gap-2">
            <div className="max-w-[600px]">
              <p className="font-mono text-[10px] sm:text-[11px] tracking-[0.14em] uppercase text-[#E7B963]">
                Chapter {chapter.order} · {chapter.labTag}
              </p>
              <h2 className="mt-1 font-display text-xl sm:text-2xl md:text-3xl leading-[1.12] font-medium text-white drop-shadow-sm">
                {chapter.title}
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-[#CBD5E1] hidden sm:block">
                {chapter.subtitle}
              </p>
            </div>
          </div>

          {/* Expandable Deep Note Panel */}
          {showDeepNote && (
            <aside
              aria-label="Deep technical note"
              className="absolute top-4 right-4 z-20 w-[min(360px,calc(100%-2rem))] rounded-xl bg-[#0C1422]/96 border border-[#E7B963]/45 p-4 shadow-2xl backdrop-blur-sm"
            >
              <div className="flex items-start justify-between gap-2">
                <p className="font-mono text-[10px] tracking-[0.12em] uppercase text-[#E7B963]">
                  Deep Note
                </p>
                <button
                  type="button"
                  onClick={() => setShowDeepNote(false)}
                  aria-label="Close deep note"
                  className="text-[#94A3B8] hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <h3 className="mt-1 font-display text-lg font-medium text-white">
                {chapter.deepNoteTitle}
              </h3>
              <p className="mt-2 px-2.5 py-1.5 rounded bg-black/40 border border-white/10 font-mono text-[11px] text-[#34D399] break-words">
                {chapter.deepNoteCode}
              </p>
              <p className="mt-2.5 text-xs leading-[1.6] text-[#CBD5E1]">
                {chapter.deepNoteBody}
              </p>
            </aside>
          )}
        </div>

        {/* Interactive Chapter Controls Strip */}
        <div className="px-4 sm:px-6 py-2.5 bg-[#090E18] border-t border-white/8 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <p className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs text-[#94A3B8]">
            <Sparkles className="w-3.5 h-3.5 text-[#E7B963] shrink-0" />
            <span>{chapter.interactionHint}</span>
          </p>

          <div className="flex flex-wrap items-center gap-1.5">
            {chapter.id === 'charter' && sparks.length > 0 && (
              <button
                type="button"
                onClick={() => setSparks([])}
                className="px-2.5 py-1 rounded bg-white/10 hover:bg-white/20 text-[11px] text-[#E5E0D5] cursor-pointer"
              >
                Clear Sparks ({sparks.length})
              </button>
            )}

            {chapter.id === 'quadbit' && (
              <>
                {[3, 2, 1, 0].map((bitPos) => {
                  const weight = 1 << bitPos;
                  const on = ((quadbitValue >> bitPos) & 1) === 1;
                  return (
                    <button
                      key={bitPos}
                      type="button"
                      onClick={() => handleToggleBit(bitPos)}
                      className={`px-2.5 py-1 rounded font-mono text-[11px] font-semibold border cursor-pointer tabular-nums ${
                        on
                          ? 'bg-[#15426B] border-[#38BDF8] text-white'
                          : 'bg-white/5 border-white/15 text-[#94A3B8]'
                      }`}
                    >
                      {weight}:{on ? '1' : '0'}
                    </button>
                  );
                })}
                <span className="font-mono text-[11px] text-[#34D399] ml-1">
                  {quadInfo.hex} {quadInfo.opcode?.name ?? 'RESV'}
                </span>
              </>
            )}

            {chapter.id === 'exact-math' && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setMathRaceSeed(performance.now());
                    playChime(392, 0);
                  }}
                  className="px-3 py-1 rounded bg-[#143D63] hover:bg-[#1C5487] border border-[#38BDF8]/60 text-[11px] font-semibold text-white cursor-pointer"
                >
                  Test 0.1 + 0.2
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOverflowPulseAt(performance.now());
                    playChime(293.66, 1);
                  }}
                  className="px-3 py-1 rounded bg-[#3A2B11] hover:bg-[#4F3B18] border border-[#E7B963]/60 text-[11px] font-semibold text-[#FDE68A] cursor-pointer"
                >
                  Push +10 (BAN3 Rail)
                </button>
              </>
            )}

            {chapter.id === 'epoch-fence' && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    const next = watermark + 1;
                    setWatermark(next);
                    setLastEpochPacket({ ticket: next, accepted: true, at: performance.now() });
                    playChime(523.25, 0);
                  }}
                  className="px-3 py-1 rounded bg-[#0E3F31] hover:bg-[#145946] border border-[#34D399]/60 text-[11px] font-semibold text-[#D1FAE5] cursor-pointer"
                >
                  Send Fresh #{watermark + 1}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLastEpochPacket({ ticket: 2, accepted: false, at: performance.now() });
                    playChime(220, 0);
                  }}
                  className="px-3 py-1 rounded bg-[#3F1622] hover:bg-[#571E2E] border border-[#FB7185]/60 text-[11px] font-semibold text-[#FFE4E6] cursor-pointer"
                >
                  Replay Stale #2
                </button>
              </>
            )}

            {chapter.id === 'avalanche-seal' && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setSealVariant((v) => (v + 1) % SEAL_WORD_POOL.length);
                    playChime(440, 0);
                  }}
                  className="px-3 py-1 rounded bg-[#0E3F31] hover:bg-[#145946] border border-[#34D399]/60 text-[11px] font-semibold text-[#D1FAE5] cursor-pointer"
                >
                  Swap One Word / Bit
                </button>
                <span className="font-mono text-[11px] text-[#E7B963] tabular-nums">
                  {activeSealHex}
                </span>
              </>
            )}

            {chapter.id === 'witness-quorum' && (
              <>
                {witnesses.map((w) => {
                  const ok = w.honest && !w.selfCertified;
                  return (
                    <button
                      key={w.id}
                      type="button"
                      onClick={() => handleToggleWitness(w.id)}
                      className={`px-2.5 py-1 rounded font-mono text-[11px] font-semibold border cursor-pointer ${
                        ok
                          ? 'bg-[#0E3F31] border-[#34D399]/60 text-[#D1FAE5]'
                          : 'bg-[#3F1622] border-[#FB7185]/60 text-[#FFE4E6]'
                      }`}
                    >
                      {w.label}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => {
                    setWitnesses((prev) =>
                      prev.map((w) =>
                        w.id === 'north' ? { ...w, selfCertified: !w.selfCertified } : w
                      )
                    );
                    playChime(246.94, 0);
                  }}
                  className="px-2.5 py-1 rounded bg-[#3A2B11] hover:bg-[#4F3B18] border border-[#E7B963]/50 font-mono text-[10px] text-[#FDE68A] cursor-pointer"
                >
                  Toggle self_cert=1
                </button>
                <span className="font-mono text-[11px] text-[#CBD5E1] tabular-nums">
                  {trustedCount}/4
                </span>
              </>
            )}

            {chapter.id === 'honest-gates' && (
              <button
                type="button"
                onClick={() => {
                  setForceHAttemptAt(performance.now());
                  playChime(220, 0);
                }}
                className="px-3 py-1 rounded bg-[#3A2B11] hover:bg-[#4F3B18] border border-[#E7B963]/60 text-[11px] font-semibold text-[#FDE68A] cursor-pointer"
              >
                Try to Force H = 1
              </button>
            )}

            {chapter.id === 'why-it-matters' && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    stopSpeech();
                    onGoToWalk();
                  }}
                  className="px-3 py-1 rounded bg-[#E7B963] hover:bg-[#F0C97D] text-[#15110A] text-[11px] font-semibold cursor-pointer"
                >
                  Walk 6 Lab Faces
                </button>
                <button
                  type="button"
                  onClick={() => {
                    stopSpeech();
                    onLaunchArcade('signal');
                  }}
                  className="px-2.5 py-1 rounded bg-[#143D63] border border-[#38BDF8]/60 text-[11px] font-medium text-white inline-flex items-center gap-1 cursor-pointer"
                >
                  <Gamepad2 className="w-3 h-3" />
                  Signal Gate
                </button>
                <button
                  type="button"
                  onClick={() => {
                    stopSpeech();
                    onLaunchArcade('quorum');
                  }}
                  className="px-2.5 py-1 rounded bg-[#0E3F31] border border-[#34D399]/60 text-[11px] font-medium text-white cursor-pointer"
                >
                  Quorum Seal
                </button>
                <button
                  type="button"
                  onClick={() => {
                    stopSpeech();
                    onOpenWelcome();
                  }}
                  className="px-2.5 py-1 rounded bg-white/10 hover:bg-white/20 text-[11px] text-white cursor-pointer"
                >
                  Welcome Guide
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Narration Caption & Scrubber Deck */}
      <footer className="bg-[#0B111E] border-t border-white/12 px-4 sm:px-6 pt-3.5 pb-4 shrink-0">
        <div className="mx-auto max-w-[1060px] space-y-3">
          {/* Live Synchronized Caption */}
          <div aria-live="polite" className="min-h-[3.1rem] flex items-center justify-center text-center">
            <p className="text-[13px] sm:text-[15px] leading-[1.6] text-[#F5F1E8] max-w-[78ch]">
              {activeBeat.text}
            </p>
          </div>

          {/* 8-Chapter Timeline Progress Bar */}
          <div className="grid grid-cols-8 gap-1.5" role="tablist" aria-label="Story chapters">
            {STORY_CHAPTERS.map((ch, i) => {
              const fill =
                i < chapterIndex ? 100 : i === chapterIndex ? Math.round(progress01 * 100) : 0;
              return (
                <button
                  key={ch.id}
                  type="button"
                  role="tab"
                  aria-selected={i === chapterIndex}
                  aria-label={`Chapter ${ch.order}: ${ch.title}`}
                  onClick={() => jumpToChapter(i)}
                  className="group py-1.5 cursor-pointer text-left"
                >
                  <span className="block h-1.5 rounded-full bg-white/12 overflow-hidden">
                    <span
                      className={`block h-full transition-all duration-150 ${
                        ch.accent === 'cobalt'
                          ? 'bg-[#38BDF8]'
                          : ch.accent === 'veridian'
                            ? 'bg-[#34D399]'
                            : 'bg-[#E7B963]'
                      }`}
                      style={{ width: `${fill}%` }}
                    />
                  </span>
                  <span
                    className={`hidden sm:block mt-1 font-mono text-[10px] truncate ${
                      i === chapterIndex ? 'text-white font-semibold' : 'text-[#64748B] group-hover:text-[#CBD5E1]'
                    }`}
                  >
                    {ch.order}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Transport Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="font-mono text-[11px] text-[#94A3B8] tabular-nums">
              {formatStoryTime(elapsedOverallSec)} / {formatStoryTime(totalDurationSec)}
              <span className="hidden sm:inline"> · Beat {beatIndex + 1}/{chapter.beats.length}</span>
            </span>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={chapterIndex === 0}
                onClick={() => jumpToChapter(chapterIndex - 1)}
                aria-label="Previous chapter"
                className="h-9 px-3 rounded-md bg-white/8 hover:bg-white/15 disabled:opacity-35 border border-white/12 text-xs text-white inline-flex items-center gap-1 cursor-pointer disabled:cursor-not-allowed"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Prev</span>
              </button>

              <button
                type="button"
                onClick={handleTogglePlay}
                className="h-9 px-5 rounded-md bg-[#E7B963] hover:bg-[#F1C97B] text-[#14110B] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                {chapterIndex === STORY_CHAPTERS.length - 1 && elapsedSec >= chapter.durationSec ? (
                  <>
                    <RotateCcw className="w-3.5 h-3.5" />
                    Replay Story
                  </>
                ) : playing ? (
                  <>
                    <Pause className="w-3.5 h-3.5 fill-current" />
                    Pause Story
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5 fill-current" />
                    {elapsedSec > 0 ? 'Resume Narration' : 'Play Narrated Story'}
                  </>
                )}
              </button>

              <button
                type="button"
                disabled={chapterIndex === STORY_CHAPTERS.length - 1}
                onClick={() => jumpToChapter(chapterIndex + 1)}
                aria-label="Next chapter"
                className="h-9 px-3 rounded-md bg-white/8 hover:bg-white/15 disabled:opacity-35 border border-white/12 text-xs text-white inline-flex items-center gap-1 cursor-pointer disabled:cursor-not-allowed"
              >
                <span className="hidden sm:inline">Next</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                stopSpeech();
                if (chapter.linkedAction.kind === 'walk') onGoToWalk();
                else if (chapter.linkedAction.kind === 'welcome') onOpenWelcome();
                else onLaunchArcade(chapter.linkedAction.game);
              }}
              className="hidden sm:inline-flex items-center gap-1.5 text-xs font-medium text-[#E7B963] hover:text-white cursor-pointer whitespace-nowrap"
            >
              {chapter.linkedAction.label}
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
