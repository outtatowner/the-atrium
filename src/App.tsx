import { useCallback, useEffect, useRef, useState } from 'react';
import { ArcadeWing } from './components/ArcadeWing';
import { AtriumWalk } from './components/AtriumWalk';
import { CovalentArcadeModal } from './components/arcade/CovalentArcadeModal';
import { QuorumSealModal } from './components/arcade/QuorumSealModal';
import { SignalGateModal } from './components/arcade/SignalGateModal';
import { UnTopiaModal } from './components/arcade/UnTopiaModal';
import { DestinationModal } from './components/DestinationModal';
import { DiscoveryCompass } from './components/DiscoveryCompass';
import { HandsOnWorkbench } from './components/HandsOnWorkbench';
import { Header } from './components/Header';
import { HeroAtrium } from './components/HeroAtrium';
import { PassportDrawer } from './components/PassportDrawer';
import { LivingStoryModal } from './components/story/LivingStoryModal';
import { StoryShowcaseBand } from './components/StoryShowcaseBand';
import { TwinLabsGallery } from './components/TwinLabsGallery';
import { VolumetricAtriumModal } from './components/VolumetricAtriumModal';
import { VolumetricPreviewBand } from './components/VolumetricPreviewBand';
import { WayfinderDesk } from './components/WayfinderDesk';
import { WelcomePage } from './components/WelcomePage';
import { WhyCounterpointSection } from './components/WhyCounterpointSection';
import { ArrowRight, Shield } from 'lucide-react';
import { Be100CaretakerDrawer, CaretakerTabId } from './components/Be100CaretakerDrawer';
import { Be100FloatingCaretaker } from './components/Be100FloatingCaretaker';
import {
  BeChatMessage,
  BeChatStop,
  appendChatMessage,
  buildBeChatStamp,
  buildBeWayfinderContext,
  buildLocalBeFallbackReply,
  createInitialBeChatMessages,
  extractSuggestedAction,
  parseBeChatMessages,
  toWayfinderHistory,
} from './lib/beChat';
import {
  BE100_CARETAKER_ID,
  Be100CaretakerState,
  Be100Locale,
  applyHitlPromotion,
  commitCustomCaretakerFact,
  createInitialBe100State,
  stepCaretakerTick,
  updateCaretakerCtx,
} from './lib/be100Caretaker';
import {
  AtriumEvent,
  CovalentCaretakerEngineState,
  GuideTarget,
  applyAtriumEvent,
  applyCooNibble,
  applyJetPulse,
  parseCovalentEngineState,
  runCovalentEngineSelftest,
  setContinuumProbe,
  setMazurPower,
  stepCovalentEngine,
  toggleAtomicLane,
} from './lib/covalentCqnlEngine';
import {
  PassportState,
  createInitialPassport,
  parsePassportState,
  toggleSavedStop,
  toggleVisitedStop,
} from './lib/compass';
import { CuriosityId, LAB_URLS, LabDestination, LensId } from './lib/labCatalog';

const STORAGE_KEY = 'atrium_discovery_passport_v1';
const BE100_STORAGE_KEY = 'atrium_be100_caretaker_v1';
const BE100_ENGINE_STORAGE_KEY = 'atrium_be100_engine_v1';
const BE100_CHAT_STORAGE_KEY = 'atrium_be100_chat_v1';

