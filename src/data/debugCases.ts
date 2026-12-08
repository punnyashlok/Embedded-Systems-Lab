/**
 * Deliberately broken embedded C++ / Python diagnostic examples for Module 07.
 * Students inspect logs, run failing unit tests, identify the root cause,
 * and apply the fix to turn all assertions green.
 */

export interface DebugTestAssertion {
  name: string;
  input: string;
  expected: string;
  actualBuggy: string;
  actualFixed: string;
}

export interface DebugCase {
  id: string;
  title: string;
  language: 'C++' | 'Python';
  symptom: string;
  buggyCode: string[];
  bugLine: number;
  fixedCode: string[];
  logsBuggy: string[];
  logsFixed: string[];
  assertions: DebugTestAssertion[];
  diagnosisQuestion: string;
  diagnosisOptions: string[];
  correctDiagnosisIdx: number;
  explanation: string;
}

export const DEBUG_CASES: DebugCase[] = [
  {
    id: 'debug-case-1',
    title: 'ADC Voltage Always Reads 0.00 V',
    language: 'C++',
    symptom:
      'Any 10-bit ADC sample below 1023 prints 0.00V on the serial monitor instead of the true voltage.',
    buggyCode: [
      'float adcToVolts(int adcRaw) {',
      '  // 10-bit ADC (0..1023) at 3.3V reference',
      '  float ratio = adcRaw / 1023;',
      '  return ratio * 3.3f;',
      '}',
    ],
    bugLine: 3,
    fixedCode: [
      'float adcToVolts(int adcRaw) {',
      '  // Cast to float before dividing to prevent integer truncation',
      '  float ratio = static_cast<float>(adcRaw) / 1023.0f;',
      '  return ratio * 3.3f;',
      '}',
    ],
    logsBuggy: [
      '[INFO]  adcToVolts(512) called',
      '[DEBUG] integer division 512 / 1023 evaluated to 0',
      '[WARN]  computed ratio = 0.0000 -> voltage = 0.00V',
    ],
    logsFixed: [
      '[INFO]  adcToVolts(512) called',
      '[DEBUG] float division 512.0f / 1023.0f = 0.5005',
      '[INFO]  computed voltage = 1.65V (nominal)',
    ],
    assertions: [
      {
        name: 'test_midpoint_voltage',
        input: 'adcRaw = 512',
        expected: '1.65 V',
        actualBuggy: '0.00 V',
        actualFixed: '1.65 V',
      },
      {
        name: 'test_quarter_scale',
        input: 'adcRaw = 256',
        expected: '0.83 V',
        actualBuggy: '0.00 V',
        actualFixed: '0.83 V',
      },
    ],
    diagnosisQuestion: 'Why did `ratio` evaluate to 0 for `adcRaw = 512`?',
    diagnosisOptions: [
      'Both `adcRaw` and `1023` are integers, so C++ performs integer division and truncates 0.5005 to 0 before assigning to float',
      'A `float` variable cannot store numbers smaller than 1.0 in C++',
      '1023 is larger than the maximum value of an `int`',
      'Multiplying by `3.3f` rounds down to zero',
    ],
    correctDiagnosisIdx: 0,
    explanation:
      'In C++, dividing two integers truncates any fractional remainder immediately. Using `1023.0f` or `static_cast<float>(adcRaw)` forces floating-point division.',
  },
  {
    id: 'debug-case-2',
    title: 'Off-by-One Buffer Overflow in Sensor Window',
    language: 'C++',
    symptom:
      'Resetting the 4-slot sample buffer corrupts an adjacent `motorEnabled` flag in RAM.',
    buggyCode: [
      'void clearSamples(int buf[4]) {',
      '  for (int i = 0; i <= 4; i++) {',
      '    buf[i] = 0;',
      '  }',
      '}',
    ],
    bugLine: 2,
    fixedCode: [
      'void clearSamples(int buf[4]) {',
      '  for (int i = 0; i < 4; i++) {',
      '    buf[i] = 0;',
      '  }',
      '}',
    ],
    logsBuggy: [
      '[DEBUG] Clearing buf[0]..buf[3]',
      '[ERROR] Write to buf[4] crossed array boundary into 0x2000_0010!',
      '[ERROR] Watchdog detected corrupted adjacent variable motorEnabled',
    ],
    logsFixed: [
      '[DEBUG] Clearing buf[0]..buf[3] (strictly i < 4)',
      '[INFO]  All 4 slots zeroed; adjacent RAM untouched',
    ],
    assertions: [
      {
        name: 'test_buffer_bounds',
        input: 'buf[4] + guard sentinel',
        expected: 'guard == 0xCAFE',
        actualBuggy: 'guard == 0 (CORRUPTED)',
        actualFixed: 'guard == 0xCAFE',
      },
    ],
    diagnosisQuestion: 'What caused the memory corruption in `clearSamples`?',
    diagnosisOptions: [
      'Using `i <= 4` wrote 5 elements (indices 0..4) into a 4-element array (valid indices 0..3)',
      'Arrays in C++ start at index 1 instead of 0',
      'Setting an integer to 0 deletes the array from RAM',
      'The `for` loop ran in reverse order',
    ],
    correctDiagnosisIdx: 0,
    explanation:
      'A 4-element array occupies indices 0, 1, 2, and 3. Using `<= 4` writes one slot past the end (off-by-one bug).',
  },
  {
    id: 'debug-case-3',
    title: 'Silent Crash on Disconnected Sensor (Missing Guard)',
    language: 'Python',
    symptom:
      'When the virtual sensor times out and emits `ERR:TIMEOUT`, the Python monitor crashes with `ValueError`.',
    buggyCode: [
      'def parse_temp(frame: str) -> float:',
      '  # Assumes TEMP:<num> is always present',
      '  value_str = frame.split(":")[1]',
      '  return float(value_str)',
    ],
    bugLine: 3,
    fixedCode: [
      'def parse_temp(frame: str) -> float | None:',
      '  if not frame.startswith("TEMP:"):',
      '    return None  # Safely signal fault to caller',
      '  return float(frame.split(":")[1])',
    ],
    logsBuggy: [
      '[INFO]  Received frame: "ERR:TIMEOUT"',
      '[ERROR] Unhandled ValueError: could not convert string to float: "TIMEOUT"',
      '[ERROR] Telemetry collector exited with code 1',
    ],
    logsFixed: [
      '[INFO]  Received frame: "ERR:TIMEOUT"',
      '[WARN]  Sensor fault frame skipped safely (returned None)',
      '[INFO]  Collector loop continues running',
    ],
    assertions: [
      {
        name: 'test_valid_frame',
        input: '"TEMP:24.5"',
        expected: '24.5',
        actualBuggy: '24.5',
        actualFixed: '24.5',
      },
      {
        name: 'test_timeout_frame',
        input: '"ERR:TIMEOUT"',
        expected: 'None (no crash)',
        actualBuggy: 'ValueError CRASH',
        actualFixed: 'None (no crash)',
      },
    ],
    diagnosisQuestion: 'Why did `parse_temp("ERR:TIMEOUT")` crash the collector?',
    diagnosisOptions: [
      'It split on ":" without verifying the prefix or handling invalid floats, passing "TIMEOUT" to float()',
      'Python cannot parse strings that contain colons',
      'Returning a float from a function is invalid in Python',
      'The string "ERR:TIMEOUT" was too long for memory',
    ],
    correctDiagnosisIdx: 0,
    explanation:
      'Input from external hardware can contain error strings or partial frames. Defensive prefix checks and try/except blocks prevent unhandled crashes.',
  },
  {
    id: 'debug-case-4',
    title: 'PWM Speed Suddenly Drops to Near Zero at Full Throttle',
    language: 'C++',
    symptom:
      'Adding a +25 boost to an 8-bit PWM duty value of 240 causes the motor to slow down instead of hitting max speed.',
    buggyCode: [
      'uint8_t boostPwm(uint8_t duty, uint8_t boost) {',
      '  uint8_t next = duty + boost;',
      '  return next;',
      '}',
    ],
    bugLine: 2,
    fixedCode: [
      'uint8_t boostPwm(uint8_t duty, uint8_t boost) {',
      '  uint16_t sum = static_cast<uint16_t>(duty) + boost;',
      '  return (sum > 255) ? 255 : static_cast<uint8_t>(sum);',
      '}',
    ],
    logsBuggy: [
      '[INFO]  boostPwm(240, 25) called',
      '[WARN]  8-bit unsigned overflow: 240 + 25 = 265 -> wrapped to 9!',
      '[ERROR] Motor power dropped from 94% to 3.5% unexpectedly',
    ],
    logsFixed: [
      '[INFO]  boostPwm(240, 25) called',
      '[DEBUG] Widened sum = 265, clamped to 255',
      '[INFO]  Motor PWM held safely at 100% (255)',
    ],
    assertions: [
      {
        name: 'test_normal_boost',
        input: 'duty=100, boost=25',
        expected: '125',
        actualBuggy: '125',
        actualFixed: '125',
      },
      {
        name: 'test_saturation_clamp',
        input: 'duty=240, boost=25',
        expected: '255',
        actualBuggy: '9 (OVERFLOW)',
        actualFixed: '255',
      },
    ],
    diagnosisQuestion: 'Why did `240 + 25` become `9` when stored in `uint8_t`?',
    diagnosisOptions: [
      'An 8-bit unsigned integer maxes out at 255, so 265 wraps around modulo 256 (265 - 256 = 9)',
      'The C++ compiler subtracts 256 whenever a motor is spinning',
      'uint8_t only holds negative values',
      'PWM pins cannot accept values above 240',
    ],
    correctDiagnosisIdx: 0,
    explanation:
      'Unsigned 8-bit overflow wraps silently modulo 256. Widen intermediate math to `uint16_t` and clamp before casting back to `uint8_t`.',
  },
];
