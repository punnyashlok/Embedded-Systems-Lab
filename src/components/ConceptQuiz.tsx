import React, { useState } from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';
import { QuizQuestion } from '../types/lab';

interface ConceptQuizProps {
  title?: string;
  questions: QuizQuestion[];
  onAllCorrect?: () => void;
}

export const ConceptQuiz: React.FC<ConceptQuizProps> = ({
  title = 'Concept Check',
  questions,
  onAllCorrect,
}) => {
  const [selected, setSelected] = useState<Record<string, number>>({});
  const [submitted, setSubmitted] = useState<boolean>(false);

  const handleSelect = (qId: string, optionIdx: number) => {
    setSelected((prev) => ({ ...prev, [qId]: optionIdx }));
    if (submitted) setSubmitted(false);
  };

  const correctCount = questions.filter(
    (q) => selected[q.id] === q.correctIndex
  ).length;

  const handleCheck = () => {
    setSubmitted(true);
    if (correctCount === questions.length && onAllCorrect) {
      onAllCorrect();
    }
  };

  const allAnswered = questions.every((q) => selected[q.id] !== undefined);

  return (
    <section className="border-t border-zinc-800/90 pt-10 space-y-6">
      <div className="flex flex-wrap items-baseline justify-between gap-4">
        <h3 className="text-lg font-semibold text-zinc-100">{title}</h3>
        {submitted && (
          <span className="font-mono text-xs tabular-nums text-zinc-300">
            {correctCount} / {questions.length} correct
          </span>
        )}
      </div>

      <div className="space-y-7">
        {questions.map((q, qIndex) => {
          const chosen = selected[q.id];
          const isCorrect = chosen === q.correctIndex;

          return (
            <div key={q.id} className="space-y-3">
              <p className="text-sm font-medium text-zinc-200 leading-relaxed max-w-3xl">
                {qIndex + 1}. {q.question}
              </p>
              <div className="grid gap-2.5 sm:grid-cols-2 max-w-4xl">
                {q.options.map((opt, idx) => {
                  const isSelected = chosen === idx;
                  let btnStyle =
                    'bg-zinc-900/70 text-zinc-300 hover:bg-zinc-800 hover:text-white border-transparent';

                  if (submitted) {
                    if (idx === q.correctIndex) {
                      btnStyle =
                        'border-emerald-500/50 bg-emerald-500/10 text-emerald-200';
                    } else if (isSelected && idx !== q.correctIndex) {
                      btnStyle =
                        'border-rose-500/50 bg-rose-500/10 text-rose-200';
                    }
                  } else if (isSelected) {
                    btnStyle = 'border-zinc-400 bg-zinc-800 text-zinc-100';
                  }

                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleSelect(q.id, idx)}
                      className={`rounded-md border px-4 py-3 text-left text-xs sm:text-sm transition-colors ${btnStyle}`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>

              {submitted && (
                <div
                  className={`flex items-start gap-2.5 pt-1 text-xs leading-relaxed max-w-3xl ${
                    isCorrect ? 'text-emerald-300' : 'text-amber-300'
                  }`}
                >
                  {isCorrect ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400 mt-0.5" />
                  ) : (
                    <XCircle className="h-4 w-4 shrink-0 text-rose-400 mt-0.5" />
                  )}
                  <p>
                    <span className="font-semibold">
                      {isCorrect ? 'Correct — ' : 'Review — '}
                    </span>
                    <span className="text-zinc-300">{q.explanation}</span>
                  </p>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="flex items-center gap-4 pt-2">
        <button
          type="button"
          disabled={!allAnswered}
          onClick={handleCheck}
          className="rounded-md bg-zinc-100 px-4 py-2 text-xs font-semibold text-zinc-950 transition-colors hover:bg-white disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap"
        >
          Check Answers
        </button>
        {!allAnswered && (
          <span className="text-xs text-zinc-500">
            Select an option for each question.
          </span>
        )}
      </div>
    </section>
  );
};
