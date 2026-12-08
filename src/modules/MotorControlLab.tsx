import React, { useEffect, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import { ModuleHeader } from '../components/ModuleHeader';
import { ConceptQuiz } from '../components/ConceptQuiz';
import { useLab } from '../context/LabContext';
import { QuizQuestion } from '../types/lab';

type BridgeMode = 'forward' | 'reverse' | 'coast' | 'brake';
type ControlLoopMode = 'open_loop' | 'closed_loop_pid';

const MOTOR_QUIZ: QuizQuestion[] = [
  {
    id: 'motor-q1',
    question:
      'In Closed-Loop PID speed control, what happens automatically when a sudden mechanical load slows the motor below Target RPM?',
    options: [
      'The PID error increases and raises the PWM duty cycle to restore target speed',
      'The H-bridge reverses direction permanently',
      'The controller sets PWM duty to 0% immediately',
      'Back-EMF doubles to spin the motor faster with zero current',
    ],
    correctIndex: 0,
    explanation:
      'Closed-loop PID measures `(Target RPM - Actual RPM)` and automatically boosts PWM duty cycle until speed converges back to the target.',
  },
  {
    id: 'motor-q2',
    question:
      'Why is an electronic overcurrent latch used in spacecraft and industrial actuator drivers?',
    options: [
      'To cut motor power immediately if a mechanical jam draws dangerous stall current',
      'To convert PWM duty cycle into a UART packet',
      'To double the motor shaft RPM',
      'To disable the H-bridge permanently on first boot',
    ],
    correctIndex: 0,
    explanation:
      'Stalled motors draw high current that can overheat windings; an overcurrent latch protects the electronics until cleared.',
  },
];

/**
 * Module 05: Motor Control Theory
 * Features Open-Loop PWM vs Closed-Loop PID Speed Control, H-bridge switching,
 * load disturbance rejection, and overcurrent latch protection.
 */
export const MotorControlLab: React.FC = () => {
  const { learningLevel, completedExercises, markExerciseComplete, logEvent } = useLab();

  const [controlMode, setControlMode] = useState<ControlLoopMode>('open_loop');
  const [manualDuty, setManualDuty] = useState<number>(50);
  const [pidDuty, setPidDuty] = useState<number>(50);
  const [targetRpm, setTargetRpm] = useState<number>(1600);
  const [kp, setKp] = useState<number>(0.045);
  const [ki, setKi] = useState<number>(0.015);

  const [supplyVoltage, setSupplyVoltage] = useState<12 | 24>(12);
  const [loadTorqueNm, setLoadTorqueNm] = useState<number>(0.25);
  const [bridgeMode, setBridgeMode] = useState<BridgeMode>('forward');
  const [overcurrentTripped, setOvercurrentTripped] = useState<boolean>(false);

  const [currentRpm, setCurrentRpm] = useState<number>(0);
  const [rotorAngle, setRotorAngle] = useState<number>(0);
  const [rpmHistory, setRpmHistory] = useState<number[]>(Array(24).fill(0));

  const integralRef = useRef<number>(0);

  const dutyCycle = controlMode === 'closed_loop_pid' ? pidDuty : manualDuty;
  const activePower = !overcurrentTripped && (bridgeMode === 'forward' || bridgeMode === 'reverse');
  const effectiveVoltage = activePower ? supplyVoltage * (dutyCycle / 100) : 0;
  const dirSign =
    overcurrentTripped || bridgeMode === 'coast' || bridgeMode === 'brake'
      ? 0
      : bridgeMode === 'reverse'
      ? -1
      : 1;

  const kvRpmPerVolt = 220;
  const rawTargetRpm = Math.max(0, effectiveVoltage * kvRpmPerVolt - loadTorqueNm * 650);
  const signedTargetRpm = dirSign * rawTargetRpm;

  const backEmfRatio = Math.min(1, Math.abs(currentRpm) / Math.max(1, supplyVoltage * kvRpmPerVolt));
  const simulatedCurrentA =
    overcurrentTripped || bridgeMode === 'coast'
      ? 0
      : bridgeMode === 'brake'
      ? Math.min(4.0, Math.abs(currentRpm) * 0.0012)
      : Number(
          Math.max(
            0.05,
            (effectiveVoltage / 4.0) * (1 - backEmfRatio * 0.65) + loadTorqueNm * 2.4
          ).toFixed(2)
        );

  useEffect(() => {
    if (!overcurrentTripped && simulatedCurrentA > 4.2) {
      setOvercurrentTripped(true);
      logEvent(
        'ERROR',
        'MOTOR_DRIVER',
        `Overcurrent latch tripped (${simulatedCurrentA.toFixed(2)} A > 4.20 A limit).`
      );
    }
  }, [simulatedCurrentA, overcurrentTripped, logEvent]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setCurrentRpm((prev) => {
        if (controlMode === 'closed_loop_pid' && activePower) {
          const measuredMag = Math.abs(prev);
          const err = targetRpm - measuredMag;
          integralRef.current = Math.max(-1500, Math.min(1500, integralRef.current + err * 0.08));
          const nextDuty = Math.max(
            0,
            Math.min(100, Math.round(kp * err + ki * integralRef.current + 35))
          );
          setPidDuty(nextDuty);
        }

        const tau =
          bridgeMode === 'brake' ? 0.28 : bridgeMode === 'coast' || overcurrentTripped ? 0.06 : 0.14;
        const next = prev + (signedTargetRpm - prev) * tau;
        const clean = Math.abs(next) < 2 && signedTargetRpm === 0 ? 0 : next;
        setRpmHistory((hist) => [...hist.slice(-29), clean]);
        return clean;
      });
    }, 80);
    return () => window.clearInterval(timer);
  }, [signedTargetRpm, bridgeMode, overcurrentTripped, controlMode, activePower, targetRpm, kp, ki]);

  useEffect(() => {
    const anim = window.setInterval(() => {
      setRotorAngle((deg) => (deg + currentRpm * 0.03) % 360);
    }, 30);
    return () => window.clearInterval(anim);
  }, [currentRpm]);

  useEffect(() => {
    if (
      !overcurrentTripped &&
      bridgeMode === 'forward' &&
      Math.abs(currentRpm) >= 1400 &&
      Math.abs(currentRpm) <= 1850
    ) {
      markExerciseComplete('motor-ex-target');
    }
    if (!overcurrentTripped && bridgeMode === 'reverse' && currentRpm < -300) {
      markExerciseComplete('motor-ex-direction');
    }
  }, [currentRpm, bridgeMode, overcurrentTripped, markExerciseComplete]);

  const maxChartRpm = supplyVoltage * kvRpmPerVolt;
  const rpmPoints = rpmHistory
    .map((val, idx) => {
      const x = 20 + (idx / Math.max(1, rpmHistory.length - 1)) * 520;
      const normalized = (val + maxChartRpm) / (2 * maxChartRpm);
      const y = 120 - normalized * 100;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  const targetY =
    120 -
    (((bridgeMode === 'reverse' ? -targetRpm : targetRpm) + maxChartRpm) / (2 * maxChartRpm)) * 100;

  return (
    <div className="space-y-12">
      <ModuleHeader
        moduleId="motor-control"
        subtitle="Compare Open-Loop PWM against Closed-Loop PID speed regulation under changing mechanical loads."
      />

      <section className="space-y-3 max-w-3xl">
        <div className="text-xs text-zinc-500">
          {learningLevel === 'beginner'
            ? 'Actuator Control · Beginner'
            : 'Actuator Control · Closed-Loop Velocity Feedback'}
        </div>
        <h2 className="text-xl font-semibold text-zinc-100">
          Open-Loop PWM vs Closed-Loop PID Speed Control
        </h2>
        <p className="text-sm sm:text-base text-zinc-300 leading-relaxed">
          {learningLevel === 'beginner'
            ? 'In Open-Loop mode, you pick a fixed PWM percentage—if a heavy load pushes against the motor, the shaft slows down. In Closed-Loop PID mode, the microcontroller watches actual RPM and automatically adjusts PWM to hold your target speed.'
            : 'Proportional-Integral (PI/PID) velocity control computes `error = target - measured` every control tick (`u = Kp·e + Ki·∫e dt`), automatically rejecting load torque disturbances while monitoring armature current against stall limits.'}
        </p>
      </section>

      <section className="border-t border-zinc-800/90 pt-10 grid gap-10 lg:grid-cols-12 items-start">
        <div className="lg:col-span-7 space-y-6">
          {/* Unboxed Motor Visual + Live Tabular Numbers */}
          <div className="flex flex-col sm:flex-row items-center gap-8 pb-6 border-b border-zinc-800/70">
            <div className="flex flex-col items-center shrink-0">
              <svg viewBox="0 0 180 180" className="w-36 h-36">
                <circle cx="90" cy="90" r="74" fill="#121215" stroke="#3F3F46" strokeWidth="2.5" />
                <path
                  d="M 35 55 A 62 62 0 0 1 145 55"
                  fill="none"
                  stroke="#EF4444"
                  strokeWidth="5"
                  strokeLinecap="round"
                />
                <path
                  d="M 35 125 A 62 62 0 0 0 145 125"
                  fill="none"
                  stroke="#A1A1AA"
                  strokeWidth="5"
                  strokeLinecap="round"
                />
                <g transform={`rotate(${rotorAngle} 90 90)`}>
                  <circle cx="90" cy="90" r="42" fill="#18181B" stroke="#52525B" strokeWidth="1.5" />
                  <line x1="90" y1="48" x2="90" y2="132" stroke="#F59E0B" strokeWidth="4" />
                  <line x1="48" y1="90" x2="132" y2="90" stroke="#71717A" strokeWidth="2.5" />
                  <circle cx="90" cy="56" r="4.5" fill="#F59E0B" />
                  <circle cx="90" cy="90" r="11" fill="#121215" stroke="#A1A1AA" strokeWidth="1.5" />
                </g>
              </svg>
              <span className="mt-1 font-mono text-xs text-zinc-400 uppercase">
                {overcurrentTripped ? 'FAULT LATCHED' : bridgeMode}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-x-8 gap-y-5 flex-1 w-full font-mono tabular-nums">
              <div>
                <div className="font-sans text-xs text-zinc-400">Shaft Velocity</div>
                <div className="text-2xl sm:text-3xl font-semibold text-zinc-100 mt-0.5">
                  {Math.round(currentRpm)} RPM
                </div>
              </div>
              <div>
                <div className="font-sans text-xs text-zinc-400">Armature Current</div>
                <div
                  className={`text-2xl sm:text-3xl font-semibold mt-0.5 ${
                    overcurrentTripped
                      ? 'text-rose-400'
                      : simulatedCurrentA > 3.2
                      ? 'text-amber-300'
                      : 'text-emerald-400'
                  }`}
                >
                  {simulatedCurrentA.toFixed(2)} A
                </div>
              </div>
              <div>
                <div className="font-sans text-xs text-zinc-400">
                  {controlMode === 'closed_loop_pid' ? 'PID Output Duty' : 'Manual PWM Duty'}
                </div>
                <div className="text-lg font-semibold text-zinc-100 mt-0.5">{dutyCycle}%</div>
              </div>
              <div>
                <div className="font-sans text-xs text-zinc-400">Average Rail</div>
                <div className="text-lg font-semibold text-zinc-100 mt-0.5">
                  {effectiveVoltage.toFixed(1)} V
                </div>
              </div>
            </div>
          </div>

          {overcurrentTripped && (
            <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-rose-300 pb-2">
              <span className="inline-flex items-center gap-2 font-medium">
                <AlertTriangle className="h-4 w-4 text-rose-400" />
                Overcurrent Protection Tripped (&gt; 4.2 A). Reduce load or target before resetting.
              </span>
              <button
                type="button"
                onClick={() => {
                  setManualDuty(40);
                  setLoadTorqueNm(0.2);
                  integralRef.current = 0;
                  setOvercurrentTripped(false);
                  logEvent('INFO', 'MOTOR_DRIVER', 'Overcurrent latch reset by operator.');
                }}
                className="rounded-lg border border-rose-500/40 bg-rose-500/15 px-3 py-1.5 font-semibold text-rose-200 hover:bg-rose-500/25"
              >
                Reset Driver Latch
              </button>
            </div>
          )}

          {/* Inertial RPM Response Curve with PID Setpoint line */}
          <div className="rounded-lg border border-zinc-800/80 bg-[#121215] p-4 space-y-2">
            <div className="flex flex-wrap justify-between gap-2 text-xs text-zinc-400">
              <span>Inertial RPM Response</span>
              <div className="flex items-center gap-4 font-mono">
                <span className="text-emerald-300">— Actual RPM</span>
                {controlMode === 'closed_loop_pid' && (
                  <span className="text-amber-300">-- Setpoint ({targetRpm} RPM)</span>
                )}
              </div>
            </div>
            <svg viewBox="0 0 560 135" className="w-full h-36">
              <line x1="20" y1="70" x2="540" y2="70" stroke="#27272A" strokeDasharray="3 3" />
              {controlMode === 'closed_loop_pid' && (
                <line
                  x1="20"
                  y1={targetY}
                  x2="540"
                  y2={targetY}
                  stroke="#F59E0B"
                  strokeWidth="1.3"
                  strokeDasharray="5 4"
                />
              )}
              <text x="2" y="74" fill="#71717A" fontSize="10" fontFamily="monospace">
                0
              </text>
              {rpmPoints && (
                <polyline fill="none" stroke="#34D399" strokeWidth="2.4" points={rpmPoints} />
              )}
            </svg>
          </div>
        </div>

        {/* Right: Open-Loop / Closed-Loop PID & H-Bridge Controls */}
        <div className="lg:col-span-5 lg:border-l lg:border-zinc-800/90 lg:pl-8 space-y-6">
          <div className="space-y-2">
            <span className="text-xs font-medium text-zinc-300">Controller Architecture</span>
            <div className="grid grid-cols-2 gap-1 rounded-lg bg-[#121215] p-1 border border-zinc-800/80">
              <button
                type="button"
                onClick={() => setControlMode('open_loop')}
                className={`rounded-md py-2 text-xs font-medium transition-colors ${
                  controlMode === 'open_loop'
                    ? 'bg-zinc-800 text-zinc-100'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                Open-Loop PWM
              </button>
              <button
                type="button"
                onClick={() => {
                  integralRef.current = 0;
                  setControlMode('closed_loop_pid');
                }}
                className={`rounded-md py-2 text-xs font-medium transition-colors ${
                  controlMode === 'closed_loop_pid'
                    ? 'bg-zinc-800 text-zinc-100'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                Closed-Loop PID
              </button>
            </div>
          </div>

          {controlMode === 'open_loop' ? (
            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <label htmlFor="motor-duty" className="text-zinc-300">
                  Manual PWM Duty Cycle
                </label>
                <span className="font-mono tabular-nums text-zinc-100">{manualDuty}%</span>
              </div>
              <input
                id="motor-duty"
                type="range"
                min={0}
                max={100}
                step={5}
                value={manualDuty}
                onChange={(e) => setManualDuty(Number(e.target.value))}
                className="w-full accent-zinc-200"
              />
            </div>
          ) : (
            <div className="space-y-4">
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <label htmlFor="pid-target" className="text-zinc-300">
                    Target Speed Setpoint
                  </label>
                  <span className="font-mono tabular-nums text-amber-300">{targetRpm} RPM</span>
                </div>
                <input
                  id="pid-target"
                  type="range"
                  min={400}
                  max={2200}
                  step={100}
                  value={targetRpm}
                  onChange={(e) => setTargetRpm(Number(e.target.value))}
                  className="w-full accent-amber-400"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] font-mono">
                    <label htmlFor="pid-kp" className="text-zinc-400">
                      Kp
                    </label>
                    <span className="text-zinc-200">{kp.toFixed(3)}</span>
                  </div>
                  <input
                    id="pid-kp"
                    type="range"
                    min={0.01}
                    max={0.12}
                    step={0.005}
                    value={kp}
                    onChange={(e) => setKp(Number(e.target.value))}
                    className="w-full accent-zinc-200"
                  />
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] font-mono">
                    <label htmlFor="pid-ki" className="text-zinc-400">
                      Ki
                    </label>
                    <span className="text-zinc-200">{ki.toFixed(3)}</span>
                  </div>
                  <input
                    id="pid-ki"
                    type="range"
                    min={0}
                    max={0.05}
                    step={0.005}
                    value={ki}
                    onChange={(e) => setKi(Number(e.target.value))}
                    className="w-full accent-zinc-200"
                  />
                </div>
              </div>
            </div>
          )}

          <div className="space-y-2">
            <div className="flex justify-between text-xs">
              <label htmlFor="motor-load" className="text-zinc-300">
                Mechanical Load Torque
              </label>
              <span className="font-mono tabular-nums text-amber-300">
                {loadTorqueNm.toFixed(2)} N·m
              </span>
            </div>
            <input
              id="motor-load"
              type="range"
              min={0}
              max={1.2}
              step={0.05}
              value={loadTorqueNm}
              onChange={(e) => setLoadTorqueNm(Number(e.target.value))}
              className="w-full accent-amber-400"
            />
            <button
              type="button"
              onClick={() => setLoadTorqueNm((t) => (t >= 0.7 ? 0.2 : 0.8))}
              className="text-xs text-amber-300 hover:text-amber-200"
            >
              {loadTorqueNm >= 0.7 ? 'Remove Heavy Load' : 'Apply Load Disturbance (0.80 N·m)'}
            </button>
          </div>

          <div className="space-y-2">
            <span className="text-xs font-medium text-zinc-300">H-Bridge & Rail</span>
            <div className="grid grid-cols-4 gap-1 rounded-lg bg-[#121215] p-1 border border-zinc-800/80">
              {(
                [
                  { id: 'forward', label: 'Fwd' },
                  { id: 'reverse', label: 'Rev' },
                  { id: 'coast', label: 'Coast' },
                  { id: 'brake', label: 'Brake' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setBridgeMode(m.id)}
                  className={`rounded-md py-1.5 text-xs font-medium transition-colors ${
                    bridgeMode === m.id
                      ? 'bg-zinc-800 text-zinc-100'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-1 rounded-lg bg-[#121215] p-1 border border-zinc-800/80">
              {([12, 24] as const).map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setSupplyVoltage(v)}
                  className={`rounded-md py-1.5 text-xs font-mono transition-colors ${
                    supplyVoltage === v
                      ? 'bg-zinc-800 text-zinc-100'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {v} V DC
                </button>
              ))}
            </div>
          </div>

          <div className="border-t border-zinc-800/70 pt-4 space-y-1.5 text-xs text-zinc-400">
            <div className="flex items-center gap-2">
              <CheckCircle2
                className={`h-3.5 w-3.5 shrink-0 ${
                  completedExercises.includes('motor-ex-target')
                    ? 'text-emerald-400'
                    : 'text-zinc-600'
                }`}
              />
              <span>Hold Forward speed between 1,400 and 1,850 RPM</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2
                className={`h-3.5 w-3.5 shrink-0 ${
                  completedExercises.includes('motor-ex-direction')
                    ? 'text-emerald-400'
                    : 'text-zinc-600'
                }`}
              />
              <span>Reverse H-bridge polarity below -300 RPM</span>
            </div>
          </div>
        </div>
      </section>

      <ConceptQuiz title="Motor Control Knowledge Check" questions={MOTOR_QUIZ} />
    </div>
  );
};