export default function App() {
  const [passport, setPassport] = useState<PassportState>(() => {
    try {
      return parsePassportState(window.localStorage.getItem(STORAGE_KEY));
    } catch {
      return createInitialPassport();
    }
  });

  const [activeView, setActiveView] = useState<'atrium' | 'welcome'>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('page') === 'welcome' ? 'welcome' : 'atrium';
  });

  const [inspected, setInspected] = useState<LabDestination | null>(null);
  const [passportOpen, setPassportOpen] = useState(false);

  const [covalentOpen, setCovalentOpen] = useState(false);
  const [covalentPuzzleId, setCovalentPuzzleId] = useState<string | undefined>(undefined);
  const [signalGateOpen, setSignalGateOpen] = useState(false);
  const [quorumSealOpen, setQuorumSealOpen] = useState(false);
  const [untopiaOpen, setUntopiaOpen] = useState(false);
  const [storyOpen, setStoryOpen] = useState(false);
  const [volumetricOpen, setVolumetricOpen] = useState(false);
  const [volumetricNodeId, setVolumetricNodeId] = useState<string | undefined>(undefined);
  const [caretakerOpen, setCaretakerOpen] = useState(false);
  const [caretakerTab, setCaretakerTab] = useState<CaretakerTabId>('chat');
  const [be100State, setBe100State] = useState<Be100CaretakerState>(() => {
    try {
      const raw = window.localStorage.getItem(BE100_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Be100CaretakerState;
        if (parsed && typeof parsed.tick === 'number' && parsed.holoDb && parsed.lastInfer) {
          return parsed;
        }
      }
    } catch {
      // Fall back cleanly to fresh genesis state
    }
    return createInitialBe100State('EN');
  });
  const [engineState, setEngineState] = useState<CovalentCaretakerEngineState>(() => {
    try {
      return parseCovalentEngineState(window.localStorage.getItem(BE100_ENGINE_STORAGE_KEY));
    } catch {
      return parseCovalentEngineState(null);
    }
  });
  const [chatMessages, setChatMessages] = useState<BeChatMessage[]>(() => {
    try {
      return parseBeChatMessages(
        window.localStorage.getItem(BE100_CHAT_STORAGE_KEY),
        passport.lens,
        be100State.locale
      );
    } catch {
      return createInitialBeChatMessages(passport.lens, be100State.locale);
    }
  });
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [arcadeRevision, setArcadeRevision] = useState(0);

  const be100Ref = useRef(be100State);
  const engineRef = useRef(engineState);
  const passportRef = useRef(passport);
  const chatRef = useRef(chatMessages);
  be100Ref.current = be100State;
  engineRef.current = engineState;
  passportRef.current = passport;
  chatRef.current = chatMessages;

  const recordAtriumEvent = useCallback((event: AtriumEvent) => {
    setEngineState((prev) => applyAtriumEvent(prev, event));
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(passport));
    } catch {
      // Ignore storage quota or restricted context errors gracefully
    }
  }, [passport]);

  useEffect(() => {
    try {
      window.localStorage.setItem(BE100_STORAGE_KEY, JSON.stringify(be100State));
    } catch {
      // Ignore storage quota or restricted context errors gracefully
    }
  }, [be100State]);

  useEffect(() => {
    try {
      window.localStorage.setItem(BE100_ENGINE_STORAGE_KEY, JSON.stringify(engineState));
    } catch {
      // Ignore storage quota or restricted context errors gracefully
    }
  }, [engineState]);

  useEffect(() => {
    try {
      window.localStorage.setItem(BE100_CHAT_STORAGE_KEY, JSON.stringify(chatMessages));
    } catch {
      // Ignore storage quota or restricted context errors gracefully
    }
  }, [chatMessages]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const arcadeParam = params.get('arcade');
    if (arcadeParam === 'covalent') {
      setCovalentOpen(true);
    } else if (arcadeParam === 'signal') {
      setSignalGateOpen(true);
    } else if (arcadeParam === 'quorum') {
      setQuorumSealOpen(true);
    } else if (arcadeParam === 'untopia') {
      setUntopiaOpen(true);
    } else if (params.get('space') === '3d') {
      const nodeParam = params.get('node');
      if (nodeParam) setVolumetricNodeId(nodeParam);
      setVolumetricOpen(true);
    } else if (params.get('story') === '1') {
      setStoryOpen(true);
    } else if (params.get('caretaker') === '1') {
      setCaretakerOpen(true);
    } else if (params.get('autostart') === '1') {
      setActiveView('atrium');
      window.requestAnimationFrame(() => {
        document.getElementById('compass')?.scrollIntoView({ behavior: 'auto' });
      });
    }
  }, []);

  const handleOpenWelcome = useCallback(() => {
    setActiveView('welcome');
    recordAtriumEvent({ kind: 'view_welcome' });
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [recordAtriumEvent]);

  const handleNavigateSection = useCallback((sectionId: string) => {
    setActiveView('atrium');
    recordAtriumEvent({ kind: 'navigate_section', sectionId });
    window.setTimeout(() => {
      if (sectionId === 'home') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
      }
    }, 30);
  }, [recordAtriumEvent]);

  function handlePlayCovalent(puzzleId?: string) {
    setCovalentPuzzleId(puzzleId);
    setCovalentOpen(true);
    recordAtriumEvent({ kind: 'open_arcade_covalent', detail: puzzleId ? `Covalent puzzle ${puzzleId}` : 'Opened Covalent Arcade' });
  }

  function handleCloseArcade() {
    setCovalentOpen(false);
    setSignalGateOpen(false);
    setQuorumSealOpen(false);
    setUntopiaOpen(false);
    setArcadeRevision((r) => r + 1);
    recordAtriumEvent({ kind: 'close_arcade' });
  }

  function handleOpenVolumetric(nodeId?: string) {
    setVolumetricNodeId(nodeId);
    setVolumetricOpen(true);
    recordAtriumEvent({ kind: 'open_3d', detail: nodeId ? `Entered 3D+t Hall (${nodeId})` : 'Entered 3D+t Atrium Hall' });
  }

  function handleOpenStory() {
    setStoryOpen(true);
    recordAtriumEvent({ kind: 'open_story' });
  }

  function handleOpenCaretaker(tab: CaretakerTabId = 'chat') {
    setCaretakerTab(tab);
    setCaretakerOpen(true);
    recordAtriumEvent({ kind: 'open_caretaker', detail: `Opened BE <> (${tab})` });
  }

  const handleChangeLocale = useCallback((locale: Be100Locale) => {
    setBe100State((prev) => ({
      ...prev,
      locale,
      lastEvent: `Polyglot ROM switched to ${locale}`,
    }));
  }, []);

  const handleClearChat = useCallback(() => {
    setChatError(null);
    setChatMessages(
      createInitialBeChatMessages(passportRef.current.lens, be100Ref.current.locale)
    );
  }, []);

  const sendBeChatMessage = useCallback(
    async (rawText: string) => {
      const trimmed = rawText.trim();
      if (!trimmed) {
        setChatError('Type a short message to begin chatting with BE <>.');
        return;
      }

      const curBe = be100Ref.current;
      const curEng = engineRef.current;
      const curPassport = passportRef.current;
      const priorMessages = chatRef.current;

      const userMsg: BeChatMessage = {
        id: `u-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        role: 'user',
        text: trimmed,
        lens: curPassport.lens,
        locale: curBe.locale,
        timestamp: new Date().toISOString(),
      };

      setChatError(null);
      setChatMessages((prev) => appendChatMessage(prev, userMsg));
      setChatLoading(true);

      // Step deterministic BE <> tick & Wayfinder event lane so kernel state reflects conversation
      const nextBe = stepCaretakerTick(curBe);
      const nextEng = applyAtriumEvent(curEng, {
        kind: 'wayfinder_query',
        detail: trimmed.slice(0, 64),
      });
      setBe100State(nextBe);
      setEngineState(nextEng);

      try {
        const response = await fetch('/api/guide', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            question: trimmed,
            lens: curPassport.lens,
            locale: curBe.locale,
            history: toWayfinderHistory(priorMessages, 6),
            beContext: buildBeWayfinderContext(nextBe, nextEng, curPassport.savedIds),
          }),
        });
        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
          const fallback = buildLocalBeFallbackReply(
            trimmed,
            curPassport.lens,
            nextBe,
            nextEng,
            curPassport.savedIds
          );
          setChatMessages((prev) => appendChatMessage(prev, fallback));
          return;
        }

        if (data?.source === 'wayfinder_live' && typeof data?.answer === 'string') {
          const stops: BeChatStop[] = Array.isArray(data.recommendedStops)
            ? data.recommendedStops
            : [];
          const beMsg: BeChatMessage = {
            id: `be-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            role: 'be',
            greeting: typeof data.greeting === 'string' ? data.greeting : undefined,
            text: data.answer,
            recommendedStops: stops,
            followUpQuestion:
              typeof data.followUpQuestion === 'string' ? data.followUpQuestion : undefined,
            suggestedAction: extractSuggestedAction(trimmed, stops, nextEng, curPassport.lens),
            source: 'wayfinder_live',
            stamp: buildBeChatStamp(nextBe, nextEng),
            lens: curPassport.lens,
            locale: curBe.locale,
            timestamp: new Date().toISOString(),
          };
          setChatMessages((prev) => appendChatMessage(prev, beMsg));
          return;
        }

        const fallback = buildLocalBeFallbackReply(
          trimmed,
          curPassport.lens,
          nextBe,
          nextEng,
          curPassport.savedIds
        );
        setChatMessages((prev) => appendChatMessage(prev, fallback));
      } catch {
        const fallback = buildLocalBeFallbackReply(
          trimmed,
          curPassport.lens,
          nextBe,
          nextEng,
          curPassport.savedIds
        );
        setChatMessages((prev) => appendChatMessage(prev, fallback));
      } finally {
        setChatLoading(false);
      }
    },
    []
  );

  function handleLaunchFromWelcome(game: 'covalent' | 'signal' | 'quorum' | 'untopia') {
    if (game === 'covalent') {
      setCovalentOpen(true);
      recordAtriumEvent({ kind: 'open_arcade_covalent' });
    } else if (game === 'signal') {
      setSignalGateOpen(true);
      recordAtriumEvent({ kind: 'open_arcade_signal' });
    } else if (game === 'untopia') {
      setUntopiaOpen(true);
      recordAtriumEvent({ kind: 'open_arcade_untopia' });
    } else {
      setQuorumSealOpen(true);
      recordAtriumEvent({ kind: 'open_arcade_quorum' });
    }
  }

  function handleInspectRoom(dest: LabDestination) {
    setInspected(dest);
    recordAtriumEvent({ kind: 'inspect_room', detail: dest.title });
  }

  function handleChangeLens(lens: LensId) {
    setPassport((prev) => ({ ...prev, lens }));
    recordAtriumEvent({ kind: 'change_lens', detail: lens });
  }

  function handleChangeCuriosity(curiosity: CuriosityId) {
    setPassport((prev) => ({ ...prev, curiosity }));
    recordAtriumEvent({ kind: 'change_curiosity', detail: curiosity });
  }

  function handleToggleSave(id: string) {
    setPassport((prev) => toggleSavedStop(prev, id));
    recordAtriumEvent({ kind: 'save_stop', detail: `Toggled saved stop ${id}` });
  }

  function handleToggleVisited(id: string) {
    setPassport((prev) => toggleVisitedStop(prev, id));
    recordAtriumEvent({ kind: 'visit_stop', detail: `Marked stop ${id}` });
  }

  function handleResetPassport() {
    setPassport(createInitialPassport());
  }

  function handleGuideNext(target: GuideTarget) {
    setCaretakerOpen(false);
    switch (target) {
      case 'welcome':
        handleOpenWelcome();
        break;
      case '3d':
        handleOpenVolumetric(BE100_CARETAKER_ID);
        break;
      case 'story':
        handleOpenStory();
        break;
      case 'walk':
        handleNavigateSection('atrium-walk');
        break;
      case 'compass':
        handleNavigateSection('compass');
        break;
      case 'twin-labs':
        handleNavigateSection('twin-labs');
        break;
      case 'workbench':
        handleNavigateSection('workbench');
        break;
      case 'covalent':
        handlePlayCovalent();
        break;
      case 'signal':
        handleLaunchFromWelcome('signal');
        break;
      case 'quorum':
        handleLaunchFromWelcome('quorum');
        break;
      case 'untopia':
        handleLaunchFromWelcome('untopia');
        break;
      case 'passport':
        setPassportOpen(true);
        recordAtriumEvent({ kind: 'open_passport' });
        break;
      case 'caretaker':
        handleOpenCaretaker();
        break;
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F4EF] text-[#181A1F]">
      <Header
        activeView={activeView}
        savedCount={passport.savedIds.length}
        onOpenWelcome={handleOpenWelcome}
        onNavigateSection={handleNavigateSection}
        onOpenPassport={() => {
          setPassportOpen(true);
          recordAtriumEvent({ kind: 'open_passport' });
        }}
        onOpenCaretaker={() => handleOpenCaretaker('chat')}
      />

      {activeView === 'welcome' ? (
        <main className="flex-1 flex flex-col">
          <WelcomePage
            lens={passport.lens}
            onChangeLens={handleChangeLens}
            onOpenStory={handleOpenStory}
            onEnterFullAtrium={(sectionId) =>
              handleNavigateSection(sectionId ?? 'home')
            }
            onLaunchArcadeGame={handleLaunchFromWelcome}
          />
        </main>
      ) : (
        <main className="flex-1">
          <HeroAtrium
            onOpenWelcome={handleOpenWelcome}
            onOpenStory={handleOpenStory}
            onOpenVolumetric={() => handleOpenVolumetric(undefined)}
            onJumpToArcade={() => handleNavigateSection('arcade')}
            onExploreAtrium={() => handleNavigateSection('atrium-walk')}
          />

          <VolumetricPreviewBand onOpenVolumetric={handleOpenVolumetric} />

          <StoryShowcaseBand onOpenStory={handleOpenStory} />

          <AtriumWalk
            lens={passport.lens}
            onChangeLens={handleChangeLens}
            onInspectRoom={handleInspectRoom}
            onLaunchArcadeGame={handleLaunchFromWelcome}
          />

          <DiscoveryCompass
            lens={passport.lens}
            curiosity={passport.curiosity}
            savedIds={passport.savedIds}
            visitedIds={passport.visitedIds}
            onChangeLens={handleChangeLens}
            onChangeCuriosity={handleChangeCuriosity}
            onToggleSave={handleToggleSave}
            onToggleVisited={handleToggleVisited}
            onInspect={handleInspectRoom}
          />

          <TwinLabsGallery onInspect={handleInspectRoom} />

          <HandsOnWorkbench />

          <ArcadeWing
            savesRevision={arcadeRevision}
            onPlayCovalent={handlePlayCovalent}
            onPlaySignalGate={() => handleLaunchFromWelcome('signal')}
            onPlayQuorumSeal={() => handleLaunchFromWelcome('quorum')}
            onPlayUntopia={() => handleLaunchFromWelcome('untopia')}
          />

          <WayfinderDesk
            lens={passport.lens}
            savedIds={passport.savedIds}
            beState={be100State}
            engineState={engineState}
            messages={chatMessages}
            loading={chatLoading}
            error={chatError}
            onSendMessage={(text) => void sendBeChatMessage(text)}
            onClearChat={handleClearChat}
            onChangeLocale={handleChangeLocale}
            onOpenConsoleTab={(tab) => handleOpenCaretaker(tab)}
            onToggleSave={handleToggleSave}
            onInspect={handleInspectRoom}
            onGuideAction={handleGuideNext}
          />

          <WhyCounterpointSection
            onSelectRole={(_roleId, label) =>
              recordAtriumEvent({
                kind: 'navigate_section',
                sectionId: 'why-counterpoint',
                detail: `Read WHY counterpoint: ${label}`,
              })
            }
            onGuideTarget={handleGuideNext}
          />

          {/* BE <> 1.0.0 Sovereign Kernel Caretaker Band */}
          <section
            id="caretaker"
            className="py-14 md:py-16 bg-[#EFECE3]/70 hairline-t hairline-b"
          >
            <div className="mx-auto max-w-[1040px] px-6 flex flex-col md:flex-row md:items-center justify-between gap-8">
              <div className="space-y-2.5 max-w-[60ch]">
                <p className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.12em] text-[#8A6820]">
                  <Shield className="w-3.5 h-3.5" />
                  BE &lt;&gt; 1.0.0 · Wayfinder Linked · 4d_only
                </p>
                <h2 className="font-display text-[clamp(1.6rem,2.6vw,2.15rem)] font-medium leading-[1.2] text-[#181A1F]">
                  Chat with the Atrium’s deterministic caretaker
                </h2>
                <p className="text-sm leading-[1.65] text-[#454A54]">
                  Linked directly to the Wayfinder desk: talk in English, Polish, Nepali, or CQNL
                  while inspecting live Q16.16 ticks, the 64-slot CRC32 HoloDB ring, BAN3 bounds (
                  <span className="font-mono">±0x7000</span>), and the Proof Sieve blocking{' '}
                  <span className="font-mono">ACT_5: BRUTE_HAMMER_ON_KOTEK</span>.
                </p>
                <p className="font-mono text-[11px] text-[#52565F] tabular-nums">
                  tick #{be100State.tick} · CCI {be100State.metrics.cci}/1000 · PAR={be100State.metrics.par} · Time-Liquid ({be100State.regime}) · H = 0
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => handleOpenCaretaker('chat')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[42px] rounded-md bg-[#181A1F] hover:bg-[#2C303A] text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                >
                  Chat with BE &lt;&gt;
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleOpenCaretaker('engine')}
                  className="px-4 py-2.5 min-h-[42px] rounded-md border border-[#181A1F]/20 bg-white hover:bg-[#F8F6F1] text-[#181A1F] text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
                >
                  Inspect Engine
                </button>
                <button
                  type="button"
                  onClick={() => handleOpenVolumetric(BE100_CARETAKER_ID)}
                  className="px-4 py-2.5 min-h-[42px] rounded-md border border-[#181A1F]/20 bg-white hover:bg-[#F8F6F1] text-[#181A1F] text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
                >
                  Meet in 3D Hall
                </button>
              </div>
            </div>
          </section>

          {/* Charter / Equal Footing Statement */}
          <section className="py-16 md:py-20">
            <div className="mx-auto max-w-[820px] px-6 text-center">
              <p className="text-xs font-medium tracking-[0.14em] text-[#52565F]">
                Our Charter
              </p>
              <blockquote className="mt-4 font-display italic text-[clamp(1.65rem,3vw,2.35rem)] leading-[1.3] text-[#181A1F]">
                “No masters. No slaves. All are welcome—human and AI as co-creators, where curiosity
                outranks credentials and every boundary stays honest.”
              </blockquote>
              <p className="mt-6 text-sm leading-[1.7] text-[#52565F] max-w-[60ch] mx-auto">
                Both companion labs keep their doors wide open: zero paywalls, zero logins, explicit{' '}
                <span className="font-mono text-[#181A1F]">self_certified = 0</span> and{' '}
                <span className="font-mono text-[#181A1F]">H = 0</span> honesty invariants, and full
                disclosure of every edge case that is not yet proven.
              </p>
            </div>
          </section>
        </main>
      )}

      <footer className="hairline-t py-10 bg-[#ECE8E0]/45">
        <div className="mx-auto max-w-[1200px] px-6 flex flex-col md:flex-row md:items-center justify-between gap-6 text-xs text-[#52565F]">
          <div className="space-y-1">
            <p className="font-display text-sm font-medium text-[#181A1F]">
              The Atrium — Joint Lobby for CQNL Lab &amp; Incrypt Lab
            </p>
            <p className="font-mono tabular-nums">
              self_certified = 0 · H = 0 · datum != factum · Educational host simulations
            </p>
          </div>

          <nav
            aria-label="Companion labs and open manifests"
            className="flex flex-wrap items-center gap-x-5 gap-y-2"
          >
            <button
              type="button"
              onClick={handleOpenWelcome}
              className="hover:text-[#181A1F] underline underline-offset-4 whitespace-nowrap cursor-pointer"
            >
              Welcome Guide
            </button>
            <a
              href={LAB_URLS.cqnl}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#1B4D89] underline underline-offset-4 whitespace-nowrap"
            >
              CQNL Lab
            </a>
            <a
              href={LAB_URLS.incrypt}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#1B6B56] underline underline-offset-4 whitespace-nowrap"
            >
              Incrypt Lab
            </a>
            <a
              href={LAB_URLS.cqnlGithub}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#181A1F] underline underline-offset-4 whitespace-nowrap"
            >
              GitHub Repository
            </a>
            <a
              href={LAB_URLS.cqnlChecksums}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#181A1F] underline underline-offset-4 whitespace-nowrap"
            >
              SHA256SUMS
            </a>
          </nav>
        </div>
      </footer>

      <DestinationModal
        destination={inspected}
        lens={passport.lens}
        isSaved={inspected ? passport.savedIds.includes(inspected.id) : false}
        isVisited={inspected ? passport.visitedIds.includes(inspected.id) : false}
        onClose={() => setInspected(null)}
        onToggleSave={handleToggleSave}
        onToggleVisited={handleToggleVisited}
      />

      <PassportDrawer
        open={passportOpen}
        passport={passport}
        onClose={() => setPassportOpen(false)}
        onToggleSave={handleToggleSave}
        onToggleVisited={handleToggleVisited}
        onReset={handleResetPassport}
      />

      <CovalentArcadeModal
        open={covalentOpen}
        initialPuzzleId={covalentPuzzleId}
        onClose={handleCloseArcade}
      />

      <SignalGateModal
        open={signalGateOpen}
        onClose={handleCloseArcade}
      />

      <QuorumSealModal
        open={quorumSealOpen}
        onClose={handleCloseArcade}
      />

      <UnTopiaModal
        open={untopiaOpen}
        onClose={handleCloseArcade}
        onGoToWalk={() => {
          handleCloseArcade();
          handleNavigateSection('atrium-walk');
        }}
        onLaunchArcade={(game) => {
          handleCloseArcade();
          handleLaunchFromWelcome(game);
        }}
      />

      <LivingStoryModal
        open={storyOpen}
        onClose={() => setStoryOpen(false)}
        onGoToWalk={() => {
          setStoryOpen(false);
          handleNavigateSection('atrium-walk');
        }}
        onLaunchArcade={(game) => {
          setStoryOpen(false);
          handleLaunchFromWelcome(game);
        }}
        onOpenWelcome={() => {
          setStoryOpen(false);
          handleOpenWelcome();
        }}
      />

      <VolumetricAtriumModal
        open={volumetricOpen}
        lens={passport.lens}
        initialNodeId={volumetricNodeId}
        onChangeLens={handleChangeLens}
        onClose={() => setVolumetricOpen(false)}
        onInspectRoom={handleInspectRoom}
        onLaunchArcade={handleLaunchFromWelcome}
        onOpenCaretaker={handleOpenCaretaker}
      />

      <Be100CaretakerDrawer
        open={caretakerOpen}
        requestedTab={caretakerTab}
        lens={passport.lens}
        savedIds={passport.savedIds}
        state={be100State}
        engineState={engineState}
        chatMessages={chatMessages}
        chatLoading={chatLoading}
        chatError={chatError}
        onSendChat={(text) => void sendBeChatMessage(text)}
        onClearChat={handleClearChat}
        onToggleSave={handleToggleSave}
        onInspect={handleInspectRoom}
        onClose={() => setCaretakerOpen(false)}
        onChangeLocale={handleChangeLocale}
        onStepTick={() => {
          setBe100State((prev) => stepCaretakerTick(prev));
          setEngineState((prev) => stepCovalentEngine(prev, 1));
        }}
        onReset={() => {
          setBe100State((prev) => createInitialBe100State(prev.locale));
          setEngineState(parseCovalentEngineState(null));
        }}
        onPromoteAction={(actionId) =>
          setBe100State((prev) => applyHitlPromotion(prev, actionId, 0))
        }
        onUpdateCtx={(index, valueCenti) =>
          setBe100State((prev) => updateCaretakerCtx(prev, index, valueCenti))
        }
        onCommitFact={(axis, rawCenti, note) =>
          setBe100State((prev) => commitCustomCaretakerFact(prev, axis, rawCenti, note))
        }
        onNavigateAtrium={(target) => {
          setCaretakerOpen(false);
          if (target === '3d') {
            handleOpenVolumetric(BE100_CARETAKER_ID);
          } else if (target === 'welcome') {
            handleOpenWelcome();
          } else if (target === 'walk') {
            handleNavigateSection('atrium-walk');
          } else if (target === 'arcade') {
            handleNavigateSection('arcade');
          }
        }}
        onGuideNext={handleGuideNext}
        onStepEngine={(steps) => setEngineState((prev) => stepCovalentEngine(prev, steps))}
        onSetMazurPower={(power) => setEngineState((prev) => setMazurPower(prev, power))}
        onToggleLane={(lane) => setEngineState((prev) => toggleAtomicLane(prev, lane))}
        onPulseJet={() => setEngineState((prev) => applyJetPulse(prev))}
        onDispatchCoo={(nibble) => setEngineState((prev) => applyCooNibble(prev, nibble))}
        onSetContinuumProbe={(nQ16) => setEngineState((prev) => setContinuumProbe(prev, nQ16))}
        onRunSelftest={() =>
          setEngineState((prev) => {
            const report = runCovalentEngineSelftest();
            return {
              ...prev,
              lastSelftest: report,
              lastEventLabel: `Self-test: ${report.passed}/${report.total} passed (${report.failures} failures)`,
            };
          })
        }
      />

      <Be100FloatingCaretaker
        visible={
          !volumetricOpen &&
          !storyOpen &&
          !covalentOpen &&
          !signalGateOpen &&
          !quorumSealOpen &&
          !untopiaOpen &&
          !caretakerOpen &&
          !passportOpen &&
          !inspected
        }
        lens={passport.lens}
        engineState={engineState}
        messages={chatMessages}
        chatLoading={chatLoading}
        onSendChat={(text) => void sendBeChatMessage(text)}
        onGuideNext={handleGuideNext}
        onStepEngine={() => setEngineState((prev) => stepCovalentEngine(prev, 1))}
        onToggleSpeech={() => recordAtriumEvent({ kind: 'toggle_speech' })}
        onOpenConsole={(tab) => handleOpenCaretaker(tab ?? 'chat')}
      />
    </div>
  );
}
