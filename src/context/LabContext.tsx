import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import {
  EventSeverity,
  LabEvent,
  LearningLevel,
  ModuleId,
  SensorConfig,
  SensorReading,
} from '../types/lab';
import { LAB_MODULES } from '../data/modules';

interface LabContextValue {
  activeModule: ModuleId;
  setActiveModule: (id: ModuleId) => void;
  learningLevel: LearningLevel;
  setLearningLevel: (level: LearningLevel) => void;
  completedExercises: string[];
  markExerciseComplete: (exerciseId: string) => void;
  resetProgress: () => void;
  sensorConfig: SensorConfig;
  updateSensorConfig: (patch: Partial<SensorConfig>) => void;
  sensorHistory: SensorReading[];
  clearSensorHistory: () => void;
  injectSingleReading: () => void;
  getModuleCompletion: (moduleId: Exclude<ModuleId, 'overview'>) => {
    completed: number;
    total: number;
  };
  totalCompletedCount: number;
  totalExercisesCount: number;
  events: LabEvent[];
  logEvent: (severity: EventSeverity, source: string, message: string) => void;
  clearEvents: () => void;
}

const STORAGE_KEY = 'embedded_lab_progress_v1';

const DEFAULT_SENSOR_CONFIG: SensorConfig = {
  ambientTempC: 24.5,
  ambientHumidity: 48.0,
  noiseAmplitude: 0.4,
  movingAverageEnabled: true,
  filterMethod: 'moving_avg',
  sampleIntervalMs: 1000,
  faultMode: 'nominal',
  isStreaming: true,
};

const LabContext = createContext<LabContextValue | undefined>(undefined);

function gaussianNoise(stdDev: number): number {
  if (stdDev <= 0) return 0;
  const u1 = Math.max(1e-7, Math.random());
  const u2 = Math.random();
  const z = Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * u2);
  return z * stdDev;
}

function computeChecksum(payload: string): string {
  let xor = 0;
  for (let i = 0; i < payload.length; i++) {
    xor ^= payload.charCodeAt(i);
  }
  return xor.toString(16).toUpperCase().padStart(2, '0');
}

function median3(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
}

