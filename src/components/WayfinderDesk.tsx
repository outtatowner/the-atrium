import { ArrowRight, Cpu, Shield } from 'lucide-react';
import { BE100_GLYPH, Be100CaretakerState, Be100Locale } from '../lib/be100Caretaker';
import { BE_CHAT_STARTER_PROMPTS, BeChatMessage } from '../lib/beChat';
import {
  ATRIUM_ATOMIC_LANES,
  CovalentCaretakerEngineState,
  GuideTarget,
  MAZUR_POWER_WORK,
  quadbitGet,
} from '../lib/covalentCqnlEngine';
import { LENS_OPTIONS, LabDestination, LensId } from '../lib/labCatalog';
import { BeWayfinderChatPanel } from './BeWayfinderChatPanel';

interface WayfinderDeskProps {
  lens: LensId;
  savedIds: string[];
  beState: Be100CaretakerState;
  engineState: CovalentCaretakerEngineState;
  messages: BeChatMessage[];
  loading: boolean;
  error: string | null;
  onSendMessage: (text: string) => void;
  onClearChat: () => void;
  onChangeLocale: (locale: Be100Locale) => void;
  onOpenConsoleTab: (tab: 'chat' | 'engine' | 'overview') => void;
  onToggleSave: (destinationId: string) => void;
  onInspect: (destination: LabDestination) => void;
  onGuideAction: (target: GuideTarget) => void;
}

const LOCALES: Be100Locale[] = ['EN', 'PL', 'NP', 'CQNL'];

export function WayfinderDesk({
  lens,
  savedIds,
  beState,
  engineState,
  messages,
  loading,
  error,
  onSendMessage,
  onClearChat,
  onChangeLocale,
  onOpenConsoleTab,
  onToggleSave,
  onInspect,
  onGuideAction,
}: WayfinderDeskProps) {
  const activeLens = LENS_OPTIONS.find((l) => l.id === lens) ?? LENS_OPTIONS[2];
  const visitedZones = ATRIUM_ATOMIC_LANES.slice(0, 12).filter(
    (m) => quadbitGet(engineState.atomicWord, m.lane) === 1
  ).length;
  const isWork = engineState.mazur.powerMode === MAZUR_POWER_WORK;

  return (
    <section id="wayfinder" className="scroll-mt-16 py-16 md:py-20 hairline-b">
      <div className="mx-auto max-w-[1200px] px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          <div className="lg:col-span-5 space-y-6">
            <div>
              <p className="text-xs font-mono uppercase tracking-[0.12em] text-[#8A6820] mb-3 inline-flex items-center gap-2">
                <Shield className="w-3.5 h-3.5" />
                06. {BE100_GLYPH} · Wayfinder Chat
              </p>
              <h2 className="font-display text-[clamp(1.75rem,3vw,2.5rem)] leading-[1.15] font-medium text-[#181A1F]">
                Talk with <span className="whitespace-nowrap">BE &lt;&gt;</span> directly—no background required.
              </h2>
              <p className="mt-4 text-[15px] leading-[1.68] text-[#52565F]">
                BE &lt;&gt; 1.0.0 is now linked directly to the Wayfinder desk. Every message you send
                stays synced with the floating dock and Caretaker Console, adapts to your{' '}
                <strong className="font-semibold text-[#181A1F]">{activeLens.label}</strong> lens,
                and steps the live Q16.16 kernel honest-by-design.
              </p>
            </div>

            {/* Live Linked BE <> Bridge Card */}
            <div className="rounded-xl bg-[#F2EFE8] border border-[#8A6820]/30 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-mono uppercase tracking-[0.08em] text-[#8A6820] font-semibold">
                  Linked Kernel Bridge
                </span>
                <div
                  role="group"
                  aria-label="BE <> chat locale"
                  className="flex items-center border border-[#181A1F]/15 rounded overflow-hidden bg-white"
                >
                  {LOCALES.map((loc) => (
                    <button
                      key={loc}
                      type="button"
                      onClick={() => onChangeLocale(loc)}
                      className={`px-2 py-0.5 text-[10px] font-mono font-semibold cursor-pointer ${
                        beState.locale === loc
                          ? 'bg-[#1B4D89] text-white'
                          : 'text-[#52565F] hover:bg-[#F2EFE8]'
                      }`}
                    >
                      {loc}
                    </button>
                  ))}
                </div>
              </div>

              <p className="font-mono text-[11px] text-[#333842] tabular-nums leading-relaxed">
                zone: {engineState.currentZone} ({visitedZones}/12) · tick #{beState.tick} ·{' '}
                {isWork ? 'WORK' : 'IDLE'} · CCI {beState.metrics.cci}/1000 · PAR={beState.metrics.par}
              </p>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onOpenConsoleTab('chat')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#181A1F] hover:bg-[#2C303A] text-white text-xs font-medium cursor-pointer"
                >
                  <span>Open in Drawer</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onOpenConsoleTab('engine')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[#181A1F]/20 bg-white hover:bg-[#F8F6F1] text-xs font-medium text-[#181A1F] cursor-pointer"
                >
                  <Cpu className="w-3.5 h-3.5 text-[#8A6820]" />
                  <span>Inspect Engine</span>
                </button>
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold text-[#52565F] mb-2.5">
                Start a conversation with one tap
              </p>
              <div className="flex flex-col gap-2">
                {BE_CHAT_STARTER_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    disabled={loading}
                    onClick={() => onSendMessage(prompt)}
                    className="text-left px-4 py-2.5 text-sm text-[#181A1F] bg-white hairline-all rounded-md hover:bg-[#ECE8E0]/60 transition-colors cursor-pointer disabled:opacity-60"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <BeWayfinderChatPanel
              messages={messages}
              loading={loading}
              error={error}
              lens={lens}
              savedIds={savedIds}
              variant="desk"
              onSend={onSendMessage}
              onClear={onClearChat}
              onToggleSave={onToggleSave}
              onInspect={onInspect}
              onGuideAction={onGuideAction}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
