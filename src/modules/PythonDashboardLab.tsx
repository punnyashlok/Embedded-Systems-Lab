import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  XCircle,
} from 'lucide-react';
import { ModuleHeader } from '../components/ModuleHeader';
import { ConceptQuiz } from '../components/ConceptQuiz';
import { useLab } from '../context/LabContext';
import { QuizQuestion } from '../types/lab';

const PYTHON_QUIZ: QuizQuestion[] = [
  {
    id: 'py-q1',
    question:
      'Why do aerospace ground-station dashboards require N consecutive threshold violations (debouncing) before firing an alarm?',
    options: [
      'To prevent a single isolated sensor glitch from triggering false operator alerts',
      'Because Python lists cannot store more than 3 floats',
      'To double the serial baud rate automatically',
      'To bypass CRC checksum verification',
    ],
    correctIndex: 0,
    explanation:
      'Debouncing ensures an alarm only triggers when a temperature or voltage excursion persists across multiple consecutive frames.',
  },
  {
    id: 'py-q2',
    question:
      'Why is `collections.deque(maxlen=100)` preferred over an unbounded Python list in a continuous telemetry monitor?',
    options: [
      'It automatically discards the oldest readings so memory stays bounded indefinitely',
      'It compiles Python code onto an 8-bit microcontroller',
      'It removes the need to parse strings into floats',
      'It eliminates floating-point rounding errors',
    ],
    correctIndex: 0,
    explanation:
      'A bounded deque caps RAM usage at 100 elements, preventing long-running ground stations from leaking memory.',
  },
];

/**
 * Module 06: Python Monitoring Dashboard
 * Focuses on host-side Python telemetry engineering: rolling statistics (Min/Max/Mean/StdDev),
 * debounced consecutive-sample alerts, live serial frame tail, CSV/JSON export, and parser sandbox.
 */
