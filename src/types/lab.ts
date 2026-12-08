/**
 * Core domain types for Embedded Systems Learning Lab.
 * Defines curriculum modules, learning paths, simulated telemetry,
 * flight-grade event logging, and interactive exercise state.
 */

export type ModuleId =
  | 'overview'
  | 'cpp-studio'
  | 'mcu-fundamentals'
  | 'protocol-lab'
  | 'sensor-sim'
  | 'motor-control'
  | 'python-dashboard'
  | 'testing-debugging';

export type LearningLevel = 'beginner' | 'intermediate';

export type ModuleCategory = 'software' | 'hardware' | 'telemetry';

export interface LabModuleMeta {
  id: Exclude<ModuleId, 'overview'>;
  number: string;
  title: string;
  shortTitle: string;
  category: ModuleCategory;
  summary: string;
  keyTopics: string[];
  estimatedMinutes: number;
  exerciseIds: string[];
}

export type SensorFaultMode =
  | 'nominal'
  | 'crc_error'
  | 'timeout'
  | 'stuck_value'
  | 'spike';

export type FilterMethod = 'none' | 'moving_avg' | 'median_voter';

export interface SensorConfig {
  ambientTempC: number;
  ambientHumidity: number;
  noiseAmplitude: number;
  movingAverageEnabled: boolean;
  filterMethod: FilterMethod;
  sampleIntervalMs: number;
  faultMode: SensorFaultMode;
  isStreaming: boolean;
}

export interface SensorReading {
  id: number;
  timestamp: string;
  rawTempC: number | null;
  filteredTempC: number | null;
  rawHumidity: number | null;
  filteredHumidity: number | null;
  crcValid: boolean;
  faultMode: SensorFaultMode;
  rawPacket: string;
  statusLabel: 'Nominal' | 'Noisy Signal' | 'Fault Detected';
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export type EventSeverity = 'INFO' | 'WARN' | 'ERROR';

export interface LabEvent {
  id: number;
  timestamp: string;
  severity: EventSeverity;
  source: string;
  message: string;
}
