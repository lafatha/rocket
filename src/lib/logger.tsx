'use client';

import { createContext, useContext, useState, useCallback, ReactNode } from 'react';

export type LogLevel = 'INFO' | 'WARN' | 'ERROR' | 'CRITICAL' | 'SUCCESS';

export interface LogEntry {
  id: number;
  timestamp: number;
  level: LogLevel;
  message: string;
  detail?: string;
}

interface LoggerContextType {
  logs: LogEntry[];
  log: (level: LogLevel, message: string, detail?: string) => void;
  clear: () => void;
}

const LoggerContext = createContext<LoggerContextType>({
  logs: [],
  log: () => {},
  clear: () => {},
});

let nextId = 1;

export function LoggerProvider({ children }: { children: ReactNode }) {
  const [logs, setLogs] = useState<LogEntry[]>([
    { id: 0, timestamp: Date.now(), level: 'INFO', message: 'System initialized' },
  ]);

  const log = useCallback((level: LogLevel, message: string, detail?: string) => {
    setLogs(prev => {
      const entry: LogEntry = { id: nextId++, timestamp: Date.now(), level, message, detail };
      const updated = [...prev, entry];
      // Keep last 200 entries
      return updated.length > 200 ? updated.slice(-200) : updated;
    });
  }, []);

  const clear = useCallback(() => {
    setLogs([{ id: nextId++, timestamp: Date.now(), level: 'INFO', message: 'Log cleared' }]);
  }, []);

  return (
    <LoggerContext.Provider value={{ logs, log, clear }}>
      {children}
    </LoggerContext.Provider>
  );
}

export function useLogger() {
  return useContext(LoggerContext);
}
