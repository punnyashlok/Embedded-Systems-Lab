/**
 * Plain-English engineering glossary covering foundational embedded software
 * and space-grade avionics concepts taught across the lab.
 */

export interface GlossaryEntry {
  term: string;
  category: 'C++' | 'Hardware' | 'Protocols' | 'Reliability';
  definition: string;
}

export const GLOSSARY_ENTRIES: GlossaryEntry[] = [
  {
    term: 'ADC (Analog-to-Digital Converter)',
    category: 'Hardware',
    definition:
      'Hardware circuit that measures a continuous voltage (e.g., 0V to 3.3V) and turns it into an integer step number such as 0–1023 (10-bit) or 0–4095 (12-bit).',
  },
  {
    term: 'Baud Rate',
    category: 'Protocols',
    definition:
      'The symbol rate (bits per second) agreed upon by UART devices, such as 9600 or 115200 bps. Both sender and receiver must match.',
  },
  {
    term: 'CRC / Checksum',
    category: 'Reliability',
    definition:
      'A short verification code computed from packet bytes so the receiver can detect bit flips caused by electrical noise or radiation.',
  },
  {
    term: 'Duty Cycle (PWM)',
    category: 'Hardware',
    definition:
      'The percentage of time a repeating digital pulse stays HIGH versus LOW. 50% duty cycle delivers half of the rail voltage on average.',
  },
  {
    term: 'GPIO (General-Purpose I/O)',
    category: 'Hardware',
    definition:
      'Configurable digital pins on a microcontroller that can either read HIGH/LOW signals or drive voltage to LEDs and actuators.',
  },
  {
    term: 'Interrupt Service Routine (ISR)',
    category: 'Hardware',
    definition:
      'A short function that runs immediately when an external hardware edge or timer event occurs, pausing the main program loop.',
  },
  {
    term: 'Pointer (& and *)',
    category: 'C++',
    definition:
      'A variable holding a RAM memory address (& gets an address, * reads or modifies the value stored at that address).',
  },
  {
    term: 'Pull-Up Resistor',
    category: 'Hardware',
    definition:
      'A weak resistor tying an input pin to 3.3V so it reads a stable HIGH when a button is open instead of floating with random static.',
  },
  {
    term: 'Single-Event Upset (SEU) & Median Voting',
    category: 'Reliability',
    definition:
      'In aerospace electronics, radiation can flip a bit and cause a sudden spike. Taking the median of 3 samples discards isolated spikes instantly.',
  },
  {
    term: 'uint8_t / uint16_t',
    category: 'C++',
    definition:
      'Fixed-width unsigned integer types from <cstdint> that always occupy exactly 1 byte (0–255) or 2 bytes (0–65535) on every chip.',
  },
  {
    term: 'Watchdog Timer (WDT)',
    category: 'Reliability',
    definition:
      'An independent hardware countdown timer that automatically resets the microcontroller if firmware freezes and stops "petting" it.',
  },
];
