import {
  ArrowRight,
  BookOpen,
  Calculator,
  Check,
  Clock,
  Coins,
  Compass,
  Copy,
  FlaskConical,
  Hammer,
  HeartHandshake,
  Home,
  Palette,
  Sparkles,
  Stethoscope,
  Users,
  Wrench,
} from 'lucide-react';
import { useState } from 'react';
import type { GuideTarget } from '../lib/covalentCqnlEngine';
import {
  HOW_PILLARS,
  HowPillarId,
  WHY_ROLE_PROFILES,
  WhyRoleId,
  buildShareableWhyText,
  getWhyRole,
} from '../lib/whyCounterpoint';

interface WhyCounterpointSectionProps {
  onSelectRole?: (roleId: WhyRoleId, label: string) => void;
  onGuideTarget: (target: GuideTarget) => void;
}

const ROLE_ICONS: Record<WhyRoleId, typeof Palette> = {
  artist: Palette,
  accountant: Calculator,
  hr: HeartHandshake,
  scientist: FlaskConical,
  construction: Hammer,
  medical: Stethoscope,
  everyone: Sparkles,
};

const PILLAR_ICONS: Record<HowPillarId, typeof Clock> = {
  schedule: Clock,
  remunerate: Coins,
  learn: BookOpen,
  practice: Wrench,
  balance: Home,
  connect: Users,
};

