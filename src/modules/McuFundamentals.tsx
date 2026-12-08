import React, { useEffect, useState } from 'react';
import { CheckCircle2, Zap } from 'lucide-react';
import { ModuleHeader } from '../components/ModuleHeader';
import { ConceptQuiz } from '../components/ConceptQuiz';
import { useLab } from '../context/LabContext';
import { QuizQuestion } from '../types/lab';

type PeripheralTab = 'gpio' | 'bitwise' | 'pwm' | 'adc' | 'interrupts' | 'timers';

const MCU_QUIZ: QuizQuestion[] = [
  {
    id: 'mcu-q1',
    question:
      'With a 10-bit ADC (0–1023) and a 3.3V reference, what voltage does an ADC reading of 512 represent roughly?',
    options: ['1.65 V', '0.50 V', '3.30 V', '5.12 V'],
    correctIndex: 0,
    explanation: '512 is half of 1023, so the measured voltage is half of 3.3V, or ~1.65V.',
  },
  {
    id: 'mcu-q2',
    question:
      'Which C++ bitwise expression sets ONLY bit 3 of an 8-bit control register `CTRL_REG` to 1 without altering the other 7 bits?',
    options: [
      'CTRL_REG |= (1 << 3);',
      'CTRL_REG = 3;',
      'CTRL_REG &= (1 << 3);',
      'CTRL_REG = ~(1 << 3);',
    ],
    correctIndex: 0,
    explanation:
      'OR-ing (`|=`) with `(1 << 3)` leaves all existing 1 bits untouched and sets bit 3 to 1.',
  },
];

const REGISTER_BIT_LABELS = [
  { bit: 7, name: 'WDT_EN', role: 'Watchdog Enable' },
  { bit: 6, name: 'IRQ_EN', role: 'Global Interrupts' },
  { bit: 5, name: 'SLEEP', role: 'Low-Power Sleep' },
  { bit: 4, name: 'DMA_ON', role: 'Direct Mem Access' },
  { bit: 3, name: 'ADC_EN', role: 'ADC Power Rail' },
  { bit: 2, name: 'PWM_EN', role: 'Timer PWM Output' },
  { bit: 1, name: 'PULL_UP', role: 'PB1 Input Pull-Up' },
  { bit: 0, name: 'LED_OUT', role: 'PB0 Output Latch' },
];

