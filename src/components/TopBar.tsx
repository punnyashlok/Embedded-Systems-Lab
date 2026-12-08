import React from 'react';
import { Menu } from 'lucide-react';
import { useLab } from '../context/LabContext';

interface TopBarProps {
  onOpenMobileMenu: () => void;
  onOpenReport: () => void;
}

/**
 * Top navigation bar: Brand wordmark | Primary section links | Verification Report action.
 */
export const TopBar: React.FC<TopBarProps> = ({ onOpenMobileMenu, onOpenReport }) => {
  const { activeModule, setActiveModule } = useLab();

  const navItems = [
    { label: 'Overview', target: 'overview' as const },
    { label: 'C++ Studio', target: 'cpp-studio' as const },
    { label: 'Hardware', target: 'mcu-fundamentals' as const },
    { label: 'Diagnostics', target: 'testing-debugging' as const },
  ];

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between gap-8 border-b border-zinc-800/90 bg-[#0A0A0B]/95 px-6 py-3.5 backdrop-blur-sm">
      <div className="flex items-center gap-3 shrink-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open module navigation"
          className="inline-flex h-9 w-9 items-center justify-center rounded-md text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-zinc-100 lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>
        <button
          type="button"
          onClick={() => setActiveModule('overview')}
          className="font-display text-base sm:text-lg font-semibold tracking-tight text-zinc-100 whitespace-nowrap shrink-0 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 rounded"
        >
          Embedded Systems Learning Lab
        </button>
      </div>

      <nav aria-label="Primary sections" className="hidden md:flex items-center gap-7 text-sm font-medium">
        {navItems.map((item) => {
          const isCurrent = activeModule === item.target;
          return (
            <button
              key={item.target}
              type="button"
              onClick={() => setActiveModule(item.target)}
              className={`whitespace-nowrap shrink-0 border-b-2 py-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 ${
                isCurrent
                  ? 'border-zinc-100 text-zinc-100'
                  : 'border-transparent text-zinc-400 hover:text-zinc-100'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>

      <div className="shrink-0">
        <button
          type="button"
          onClick={onOpenReport}
          className="whitespace-nowrap shrink-0 rounded-md bg-zinc-100 px-3.5 py-1.5 text-xs font-semibold text-zinc-950 transition-colors hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400"
        >
          Verification Report
        </button>
      </div>
    </header>
  );
};