export function WhyCounterpointSection({
  onSelectRole,
  onGuideTarget,
}: WhyCounterpointSectionProps) {
  const [roleId, setRoleId] = useState<WhyRoleId>('artist');
  const [focusedPillar, setFocusedPillar] = useState<HowPillarId | 'all'>('all');
  const [copied, setCopied] = useState(false);

  const role = getWhyRole(roleId);
  const RoleIcon = ROLE_ICONS[role.id];

  const visiblePillars =
    focusedPillar === 'all'
      ? HOW_PILLARS
      : HOW_PILLARS.filter((p) => p.id === focusedPillar);

  function handleRoleChange(nextId: WhyRoleId) {
    setRoleId(nextId);
    setCopied(false);
    const meta = getWhyRole(nextId);
    onSelectRole?.(nextId, meta.label);
  }

  async function handleCopyWhy() {
    const text = buildShareableWhyText(role.id);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // Fallback: no crash in restricted clipboard contexts
      setCopied(false);
    }
  }

  return (
    <section
      id="why-counterpoint"
      aria-labelledby="why-counterpoint-heading"
      className="py-20 md:py-24 bg-[#F6F4EF] hairline-t"
    >
      <div className="mx-auto max-w-[1200px] px-6">
        {/* Section Intro */}
        <div className="max-w-[72ch] space-y-3">
          <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-[#8A6820] flex items-center gap-2">
            <Compass className="w-3.5 h-3.5" />
            07. Counterpoint · WHY before HOW
          </p>
          <h2
            id="why-counterpoint-heading"
            className="font-display text-[clamp(2rem,3.6vw,2.9rem)] font-medium leading-[1.12] tracking-[-0.02em] text-[#181A1F]"
          >
            Today asks <em>how</em> you keep up. The Atrium asks <em>why</em> you belong.
          </h2>
          <p className="text-[15px] leading-[1.7] text-[#454A54]">
            Choose your calling—or simply arrive as <strong>Everyone Else</strong>—to read a quiet
            counterpoint to the six daily pressures of modern work: scheduling, pay &amp; spending,
            learning, practice, work–home balance, and connecting with other{' '}
            <span className="font-mono text-[#181A1F]">self[]</span>.
          </p>
        </div>

        {/* Role Selector Strip */}
        <div
          role="tablist"
          aria-label="Choose a human calling to read its WHY"
          className="mt-10 flex items-center gap-1.5 overflow-x-auto pb-2 hairline-b"
        >
          {WHY_ROLE_PROFILES.map((item) => {
            const Icon = ROLE_ICONS[item.id];
            const active = item.id === role.id;
            return (
              <button
                key={item.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => handleRoleChange(item.id)}
                className={`inline-flex items-center gap-2 px-3.5 py-2.5 min-h-[42px] rounded-t-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 ${
                  active
                    ? 'bg-white text-[#181A1F] font-semibold'
                    : 'bg-transparent text-[#52565F] border-transparent hover:text-[#181A1F] hover:bg-white/60'
                }`}
                style={active ? { borderBottomColor: item.accentHex } : undefined}
              >
                <Icon
                  className="w-3.5 h-3.5 shrink-0"
                  style={active ? { color: item.accentHex } : undefined}
                />
                <span>{item.shortLabel}</span>
              </button>
            );
          })}
        </div>

        {/* Featured Core WHY Spread */}
        <div
          role="tabpanel"
          aria-label={`WHY for ${role.label}`}
          className="mt-8 rounded-xl bg-white border border-[#181A1F]/12 overflow-hidden"
        >
          <div
            className="p-6 md:p-10 border-b border-[#181A1F]/10 bg-[#FCFBF8]"
            style={{ borderTop: `3px solid ${role.accentHex}` }}
          >
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
              <div className="space-y-3 max-w-[66ch]">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.12em]">
                    <RoleIcon className="w-3.5 h-3.5 shrink-0" style={{ color: role.accentHex }} />
                    <span className="font-semibold" style={{ color: role.accentHex }}>
                      {role.label}
                    </span>
                  </div>
                  <p className="text-[11px] font-mono uppercase tracking-[0.1em] text-[#52565F]">
                    {role.tagline}
                  </p>
                </div>
                <blockquote className="font-display italic text-[clamp(1.45rem,2.6vw,2.1rem)] leading-[1.32] text-[#181A1F]">
                  “{role.coreWhy}”
                </blockquote>
                <p className="text-sm text-[#52565F]">{role.closingLine}</p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={handleCopyWhy}
                  className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] rounded-md border border-[#181A1F]/20 bg-white hover:bg-[#F2EFE8] text-xs font-medium text-[#181A1F] transition-colors cursor-pointer whitespace-nowrap"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#1B6B56]" />
                      <span className="text-[#1B6B56]">Copied WHY</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy this WHY</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => onGuideTarget(role.recommendedTarget)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] rounded-md text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap hover:opacity-92"
                  style={{ backgroundColor: role.accentHex }}
                >
                  <span>{role.recommendedLabel}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Filter Bar for the 6 HOW Pillars */}
          <div className="px-6 md:px-10 py-3.5 bg-[#F2EFE8]/70 border-b border-[#181A1F]/10 flex flex-wrap items-center justify-between gap-3">
            <span className="text-[11px] font-mono uppercase tracking-[0.08em] text-[#52565F]">
              Today’s HOW ↔ Our WHY
            </span>
            <div
              role="group"
              aria-label="Filter by daily HOW pillar"
              className="flex flex-wrap items-center gap-1"
            >
              <button
                type="button"
                onClick={() => setFocusedPillar('all')}
                className={`px-2.5 py-1 rounded text-[11px] font-medium transition-colors cursor-pointer ${
                  focusedPillar === 'all'
                    ? 'bg-[#181A1F] text-white'
                    : 'text-[#52565F] hover:text-[#181A1F] hover:bg-white/70'
                }`}
              >
                All 6
              </button>
              {HOW_PILLARS.map((pillar) => {
                const active = focusedPillar === pillar.id;
                return (
                  <button
                    key={pillar.id}
                    type="button"
                    onClick={() => setFocusedPillar(active ? 'all' : pillar.id)}
                    className={`px-2.5 py-1 rounded text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-[#181A1F] text-white'
                        : 'text-[#52565F] hover:text-[#181A1F] hover:bg-white/70'
                    }`}
                  >
                    {pillar.shortLabel}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Counterpoint Column Headers (Desktop) */}
          <div className="hidden md:grid md:grid-cols-12 px-10 py-3 bg-[#F8F6F1] border-b border-[#181A1F]/10 text-[10px] font-mono uppercase tracking-[0.12em] text-[#52565F]">
            <div className="col-span-3">Dimension</div>
            <div className="col-span-4 pr-6">Today’s HOW (the pressure)</div>
            <div className="col-span-5">The Counterpoint WHY (what matters)</div>
          </div>

          {/* Counterpoint Rows */}
          <div className="divide-y divide-[#181A1F]/10">
            {visiblePillars.map((pillar) => {
              const Icon = PILLAR_ICONS[pillar.id];
              const entry = role.counterpoints[pillar.id];
              const isFocused = focusedPillar === pillar.id;
              return (
                <div
                  key={pillar.id}
                  onClick={() =>
                    setFocusedPillar((prev) => (prev === pillar.id ? 'all' : pillar.id))
                  }
                  className={`grid grid-cols-1 md:grid-cols-12 gap-4 md:gap-0 px-6 md:px-10 transition-colors cursor-pointer ${
                    isFocused ? 'py-8 bg-[#FCFBF8]' : 'py-5 hover:bg-[#FAF8F4]'
                  }`}
                >
                  {/* Dimension */}
                  <div className="md:col-span-3 pr-4 flex items-start gap-2.5">
                    <Icon
                      className="w-4 h-4 mt-0.5 shrink-0"
                      style={{ color: role.accentHex }}
                    />
                    <div>
                      <h3 className="text-sm font-semibold text-[#181A1F] leading-snug">
                        {pillar.label}
                      </h3>
                      <p className="mt-0.5 text-[11px] text-[#52565F] leading-snug">
                        {pillar.prompt}
                      </p>
                    </div>
                  </div>

                  {/* Today's HOW */}
                  <div className="md:col-span-4 md:pr-8">
                    <span className="md:hidden block text-[10px] font-mono uppercase tracking-[0.1em] text-[#6B707B] mb-1">
                      Today’s HOW
                    </span>
                    <p className="text-sm leading-[1.6] text-[#5A5F6B]">
                      {entry.todayHow}
                    </p>
                  </div>

                  {/* Atrium WHY */}
                  <div className="md:col-span-5 md:pl-6 md:border-l md:border-[#181A1F]/10 space-y-2">
                    <span
                      className="md:hidden block text-[10px] font-mono uppercase tracking-[0.1em] mb-1"
                      style={{ color: role.accentHex }}
                    >
                      The Counterpoint WHY
                    </span>
                    <p
                      className={`leading-[1.65] text-[#181A1F] ${
                        isFocused ? 'text-[16px] font-medium' : 'text-sm font-medium'
                      }`}
                    >
                      {entry.atriumWhy}
                    </p>
                    <p className="font-mono text-[11px] text-[#6B707B]">
                      {entry.principle}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Quiet Footer Affirmation */}
          <div className="px-6 md:px-10 py-4 bg-[#F2EFE8]/60 border-t border-[#181A1F]/10 flex flex-wrap items-center justify-between gap-2 text-xs text-[#52565F]">
            <span>
              No two <span className="font-mono text-[#181A1F]">self[]</span> are interchangeable,
              yet every <span className="font-mono text-[#181A1F]">self[]</span> stands on equal ground.
            </span>
            <span className="font-mono text-[11px] text-[#6B707B]">
              7 callings · 6 dimensions · 42 counterpoints
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
