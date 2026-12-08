import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ChevronRight,
  Pause,
  Play,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import { ModuleHeader } from '../components/ModuleHeader';
import { ConceptQuiz } from '../components/ConceptQuiz';
import { CPP_TOPICS } from '../data/cppCurriculum';
import { useLab } from '../context/LabContext';

export const CppStudio: React.FC = () => {
  const { learningLevel, completedExercises, markExerciseComplete, logEvent } = useLab();
  const [selectedTopicId, setSelectedTopicId] = useState<string>(CPP_TOPICS[0].id);
  const [stepIndex, setStepIndex] = useState<number>(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState<boolean>(false);

  const topic = CPP_TOPICS.find((t) => t.id === selectedTopicId) ?? CPP_TOPICS[0];

  useEffect(() => {
    if (!isAutoPlaying) return;
    const timer = window.setInterval(() => {
      setStepIndex((prev) => {
        if (prev >= topic.trace.length - 1) {
          setIsAutoPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 1100);
    return () => window.clearInterval(timer);
  }, [isAutoPlaying, topic.trace.length]);

  const [codeInputs, setCodeInputs] = useState<Record<string, string>>(() => {
    const map: Record<string, string> = {};
    for (const t of CPP_TOPICS) {
      map[t.id] = t.exercise.starterCode;
    }
    return map;
  });

  const [testResults, setTestResults] = useState<
    Record<
      string,
      { passed: boolean; results: { label: string; ok: boolean; detail: string }[] } | null
    >
  >({});

  const [showHint, setShowHint] = useState<boolean>(false);

  const handleSelectTopic = (id: string) => {
    setSelectedTopicId(id);
    setStepIndex(0);
    setIsAutoPlaying(false);
    setShowHint(false);
  };

  const currentStep = topic.trace[Math.min(stepIndex, topic.trace.length - 1)];
  const currentCode = codeInputs[topic.id] ?? topic.exercise.starterCode;
  const currentValidation = testResults[topic.id] ?? null;

  const handleRunExercise = () => {
    const outcome = topic.exercise.validate(currentCode);
    setTestResults((prev) => ({ ...prev, [topic.id]: outcome }));
    if (outcome.passed) {
      markExerciseComplete(topic.exercise.id);
    } else {
      logEvent('WARN', 'CPP_STUDIO', `${topic.title} exercise check failed.`);
    }
  };

  const handleLoadSolution = () => {
    setCodeInputs((prev) => ({ ...prev, [topic.id]: topic.exercise.solutionSnippet }));
    setTestResults((prev) => ({ ...prev, [topic.id]: null }));
  };

  const handleResetExercise = () => {
    setCodeInputs((prev) => ({ ...prev, [topic.id]: topic.exercise.starterCode }));
    setTestResults((prev) => ({ ...prev, [topic.id]: null }));
  };

  return (
    <div className="space-y-12">
      <ModuleHeader
        moduleId="cpp-studio"
        subtitle="Trace C++ memory allocation line-by-line, inspect stack variables in RAM, and complete firmware exercises."
      />

      <nav aria-label="C++ Topics" className="flex flex-wrap gap-6 border-b border-zinc-800/90 pb-3">
        {CPP_TOPICS.map((item, idx) => {
          const isSelected = item.id === topic.id;
          const isDone = completedExercises.includes(item.exercise.id);

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelectTopic(item.id)}
              className={`inline-flex items-center gap-2 border-b-2 pb-2 text-xs sm:text-sm font-medium whitespace-nowrap transition-colors -mb-[13px] ${
                isSelected
                  ? 'border-zinc-100 text-zinc-100'
                  : 'border-transparent text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <span className="font-mono text-xs text-zinc-500">0{idx + 1}</span>
              <span>{item.title}</span>
              {isDone && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />}
            </button>
          );
        })}
      </nav>

      {/* Concept Explanation */}
      <section className="space-y-3 max-w-3xl">
        <h2 className="text-xl font-semibold text-zinc-100">{topic.title}</h2>
        <p className="text-sm sm:text-base text-zinc-300 leading-relaxed">
          {learningLevel === 'beginner'
            ? topic.beginnerExplanation
            : topic.intermediateExplanation}
        </p>
        <p className="text-sm text-amber-300/90 leading-relaxed">
          <span className="font-semibold">Rule of thumb: </span>
          {topic.keyTakeaway}
        </p>
      </section>

      {/* Execution & Memory Trace */}
      <section className="border-t border-zinc-800/90 pt-10 space-y-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-lg font-semibold text-zinc-100">RAM Execution Trace</h3>
          <span className="font-mono text-xs tabular-nums text-zinc-400">
            Step {stepIndex + 1} / {topic.trace.length}
          </span>
        </div>

        <div className="grid gap-8 lg:grid-cols-12 items-start">
          <div className="lg:col-span-6 space-y-4">
            <div className="rounded-md bg-[#121215] p-4 font-mono text-xs sm:text-sm overflow-x-auto">
              {topic.codeLines.map((lineText, idx) => {
                const lineNum = idx + 1;
                const isActive = currentStep.line === lineNum;
                return (
                  <div
                    key={lineNum}
                    className={`flex items-center gap-3 rounded px-2 py-1 transition-colors ${
                      isActive ? 'bg-zinc-800 text-zinc-100' : 'text-zinc-400'
                    }`}
                  >
                    <span className="w-5 shrink-0 text-right text-xs text-zinc-600 select-none tabular-nums">
                      {lineNum}
                    </span>
                    <span className="w-3 shrink-0 text-amber-400">
                      {isActive ? '▶' : ''}
                    </span>
                    <pre className="whitespace-pre">{lineText}</pre>
                  </div>
                );
              })}
            </div>

            <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
              <span className="font-semibold text-zinc-100">Line {currentStep.line}: </span>
              {currentStep.note}
            </p>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={() => {
                    setIsAutoPlaying(false);
                    setStepIndex(0);
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 hover:text-zinc-200"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Reset</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (stepIndex >= topic.trace.length - 1) setStepIndex(0);
                    setIsAutoPlaying((p) => !p);
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-400 hover:text-amber-300"
                >
                  {isAutoPlaying ? (
                    <>
                      <Pause className="h-3.5 w-3.5" />
                      <span>Pause</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-3.5 w-3.5" />
                      <span>Auto-Play</span>
                    </>
                  )}
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={stepIndex === 0}
                  onClick={() => {
                    setIsAutoPlaying(false);
                    setStepIndex((s) => Math.max(0, s - 1));
                  }}
                  className="rounded-md bg-zinc-900 px-3.5 py-2 text-xs font-medium text-zinc-300 hover:bg-zinc-800 disabled:opacity-40"
                >
                  Back
                </button>
                <button
                  type="button"
                  disabled={stepIndex >= topic.trace.length - 1}
                  onClick={() => {
                    setIsAutoPlaying(false);
                    setStepIndex((s) => Math.min(topic.trace.length - 1, s + 1));
                  }}
                  className="inline-flex items-center gap-1 rounded-md bg-zinc-100 px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-white disabled:opacity-40"
                >
                  <span>Step Forward</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 space-y-5 lg:border-l lg:border-zinc-800/90 lg:pl-8">
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span className="font-medium text-zinc-200">RAM State</span>
              <span className="font-mono">32-bit MCU</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-zinc-800 text-zinc-500">
                  <tr>
                    <th className="pb-2 font-medium">Address</th>
                    <th className="pb-2 font-medium">Symbol</th>
                    <th className="pb-2 font-medium">Type</th>
                    <th className="pb-2 font-medium text-right">Value</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/70 font-mono tabular-nums">
                  {currentStep.memory.map((cell) => (
                    <tr key={cell.name} className="text-zinc-200">
                      <td className="py-2.5 text-zinc-500">{cell.address}</td>
                      <td className="py-2.5 text-amber-300">{cell.name}</td>
                      <td className="py-2.5 text-zinc-400">{cell.type}</td>
                      <td className="py-2.5 text-right font-semibold text-emerald-300">
                        {cell.value}
                        {cell.pointsTo ? ` → ${cell.pointsTo}` : ''}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="border-t border-zinc-800/80 pt-3 font-mono text-xs">
              <span className="text-zinc-500">Serial Out: </span>
              <span className="text-emerald-300">
                {currentStep.serialOut ?? '(awaiting print)'}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Coding Exercise */}
      <section className="border-t border-zinc-800/90 pt-10 space-y-5">
        <div className="flex flex-wrap items-baseline justify-between gap-4">
          <div className="space-y-1 max-w-2xl">
            <h3 className="text-lg font-semibold text-zinc-100">
              Exercise: {topic.title}
            </h3>
            <p className="text-sm text-zinc-400">{topic.exercise.prompt}</p>
          </div>
          {completedExercises.includes(topic.exercise.id) && (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400">
              <CheckCircle2 className="h-4 w-4" />
              Verified
            </span>
          )}
        </div>

        <div className="grid gap-8 lg:grid-cols-12 items-start">
          <div className="lg:col-span-7 space-y-3">
            <label htmlFor={`cpp-editor-${topic.id}`} className="sr-only">
              C++ Exercise Editor
            </label>
            <textarea
              id={`cpp-editor-${topic.id}`}
              value={currentCode}
              onChange={(e) =>
                setCodeInputs((prev) => ({ ...prev, [topic.id]: e.target.value }))
              }
              spellCheck={false}
              rows={6}
              className="w-full rounded-md border border-zinc-800 bg-[#121215] p-4 font-mono text-xs sm:text-sm text-zinc-100 focus:border-zinc-500 focus:outline-none"
            />

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 text-xs">
                <button
                  type="button"
                  onClick={() => setShowHint((h) => !h)}
                  className="text-zinc-400 hover:text-zinc-200"
                >
                  {showHint ? 'Hide Hint' : 'Show Hint'}
                </button>
                <span aria-hidden="true" className="text-zinc-700">·</span>
                <button
                  type="button"
                  onClick={handleLoadSolution}
                  className="text-zinc-400 hover:text-zinc-200"
                >
                  Fill Solution
                </button>
                <span aria-hidden="true" className="text-zinc-700">·</span>
                <button
                  type="button"
                  onClick={handleResetExercise}
                  className="text-zinc-400 hover:text-zinc-200"
                >
                  Reset
                </button>
              </div>

              <button
                type="button"
                onClick={handleRunExercise}
                className="inline-flex items-center gap-1.5 rounded-md bg-zinc-100 px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-white"
              >
                <Play className="h-3.5 w-3.5" />
                <span>Run & Verify</span>
              </button>
            </div>

            {showHint && (
              <p className="text-xs text-amber-300/90 pt-1">
                <span className="font-semibold">Hint: </span>
                {topic.exercise.hint}
              </p>
            )}
          </div>

          <div className="lg:col-span-5 lg:border-l lg:border-zinc-800/90 lg:pl-8 space-y-3">
            <div className="text-xs font-medium text-zinc-300">Test Output</div>
            {!currentValidation ? (
              <p className="text-xs text-zinc-500 leading-relaxed">
                Edit the code and click Run & Verify to evaluate assertions.
              </p>
            ) : (
              <div className="divide-y divide-zinc-800/70">
                {currentValidation.results.map((res, idx) => (
                  <div key={idx} className="flex items-start gap-2.5 py-2.5 text-xs">
                    {res.ok ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400 mt-0.5" />
                    ) : (
                      <XCircle className="h-4 w-4 shrink-0 text-rose-400 mt-0.5" />
                    )}
                    <div>
                      <div className={res.ok ? 'font-medium text-emerald-300' : 'font-medium text-rose-300'}>
                        {res.label}
                      </div>
                      <div className="text-zinc-400 mt-0.5">{res.detail}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      <ConceptQuiz title={`Knowledge Check: ${topic.title}`} questions={[topic.quiz]} />
    </div>
  );
};
