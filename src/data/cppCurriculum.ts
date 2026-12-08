import { QuizQuestion } from '../types/lab';

export interface TraceMemoryCell {
  name: string;
  type: string;
  address: string;
  value: string;
  pointsTo?: string;
}

export interface ExecutionStep {
  line: number;
  note: string;
  memory: TraceMemoryCell[];
  serialOut?: string;
}

export interface CppExercise {
  id: string;
  prompt: string;
  hint: string;
  starterCode: string;
  solutionSnippet: string;
  validate: (code: string) => {
    passed: boolean;
    results: { label: string; ok: boolean; detail: string }[];
  };
}

export interface CppTopic {
  id: string;
  title: string;
  beginnerExplanation: string;
  intermediateExplanation: string;
  keyTakeaway: string;
  codeLines: string[];
  trace: ExecutionStep[];
  exercise: CppExercise;
  quiz: QuizQuestion;
}

export const CPP_TOPICS: CppTopic[] = [
  {
    id: 'variables',
    title: 'Variables & Fixed-Width Types',
    beginnerExplanation:
      'Variables are named storage slots in microcontroller RAM. Because embedded chips often have only a few kilobytes of memory, choosing the right type—like bool for an LED state or int for a counter—keeps memory lean.',
    intermediateExplanation:
      'Standard int sizes vary by CPU architecture (16-bit vs 32-bit). Firmware engineers include <cstdint> and use exact-width types such as uint8_t (0–255) and uint16_t (0–65535) for hardware registers and sensor counts.',
    keyTakeaway:
      'Use const for hardware pin numbers that never change so the compiler stores them in flash instead of wasting RAM.',
    codeLines: [
      'const uint8_t LED_PIN = 13;',
      'int adcRaw = 512;',
      'float voltage = 0.0f;',
      'bool isAlert = false;',
      'voltage = (adcRaw / 1023.0f) * 3.3f;',
      'isAlert = (voltage > 1.5f);',
    ],
    trace: [
      {
        line: 1,
        note: 'LED_PIN is declared const: fixed at 13, cannot be reassigned.',
        memory: [
          { name: 'LED_PIN', type: 'const uint8_t', address: 'FLASH', value: '13' },
        ],
      },
      {
        line: 2,
        note: 'Allocate 4 bytes in RAM for adcRaw and store sensor sample 512.',
        memory: [
          { name: 'LED_PIN', type: 'const uint8_t', address: 'FLASH', value: '13' },
          { name: 'adcRaw', type: 'int', address: '0x2000_0000', value: '512' },
        ],
      },
      {
        line: 3,
        note: 'Initialize voltage to 0.0f before performing floating-point math.',
        memory: [
          { name: 'LED_PIN', type: 'const uint8_t', address: 'FLASH', value: '13' },
          { name: 'adcRaw', type: 'int', address: '0x2000_0000', value: '512' },
          { name: 'voltage', type: 'float', address: '0x2000_0004', value: '0.00' },
        ],
      },
      {
        line: 4,
        note: 'Initialize boolean flag isAlert to false (1 byte in RAM).',
        memory: [
          { name: 'LED_PIN', type: 'const uint8_t', address: 'FLASH', value: '13' },
          { name: 'adcRaw', type: 'int', address: '0x2000_0000', value: '512' },
          { name: 'voltage', type: 'float', address: '0x2000_0004', value: '0.00' },
          { name: 'isAlert', type: 'bool', address: '0x2000_0008', value: 'false' },
        ],
      },
      {
        line: 5,
        note: 'Convert raw 10-bit ADC count (512 / 1023) to 3.3V scale -> 1.65V.',
        memory: [
          { name: 'LED_PIN', type: 'const uint8_t', address: 'FLASH', value: '13' },
          { name: 'adcRaw', type: 'int', address: '0x2000_0000', value: '512' },
          { name: 'voltage', type: 'float', address: '0x2000_0004', value: '1.65' },
          { name: 'isAlert', type: 'bool', address: '0x2000_0008', value: 'false' },
        ],
      },
      {
        line: 6,
        note: 'Since 1.65 > 1.5, isAlert evaluates to true.',
        memory: [
          { name: 'LED_PIN', type: 'const uint8_t', address: 'FLASH', value: '13' },
          { name: 'adcRaw', type: 'int', address: '0x2000_0000', value: '512' },
          { name: 'voltage', type: 'float', address: '0x2000_0004', value: '1.65' },
          { name: 'isAlert', type: 'bool', address: '0x2000_0008', value: 'true' },
        ],
        serialOut: 'V=1.65V | ALERT=1',
      },
    ],
    exercise: {
      id: 'cpp-ex-variables',
      prompt:
        'Declare a constant uint8_t named SENSOR_PIN set to 4, and a float named tempCelsius initialized to 23.5f.',
      hint: 'Use `const uint8_t SENSOR_PIN = 4;` and `float tempCelsius = 23.5f;`',
      starterCode: `// Define pin constant and temperature variable below:\nconst uint8_t SENSOR_PIN = 0;\nfloat tempCelsius = 0.0f;`,
      solutionSnippet: `const uint8_t SENSOR_PIN = 4;\nfloat tempCelsius = 23.5f;`,
      validate: (code) => {
        const hasConstPin = /const\s+(?:uint8_t|int)\s+SENSOR_PIN\s*=\s*4\s*;/.test(code);
        const hasFloatTemp = /float\s+tempCelsius\s*=\s*23\.5f?\s*;/.test(code);
        return {
          passed: hasConstPin && hasFloatTemp,
          results: [
            {
              label: 'Constant SENSOR_PIN == 4',
              ok: hasConstPin,
              detail: hasConstPin
                ? 'SENSOR_PIN declared as const equal to 4.'
                : 'Expected `const uint8_t SENSOR_PIN = 4;`',
            },
            {
              label: 'Float tempCelsius == 23.5',
              ok: hasFloatTemp,
              detail: hasFloatTemp
                ? 'tempCelsius initialized to 23.5.'
                : 'Expected `float tempCelsius = 23.5f;`',
            },
          ],
        };
      },
    },
    quiz: {
      id: 'cpp-q-variables',
      question: 'Why do embedded C++ developers prefer uint8_t over int for storing a value from 0 to 255?',
      options: [
        'uint8_t always uses 1 byte of RAM regardless of CPU architecture',
        'uint8_t automatically converts negative numbers to positive floats',
        'int cannot store numbers larger than 127 in C++',
        'uint8_t runs 10x faster on floating-point units',
      ],
      correctIndex: 0,
      explanation:
        'uint8_t guarantees an exact 8-bit (1 byte) unsigned width across 8-bit, 16-bit, and 32-bit microcontrollers, saving RAM and matching 8-bit hardware registers.',
    },
  },
  {
    id: 'functions',
    title: 'Functions & Reusable Drivers',
    beginnerExplanation:
      'Functions package a repeatable task—like converting raw sensor ticks into Celsius or clamping a motor speed—into a single named block with inputs (parameters) and an output (return value).',
    intermediateExplanation:
      'Passing large structs by const reference (`const Packet&`) avoids copying bytes on the stack, while small helper functions marked `inline` eliminate call overhead in tight control loops.',
    keyTakeaway:
      'Keep hardware drivers modular by writing small functions with clear return types and clamped boundaries.',
    codeLines: [
      'int clampDuty(int duty) {',
      '  if (duty < 0) return 0;',
      '  if (duty > 100) return 100;',
      '  return duty;',
      '}',
      'int safeDuty = clampDuty(125);',
    ],
    trace: [
      {
        line: 6,
        note: 'Call clampDuty(125): pushes argument duty = 125 onto the call stack.',
        memory: [
          { name: 'duty (param)', type: 'int', address: '0x2000_0100', value: '125' },
        ],
      },
      {
        line: 2,
        note: 'Check (125 < 0) -> false, continue to next guard.',
        memory: [
          { name: 'duty (param)', type: 'int', address: '0x2000_0100', value: '125' },
        ],
      },
      {
        line: 3,
        note: 'Check (125 > 100) -> true! Return 100 early to protect the actuator.',
        memory: [
          { name: 'duty (param)', type: 'int', address: '0x2000_0100', value: '125' },
          { name: 'return val', type: 'int', address: 'REG R0', value: '100' },
        ],
      },
      {
        line: 6,
        note: 'Stack frame pops and safeDuty receives 100.',
        memory: [
          { name: 'safeDuty', type: 'int', address: '0x2000_0010', value: '100' },
        ],
        serialOut: 'PWM duty clamped to 100%',
      },
    ],
    exercise: {
      id: 'cpp-ex-functions',
      prompt:
        'Complete the function `toMilliVolts(float volts)` so it returns `volts * 1000.0f` as an integer.',
      hint: 'Return `static_cast<int>(volts * 1000.0f);` or `return (int)(volts * 1000);`',
      starterCode: `int toMilliVolts(float volts) {\n  // Return volts converted to millivolts\n  return 0;\n}`,
      solutionSnippet: `int toMilliVolts(float volts) {\n  return static_cast<int>(volts * 1000.0f);\n}`,
      validate: (code) => {
        const hasSignature = /int\s+toMilliVolts\s*\(\s*float\s+volts\s*\)/.test(code);
        const multipliesBy1000 = /return\s+[^;]*volts\s*\*\s*1000/.test(code);
        return {
          passed: hasSignature && multipliesBy1000,
          results: [
            {
              label: 'Function signature preserved',
              ok: hasSignature,
              detail: hasSignature
                ? 'Valid `int toMilliVolts(float volts)` signature.'
                : 'Keep `int toMilliVolts(float volts)` intact.',
            },
            {
              label: 'Converts volts to mV (× 1000)',
              ok: multipliesBy1000,
              detail: multipliesBy1000
                ? 'Multiplies volts by 1000 before returning.'
                : 'Multiply `volts` by `1000` in the return statement.',
            },
          ],
        };
      },
    },
    quiz: {
      id: 'cpp-q-functions',
      question: 'What does the `void` return type mean on an embedded function like `void blinkLed()`?',
      options: [
        'The function performs an action without returning a value to the caller',
        'The function deletes all variables inside microcontroller RAM',
        'The function can only be called once after power-on',
        'The function skips compiler type checking',
      ],
      correctIndex: 0,
      explanation:
        'A void function executes side effects—such as toggling a GPIO output pin—and returns control to the caller with no return value.',
    },
  },
  {
    id: 'loops',
    title: 'Loops & Control Timing',
    beginnerExplanation:
      'Microcontrollers never exit like desktop CLI scripts; they repeat tasks continuously. A `for` loop repeats a known number of times (e.g., averaging 4 samples), while `while` loops run until a hardware flag changes.',
    intermediateExplanation:
      'Avoid unbounded `while (!flag)` busy-waits in production firmware—always pair hardware polling loops with a timeout counter so a disconnected sensor cannot lock up the CPU.',
    keyTakeaway:
      'Accumulate samples in a `for` loop to smooth noisy readings, and add iteration bounds to `while` loops.',
    codeLines: [
      'int sum = 0;',
      'for (int i = 0; i < 3; i++) {',
      '  sum += 20 + i;',
      '}',
      'int avg = sum / 3;',
    ],
    trace: [
      {
        line: 1,
        note: 'Initialize accumulator sum = 0.',
        memory: [{ name: 'sum', type: 'int', address: '0x2000_0020', value: '0' }],
      },
      {
        line: 2,
        note: 'Iteration 1: i = 0 (0 < 3 is true).',
        memory: [
          { name: 'sum', type: 'int', address: '0x2000_0020', value: '0' },
          { name: 'i', type: 'int', address: '0x2000_0024', value: '0' },
        ],
      },
      {
        line: 3,
        note: 'Add sample (20 + 0) -> sum becomes 20.',
        memory: [
          { name: 'sum', type: 'int', address: '0x2000_0020', value: '20' },
          { name: 'i', type: 'int', address: '0x2000_0024', value: '0' },
        ],
      },
      {
        line: 3,
        note: 'Iteration 2 (i = 1): add (20 + 1) -> sum becomes 41.',
        memory: [
          { name: 'sum', type: 'int', address: '0x2000_0020', value: '41' },
          { name: 'i', type: 'int', address: '0x2000_0024', value: '1' },
        ],
      },
      {
        line: 3,
        note: 'Iteration 3 (i = 2): add (20 + 2) -> sum becomes 63.',
        memory: [
          { name: 'sum', type: 'int', address: '0x2000_0020', value: '63' },
          { name: 'i', type: 'int', address: '0x2000_0024', value: '2' },
        ],
      },
      {
        line: 5,
        note: 'i increments to 3 (3 < 3 is false), loop exits. avg = 63 / 3 = 21.',
        memory: [
          { name: 'sum', type: 'int', address: '0x2000_0020', value: '63' },
          { name: 'avg', type: 'int', address: '0x2000_0028', value: '21' },
        ],
        serialOut: '3-sample average = 21',
      },
    ],
    exercise: {
      id: 'cpp-ex-loops',
      prompt:
        'Write a `for` loop that runs 5 times (`i = 0` to `i < 5`) and adds `i` to `total`.',
      hint: 'Use `for (int i = 0; i < 5; i++) { total += i; }`',
      starterCode: `int total = 0;\n// Write your for loop below\n`,
      solutionSnippet: `int total = 0;\nfor (int i = 0; i < 5; i++) {\n  total += i;\n}`,
      validate: (code) => {
        const hasForLoop = /for\s*\(\s*int\s+i\s*=\s*0\s*;\s*i\s*<\s*5\s*;\s*(?:i\+\+|\+\+i|i\s*\+=\s*1)\s*\)/.test(
          code
        );
        const addsI = /total\s*(?:\+=|=\s*total\s*\+)\s*i\s*;/.test(code);
        return {
          passed: hasForLoop && addsI,
          results: [
            {
              label: 'Loop iterates i = 0 .. 4',
              ok: hasForLoop,
              detail: hasForLoop
                ? 'Loop bounds `i = 0; i < 5` verified.'
                : 'Expected `for (int i = 0; i < 5; i++)`',
            },
            {
              label: 'Accumulates i into total',
              ok: addsI,
              detail: addsI
                ? 'Adds `i` to `total` inside the loop (final total = 10).'
                : 'Use `total += i;` inside the loop body.',
            },
          ],
        };
      },
    },
    quiz: {
      id: 'cpp-q-loops',
      question: 'Why should an embedded `while (!sensorReady)` polling loop include a max retry counter?',
      options: [
        'To prevent the microcontroller from hanging forever if the sensor is unplugged',
        'Because C++ forbids while loops without integer counters',
        'To double the clock frequency of the CPU',
        'So the compiler automatically allocates dynamic heap memory',
      ],
      correctIndex: 0,
      explanation:
        'If hardware fails to respond, an unbounded while loop freezes the entire system. A retry/timeout guard allows safe fault recovery.',
    },
  },
  {
    id: 'arrays',
    title: 'Arrays & Fixed Ring Buffers',
    beginnerExplanation:
      'An array stores a fixed-size row of elements of the same type in contiguous memory—like the last 4 temperature readings. Array indices always start at 0, so a 4-element array uses indices 0, 1, 2, and 3.',
    intermediateExplanation:
      'Embedded systems avoid heap-allocated dynamic lists (`std::vector`) to prevent memory fragmentation. Fixed-size arrays combined with modulo indexing (`idx = (idx + 1) % N`) form zero-allocation circular buffers.',
    keyTakeaway:
      'Never access index `N` on an array of size `N`; valid indices are always `0` through `N - 1`.',
    codeLines: [
      'int samples[3] = {22, 24, 23};',
      'int newest = 27;',
      'samples[0] = samples[1];',
      'samples[1] = samples[2];',
      'samples[2] = newest;',
    ],
    trace: [
      {
        line: 1,
        note: 'Allocate 3 contiguous ints in RAM: [22, 24, 23].',
        memory: [
          { name: 'samples[0]', type: 'int', address: '0x2000_0040', value: '22' },
          { name: 'samples[1]', type: 'int', address: '0x2000_0044', value: '24' },
          { name: 'samples[2]', type: 'int', address: '0x2000_0048', value: '23' },
        ],
      },
      {
        line: 2,
        note: 'New reading 27 arrives from the virtual sensor.',
        memory: [
          { name: 'samples[0]', type: 'int', address: '0x2000_0040', value: '22' },
          { name: 'samples[1]', type: 'int', address: '0x2000_0044', value: '24' },
          { name: 'samples[2]', type: 'int', address: '0x2000_0048', value: '23' },
          { name: 'newest', type: 'int', address: '0x2000_004C', value: '27' },
        ],
      },
      {
        line: 3,
        note: 'Shift element [1] into [0] (oldest reading 22 is dropped).',
        memory: [
          { name: 'samples[0]', type: 'int', address: '0x2000_0040', value: '24' },
          { name: 'samples[1]', type: 'int', address: '0x2000_0044', value: '24' },
          { name: 'samples[2]', type: 'int', address: '0x2000_0048', value: '23' },
        ],
      },
      {
        line: 4,
        note: 'Shift element [2] into [1].',
        memory: [
          { name: 'samples[0]', type: 'int', address: '0x2000_0040', value: '24' },
          { name: 'samples[1]', type: 'int', address: '0x2000_0044', value: '23' },
          { name: 'samples[2]', type: 'int', address: '0x2000_0048', value: '23' },
        ],
      },
      {
        line: 5,
        note: 'Store newest (27) at final slot samples[2].',
        memory: [
          { name: 'samples[0]', type: 'int', address: '0x2000_0040', value: '24' },
          { name: 'samples[1]', type: 'int', address: '0x2000_0044', value: '23' },
          { name: 'samples[2]', type: 'int', address: '0x2000_0048', value: '27' },
        ],
        serialOut: 'Window updated: [24, 23, 27]',
      },
    ],
    exercise: {
      id: 'cpp-ex-arrays',
      prompt:
        'Declare a 4-element integer array `pins` with values `{2, 4, 5, 12}` and set `lastPin` to the final element using index notation.',
      hint: 'Remember 0-based indexing: the 4th element is at `pins[3]`.',
      starterCode: `int pins[4] = {2, 4, 5, 12};\nint lastPin = pins[0]; // Fix the index`,
      solutionSnippet: `int pins[4] = {2, 4, 5, 12};\nint lastPin = pins[3];`,
      validate: (code) => {
        const hasArray = /int\s+pins\s*\[\s*4?\s*\]\s*=\s*\{\s*2\s*,\s*4\s*,\s*5\s*,\s*12\s*\}\s*;/.test(
          code
        );
        const hasIndex3 = /int\s+lastPin\s*=\s*pins\s*\[\s*3\s*\]\s*;/.test(code);
        return {
          passed: hasArray && hasIndex3,
          results: [
            {
              label: '4-element array `pins` declared',
              ok: hasArray,
              detail: hasArray
                ? '`pins` contains {2, 4, 5, 12}.'
                : 'Keep `int pins[4] = {2, 4, 5, 12};`',
            },
            {
              label: 'lastPin reads index 3',
              ok: hasIndex3,
              detail: hasIndex3
                ? 'lastPin == 12 (pins[3]).'
                : 'Change `pins[0]` to `pins[3]` to read the 4th item.',
            },
          ],
        };
      },
    },
    quiz: {
      id: 'cpp-q-arrays',
      question: 'Given `uint16_t buffer[8];`, what happens if your code writes to `buffer[8] = 99;`?',
      options: [
        'Out-of-bounds memory corruption: it overwrites adjacent variables in RAM',
        'C++ automatically expands the array to 9 elements',
        'The microcontroller resets the value to 0 safely',
        'The compiler rejects the line with a syntax error every time',
      ],
      correctIndex: 0,
      explanation:
        'Valid indices for an 8-element array are 0..7. Writing to index 8 writes past the end of the array into neighboring RAM (buffer overflow).',
    },
  },
  {
    id: 'classes',
    title: 'Classes & Hardware Abstraction',
    beginnerExplanation:
      'A class bundles data (private member variables like pin number and state) together with actions (public methods like `turnOn()` and `toggle()`). You can instantiate multiple independent objects from one class.',
    intermediateExplanation:
      'Hardware Abstraction Layer (HAL) drivers use classes with member initializer lists (`Led(uint8_t p) : pin_(p), on_(false) {}`) to encapsulate pin registers cleanly without global variable sprawl.',
    keyTakeaway:
      'Keep internal state `private` and expose safe control methods as `public`.',
    codeLines: [
      'class StatusLed {',
      '  uint8_t pin_;',
      '  bool state_ = false;',
      'public:',
      '  StatusLed(uint8_t p) : pin_(p) {}',
      '  void toggle() { state_ = !state_; }',
      '};',
      'StatusLed led(13);',
      'led.toggle();',
    ],
    trace: [
      {
        line: 8,
        note: 'Construct `led` object on stack: constructor sets pin_ = 13, state_ = false.',
        memory: [
          { name: 'led.pin_', type: 'uint8_t', address: '0x2000_0060', value: '13' },
          { name: 'led.state_', type: 'bool', address: '0x2000_0061', value: 'false' },
        ],
      },
      {
        line: 9,
        note: 'Invoke `led.toggle()` method on the `led` instance.',
        memory: [
          { name: 'led.pin_', type: 'uint8_t', address: '0x2000_0060', value: '13' },
          { name: 'led.state_', type: 'bool', address: '0x2000_0061', value: 'false' },
        ],
      },
      {
        line: 6,
        note: '`state_ = !state_` flips led.state_ from false to true.',
        memory: [
          { name: 'led.pin_', type: 'uint8_t', address: '0x2000_0060', value: '13' },
          { name: 'led.state_', type: 'bool', address: '0x2000_0061', value: 'true' },
        ],
        serialOut: 'GPIO 13 -> HIGH',
      },
    ],
    exercise: {
      id: 'cpp-ex-classes',
      prompt:
        'Add a public method `void reset()` inside `Counter` that sets `count_` back to `0`.',
      hint: 'Inside the `public:` section, write `void reset() { count_ = 0; }`',
      starterCode: `class Counter {\n  int count_ = 0;\npublic:\n  void increment() { count_++; }\n  // Add reset() below\n};`,
      solutionSnippet: `class Counter {\n  int count_ = 0;\npublic:\n  void increment() { count_++; }\n  void reset() { count_ = 0; }\n};`,
      validate: (code) => {
        const hasPublic = /public\s*:/.test(code);
        const hasReset = /void\s+reset\s*\(\s*\)\s*\{[^}]*count_\s*=\s*0\s*;[^}]*\}/.test(code);
        return {
          passed: hasPublic && hasReset,
          results: [
            {
              label: 'Public access specifier',
              ok: hasPublic,
              detail: hasPublic ? 'Public section present.' : 'Keep `public:` above methods.',
            },
            {
              label: 'reset() sets count_ = 0',
              ok: hasReset,
              detail: hasReset
                ? '`void reset()` resets `count_` to 0.'
                : 'Define `void reset() { count_ = 0; }` inside `public:`.',
            },
          ],
        };
      },
    },
    quiz: {
      id: 'cpp-q-classes',
      question: 'Why are member variables inside a hardware driver class usually marked `private`?',
      options: [
        'So external code cannot accidentally corrupt internal state without using validated methods',
        'Because private variables do not consume any bytes in RAM',
        'Because public variables cannot be integers',
        'So the microcontroller stores them on an external SD card',
      ],
      correctIndex: 0,
      explanation:
        'Encapsulation protects invariants (for instance, preventing a caller from setting a motor PWM variable to 999 without clamping).',
    },
  },
  {
    id: 'pointers',
    title: 'Pointers & Memory Addresses',
    beginnerExplanation:
      'Every variable lives at a numbered byte address in RAM. A pointer is a variable that stores a memory address instead of a regular number. `&x` gets the address of `x`, and `*ptr` reads or modifies the value at that address.',
    intermediateExplanation:
      'Embedded C++ uses pointers heavily to pass large telemetry buffers without copying them, and to map structs directly onto memory-mapped I/O peripheral registers (`volatile uint32_t*`).',
    keyTakeaway:
      'Always check `if (ptr != nullptr)` before dereferencing `*ptr` to prevent hard faults.',
    codeLines: [
      'int reading = 42;',
      'int* ptr = &reading;',
      '*ptr = 85;',
    ],
    trace: [
      {
        line: 1,
        note: 'Allocate `reading` at address 0x2000_0080 with value 42.',
        memory: [
          { name: 'reading', type: 'int', address: '0x2000_0080', value: '42' },
        ],
      },
      {
        line: 2,
        note: '`&reading` evaluates to 0x2000_0080 and is stored inside pointer `ptr`.',
        memory: [
          { name: 'reading', type: 'int', address: '0x2000_0080', value: '42' },
          {
            name: 'ptr',
            type: 'int*',
            address: '0x2000_0084',
            value: '0x2000_0080',
            pointsTo: 'reading',
          },
        ],
      },
      {
        line: 3,
        note: 'Dereferencing `*ptr = 85` writes 85 directly into 0x2000_0080 (`reading`).',
        memory: [
          { name: 'reading', type: 'int', address: '0x2000_0080', value: '85' },
          {
            name: 'ptr',
            type: 'int*',
            address: '0x2000_0084',
            value: '0x2000_0080',
            pointsTo: 'reading',
          },
        ],
        serialOut: 'reading is now 85 via *ptr',
      },
    ],
    exercise: {
      id: 'cpp-ex-pointers',
      prompt:
        'Point `pValue` at `sensorVal` using `&`, then update the value through the pointer to `100`.',
      hint: 'Write `int* pValue = &sensorVal;` and `*pValue = 100;`',
      starterCode: `int sensorVal = 10;\nint* pValue = nullptr;\n// Point pValue to sensorVal and set *pValue = 100\n`,
      solutionSnippet: `int sensorVal = 10;\nint* pValue = &sensorVal;\n*pValue = 100;`,
      validate: (code) => {
        const pointsToVar = /pValue\s*=\s*&\s*sensorVal\s*;/.test(code);
        const derefAssign = /\*\s*pValue\s*=\s*100\s*;/.test(code);
        return {
          passed: pointsToVar && derefAssign,
          results: [
            {
              label: 'pValue holds &sensorVal',
              ok: pointsToVar,
              detail: pointsToVar
                ? 'pValue stores the memory address of sensorVal.'
                : 'Assign `pValue = &sensorVal;`',
            },
            {
              label: 'Dereference *pValue = 100',
              ok: derefAssign,
              detail: derefAssign
                ? 'Modifies sensorVal indirectly through *pValue.'
                : 'Write `*pValue = 100;` to update sensorVal.',
            },
          ],
        };
      },
    },
    quiz: {
      id: 'cpp-q-pointers',
      question: 'What does the `&` operator do in `int* p = &count;`?',
      options: [
        'It returns the RAM memory address of `count`',
        'It multiplies `count` by 2',
        'It copies `count` into a permanent read-only file',
        'It performs a logical AND on two booleans',
      ],
      correctIndex: 0,
      explanation:
        'In a unary expression `&count`, the ampersand is the address-of operator, yielding a pointer to `count` in memory.',
    },
  },
];
