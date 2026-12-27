import {
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  BookmarkCheck,
  Check,
  Copy,
  Loader2,
  RotateCcw,
  Send,
  Shield,
} from 'lucide-react';
import { FormEvent, KeyboardEvent, useEffect, useRef, useState } from 'react';
import { BE100_GLYPH } from '../lib/be100Caretaker';
import { BE_CHAT_STARTER_PROMPTS, BeChatMessage } from '../lib/beChat';
import type { GuideTarget } from '../lib/covalentCqnlEngine';
import { LAB_DESTINATIONS, LENS_OPTIONS, LabDestination, LensId } from '../lib/labCatalog';

interface BeWayfinderChatPanelProps {
  messages: BeChatMessage[];
  loading: boolean;
  error: string | null;
  lens: LensId;
  savedIds: string[];
  variant: 'desk' | 'drawer';
  onSend: (text: string) => void;
  onClear: () => void;
  onToggleSave: (destinationId: string) => void;
  onInspect: (destination: LabDestination) => void;
  onGuideAction: (target: GuideTarget) => void;
}

export function BeWayfinderChatPanel({
  messages,
  loading,
  error,
  lens,
  savedIds,
  variant,
  onSend,
  onClear,
  onToggleSave,
  onInspect,
  onGuideAction,
}: BeWayfinderChatPanelProps) {
  const [draft, setDraft] = useState('');
  const [localValidation, setLocalValidation] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const activeLens = LENS_OPTIONS.find((l) => l.id === lens) ?? LENS_OPTIONS[2];
  const isDrawer = variant === 'drawer';

  // Keep newest chat message inside the panel scroll container without scrolling the window
  useEffect(() => {
    const el = listRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [messages.length, loading]);

  function submitText(raw: string) {
    const trimmed = raw.trim();
    if (!trimmed) {
      setLocalValidation('Type a short message or pick one of the starter prompts.');
      return;
    }
    setLocalValidation(null);
    setDraft('');
    onSend(trimmed);
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    submitText(draft);
  }

  function handleKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      submitText(draft);
    }
  }

  async function handleCopy(msg: BeChatMessage) {
    const content = [msg.greeting, msg.text, msg.followUpQuestion].filter(Boolean).join('\n\n');
    try {
      await navigator.clipboard.writeText(content);
      setCopiedId(msg.id);
      window.setTimeout(() => setCopiedId((cur) => (cur === msg.id ? null : cur)), 2000);
    } catch {
      // Clipboard may be unavailable in restricted contexts
    }
  }

  return (
    <div
      className={`flex flex-col ${
        isDrawer
          ? 'h-full min-h-0'
          : 'bg-white rounded-xl hairline-all atrium-shadow overflow-hidden'
      }`}
    >
      {/* Top strip inside panel */}
      <div
        className={`flex items-center justify-between gap-3 px-4 py-2.5 border-b border-[#181A1F]/10 shrink-0 ${
          isDrawer ? 'bg-[#F2EFE8]' : 'bg-[#FCFBF8]'
        }`}
      >
        <div className="flex items-center gap-2 min-w-0 text-[11px] font-mono text-[#52565F]">
          <Shield className="w-3.5 h-3.5 text-[#8A6820] shrink-0" />
          <span className="font-semibold text-[#181A1F] truncate">
            {BE100_GLYPH} ↔ Wayfinder
          </span>
          <span aria-hidden="true" className="hidden sm:inline">·</span>
          <span className="hidden sm:inline truncate">Lens: {activeLens.label}</span>
        </div>

        <button
          type="button"
          onClick={onClear}
          disabled={loading}
          className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium text-[#52565F] hover:text-[#181A1F] hover:bg-[#181A1F]/6 transition-colors cursor-pointer disabled:opacity-50 shrink-0"
          aria-label="Reset chat conversation"
        >
          <RotateCcw className="w-3 h-3" />
          <span>New chat</span>
        </button>
      </div>

      {/* Scrollable conversation transcript */}
      <div
        ref={listRef}
        aria-live="polite"
        aria-label="BE <> and Wayfinder conversation"
        className={`flex-1 overflow-y-auto px-4 md:px-5 py-4 space-y-4 ${
          isDrawer ? 'min-h-0 bg-[#F8F6F1]' : 'max-h-[440px] min-h-[280px] bg-[#FAF8F4]'
        }`}
      >
        {messages.map((msg) => {
          if (msg.role === 'user') {
            return (
              <div key={msg.id} className="flex justify-end">
                <div className="max-w-[85%] rounded-xl rounded-br-sm bg-[#181A1F] text-white px-4 py-2.5 text-sm leading-[1.55]">
                  <p className="whitespace-pre-wrap break-words">{msg.text}</p>
                </div>
              </div>
            );
          }

          const isLive = msg.source === 'wayfinder_live';

          return (
            <div key={msg.id} className="flex justify-start">
              <article className="w-full max-w-[96%] rounded-xl rounded-bl-sm bg-white border border-[#181A1F]/12 border-l-2 border-l-[#8A6820] px-4 py-3.5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] font-mono uppercase tracking-[0.06em]">
                    <span className="font-semibold text-[#8A6820]">{BE100_GLYPH}</span>
                    <span
                      className={`px-1.5 py-0.5 rounded font-semibold ${
                        isLive
                          ? 'bg-[#EFF6F3] text-[#1B6B56]'
                          : 'bg-[#F2EFE8] text-[#52565F]'
                      }`}
                    >
                      {isLive ? 'Wayfinder Live' : 'BE <> Local Kernel'}
                    </span>
                    {msg.stamp && (
                      <span className="text-[#666B75] tabular-nums">
                        tick #{msg.stamp.tick} · PAR={msg.stamp.par} · {msg.stamp.mazur}
                      </span>
                    )}
                  </div>

                  {msg.id !== 'be-welcome-0' && (
                    <button
                      type="button"
                      onClick={() => void handleCopy(msg)}
                      aria-label="Copy BE <> reply"
                      className="inline-flex items-center gap-1 text-[10px] font-mono text-[#52565F] hover:text-[#181A1F] cursor-pointer"
                    >
                      {copiedId === msg.id ? (
                        <>
                          <Check className="w-3 h-3 text-[#1B6B56]" />
                          <span className="text-[#1B6B56]">Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  )}
                </div>

                {msg.greeting && (
                  <p className="font-display text-[17px] font-medium leading-[1.3] text-[#181A1F]">
                    {msg.greeting}
                  </p>
                )}

                <p className="text-sm leading-[1.65] text-[#333842] whitespace-pre-wrap break-words">
                  {msg.text}
                </p>

                {msg.recommendedStops && msg.recommendedStops.length > 0 && (
                  <div className="pt-1 divide-y divide-[#181A1F]/10 border-t border-[#181A1F]/10">
                    {msg.recommendedStops.map((stop) => {
                      const dest = LAB_DESTINATIONS.find((d) => d.id === stop.destinationId);
                      if (!dest) return null;
                      const isSaved = savedIds.includes(dest.id);
                      const isCqnl = dest.lab === 'cqnl';
                      return (
                        <div key={dest.id} className="py-2.5">
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <span className="text-xs font-semibold text-[#181A1F]">
                              {dest.title}
                            </span>
                            <span
                              className={`text-[11px] font-semibold ${
                                isCqnl ? 'text-[#1B4D89]' : 'text-[#1B6B56]'
                              }`}
                            >
                              {dest.labName} · {dest.minutes} min
                            </span>
                          </div>
                          <p className="mt-0.5 text-xs leading-[1.55] text-[#52565F]">
                            {stop.reason}
                          </p>
                          <p className="mt-0.5 text-xs text-[#181A1F]">
                            First step: {stop.firstStep}
                          </p>
                          <div className="mt-1.5 flex flex-wrap items-center gap-3 text-[11px]">
                            <button
                              type="button"
                              onClick={() => onToggleSave(dest.id)}
                              className="inline-flex items-center gap-1 font-medium text-[#52565F] hover:text-[#181A1F] cursor-pointer"
                            >
                              {isSaved ? (
                                <BookmarkCheck className="w-3.5 h-3.5 text-[#1B6B56]" />
                              ) : (
                                <Bookmark className="w-3.5 h-3.5" />
                              )}
                              {isSaved ? 'Saved' : 'Save'}
                            </button>
                            <button
                              type="button"
                              onClick={() => onInspect(dest)}
                              className="font-medium text-[#52565F] hover:text-[#181A1F] underline underline-offset-2 cursor-pointer"
                            >
                              Details
                            </button>
                            <a
                              href={dest.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className={`inline-flex items-center gap-0.5 font-semibold hover:underline underline-offset-2 ${
                                isCqnl ? 'text-[#1B4D89]' : 'text-[#1B6B56]'
                              }`}
                            >
                              Open Lab
                              <ArrowUpRight className="w-3 h-3" />
                            </a>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {msg.suggestedAction && (
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={() => onGuideAction(msg.suggestedAction!.target)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#1B4D89] hover:bg-[#163F71] text-white text-xs font-medium transition-colors cursor-pointer"
                    >
                      <span>{msg.suggestedAction.label}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                {msg.followUpQuestion && (
                  <p className="font-display italic text-xs text-[#52565F] pt-0.5">
                    {msg.followUpQuestion}
                  </p>
                )}
              </article>
            </div>
          );
        })}

        {loading && (
          <div className="flex justify-start">
            <div className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-[#181A1F]/12 text-xs font-mono text-[#52565F]">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#8A6820]" />
              <span>BE &lt;&gt; consulting Wayfinder…</span>
            </div>
          </div>
        )}

        {/* Quick prompts inline inside drawer when conversation is fresh */}
        {isDrawer && messages.length <= 1 && !loading && (
          <div className="pt-1 space-y-1.5">
            <p className="text-[11px] font-mono uppercase tracking-[0.08em] text-[#52565F]">
              Quick prompts
            </p>
            <div className="flex flex-col gap-1.5">
              {BE_CHAT_STARTER_PROMPTS.slice(0, 4).map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => submitText(prompt)}
                  className="text-left px-3 py-2 text-xs text-[#181A1F] bg-white border border-[#181A1F]/14 rounded-lg hover:bg-[#ECE8DE]/70 transition-colors cursor-pointer"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Composer */}
      <form
        onSubmit={handleSubmit}
        className={`border-t border-[#181A1F]/12 px-4 py-3 space-y-2 shrink-0 ${
          isDrawer ? 'bg-[#F2EFE8]' : 'bg-white'
        }`}
      >
        {(localValidation || error) && (
          <p role="alert" className="text-xs text-[#9A3412] bg-[#FAF0EB] px-3 py-1.5 rounded">
            {localValidation || error}
          </p>
        )}

        <div className="flex items-end gap-2">
          <textarea
            rows={isDrawer ? 2 : 2}
            maxLength={600}
            value={draft}
            onChange={(e) => {
              setDraft(e.target.value);
              if (localValidation) setLocalValidation(null);
            }}
            onKeyDown={handleKeyDown}
            aria-label="Message BE <> and Wayfinder"
            placeholder="Ask BE <> about CQNL, Incrypt, your calling, or live kernel state… (Enter to send)"
            className="flex-1 px-3.5 py-2.5 text-sm leading-[1.45] text-[#181A1F] bg-[#F6F4EF] rounded-lg border border-[#181A1F]/15 resize-none focus:outline-2 focus:outline-[#1B4D89]"
          />
          <button
            type="submit"
            disabled={loading}
            aria-label="Send message to BE <>"
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-[44px] rounded-lg bg-[#181A1F] hover:bg-[#2C303A] text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60 shrink-0"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <>
                <Send className="w-3.5 h-3.5" />
                <span>Send</span>
              </>
            )}
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono text-[#666B75]">
          <span className="tabular-nums">{draft.length} / 600</span>
          <span>Shift+Enter newline · store: false · self_certified = 0</span>
        </div>
      </form>
    </div>
  );
}
