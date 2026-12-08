import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Pause,
  Play,
  RefreshCw,
  XCircle,
} from 'lucide-react';
import { ModuleHeader } from '../components/ModuleHeader';
import { ConceptQuiz } from '../components/ConceptQuiz';
import { useLab } from '../context/LabContext';
import { FilterMethod, QuizQuestion, SensorFaultMode } from '../types/lab';

const SENSOR_QUIZ: QuizQuestion[] = [
  {
    id: 'sensor-q1',
    question:
      'Why do aerospace flight computers often use a 3-sample median voter instead of a simple average when guarding against radiation spikes?',
    options: [
      'A single extreme spike is completely ignored by the median, whereas an average gets pulled toward the spike',
      'A median voter increases the sensor supply voltage to 24V',
      'A moving average cannot work on floating-point numbers',
      'Median voting disables CRC checksums automatically',
    ],
    correctIndex: 0,
    explanation:
      'In `[24.5, 92.9, 24.6]`, the median is `24.6`—completely rejecting the isolated 92.9°C spike without distorting the signal.',
  },
  {
    id: 'sensor-q2',
    question:
      'Why do digital sensors split a 16-bit temperature reading across two 8-bit registers (`TEMP_MSB` and `TEMP_LSB`)?',
    options: [
      'I2C and SPI transfer data 8 bits (1 byte) at a time, so 16-bit precision requires two byte registers',
      'One register stores Celsius and the other stores Fahrenheit',
      '8-bit registers cannot hold numbers smaller than 100',
      'Splitting bytes doubles the sampling frequency automatically',
    ],
    correctIndex: 0,
    explanation:
      'Because serial buses transmit 1 byte per register read, firmware reads MSB and LSB and reassembles them with `(msb << 8) | lsb`.',
  },
];

/**
 * Module 04: Sensor Simulation
 * Focuses on physical sensor conditioning: sampling frequency, signal filtering
 * (Moving Avg & Median-3), live internal 8-bit sensor register map, and fault injection.
 */