export const PythonDashboardLab: React.FC = () => {
  const {
    learningLevel,
    updateSensorConfig,
    sensorHistory,
    completedExercises,
    markExerciseComplete,
    logEvent,
  } = useLab();

  const [maxTempThreshold, setMaxTempThreshold] = useState<number>(30.0);
  const [debounceSamples, setDebounceSamples] = useState<1 | 2 | 3>(2);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const [packetInput, setPacketInput] = useState<string>('TEMP:26.40,HUM:54.2,CRC:OK');
  const [parserResult, setParserResult] = useState<{
    valid: boolean;
    message: string;
  } | null>(null);

  const historyWindow = sensorHistory.slice(-24);
  const validReadings = historyWindow.filter(
    (r) => r.filteredTempC !== null && r.crcValid
  );

  const latest = historyWindow[historyWindow.length - 1];
  const validTemps = validReadings.map((r) => r.filteredTempC as number);

  const meanTemp =
    validTemps.length > 0
      ? validTemps.reduce((a, b) => a + b, 0) / validTemps.length
      : null;
  const minTemp = validTemps.length > 0 ? Math.min(...validTemps) : null;
  const maxTemp = validTemps.length > 0 ? Math.max(...validTemps) : null;
  const stdDevTemp =
    validTemps.length > 1 && meanTemp !== null
      ? Math.sqrt(
          validTemps.reduce((acc, t) => acc + Math.pow(t - meanTemp, 2), 0) /
            validTemps.length
        )
      : 0;

  const integrityPct =
    historyWindow.length > 0
      ? Math.round((validReadings.length / historyWindow.length) * 100)
      : 100;

  let consecutiveOver = 0;
  for (let i = historyWindow.length - 1; i >= 0; i--) {
    const t = historyWindow[i].filteredTempC;
    if (t !== null && historyWindow[i].crcValid && t > maxTempThreshold) {
      consecutiveOver++;
    } else {
      break;
    }
  }
  const debouncedAlarmActive = consecutiveOver >= debounceSamples;

  const handleThresholdChange = (tempVal: number) => {
    setMaxTempThreshold(tempVal);
    markExerciseComplete('python-ex-alert');
  };

  const handleTestPythonParser = () => {
    const match = /^TEMP:(-?\d+(?:\.\d+)?),HUM:(\d+(?:\.\d+)?),CRC:(OK|[0-9A-Fa-f]{2})$/.exec(
      packetInput.trim()
    );
    if (!match) {
      setParserResult({
        valid: false,
        message: 'ValueError caught by try/except -> malformed packet dropped.',
      });
      logEvent('WARN', 'PYTHON_PARSER', `Dropped malformed frame: ${packetInput.trim()}`);
      markExerciseComplete('python-ex-parser');
      return;
    }

    const temp = parseFloat(match[1]);
    const hum = parseFloat(match[2]);
    if (temp < -40 || temp > 125 || hum < 0 || hum > 100) {
      setParserResult({
        valid: false,
        message: `RangeError: Out-of-bounds (${temp}°C, ${hum}%) rejected.`,
      });
      markExerciseComplete('python-ex-parser');
      return;
    }

    setParserResult({
      valid: true,
      message: `Parsed -> {'temp_c': ${temp.toFixed(2)}, 'humidity': ${hum.toFixed(1)}}`,
    });
    markExerciseComplete('python-ex-parser');
  };

  const triggerDownload = (content: string, filename: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadCsv = () => {
    const header = 'id,timestamp,raw_temp_c,filtered_temp_c,humidity_pct,crc_valid,status\n';
    const rows = historyWindow
      .map(
        (r) =>
          `${r.id},${r.timestamp},${r.rawTempC ?? ''},${r.filteredTempC ?? ''},${
            r.filteredHumidity ?? ''
          },${r.crcValid},${r.statusLabel}`
      )
      .join('\n');
    triggerDownload(header + rows, 'telemetry_history.csv', 'text/csv;charset=utf-8;');
    logEvent('INFO', 'TELEMETRY', `Exported ${historyWindow.length} frames to CSV.`);
  };

  const handleDownloadJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      stats: { meanTemp, minTemp, maxTemp, stdDevTemp, integrityPct },
      frames: historyWindow,
    };
    triggerDownload(
      JSON.stringify(payload, null, 2),
      'telemetry_snapshot.json',
      'application/json;charset=utf-8;'
    );
    logEvent('INFO', 'TELEMETRY', `Exported ${historyWindow.length} frames to JSON.`);
  };

  const minChart = minTemp !== null ? Math.min(minTemp, maxTempThreshold - 8, 15) : 15;
  const maxChart = maxTemp !== null ? Math.max(maxTemp, maxTempThreshold + 4, 35) : 35;
  const spanChart = Math.max(4, maxChart - minChart);

  const tempPoints = historyWindow
    .map((r, idx) => {
      if (r.filteredTempC === null) return null;
      const x = 35 + (idx / Math.max(1, historyWindow.length - 1)) * 520;
      const y = 145 - ((r.filteredTempC - minChart) / spanChart) * 115;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .filter(Boolean)
    .join(' ');

  const thresholdY = 145 - ((maxTempThreshold - minChart) / spanChart) * 115;
  const inspectedReading =
    hoveredIdx !== null && historyWindow[hoveredIdx] ? historyWindow[hoveredIdx] : latest;

  return (
    <div className="space-y-12">
      <ModuleHeader
        moduleId="python-dashboard"
        subtitle="Build host-side telemetry analytics in Python—compute rolling statistics, debounce threshold alerts, and parse incoming serial frames."
      />

      <section className="space-y-3 max-w-3xl">
        <div className="text-xs text-zinc-500">
          {learningLevel === 'beginner'
            ? 'Telemetry Pipeline · Beginner'
            : 'Telemetry Pipeline · Host Stream Analytics'}
        </div>
        <h2 className="text-xl font-semibold text-zinc-100">
          Statistical Telemetry Analysis & Debounced Alerts
        </h2>
        <p className="text-sm sm:text-base text-zinc-300 leading-relaxed">
          {learningLevel === 'beginner'
            ? 'Once an embedded sensor streams readings to your computer, Python software computes rolling averages, spots high/low extremes, logs history to CSV/JSON files, and alerts you only when an issue persists.'
            : 'Production ground-station collectors track frame-integrity %, rolling mean/standard deviation, and consecutive-violation counters (debouncing) inside bounded `deque` buffers before raising operator alarms.'}
        </p>
      </section>

      <section className="border-t border-zinc-800/90 pt-10 grid gap-10 lg:grid-cols-12 items-start">
        <div className="lg:col-span-8 space-y-6">
          {/* Statistical Summary Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-6 pb-5 border-b border-zinc-800/70">
            <div>
              <div className="text-xs text-zinc-400">Mean</div>
              <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-zinc-100">
                {meanTemp !== null ? `${meanTemp.toFixed(2)}°` : '--'}
              </div>
            </div>
            <div>
              <div className="text-xs text-zinc-400">Min / Max</div>
              <div className="mt-1 font-mono text-sm font-semibold tabular-nums text-zinc-200 pt-1">
                {minTemp !== null && maxTemp !== null
                  ? `${minTemp.toFixed(1)}° / ${maxTemp.toFixed(1)}°`
                  : '--'}
              </div>
            </div>
            <div>
              <div className="text-xs text-zinc-400">Jitter (σ)</div>
              <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-amber-300">
                {stdDevTemp.toFixed(2)}°
              </div>
            </div>
            <div>
              <div className="text-xs text-zinc-400">Integrity</div>
              <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-emerald-400">
                {integrityPct}%
              </div>
            </div>
            <div>
              <div className="text-xs text-zinc-400">Alarm State</div>
              <div className="mt-2 text-xs font-semibold">
                {!latest?.crcValid ? (
                  <span className="inline-flex items-center gap-1 text-rose-400">
                    <XCircle className="h-3.5 w-3.5" />
                    <span>CRC Fault</span>
                  </span>
                ) : debouncedAlarmActive ? (
                  <span className="inline-flex items-center gap-1 text-amber-400">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    <span>Alarm ({consecutiveOver}/{debounceSamples})</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-emerald-400">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Nominal</span>
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Trend Chart with Threshold Line */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-zinc-400 font-mono">
                {inspectedReading
                  ? `${inspectedReading.timestamp} · ${inspectedReading.filteredTempC ?? 'ERR'}°C · ${
                      inspectedReading.filteredHumidity ?? 'ERR'
                    }%`
                  : 'Hover chart to inspect'}
              </span>
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => updateSensorConfig({ ambientTempC: 34.0, faultMode: 'nominal' })}
                  className="text-amber-300 hover:text-amber-200"
                >
                  Simulate Overtemp
                </button>
                <button
                  type="button"
                  onClick={() => updateSensorConfig({ ambientTempC: 24.5, faultMode: 'nominal' })}
                  className="text-zinc-400 hover:text-zinc-200"
                >
                  Restore
                </button>
                <button
                  type="button"
                  onClick={handleDownloadCsv}
                  className="inline-flex items-center gap-1 text-zinc-200 hover:text-white"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>CSV</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadJson}
                  className="inline-flex items-center gap-1 text-zinc-200 hover:text-white"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>JSON</span>
                </button>
              </div>
            </div>

            <div className="rounded-lg border border-zinc-800/80 bg-[#121215] p-4">
              <svg
                viewBox="0 0 575 165"
                className="w-full h-40 cursor-crosshair"
                onMouseLeave={() => setHoveredIdx(null)}
              >
                <line x1="35" y1="30" x2="555" y2="30" stroke="#27272A" strokeDasharray="3 3" />
                <line x1="35" y1="88" x2="555" y2="88" stroke="#27272A" strokeDasharray="3 3" />
                <line x1="35" y1="145" x2="555" y2="145" stroke="#3F3F46" />

                {thresholdY >= 20 && thresholdY <= 150 && (
                  <line
                    x1="35"
                    y1={thresholdY}
                    x2="555"
                    y2={thresholdY}
                    stroke="#F43F5E"
                    strokeWidth="1.25"
                    strokeDasharray="5 4"
                  />
                )}

                <text x="4" y="34" fill="#71717A" fontSize="10" fontFamily="monospace">
                  {maxChart.toFixed(0)}°
                </text>
                <text x="4" y="145" fill="#71717A" fontSize="10" fontFamily="monospace">
                  {minChart.toFixed(0)}°
                </text>

                {tempPoints && (
                  <polyline fill="none" stroke="#E4E4E7" strokeWidth="2.4" points={tempPoints} />
                )}

                {historyWindow.map((r, idx) => {
                  const x = 35 + (idx / Math.max(1, historyWindow.length - 1)) * 520;
                  return (
                    <rect
                      key={r.id}
                      x={x - 10}
                      y={15}
                      width={20}
                      height={140}
                      fill="transparent"
                      onMouseEnter={() => setHoveredIdx(idx)}
                    />
                  );
                })}
              </svg>
            </div>
          </div>

          {/* Live Serial Stream Tail */}
          <div className="space-y-2">
            <div className="text-xs font-medium text-zinc-300">
              Live Serial Stream Tail (pyserial.readline)
            </div>
            <div className="rounded-lg border border-zinc-800/80 bg-[#121215] p-3.5 font-mono text-[11px] space-y-1">
              {[...historyWindow].reverse().slice(0, 5).map((row) => (
                <div key={row.id} className="flex flex-wrap items-center justify-between gap-2">
                  <span className={row.crcValid ? 'text-zinc-300' : 'text-rose-300'}>
                    [{row.timestamp}] {row.rawPacket}
                  </span>
                  <span className="text-zinc-500">
                    {row.crcValid ? `→ parsed(${row.filteredTempC?.toFixed(2)}°C)` : '→ dropped'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Debounce Config, Python Code & Parser Sandbox */}
        <div className="lg:col-span-4 lg:border-l lg:border-zinc-800/90 lg:pl-8 space-y-6">
          <div className="space-y-4">
            <div className="space-y-1">
              <div className="flex justify-between text-xs">
                <label htmlFor="py-max-temp" className="text-zinc-300">
                  Max Temperature Limit
                </label>
                <span className="font-mono tabular-nums text-rose-300">
                  {maxTempThreshold.toFixed(1)} °C
                </span>
              </div>
              <input
                id="py-max-temp"
                type="range"
                min={20}
                max={45}
                step={0.5}
                value={maxTempThreshold}
                onChange={(e) => handleThresholdChange(Number(e.target.value))}
                className="w-full accent-rose-400"
              />
            </div>

            <div className="space-y-1.5">
              <span className="text-xs text-zinc-300">
                Alarm Debounce (Consecutive Frames)
              </span>
              <div className="grid grid-cols-3 gap-1 rounded-lg bg-[#121215] p-1 border border-zinc-800/80">
                {([1, 2, 3] as const).map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setDebounceSamples(n)}
                    className={`rounded-md py-1.5 text-xs font-mono transition-colors ${
                      debounceSamples === n
                        ? 'bg-zinc-800 text-zinc-100'
                        : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    {n} {n === 1 ? 'frame' : 'frames'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="rounded-lg border border-zinc-800/80 bg-[#121215] p-3.5 font-mono text-[11px] leading-relaxed text-zinc-300 overflow-x-auto">
            <div className="text-zinc-500 mb-1.5"># host_monitor.py</div>
            <pre>{`streak = 0
for line in serial_port:
  try:
    t = float(dict(p.split(":") for p in line.split(","))["TEMP"])
    streak = streak + 1 if t > ${maxTempThreshold.toFixed(1)} else 0
    if streak >= ${debounceSamples}:
      raise_alarm(t)
  except (ValueError, KeyError):
    dropped += 1`}</pre>
          </div>

          <div className="border-t border-zinc-800/70 pt-5 space-y-3">
            <div className="text-xs font-medium text-zinc-200">
              Test Python Frame Validation
            </div>
            <input
              type="text"
              value={packetInput}
              onChange={(e) => setPacketInput(e.target.value)}
              aria-label="Simulated serial line input"
              className="w-full rounded-lg border border-zinc-800 bg-[#121215] px-3 py-2 font-mono text-xs text-zinc-100 focus:border-zinc-500 focus:outline-none"
            />
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <button
                type="button"
                onClick={() => setPacketInput('TEMP:26.40,HUM:54.2,CRC:OK')}
                className="text-zinc-400 hover:text-zinc-200"
              >
                Valid Line
              </button>
              <span aria-hidden="true" className="text-zinc-700">·</span>
              <button
                type="button"
                onClick={() => setPacketInput('TEMP:26.4,HUM:CORRUPT')}
                className="text-zinc-400 hover:text-zinc-200"
              >
                Garbled Line
              </button>
              <button
                type="button"
                onClick={handleTestPythonParser}
                className="ml-auto rounded-lg bg-zinc-100 px-3 py-1.5 text-xs font-semibold text-zinc-950 hover:bg-white"
              >
                Run Parser
              </button>
            </div>

            {parserResult && (
              <p
                className={`font-mono text-xs ${
                  parserResult.valid ? 'text-emerald-300' : 'text-amber-300'
                }`}
              >
                {parserResult.message}
              </p>
            )}

            <div className="space-y-1 pt-2 text-xs text-zinc-400">
              <div className="flex items-center gap-1.5">
                <CheckCircle2
                  className={`h-3.5 w-3.5 ${
                    completedExercises.includes('python-ex-parser')
                      ? 'text-emerald-400'
                      : 'text-zinc-600'
                  }`}
                />
                <span>Verify Python packet parser</span>
              </div>
              <div className="flex items-center gap-1.5">
                <CheckCircle2
                  className={`h-3.5 w-3.5 ${
                    completedExercises.includes('python-ex-alert')
                      ? 'text-emerald-400'
                      : 'text-zinc-600'
                  }`}
                />
                <span>Configure debounced alert threshold</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <ConceptQuiz title="Python Telemetry Knowledge Check" questions={PYTHON_QUIZ} />
    </div>
  );
};
