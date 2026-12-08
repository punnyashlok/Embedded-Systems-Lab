import React, { useState } from 'react';
import { Terminal, Trash2, X } from 'lucide-react';
import { useLab } from '../context/LabContext';
import { EventSeverity } from '../types/lab';

interface EventLogDrawerProps {
  open: boolean;
  onClose: () => void;
}

export const EventLogDrawer: React.FC<EventLogDrawerProps> = ({ open, onClose }) => {
  const { events, clearEvents } = useLab();
  const [filter, setFilter] = useState<'ALL' | EventSeverity>('ALL');

  if (!open) return null;

  const visibleEvents = events.filter((ev) =>
    filter === 'ALL' ? true : ev.severity === filter
  );

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="fixed inset-0 bg-black/70 backdrop-blur-xs" onClick={onClose} />
      <aside
        aria-label="System Event Log"
        className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-zinc-800 bg-[#0A0A0B]"
      >
        <div className="flex items-center justify-between border-b border-zinc-800 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <Terminal className="h-4 w-4 text-zinc-300" />
            <h2 className="text-base font-semibold text-zinc-100">System Event Log</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close event log"
            className="inline-flex h-9 w-9 items-center justify-center rounded-md text-zinc-400 hover:bg-zinc-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex items-center justify-between border-b border-zinc-800 px-6 py-3">
          <div className="flex items-center gap-1">
            {(['ALL', 'INFO', 'WARN', 'ERROR'] as const).map((sev) => (
              <button
                key={sev}
                type="button"
                onClick={() => setFilter(sev)}
                className={`rounded px-2.5 py-1 font-mono text-[11px] font-medium transition-colors ${
                  filter === sev
                    ? 'bg-zinc-800 text-zinc-100'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {sev}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={clearEvents}
            className="inline-flex items-center gap-1 text-xs text-zinc-400 hover:text-zinc-200"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Clear</span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 divide-y divide-zinc-800/70 font-mono text-xs">
          {visibleEvents.length === 0 ? (
            <p className="py-8 font-sans text-xs text-zinc-500">
              No recorded events match the current filter.
            </p>
          ) : (
            visibleEvents.map((ev) => (
              <div key={ev.id} className="py-3 space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span
                    className={
                      ev.severity === 'ERROR'
                        ? 'text-rose-400 font-semibold'
                        : ev.severity === 'WARN'
                        ? 'text-amber-300 font-semibold'
                        : 'text-emerald-400 font-semibold'
                    }
                  >
                    [{ev.severity}] {ev.source}
                  </span>
                  <span className="text-zinc-500 tabular-nums">{ev.timestamp}</span>
                </div>
                <p className="font-sans text-xs text-zinc-300 leading-relaxed">
                  {ev.message}
                </p>
              </div>
            ))
          )}
        </div>
      </aside>
    </div>
  );
};
