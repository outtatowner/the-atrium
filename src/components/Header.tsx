import { Menu, Shield, X } from 'lucide-react';
import { useState } from 'react';

interface HeaderProps {
  activeView: 'atrium' | 'welcome';
  savedCount: number;
  onOpenWelcome: () => void;
  onNavigateSection: (sectionId: string) => void;
  onOpenPassport: () => void;
  onOpenCaretaker: () => void;
}

const SECTION_LINKS = [
  { label: '3D Space', sectionId: 'volumetric-atrium' },
  { label: 'Atrium Walk', sectionId: 'atrium-walk' },
  { label: 'Twin Labs', sectionId: 'twin-labs' },
  { label: 'Arcade', sectionId: 'arcade' },
  { label: 'Wayfinder', sectionId: 'wayfinder' },
  { label: 'Why', sectionId: 'why-counterpoint' },
];

export function Header({
  activeView,
  savedCount,
  onOpenWelcome,
  onNavigateSection,
  onOpenPassport,
  onOpenCaretaker,
}: HeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 bg-[#F6F4EF]/95 backdrop-blur-sm hairline-b">
      <div className="mx-auto max-w-[1200px] px-6 h-16 flex items-center justify-between gap-8">
        <button
          type="button"
          onClick={() => {
            setMobileOpen(false);
            onNavigateSection('home');
          }}
          className="font-display text-xl font-medium tracking-tight text-[#181A1F] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1B4D89]"
        >
          The Atrium
        </button>

        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#52565F]"
        >
          <button
            type="button"
            onClick={onOpenWelcome}
            aria-current={activeView === 'welcome' ? 'page' : undefined}
            className={`hover:text-[#181A1F] underline-offset-8 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1B4D89] ${
              activeView === 'welcome' ? 'text-[#181A1F] underline decoration-[#181A1F]/40' : 'hover:underline decoration-[#181A1F]/30'
            }`}
          >
            Welcome
          </button>

          {SECTION_LINKS.map((link) => (
            <button
              key={link.sectionId}
              type="button"
              onClick={() => onNavigateSection(link.sectionId)}
              className="hover:text-[#181A1F] underline-offset-8 hover:underline decoration-[#181A1F]/30 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1B4D89]"
            >
              {link.label}
            </button>
          ))}
        </nav>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onOpenCaretaker}
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] text-xs font-mono font-semibold text-[#181A1F] bg-[#F2EFE8] border border-[#C59A3F]/55 rounded-md hover:bg-[#EAE4D7] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4D89]"
          >
            <Shield className="w-3.5 h-3.5 text-[#8A6820]" />
            BE 1.0.0
          </button>

          <button
            type="button"
            onClick={onOpenPassport}
            className="px-4 py-2 min-h-[40px] text-xs font-semibold text-white bg-[#181A1F] rounded-md hover:bg-[#2C303A] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4D89] tabular-nums"
          >
            {savedCount > 0 ? `Passport (${savedCount})` : 'My Passport'}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="md:hidden p-2 min-h-[40px] min-w-[40px] flex items-center justify-center text-[#181A1F] rounded-md hover:bg-[#ECE8E0] transition-colors cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden bg-[#F6F4EF] hairline-t px-6 py-4 flex flex-col gap-1"
        >
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onOpenWelcome();
            }}
            className="text-left py-2.5 text-sm font-medium text-[#181A1F] border-b border-[#181A1F]/8 cursor-pointer"
          >
            Welcome
          </button>
          {SECTION_LINKS.map((link) => (
            <button
              key={link.sectionId}
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onNavigateSection(link.sectionId);
              }}
              className="text-left py-2.5 text-sm font-medium text-[#181A1F] border-b border-[#181A1F]/8 last:border-b-0 cursor-pointer"
            >
              {link.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onOpenCaretaker();
            }}
            className="text-left py-2.5 text-sm font-mono font-semibold text-[#8A6820] border-t border-[#181A1F]/8 flex items-center gap-2 cursor-pointer"
          >
            <Shield className="w-4 h-4" />
            BE &lt;&gt; 1.0.0 Caretaker
          </button>
        </nav>
      )}
    </header>
  );
}
