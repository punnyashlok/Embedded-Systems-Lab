import React from 'react';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { LAB_MODULES } from '../data/modules';
import { useLab } from '../context/LabContext';
import { ModuleCategory } from '../types/lab';

/**
 * Direct, practical curriculum index without marketing hero fluff.
 */
export const OverviewView: React.FC = () => {
  const {
    setActiveModule,
    learningLevel,
    getModuleCompletion,
    totalCompletedCount,
    totalExercisesCount,
  } = useLab();

  const [categoryFilter, setCategoryFilter] = React.useState<'all' | ModuleCategory>('all');

  const filteredModules = LAB_MODULES.filter((m) =>
    categoryFilter === 'all' ? true : m.category === categoryFilter
  );

  const progressPct =
    totalExercisesCount > 0
      ? Math.round((totalCompletedCount / totalExercisesCount) * 100)
      : 0;

  return (
    <div className="space-y-10">
      {/* Compact Workspace Header */}
      <section className="grid gap-8 lg:grid-cols-12 items-end pb-8 border-b border-zinc-800/90">
        <div className="lg:col-span-8 space-y-3">
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-zinc-100">
            Embedded Software Workbench
          </h1>
          <p className="text-sm sm:text-base text-zinc-400 leading-relaxed max-w-2xl">
            Interactive training across seven simulated hardware and firmware labs. Start with C++
            memory fundamentals or jump directly into any peripheral, serial bus, or diagnostic
            module.
          </p>
        </div>

        <div className="lg:col-span-4 space-y-2.5 lg:border-l lg:border-zinc-800/90 lg:pl-8">
          <div className="flex items-center justify-between text-xs">
            <span className="text-zinc-400">Verified Exercises</span>
            <span className="font-mono tabular-nums text-zinc-100">
              {totalCompletedCount} / {totalExercisesCount} ({progressPct}%)
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-800">
            <div
              className="h-full bg-emerald-400 transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <div className="text-xs text-zinc-500">
            Active depth: <span className="capitalize text-zinc-300">{learningLevel}</span> · Keys{' '}
            <span className="font-mono text-zinc-400">1–7</span>,{' '}
            <span className="font-mono text-zinc-400">G</span>,{' '}
            <span className="font-mono text-zinc-400">L</span>
          </div>
        </div>
      </section>

      {/* Curriculum List */}
      <section className="space-y-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-lg font-semibold text-zinc-100">Modules</h2>

          <div className="flex items-center gap-1 rounded-md bg-zinc-900 p-1 self-start">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'software', label: 'Software' },
                { id: 'hardware', label: 'Hardware' },
                { id: 'telemetry', label: 'Telemetry' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCategoryFilter(tab.id)}
                className={`rounded px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                  categoryFilter === tab.id
                    ? 'bg-zinc-800 text-zinc-100'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="divide-y divide-zinc-800/80 border-t border-b border-zinc-800/80">
          {filteredModules.map((mod) => {
            const { completed, total } = getModuleCompletion(mod.id);
            const isComplete = total > 0 && completed === total;

            return (
              <button
                key={mod.id}
                type="button"
                onClick={() => setActiveModule(mod.id)}
                className="group flex w-full flex-col gap-3 py-5 px-2 text-left transition-colors hover:bg-zinc-900/60 sm:flex-row sm:items-center sm:justify-between sm:gap-8 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400"
              >
                <div className="space-y-1 max-w-2xl">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500">
                    <span className="capitalize">{mod.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{mod.keyTopics.join(', ')}</span>
                  </div>
                  <h3 className="text-base font-semibold text-zinc-100 group-hover:text-white transition-colors">
                    {mod.number}. {mod.title}
                  </h3>
                  <p className="text-sm text-zinc-400 leading-relaxed">{mod.summary}</p>
                </div>

                <div className="flex items-center gap-4 shrink-0 self-start sm:self-center">
                  <span className="inline-flex items-center gap-1.5 font-mono text-xs tabular-nums text-zinc-500">
                    {isComplete && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />}
                    <span className={isComplete ? 'text-emerald-400' : ''}>
                      {completed}/{total}
                    </span>
                  </span>
                  <ArrowRight className="h-4 w-4 text-zinc-600 transition-transform group-hover:translate-x-1 group-hover:text-zinc-200" />
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};
