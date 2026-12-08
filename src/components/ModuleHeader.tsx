import React from 'react';
import { CheckCircle2 } from 'lucide-react';
import { useLab } from '../context/LabContext';
import { LAB_MODULES } from '../data/modules';
import { ModuleId } from '../types/lab';

interface ModuleHeaderProps {
  moduleId: Exclude<ModuleId, 'overview'>;
  subtitle: string;
}

export const ModuleHeader: React.FC<ModuleHeaderProps> = ({ moduleId, subtitle }) => {
  const { learningLevel, getModuleCompletion } = useLab();
  const meta = LAB_MODULES.find((m) => m.id === moduleId);

  if (!meta) return null;

  const { completed, total } = getModuleCompletion(moduleId);

  return (
    <div className="border-b border-zinc-800/90 pb-6 mb-10">
      <div className="space-y-2 max-w-3xl">
        <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500">
          <span className="capitalize">{meta.category}</span>
          <span aria-hidden="true">·</span>
          <span className="capitalize">{learningLevel}</span>
          <span aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1 font-mono tabular-nums text-zinc-400">
            {completed === total && total > 0 && (
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
            )}
            {completed}/{total} verified
          </span>
        </div>

        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-zinc-100 text-balance">
          {meta.number}. {meta.title}
        </h1>
        <p className="text-sm sm:text-base text-zinc-400 leading-relaxed max-w-2xl">
          {subtitle}
        </p>
      </div>
    </div>
  );
};
