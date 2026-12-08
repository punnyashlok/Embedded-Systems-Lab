import React, { useState } from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';
import { ModuleHeader } from '../components/ModuleHeader';
import { ConceptQuiz } from '../components/ConceptQuiz';
import { useLab } from '../context/LabContext';
import { QuizQuestion } from '../types/lab';

type ProtocolId = 'uart' | 'i2c' | 'spi';

const PROTOCOL_QUIZ: QuizQuestion[] = [
  {
    id: 'proto-q1',
    question: 'Which serial protocol uses no separate clock wire and requires both sides to agree on a baud rate?',
    options: ['UART', 'I2C', 'SPI', 'I2S'],
    correctIndex: 0,
    explanation:
      'UART is asynchronous: TX and RX share no clock wire, so both devices must match baud rates (e.g., 115200 bps).',
  },
  {
    id: 'proto-q2',
    question: 'In I2C communication, what does an ACK bit (SDA pulled LOW on the 9th clock) signify?',
    options: [
      'The addressed peripheral received the byte and is ready',
      'The bus experienced a fatal framing collision',
      'The master is switching to full-duplex SPI mode',
      'The supply voltage dropped below 1.8V',
    ],
    correctIndex: 0,
    explanation:
      'After 8 bits on I2C, the receiver pulls SDA LOW during clock 9 to acknowledge receipt (ACK).',
  },
];

