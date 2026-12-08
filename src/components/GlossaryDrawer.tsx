import React, { useMemo, useState } from 'react';
import { BookOpen, Search, X } from 'lucide-react';
import { GLOSSARY_ENTRIES, GlossaryEntry } from '../data/glossary';

interface GlossaryDrawerProps {
  open: boolean;
  onClose: () => void;
}

export const GlossaryDrawer: React.FC<GlossaryDrawerProps> = ({ open, onClose }) => {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'All' | GlossaryEntry['category']>('All');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return GLOSSARY_ENTRIES.filter((item) => {
      const catOk = category === 'All' || item.category === category;
      const textOk =
        !q ||
        item.term.toLowerCase().includes(q) ||
        item.definition.toLowerCase().includes(q);
      return catOk && textOk;
    });
  }, [query, category]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="fixed inset-0 bg-black/70 backdrop-blur-xs" onClick={onClose} />
      <aside
        aria-label="Engineering Glossary"
        className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-zinc-800 bg-[#0A0A0B]"
      >
        <div className="flex items-center justify-between border-b border-zinc-800 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <BookOpen className="h-4 w-4 text-zinc-300" />
            <h2 className="text-base font-semibold text-zinc-100">Engineering Glossary</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close glossary"
            className="inline-flex h-9 w-9 items-center justify-center rounded-md text-zinc-400 hover:bg-zinc-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-3 border-b border-zinc-800 px-6 py-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search terms (ADC, PWM, Watchdog...)"
              className="w-full rounded-md border border-zinc-800 bg-[#121215] py-2 pl-9 pr-3 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-zinc-500 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(['All', 'C++', 'Hardware', 'Protocols', 'Reliability'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                  category === cat
                    ? 'bg-zinc-800 text-zinc-100'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-6 divide-y divide-zinc-800/70">
          {filtered.length === 0 ? (
            <p className="py-8 text-xs text-zinc-500">No matching glossary terms found.</p>
          ) : (
            filtered.map((entry) => (
              <div key={entry.term} className="py-4 space-y-1.5">
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="text-sm font-semibold text-zinc-100">{entry.term}</h3>
                  <span className="text-[11px] text-zinc-500 shrink-0">{entry.category}</span>
                </div>
                <p className="text-xs text-zinc-400 leading-relaxed">{entry.definition}</p>
              </div>
            ))
          )}
        </div>
      </aside>
    </div>
  );
};
