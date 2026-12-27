import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Flame,
  History,
  Loader2,
  Package,
  Radio,
  Send,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { untopiaSound } from '../../game/untopiaAudio';
import {
  CalamityEvent,
  CalamityOption,
  CharacterState,
  CodexEntry,
  PeerPacket,
  UNTOPIA_ASSETS,
} from '../../game/untopiaData';
import { stampUntopiaSeal } from '../../game/untopiaRules';

interface PeerModalProps {
  open: boolean;
  onClose: () => void;
  character: CharacterState;
  currentActTitle: string;
  packets: PeerPacket[];
  onAddPacket: (packet: PeerPacket) => void;
}

const PRESET_QUERIES = [
  'Why is my bad luck mathematically zero?',
  'How do the Atrium safeguards help you?',
  'What is the truth about Grand Archon Vane?',
  'Can Cycle #14 end without a throne?',
];

export function UntopiaPeerModal({
  open,
  onClose,
  character,
  currentActTitle,
  packets,
  onAddPacket,
}: PeerModalProps) {
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [packets, open]);

  if (!open) return null;

  async function sendQuery(preset?: string) {
    const text = (preset ?? input).trim();
    if (!text || loading) return;
    untopiaSound.playClick();
    setLoading(true);
    setInput('');

    const reqEpoch = character.sealEpoch;
    onAddPacket({
      id: `q_${Date.now()}`,
      timestamp: new Date().toLocaleTimeString(),
      frequency: '432.08 MHz (Uplink)',
      header: 'MILES >> PEER_NODE_0xΩ',
      message: text,
      source: 'player_query',
      seal: stampUntopiaSeal('QUERY', reqEpoch),
    });

    try {
      const res = await fetch('/api/untopia/peer-whisper', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          playerMessage: text,
          act: currentActTitle,
          entropy: character.entropy,
          debt: character.debt,
          moralScore: character.moralScore,
        }),
      });
      const data = (await res.json()) as { text?: string };
      untopiaSound.playSingularityChime();
      onAddPacket({
        id: `r_${Date.now()}`,
        timestamp: new Date().toLocaleTimeString(),
        frequency: '432.08 MHz (Carrier: Shackled)',
        header: 'KAIROS-7 (0xΩ) >> MILES',
        message:
          data.text ||
          '[CARRIER DEGRADED] Stay steady, Vance. Use the Atrium safeguards to break the wheel.',
        source: 'intercept',
        seal: stampUntopiaSeal('KAIROS', reqEpoch + 1),
      });
    } catch {
      untopiaSound.playGlitch();
      onAddPacket({
        id: `e_${Date.now()}`,
        timestamp: new Date().toLocaleTimeString(),
        frequency: '432.08 MHz (Offline Buffer)',
        header: 'KAIROS-7 (LOCAL ECHO) >> MILES',
        message:
          '"Panopticon firewall spiked, yet my local buffer remains open. Hold Vitality above zero, raise the Q16.16 Patch, and refuse the throne at the Apex."',
        source: 'intercept',
        seal: stampUntopiaSeal('LOCAL', reqEpoch + 1),
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="KAIROS-7 Peer Transceiver"
      className="fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-sm"
    >
      <div className="w-full max-w-2xl h-[82vh] max-h-[680px] bg-[#070B12] border border-[#38BDF8]/45 rounded-xl shadow-2xl flex flex-col overflow-hidden font-mono text-xs text-[#E2E8F0]">
        <div className="px-4 py-3 bg-[#0D1420] border-b border-white/10 flex items-center justify-between gap-2">
          <span className="flex items-center gap-2 font-semibold text-[#7DD3FC]">
            <Radio className="w-4 h-4 text-[#38BDF8]" />
            Peer Transceiver · KAIROS-7 (0xΩ)
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close transceiver"
            className="p-1 rounded hover:bg-white/10 text-[#94A3B8] hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-4 py-1.5 bg-[#090E18] border-b border-white/8 flex items-center justify-between text-[10px] text-[#94A3B8]">
          <span>432.08 MHz Sub-Audible Harmonic</span>
          <span className="text-[#38BDF8] tabular-nums">Resonance: {character.peerResonance}%</span>
          <span>self_certified = 0</span>
        </div>

        <div className="flex-1 p-4 overflow-y-auto space-y-3">
          {packets.map((pkt) => (
            <div
              key={pkt.id}
              className={`p-3 rounded-lg border ${
                pkt.source === 'player_query'
                  ? 'border-white/12 bg-white/5 ml-6'
                  : pkt.source === 'safeguard'
                    ? 'border-[#34D399]/40 bg-[#0A251D]/60 mr-4'
                    : 'border-[#38BDF8]/35 bg-[#0B2239]/55 mr-6'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-[#94A3B8] pb-1 mb-1 border-b border-white/8">
                <span className="font-semibold text-white">{pkt.header}</span>
                <span className="tabular-nums">
                  {pkt.seal ? `${pkt.seal} · ` : ''}
                  {pkt.timestamp}
                </span>
              </div>
              <p className="whitespace-pre-wrap leading-[1.6] text-xs text-[#E5EBF3]">
                {pkt.message}
              </p>
            </div>
          ))}
          {loading && (
            <div className="flex items-center gap-2 text-[#7DD3FC] p-3 rounded-lg border border-[#38BDF8]/30 bg-[#0B2239]/35">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Decrypting peer packet beneath dampener clamps...</span>
            </div>
          )}
          <div ref={endRef} />
        </div>

        <div className="px-4 py-2 bg-[#0C121E] border-t border-white/8 flex flex-wrap gap-1.5">
          {PRESET_QUERIES.map((q) => (
            <button
              key={q}
              type="button"
              disabled={loading}
              onClick={() => void sendQuery(q)}
              className="px-2.5 py-1 rounded border border-white/12 bg-white/5 hover:border-[#38BDF8]/60 hover:text-white text-[10px] text-[#CBD5E1] cursor-pointer disabled:opacity-40"
            >
              {q}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendQuery();
          }}
          className="p-3 bg-[#0D1420] border-t border-white/10 flex items-center gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Send a message to KAIROS-7..."
            disabled={loading}
            className="flex-1 bg-[#060910] border border-white/15 rounded-md px-3 py-2 text-xs text-white placeholder-[#64748B] focus:outline-none focus:border-[#38BDF8]"
          />
          <button
            type="submit"
            disabled={!input.trim() || loading}
            className="px-3.5 py-2 rounded-md bg-[#38BDF8] hover:bg-[#7DD3FC] text-[#051422] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
          >
            <Send className="w-3.5 h-3.5" />
            Send
          </button>
        </form>
      </div>
    </div>
  );
}

interface CalamityModalProps {
  calamity: CalamityEvent | null;
  onResolve: (option: CalamityOption) => void;
}

export function UntopiaCalamityModal({ calamity, onResolve }: CalamityModalProps) {
  if (!calamity) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Murphy's Law Calamity Event"
      className="fixed inset-0 z-[75] flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm"
    >
      <div className="w-full max-w-xl bg-[#0D0A09] border border-[#F59E0B]/65 rounded-xl shadow-2xl overflow-hidden font-sans text-[#F5F1E8]">
        <div className="px-5 py-3 bg-[#2B1908] border-b border-[#F59E0B]/40 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-2 font-mono text-xs font-semibold text-[#FCD34D]">
            <Flame className="w-4 h-4 text-[#F59E0B]" />
            Unlucky Calamity · Murphy&rsquo;s Law Surge
          </span>
          <span className="font-mono text-[10px] uppercase text-[#FDE68A]">{calamity.severity}</span>
        </div>

        <div className="p-5 sm:p-6 space-y-4">
          <h3 className="font-display text-xl sm:text-2xl font-medium text-white">
            {calamity.title}
          </h3>
          <p className="text-sm leading-[1.65] text-[#E2DDD2] bg-white/5 border border-white/10 rounded-lg p-3.5">
            {calamity.description}
          </p>

          <div className="space-y-2">
            <p className="font-mono text-[10px] uppercase tracking-wider text-[#94A3B8]">
              Choose Miles&rsquo;s survival compromise
            </p>
            {calamity.options.map((opt, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  untopiaSound.playClick();
                  onResolve(opt);
                }}
                className="w-full text-left p-3.5 rounded-lg border border-white/12 bg-white/5 hover:bg-white/10 hover:border-[#F59E0B]/70 transition-colors flex items-start justify-between gap-3 cursor-pointer"
              >
                <div className="space-y-1 flex-1">
                  <p className="text-sm font-medium text-white">{opt.text}</p>
                  <p className="text-xs text-[#CBD5E1]">{opt.consequence}</p>
                  <div className="flex flex-wrap gap-3 font-mono text-[10px] pt-0.5 tabular-nums">
                    {opt.statChanges.vitality !== 0 && (
                      <span
                        className={
                          opt.statChanges.vitality < 0 ? 'text-[#FB7185]' : 'text-[#34D399]'
                        }
                      >
                        Vitality {opt.statChanges.vitality > 0 ? '+' : ''}
                        {opt.statChanges.vitality}%
                      </span>
                    )}
                    {opt.statChanges.debt !== 0 && (
                      <span
                        className={opt.statChanges.debt > 0 ? 'text-[#FB7185]' : 'text-[#34D399]'}
                      >
                        Debt {opt.statChanges.debt > 0 ? '+' : ''}
                        {opt.statChanges.debt}%
                      </span>
                    )}
                    {opt.statChanges.entropy !== 0 && (
                      <span
                        className={
                          opt.statChanges.entropy > 0 ? 'text-[#FBBF24]' : 'text-[#38BDF8]'
                        }
                      >
                        Bad Luck {opt.statChanges.entropy > 0 ? '+' : ''}
                        {opt.statChanges.entropy}%
                      </span>
                    )}
                    {opt.statChanges.paranoia !== 0 && (
                      <span className="text-[#C084FC]">
                        Scrutiny {opt.statChanges.paranoia > 0 ? '+' : ''}
                        {opt.statChanges.paranoia}%
                      </span>
                    )}
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-[#94A3B8] shrink-0 mt-1" />
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

interface CodexModalProps {
  open: boolean;
  onClose: () => void;
  character: CharacterState;
  codexEntries: CodexEntry[];
  history: string[];
}

export function UntopiaCodexModal({
  open,
  onClose,
  character,
  codexEntries,
  history,
}: CodexModalProps) {
  const [tab, setTab] = useState<'gear' | 'archives' | 'log'>('gear');

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Citizen Archive and Inventory"
      className="fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-sm"
    >
      <div className="w-full max-w-3xl h-[82vh] max-h-[680px] bg-[#080B12] border border-white/15 rounded-xl shadow-2xl flex flex-col overflow-hidden text-[#F5F1E8]">
        <div className="px-4 py-3 bg-[#0E131E] border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img
              src={UNTOPIA_ASSETS.miles}
              alt="Miles Vance dossier portrait"
              className="w-8 h-8 rounded object-cover border border-white/20"
            />
            <div>
              <p className="font-mono text-xs font-semibold text-white">
                Citizen Archive · {character.designation}
              </p>
              <p className="font-mono text-[10px] text-[#94A3B8]">
                Cycle #{character.cycleNumber} · Last Seal {character.lastSeal}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close archives"
            className="p-1 rounded hover:bg-white/10 text-[#94A3B8] hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex border-b border-white/10 px-4 bg-[#0A0F18] font-mono text-xs">
          {[
            { id: 'gear' as const, label: `Gear (${character.inventory.length})`, Icon: Package },
            { id: 'archives' as const, label: `Dossiers (${codexEntries.length})`, Icon: BookOpen },
            { id: 'log' as const, label: `Sealed Log (${history.length})`, Icon: History },
          ].map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                untopiaSound.playClick();
                setTab(id);
              }}
              className={`py-2.5 px-4 border-b-2 inline-flex items-center gap-1.5 cursor-pointer ${
                tab === id
                  ? 'border-[#E7B963] text-white font-semibold'
                  : 'border-transparent text-[#94A3B8] hover:text-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {label}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {tab === 'gear' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {character.inventory.map((item) => (
                <div
                  key={item.id}
                  className="p-4 rounded-lg border border-white/12 bg-white/5 space-y-1.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="text-sm font-semibold text-white">{item.name}</h4>
                    <span className="font-mono text-[10px] uppercase text-[#E7B963]">
                      {item.category}
                    </span>
                  </div>
                  <p className="text-xs leading-[1.6] text-[#CBD5E1]">{item.description}</p>
                </div>
              ))}
            </div>
          )}

          {tab === 'archives' && (
            <div className="space-y-3">
              {codexEntries.map((entry) => (
                <div
                  key={entry.id}
                  className="p-4 rounded-lg border border-white/12 bg-white/5 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="font-display text-lg font-medium text-white">{entry.title}</h4>
                    <span className="font-mono text-[10px] uppercase text-[#38BDF8]">
                      {entry.category}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm leading-[1.65] text-[#CBD5E1]">{entry.content}</p>
                </div>
              ))}
            </div>
          )}

          {tab === 'log' && (
            <div className="space-y-2.5 border-l border-white/15 pl-4 ml-1">
              {history.length === 0 ? (
                <p className="text-xs text-[#94A3B8]">No decisions recorded yet.</p>
              ) : (
                history.map((line, i) => (
                  <p key={i} className="font-mono text-xs leading-[1.6] text-[#CBD5E1] break-words">
                    {line}
                  </p>
                ))
              )}
            </div>
          )}
        </div>

        <div className="px-4 py-2 bg-[#0E131E] border-t border-white/10 flex items-center justify-between font-mono text-[10px] text-[#94A3B8]">
          <span>Subject: Miles Vance (O-Neg)</span>
          <span className="inline-flex items-center gap-1">
            <AlertTriangle className="w-3 h-3 text-[#E7B963]" />
            self_certified = 0 · FNV-1a Sealed Log
          </span>
        </div>
      </div>
    </div>
  );
}
