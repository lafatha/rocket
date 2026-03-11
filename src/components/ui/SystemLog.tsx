'use client';

import { useRef, useEffect } from 'react';

export interface LogEntryDisplay {
  level: string;
  message: string;
  timestamp: Date;
}

interface SystemLogProps {
  entries: LogEntryDisplay[];
}

const LEVEL_STYLES: Record<string, { color: string; label: string }> = {
  info:  { color: 'text-gray-500', label: 'INF' },
  warn:  { color: 'text-amber-400', label: 'WRN' },
  error: { color: 'text-red-400', label: 'ERR' },
};

export default function SystemLog({ entries }: SystemLogProps) {
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [entries.length]);

  const formatTime = (d: Date) =>
    `${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}:${d.getSeconds().toString().padStart(2, '0')}`;

  return (
    <div className="flex flex-col h-full min-h-0">
      <div className="flex items-center px-3 py-1 border-b border-gray-800/30 shrink-0">
        <span className="text-[9px] font-mono text-gray-600 uppercase tracking-wider">System Log</span>
      </div>
      <div className="flex-1 overflow-y-auto min-h-0 font-mono text-[9px] leading-relaxed">
        {entries.map((entry, i) => {
          const style = LEVEL_STYLES[entry.level] ?? LEVEL_STYLES.info;
          return (
            <div key={i} className="flex gap-1.5 px-3 py-px hover:bg-gray-900/20">
              <span className="text-gray-700 shrink-0">{formatTime(entry.timestamp)}</span>
              <span className={`shrink-0 ${style.color}`}>[{style.label}]</span>
              <span className="text-gray-500">{entry.message}</span>
            </div>
          );
        })}
        <div ref={endRef} />
      </div>
    </div>
  );
}
