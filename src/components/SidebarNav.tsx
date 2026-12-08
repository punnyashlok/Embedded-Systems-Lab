import React from 'react';
import {
  Activity,
  BookOpen,
  Bug,
  CheckCircle2,
  Code2,
  Cpu,
  Gauge,
  LayoutGrid,
  Radio,
  Terminal,
  Thermometer,
  X,
} from 'lucide-react';
import { LAB_MODULES } from '../data/modules';
import { useLab } from '../context/LabContext';
import { ModuleId } from '../types/lab';

interface SidebarNavProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onOpenGlossary: () => void;
  onOpenEventLog: () => void;
}

const MODULE_ICONS: Record<Exclude<ModuleId, 'overview'>, React.FC<{ className?: string }>> = {
  'cpp-studio': Code2,
  'mcu-fundamentals': Cpu,
  'protocol-lab': Radio,
  'sensor-sim': Thermometer,
  'motor-control': Gauge,
  'python-dashboard': Activity,
  'testing-debugging': Bug,
};

export const SidebarNav: React.FC<SidebarNavProps> = ({
  mobileOpen,
  onCloseMobile,
  onOpenGlossary,
  onOpenEventLog,
}) => {
  const {
    activeModule,
    setActiveModule,
    learningLevel,
    setLearningLevel,
    getModuleCompletion,
    totalCompletedCount,
    totalExercisesCount,
    events,
  } = useLab();

  const handleSelect = (id: ModuleId) => {
    setActiveModule(id);
    onCloseMobile();
  };

  const progressPct =
    totalExercisesCount > 0
      ? Math.round((totalCompletedCount / totalExercisesCount) * 100)
      : 0;

  const railContent = (
    <div className="flex h-full flex-col justify-between bg-[#0A0A0B] px-4 py-5">
      <div className="space-y-6">
        <div className="flex items-center justify-between lg:hidden">
          <span className="text-sm font-semibold text-zinc-200">Modules</span>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close module navigation"
            className="inline-flex h-9 w-9 items-center justify-center rounded-md text-zinc-400 hover:bg-zinc-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-2">
          <div className="px-2 text-[11px] font-medium text-zinc-500">Track Depth</div>
          <div className="grid grid-cols-2 gap-1 rounded-md bg-zinc-900 p-1">
            <button
              type="button"
              onClick={() => setLearningLevel('beginner')}
              className={`rounded px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                learningLevel === 'beginner'
                  ? 'bg-zinc-800 text-zinc-100'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              Beginner
            </button>
            <button
              type="button"
              onClick={() => setLearningLevel('intermediate')}
              className={`rounded px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                learningLevel === 'intermediate'
                  ? 'bg-zinc-800 text-zinc-100'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              Intermediate
            </button>
          </div>
        </div>

        <nav aria-label="Lab modules" className="space-y-0.5">
          <button
            type="button"
            onClick={() => handleSelect('overview')}
            className={`flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-sm transition-colors ${
              activeModule === 'overview'
                ? 'bg-zinc-800/80 text-zinc-100 font-medium'
                : 'text-zinc-400 hover:bg-zinc-900 hover:text-zinc-200'
            }`}
          >
            <LayoutGrid className="h-4 w-4 shrink-0 text-zinc-300" />
            <span className="truncate">Overview</span>
          </button>

          <div className="pt-4 pb-1 px-2.5 text-[11px] font-medium text-zinc-500">
            Modules
          </div>

          {LAB_MODULES.map((mod) => {
            const Icon = MODULE_ICONS[mod.id];
            const isActive = activeModule === mod.id;
            const { completed, total } = getModuleCompletion(mod.id);
            const isDone = total > 0 && completed === total;

            return (
              <button
                key={mod.id}
                type="button"
                onClick={() => handleSelect(mod.id)}
                className={`flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-2 text-left text-sm transition-colors ${
                  isActive
                    ? 'bg-zinc-800/80 text-zinc-100 font-medium'
                    : 'text-zinc-400 hover:bg-zinc-900 hover:text-zinc-200'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      isActive ? 'text-amber-400' : 'text-zinc-500'
                    }`}
                  />
                  <span className="truncate">
                    {mod.number}. {mod.shortTitle}
                  </span>
                </span>
                <span className="flex items-center gap-1 shrink-0 font-mono text-[11px] tabular-nums text-zinc-500">
                  {isDone ? (
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                  ) : (
                    <span>
                      {completed}/{total}
                    </span>
                  )}
                </span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="mt-6 border-t border-zinc-800/80 pt-4 space-y-3">
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => {
              onOpenGlossary();
              onCloseMobile();
            }}
            className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-xs font-medium text-zinc-400 transition-colors hover:bg-zinc-900 hover:text-zinc-100"
          >
            <BookOpen className="h-3.5 w-3.5 text-zinc-400" />
            <span>Glossary</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onOpenEventLog();
              onCloseMobile();
            }}
            className="flex w-full items-center justify-between rounded-md px-2.5 py-2 text-left text-xs font-medium text-zinc-400 transition-colors hover:bg-zinc-900 hover:text-zinc-100"
          >
            <span className="flex items-center gap-2.5">
              <Terminal className="h-3.5 w-3.5 text-zinc-400" />
              <span>Event Log</span>
            </span>
            <span className="font-mono text-[11px] tabular-nums text-zinc-500">
              {events.length}
            </span>
          </button>
        </div>

        <div className="px-2.5 space-y-1.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-zinc-500">Completed</span>
            <span className="font-mono tabular-nums text-zinc-300">
              {totalCompletedCount}/{totalExercisesCount} ({progressPct}%)
            </span>
          </div>
          <div className="h-1 w-full overflow-hidden rounded-full bg-zinc-800">
            <div
              className="h-full bg-zinc-200 transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block w-60 shrink-0 border-r border-zinc-800/90 bg-[#0A0A0B]">
        <div className="sticky top-[61px] h-[calc(100vh-61px)] overflow-y-auto">
          {railContent}
        </div>
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/75 backdrop-blur-xs"
            onClick={onCloseMobile}
          />
          <aside className="relative z-10 w-68 max-w-[85vw] border-r border-zinc-800 bg-[#0A0A0B] overflow-y-auto">
            {railContent}
          </aside>
        </div>
      )}
    </>
  );
};
