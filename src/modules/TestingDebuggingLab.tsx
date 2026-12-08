import React, { useState } from 'react';
import {
  CheckCircle2,
  Play,
  RotateCcw,
  Wrench,
  XCircle,
} from 'lucide-react';
import { ModuleHeader } from '../components/ModuleHeader';
import { DEBUG_CASES } from '../data/debugCases';
import { useLab } from '../context/LabContext';

/**
 * Module 07: Testing and Debugging
 * Minimalist, unboxed diagnostic studio for unit testing, error handling,
 * structured logging, and fixing deliberately broken embedded code.
 */
export const TestingDebuggingLab: React.FC = () => {
  const { learningLevel, completedExercises, markExerciseComplete, logEvent } = useLab();
  const [selectedCaseId, setSelectedCaseId] = useState<string>(DEBUG_CASES[0].id);

  const [testsRun, setTestsRun] = useState<Record<string, boolean>>({});
  const [diagnosisChoice, setDiagnosisChoice] = useState<Record<string, number>>({});
  const [patchApplied, setPatchApplied] = useState<Record<string, boolean>>({});

  const activeCase = DEBUG_CASES.find((c) => c.id === selectedCaseId) ?? DEBUG_CASES[0];
  const hasRunTests = testsRun[activeCase.id] ?? false;
  const isPatched = patchApplied[activeCase.id] ?? false;
  const chosenDiag = diagnosisChoice[activeCase.id];
  const diagnosisCorrect = chosenDiag === activeCase.correctDiagnosisIdx;

  const handleRunTests = () => {
    setTestsRun((prev) => ({ ...prev, [activeCase.id]: true }));
    if (isPatched && diagnosisCorrect) {
      markExerciseComplete(activeCase.id);
    } else if (!isPatched) {
      logEvent('ERROR', 'UNIT_TEST', `Failing assertions detected in "${activeCase.title}".`);
    }
  };

  const handleApplyFix = () => {
    setPatchApplied((prev) => ({ ...prev, [activeCase.id]: true }));
    setTestsRun((prev) => ({ ...prev, [activeCase.id]: true }));
    logEvent('INFO', 'UNIT_TEST', `Fix applied and verified for "${activeCase.title}".`);
    if (diagnosisCorrect) {
      markExerciseComplete(activeCase.id);
    }
  };

  const handleSelectDiagnosis = (idx: number) => {
    setDiagnosisChoice((prev) => ({ ...prev, [activeCase.id]: idx }));
    if (idx === activeCase.correctDiagnosisIdx && isPatched) {
      markExerciseComplete(activeCase.id);
    }
  };

  const handleResetCase = () => {
    setPatchApplied((prev) => ({ ...prev, [activeCase.id]: false }));
    setTestsRun((prev) => ({ ...prev, [activeCase.id]: false }));
    setDiagnosisChoice((prev) => {
      const copy = { ...prev };
      delete copy[activeCase.id];
      return copy;
    });
  };

  const codeToDisplay = isPatched ? activeCase.fixedCode : activeCase.buggyCode;
  const logsToDisplay = isPatched ? activeCase.logsFixed : activeCase.logsBuggy;

  return (
    <div className="space-y-12">
      <ModuleHeader
        moduleId="testing-debugging"
        subtitle="Diagnose deliberately broken embedded examples using unit tests, boundary guards, and structured diagnostic logs."
      />

      <section className="space-y-4 max-w-4xl">
        <div className="text-xs text-zinc-500">
          {learningLevel === 'beginner'
            ? 'Verification Methodology · Beginner Triage'
            : 'Verification Methodology · Boundary & Fault Verification'}
        </div>
        <h2 className="text-xl font-semibold text-zinc-100">
          Unit Testing, Error Handling & Structured Logging
        </h2>
        <p className="text-sm sm:text-base text-zinc-300 leading-relaxed max-w-3xl">
          {learningLevel === 'beginner'
            ? 'Instead of guessing when embedded code misbehaves, engineers test small functions in isolation, add boundary guards, and inspect clear INFO/WARN/ERROR logs to pinpoint the exact bug.'
            : 'Avionics-grade verification follows Arrange-Act-Assert across boundary values (0, max, integer truncation, buffer bounds, null/timeout frames) so bugs fail loudly in host tests rather than in flight.'}
        </p>

        <div className="grid gap-6 sm:grid-cols-3 pt-2 text-xs">
          <div className="space-y-1">
            <div className="font-semibold text-zinc-200">01. Unit Testing</div>
            <p className="text-zinc-400 leading-relaxed">
              Prove individual functions return exact expected values on edge cases.
            </p>
          </div>
          <div className="space-y-1">
            <div className="font-semibold text-amber-300">02. Defensive Guards</div>
            <p className="text-zinc-400 leading-relaxed">
              Prevent integer truncation, array overflows, and missing-frame crashes.
            </p>
          </div>
          <div className="space-y-1">
            <div className="font-semibold text-emerald-400">03. Structured Logs</div>
            <p className="text-zinc-400 leading-relaxed">
              Tag serial traces with [INFO], [WARN], and [ERROR] for rapid triage.
            </p>
          </div>
        </div>
      </section>

      {/* Case Tabs */}
      <nav aria-label="Broken Code Examples" className="flex flex-wrap gap-6 border-b border-zinc-800/90 pb-3">
        {DEBUG_CASES.map((item, idx) => {
          const isSelected = item.id === activeCase.id;
          const isSolved = completedExercises.includes(item.id);
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSelectedCaseId(item.id)}
              className={`inline-flex items-center gap-2 border-b-2 pb-2 text-xs sm:text-sm font-medium whitespace-nowrap transition-colors -mb-[13px] ${
                isSelected
                  ? 'border-zinc-100 text-zinc-100'
                  : 'border-transparent text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <span className="font-mono text-xs text-zinc-500">0{idx + 1}</span>
              <span>{item.title}</span>
              {isSolved && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />}
            </button>
          );
        })}
      </nav>

      {/* Split Diagnostic Workbench */}
      <section className="grid gap-10 lg:grid-cols-12 items-start">
        <div className="lg:col-span-6 space-y-5">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="text-base font-semibold text-zinc-100">{activeCase.title}</h3>
            <span className="font-mono text-xs text-zinc-400">
              {activeCase.language} · {isPatched ? 'Patched' : 'Buggy'}
            </span>
          </div>

          <p className="text-xs sm:text-sm text-amber-300/90 leading-relaxed">
            <span className="font-semibold">Symptom: </span>
            <span className="text-zinc-300">{activeCase.symptom}</span>
          </p>

          <div className="rounded-lg border border-zinc-800/80 bg-[#121215] p-4 font-mono text-xs sm:text-sm overflow-x-auto">
            {codeToDisplay.map((line, i) => {
              const lineNum = i + 1;
              const isTargetLine = lineNum === activeCase.bugLine;
              return (
                <div
                  key={lineNum}
                  className={`flex items-center gap-3 rounded px-2 py-1 ${
                    isTargetLine
                      ? isPatched
                        ? 'bg-emerald-500/15 text-emerald-200'
                        : 'bg-rose-500/15 text-rose-200'
                      : 'text-zinc-300'
                  }`}
                >
                  <span className="w-4 shrink-0 text-right text-xs text-zinc-600 tabular-nums">
                    {lineNum}
                  </span>
                  <pre className="whitespace-pre">{line}</pre>
                </div>
              );
            })}
          </div>

          <div className="space-y-2 border-t border-zinc-800/70 pt-4">
            <div className="text-xs font-medium text-zinc-400">Diagnostic Log Output</div>
            {!hasRunTests ? (
              <p className="font-mono text-xs text-zinc-500">
                &gt; Run the unit tests to inspect runtime logs...
              </p>
            ) : (
              <div className="space-y-1 font-mono text-xs">
                {logsToDisplay.map((entry, idx) => (
                  <div
                    key={idx}
                    className={
                      entry.includes('[ERROR]')
                        ? 'text-rose-300'
                        : entry.includes('[WARN]')
                        ? 'text-amber-300'
                        : 'text-emerald-300'
                    }
                  >
                    {entry}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={handleResetCase}
              className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-zinc-200"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Restore Bug</span>
            </button>

            <button
              type="button"
              onClick={handleRunTests}
              className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-100 px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-white"
            >
              <Play className="h-3.5 w-3.5" />
              <span>Run Unit Tests</span>
            </button>
          </div>
        </div>

        {/* Right: Assertions & Root Cause Triage */}
        <div className="lg:col-span-6 lg:border-l lg:border-zinc-800/90 lg:pl-8 space-y-6">
          <div className="space-y-3">
            <div className="text-sm font-semibold text-zinc-100">Unit Test Assertions</div>
            {!hasRunTests ? (
              <p className="text-xs text-zinc-500">
                Click &ldquo;Run Unit Tests&rdquo; to execute assertions against the current code.
              </p>
            ) : (
              <div className="divide-y divide-zinc-800/70">
                {activeCase.assertions.map((a) => {
                  const actual = isPatched ? a.actualFixed : a.actualBuggy;
                  const passed = actual === a.expected;
                  return (
                    <div key={a.name} className="py-3 space-y-1 text-xs font-mono">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-zinc-100">{a.name}</span>
                        <span
                          className={`inline-flex items-center gap-1 font-semibold ${
                            passed ? 'text-emerald-400' : 'text-rose-400'
                          }`}
                        >
                          {passed ? (
                            <>
                              <CheckCircle2 className="h-3.5 w-3.5" /> PASS
                            </>
                          ) : (
                            <>
                              <XCircle className="h-3.5 w-3.5" /> FAIL
                            </>
                          )}
                        </span>
                      </div>
                      <div className="text-zinc-400">
                        Input: {a.input} · Expected:{' '}
                        <span className="text-emerald-300">{a.expected}</span> · Got:{' '}
                        <span className={passed ? 'text-emerald-300' : 'text-rose-300'}>
                          {actual}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="border-t border-zinc-800/70 pt-5 space-y-3">
            <div className="text-sm font-semibold text-zinc-100">Diagnose Root Cause</div>
            <p className="text-xs sm:text-sm text-zinc-300">{activeCase.diagnosisQuestion}</p>

            <div className="space-y-2">
              {activeCase.diagnosisOptions.map((opt, idx) => {
                const isSelected = chosenDiag === idx;
                const isRight = idx === activeCase.correctDiagnosisIdx;
                let style =
                  'bg-[#121215] text-zinc-300 hover:bg-zinc-900 border-zinc-800/80';

                if (chosenDiag !== undefined && isSelected) {
                  style = isRight
                    ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-200'
                    : 'border-rose-500/50 bg-rose-500/10 text-rose-200';
                }

                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleSelectDiagnosis(idx)}
                    className={`w-full rounded-lg border px-3.5 py-2.5 text-left text-xs leading-relaxed transition-colors ${style}`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>

            {chosenDiag !== undefined && (
              <p
                className={`text-xs leading-relaxed ${
                  diagnosisCorrect ? 'text-emerald-300' : 'text-amber-300'
                }`}
              >
                {diagnosisCorrect
                  ? `Confirmed: ${activeCase.explanation}`
                  : 'Check the highlighted line and failing assertion output above.'}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-800/70 pt-4">
            <div className="text-xs text-zinc-400">
              {completedExercises.includes(activeCase.id) ? (
                <span className="inline-flex items-center gap-1.5 font-medium text-emerald-400">
                  <CheckCircle2 className="h-4 w-4" />
                  Case verified
                </span>
              ) : (
                <span>Select the root cause, then apply the fix.</span>
              )}
            </div>

            <button
              type="button"
              disabled={!diagnosisCorrect || isPatched}
              onClick={handleApplyFix}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Wrench className="h-3.5 w-3.5" />
              <span>{isPatched ? 'Fix Applied' : 'Apply Fix & Re-Run'}</span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
