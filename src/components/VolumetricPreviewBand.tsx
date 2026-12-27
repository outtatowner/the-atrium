import { ArrowRight, Compass, Footprints } from 'lucide-react';
import { HWA_CONCEPT_NODES } from '../lib/volumetricAtrium';

interface VolumetricPreviewBandProps {
  onOpenVolumetric: (nodeId?: string) => void;
}

export function VolumetricPreviewBand({ onOpenVolumetric }: VolumetricPreviewBandProps) {
  return (
    <section
      id="volumetric-atrium"
      aria-label="3D+t volumetric atrium preview"
      className="scroll-mt-16 py-12 md:py-14 bg-[#EFECE5] hairline-b"
    >
      <div className="mx-auto max-w-[1200px] px-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-6 space-y-4">
          <p className="font-mono text-xs tracking-[0.12em] text-[#1B4D89]">
            Spatial Architecture · 3D+t Volumetric Space
          </p>
          <h2 className="font-display text-[clamp(1.75rem,3.1vw,2.45rem)] leading-[1.12] font-medium text-[#181A1F]">
            Walk the ideas of both labs as real architecture.
          </h2>
          <p className="text-[15px] leading-[1.68] text-[#52565F] max-w-[54ch]">
            Step inside the sunlit 3D+t Atrium where nine HWA concept pavilions—from the
            central 4D Quadbit Tesseract and Q16.16 ruler to the 3/4 Witness Quorum Ring and
            44:16:4 Holon Corridor—stand on a limestone floor you can walk with{' '}
            <span className="font-mono text-[#181A1F]">WASD</span>, orbit, and scrub through
            time (<span className="font-mono text-[#181A1F]">+t</span>).
          </p>

          <div className="pt-2 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onOpenVolumetric(undefined)}
              className="inline-flex items-center gap-2 px-5 py-3 min-h-[44px] rounded-md bg-[#181A1F] hover:bg-[#2C303A] text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              <Footprints className="w-4 h-4" />
              Enter 3D+t Atrium
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onOpenVolumetric('incrypt-quorum')}
              className="inline-flex items-center gap-2 px-4 py-3 min-h-[44px] rounded-md bg-white hover:bg-[#F6F4EF] border border-[#181A1F]/15 text-[#181A1F] text-sm font-medium transition-colors cursor-pointer"
            >
              <Compass className="w-4 h-4 text-[#1B6B56]" />
              Visit Quorum Ring
            </button>
          </div>
        </div>

        {/* Crisp interactive floorplan map of the 9 HWA concept pavilions */}
        <div className="lg:col-span-6">
          <div className="rounded-xl bg-[#FAF8F4] border border-[#181A1F]/12 p-5 sm:p-6 shadow-sm">
            <div className="flex items-center justify-between text-[11px] font-mono text-[#52565F] mb-4">
              <span className="text-[#1B4D89] font-semibold">WEST · CQNL LAB</span>
              <span>CORE · 4D</span>
              <span className="text-[#1B6B56] font-semibold">EAST · INCRYPT LAB</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {HWA_CONCEPT_NODES.map((node) => {
                const badgeColor =
                  node.wing === 'cqnl'
                    ? 'text-[#1B4D89] border-[#1B4D89]/25 hover:bg-[#EBF1F8]'
                    : node.wing === 'incrypt'
                      ? 'text-[#1B6B56] border-[#1B6B56]/25 hover:bg-[#E8F3EF]'
                      : 'text-[#8F5414] border-[#C59A3F]/45 hover:bg-[#FAF1DC]';
                return (
                  <button
                    key={node.id}
                    type="button"
                    onClick={() => onOpenVolumetric(node.id)}
                    className={`text-left px-3 py-2.5 rounded-lg bg-white border transition-colors cursor-pointer ${badgeColor}`}
                  >
                    <span className="block font-mono text-[10px] font-semibold opacity-80">
                      {node.code}
                    </span>
                    <span className="block text-xs font-semibold text-[#181A1F] mt-0.5 truncate">
                      {node.shortTitle}
                    </span>
                  </button>
                );
              })}
            </div>

            <p className="mt-4 pt-3 border-t border-[#181A1F]/10 font-mono text-[10px] text-[#666B75] flex flex-wrap items-center justify-between gap-2">
              <span>Click any pavilion to step directly into the 3D+t hall</span>
              <span>9 HWA nodes · Live +t axis</span>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
