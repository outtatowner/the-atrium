import { ArrowUpRight, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { LAB_DESTINATIONS, LAB_URLS, LabDestination } from '../lib/labCatalog';

const CQNL_IMAGE = '/src/assets/images/wing_cqnl_silicon_1798320495585.jpg';
const INCRYPT_IMAGE = '/src/assets/images/wing_incrypt_prism_1798320496188.jpg';

const BRIDGE_PAIRS = [
  {
    index: '01',
    cqnl: 'Q16.16 exact integer math',
    incrypt: 'Repeatable cryptographic rings',
    meaning: 'When numbers never round differently across machines, trust signatures stop drifting too.',
  },
  {
    index: '02',
    cqnl: '4dOS monotone epoch fencing',
    incrypt: 'Live proof & quorum >= 3/4',
    meaning: 'Stale or tampered messages are refused at the door without changing stored state.',
  },
  {
    index: '03',
    cqnl: '8 active 4-bit opcodes',
    incrypt: 'Caesar → 6502 → freestanding C11',
    meaning: 'Small, readable rules stay transparent to students, builders, and auditors alike.',
  },
  {
    index: '04',
    cqnl: 'Special Cases (23) & Errors to Fixes (10)',
    incrypt: 'Honest datum != factum & Test Suite',
    meaning: 'Both wings put flaws, untested gates, and checksums out in the open.',
  },
];

interface TwinLabsGalleryProps {
  onInspect: (destination: LabDestination) => void;
}

export function TwinLabsGallery({ onInspect }: TwinLabsGalleryProps) {
  const [cqnlFailed, setCqnlFailed] = useState(false);
  const [incryptFailed, setIncryptFailed] = useState(false);

  const cqnlRooms = LAB_DESTINATIONS.filter((d) => d.lab === 'cqnl');
  const incryptRooms = LAB_DESTINATIONS.filter((d) => d.lab === 'incrypt');

  return (
    <section id="twin-labs" className="scroll-mt-16 py-16 md:py-20 hairline-b">
      <div className="mx-auto max-w-[1200px] px-6">
        <div className="max-w-2xl">
          <p className="text-xs font-medium tracking-[0.12em] text-[#52565F] mb-3">
            03. The Twin Wings
          </p>
          <h2 className="font-display text-[clamp(1.75rem,3vw,2.5rem)] leading-[1.15] font-medium text-[#181A1F]">
            Two companion labs under one skylight.
          </h2>
          <p className="mt-3 text-[15px] leading-[1.65] text-[#52565F]">
            Both run directly in your browser with zero accounts and zero tracking. Choose any room
            below to preview what waits inside before stepping across the threshold.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 lg:grid-cols-2 gap-8 items-stretch">
          {/* West Wing — CQNL Lab */}
          <article className="flex flex-col bg-white rounded-xl overflow-hidden hairline-all">
            <div className="aspect-[4/3] bg-[#ECE8E0] overflow-hidden relative">
              {!cqnlFailed ? (
                <img
                  src={CQNL_IMAGE}
                  alt="Scale architectural model of frosted glass strata, deep cobalt aluminum plates, and brass rods representing CQNL Lab"
                  referrerPolicy="no-referrer"
                  onError={() => setCqnlFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-[#EBF1F8] text-[#1B4D89]">
                  <span className="font-display text-xl">CQNL Lab</span>
                </div>
              )}
            </div>

            <div className="p-7 flex flex-col flex-1">
              <div className="flex items-center justify-between gap-4 text-xs text-[#52565F]">
                <span className="font-semibold text-[#1B4D89]">West Wing · cqnl-lab.ai.studio</span>
                <span className="font-mono tabular-nums">730 B WASM</span>
              </div>

              <h3 className="font-display text-3xl font-medium text-[#181A1F] mt-2">
                CQNL Lab
              </h3>

              <p className="mt-3 text-sm leading-[1.65] text-[#52565F]">
                Checked Quadbit Numeric Logic. Explore deterministic Q16.16 fixed-point math,
                monotone 4dOS epoch fencing, conceptual sky130 layers, moc-less Qt&lt;T&gt; C++17
                packages, and 23 openly audited Special Cases.
              </p>

              <div className="mt-6 hairline-t">
                {cqnlRooms.map((room) => (
                  <button
                    key={room.id}
                    type="button"
                    onClick={() => onInspect(room)}
                    className="w-full py-3 hairline-b flex items-center justify-between gap-3 text-left hover:bg-[#F6F4EF]/70 px-2 -mx-2 rounded transition-colors cursor-pointer group"
                  >
                    <div className="min-w-0">
                      <span className="block text-sm font-medium text-[#181A1F] truncate">
                        {room.title}
                      </span>
                      <span className="block text-xs text-[#666B75] tabular-nums">
                        {room.navPath} · {room.minutes} min
                      </span>
                    </div>
                    <ChevronRight className="w-4 h-4 text-[#666B75] group-hover:text-[#1B4D89] shrink-0 transition-transform group-hover:translate-x-0.5" />
                  </button>
                ))}
              </div>

              <div className="mt-6 pt-2 flex flex-wrap items-center justify-between gap-4 mt-auto">
                <div className="flex items-center gap-3 text-xs text-[#52565F]">
                  <a
                    href={LAB_URLS.cqnlLlms}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-[#181A1F] underline underline-offset-4"
                  >
                    llms.txt
                  </a>
                  <span aria-hidden="true">·</span>
                  <a
                    href={LAB_URLS.cqnlChecksums}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-[#181A1F] underline underline-offset-4"
                  >
                    SHA256SUMS
                  </a>
                </div>
                <a
                  href={LAB_URLS.cqnl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[40px] text-xs font-semibold text-white bg-[#1B4D89] rounded-md hover:bg-[#153D6E] transition-colors whitespace-nowrap shrink-0"
                >
                  Enter CQNL Lab
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          </article>

          {/* East Wing — Incrypt Lab */}
          <article className="flex flex-col bg-white rounded-xl overflow-hidden hairline-all">
            <div className="aspect-[4/3] bg-[#ECE8E0] overflow-hidden relative">
              {!incryptFailed ? (
                <img
                  src={INCRYPT_IMAGE}
                  alt="Concentric interlocking veridian-green glass rings and brushed brass gimbal pins representing Incrypt Lab"
                  referrerPolicy="no-referrer"
                  onError={() => setIncryptFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-[#E8F3EF] text-[#1B6B56]">
                  <span className="font-display text-xl">Incrypt Lab</span>
                </div>
              )}
            </div>

            <div className="p-7 flex flex-col flex-1">
              <div className="flex items-center justify-between gap-4 text-xs text-[#52565F]">
                <span className="font-semibold text-[#1B6B56]">East Wing · incrypt-lab.ai.studio</span>
                <span className="font-mono tabular-nums">44:16:4 Topology</span>
              </div>

              <h3 className="font-display text-3xl font-medium text-[#181A1F] mt-2">
                Incrypt Lab
              </h3>

              <p className="mt-3 text-sm leading-[1.65] text-[#52565F]">
                Visual cryptography, data flow, provenance, and security. Step from a 5D penteract
                down to a 1D holon spine, watch six nodes catch tampered wire frames live, walk
                Caesar to 6502 to C11, and play Holon Sleigh.
              </p>

              <div className="mt-6 hairline-t">
                {incryptRooms.map((room) => (
                  <button
                    key={room.id}
                    type="button"
                    onClick={() => onInspect(room)}
                    className="w-full py-3 hairline-b flex items-center justify-between gap-3 text-left hover:bg-[#F6F4EF]/70 px-2 -mx-2 rounded transition-colors cursor-pointer group"
                  >
                    <div className="min-w-0">
                      <span className="block text-sm font-medium text-[#181A1F] truncate">
                        {room.title}
                      </span>
                      <span className="block text-xs text-[#666B75] tabular-nums">
                        {room.navPath} · {room.minutes} min
                      </span>
                    </div>
                    <ChevronRight className="w-4 h-4 text-[#666B75] group-hover:text-[#1B6B56] shrink-0 transition-transform group-hover:translate-x-0.5" />
                  </button>
                ))}
              </div>

              <div className="mt-6 pt-2 flex flex-wrap items-center justify-between gap-4 mt-auto">
                <div className="flex items-center gap-3 text-xs text-[#52565F]">
                  <a
                    href={LAB_URLS.incryptLlms}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-[#181A1F] underline underline-offset-4"
                  >
                    llms.txt
                  </a>
                  <span aria-hidden="true">·</span>
                  <span>NO_FLOAT · MALLOC=0</span>
                </div>
                <a
                  href={LAB_URLS.incrypt}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[40px] text-xs font-semibold text-white bg-[#1B6B56] rounded-md hover:bg-[#145342] transition-colors whitespace-nowrap shrink-0"
                >
                  Enter Incrypt Lab
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          </article>
        </div>

        {/* How the Two Wings Interlock */}
        <div className="mt-14 pt-10 hairline-t">
          <h3 className="font-display text-2xl font-medium text-[#181A1F]">
            How the two wings belong together
          </h3>
          <div className="mt-6 divide-y divide-[#181A1F]/10 hairline-t hairline-b">
            {BRIDGE_PAIRS.map((pair) => (
              <div
                key={pair.index}
                className="py-5 grid grid-cols-1 md:grid-cols-12 gap-3 md:gap-6 items-baseline"
              >
                <span className="md:col-span-1 font-mono text-xs text-[#666B75] tabular-nums">
                  {pair.index}
                </span>
                <span className="md:col-span-3 text-sm font-semibold text-[#1B4D89]">
                  {pair.cqnl}
                </span>
                <span className="md:col-span-3 text-sm font-semibold text-[#1B6B56]">
                  {pair.incrypt}
                </span>
                <p className="md:col-span-5 text-sm leading-[1.6] text-[#52565F]">
                  {pair.meaning}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
