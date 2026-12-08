import { LabModuleMeta } from '../types/lab';

/**
 * Ordered curriculum specification for all 7 core modules.
 * Organized progressively from foundational C++ syntax to system verification.
 */
export const LAB_MODULES: LabModuleMeta[] = [
  {
    id: 'cpp-studio',
    number: '01',
    title: 'C++ Learning Studio',
    shortTitle: 'C++ Studio',
    category: 'software',
    summary:
      'Master variables, functions, loops, arrays, classes, and pointers through step-by-step memory traces, coding exercises, and quizzes.',
    keyTopics: ['Variables', 'Functions', 'Loops', 'Arrays', 'Classes', 'Pointers'],
    estimatedMinutes: 25,
    exerciseIds: [
      'cpp-ex-variables',
      'cpp-ex-functions',
      'cpp-ex-loops',
      'cpp-ex-arrays',
      'cpp-ex-classes',
      'cpp-ex-pointers',
    ],
  },
  {
    id: 'mcu-fundamentals',
    number: '02',
    title: 'Microcontroller Fundamentals',
    shortTitle: 'MCU Basics',
    category: 'hardware',
    summary:
      'Explore how a microcontroller reads switches, converts analog voltages, generates PWM waveforms, handles interrupts, and counts timer ticks.',
    keyTopics: ['GPIO', 'PWM', 'ADC', 'Interrupts', 'Timers'],
    estimatedMinutes: 20,
    exerciseIds: ['mcu-ex-gpio', 'mcu-ex-adc', 'mcu-ex-irq'],
  },
  {
    id: 'protocol-lab',
    number: '03',
    title: 'Communication Protocol Lab',
    shortTitle: 'Protocols',
    category: 'hardware',
    summary:
      'Inspect UART, I2C, and SPI timing diagrams bit-by-bit, compare bus wiring, and troubleshoot baud mismatches and address faults.',
    keyTopics: ['UART', 'I2C', 'SPI', 'Clock Polarity', 'ACK/NACK'],
    estimatedMinutes: 20,
    exerciseIds: ['proto-ex-uart', 'proto-ex-i2c', 'proto-ex-spi'],
  },
  {
    id: 'sensor-sim',
    number: '04',
    title: 'Sensor Simulation',
    shortTitle: 'Sensors',
    category: 'telemetry',
    summary:
      'Operate a virtual temperature and humidity sensor, tune moving-average smoothing, and inject noise, CRC errors, and timeouts.',
    keyTopics: ['Sampling', 'Gaussian Noise', 'Moving Average', 'Fault Injection'],
    estimatedMinutes: 15,
    exerciseIds: ['sensor-ex-filter', 'sensor-ex-fault'],
  },
  {
    id: 'motor-control',
    number: '05',
    title: 'Motor Control Theory',
    shortTitle: 'Motor Control',
    category: 'hardware',
    summary:
      'Learn DC motor physics, H-bridge direction switching, and PWM duty cycle speed control using a live inertial rotor simulator.',
    keyTopics: ['DC Motors', 'H-Bridge', 'PWM Duty Cycle', 'Back-EMF', 'Load Torque'],
    estimatedMinutes: 15,
    exerciseIds: ['motor-ex-target', 'motor-ex-direction'],
  },
  {
    id: 'python-dashboard',
    number: '06',
    title: 'Python Monitoring Dashboard',
    shortTitle: 'Python Monitor',
    category: 'telemetry',
    summary:
      'See how host Python scripts parse serial frames, filter corrupted packets, track historical readings, and trigger threshold alerts.',
    keyTopics: ['Serial Parsing', 'Rolling Buffers', 'Charts', 'Threshold Alerts'],
    estimatedMinutes: 15,
    exerciseIds: ['python-ex-parser', 'python-ex-alert'],
  },
  {
    id: 'testing-debugging',
    number: '07',
    title: 'Testing and Debugging',
    shortTitle: 'Testing & Debug',
    category: 'software',
    summary:
      'Diagnose deliberately broken embedded examples using unit tests, boundary checks, defensive error handling, and structured logs.',
    keyTopics: ['Unit Testing', 'Error Handling', 'Structured Logging', 'Bug Triage'],
    estimatedMinutes: 20,
    exerciseIds: [
      'debug-case-1',
      'debug-case-2',
      'debug-case-3',
      'debug-case-4',
    ],
  },
];