export const McuFundamentals: React.FC = () => {
  const { learningLevel, completedExercises, markExerciseComplete, logEvent } = useLab();
  const [activeTab, setActiveTab] = useState<PeripheralTab>('gpio');

  const [gpioOutHigh, setGpioOutHigh] = useState<boolean>(true);
  const [pullUpEnabled, setPullUpEnabled] = useState<boolean>(true);
  const [buttonPressed, setButtonPressed] = useState<boolean>(false);

  const [regValue, setRegValue] = useState<number>(0x83);
  const [lastBitOp, setLastBitOp] = useState<string>('CTRL_REG = 0x83;');

  const [pwmDuty, setPwmDuty] = useState<number>(40);

  const [analogVoltage, setAnalogVoltage] = useState<number>(1.65);
  const [adcBits, setAdcBits] = useState<8 | 10 | 12>(10);

  const [irqMode, setIrqMode] = useState<'polling' | 'interrupt'>('interrupt');
  const [cpuBusyTaskMs, setCpuBusyTaskMs] = useState<number>(450);
  const [irqEvents, setIrqEvents] = useState<{ captured: number; missed: number; lastLog: string }>({
    captured: 0,
    missed: 0,
    lastLog: 'Press "Trigger 50ms Pulse" to compare polling vs interrupt reaction.',
  });

  const [timerPrescaler, setTimerPrescaler] = useState<number>(16000);
  const [timerArr, setTimerArr] = useState<number>(1000);
  const [timerCount, setTimerCount] = useState<number>(0);
  const [wdtEnabled, setWdtEnabled] = useState<boolean>(true);
  const [wdtCountdown, setWdtCountdown] = useState<number>(100);
  const [cpuFrozen, setCpuFrozen] = useState<boolean>(false);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setTimerCount((prev) => (prev + Math.max(10, Math.round(timerArr / 12))) % timerArr);

      if (wdtEnabled) {
        setWdtCountdown((prev) => {
          if (!cpuFrozen) return 100;
          const next = prev - 14;
          if (next <= 0) {
            setCpuFrozen(false);
            logEvent('WARN', 'WATCHDOG', 'Hardware WDT expired during CPU hang -> Auto-reset recovered MCU.');
            return 100;
          }
          return next;
        });
      }
    }, 150);
    return () => window.clearInterval(interval);
  }, [timerArr, wdtEnabled, cpuFrozen, logEvent]);

  const maxAdcCount = Math.pow(2, adcBits) - 1;
  const adcCount = Math.round((analogVoltage / 3.3) * maxAdcCount);
  const quantizedVoltage = (adcCount / maxAdcCount) * 3.3;

  const sysClockHz = 16_000_000;
  const tickFreqHz = sysClockHz / timerPrescaler;
  const overflowPeriodMs = (timerArr / tickFreqHz) * 1000;

  const inputPinVoltage = buttonPressed ? 0 : pullUpEnabled ? 3.3 : 0.0;
  const inputLogicLevel = buttonPressed ? 'LOW (0)' : pullUpEnabled ? 'HIGH (1)' : 'FLOATING';

  const toggleRegisterBit = (bit: number) => {
    const isCurrentlySet = ((regValue >> bit) & 1) === 1;
    const next = regValue ^ (1 << bit);
    setRegValue(next);
    setLastBitOp(
      isCurrentlySet
        ? `CTRL_REG &= ~(1 << ${bit}); // Clear bit ${bit}`
        : `CTRL_REG |= (1 << ${bit});  // Set bit ${bit}`
    );
    markExerciseComplete('mcu-ex-gpio');
  };

  const triggerPulse = () => {
    if (irqMode === 'interrupt') {
      setIrqEvents((prev) => ({
        captured: prev.captured + 1,
        missed: prev.missed,
        lastLog: 'IRQ preempted main loop in 2 µs -> ISR captured the pulse.',
      }));
      logEvent('INFO', 'MCU_IRQ', 'External IRQ0 handled pulse in 2 µs.');
      markExerciseComplete('mcu-ex-irq');
    } else {
      const missed = cpuBusyTaskMs > 120;
      setIrqEvents((prev) => ({
        captured: missed ? prev.captured : prev.captured + 1,
        missed: missed ? prev.missed + 1 : prev.missed,
        lastLog: missed
          ? `Missed! CPU was blocked for ${cpuBusyTaskMs}ms during the 50ms pulse.`
          : 'CPU happened to poll during the 50ms window -> Captured.',
      }));
      if (missed) {
        logEvent('WARN', 'MCU_POLL', `Polling missed 50ms pulse (${cpuBusyTaskMs}ms delay).`);
      }
    }
  };

  const handleToggleGpio = () => {
    setGpioOutHigh((v) => !v);
    markExerciseComplete('mcu-ex-gpio');
  };

  const handleAdcSlide = (val: number) => {
    setAnalogVoltage(val);
    markExerciseComplete('mcu-ex-adc');
  };

  const conceptCopy: Record<
    PeripheralTab,
    { title: string; beginner: string; intermediate: string }
  > = {
    gpio: {
      title: 'GPIO (General-Purpose Input/Output)',
      beginner:
        'GPIO pins act like programmable switches. Set as OUTPUT, a pin drives 3.3V (HIGH) or 0V (LOW) to light an LED. Set as INPUT, it detects whether a button connects it to ground.',
      intermediate:
        'Floating inputs pick up electromagnetic noise. An internal pull-up resistor ties the pin to 3.3V until a switch pulls it to GND. Output pins toggle directly via port bitmasks (PORTB |= (1 << 0)).',
    },
    bitwise: {
      title: 'Bitwise Operations & Hardware Registers',
      beginner:
        'Inside a microcontroller, 8 separate hardware switches are often packed into a single 8-bit byte called a register. Bitwise operators let you flip one bit ON (`|=`) or OFF (`&= ~`) without disturbing the other 7 bits.',
      intermediate:
        'Memory-mapped peripheral registers require atomic read-modify-write masks: `(1 << n)` builds a bitmask, `|=` sets a flag, `&= ~(1 << n)` clears it, and `(REG >> n) & 1` reads an individual status bit.',
    },
    pwm: {
      title: 'PWM & Timer Compare Match',
      beginner:
        'Digital pins only output ON or OFF—not smooth voltages. PWM switches the LED pin rapidly so the percentage of ON time (Duty Cycle) dims or brightens the LED smoothly.',
      intermediate:
        'A hardware timer compares its free-running counter against a Compare Register (CCR) to set pulse width. Average voltage equals Vcc × (Duty / 100).',
    },
    adc: {
      title: 'ADC (Analog-to-Digital Converter)',
      beginner:
        'Temperature thermistors and potentiometers output continuous voltages between 0V and 3.3V. An ADC measures that voltage and turns it into a whole number your C++ code can read.',
      intermediate:
        'Bit resolution sets step size: 8-bit divides 3.3V into 256 steps (~12.9 mV), whereas 12-bit provides 4,096 steps (~0.8 mV), reducing quantization error.',
    },
    interrupts: {
      title: 'Interrupts (IRQ) vs Polling',
      beginner:
        'Polling repeatedly asks "Has the button changed?" in a loop. An Interrupt acts like a doorbell—the hardware immediately pauses the main loop to run a quick Interrupt Service Routine (ISR).',
      intermediate:
        'Keep ISRs tiny and non-blocking: latch a `volatile` flag or push to a ring buffer, then process the event inside the main loop so other hardware interrupts are never starved.',
    },
    timers: {
      title: 'Hardware Timers & Watchdog Recovery',
      beginner:
        'A hardware timer counts clock ticks independently of your C++ loop. A Watchdog Timer (WDT) acts as a safety backup: if your code ever freezes, the Watchdog automatically resets the chip.',
      intermediate:
        'Prescalers divide the 16 MHz system clock down to human-scale ticks before counting up to ARR. Independent Watchdogs (IWDG) run on a separate oscillator for fault recovery.',
    },
  };

  return (
    <div className="space-y-12">
      <ModuleHeader
        moduleId="mcu-fundamentals"
        subtitle="Explore GPIO pins, bitwise hardware registers, PWM dimming, ADC sampling, interrupts, timers, and watchdog recovery."
      />

      <nav aria-label="Microcontroller Peripherals" className="flex flex-wrap gap-6 border-b border-zinc-800/90 pb-3">
        {(
          [
            { id: 'gpio', label: '01. GPIO' },
            { id: 'bitwise', label: '02. Bitwise Registers' },
            { id: 'pwm', label: '03. PWM' },
            { id: 'adc', label: '04. ADC' },
            { id: 'interrupts', label: '05. Interrupts' },
            { id: 'timers', label: '06. Timers & Watchdog' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`border-b-2 pb-2 text-xs sm:text-sm font-medium whitespace-nowrap transition-colors -mb-[13px] ${
              activeTab === tab.id
                ? 'border-zinc-100 text-zinc-100'
                : 'border-transparent text-zinc-400 hover:text-zinc-200'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </nav>

      <section className="space-y-3 max-w-3xl">
        <h2 className="text-xl font-semibold text-zinc-100">
          {conceptCopy[activeTab].title}
        </h2>
        <p className="text-sm sm:text-base text-zinc-300 leading-relaxed">
          {learningLevel === 'beginner'
            ? conceptCopy[activeTab].beginner
            : conceptCopy[activeTab].intermediate}
        </p>
      </section>

      <section className="border-t border-zinc-800/90 pt-10 grid gap-10 lg:grid-cols-12 items-start">
        <div className="lg:col-span-7 space-y-3">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span className="font-medium text-zinc-200">Pinout & Signal Flow</span>
            <span className="font-mono">3.3V Logic MCU · 16 MHz</span>
          </div>

          <div className="rounded-md bg-[#121215] p-4">
            <svg viewBox="0 0 640 270" className="w-full h-auto" role="img" aria-label="Microcontroller diagram">
              <defs>
                <pattern id="mcuGrid" width="24" height="24" patternUnits="userSpaceOnUse">
                  <path d="M 24 0 L 0 0 0 24" fill="none" stroke="#1E1E22" strokeWidth="0.6" />
                </pattern>
              </defs>
              <rect width="640" height="270" fill="url(#mcuGrid)" rx="6" />

              <rect
                x="210"
                y="35"
                width="200"
                height="200"
                rx="6"
                fill="#16161A"
                stroke="#3F3F46"
                strokeWidth="1.5"
              />
              <circle cx="228" cy="53" r="4.5" fill="#3F3F46" />
              <text x="310" y="120" textAnchor="middle" fill="#F4F4F5" fontSize="14" fontWeight="600">
                MCU CORE
              </text>
              <text x="310" y="140" textAnchor="middle" fill={cpuFrozen ? '#F87171' : '#A1A1AA'} fontSize="11" fontFamily="monospace">
                {cpuFrozen ? 'LOOP FROZEN' : `REG 0x${regValue.toString(16).toUpperCase().padStart(2, '0')}`}
              </text>

              {/* PB0 -> LED */}
              <line
                x1="100"
                y1="75"
                x2="210"
                y2="75"
                stroke={activeTab === 'gpio' && gpioOutHigh ? '#34D399' : activeTab === 'pwm' ? '#F59E0B' : '#52525B'}
                strokeWidth={activeTab === 'gpio' || activeTab === 'pwm' ? '2.5' : '1.5'}
              />
              <rect x="195" y="67" width="15" height="16" fill="#3F3F46" rx="2" />
              <text x="220" y="79" fill="#D4D4D8" fontSize="11" fontFamily="monospace">
                PB0 / PWM
              </text>
              <circle
                cx="78"
                cy="75"
                r="15"
                fill={
                  activeTab === 'pwm'
                    ? `rgba(245, 158, 11, ${0.15 + (pwmDuty / 100) * 0.85})`
                    : gpioOutHigh
                    ? 'rgba(52, 211, 153, 0.85)'
                    : '#27272A'
                }
                stroke={
                  activeTab === 'pwm'
                    ? '#F59E0B'
                    : gpioOutHigh
                    ? '#34D399'
                    : '#52525B'
                }
                strokeWidth="2"
              />
              <text x="78" y="106" textAnchor="middle" fill="#A1A1AA" fontSize="11">
                LED {activeTab === 'pwm' ? `${pwmDuty}%` : gpioOutHigh ? 'ON' : 'OFF'}
              </text>

              {/* PA0 <- Analog Sensor */}
              <line
                x1="100"
                y1="195"
                x2="210"
                y2="195"
                stroke={activeTab === 'adc' ? '#F59E0B' : '#52525B'}
                strokeWidth={activeTab === 'adc' ? '2.5' : '1.5'}
              />
              <rect x="195" y="187" width="15" height="16" fill="#3F3F46" rx="2" />
              <text x="220" y="199" fill="#D4D4D8" fontSize="11" fontFamily="monospace">
                PA0 / ADC
              </text>
              <rect x="40" y="175" width="60" height="40" rx="5" fill="#18181B" stroke="#3F3F46" />
              <text x="70" y="199" textAnchor="middle" fill="#FBBF24" fontSize="11" fontFamily="monospace">
                {analogVoltage.toFixed(2)}V
              </text>
              <text x="70" y="230" textAnchor="middle" fill="#A1A1AA" fontSize="11">
                Analog Sensor
              </text>

              {/* PB1 <- Button */}
              <line
                x1="410"
                y1="75"
                x2="525"
                y2="75"
                stroke={
                  activeTab === 'interrupts' || (activeTab === 'gpio' && buttonPressed)
                    ? '#F4F4F5'
                    : '#52525B'
                }
                strokeWidth={activeTab === 'interrupts' ? '2.5' : '1.5'}
              />
              <rect x="410" y="67" width="15" height="16" fill="#3F3F46" rx="2" />
              <text x="400" y="79" textAnchor="end" fill="#D4D4D8" fontSize="11" fontFamily="monospace">
                PB1 / IRQ0
              </text>
              <rect
                x="525"
                y="57"
                width="74"
                height="36"
                rx="5"
                fill={buttonPressed ? '#3F3F46' : '#18181B'}
                stroke="#52525B"
              />
              <text x="562" y="79" textAnchor="middle" fill="#F4F4F5" fontSize="11">
                {buttonPressed ? 'PRESSED' : 'BUTTON'}
              </text>
              <text x="562" y="109" textAnchor="middle" fill="#A1A1AA" fontSize="11">
                {pullUpEnabled ? 'Pull-Up ON' : 'No Pull-Up'}
              </text>

              {/* TIM1 */}
              <rect x="410" y="187" width="15" height="16" fill="#3F3F46" rx="2" />
              <line
                x1="410"
                y1="195"
                x2="525"
                y2="195"
                stroke={activeTab === 'timers' ? '#F59E0B' : '#52525B'}
                strokeWidth={activeTab === 'timers' ? '2.5' : '1.5'}
              />
              <text x="400" y="199" textAnchor="end" fill="#D4D4D8" fontSize="11" fontFamily="monospace">
                TIM1 / WDT
              </text>
              <rect x="525" y="175" width="74" height="40" rx="5" fill="#18181B" stroke="#3F3F46" />
              <text x="562" y="199" textAnchor="middle" fill="#F4F4F5" fontSize="11" fontFamily="monospace">
                {timerCount}
              </text>
              <text x="562" y="230" textAnchor="middle" fill="#A1A1AA" fontSize="11">
                Timer Tick
              </text>
            </svg>
          </div>
        </div>

        <div className="lg:col-span-5 lg:border-l lg:border-zinc-800/90 lg:pl-8 space-y-6">
          {activeTab === 'gpio' && (
            <div className="space-y-6">
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-zinc-200">PB0 Output (LED)</span>
                  <span className="font-mono text-emerald-400">
                    {gpioOutHigh ? 'HIGH · 3.3V' : 'LOW · 0.0V'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleToggleGpio}
                  className="w-full rounded-md bg-zinc-100 px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-white"
                >
                  Toggle PB0 ({gpioOutHigh ? 'Set LOW' : 'Set HIGH'})
                </button>
                <div className="font-mono text-xs text-zinc-500">
                  {gpioOutHigh ? 'PORTB |= (1 << 0);' : 'PORTB &= ~(1 << 0);'}
                </div>
              </div>

              <div className="border-t border-zinc-800/80 pt-5 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-zinc-200">PB1 Input (Button)</span>
                  <span className="font-mono text-zinc-200">
                    {inputLogicLevel} · {inputPinVoltage.toFixed(1)}V
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setButtonPressed((b) => !b)}
                    className={`rounded-md px-3 py-2 text-xs font-medium transition-colors ${
                      buttonPressed
                        ? 'bg-zinc-200 text-zinc-950'
                        : 'bg-zinc-900 text-zinc-300 hover:bg-zinc-800'
                    }`}
                  >
                    {buttonPressed ? 'Release Button' : 'Press Button'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setPullUpEnabled((p) => !p)}
                    className={`rounded-md px-3 py-2 text-xs font-medium transition-colors ${
                      pullUpEnabled
                        ? 'bg-emerald-500/15 text-emerald-300'
                        : 'bg-amber-500/15 text-amber-300'
                    }`}
                  >
                    Pull-Up: {pullUpEnabled ? 'ON' : 'OFF'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'bitwise' && (
            <div className="space-y-5">
              <div className="flex items-baseline justify-between font-mono tabular-nums">
                <div>
                  <div className="font-sans text-xs text-zinc-400">CTRL_REG (8-bit)</div>
                  <div className="text-xl font-semibold text-zinc-100 mt-0.5">
                    0b{regValue.toString(2).padStart(8, '0')}
                  </div>
                </div>
                <div className="text-right text-xs">
                  <div className="text-amber-300">
                    0x{regValue.toString(16).toUpperCase().padStart(2, '0')}
                  </div>
                  <div className="text-zinc-500">dec {regValue}</div>
                </div>
              </div>

              <div className="grid grid-cols-4 gap-2">
                {REGISTER_BIT_LABELS.map((b) => {
                  const isSet = ((regValue >> b.bit) & 1) === 1;
                  return (
                    <button
                      key={b.bit}
                      type="button"
                      onClick={() => toggleRegisterBit(b.bit)}
                      title={b.role}
                      className={`rounded-md p-2 text-center font-mono transition-colors ${
                        isSet
                          ? 'bg-zinc-200 text-zinc-950'
                          : 'bg-zinc-900 text-zinc-500 hover:text-zinc-300'
                      }`}
                    >
                      <div className="text-[10px]">Bit {b.bit}</div>
                      <div className="text-sm font-semibold my-0.5">{isSet ? '1' : '0'}</div>
                      <div className="text-[10px] truncate">{b.name}</div>
                    </button>
                  );
                })}
              </div>

              <div className="rounded-md bg-[#121215] px-3 py-2.5 font-mono text-xs text-emerald-300">
                {lastBitOp}
              </div>
            </div>
          )}

          {activeTab === 'pwm' && (
            <div className="space-y-5">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <label htmlFor="mcu-pwm-slider" className="text-zinc-300">
                    LED Dimming Duty Cycle
                  </label>
                  <span className="font-mono tabular-nums text-amber-300">{pwmDuty}%</span>
                </div>
                <input
                  id="mcu-pwm-slider"
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={pwmDuty}
                  onChange={(e) => setPwmDuty(Number(e.target.value))}
                  className="w-full accent-amber-400"
                />
              </div>

              <div className="rounded-md bg-[#121215] p-3">
                <svg viewBox="0 0 300 72" className="w-full h-18">
                  {[0, 100, 200].map((offset) => (
                    <path
                      key={offset}
                      d={`M ${offset} 56 L ${offset} 16 L ${offset + pwmDuty} 16 L ${
                        offset + pwmDuty
                      } 56 L ${offset + 100} 56`}
                      fill="none"
                      stroke="#F59E0B"
                      strokeWidth="2.2"
                    />
                  ))}
                </svg>
              </div>

              <div className="grid grid-cols-2 gap-6 pt-2 font-mono tabular-nums">
                <div>
                  <div className="text-xs text-zinc-500">Average Voltage</div>
                  <div className="text-xl font-semibold text-zinc-100 mt-0.5">
                    {((3.3 * pwmDuty) / 100).toFixed(2)} V
                  </div>
                </div>
                <div>
                  <div className="text-xs text-zinc-500">Timer CCR</div>
                  <div className="text-xl font-semibold text-zinc-100 mt-0.5">
                    {Math.round((255 * pwmDuty) / 100)} / 255
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'adc' && (
            <div className="space-y-5">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <label htmlFor="mcu-adc-slider" className="text-zinc-300">
                    Analog Voltage (PA0)
                  </label>
                  <span className="font-mono tabular-nums text-amber-300">
                    {analogVoltage.toFixed(2)} V
                  </span>
                </div>
                <input
                  id="mcu-adc-slider"
                  type="range"
                  min={0}
                  max={3.3}
                  step={0.05}
                  value={analogVoltage}
                  onChange={(e) => handleAdcSlide(Number(e.target.value))}
                  className="w-full accent-amber-400"
                />
              </div>

              <div className="space-y-2">
                <span className="text-xs text-zinc-400">ADC Resolution</span>
                <div className="grid grid-cols-3 gap-1 rounded-md bg-zinc-900 p-1">
                  {([8, 10, 12] as const).map((bits) => (
                    <button
                      key={bits}
                      type="button"
                      onClick={() => setAdcBits(bits)}
                      className={`rounded py-1.5 text-xs font-mono transition-colors ${
                        adcBits === bits
                          ? 'bg-zinc-800 text-zinc-100'
                          : 'text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      {bits}-bit
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2 border-t border-zinc-800/80 pt-4 font-mono text-xs tabular-nums">
                <div className="flex justify-between">
                  <span className="text-zinc-500">Digital Count</span>
                  <span className="text-zinc-100 font-semibold">
                    {adcCount} / {maxAdcCount}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-500">Binary</span>
                  <span className="text-amber-300">
                    0b{adcCount.toString(2).padStart(adcBits, '0')}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-500">Quantized Voltage</span>
                  <span className="text-emerald-300">{quantizedVoltage.toFixed(4)} V</span>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'interrupts' && (
            <div className="space-y-5">
              <div className="grid grid-cols-2 gap-1 rounded-md bg-zinc-900 p-1">
                <button
                  type="button"
                  onClick={() => setIrqMode('polling')}
                  className={`rounded py-2 text-xs font-medium transition-colors ${
                    irqMode === 'polling'
                      ? 'bg-zinc-800 text-amber-300'
                      : 'text-zinc-400'
                  }`}
                >
                  Polling Mode
                </button>
                <button
                  type="button"
                  onClick={() => setIrqMode('interrupt')}
                  className={`rounded py-2 text-xs font-medium transition-colors ${
                    irqMode === 'interrupt'
                      ? 'bg-zinc-800 text-zinc-100'
                      : 'text-zinc-400'
                  }`}
                >
                  Interrupt Mode (IRQ)
                </button>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between text-xs">
                  <label htmlFor="cpu-busy-slider" className="text-zinc-300">
                    Main Loop Blocking Work
                  </label>
                  <span className="font-mono tabular-nums text-zinc-200">
                    {cpuBusyTaskMs} ms
                  </span>
                </div>
                <input
                  id="cpu-busy-slider"
                  type="range"
                  min={20}
                  max={800}
                  step={20}
                  value={cpuBusyTaskMs}
                  onChange={(e) => setCpuBusyTaskMs(Number(e.target.value))}
                  className="w-full accent-zinc-200"
                />
              </div>

              <button
                type="button"
                onClick={triggerPulse}
                className="w-full inline-flex items-center justify-center gap-2 rounded-md bg-zinc-100 px-4 py-2.5 text-xs font-semibold text-zinc-950 hover:bg-white"
              >
                <Zap className="h-4 w-4" />
                <span>Trigger 50ms Button Pulse</span>
              </button>

              <div className="space-y-2 border-t border-zinc-800/80 pt-3 text-xs">
                <div className="flex justify-between font-mono tabular-nums">
                  <span className="text-emerald-400">Captured: {irqEvents.captured}</span>
                  <span className="text-rose-400">Missed: {irqEvents.missed}</span>
                </div>
                <p className="text-zinc-300 leading-relaxed">{irqEvents.lastLog}</p>
              </div>
            </div>
          )}

          {activeTab === 'timers' && (
            <div className="space-y-5">
              <div className="space-y-1.5">
                <label htmlFor="prescaler-select" className="block text-xs text-zinc-300">
                  Clock Prescaler (16 MHz Input)
                </label>
                <select
                  id="prescaler-select"
                  value={timerPrescaler}
                  onChange={(e) => setTimerPrescaler(Number(e.target.value))}
                  className="w-full rounded-md border border-zinc-800 bg-[#121215] px-3 py-2 text-xs font-mono text-zinc-200"
                >
                  <option value={1600}>÷ 1,600 (10 kHz tick)</option>
                  <option value={16000}>÷ 16,000 (1 kHz / 1 ms tick)</option>
                  <option value={32000}>÷ 32,000 (500 Hz tick)</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <label htmlFor="arr-slider" className="text-zinc-300">
                    Auto-Reload Target (ARR)
                  </label>
                  <span className="font-mono tabular-nums text-zinc-200">{timerArr} ticks</span>
                </div>
                <input
                  id="arr-slider"
                  type="range"
                  min={100}
                  max={2000}
                  step={100}
                  value={timerArr}
                  onChange={(e) => setTimerArr(Number(e.target.value))}
                  className="w-full accent-zinc-200"
                />
              </div>

              <div className="space-y-1.5 font-mono text-xs tabular-nums">
                <div className="flex justify-between">
                  <span className="text-zinc-500">Tick Frequency</span>
                  <span className="text-zinc-200">{tickFreqHz.toLocaleString()} Hz</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-500">Interrupt Period</span>
                  <span className="text-emerald-300">{overflowPeriodMs.toFixed(1)} ms</span>
                </div>
              </div>

              <div className="border-t border-zinc-800/80 pt-4 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-zinc-200">Watchdog Timer (WDT)</span>
                  <button
                    type="button"
                    onClick={() => setWdtEnabled((w) => !w)}
                    className={`font-mono text-xs ${
                      wdtEnabled ? 'text-emerald-400' : 'text-zinc-500'
                    }`}
                  >
                    {wdtEnabled ? 'ENABLED' : 'DISABLED'}
                  </button>
                </div>

                <div className="h-1.5 w-full rounded-full bg-zinc-800 overflow-hidden">
                  <div
                    className={`h-full transition-all duration-150 ${
                      cpuFrozen ? 'bg-amber-400' : 'bg-emerald-400'
                    }`}
                    style={{ width: `${wdtCountdown}%` }}
                  />
                </div>

                <button
                  type="button"
                  onClick={() => setCpuFrozen((f) => !f)}
                  className="w-full rounded-md bg-zinc-900 px-3 py-2 text-xs font-medium text-zinc-200 hover:bg-zinc-800"
                >
                  {cpuFrozen ? 'Unfreeze CPU Loop Manually' : 'Simulate Infinite Loop Hang'}
                </button>
              </div>
            </div>
          )}

          <div className="border-t border-zinc-800/80 pt-4 space-y-1.5 text-xs text-zinc-400">
            <div className="flex items-center gap-2">
              <CheckCircle2
                className={`h-3.5 w-3.5 ${
                  completedExercises.includes('mcu-ex-gpio')
                    ? 'text-emerald-400'
                    : 'text-zinc-600'
                }`}
              />
              <span>Toggle GPIO PB0 or flip a register bit</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2
                className={`h-3.5 w-3.5 ${
                  completedExercises.includes('mcu-ex-adc')
                    ? 'text-emerald-400'
                    : 'text-zinc-600'
                }`}
              />
              <span>Sample analog voltage with ADC</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2
                className={`h-3.5 w-3.5 ${
                  completedExercises.includes('mcu-ex-irq')
                    ? 'text-emerald-400'
                    : 'text-zinc-600'
                }`}
              />
              <span>Capture pulse using Interrupt (IRQ)</span>
            </div>
          </div>
        </div>
      </section>

      <ConceptQuiz title="Microcontroller Fundamentals Check" questions={MCU_QUIZ} />
    </div>
  );
};
