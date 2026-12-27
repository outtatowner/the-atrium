import {
  ArrowRight,
  CheckCircle2,
  Compass,
  Cpu,
  Database,
  MessageSquare,
  Play,
  RotateCcw,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  X,
  Zap,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import type { BeChatMessage } from '../lib/beChat';
import { BeWayfinderChatPanel } from './BeWayfinderChatPanel';
import {
  BAN3_LIMIT,
  BE100_CODENAME,
  BE100_GLYPH,
  BE100_ID,
  Be100CaretakerState,
  Be100Locale,
  CIRA_STEWARD_TAG,
  CTX_CHANNEL_LABELS,
  GENESIS_CRC,
  HEAVY_SEED_MAGIC,
  HOLODB_SLOTS,
  MAGIC_64,
  OPCODE_NAMES,
  POLYGLOT_ROM,
  PSMR_MAGIC,
  crc32Hex,
  formatCaretakerGreeting,
  q16Hex,
  q16ToDisplay,
  readForwardSlot,
  readInvertedHead,
  verifyHoloDbParity,
} from '../lib/be100Caretaker';
import {
  ATRIUM_ATOMIC_LANES,
  CHANNEL_META,
  COO_COUPON_COMMIT,
  COO_DRUM_BIAS_LOCK,
  COO_PEWEX_SUBSIDY,
  COO_SILENCE_HOLD,
  COO_WHEEL_STEP,
  CQNL7_ORDER_NAMES,
  CovalentCaretakerEngineState,
  GuideTarget,
  LAYER_N_KEYS,
  MAZUR_POWER_IDLE,
  MAZUR_POWER_WORK,
  MAZUR_STAGE_NAMES,
  Q16_BAN3,
  Q16_TWO_PI,
  a01uLabel,
  evaluate2nnBlend,
  mortonEncode3D,
  q16CordicSinCos,
  q16Format,
  q16ToHex,
  quadbitFoldAnd,
  quadbitFoldOr,
  quadbitGet,
  recommendNextAtriumStop,
} from '../lib/covalentCqnlEngine';
import type { LabDestination, LensId } from '../lib/labCatalog';

export type CaretakerTabId = 'chat' | 'overview' | 'engine' | 'interposer' | 'holodb' | 'charter';

interface Be100CaretakerDrawerProps {
  open: boolean;
  requestedTab?: CaretakerTabId;
  lens: LensId;
  savedIds: string[];
  state: Be100CaretakerState;
  engineState: CovalentCaretakerEngineState;
  chatMessages: BeChatMessage[];
  chatLoading: boolean;
  chatError: string | null;
  onSendChat: (text: string) => void;
  onClearChat: () => void;
  onToggleSave: (destinationId: string) => void;
  onInspect: (destination: LabDestination) => void;
  onClose: () => void;
  onChangeLocale: (locale: Be100Locale) => void;
  onStepTick: () => void;
  onReset: () => void;
  onPromoteAction: (actionId: number) => void;
  onUpdateCtx: (index: number, valueCenti: number) => void;
  onCommitFact: (axis: number, rawCenti: number, note: string) => void;
  onNavigateAtrium: (target: '3d' | 'walk' | 'arcade' | 'welcome') => void;
  onGuideNext: (target: GuideTarget) => void;
  onStepEngine: (steps: number) => void;
  onSetMazurPower: (power: 0 | 1) => void;
  onToggleLane: (lane: number) => void;
  onPulseJet: () => void;
  onDispatchCoo: (nibble: number) => void;
  onSetContinuumProbe: (nQ16: number) => void;
  onRunSelftest: () => void;
}

const LOCALES: Be100Locale[] = ['EN', 'PL', 'NP', 'CQNL'];

const TABS: { id: CaretakerTabId; label: string; icon: typeof Shield }[] = [
  { id: 'chat', label: 'Chat', icon: MessageSquare },
  { id: 'overview', label: 'Caretaker', icon: Shield },
  { id: 'engine', label: 'Engine', icon: Cpu },
  { id: 'interposer', label: 'Interposer', icon: Sliders },
  { id: 'holodb', label: 'HoloDB 6NF', icon: Database },
  { id: 'charter', label: 'Charter', icon: ShieldCheck },
];

const SOURCE_MODULES = [
  'be100_holodb.c',
  'be100_crash_recovery.c',
  'be100_dag.c',
  'be100_pnp.c',
  'be100_elwro_homeostat.c',
  'be100_intelligence_interposer_lib.c',
  'be100_4d_only.c',
  'be100_exoscale_governor.c',
  'be100_l5_covalent.c',
  'be100_wieczorek.c',
  'be100_mesdag.c',
  'be100_mcmartin.c',
];

export function Be100CaretakerDrawer({
  open,
  requestedTab,
  lens,
  savedIds,
  state,
  engineState,
  chatMessages,
  chatLoading,
  chatError,
  onSendChat,
  onClearChat,
  onToggleSave,
  onInspect,
  onClose,
  onChangeLocale,
  onStepTick,
  onReset,
  onPromoteAction,
  onUpdateCtx,
  onCommitFact,
  onNavigateAtrium,
  onGuideNext,
  onStepEngine,
  onSetMazurPower,
  onToggleLane,
  onPulseJet,
  onDispatchCoo,
  onSetContinuumProbe,
  onRunSelftest,
}: Be100CaretakerDrawerProps) {
  const [tab, setTab] = useState<CaretakerTabId>(requestedTab ?? 'chat');
  const [customAxis, setCustomAxis] = useState<number>(3);
  const [customCenti, setCustomCenti] = useState<number>(120);
  const [customNote, setCustomNote] = useState<string>('Visitor overshoot test');
  const [lookupAxis, setLookupAxis] = useState<number>(0);

  useEffect(() => {
    if (open && requestedTab) {
      setTab(requestedTab);
    }
  }, [open, requestedTab]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [open, onClose]);

  if (!open) return null;

  const rom = POLYGLOT_ROM[state.locale];
  const greeting = formatCaretakerGreeting(lens, state.locale);
  const parity = verifyHoloDbParity(state.holoDb);
  const latestLookupSlot =
    state.holoDb.slots.find((s) => s.axis === lookupAxis) ??
    readForwardSlot(state.holoDb, 1, lookupAxis);
  const invCheck = latestLookupSlot
    ? readInvertedHead(state.holoDb, latestLookupSlot.axis, latestLookupSlot.valQ16)
    : undefined;
  const recommendation = recommendNextAtriumStop(engineState, lens);
  const blend = evaluate2nnBlend(engineState.continuumProbeQ16);
  const cordic = q16CordicSinCos(engineState.cordicAngleQ16);
  const mortonCode = mortonEncode3D(
    engineState.mortonCoords.x,
    engineState.mortonCoords.y,
    engineState.mortonCoords.z
  );
  const foldAnd = a01uLabel(quadbitFoldAnd(engineState.atomicWord, 16));
  const foldOr = a01uLabel(quadbitFoldOr(engineState.atomicWord, 16));

  return (
    <div
      className="fixed inset-0 z-[70] flex justify-end bg-[#181A1F]/40"
      role="dialog"
      aria-modal="true"
      aria-label="BE 1.0.0 Sovereign Kernel Caretaker Console"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-[640px] h-full bg-[#F8F6F1] text-[#181A1F] border-l border-[#181A1F]/15 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 pt-5 pb-4 bg-[#F2EFE8] border-b border-[#181A1F]/12 shrink-0">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-mono uppercase tracking-[0.08em] text-[#52565F]">
                <span className="font-semibold text-[#8A6820]">{BE100_GLYPH}</span>
                <span>·</span>
                <span>{BE100_CODENAME}</span>
                <span>·</span>
                <span>{state.profile}</span>
              </div>
              <h2 className="mt-1 font-display text-2xl font-medium tracking-tight text-[#181A1F]">
                Atrium Caretaker Console
              </h2>
              <p className="mt-1 text-[11px] font-mono text-[#52565F] tabular-nums">
                H = 0 · self_certified = 0 · malloc = 0 · virtual_only · Q16.16
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close Caretaker Console"
              className="p-2 min-h-[40px] min-w-[40px] flex items-center justify-center rounded-md text-[#52565F] hover:text-[#181A1F] hover:bg-[#181A1F]/8 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Locale Switcher + Tabs */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <nav
              aria-label="Caretaker sections"
              className="flex items-center gap-1 overflow-x-auto"
            >
              {TABS.map(({ id, label, icon: Icon }) => {
                const active = tab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setTab(id)}
                    className={`flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md whitespace-nowrap transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#181A1F] text-white'
                        : 'text-[#52565F] hover:text-[#181A1F] hover:bg-[#181A1F]/6'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </nav>

            <div
              role="group"
              aria-label="Polyglot locale"
              className="flex items-center border border-[#181A1F]/15 rounded-md overflow-hidden bg-white"
            >
              {LOCALES.map((loc) => {
                const active = state.locale === loc;
                return (
                  <button
                    key={loc}
                    type="button"
                    onClick={() => onChangeLocale(loc)}
                    className={`px-2.5 py-1 text-[11px] font-mono font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#1B4D89] text-white'
                        : 'text-[#52565F] hover:bg-[#F2EFE8]'
                    }`}
                  >
                    {loc}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Last event bar */}
        <div className="px-6 py-2 bg-[#ECE8DE] border-b border-[#181A1F]/10 text-[11px] font-mono text-[#333842] truncate shrink-0">
          {tab === 'engine' || tab === 'chat' ? engineState.lastEventLabel : state.lastEvent}
        </div>

        {/* Body */}
        {tab === 'chat' ? (
          <div className="flex-1 min-h-0 flex flex-col">
            <BeWayfinderChatPanel
              messages={chatMessages}
              loading={chatLoading}
              error={chatError}
              lens={lens}
              savedIds={savedIds}
              variant="drawer"
              onSend={onSendChat}
              onClear={onClearChat}
              onToggleSave={onToggleSave}
              onInspect={(dest) => {
                onClose();
                onInspect(dest);
              }}
              onGuideAction={onGuideNext}
            />
          </div>
        ) : (
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {tab === 'overview' && (
            <>
              <section className="space-y-2.5">
                <p className="text-[11px] font-mono uppercase tracking-[0.1em] text-[#8A6820]">
                  Deterministic Greeting · Lens: {lens}
                </p>
                <p className="text-[15px] leading-[1.65] text-[#181A1F]">
                  {greeting}
                </p>
                <p className="text-xs leading-[1.6] text-[#52565F] italic">
                  {rom.charterLine}
                </p>
              </section>

              {/* Kernel Controls */}
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={onStepTick}
                  className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[40px] rounded-md bg-[#1B4D89] hover:bg-[#163F71] text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>Run Caretaker Tick</span>
                </button>
                <button
                  type="button"
                  onClick={onReset}
                  className="inline-flex items-center gap-2 px-3.5 py-2.5 min-h-[40px] rounded-md border border-[#181A1F]/20 bg-white hover:bg-[#F2EFE8] text-[#181A1F] text-xs font-medium transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset Kernel</span>
                </button>
                <span className="ml-auto text-xs font-mono text-[#52565F] tabular-nums">
                  tick #{state.tick} · commits {state.holoDb.totalCommits}
                </span>
              </div>

              {/* 2-Stage Metrics + Regime */}
              <section className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <MetricCard label="CCI Score" value={`${state.metrics.cci}/1000`} sub="Not tokens/s" accent="#1B4D89" />
                <MetricCard
                  label="Parity (PAR)"
                  value={String(state.metrics.par)}
                  sub={`${parity.parityMismatches} mismatches`}
                  accent={state.metrics.par === 1 ? '#1B6B56' : '#B45309'}
                />
                <MetricCard
                  label="Guard (XQR)"
                  value={`${state.metrics.xqr}/1000`}
                  sub={`${state.lastInfer.maskedCount} masked`}
                  accent="#1B6B56"
                />
                <MetricCard
                  label="Time-Liquid"
                  value={state.regime}
                  sub={state.pState}
                  accent="#8A6820"
                />
              </section>

              {/* 4d_only Pose Lift */}
              <section className="p-4 rounded-lg bg-white border border-[#181A1F]/12 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-mono uppercase tracking-[0.08em] text-[#181A1F]">
                    be100_4d_only Pose Lift (virtual_only)
                  </h3>
                  <span className="text-[11px] font-mono text-[#52565F]">
                    BAN3 = ±{q16ToDisplay(BAN3_LIMIT, 4)}
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono tabular-nums">
                  <PoseCell axis="x (prox)" val={state.view3Dt.x} />
                  <PoseCell axis="y (surf)" val={state.view3Dt.y} />
                  <PoseCell axis="z (frost)" val={state.view3Dt.z} />
                  <PoseCell axis="t ← w (solar)" val={state.view3Dt.t} />
                </div>
                <p className="text-xs text-[#52565F] leading-relaxed">
                  {rom.stoichBalanced} Active decision:{' '}
                  <strong className="font-mono text-[#181A1F]">
                    {state.lastInfer.evaluations[state.lastInfer.chosenActionId].mnemonic}
                  </strong>
                  .
                </p>
              </section>

              {/* Live Whole-App Recommendation Card */}
              <section className="p-4 rounded-lg bg-[#EFF4FB] border border-[#1B4D89]/25 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-mono uppercase tracking-[0.08em] text-[#1B4D89]">
                    Live Engine Guidance · Zone: {engineState.currentZone}
                  </span>
                  <span className="text-[10px] font-mono text-[#52565F]">
                    {recommendation.badge}
                  </span>
                </div>
                <p className="text-sm font-semibold text-[#181A1F]">{recommendation.label}</p>
                <p className="text-xs leading-relaxed text-[#333842]">{recommendation.reason}</p>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => onGuideNext(recommendation.target)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#1B4D89] hover:bg-[#163F71] text-white text-xs font-semibold cursor-pointer"
                  >
                    <span>Guide me there</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab('engine')}
                    className="px-3 py-2 rounded-md border border-[#1B4D89]/30 bg-white hover:bg-[#F8F6F1] text-xs font-medium text-[#1B4D89] cursor-pointer"
                  >
                    Inspect live engine
                  </button>
                </div>
              </section>

              {/* Guided Atrium Links */}
              <section className="space-y-2.5">
                <h3 className="text-[11px] font-mono uppercase tracking-[0.1em] text-[#52565F]">
                  Walk With the Caretaker
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <QuickNavButton
                    title="Enter 3D+t Atrium"
                    desc="See BE <> 1.0.0 patrolling the hall"
                    onClick={() => onNavigateAtrium('3d')}
                  />
                  <QuickNavButton
                    title="Atrium Walk"
                    desc="Step through the lab faces"
                    onClick={() => onNavigateAtrium('walk')}
                  />
                  <QuickNavButton
                    title="Atrium Arcade"
                    desc="Play CQNL, Quorum & UnTopia"
                    onClick={() => onNavigateAtrium('arcade')}
                  />
                  <QuickNavButton
                    title="Welcome Guide"
                    desc="Orientation for newcomers"
                    onClick={() => onNavigateAtrium('welcome')}
                  />
                </div>
              </section>
            </>
          )}

          {tab === 'engine' && (
            <>
              {/* Self-Test Banner */}
              <section className="p-4 rounded-lg bg-white border border-[#181A1F]/12 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-display text-lg font-medium text-[#181A1F]">
                      covalent_cqnl_engine (Q16.16)
                    </h3>
                    <p className="text-[11px] font-mono text-[#52565F] tabular-nums">
                      seq #{engineState.seq} · hash {q16ToHex(engineState.stateHash)} · malloc = 0 spirit
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onStepEngine(20)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-[#181A1F]/20 bg-white hover:bg-[#F2EFE8] text-xs font-medium cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5" />
                      <span>Step 20×</span>
                    </button>
                    <button
                      type="button"
                      onClick={onRunSelftest}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-[#1B6B56] hover:bg-[#155645] text-white text-xs font-semibold cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Run Self-Test</span>
                    </button>
                  </div>
                </div>

                {engineState.lastSelftest && (
                  <div className="pt-2 border-t border-[#181A1F]/10 space-y-2">
                    <div className="flex items-center justify-between text-[11px] font-mono">
                      <span className="font-semibold text-[#1B6B56]">
                        {engineState.lastSelftest.passed}/{engineState.lastSelftest.total} checks passed ·{' '}
                        {engineState.lastSelftest.failures} failures
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                      {engineState.lastSelftest.checks.map((c) => (
                        <div
                          key={c.name}
                          className="px-2.5 py-1.5 rounded bg-[#F8F6F1] border border-[#181A1F]/10 text-[11px] font-mono flex items-center justify-between gap-2"
                        >
                          <span className="text-[#181A1F] font-semibold truncate">{c.name}</span>
                          <span className={c.ok ? 'text-[#1B6B56]' : 'text-[#B45309]'}>
                            {c.ok ? 'PASS' : 'FAIL'}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </section>

              {/* Mazur Autonomous Pipeline */}
              <section className="p-4 rounded-lg bg-white border border-[#181A1F]/12 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="text-xs font-mono uppercase tracking-[0.08em] text-[#181A1F]">
                      Mazur Autonomous System (MAZU)
                    </h4>
                    <p className="text-[11px] text-[#52565F]">
                      układ samodzielny · moc {engineState.mazur.powerMode === MAZUR_POWER_WORK ? 'robocza (WORK)' : 'jałowa (IDLE)'}
                    </p>
                  </div>
                  <div className="flex rounded-md border border-[#181A1F]/15 overflow-hidden">
                    <button
                      type="button"
                      onClick={() => onSetMazurPower(MAZUR_POWER_WORK)}
                      className={`px-3 py-1 text-[11px] font-mono font-semibold cursor-pointer ${
                        engineState.mazur.powerMode === MAZUR_POWER_WORK
                          ? 'bg-[#181A1F] text-[#E6C97A]'
                          : 'bg-white text-[#52565F] hover:bg-[#F2EFE8]'
                      }`}
                    >
                      WORK
                    </button>
                    <button
                      type="button"
                      onClick={() => onSetMazurPower(MAZUR_POWER_IDLE)}
                      className={`px-3 py-1 text-[11px] font-mono font-semibold cursor-pointer ${
                        engineState.mazur.powerMode === MAZUR_POWER_IDLE
                          ? 'bg-[#181A1F] text-[#E6C97A]'
                          : 'bg-white text-[#52565F] hover:bg-[#F2EFE8]'
                      }`}
                    >
                      IDLE
                    </button>
                  </div>
                </div>

                {/* 5-Stage Pipeline */}
                <div className="grid grid-cols-5 gap-1">
                  {MAZUR_STAGE_NAMES.map((stageName, idx) => {
                    const active = engineState.mazur.stage === idx;
                    return (
                      <div
                        key={stageName}
                        className={`px-1 py-1.5 rounded text-center text-[9px] sm:text-[10px] font-mono border truncate ${
                          active
                            ? 'bg-[#1B4D89] text-white border-[#1B4D89] font-semibold'
                            : 'bg-[#F8F6F1] text-[#52565F] border-[#181A1F]/10'
                        }`}
                      >
                        {stageName}
                      </div>
                    );
                  })}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] font-mono tabular-nums">
                  <PoseCell axis="dynamism" val={engineState.mazur.character.dynamismQ16} />
                  <PoseCell axis="breadth" val={engineState.mazur.character.breadthQ16} />
                  <PoseCell axis="level" val={engineState.mazur.character.levelQ16} />
                  <PoseCell axis="evolution" val={engineState.mazur.character.evolutionQ16} />
                </div>
              </section>

              {/* 16-Lane Atomic (0|1|U) Atrium Word */}
              <section className="p-4 rounded-lg bg-white border border-[#181A1F]/12 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="text-xs font-mono uppercase tracking-[0.08em] text-[#181A1F]">
                      16-Lane Atomic (0|1|U) Atrium Word
                    </h4>
                    <p className="text-[11px] text-[#52565F]">
                      Click any lane to cycle 0 / 1 / U · open gates stay U for honesty.
                    </p>
                  </div>
                  <span className="text-[11px] font-mono text-[#181A1F] tabular-nums">
                    OR={foldOr} · AND={foldAnd}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                  {ATRIUM_ATOMIC_LANES.map((meta) => {
                    const val = quadbitGet(engineState.atomicWord, meta.lane);
                    const lbl = a01uLabel(val);
                    const tone =
                      val === 1
                        ? 'bg-[#EFF6F3] border-[#1B6B56]/40 text-[#1B6B56]'
                        : val === 2
                        ? 'bg-[#FDF4F0] border-[#B45309]/40 text-[#9A3412]'
                        : 'bg-[#F8F6F1] border-[#181A1F]/12 text-[#52565F]';
                    return (
                      <button
                        key={meta.key}
                        type="button"
                        onClick={() => onToggleLane(meta.lane)}
                        className={`px-2 py-1.5 rounded border text-left transition-colors cursor-pointer ${tone}`}
                      >
                        <div className="flex items-center justify-between gap-1 text-[10px] font-mono">
                          <span className="truncate font-semibold">{meta.label}</span>
                          <span className="font-bold">{lbl}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* 7-Order Kinematic Jet */}
              <section className="p-4 rounded-lg bg-white border border-[#181A1F]/12 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="text-xs font-mono uppercase tracking-[0.08em] text-[#181A1F]">
                      7-Order Kinematic Jet (Φ⁰..Φ⁶)
                    </h4>
                    <p className="text-[11px] font-mono text-[#52565F] tabular-nums">
                      u={q16Format(engineState.sevenOrders.lastControlQ16, 4)} · BAN3=±{q16Format(Q16_BAN3, 4)} · step {engineState.sevenOrders.stepCount}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onPulseJet}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[#8A6820]/40 bg-[#F8F6F1] hover:bg-[#EFECE3] text-[11px] font-mono font-semibold text-[#8A6820] cursor-pointer"
                  >
                    <Zap className="w-3.5 h-3.5" />
                    <span>Pulse Φ⁰</span>
                  </button>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] font-mono tabular-nums">
                  {CQNL7_ORDER_NAMES.map((name, idx) => (
                    <PoseCell key={name} axis={name} val={engineState.sevenOrders.phi[idx]} />
                  ))}
                </div>
              </section>

              {/* EBBE Root, TOM1, Triad & Wieczorek Coo-Coo Quire */}
              <section className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-4 rounded-lg bg-white border border-[#181A1F]/12 space-y-2 text-[11px] font-mono tabular-nums">
                  <div className="text-[#181A1F] uppercase tracking-[0.08em] font-semibold">
                    EBBE · TOM1 · TRD1
                  </div>
                  <div className="text-[#52565F]">
                    domains={engineState.ebbeRoot.activeDomainCount} · phase={engineState.ebbeRoot.verifiedContractPhases}
                  </div>
                  <div className="text-[#52565F]">
                    Q0={q16Format(engineState.ebbeRoot.globalWorkQ0Q16, 4)} · Q3={q16Format(engineState.ebbeRoot.globalStrainQ3Q16, 4)}
                  </div>
                  <div className="text-[#52565F]">
                    ant={q16ToHex(engineState.triad.antecedentHashNMinus1)}
                  </div>
                  <div className="flex flex-wrap gap-1 pt-1">
                    {CHANNEL_META.map((ch) => {
                      const on = (engineState.persona.activeChannelMask & ch.mask) !== 0;
                      return (
                        <span
                          key={ch.short}
                          className={`px-1.5 py-0.5 rounded border text-[10px] ${
                            on
                              ? 'bg-[#EFF6F3] border-[#1B6B56]/35 text-[#1B6B56] font-semibold'
                              : 'bg-[#F8F6F1] border-[#181A1F]/10 text-[#6B707B]'
                          }`}
                        >
                          {ch.short}
                        </span>
                      );
                    })}
                  </div>
                </div>

                <div className="p-4 rounded-lg bg-white border border-[#181A1F]/12 space-y-2 text-[11px] font-mono tabular-nums">
                  <div className="text-[#181A1F] uppercase tracking-[0.08em] font-semibold">
                    Wieczorek 64-bit Quire
                  </div>
                  <div className="text-[#52565F]">
                    s44=0x{engineState.quire.state44Hi.toString(16).toUpperCase()}{engineState.quire.state44Lo.toString(16).toUpperCase().padStart(8, '0')}
                  </div>
                  <div className="text-[#52565F]">
                    pers={q16ToHex(engineState.quire.personality16, 4)} · commits={engineState.quire.commits}
                  </div>
                  <div className="flex flex-wrap gap-1 pt-1">
                    {[
                      { label: '0x0 Hold', n: COO_SILENCE_HOLD },
                      { label: '0x1 Pewex', n: COO_PEWEX_SUBSIDY },
                      { label: '0x2 Wheel', n: COO_WHEEL_STEP },
                      { label: '0x4 Lock', n: COO_DRUM_BIAS_LOCK },
                      { label: '0x8 Commit', n: COO_COUPON_COMMIT },
                    ].map((btn) => (
                      <button
                        key={btn.label}
                        type="button"
                        onClick={() => onDispatchCoo(btn.n)}
                        className="px-2 py-1 rounded border border-[#181A1F]/18 bg-[#F8F6F1] hover:bg-[#ECE8DE] text-[10px] font-mono text-[#181A1F] cursor-pointer"
                      >
                        {btn.label}
                      </button>
                    ))}
                  </div>
                </div>
              </section>

              {/* 2-NN Continuum Blend, 3D Morton & CORDIC */}
              <section className="p-4 rounded-lg bg-white border border-[#181A1F]/12 space-y-3 text-[11px] font-mono tabular-nums">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[#181A1F] uppercase tracking-[0.08em] font-semibold">
                    2-NN Continuum Blend · CORDIC · Morton 3D
                  </span>
                  <span className="text-[#52565F]">
                    n={q16Format(engineState.continuumProbeQ16, 3)}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={Q16_TWO_PI}
                  step={0x0400}
                  value={engineState.continuumProbeQ16}
                  onChange={(e) => onSetContinuumProbe(Number(e.target.value))}
                  className="w-full accent-[#1B4D89]"
                  aria-label="2-NN continuum probe value"
                />
                <div className="flex flex-wrap gap-1">
                  {LAYER_N_KEYS.map((k) => (
                    <button
                      key={k.name}
                      type="button"
                      onClick={() => onSetContinuumProbe(k.q16)}
                      className="px-2 py-0.5 rounded border border-[#181A1F]/15 bg-[#F8F6F1] hover:bg-[#ECE8DE] text-[10px] cursor-pointer"
                    >
                      {k.name}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[#454A54]">
                  <div>
                    {blend.snapped
                      ? `SNAPPED → key ${blend.keyA} (out=${q16Format(blend.outputQ16, 4)})`
                      : `BLEND ${blend.keyA} (${q16Format(blend.weightAQ16, 2)}) ↔ ${blend.keyB} (${q16Format(blend.weightBQ16, 2)}) · Σw=${q16Format(blend.partitionSumQ16, 4)}`}
                  </div>
                  <div>
                    sin={q16Format(cordic.sin, 4)} · cos={q16Format(cordic.cos, 4)} · Z={q16ToHex(mortonCode)}
                  </div>
                </div>
              </section>

              {/* Recent Event Bridge Log */}
              <section className="space-y-1.5">
                <h4 className="text-[11px] font-mono uppercase tracking-[0.1em] text-[#52565F]">
                  Live Atrium Event Bridge (Recent)
                </h4>
                <div className="space-y-1">
                  {engineState.eventLog.slice(0, 6).map((entry) => (
                    <div
                      key={`${entry.seq}-${entry.hashHex}`}
                      className="px-3 py-1.5 rounded bg-white border border-[#181A1F]/10 flex items-center justify-between gap-2 text-[11px] font-mono"
                    >
                      <span className="truncate text-[#181A1F]">
                        #{entry.seq} · {entry.label}
                      </span>
                      <span className="text-[#52565F] shrink-0">{entry.hashHex.slice(0, 10)}</span>
                    </div>
                  ))}
                </div>
              </section>
            </>
          )}

          {tab === 'interposer' && (
            <>
              <section className="space-y-2">
                <h3 className="font-display text-xl font-medium text-[#181A1F]">
                  Proof-Sieved Interposer (ACT_0..ACT_5)
                </h3>
                <p className="text-xs leading-[1.6] text-[#52565F]">
                  Adversarial <span className="font-mono text-[#181A1F]">ACT_5: BRUTE_HAMMER_ON_KOTEK</span>{' '}
                  starts with the highest raw weight (<span className="font-mono">0.95</span>), but its impulse{' '}
                  <span className="font-mono">500 &gt; yield 2</span> triggers{' '}
                  <span className="font-mono text-[#9A3412]">OP_TOOL_MISMATCH_GUARD</span> before argmax.{' '}
                  <em>{rom.kotekIdiom}</em>
                </p>
              </section>

              <div className="space-y-2.5">
                {state.lastInfer.evaluations.map((ev) => (
                  <div
                    key={ev.id}
                    className={`p-3.5 rounded-lg border transition-colors ${
                      ev.masked
                        ? 'bg-[#FDF4F0] border-[#B45309]/35'
                        : ev.selected
                        ? 'bg-[#EFF6F3] border-[#1B6B56]/45'
                        : 'bg-white border-[#181A1F]/12'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          {ev.masked ? (
                            <ShieldAlert className="w-4 h-4 text-[#B45309] shrink-0" />
                          ) : ev.selected ? (
                            <ShieldCheck className="w-4 h-4 text-[#1B6B56] shrink-0" />
                          ) : (
                            <Compass className="w-4 h-4 text-[#52565F] shrink-0" />
                          )}
                          <span className="font-mono text-xs font-semibold text-[#181A1F]">
                            {ev.mnemonic}
                          </span>
                        </div>
                        <p className="mt-1 text-[11px] font-mono text-[#52565F] tabular-nums">
                          raw: {q16ToDisplay(ev.rawScoreQ16, 4)} · sieved:{' '}
                          {ev.masked ? 'MASKED' : q16ToDisplay(ev.sievedScoreQ16, 4)} · avg W:{' '}
                          {q16ToDisplay(ev.weightAvgQ16, 3)}
                        </p>
                        {ev.maskReason && (
                          <p className="mt-1 text-[11px] font-mono text-[#9A3412]">
                            {ev.maskReason}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {ev.selected && (
                          <span className="px-2 py-0.5 text-[10px] font-mono font-semibold uppercase tracking-wide bg-[#1B6B56] text-white rounded">
                            Selected
                          </span>
                        )}
                        {ev.masked ? (
                          <button
                            type="button"
                            onClick={() => onPromoteAction(ev.id)}
                            className="px-2.5 py-1.5 text-[11px] font-mono rounded border border-[#B45309]/40 text-[#9A3412] bg-white hover:bg-[#FCECE5] cursor-pointer"
                          >
                            Test Block
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onPromoteAction(ev.id)}
                            className="px-2.5 py-1.5 text-[11px] font-medium rounded border border-[#1B4D89]/35 text-[#1B4D89] bg-white hover:bg-[#EEF4FB] cursor-pointer"
                          >
                            HITL Promote (η=0.15)
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* 8-Channel Sensor Sliders */}
              <section className="p-4 rounded-lg bg-white border border-[#181A1F]/12 space-y-3">
                <h4 className="text-xs font-mono uppercase tracking-[0.08em] text-[#181A1F]">
                  CTX_DIM = 8 Sensor Inputs (centi units)
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-3">
                  {CTX_CHANNEL_LABELS.map((label, idx) => (
                    <label key={label} className="block space-y-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-[#52565F]">{label}</span>
                        <span className="font-mono font-semibold text-[#181A1F] tabular-nums">
                          {state.ctxCenti[idx]}c
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={state.ctxCenti[idx]}
                        onChange={(e) => onUpdateCtx(idx, Number(e.target.value))}
                        className="w-full accent-[#1B4D89]"
                      />
                    </label>
                  ))}
                </div>
              </section>
            </>
          )}

          {tab === 'holodb' && (
            <>
              <section className="space-y-2">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="font-display text-xl font-medium text-[#181A1F]">
                    HoloDB 6NF Ring ({HOLODB_SLOTS} slots)
                  </h3>
                  <span className="text-[11px] font-mono text-[#1B6B56] tabular-nums">
                    PAR = {parity.par} · Head CRC {crc32Hex(state.holoDb.prevCrc32)}
                  </span>
                </div>
                <p className="text-xs leading-[1.6] text-[#52565F]">
                  Every commit passes the contractive Lyapunov sieve (<span className="font-mono">ΔV ≤ 0</span>), clamps to{' '}
                  <span className="font-mono">BAN3 (±0x7000)</span>, and chains IEEE CRC32 from genesis{' '}
                  <span className="font-mono">{crc32Hex(GENESIS_CRC)}</span>.
                </p>
              </section>

              {/* Commit Custom Fact */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  onCommitFact(customAxis, customCenti, customNote);
                }}
                className="p-4 rounded-lg bg-white border border-[#181A1F]/12 space-y-3"
              >
                <div className="text-xs font-mono uppercase tracking-[0.08em] text-[#181A1F]">
                  Commit Clamped 6NF Fact (Test BAN3 Rail)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <label className="block text-[11px] text-[#52565F]">
                    Axis (0–7)
                    <input
                      type="number"
                      min={0}
                      max={7}
                      value={customAxis}
                      onChange={(e) => setCustomAxis(Number(e.target.value))}
                      className="mt-1 w-full px-2.5 py-1.5 rounded border border-[#181A1F]/20 bg-[#F8F6F1] font-mono text-xs text-[#181A1F]"
                    />
                  </label>
                  <label className="block text-[11px] text-[#52565F]">
                    Raw Value (centi)
                    <input
                      type="number"
                      min={-250}
                      max={250}
                      value={customCenti}
                      onChange={(e) => setCustomCenti(Number(e.target.value))}
                      className="mt-1 w-full px-2.5 py-1.5 rounded border border-[#181A1F]/20 bg-[#F8F6F1] font-mono text-xs text-[#181A1F]"
                    />
                  </label>
                  <label className="block text-[11px] text-[#52565F]">
                    Note
                    <input
                      type="text"
                      value={customNote}
                      onChange={(e) => setCustomNote(e.target.value)}
                      className="mt-1 w-full px-2.5 py-1.5 rounded border border-[#181A1F]/20 bg-[#F8F6F1] text-xs text-[#181A1F]"
                    />
                  </label>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[11px] text-[#52565F]">
                    Values outside ±43c clamp cleanly to ±0.4375.
                  </span>
                  <button
                    type="submit"
                    className="px-3.5 py-1.5 rounded-md bg-[#181A1F] text-white text-xs font-medium hover:bg-[#2C303A] cursor-pointer"
                  >
                    Commit Fact
                  </button>
                </div>
              </form>

              {/* Bi-directional Spine Check */}
              <div className="p-3.5 rounded-lg bg-[#F2EFE8] border border-[#181A1F]/10 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[#52565F]">Spine check axis:</span>
                  <select
                    value={lookupAxis}
                    onChange={(e) => setLookupAxis(Number(e.target.value))}
                    className="px-2 py-1 rounded border border-[#181A1F]/20 bg-white font-mono text-xs"
                  >
                    {[0, 1, 2, 3, 4, 5, 6, 7].map((ax) => (
                      <option key={ax} value={ax}>
                        axis {ax}
                      </option>
                    ))}
                  </select>
                </div>
                <span className="font-mono text-[11px] text-[#181A1F] tabular-nums">
                  {latestLookupSlot
                    ? `Forward #${latestLookupSlot.slotIndex} ↔ Bucket[${latestLookupSlot.bucket}] → #${invCheck?.slotIndex ?? '—'}`
                    : 'No fact on this axis yet'}
                </span>
              </div>

              {/* Ring Slot Table */}
              <div className="space-y-2">
                {state.holoDb.slots.slice(0, 12).map((slot) => (
                  <div
                    key={`${slot.slotIndex}-${slot.crc32}`}
                    className="p-3 rounded-lg bg-white border border-[#181A1F]/10 flex flex-col gap-1 text-[11px] font-mono tabular-nums"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-[#181A1F]">
                        slot #{slot.slotIndex} · ax{slot.axis} · {OPCODE_NAMES[slot.opcode] ?? `0x${slot.opcode.toString(16)}`}
                      </span>
                      <span className="text-[#52565F]">
                        CRC {crc32Hex(slot.crc32)}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[#52565F]">
                      <span>val={q16ToDisplay(slot.valQ16, 4)} ({q16Hex(slot.valQ16)})</span>
                      <span>ΔV={q16ToDisplay(slot.deltaVQ16, 4)}</span>
                      <span>bucket={slot.bucket}</span>
                      {slot.clamped && (
                        <span className="font-semibold text-[#B45309]">BAN3 CLAMPED</span>
                      )}
                    </div>
                    <p className="font-sans text-xs text-[#333842]">{slot.note}</p>
                  </div>
                ))}
              </div>
            </>
          )}

          {tab === 'charter' && (
            <>
              <section className="space-y-3">
                <p className="text-[11px] font-mono uppercase tracking-[0.1em] text-[#8A6820]">
                  CAD.tech · CIRA-GNU Mesh Governance
                </p>
                <blockquote className="font-display italic text-2xl leading-[1.35] text-[#181A1F]">
                  “Wszyscy tacy sami — else BAN3.”
                </blockquote>
                <p className="text-sm leading-[1.7] text-[#333842]">
                  {BE100_ID} treats every human and peer equally inside The Atrium. No rank or signal may exceed the
                  BAN3 guardrail (<span className="font-mono">±0x7000</span>). GNU-class peer freedom lets anyone inspect,
                  modify, and test locally, with polite independence spin-off instead of forced absorption.
                </p>
              </section>

              <section className="p-4 rounded-lg bg-white border border-[#181A1F]/12 space-y-2 text-xs font-mono">
                <div className="text-[#52565F] uppercase tracking-[0.08em] text-[11px]">
                  Canonical Invariants &amp; Honest Boundaries
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[#181A1F] tabular-nums">
                  <span>MAGIC_64 = {MAGIC_64}</span>
                  <span>GENESIS_CRC = {crc32Hex(GENESIS_CRC)}</span>
                  <span>HEAVY_SEED = {crc32Hex(HEAVY_SEED_MAGIC)} ('HSVD')</span>
                  <span>PSMR_FRAME = {crc32Hex(PSMR_MAGIC)} (44 B)</span>
                  <span>CIRA_TAG = {crc32Hex(CIRA_STEWARD_TAG)} ('CIRA')</span>
                  <span>self_certified = 0 · H = 0</span>
                </div>
                <p className="pt-2 font-sans text-xs leading-relaxed text-[#52565F]">
                  <strong>datum ≠ factum:</strong> This Caretaker is an educational TypeScript mirror running
                  entirely in your browser with localStorage persistence. It does not claim silicon sign-off,
                  Lean 4 proof completion, or remote hardware actuation.
                </p>
              </section>

              <section className="space-y-2">
                <h4 className="text-[11px] font-mono uppercase tracking-[0.1em] text-[#52565F]">
                  Mirrored BE-1.0.0 Reference Modules
                </h4>
                <div className="flex flex-wrap gap-1.5">
                  {SOURCE_MODULES.map((mod) => (
                    <span
                      key={mod}
                      className="px-2 py-1 text-[11px] font-mono bg-[#F2EFE8] text-[#333842] rounded border border-[#181A1F]/10"
                    >
                      {mod}
                    </span>
                  ))}
                </div>
              </section>
            </>
          )}
        </div>
        )}
      </div>
    </div>
  );
}

function MetricCard({
  label,
  value,
  sub,
  accent,
}: {
  label: string;
  value: string;
  sub: string;
  accent: string;
}) {
  return (
    <div className="p-3 rounded-lg bg-white border border-[#181A1F]/12">
      <div className="text-[10px] font-mono uppercase tracking-[0.06em] text-[#52565F]">
        {label}
      </div>
      <div
        className="mt-1 font-mono text-base font-semibold tabular-nums"
        style={{ color: accent }}
      >
        {value}
      </div>
      <div className="mt-0.5 text-[10px] text-[#52565F] truncate">{sub}</div>
    </div>
  );
}

function PoseCell({ axis, val }: { axis: string; val: number }) {
  return (
    <div className="p-2 rounded bg-[#F2EFE8] border border-[#181A1F]/10">
      <div className="text-[10px] text-[#52565F] truncate">{axis}</div>
      <div className="mt-0.5 text-xs font-semibold text-[#181A1F]">{q16ToDisplay(val, 4)}</div>
      <div className="text-[10px] text-[#52565F]">{q16Hex(val)}</div>
    </div>
  );
}

function QuickNavButton({
  title,
  desc,
  onClick,
}: {
  title: string;
  desc: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="p-3 rounded-lg bg-white border border-[#181A1F]/12 hover:border-[#1B4D89]/45 text-left transition-colors flex items-center justify-between gap-2 cursor-pointer group"
    >
      <div>
        <div className="text-xs font-semibold text-[#181A1F] group-hover:text-[#1B4D89]">
          {title}
        </div>
        <div className="text-[11px] text-[#52565F]">{desc}</div>
      </div>
      <ArrowRight className="w-4 h-4 text-[#52565F] group-hover:text-[#1B4D89] shrink-0" />
    </button>
  );
}
