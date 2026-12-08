import React from 'react';
import { CheckCircle2, Download, RotateCcw, X } from 'lucide-react';
import { LAB_MODULES } from '../data/modules';
import { useLab } from '../context/LabContext';

interface ReportModalProps {
  open: boolean;
  onClose: () => void;
}

export const ReportModal: React.FC<ReportModalProps> = ({ open, onClose }) => {
  const {
    learningLevel,
    getModuleCompletion,
    totalCompletedCount,
    totalExercisesCount,
    events,
    resetProgress,
  } = useLab();

  if (!open) return null;

  const pct =
    totalExercisesCount > 0
      ? Math.round((totalCompletedCount / totalExercisesCount) * 100)
      : 0;

  const readinessStatus =
    pct === 100
      ? 'All Modules Verified'
      : pct >= 50
      ? 'Verification In Progress'
      : 'Initial Training Phase';

  const handleDownloadReport = () => {
    const lines: string[] = [
      '# Embedded Systems Learning Lab — Verification Report',
      '',
      `- Generated: ${new Date().toISOString()}`,
      `- Learning Path: ${learningLevel}`,
      `- Status: ${readinessStatus} (${totalCompletedCount}/${totalExercisesCount} · ${pct}%)`,
      '',
      '## Module Summary',
      '',
      ...LAB_MODULES.map((m) => {
        const { completed, total } = getModuleCompletion(m.id);
        const state = completed === total ? 'PASS' : 'PENDING';
        return `- [${state}] ${m.number}. ${m.title}: ${completed}/${total} exercises verified`;
      }),
      '',
      '## Recent System Event Log',
      '',
      ...events
        .slice(0, 15)
        .map((e) => `- \`${e.timestamp}\` **[${e.severity}] ${e.source}**: ${e.message}`),
    ];

    const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'embedded_lab_verification_report.md';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/75 backdrop-blur-xs" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Verification Report"
        className="relative z-10 w-full max-w-xl rounded-lg border border-zinc-800 bg-[#0A0A0B] p-6 sm:p-8 space-y-6"
      >
        <div className="flex items-start justify-between gap-4 border-b border-zinc-800 pb-4">
          <div className="space-y-1">
            <div className="text-xs text-zinc-500">
              Verification Summary · {learningLevel} path
            </div>
            <h2 className="text-xl font-semibold text-zinc-100">{readinessStatus}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close report"
            className="inline-flex h-9 w-9 items-center justify-center rounded-md text-zinc-400 hover:bg-zinc-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-zinc-400">Exercises Verified</span>
            <span className="font-mono tabular-nums text-zinc-100">
              {totalCompletedCount} / {totalExercisesCount} ({pct}%)
            </span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-zinc-800 overflow-hidden">
            <div
              className="h-full bg-emerald-400 transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>

        <div className="divide-y divide-zinc-800/70 max-h-64 overflow-y-auto">
          {LAB_MODULES.map((m) => {
            const { completed, total } = getModuleCompletion(m.id);
            const done = total > 0 && completed === total;
            return (
              <div
                key={m.id}
                className="flex items-center justify-between py-2.5 text-xs"
              >
                <span className="text-zinc-200">
                  {m.number}. {m.title}
                </span>
                <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                  {done ? (
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                  ) : null}
                  <span className={done ? 'text-emerald-300' : 'text-zinc-400'}>
                    {completed}/{total}
                  </span>
                </span>
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-800 pt-4">
          <button
            type="button"
            onClick={() => {
              resetProgress();
              onClose();
            }}
            className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-rose-300"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset Progress</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadReport}
            className="inline-flex items-center gap-2 rounded-md bg-zinc-100 px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-white"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Download Report (.md)</span>
          </button>
        </div>
      </div>
    </div>
  );
};
