import {
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Loader2,
  Maximize2,
  MessageSquare,
  Play,
  Send,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { FormEvent, useEffect, useRef, useState } from 'react';
import { BE100_GLYPH } from '../lib/be100Caretaker';
import type { BeChatMessage } from '../lib/beChat';
import {
  ATRIUM_ATOMIC_LANES,
  CovalentCaretakerEngineState,
  GuideTarget,
  MAZUR_POWER_WORK,
  MAZUR_STAGE_NAMES,
  a01uLabel,
  quadbitFoldAnd,
  quadbitFoldOr,
  quadbitGet,
  recommendNextAtriumStop,
} from '../lib/covalentCqnlEngine';
import type { LensId } from '../lib/labCatalog';

interface Be100FloatingCaretakerProps {
  visible: boolean;
  lens: LensId;
  engineState: CovalentCaretakerEngineState;
  messages: BeChatMessage[];
  chatLoading: boolean;
  onSendChat: (text: string) => void;
  onGuideNext: (target: GuideTarget) => void;
  onStepEngine: () => void;
  onToggleSpeech: () => void;
  onOpenConsole: (tab?: 'chat' | 'overview' | 'engine') => void;
}

export function Be100FloatingCaretaker({
  visible,
  lens,
  engineState,
  messages,
  chatLoading,
  onSendChat,
  onGuideNext,
  onStepEngine,
  onToggleSpeech,
  onOpenConsole,
}: Be100FloatingCaretakerProps) {
  const [expanded, setExpanded] = useState(false);
  const [draft, setDraft] = useState('');
  const miniListRef = useRef<HTMLDivElement>(null);

  // Stop speech cleanly if hidden or toggled off
  useEffect(() => {
    if ((!visible || !engineState.speechActive) && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }, [visible, engineState.speechActive]);

  useEffect(() => {
    if (!expanded) return;
    const el = miniListRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [expanded, messages.length, chatLoading]);

  if (!visible) return null;

  const rec = recommendNextAtriumStop(engineState, lens);
  const foldAnd = a01uLabel(quadbitFoldAnd(engineState.atomicWord, 12));
  const foldOr = a01uLabel(quadbitFoldOr(engineState.atomicWord, 12));
  const visitedCount = ATRIUM_ATOMIC_LANES.slice(0, 12).filter(
    (m) => quadbitGet(engineState.atomicWord, m.lane) === 1
  ).length;
  const isWork = engineState.mazur.powerMode === MAZUR_POWER_WORK;
  const recentMessages = messages.slice(-4);
  const lastBeReply = [...messages].reverse().find((m) => m.role === 'be');

  function handleSpeak() {
    onToggleSpeech();
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    if (!engineState.speechActive) {
      const line = lastBeReply
        ? `${lastBeReply.greeting ?? ''} ${lastBeReply.text}`.slice(0, 260)
        : `You are at ${engineState.currentZone}. Next I suggest: ${rec.label}. ${rec.reason}`;
      const utter = new SpeechSynthesisUtterance(line);
      utter.rate = 0.96;
      utter.pitch = 1.0;
      window.speechSynthesis.speak(utter);
    }
  }

  function handleMiniSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed || chatLoading) return;
    setDraft('');
    onSendChat(trimmed);
  }

  return (
    <aside
      aria-label="BE <> Interactive Caretaker"
      className="fixed bottom-16 right-5 z-[45] max-w-[calc(100vw-2.5rem)]"
    >
      {!expanded ? (
        <div className="flex items-center gap-1.5 rounded-lg bg-[#F8F6F1] border border-[#8A6820]/35 shadow-lg px-2.5 py-2 text-[#181A1F]">
          <button
            type="button"
            onClick={() => setExpanded(true)}
            className="flex items-center gap-2 text-left pr-1 cursor-pointer"
            aria-expanded={false}
            aria-label="Open BE <> quick chat"
          >
            <span className="w-7 h-7 rounded-md bg-[#181A1F] text-[#E6C97A] flex items-center justify-center shrink-0">
              <MessageSquare className="w-3.5 h-3.5" />
            </span>
            <span className="flex flex-col leading-tight">
              <span className="font-mono text-[11px] font-semibold tracking-wide text-[#181A1F] whitespace-nowrap">
                {BE100_GLYPH} · Chat
              </span>
              <span className="text-[10px] font-mono text-[#52565F] whitespace-nowrap tabular-nums">
                {visitedCount}/12 zones · (0|1|U) {foldOr}/{foldAnd}
              </span>
            </span>
            <ChevronUp className="w-3.5 h-3.5 text-[#52565F] ml-0.5 shrink-0" />
          </button>

          <div className="h-6 w-px bg-[#181A1F]/12 mx-0.5" />

          <button
            type="button"
            onClick={() => onOpenConsole('chat')}
            className="px-2.5 py-1.5 rounded-md bg-[#181A1F] hover:bg-[#2C303A] text-white text-[11px] font-medium whitespace-nowrap transition-colors cursor-pointer"
          >
            Console
          </button>
        </div>
      ) : (
        <div className="w-[360px] max-w-[calc(100vw-2rem)] rounded-xl bg-[#F8F6F1] border border-[#8A6820]/40 shadow-2xl overflow-hidden text-[#181A1F] flex flex-col">
          {/* Header */}
          <div className="px-4 py-2.5 bg-[#F2EFE8] border-b border-[#181A1F]/12 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[11px] font-semibold text-[#8A6820] tracking-wide whitespace-nowrap">
                {BE100_GLYPH} ↔ Wayfinder
              </span>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setExpanded(false);
                    onOpenConsole('chat');
                  }}
                  aria-label="Expand chat to full console"
                  title="Expand to full console"
                  className="p-1 rounded-md text-[#52565F] hover:text-[#181A1F] hover:bg-[#181A1F]/8 cursor-pointer"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setExpanded(false)}
                  aria-label="Collapse BE <> quick chat"
                  className="p-1 rounded-md text-[#52565F] hover:text-[#181A1F] hover:bg-[#181A1F]/8 cursor-pointer"
                >
                  <ChevronDown className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#181A1F] text-[#E6C97A] whitespace-nowrap shrink-0">
                {isWork ? 'WORK' : 'IDLE'} · {MAZUR_STAGE_NAMES[engineState.mazur.stage]}
              </span>
              <p className="text-[10px] text-[#52565F] truncate font-mono">
                {engineState.currentZone} · {visitedCount}/12
              </p>
            </div>
          </div>

          {/* Mini Chat Stream */}
          <div
            ref={miniListRef}
            aria-live="polite"
            className="max-h-[240px] overflow-y-auto px-3.5 py-3 space-y-2.5 bg-[#FAF8F4]"
          >
            {recentMessages.map((msg) =>
              msg.role === 'user' ? (
                <div key={msg.id} className="flex justify-end">
                  <div className="max-w-[85%] rounded-lg rounded-br-sm bg-[#181A1F] text-white px-3 py-1.5 text-xs leading-relaxed">
                    {msg.text}
                  </div>
                </div>
              ) : (
                <div key={msg.id} className="flex justify-start">
                  <div className="max-w-[94%] rounded-lg rounded-bl-sm bg-white border border-[#181A1F]/12 border-l-2 border-l-[#8A6820] px-3 py-2 text-xs leading-relaxed text-[#333842] space-y-1.5">
                    {msg.greeting && (
                      <p className="font-semibold text-[#181A1F] text-[12px] leading-snug">
                        {msg.greeting}
                      </p>
                    )}
                    <p className="line-clamp-5">{msg.text}</p>
                    {msg.suggestedAction && (
                      <button
                        type="button"
                        onClick={() => {
                          setExpanded(false);
                          onGuideNext(msg.suggestedAction!.target);
                        }}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1B4D89] hover:underline underline-offset-2 cursor-pointer"
                      >
                        <span>{msg.suggestedAction.label}</span>
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
              )
            )}

            {chatLoading && (
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[#181A1F]/12 text-[11px] font-mono text-[#52565F]">
                <Loader2 className="w-3 h-3 animate-spin text-[#8A6820]" />
                <span>Consulting Wayfinder…</span>
              </div>
            )}
          </div>

          {/* Mini Composer */}
          <form
            onSubmit={handleMiniSubmit}
            className="px-3 py-2.5 bg-white border-t border-[#181A1F]/12 flex items-center gap-1.5"
          >
            <input
              type="text"
              maxLength={600}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              aria-label="Quick chat message to BE <>"
              placeholder="Ask BE <> anything…"
              className="flex-1 px-2.5 py-1.5 text-xs rounded-md bg-[#F6F4EF] border border-[#181A1F]/15 text-[#181A1F] focus:outline-2 focus:outline-[#1B4D89]"
            />
            <button
              type="submit"
              disabled={chatLoading || !draft.trim()}
              aria-label="Send quick chat message"
              className="p-2 rounded-md bg-[#181A1F] hover:bg-[#2C303A] text-white disabled:opacity-40 cursor-pointer shrink-0"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>

          {/* Compact Action Footer */}
          <div className="px-3 py-2 bg-[#F2EFE8] border-t border-[#181A1F]/10 flex items-center gap-1.5">
            <button
              type="button"
              onClick={onStepEngine}
              className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[#181A1F]/18 bg-white hover:bg-[#F8F6F1] text-[10px] font-medium text-[#181A1F] cursor-pointer"
            >
              <Play className="w-3 h-3" />
              <span>Step</span>
            </button>
            <button
              type="button"
              onClick={handleSpeak}
              aria-label={engineState.speechActive ? 'Mute caretaker speech' : 'Speak latest reply'}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded border text-[10px] font-medium cursor-pointer ${
                engineState.speechActive
                  ? 'border-[#1B6B56]/40 bg-[#EFF6F3] text-[#1B6B56]'
                  : 'border-[#181A1F]/18 bg-white hover:bg-[#F8F6F1] text-[#181A1F]'
              }`}
            >
              {engineState.speechActive ? (
                <Volume2 className="w-3 h-3" />
              ) : (
                <VolumeX className="w-3 h-3" />
              )}
              <span>{engineState.speechActive ? 'Speaking' : 'Speak'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setExpanded(false);
                onGuideNext(rec.target);
              }}
              className="ml-auto inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#1B4D89] hover:bg-[#163F71] text-white text-[10px] font-semibold cursor-pointer truncate max-w-[160px]"
            >
              <span className="truncate">{rec.label}</span>
              <ArrowRight className="w-3 h-3 shrink-0" />
            </button>
          </div>
        </div>
      )}
    </aside>
  );
}
