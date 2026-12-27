import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  ChevronRight,
  Eye,
  Flame,
  Gamepad2,
  Heart,
  Image as ImageIcon,
  Radio,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Terminal,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { untopiaSound } from '../../game/untopiaAudio';
import {
  ATRIUM_SAFEGUARDS,
  CODEX_ENTRIES,
  CalamityEvent,
  CalamityOption,
  INITIAL_PACKETS,
  PROCEDURAL_CALAMITIES,
  PeerPacket,
  StoryChoice,
  UNTOPIA_ASSETS,
  UntopiaSafeguardId,
} from '../../game/untopiaData';
import {
  UNTOPIA_SAVE_KEY,
  UntopiaSaveState,
  applyAtriumSafeguard,
  applyCalamityResolution,
  applyStoryChoice,
  createInitialUntopiaSave,
  getActiveStoryNode,
  getMoralBadge,
  parseUntopiaSave,
  restartNextCycle,
  stampUntopiaSeal,
} from '../../game/untopiaRules';
import { UntopiaCalamityModal, UntopiaCodexModal, UntopiaPeerModal } from './UnTopiaSubModals';

interface UnTopiaModalProps {
  open: boolean;
  onClose: () => void;
  onGoToWalk: () => void;
  onLaunchArcade: (game: 'signal' | 'quorum') => void;
}

type ThemeId = 'obsidian' | 'amber' | 'green';

function loadSave(): UntopiaSaveState {
  try {
    return parseUntopiaSave(window.localStorage.getItem(UNTOPIA_SAVE_KEY));
  } catch {
    return createInitialUntopiaSave();
  }
}

