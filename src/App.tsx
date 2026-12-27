import { useCallback, useEffect, useState } from 'react';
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
import {
  PassportState,
  createInitialPassport,
  parsePassportState,
  toggleSavedStop,
  toggleVisitedStop,
} from './lib/compass';
import { CuriosityId, LAB_URLS, LabDestination, LensId } from './lib/labCatalog';

const STORAGE_KEY = 'atrium_discovery_passport_v1';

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
  const [arcadeRevision, setArcadeRevision] = useState(0);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(passport));
    } catch {
      // Ignore storage quota or restricted context errors gracefully
    }
  }, [passport]);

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
    } else if (params.get('autostart') === '1') {
      setActiveView('atrium');
      window.requestAnimationFrame(() => {
        document.getElementById('compass')?.scrollIntoView({ behavior: 'auto' });
      });
    }
  }, []);

  const handleOpenWelcome = useCallback(() => {
    setActiveView('welcome');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleNavigateSection = useCallback((sectionId: string) => {
    setActiveView('atrium');
    window.setTimeout(() => {
      if (sectionId === 'home') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
      }
    }, 30);
  }, []);

  function handlePlayCovalent(puzzleId?: string) {
    setCovalentPuzzleId(puzzleId);
    setCovalentOpen(true);
  }

  function handleCloseArcade() {
    setCovalentOpen(false);
    setSignalGateOpen(false);
    setQuorumSealOpen(false);
    setUntopiaOpen(false);
    setArcadeRevision((r) => r + 1);
  }

  function handleOpenVolumetric(nodeId?: string) {
    setVolumetricNodeId(nodeId);
    setVolumetricOpen(true);
  }

  function handleLaunchFromWelcome(game: 'covalent' | 'signal' | 'quorum' | 'untopia') {
    if (game === 'covalent') setCovalentOpen(true);
    else if (game === 'signal') setSignalGateOpen(true);
    else if (game === 'untopia') setUntopiaOpen(true);
    else setQuorumSealOpen(true);
  }

  function handleChangeLens(lens: LensId) {
    setPassport((prev) => ({ ...prev, lens }));
  }

  function handleChangeCuriosity(curiosity: CuriosityId) {
    setPassport((prev) => ({ ...prev, curiosity }));
  }

  function handleToggleSave(id: string) {
    setPassport((prev) => toggleSavedStop(prev, id));
  }

  function handleToggleVisited(id: string) {
    setPassport((prev) => toggleVisitedStop(prev, id));
  }

  function handleResetPassport() {
    setPassport(createInitialPassport());
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F4EF] text-[#181A1F]">
      <Header
        activeView={activeView}
        savedCount={passport.savedIds.length}
        onOpenWelcome={handleOpenWelcome}
        onNavigateSection={handleNavigateSection}
        onOpenPassport={() => setPassportOpen(true)}
      />

      {activeView === 'welcome' ? (
        <main className="flex-1 flex flex-col">
          <WelcomePage
            lens={passport.lens}
            onChangeLens={handleChangeLens}
            onOpenStory={() => setStoryOpen(true)}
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
            onOpenStory={() => setStoryOpen(true)}
            onOpenVolumetric={() => handleOpenVolumetric(undefined)}
            onJumpToArcade={() => handleNavigateSection('arcade')}
            onExploreAtrium={() => handleNavigateSection('atrium-walk')}
          />

          <VolumetricPreviewBand onOpenVolumetric={handleOpenVolumetric} />

          <StoryShowcaseBand onOpenStory={() => setStoryOpen(true)} />

          <AtriumWalk
            lens={passport.lens}
            onChangeLens={handleChangeLens}
            onInspectRoom={setInspected}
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
            onInspect={setInspected}
          />

          <TwinLabsGallery onInspect={setInspected} />

          <HandsOnWorkbench />

          <ArcadeWing
            savesRevision={arcadeRevision}
            onPlayCovalent={handlePlayCovalent}
            onPlaySignalGate={() => setSignalGateOpen(true)}
            onPlayQuorumSeal={() => setQuorumSealOpen(true)}
            onPlayUntopia={() => setUntopiaOpen(true)}
          />

          <WayfinderDesk
            lens={passport.lens}
            savedIds={passport.savedIds}
            onToggleSave={handleToggleSave}
            onInspect={setInspected}
          />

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
        onInspectRoom={setInspected}
        onLaunchArcade={handleLaunchFromWelcome}
      />
    </div>
  );
}