export const ProtocolLab: React.FC = () => {
  const { learningLevel, completedExercises, markExerciseComplete, logEvent } = useLab();
  const [protocol, setProtocol] = useState<ProtocolId>('uart');

  const [uartByte, setUartByte] = useState<number>(0x41);
  const [txBaud, setTxBaud] = useState<number>(9600);
  const [rxBaud, setRxBaud] = useState<number>(115200);

  const [i2cTargetAddr, setI2cTargetAddr] = useState<number>(0x50);
  const [i2cReadMode, setI2cReadMode] = useState<boolean>(true);

  const [spiCsSelected, setSpiCsSelected] = useState<'none' | 'cs0' | 'cs1'>('none');
  const [spiMosiByte, setSpiMosiByte] = useState<number>(0x9f);

  const uartMatch = txBaud === rxBaud;
  const uartBits = Array.from({ length: 8 }, (_, i) => (uartByte >> i) & 1);

  const i2cKnownDevice =
    i2cTargetAddr === 0x48
      ? { name: 'TMP102 Temp Sensor', data: 0x19, desc: '25°C (0x19)' }
      : i2cTargetAddr === 0x3c
      ? { name: 'SSD1306 Display', data: 0x06, desc: 'Ready (0x06)' }
      : null;

  const spiSlaveResp =
    spiCsSelected === 'cs0'
      ? { device: 'SPI Flash Memory', miso: 0x24 }
      : spiCsSelected === 'cs1'
      ? { device: 'SPI Accelerometer', miso: 0x6a }
      : null;

  const handleUartVerify = () => {
    if (uartMatch) {
      markExerciseComplete('proto-ex-uart');
    } else {
      logEvent('ERROR', 'UART', `Framing error: TX ${txBaud} bps != RX ${rxBaud} bps.`);
    }
  };

  const handleI2cVerify = () => {
    if (i2cTargetAddr === 0x48) {
      markExerciseComplete('proto-ex-i2c');
    }
  };

  const handleSpiVerify = () => {
    if (spiCsSelected === 'cs1') {
      markExerciseComplete('proto-ex-spi');
    }
  };

  const infoMap: Record<
    ProtocolId,
    { title: string; wires: string; speed: string; beginner: string; intermediate: string }
  > = {
    uart: {
      title: 'UART (Universal Asynchronous Receiver-Transmitter)',
      wires: 'TX → RX, RX ← TX, GND',
      speed: '9,600 – 921,600 bps',
      beginner:
        'UART sends bytes one bit at a time over two wires without a clock line. A LOW Start bit marks the beginning of each byte, and a HIGH Stop bit marks the end.',
      intermediate:
        'Without a shared clock, TX and RX clocks must stay within ~2% of the configured baud rate. Even small clock drift or mismatched baud settings causes framing errors and garbled bytes.',
    },
    i2c: {
      title: 'I2C (Inter-Integrated Circuit)',
      wires: 'SDA (Data) + SCL (Clock)',
      speed: '100 kHz / 400 kHz',
      beginner:
        'I2C lets one microcontroller talk to many sensors using just two shared wires. Each sensor has a unique 7-bit address and replies with an ACK pulse when called.',
      intermediate:
        'Both lines are open-drain with external pull-up resistors. Every byte ends on clock 9 with SDA pulled LOW (ACK) by the receiver or left HIGH (NACK) if absent.',
    },
    spi: {
      title: 'SPI (Serial Peripheral Interface)',
      wires: 'SCK, MOSI, MISO, CS',
      speed: '1 MHz – 50+ MHz (Full-Duplex)',
      beginner:
        'SPI transfers data in both directions simultaneously at high speed. Pulling a device’s Chip Select (CS) wire LOW activates it for communication.',
      intermediate:
        'SPI mode (CPOL/CPHA) defines clock idle polarity and sampling edge. While MOSI shifts command bits out, MISO simultaneously shifts peripheral register bits back in.',
    },
  };

  return (
    <div className="space-y-12">
      <ModuleHeader
        moduleId="protocol-lab"
        subtitle="Inspect UART, I2C, and SPI timing bit-by-bit and solve simulated serial communication faults."
      />

      <nav aria-label="Serial Protocols" className="flex flex-wrap gap-6 border-b border-zinc-800/90 pb-3">
        {(['uart', 'i2c', 'spi'] as const).map((id) => {
          const isDone = completedExercises.includes(`proto-ex-${id}`);
          return (
            <button
              key={id}
              type="button"
              onClick={() => setProtocol(id)}
              className={`inline-flex items-center gap-2 border-b-2 pb-2 text-xs sm:text-sm font-semibold uppercase tracking-wide whitespace-nowrap transition-colors -mb-[13px] ${
                protocol === id
                  ? 'border-zinc-100 text-zinc-100'
                  : 'border-transparent text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <span>{id}</span>
              {isDone && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />}
            </button>
          );
        })}
      </nav>

      <section className="space-y-3 max-w-3xl">
        <div className="text-xs text-zinc-500">
          {infoMap[protocol].wires} · <span className="font-mono">{infoMap[protocol].speed}</span>
        </div>
        <h2 className="text-xl font-semibold text-zinc-100">{infoMap[protocol].title}</h2>
        <p className="text-sm sm:text-base text-zinc-300 leading-relaxed">
          {learningLevel === 'beginner'
            ? infoMap[protocol].beginner
            : infoMap[protocol].intermediate}
        </p>
      </section>

      {protocol === 'uart' && (
        <section className="border-t border-zinc-800/90 pt-10 grid gap-10 lg:grid-cols-12 items-start">
          <div className="lg:col-span-7 space-y-4">
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span className="font-medium text-zinc-200">UART 8N1 Frame Waveform</span>
              <span className="font-mono">
                0x{uartByte.toString(16).toUpperCase().padStart(2, '0')} (&apos;{String.fromCharCode(uartByte)}&apos;)
              </span>
            </div>

            <div className="rounded-md bg-[#121215] p-4 overflow-x-auto">
              <svg viewBox="0 0 600 130" className="w-full min-w-[480px] h-auto">
                {['IDLE', 'START', 'B0', 'B1', 'B2', 'B3', 'B4', 'B5', 'B6', 'B7', 'STOP'].map(
                  (label, idx) => {
                    const x = 20 + idx * 50;
                    const bitVal =
                      idx === 0 ? 1 : idx === 1 ? 0 : idx === 10 ? 1 : uartBits[idx - 2];
                    const nextVal =
                      idx === 10 ? 1 : idx === 0 ? 0 : idx === 9 ? 1 : uartBits[idx - 1];
                    const y = bitVal === 1 ? 30 : 80;
                    const nextY = nextVal === 1 ? 30 : 80;

                    return (
                      <g key={label}>
                        <line x1={x} y1={20} x2={x} y2={95} stroke="#27272A" strokeDasharray="3 3" />
                        <text
                          x={x + 25}
                          y={114}
                          textAnchor="middle"
                          fill={idx === 1 ? '#F59E0B' : idx === 10 ? '#34D399' : '#A1A1AA'}
                          fontSize="10"
                          fontFamily="monospace"
                        >
                          {label}
                        </text>
                        <line
                          x1={x}
                          y1={y}
                          x2={x + 50}
                          y2={y}
                          stroke={idx === 1 ? '#F59E0B' : idx === 10 ? '#34D399' : '#E4E4E7'}
                          strokeWidth="2.4"
                        />
                        {idx < 10 && y !== nextY && (
                          <line x1={x + 50} y1={y} x2={x + 50} y2={nextY} stroke="#E4E4E7" strokeWidth="2.4" />
                        )}
                        <text x={x + 25} y={y - 6} textAnchor="middle" fill="#F4F4F5" fontSize="10" fontFamily="monospace">
                          {bitVal}
                        </text>
                      </g>
                    );
                  }
                )}
              </svg>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
              <div className="font-mono text-xs sm:text-sm">
                {uartMatch ? (
                  <span className="text-emerald-400">
                    Decoded &apos;{String.fromCharCode(uartByte)}&apos; — Clean Link
                  </span>
                ) : (
                  <span className="text-rose-400">
                    Framing Error: Baud Rate Mismatch
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={handleUartVerify}
                disabled={!uartMatch}
                className="rounded-md bg-zinc-100 px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-white disabled:opacity-40"
              >
                {uartMatch ? 'Verify Clean Link' : 'Match Baud Rates'}
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 lg:border-l lg:border-zinc-800/90 lg:pl-8 space-y-5">
            <div className="space-y-1">
              <h3 className="text-base font-semibold text-zinc-100">
                Fix Baud Mismatch
              </h3>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Align TX and RX baud rates so the receiver samples every bit cleanly.
              </p>
            </div>

            <div className="space-y-3">
              <div>
                <label htmlFor="uart-char" className="block text-xs text-zinc-400 mb-1">
                  Character Byte
                </label>
                <select
                  id="uart-char"
                  value={uartByte}
                  onChange={(e) => setUartByte(Number(e.target.value))}
                  className="w-full rounded-md border border-zinc-800 bg-[#121215] px-3 py-2 text-xs font-mono text-zinc-200"
                >
                  <option value={0x41}>0x41 (&apos;A&apos;)</option>
                  <option value={0x48}>0x48 (&apos;H&apos;)</option>
                  <option value={0x54}>0x54 (&apos;T&apos;)</option>
                  <option value={0x35}>0x35 (&apos;5&apos;)</option>
                </select>
              </div>
              <div>
                <label htmlFor="tx-baud" className="block text-xs text-zinc-400 mb-1">
                  Transmitter (TX)
                </label>
                <select
                  id="tx-baud"
                  value={txBaud}
                  onChange={(e) => setTxBaud(Number(e.target.value))}
                  className="w-full rounded-md border border-zinc-800 bg-[#121215] px-3 py-2 text-xs font-mono text-zinc-200"
                >
                  <option value={9600}>9600 bps</option>
                  <option value={57600}>57600 bps</option>
                  <option value={115200}>115200 bps</option>
                </select>
              </div>
              <div>
                <label htmlFor="rx-baud" className="block text-xs text-zinc-400 mb-1">
                  Receiver (RX)
                </label>
                <select
                  id="rx-baud"
                  value={rxBaud}
                  onChange={(e) => setRxBaud(Number(e.target.value))}
                  className="w-full rounded-md border border-zinc-800 bg-[#121215] px-3 py-2 text-xs font-mono text-zinc-200"
                >
                  <option value={9600}>9600 bps</option>
                  <option value={57600}>57600 bps</option>
                  <option value={115200}>115200 bps</option>
                </select>
              </div>
            </div>
          </div>
        </section>
      )}

      {protocol === 'i2c' && (
        <section className="border-t border-zinc-800/90 pt-10 grid gap-10 lg:grid-cols-12 items-start">
          <div className="lg:col-span-7 space-y-5">
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span className="font-medium text-zinc-200">I2C Bus Transaction Frame</span>
              <span className="font-mono text-zinc-200">
                0x{i2cTargetAddr.toString(16).toUpperCase()} ({i2cReadMode ? 'READ' : 'WRITE'})
              </span>
            </div>

            <div className="grid grid-cols-5 gap-2 rounded-md bg-[#121215] p-4 font-mono text-xs text-center">
              <div className="py-2">
                <div className="text-amber-300 font-semibold">START</div>
                <div className="text-zinc-500 mt-1">SDA↓</div>
              </div>
              <div className="py-2">
                <div className="text-zinc-200 font-semibold">ADDR</div>
                <div className="text-zinc-300 mt-1">0x{i2cTargetAddr.toString(16).toUpperCase()}</div>
              </div>
              <div className="py-2">
                <div className="text-zinc-400 font-semibold">R/W</div>
                <div className="text-zinc-200 mt-1">{i2cReadMode ? '1 (R)' : '0 (W)'}</div>
              </div>
              <div className="py-2">
                <div className={i2cKnownDevice ? 'text-emerald-400 font-semibold' : 'text-rose-400 font-semibold'}>
                  {i2cKnownDevice ? 'ACK' : 'NACK'}
                </div>
                <div className="text-zinc-500 mt-1">{i2cKnownDevice ? 'SDA=0' : 'SDA=1'}</div>
              </div>
              <div className="py-2">
                <div className="text-zinc-400 font-semibold">DATA</div>
                <div className="text-zinc-200 mt-1">
                  {i2cKnownDevice ? `0x${i2cKnownDevice.data.toString(16).toUpperCase()}` : '--'}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="text-xs">
                {i2cKnownDevice ? (
                  <span className="inline-flex items-center gap-2 text-emerald-400">
                    <CheckCircle2 className="h-4 w-4" />
                    <span>{i2cKnownDevice.name}: {i2cKnownDevice.desc}</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-2 text-rose-400">
                    <XCircle className="h-4 w-4" />
                    <span>NACK: No device at 0x{i2cTargetAddr.toString(16).toUpperCase()}</span>
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={handleI2cVerify}
                disabled={i2cTargetAddr !== 0x48}
                className="rounded-md bg-zinc-100 px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-white disabled:opacity-40"
              >
                Verify Temp Read
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 lg:border-l lg:border-zinc-800/90 lg:pl-8 space-y-4">
            <h3 className="text-base font-semibold text-zinc-100">
              Address the Temp Sensor
            </h3>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Select the 7-bit address for the TMP102 Temperature Sensor (<span className="font-mono text-zinc-200">0x48</span>) instead of the OLED (<span className="font-mono text-zinc-200">0x3C</span>) or empty slot (<span className="font-mono text-zinc-200">0x50</span>).
            </p>
            <div className="grid grid-cols-3 gap-2">
              {[0x50, 0x3c, 0x48].map((addr) => (
                <button
                  key={addr}
                  type="button"
                  onClick={() => setI2cTargetAddr(addr)}
                  className={`rounded-md py-2 text-xs font-mono transition-colors ${
                    i2cTargetAddr === addr
                      ? 'bg-zinc-200 text-zinc-950 font-semibold'
                      : 'bg-zinc-900 text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  0x{addr.toString(16).toUpperCase()}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setI2cReadMode((r) => !r)}
              className="rounded-md bg-zinc-900 px-3 py-2 text-xs font-mono text-zinc-300 hover:bg-zinc-800"
            >
              R/W Bit: {i2cReadMode ? '1 (READ)' : '0 (WRITE)'}
            </button>
          </div>
        </section>
      )}

      {protocol === 'spi' && (
        <section className="border-t border-zinc-800/90 pt-10 grid gap-10 lg:grid-cols-12 items-start">
          <div className="lg:col-span-7 space-y-5">
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span className="font-medium text-zinc-200">SPI Full-Duplex Shift (Mode 0)</span>
              <span className="font-mono text-zinc-200">
                MOSI: 0x{spiMosiByte.toString(16).toUpperCase().padStart(2, '0')}
              </span>
            </div>

            <div className="grid grid-cols-8 gap-1.5 rounded-md bg-[#121215] p-4 font-mono text-xs text-center">
              {Array.from({ length: 8 }, (_, bitIdx) => {
                const mosiBit = (spiMosiByte >> (7 - bitIdx)) & 1;
                const misoBit = spiSlaveResp ? (spiSlaveResp.miso >> (7 - bitIdx)) & 1 : 1;
                return (
                  <div key={bitIdx} className="py-1 space-y-1">
                    <div className="text-[10px] text-zinc-500">C{bitIdx + 1}</div>
                    <div className="text-amber-300">TX {mosiBit}</div>
                    <div className={spiSlaveResp ? 'text-emerald-400' : 'text-zinc-600'}>
                      RX {misoBit}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="text-xs">
                {spiSlaveResp ? (
                  <span className="text-emerald-400">
                    {spiSlaveResp.device} returned MISO = 0x{spiSlaveResp.miso.toString(16).toUpperCase()}
                  </span>
                ) : (
                  <span className="text-amber-300">All CS HIGH — Bus idle (0xFF)</span>
                )}
              </div>
              <button
                type="button"
                onClick={handleSpiVerify}
                disabled={spiCsSelected !== 'cs1'}
                className="rounded-md bg-zinc-100 px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-white disabled:opacity-40"
              >
                Verify Accel CS1
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 lg:border-l lg:border-zinc-800/90 lg:pl-8 space-y-4">
            <h3 className="text-base font-semibold text-zinc-100">
              Assert Active-Low CS1
            </h3>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Pull <span className="font-mono text-zinc-200">CS1</span> LOW to read the Accelerometer device ID (<span className="font-mono text-zinc-200">0x6A</span>).
            </p>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'none', label: 'All HIGH' },
                  { id: 'cs0', label: 'CS0 (Flash)' },
                  { id: 'cs1', label: 'CS1 (Accel)' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSpiCsSelected(item.id)}
                  className={`rounded-md py-2 text-xs font-mono transition-colors ${
                    spiCsSelected === item.id
                      ? 'bg-zinc-200 text-zinc-950 font-semibold'
                      : 'bg-zinc-900 text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <select
              value={spiMosiByte}
              onChange={(e) => setSpiMosiByte(Number(e.target.value))}
              aria-label="MOSI Command Byte"
              className="w-full rounded-md border border-zinc-800 bg-[#121215] px-3 py-2 text-xs font-mono text-zinc-200"
            >
              <option value={0x9f}>0x9F (WHO_AM_I)</option>
              <option value={0x03}>0x03 (READ_DATA)</option>
            </select>
          </div>
        </section>
      )}

      <ConceptQuiz title="Serial Protocol Knowledge Check" questions={PROTOCOL_QUIZ} />
    </div>
  );
};