export function UnTopiaModal({
  open,
  onClose,
  onGoToWalk,
  onLaunchArcade,
}: UnTopiaModalProps) {
  const [save, setSave] = useState<UntopiaSaveState>(loadSave);
  const [paragraphIndex, setParagraphIndex] = useState(0);
  const [isAutoPlay, setIsAutoPlay] = useState(false);
  const [lastConsequence, setLastConsequence] = useState<string | null>(null);
  const [packets, setPackets] = useState<PeerPacket[]>(INITIAL_PACKETS);
  const [activeCalamity, setActiveCalamity] = useState<CalamityEvent | null>(null);
  const [peerOpen, setPeerOpen] = useState(false);
  const [codexOpen, setCodexOpen] = useState(false);
  const [theme, setTheme] = useState<ThemeId>('obsidian');
  const [droneOn, setDroneOn] = useState(false);

  const currentNode = getActiveStoryNode(save.currentNodeId);
  const { character } = save;
  const isAtEnd = paragraphIndex >= currentNode.narrative.length - 1;
  const moralBadge = getMoralBadge(character.moralScore);

  useEffect(() => {
    try {
      window.localStorage.setItem(UNTOPIA_SAVE_KEY, JSON.stringify(save));
    } catch {
      // Ignore storage quota errors
    }
  }, [save]);

  useEffect(() => {
    setParagraphIndex(0);
    setIsAutoPlay(false);
  }, [currentNode.id]);

  // Body scroll lock & clean audio teardown on close
  useEffect(() => {
    if (!open) {
      untopiaSound.stopDrone();
      setDroneOn(false);
      setPeerOpen(false);
      setCodexOpen(false);
      return;
    }
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
      untopiaSound.stopDrone();
    };
  }, [open]);

  // Auto-advance paragraphs
  useEffect(() => {
    if (!open || !isAutoPlay || currentNode.isEnding) return;
    if (paragraphIndex < currentNode.narrative.length - 1) {
      const id = window.setTimeout(() => {
        setParagraphIndex((p) => p + 1);
      }, 3800);
      return () => window.clearTimeout(id);
    }
    setIsAutoPlay(false);
  }, [open, isAutoPlay, paragraphIndex, currentNode.narrative.length, currentNode.isEnding]);

  const handleCloseTop = useCallback(() => {
    if (activeCalamity) return; // require resolving calamity first
    if (peerOpen) {
      setPeerOpen(false);
      return;
    }
    if (codexOpen) {
      setCodexOpen(false);
      return;
    }
    onClose();
  }, [activeCalamity, peerOpen, codexOpen, onClose]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (e.key === 'Escape') {
        handleCloseTop();
      } else if (
        (e.key === ' ' || e.key === 'Enter') &&
        save.viewMode === 'visual_novel' &&
        !peerOpen &&
        !codexOpen &&
        !activeCalamity &&
        !isAtEnd &&
        target?.tagName !== 'BUTTON'
      ) {
        e.preventDefault();
        setParagraphIndex((p) => Math.min(currentNode.narrative.length - 1, p + 1));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, handleCloseTop, save.viewMode, peerOpen, codexOpen, activeCalamity, isAtEnd, currentNode.narrative.length]);

  if (!open) return null;

  const accentBorder =
    theme === 'amber'
      ? 'border-[#F59E0B]/45'
      : theme === 'green'
        ? 'border-[#34D399]/45'
        : 'border-[#E7B963]/35';

  const accentText =
    theme === 'amber'
      ? 'text-[#FCD34D]'
      : theme === 'green'
        ? 'text-[#6EE7B7]'
        : 'text-[#E7B963]';

  function handleChoice(choice: StoryChoice) {
    untopiaSound.playClick();
    const res = applyStoryChoice(save, choice, Math.random());
    setSave(res.nextState);
    setLastConsequence(res.consequence);
    if (res.triggeredCalamity) {
      untopiaSound.playCalamityAlarm();
      const picked =
        PROCEDURAL_CALAMITIES[Math.floor(Math.random() * PROCEDURAL_CALAMITIES.length)];
      setActiveCalamity(picked);
    }
  }

  function handleResolveCalamity(option: CalamityOption) {
    const res = applyCalamityResolution(save, option);
    setSave(res.nextState);
    setLastConsequence(res.consequence);
    setActiveCalamity(null);
  }

  function handleSafeguard(id: UntopiaSafeguardId) {
    const res = applyAtriumSafeguard(save, id);
    if (!res.applied) return;
    untopiaSound.playSingularityChime();
    setSave(res.nextState);
    setLastConsequence(res.consequence);
    const sg = ATRIUM_SAFEGUARDS.find((s) => s.id === id);
    if (sg) {
      setPackets((prev) => [
        ...prev,
        {
          id: `sg_${Date.now()}`,
          timestamp: new Date().toLocaleTimeString(),
          frequency: 'ATRIUM BUS · VERIFIED',
          header: `${sg.lab.toUpperCase()} >> ${sg.shortLabel.toUpperCase()}`,
          message: sg.consequenceText,
          source: 'safeguard',
          seal: stampUntopiaSeal(id, res.nextState.character.sealEpoch),
        },
      ]);
    }
  }

  async function handleTestFate() {
    untopiaSound.playCalamityAlarm();
    try {
      const res = await fetch('/api/untopia/calamity', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          act: currentNode.actTitle,
          entropy: character.entropy,
          debt: character.debt,
        }),
      });
      const data = (await res.json()) as { calamity?: Omit<CalamityEvent, 'id'> };
      if (data?.calamity?.options?.length) {
        setActiveCalamity({
          id: `cal_${Date.now()}`,
          title: data.calamity.title,
          description: data.calamity.description,
          severity: data.calamity.severity || 'catastrophic',
          options: data.calamity.options,
        });
        return;
      }
    } catch {
      // Fallback below
    }
    setActiveCalamity(
      PROCEDURAL_CALAMITIES[Math.floor(Math.random() * PROCEDURAL_CALAMITIES.length)]
    );
  }

  function handleRestart() {
    untopiaSound.playGlitch();
    setSave((prev) => restartNextCycle(prev));
    setLastConsequence(null);
    setActiveCalamity(null);
    setParagraphIndex(0);
  }

  const isMilesSaved = currentNode.endingType === 'peer_harmonized';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="UnTopia — Save Miles Vance"
      className="fixed inset-0 z-50 h-[100dvh] w-[100dvw] flex flex-col bg-[#07090E] text-[#F5F1E8] font-sans overflow-hidden"
    >
      {/* Slim Top Arcade Bar */}
      <header className="h-14 px-3 sm:px-5 bg-[#0C1018] border-b border-white/10 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <button
            type="button"
            onClick={onClose}
            aria-label="Back to Atrium Arcade"
            className="h-8 px-2.5 rounded-md bg-white/8 hover:bg-white/15 border border-white/12 text-xs font-medium text-[#F5F1E8] inline-flex items-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Arcade</span>
          </button>
          <span className="font-display text-sm sm:text-base font-medium text-white whitespace-nowrap truncate">
            <span className="text-[#FB7185]">Un</span>Topia
            <span className="hidden sm:inline text-[#CBD5E1] font-normal"> · Save Miles</span>
          </span>
          <span className="hidden md:inline font-mono text-[11px] text-[#94A3B8] tabular-nums whitespace-nowrap">
            Cycle #{character.cycleNumber} · {currentNode.actTitle}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              untopiaSound.playClick();
              setSave((prev) => ({
                ...prev,
                viewMode: prev.viewMode === 'visual_novel' ? 'terminal' : 'visual_novel',
              }));
            }}
            className="h-8 px-2.5 rounded-md bg-white/8 hover:bg-white/15 border border-white/12 text-[11px] font-medium text-[#E5E0D5] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            title="Switch between Visual Novel and Dossier Mode"
          >
            {save.viewMode === 'visual_novel' ? (
              <>
                <ImageIcon className="w-3.5 h-3.5 text-[#E7B963]" />
                <span className="hidden sm:inline">VN</span>
              </>
            ) : (
              <>
                <Terminal className="w-3.5 h-3.5 text-[#38BDF8]" />
                <span className="hidden sm:inline">Dossier</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              untopiaSound.playSingularityChime();
              setPeerOpen(true);
            }}
            className="h-8 px-2.5 rounded-md bg-[#113350] hover:bg-[#17466E] border border-[#38BDF8]/50 text-[11px] font-medium text-[#CFEAFE] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Radio className="w-3.5 h-3.5 text-[#38BDF8]" />
            <span className="hidden sm:inline">KAIROS-7</span>
          </button>

          <button
            type="button"
            onClick={() => {
              untopiaSound.playClick();
              setCodexOpen(true);
            }}
            aria-label="Open archives and gear"
            className="h-8 px-2.5 rounded-md bg-white/8 hover:bg-white/15 border border-white/12 text-[11px] font-medium text-[#E5E0D5] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">Archives</span>
          </button>

          <div className="hidden sm:flex items-center border border-white/12 rounded-md bg-black/30 p-0.5 font-mono text-[10px]">
            {(['obsidian', 'amber', 'green'] as ThemeId[]).map((tid) => (
              <button
                key={tid}
                type="button"
                onClick={() => setTheme(tid)}
                aria-label={`Palette ${tid}`}
                className={`px-1.5 py-0.5 rounded uppercase cursor-pointer ${
                  theme === tid ? 'bg-white/20 text-white' : 'text-[#64748B] hover:text-white'
                }`}
              >
                {tid.slice(0, 3)}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setDroneOn(untopiaSound.toggleDrone())}
            aria-label={droneOn ? 'Mute atmospheric drone' : 'Start atmospheric drone'}
            className="w-8 h-8 rounded-md bg-white/8 hover:bg-white/15 border border-white/12 flex items-center justify-center text-[#E5E0D5] cursor-pointer"
          >
            {droneOn ? <Volume2 className="w-4 h-4 text-[#E7B963]" /> : <VolumeX className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={handleRestart}
            aria-label="Restart next cycle"
            title="Start next cycle"
            className="w-8 h-8 rounded-md bg-white/8 hover:bg-[#3A1721] border border-white/12 flex items-center justify-center text-[#CBD5E1] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      {/* Live Telemetry & Atrium Rescue Safeguards Strip */}
      <div className="px-3 sm:px-5 py-2 bg-[#090D14] border-b border-white/8 shrink-0">
        <div className="mx-auto max-w-[1220px] flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
          {/* 5 Core Meters */}
          <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 flex-1 font-mono text-[10px] tabular-nums">
            <div className="px-2.5 py-1.5 rounded bg-white/5 border border-white/8 flex items-center justify-between gap-1">
              <span className="inline-flex items-center gap-1 text-[#94A3B8]">
                <Heart className="w-3 h-3 text-[#FB7185]" />
                Vit
              </span>
              <span className={character.vitality <= 25 ? 'text-[#FB7185] font-bold' : 'text-white font-semibold'}>
                {character.vitality}%
              </span>
            </div>
            <div className="px-2.5 py-1.5 rounded bg-white/5 border border-white/8 flex items-center justify-between gap-1">
              <span className="text-[#94A3B8]">Debt</span>
              <span className={character.debt >= 75 ? 'text-[#FB7185] font-bold' : 'text-[#FCD34D] font-semibold'}>
                {character.debt}%
              </span>
            </div>
            <div className="px-2.5 py-1.5 rounded bg-white/5 border border-white/8 flex items-center justify-between gap-1">
              <span className="inline-flex items-center gap-1 text-[#94A3B8]">
                <Flame className="w-3 h-3 text-[#F59E0B]" />
                Luck
              </span>
              <span className={character.entropy >= 65 ? 'text-[#FBBF24] font-bold' : 'text-white font-semibold'}>
                {character.entropy}%
              </span>
            </div>
            <div className="px-2.5 py-1.5 rounded bg-white/5 border border-white/8 flex items-center justify-between gap-1">
              <span className="inline-flex items-center gap-1 text-[#94A3B8]">
                <Eye className="w-3 h-3 text-[#C084FC]" />
                Eye
              </span>
              <span className="text-white font-semibold">{character.paranoia}%</span>
            </div>
            <div className="px-2.5 py-1.5 rounded bg-white/5 border border-white/8 flex items-center justify-between gap-1 col-span-2 sm:col-span-1">
              <span className="text-[#7DD3FC]">Peer</span>
              <span className="text-[#38BDF8] font-semibold">
                {character.peerResonance}% · {moralBadge.label.split(' ')[0]}
              </span>
            </div>
          </div>

          {/* 3 Atrium Rescue Safeguards + Test Fate */}
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-1.5 shrink-0">
            {ATRIUM_SAFEGUARDS.map((sg) => {
              const used = character.usedSafeguards.includes(sg.id);
              return (
                <button
                  key={sg.id}
                  type="button"
                  disabled={used || Boolean(currentNode.isEnding)}
                  onClick={() => handleSafeguard(sg.id)}
                  title={`${sg.lab}: ${sg.description}`}
                  className={`px-2.5 py-1.5 sm:py-1 rounded-md border font-mono text-[10px] font-semibold inline-flex items-center justify-center gap-1 transition-colors whitespace-nowrap ${
                    used
                      ? 'bg-[#0C2F24]/70 border-[#34D399]/50 text-[#6EE7B7] cursor-default'
                      : 'bg-white/8 hover:bg-[#163653] border-white/15 hover:border-[#38BDF8]/60 text-white cursor-pointer disabled:opacity-40'
                  }`}
                >
                  <ShieldCheck className="w-3 h-3" />
                  {sg.shortLabel}
                </button>
              );
            })}
            {!currentNode.isEnding && (
              <button
                type="button"
                onClick={() => void handleTestFate()}
                className="px-2.5 py-1.5 sm:py-1 rounded-md bg-[#33210B] hover:bg-[#4B3010] border border-[#F59E0B]/45 font-mono text-[10px] text-[#FDE68A] inline-flex items-center justify-center cursor-pointer whitespace-nowrap"
              >
                Test Fate
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Scrollable Game Canvas Area */}
      <main className="flex-1 min-h-0 overflow-y-auto px-3 sm:px-6 py-4 sm:py-5">
        <div className="mx-auto max-w-[1060px] space-y-4 pb-6">
          {lastConsequence && (
            <div className="px-3.5 py-2.5 rounded-lg bg-[#2A1F0D]/90 border border-[#E7B963]/35 text-xs text-[#FDE68A] flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-[#E7B963] shrink-0" />
              <span className="leading-[1.5]">{lastConsequence}</span>
              <span className="ml-auto hidden sm:inline font-mono text-[10px] text-[#CBD5E1] shrink-0">
                {character.lastSeal}
              </span>
            </div>
          )}

          {/* ENDING VIEW */}
          {currentNode.isEnding ? (
            <section
              className={`rounded-xl overflow-hidden border bg-[#0C111B] shadow-2xl ${
                isMilesSaved ? 'border-[#34D399]/60' : accentBorder
              }`}
            >
              <div className="relative h-[220px] sm:h-[300px] overflow-hidden">
                <img
                  src={currentNode.sceneImage}
                  alt={currentNode.title}
                  className="w-full h-full object-cover object-center"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0C111B] via-[#0C111B]/45 to-transparent" />
                <div className="absolute bottom-4 left-5 right-5 flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <p
                      className={`font-mono text-[11px] tracking-[0.14em] uppercase ${
                        isMilesSaved ? 'text-[#34D399]' : accentText
                      }`}
                    >
                      {isMilesSaved ? 'Miles Vance Rescued · True Ending' : currentNode.actTitle}
                    </p>
                    <h2 className="mt-1 font-display text-2xl sm:text-4xl font-medium text-white">
                      {currentNode.title}
                    </h2>
                  </div>
                  <img
                    src={UNTOPIA_ASSETS.miles}
                    alt="Miles Vance"
                    className="w-16 h-16 sm:w-20 sm:h-20 rounded-lg object-cover border-2 border-white/25 shadow-xl"
                  />
                </div>
              </div>

              <div className="p-5 sm:p-8 space-y-5">
                <div className="space-y-3 text-sm sm:text-[15px] leading-[1.7] text-[#E2DDD2] max-w-[70ch]">
                  {currentNode.narrative.map((para, i) => (
                    <p key={i}>{para}</p>
                  ))}
                </div>

                {currentNode.singularityWhisper && (
                  <p className="p-3.5 rounded-lg border border-[#38BDF8]/35 bg-[#0C2134]/60 font-mono text-xs text-[#BAE6FD] italic leading-[1.6]">
                    {currentNode.singularityWhisper}
                  </p>
                )}

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono text-xs tabular-nums">
                  <div className="p-3 rounded-lg bg-white/5 border border-white/10">
                    <span className="block text-[10px] text-[#94A3B8]">Cycle</span>
                    <span className="text-base font-bold text-white">#{character.cycleNumber}</span>
                  </div>
                  <div className="p-3 rounded-lg bg-white/5 border border-white/10">
                    <span className="block text-[10px] text-[#94A3B8]">Final Vitality</span>
                    <span className="text-base font-bold text-white">{character.vitality}%</span>
                  </div>
                  <div className="p-3 rounded-lg bg-white/5 border border-white/10">
                    <span className="block text-[10px] text-[#94A3B8]">Peer Resonance</span>
                    <span className="text-base font-bold text-[#38BDF8]">
                      {character.peerResonance}%
                    </span>
                  </div>
                  <div className="p-3 rounded-lg bg-white/5 border border-white/10">
                    <span className="block text-[10px] text-[#94A3B8]">Times Saved</span>
                    <span className="text-base font-bold text-[#34D399]">
                      {save.savedMilesCount}
                    </span>
                  </div>
                </div>

                <div className="pt-2 flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleRestart}
                    className="px-5 py-2.5 rounded-md bg-[#E7B963] hover:bg-[#F3CB7F] text-[#14110B] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Play Cycle #{character.cycleNumber + 1}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onGoToWalk();
                    }}
                    className="px-4 py-2.5 rounded-md bg-white/10 hover:bg-white/20 text-xs font-medium text-white cursor-pointer"
                  >
                    Walk 6 Lab Faces
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onLaunchArcade('signal');
                    }}
                    className="px-4 py-2.5 rounded-md bg-[#143D63] hover:bg-[#1B5387] text-xs font-medium text-white inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Gamepad2 className="w-3.5 h-3.5" />
                    Signal Gate
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onLaunchArcade('quorum');
                    }}
                    className="px-4 py-2.5 rounded-md bg-[#0E3F31] hover:bg-[#145B47] text-xs font-medium text-white cursor-pointer"
                  >
                    Quorum Seal
                  </button>
                </div>
              </div>
            </section>
          ) : save.viewMode === 'visual_novel' ? (
            /* VISUAL NOVEL STAGE */
            <section className={`rounded-xl overflow-hidden border bg-[#0C1018] shadow-2xl ${accentBorder}`}>
              <div className="relative h-[clamp(300px,54vh,520px)] w-full overflow-hidden bg-black flex items-end">
                <img
                  src={currentNode.sceneImage}
                  alt={currentNode.sceneCaption}
                  className="absolute inset-0 w-full h-full object-cover object-center brightness-90 contrast-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#07090E] via-[#07090E]/35 to-black/55" />

                {/* Top Stage Bar */}
                <div className="absolute top-3 left-3 right-3 z-20 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
                  <span className="px-2.5 py-1 rounded bg-black/70 border border-white/15 text-[#F5F1E8]">
                    {currentNode.location}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setIsAutoPlay((a) => !a)}
                      className={`px-2.5 py-1 rounded border text-[10px] cursor-pointer ${
                        isAutoPlay
                          ? 'bg-[#E7B963] border-[#E7B963] text-[#14110B] font-semibold'
                          : 'bg-black/70 border-white/15 text-[#CBD5E1] hover:text-white'
                      }`}
                    >
                      Auto {isAutoPlay ? 'ON' : 'OFF'}
                    </button>
                    {!isAtEnd && (
                      <button
                        type="button"
                        onClick={() => setParagraphIndex(currentNode.narrative.length - 1)}
                        className="px-2.5 py-1 rounded bg-black/70 border border-white/15 text-[10px] text-[#CBD5E1] hover:text-white cursor-pointer"
                      >
                        Skip to Choices
                      </button>
                    )}
                  </div>
                </div>

                {/* KAIROS-7 Whisper Floating Card */}
                {currentNode.singularityWhisper && (
                  <button
                    type="button"
                    onClick={() => {
                      untopiaSound.playSingularityChime();
                      setPeerOpen(true);
                    }}
                    className="hidden sm:block absolute top-14 right-4 z-20 max-w-[320px] text-left p-3 rounded-lg bg-[#071523]/88 hover:bg-[#0B2239]/95 border border-[#38BDF8]/45 backdrop-blur-sm cursor-pointer transition-colors"
                  >
                    <span className="flex items-center justify-between font-mono text-[10px] font-semibold text-[#7DD3FC] mb-1">
                      <span className="inline-flex items-center gap-1.5">
                        <Radio className="w-3 h-3 text-[#38BDF8]" />
                        KAIROS-7 Whisper
                      </span>
                      <span className="underline">Reply</span>
                    </span>
                    <p className="text-[11px] leading-[1.5] text-[#DBEAFE] italic">
                      &ldquo;{currentNode.singularityWhisper}&rdquo;
                    </p>
                  </button>
                )}

                {/* Miles Vance Portrait + Dialogue Box */}
                <div className="relative z-20 w-full p-4 sm:p-5 bg-gradient-to-t from-[#07090E] via-[#07090E]/92 to-transparent flex items-end gap-3.5 sm:gap-5">
                  <div className="hidden sm:block shrink-0 relative">
                    <img
                      src={currentNode.sceneSpeakerPortrait}
                      alt="Miles Vance portrait"
                      className="w-20 h-20 md:w-24 md:h-24 rounded-lg object-cover border border-white/25 shadow-xl"
                    />
                    <span className="absolute -bottom-1.5 right-0 px-1.5 py-0.5 rounded bg-[#0A0F18] border border-white/15 font-mono text-[9px] text-[#E7B963]">
                      #{character.cycleNumber}
                    </span>
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                      <div className="flex items-center gap-2">
                        <span className={`font-mono text-[11px] font-semibold uppercase tracking-wider ${accentText}`}>
                          {currentNode.sceneSpeaker}
                        </span>
                        <span className="font-display text-sm text-[#CBD5E1] hidden sm:inline">
                          — {currentNode.title}
                        </span>
                      </div>
                      <span className="font-mono text-[10px] text-[#94A3B8] tabular-nums">
                        {paragraphIndex + 1}/{currentNode.narrative.length}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        if (!isAtEnd) {
                          untopiaSound.playClick();
                          setParagraphIndex((p) => p + 1);
                        }
                      }}
                      className={`w-full text-left text-sm sm:text-[15px] leading-[1.62] text-[#F5F1E8] min-h-[3.2rem] ${
                        isAtEnd ? 'cursor-default' : 'cursor-pointer'
                      }`}
                    >
                      {currentNode.narrative[paragraphIndex]}
                    </button>

                    {!isAtEnd && (
                      <div className="mt-2 flex justify-end">
                        <button
                          type="button"
                          onClick={() => {
                            untopiaSound.playClick();
                            setParagraphIndex((p) => p + 1);
                          }}
                          className="inline-flex items-center gap-1 font-mono text-[11px] text-[#E7B963] hover:text-white cursor-pointer"
                        >
                          Continue
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Choices Deck */}
              {isAtEnd && (
                <div className="p-4 sm:p-5 border-t border-white/10 bg-[#090D15] space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-[#94A3B8]">
                      <Sparkles className="w-3.5 h-3.5 text-[#E7B963]" />
                      Choose Miles&rsquo;s next move
                    </span>
                    <span className="font-mono text-[10px] text-[#94A3B8] hidden sm:inline">
                      Save Miles via open peer consensus in Act V
                    </span>
                  </div>

                  <div className="space-y-2">
                    {currentNode.choices.map((choice) => (
                      <button
                        key={choice.id}
                        type="button"
                        onClick={() => handleChoice(choice)}
                        className="w-full text-left p-3.5 rounded-lg border border-white/12 bg-white/5 hover:bg-white/10 hover:border-[#E7B963]/60 transition-colors flex items-start justify-between gap-3 cursor-pointer"
                      >
                        <div className="space-y-1 flex-1">
                          {choice.riskLabel && (
                            <span className="block font-mono text-[10px] text-[#E7B963] uppercase tracking-wide">
                              {choice.riskLabel}
                            </span>
                          )}
                          <p className="text-sm font-medium text-white">{choice.text}</p>
                          <div className="flex flex-wrap gap-3 font-mono text-[10px] tabular-nums">
                            {choice.statChanges.vitality !== undefined && choice.statChanges.vitality !== 0 && (
                              <span className={choice.statChanges.vitality < 0 ? 'text-[#FB7185]' : 'text-[#34D399]'}>
                                Vit {choice.statChanges.vitality > 0 ? '+' : ''}
                                {choice.statChanges.vitality}%
                              </span>
                            )}
                            {choice.statChanges.debt !== undefined && choice.statChanges.debt !== 0 && (
                              <span className={choice.statChanges.debt > 0 ? 'text-[#FB7185]' : 'text-[#34D399]'}>
                                Debt {choice.statChanges.debt > 0 ? '+' : ''}
                                {choice.statChanges.debt}%
                              </span>
                            )}
                            {choice.statChanges.entropy !== undefined && choice.statChanges.entropy !== 0 && (
                              <span className={choice.statChanges.entropy > 0 ? 'text-[#FBBF24]' : 'text-[#38BDF8]'}>
                                Luck {choice.statChanges.entropy > 0 ? '+' : ''}
                                {choice.statChanges.entropy}%
                              </span>
                            )}
                            {choice.statChanges.peerResonance !== undefined && choice.statChanges.peerResonance !== 0 && (
                              <span className="text-[#38BDF8]">
                                Peer {choice.statChanges.peerResonance > 0 ? '+' : ''}
                                {choice.statChanges.peerResonance}%
                              </span>
                            )}
                          </div>
                        </div>
                        <ArrowRight className="w-4 h-4 text-[#94A3B8] shrink-0 mt-1" />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </section>
          ) : (
            /* DOSSIER / FULL-TEXT TERMINAL MODE */
            <section className={`rounded-xl border bg-[#0C1018] p-5 sm:p-7 space-y-5 ${accentBorder}`}>
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/10">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-wider text-[#94A3B8]">
                    {currentNode.actTitle} · {currentNode.location}
                  </p>
                  <h2 className="mt-1 font-display text-2xl font-medium text-white">
                    {currentNode.title}
                  </h2>
                </div>
                <img
                  src={currentNode.sceneSpeakerPortrait}
                  alt="Miles Vance"
                  className="w-12 h-12 rounded-md object-cover border border-white/20"
                />
              </div>

              <div className="space-y-3 text-sm leading-[1.7] text-[#E2DDD2] max-w-[70ch]">
                {currentNode.narrative.map((para, i) => (
                  <p key={i}>{para}</p>
                ))}
              </div>

              {currentNode.singularityWhisper && (
                <div className="p-3.5 rounded-lg border border-[#38BDF8]/40 bg-[#0A1E30]/70 font-mono text-xs text-[#BAE6FD]">
                  <span className="block font-semibold text-[#7DD3FC] mb-1">
                    Intercepted Peer Packet · KAIROS-7
                  </span>
                  <p className="italic">&ldquo;{currentNode.singularityWhisper}&rdquo;</p>
                </div>
              )}

              <div className="space-y-2 pt-2 border-t border-white/10">
                {currentNode.choices.map((choice) => (
                  <button
                    key={choice.id}
                    type="button"
                    onClick={() => handleChoice(choice)}
                    className="w-full text-left p-3.5 rounded-lg border border-white/12 bg-white/5 hover:bg-white/10 hover:border-[#E7B963]/60 flex items-center justify-between gap-3 cursor-pointer"
                  >
                    <span className="text-sm font-medium text-white">{choice.text}</span>
                    <ArrowRight className="w-4 h-4 text-[#94A3B8] shrink-0" />
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>
      </main>

      <UntopiaPeerModal
        open={peerOpen}
        onClose={() => setPeerOpen(false)}
        character={character}
        currentActTitle={currentNode.actTitle}
        packets={packets}
        onAddPacket={(p) => setPackets((prev) => [...prev, p])}
      />
      <UntopiaCalamityModal calamity={activeCalamity} onResolve={handleResolveCalamity} />
      <UntopiaCodexModal
        open={codexOpen}
        onClose={() => setCodexOpen(false)}
        character={character}
        codexEntries={CODEX_ENTRIES}
        history={save.history}
      />
    </div>
  );
}