export const SensorLab: React.FC = () => {
  const {
    learningLevel,
    sensorConfig,
    updateSensorConfig,
    sensorHistory,
    clearSensorHistory,
    injectSingleReading,
    completedExercises,
    markExerciseComplete,
    logEvent,
  } = useLab();

  const latest = sensorHistory[sensorHistory.length - 1];

  const handleFilterChange = (method: FilterMethod) => {
    updateSensorConfig({ filterMethod: method });
    if (method !== 'none') {
      markExerciseComplete('sensor-ex-filter');
      logEvent('INFO', 'SENSOR', `Signal filter switched to ${method}.`);
    }
  };

  const handleFaultMode = (mode: SensorFaultMode) => {
    updateSensorConfig({ faultMode: mode });
    if (mode !== 'nominal') {
      markExerciseComplete('sensor-ex-fault');
      logEvent('WARN', 'SENSOR', `Fault injected into virtual sensor: ${mode}.`);
    } else {
      logEvent('INFO', 'SENSOR', 'Virtual sensor restored to nominal operation.');
    }
  };

  const rawScaled =
    latest?.rawTempC !== null && latest?.rawTempC !== undefined
      ? Math.max(0, Math.round((latest.rawTempC + 40) * 100))
      : 0;
  const tempMsb = (rawScaled >> 8) & 0xff;
  const tempLsb = rawScaled & 0xff;
  const humByte =
    latest?.rawHumidity !== null && latest?.rawHumidity !== undefined
      ? Math.round(latest.rawHumidity * 2) & 0xff
      : 0;
  const statusByte =
    sensorConfig.faultMode === 'timeout'
      ? 0x80
      : sensorConfig.faultMode === 'crc_error'
      ? 0x40
      : sensorConfig.faultMode === 'stuck_value'
      ? 0x20
      : 0x01;

  const chartPoints = sensorHistory.slice(-25);
  const validTemps = chartPoints
    .map((p) => p.rawTempC)
    .filter((v): v is number => v !== null);
  const minT =
    validTemps.length > 0 ? Math.min(...validTemps, sensorConfig.ambientTempC - 4) : 15;
  const maxT =
    validTemps.length > 0 ? Math.max(...validTemps, sensorConfig.ambientTempC + 4) : 35;
  const rangeT = Math.max(2, maxT - minT);

  const rawPath = chartPoints
    .map((pt, i) => {
      if (pt.rawTempC === null) return null;
      const x = 20 + (i / Math.max(1, chartPoints.length - 1)) * 540;
      const y = 140 - ((pt.rawTempC - minT) / rangeT) * 110;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .filter(Boolean)
    .join(' ');

  const filteredPath = chartPoints
    .map((pt, i) => {
      if (pt.filteredTempC === null) return null;
      const x = 20 + (i / Math.max(1, chartPoints.length - 1)) * 540;
      const y = 140 - ((pt.filteredTempC - minT) / rangeT) * 110;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .filter(Boolean)
    .join(' ');

  return (
    <div className="space-y-12">
      <ModuleHeader
        moduleId="sensor-sim"
        subtitle="Inspect how a digital temperature/humidity sensor encodes bytes into internal registers, smooths electrical noise, and signals faults."
      />

      <section className="space-y-3 max-w-3xl">
        <div className="text-xs text-zinc-500">
          {learningLevel === 'beginner'
            ? 'Signal Conditioning · Beginner'
            : 'Signal Conditioning · Fixed-Point Registers & Filtering'}
        </div>
        <h2 className="text-xl font-semibold text-zinc-100">
          Sensor Registers, Noise Conditioning & Fault Injection
        </h2>
        <p className="text-sm sm:text-base text-zinc-300 leading-relaxed">
          {learningLevel === 'beginner'
            ? 'Inside a digital sensor chip, analog voltage is converted into raw bytes stored in numbered memory registers (TEMP_MSB, TEMP_LSB, STATUS). Because electrical noise makes raw samples jitter, firmware applies filters before acting on them.'
            : 'Digital environmental sensors pack fixed-point measurements across MSB/LSB byte pairs with a status register and CRC-8 checksum. Moving-average filters attenuate Gaussian noise, while 3-sample median voters reject isolated radiation spikes.'}
        </p>
      </section>

      <section className="border-t border-zinc-800/90 pt-10 grid gap-10 lg:grid-cols-12 items-start">
        <div className="lg:col-span-7 space-y-6">
          {/* Unboxed Metric Strip */}
          <div className="grid grid-cols-3 gap-6 pb-4 border-b border-zinc-800/70">
            <div>
              <div className="text-xs text-zinc-400">Filtered Temp</div>
              <div className="mt-1 font-mono text-2xl sm:text-3xl font-semibold tabular-nums text-zinc-100">
                {latest?.filteredTempC !== null && latest?.filteredTempC !== undefined
                  ? `${latest.filteredTempC.toFixed(2)}°C`
                  : 'NULL'}
              </div>
              <div className="mt-0.5 font-mono text-xs tabular-nums text-zinc-500">
                Raw{' '}
                {latest?.rawTempC !== null && latest?.rawTempC !== undefined
                  ? `${latest.rawTempC.toFixed(2)}°`
                  : 'N/A'}
              </div>
            </div>

            <div>
              <div className="text-xs text-zinc-400">Humidity</div>
              <div className="mt-1 font-mono text-2xl sm:text-3xl font-semibold tabular-nums text-zinc-100">
                {latest?.filteredHumidity !== null && latest?.filteredHumidity !== undefined
                  ? `${latest.filteredHumidity.toFixed(1)}%`
                  : 'NULL'}
              </div>
              <div className="mt-0.5 font-mono text-xs tabular-nums text-zinc-500">
                Rate {(1000 / sensorConfig.sampleIntervalMs).toFixed(1)} Hz
              </div>
            </div>

            <div>
              <div className="text-xs text-zinc-400">Sensor Health</div>
              <div className="mt-2 text-sm font-semibold">
                {latest?.statusLabel === 'Fault Detected' ? (
                  <span className="inline-flex items-center gap-1.5 text-rose-400">
                    <XCircle className="h-4 w-4" />
                    <span>Fault</span>
                  </span>
                ) : latest?.statusLabel === 'Noisy Signal' ? (
                  <span className="inline-flex items-center gap-1.5 text-amber-400">
                    <AlertTriangle className="h-4 w-4" />
                    <span>Noisy</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-emerald-400">
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Nominal</span>
                  </span>
                )}
              </div>
              <div className="mt-1 font-mono text-xs text-zinc-500">
                CRC {latest?.crcValid ? 'OK' : 'FAIL'}
              </div>
            </div>
          </div>

          {/* Signal Oscilloscope */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-400">
              <div className="flex items-center gap-4 font-mono">
                <span className="text-amber-300">— Raw ADC</span>
                <span className="text-zinc-200">— Conditioned</span>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => updateSensorConfig({ isStreaming: !sensorConfig.isStreaming })}
                  className="inline-flex items-center gap-1 text-zinc-300 hover:text-zinc-100"
                >
                  {sensorConfig.isStreaming ? (
                    <>
                      <Pause className="h-3.5 w-3.5" />
                      <span>Pause</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-3.5 w-3.5" />
                      <span>Resume</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={injectSingleReading}
                  className="inline-flex items-center gap-1 text-zinc-300 hover:text-zinc-100"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Step</span>
                </button>
                <button
                  type="button"
                  onClick={clearSensorHistory}
                  className="text-zinc-400 hover:text-zinc-200"
                >
                  Clear
                </button>
              </div>
            </div>

            <div className="rounded-lg border border-zinc-800/80 bg-[#121215] p-3">
              <svg viewBox="0 0 580 160" className="w-full h-40">
                <line x1="20" y1="30" x2="560" y2="30" stroke="#27272A" strokeDasharray="3 3" />
                <line x1="20" y1="85" x2="560" y2="85" stroke="#27272A" strokeDasharray="3 3" />
                <line x1="20" y1="140" x2="560" y2="140" stroke="#3F3F46" />
                <text x="4" y="34" fill="#71717A" fontSize="10" fontFamily="monospace">
                  {maxT.toFixed(0)}°
                </text>
                <text x="4" y="140" fill="#71717A" fontSize="10" fontFamily="monospace">
                  {minT.toFixed(0)}°
                </text>

                {rawPath && (
                  <polyline
                    fill="none"
                    stroke="#F59E0B"
                    strokeWidth="1.6"
                    strokeDasharray="4 3"
                    points={rawPath}
                  />
                )}
                {filteredPath && (
                  <polyline fill="none" stroke="#E4E4E7" strokeWidth="2.4" points={filteredPath} />
                )}
              </svg>
            </div>
          </div>

          {/* Live Internal I2C Sensor Register Map */}
          <div className="space-y-2.5 pt-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-zinc-300">Live Sensor Chip Register Map</span>
              <span className="font-mono text-zinc-500">I2C Addr 0x48</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-mono tabular-nums">
                <thead className="border-b border-zinc-800 text-zinc-500">
                  <tr>
                    <th className="pb-2 font-medium">Reg</th>
                    <th className="pb-2 font-medium">Name</th>
                    <th className="pb-2 font-medium">Hex</th>
                    <th className="pb-2 font-medium">Binary</th>
                    <th className="pb-2 font-medium text-right">Meaning</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/70 text-zinc-300">
                  <tr>
                    <td className="py-2 text-zinc-500">0x00</td>
                    <td className="py-2 text-zinc-100">TEMP_MSB</td>
                    <td className="py-2">0x{tempMsb.toString(16).toUpperCase().padStart(2, '0')}</td>
                    <td className="py-2 text-zinc-400">0b{tempMsb.toString(2).padStart(8, '0')}</td>
                    <td className="py-2 text-right">Upper 8 bits</td>
                  </tr>
                  <tr>
                    <td className="py-2 text-zinc-500">0x01</td>
                    <td className="py-2 text-zinc-100">TEMP_LSB</td>
                    <td className="py-2">0x{tempLsb.toString(16).toUpperCase().padStart(2, '0')}</td>
                    <td className="py-2 text-zinc-400">0b{tempLsb.toString(2).padStart(8, '0')}</td>
                    <td className="py-2 text-right">Lower 8 bits</td>
                  </tr>
                  <tr>
                    <td className="py-2 text-zinc-500">0x02</td>
                    <td className="py-2 text-zinc-100">HUM_DATA</td>
                    <td className="py-2">0x{humByte.toString(16).toUpperCase().padStart(2, '0')}</td>
                    <td className="py-2 text-zinc-400">0b{humByte.toString(2).padStart(8, '0')}</td>
                    <td className="py-2 text-right">0.5 %RH/step</td>
                  </tr>
                  <tr>
                    <td className="py-2 text-zinc-500">0x03</td>
                    <td className="py-2 text-amber-300">STATUS</td>
                    <td className="py-2">0x{statusByte.toString(16).toUpperCase().padStart(2, '0')}</td>
                    <td className="py-2 text-zinc-400">0b{statusByte.toString(2).padStart(8, '0')}</td>
                    <td className="py-2 text-right">{sensorConfig.faultMode}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right: Environment, Sampling Rate & Fault Controls */}
        <div className="lg:col-span-5 lg:border-l lg:border-zinc-800/90 lg:pl-8 space-y-6">
          <div className="space-y-4">
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <label htmlFor="ambient-temp" className="text-zinc-300">
                  Ambient Temperature
                </label>
                <span className="font-mono tabular-nums text-zinc-100">
                  {sensorConfig.ambientTempC.toFixed(1)} °C
                </span>
              </div>
              <input
                id="ambient-temp"
                type="range"
                min={-10}
                max={60}
                step={0.5}
                value={sensorConfig.ambientTempC}
                onChange={(e) => updateSensorConfig({ ambientTempC: Number(e.target.value) })}
                className="w-full accent-zinc-200"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <label htmlFor="ambient-hum" className="text-zinc-300">
                  Ambient Humidity
                </label>
                <span className="font-mono tabular-nums text-zinc-100">
                  {sensorConfig.ambientHumidity.toFixed(0)} %RH
                </span>
              </div>
              <input
                id="ambient-hum"
                type="range"
                min={10}
                max={95}
                step={1}
                value={sensorConfig.ambientHumidity}
                onChange={(e) => updateSensorConfig({ ambientHumidity: Number(e.target.value) })}
                className="w-full accent-zinc-200"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <label htmlFor="noise-amp" className="text-zinc-300">
                  Electrical Noise (σ)
                </label>
                <span className="font-mono tabular-nums text-amber-300">
                  ±{sensorConfig.noiseAmplitude.toFixed(1)} °C
                </span>
              </div>
              <input
                id="noise-amp"
                type="range"
                min={0}
                max={4.0}
                step={0.2}
                value={sensorConfig.noiseAmplitude}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  updateSensorConfig({ noiseAmplitude: val });
                  if (val >= 1.4 && sensorConfig.filterMethod !== 'none') {
                    markExerciseComplete('sensor-ex-filter');
                  }
                }}
                className="w-full accent-amber-400"
              />
            </div>

            <div className="space-y-1.5">
              <span className="text-xs text-zinc-300">Sampling Frequency</span>
              <div className="grid grid-cols-3 gap-1 rounded-lg bg-[#121215] p-1 border border-zinc-800/80">
                {(
                  [
                    { ms: 500, label: '2 Hz' },
                    { ms: 1000, label: '1 Hz' },
                    { ms: 2000, label: '0.5 Hz' },
                  ] as const
                ).map((rate) => (
                  <button
                    key={rate.ms}
                    type="button"
                    onClick={() => updateSensorConfig({ sampleIntervalMs: rate.ms })}
                    className={`rounded-md py-1.5 text-xs font-mono transition-colors ${
                      sensorConfig.sampleIntervalMs === rate.ms
                        ? 'bg-zinc-800 text-zinc-100'
                        : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    {rate.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="border-t border-zinc-800/70 pt-5 space-y-2.5">
            <div className="text-xs font-medium text-zinc-300">Digital Signal Filter</div>
            <div className="grid grid-cols-3 gap-1 rounded-lg bg-[#121215] p-1 border border-zinc-800/80">
              {(
                [
                  { id: 'none', label: 'Raw' },
                  { id: 'moving_avg', label: 'Moving Avg' },
                  { id: 'median_voter', label: 'Median-3' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleFilterChange(opt.id)}
                  className={`rounded-md py-1.5 text-xs font-medium transition-colors ${
                    sensorConfig.filterMethod === opt.id
                      ? 'bg-zinc-800 text-zinc-100'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="border-t border-zinc-800/70 pt-5 space-y-2.5">
            <div className="text-xs font-medium text-zinc-300">Inject Hardware Fault</div>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  { id: 'nominal', label: 'Nominal' },
                  { id: 'crc_error', label: 'CRC Error' },
                  { id: 'timeout', label: 'Timeout' },
                  { id: 'stuck_value', label: 'Stuck Value' },
                  { id: 'spike', label: 'Radiation Spike' },
                ] as const
              ).map((fault) => (
                <button
                  key={fault.id}
                  type="button"
                  onClick={() => handleFaultMode(fault.id)}
                  className={`rounded-lg px-3 py-2 text-left text-xs font-medium transition-colors border ${
                    sensorConfig.faultMode === fault.id
                      ? fault.id === 'nominal'
                        ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                        : 'border-rose-500/40 bg-rose-500/10 text-rose-300'
                      : 'border-zinc-800/80 bg-[#121215] text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {fault.label}
                </button>
              ))}
            </div>
          </div>

          <div className="border-t border-zinc-800/70 pt-4 space-y-1.5 text-xs text-zinc-400">
            <div className="flex items-center gap-2">
              <CheckCircle2
                className={`h-3.5 w-3.5 ${
                  completedExercises.includes('sensor-ex-filter')
                    ? 'text-emerald-400'
                    : 'text-zinc-600'
                }`}
              />
              <span>Compare Moving Avg or Median-3 filtering</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2
                className={`h-3.5 w-3.5 ${
                  completedExercises.includes('sensor-ex-fault')
                    ? 'text-emerald-400'
                    : 'text-zinc-600'
                }`}
              />
              <span>Inject and observe a sensor fault</span>
            </div>
          </div>
        </div>
      </section>

      <ConceptQuiz title="Sensor Simulation Check" questions={SENSOR_QUIZ} />
    </div>
  );
};