export const LabProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [activeModule, setActiveModule] = useState<ModuleId>('overview');
  const [learningLevel, setLearningLevel] = useState<LearningLevel>('beginner');
  const [completedExercises, setCompletedExercises] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Ignore storage errors
    }
    return [];
  });

  const [sensorConfig, setSensorConfig] = useState<SensorConfig>(DEFAULT_SENSOR_CONFIG);
  const [sensorHistory, setSensorHistory] = useState<SensorReading[]>([]);
  const [events, setEvents] = useState<LabEvent[]>([
    {
      id: 1,
      timestamp: new Date().toLocaleTimeString('en-US', { hour12: false }),
      severity: 'INFO',
      source: 'SYSTEM',
      message: 'Simulated avionics training workbench initialized.',
    },
  ]);

  const readingIdRef = useRef<number>(1);
  const eventIdRef = useRef<number>(2);
  const stuckValueRef = useRef<{ temp: number; hum: number }>({ temp: 24.5, hum: 48.0 });
  const recentValidTempsRef = useRef<number[]>([]);
  const recentValidHumsRef = useRef<number[]>([]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(completedExercises));
    } catch {
      // Ignore storage errors
    }
  }, [completedExercises]);

  const logEvent = (severity: EventSeverity, source: string, message: string) => {
    const id = eventIdRef.current++;
    const timestamp = new Date().toLocaleTimeString('en-US', {
      hour12: false,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    setEvents((prev) => [{ id, timestamp, severity, source, message }, ...prev].slice(0, 60));
  };

  const clearEvents = () => {
    setEvents([]);
  };

  const generateReading = (cfg: SensorConfig): SensorReading => {
    const id = readingIdRef.current++;
    const timestamp = new Date().toLocaleTimeString('en-US', {
      hour12: false,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });

    let rawTempC: number | null = null;
    let rawHumidity: number | null = null;
    let crcValid = true;
    let statusLabel: SensorReading['statusLabel'] = 'Nominal';
    let rawPacket = '';

    if (cfg.faultMode === 'timeout') {
      crcValid = false;
      statusLabel = 'Fault Detected';
      rawPacket = `ERR:TIMEOUT,T:NULL,H:NULL,CRC:00`;
    } else if (cfg.faultMode === 'stuck_value') {
      rawTempC = stuckValueRef.current.temp;
      rawHumidity = stuckValueRef.current.hum;
      statusLabel = 'Fault Detected';
      const body = `TEMP:${rawTempC.toFixed(2)},HUM:${rawHumidity.toFixed(1)}`;
      rawPacket = `${body},CRC:${computeChecksum(body)} [STUCK]`;
    } else if (cfg.faultMode === 'spike') {
      rawTempC = Number((cfg.ambientTempC + 68.4).toFixed(2));
      rawHumidity = Number(Math.min(99.9, cfg.ambientHumidity + 42.0).toFixed(1));
      statusLabel = 'Fault Detected';
      const body = `TEMP:${rawTempC.toFixed(2)},HUM:${rawHumidity.toFixed(1)}`;
      rawPacket = `${body},CRC:${computeChecksum(body)}`;
    } else {
      const tempNoise = gaussianNoise(cfg.noiseAmplitude);
      const humNoise = gaussianNoise(cfg.noiseAmplitude * 1.6);
      rawTempC = Number((cfg.ambientTempC + tempNoise).toFixed(2));
      rawHumidity = Number(
        Math.max(0, Math.min(100, cfg.ambientHumidity + humNoise)).toFixed(1)
      );
      stuckValueRef.current = { temp: rawTempC, hum: rawHumidity };

      const body = `TEMP:${rawTempC.toFixed(2)},HUM:${rawHumidity.toFixed(1)}`;
      const realCrc = computeChecksum(body);

      if (cfg.faultMode === 'crc_error') {
        crcValid = false;
        statusLabel = 'Fault Detected';
        rawPacket = `${body},CRC:FF (expected ${realCrc})`;
      } else {
        statusLabel = cfg.noiseAmplitude >= 1.2 ? 'Noisy Signal' : 'Nominal';
        rawPacket = `${body},CRC:${realCrc}`;
      }
    }

    let filteredTempC: number | null = rawTempC;
    let filteredHumidity: number | null = rawHumidity;

    const effectiveFilter = cfg.filterMethod;

    if (rawTempC !== null && rawHumidity !== null && crcValid) {
      // Median voter can include spikes so students actually see the spike get rejected!
      if (effectiveFilter === 'median_voter') {
        recentValidTempsRef.current = [...recentValidTempsRef.current.slice(-2), rawTempC];
        recentValidHumsRef.current = [...recentValidHumsRef.current.slice(-2), rawHumidity];
        filteredTempC = Number(median3(recentValidTempsRef.current).toFixed(2));
        filteredHumidity = Number(median3(recentValidHumsRef.current).toFixed(1));
      } else if (cfg.faultMode !== 'spike') {
        recentValidTempsRef.current = [...recentValidTempsRef.current.slice(-4), rawTempC];
        recentValidHumsRef.current = [...recentValidHumsRef.current.slice(-4), rawHumidity];

        if (effectiveFilter === 'moving_avg' || cfg.movingAverageEnabled) {
          const tAvg =
            recentValidTempsRef.current.reduce((a, b) => a + b, 0) /
            recentValidTempsRef.current.length;
          const hAvg =
            recentValidHumsRef.current.reduce((a, b) => a + b, 0) /
            recentValidHumsRef.current.length;
          filteredTempC = Number(tAvg.toFixed(2));
          filteredHumidity = Number(hAvg.toFixed(1));
        }
      }
    }

    return {
      id,
      timestamp,
      rawTempC,
      filteredTempC,
      rawHumidity,
      filteredHumidity,
      crcValid,
      faultMode: cfg.faultMode,
      rawPacket,
      statusLabel,
    };
  };

  useEffect(() => {
    const initial: SensorReading[] = [];
    for (let i = 0; i < 12; i++) {
      initial.push(generateReading(DEFAULT_SENSOR_CONFIG));
    }
    setSensorHistory(initial);
  }, []);

  useEffect(() => {
    if (!sensorConfig.isStreaming) return;
    const timer = window.setInterval(() => {
      setSensorHistory((prev) => [...prev.slice(-39), generateReading(sensorConfig)]);
    }, sensorConfig.sampleIntervalMs);
    return () => window.clearInterval(timer);
  }, [sensorConfig]);

  const markExerciseComplete = (exerciseId: string) => {
    setCompletedExercises((prev) => {
      if (prev.includes(exerciseId)) return prev;
      logEvent('INFO', 'PROGRESS', `Verified exercise: ${exerciseId}`);
      return [...prev, exerciseId];
    });
  };

  const resetProgress = () => {
    setCompletedExercises([]);
    logEvent('WARN', 'SYSTEM', 'Student training progress reset.');
  };

  const updateSensorConfig = (patch: Partial<SensorConfig>) => {
    setSensorConfig((prev) => {
      const next = { ...prev, ...patch };
      if (patch.filterMethod !== undefined) {
        next.movingAverageEnabled = patch.filterMethod === 'moving_avg';
      }
      return next;
    });
  };

  const clearSensorHistory = () => {
    recentValidTempsRef.current = [];
    recentValidHumsRef.current = [];
    setSensorHistory([]);
    logEvent('INFO', 'SENSOR', 'Telemetry buffer cleared.');
  };

  const injectSingleReading = () => {
    setSensorHistory((prev) => [...prev.slice(-39), generateReading(sensorConfig)]);
  };

  const getModuleCompletion = (moduleId: Exclude<ModuleId, 'overview'>) => {
    const mod = LAB_MODULES.find((m) => m.id === moduleId);
    if (!mod) return { completed: 0, total: 0 };
    const completed = mod.exerciseIds.filter((id) =>
      completedExercises.includes(id)
    ).length;
    return { completed, total: mod.exerciseIds.length };
  };

  const totalExercisesCount = LAB_MODULES.reduce(
    (sum, m) => sum + m.exerciseIds.length,
    0
  );
  const totalCompletedCount = LAB_MODULES.reduce(
    (sum, m) =>
      sum + m.exerciseIds.filter((id) => completedExercises.includes(id)).length,
    0
  );

  return (
    <LabContext.Provider
      value={{
        activeModule,
        setActiveModule,
        learningLevel,
        setLearningLevel,
        completedExercises,
        markExerciseComplete,
        resetProgress,
        sensorConfig,
        updateSensorConfig,
        sensorHistory,
        clearSensorHistory,
        injectSingleReading,
        getModuleCompletion,
        totalCompletedCount,
        totalExercisesCount,
        events,
        logEvent,
        clearEvents,
      }}
    >
      {children}
    </LabContext.Provider>
  );
};

export function useLab(): LabContextValue {
  const ctx = useContext(LabContext);
  if (!ctx) {
    throw new Error('useLab must be used inside a LabProvider');
  }
  return ctx;
}
