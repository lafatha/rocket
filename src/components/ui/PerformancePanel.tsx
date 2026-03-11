'use client';

import { PerformanceMetrics } from '@/types/engine';
import { ConstraintViolation } from '@/lib/constraints';

interface PerformancePanelProps {
  metrics: PerformanceMetrics | null;
  loading: boolean;
  violations: ConstraintViolation[];
}

function formatValue(value: number, unit: string): string {
  if (Math.abs(value) >= 1e6) return `${(value / 1e6).toFixed(2)} M${unit}`;
  if (Math.abs(value) >= 1e3) return `${(value / 1e3).toFixed(2)} k${unit}`;
  return `${value.toFixed(2)} ${unit}`;
}

function StatusDot({ severity }: { severity: 'nominal' | 'warning' | 'critical' }) {
  const colors = {
    nominal: 'bg-emerald-500',
    warning: 'bg-amber-500',
    critical: 'bg-red-500 animate-pulse',
  };
  return <span className={`inline-block w-1.5 h-1.5 rounded-full ${colors[severity]}`} />;
}

export default function PerformancePanel({ metrics, loading, violations }: PerformancePanelProps) {
  const overallStatus = violations.some(v => v.severity === 'critical')
    ? 'critical'
    : violations.some(v => v.severity === 'warning')
      ? 'warning'
      : 'nominal';

  const statusLabel = { nominal: 'NOMINAL', warning: 'WARNING', critical: 'CRITICAL' }[overallStatus];
  const statusColor = { nominal: 'text-emerald-400', warning: 'text-amber-400', critical: 'text-red-400' }[overallStatus];

  if (loading) {
    return (
      <div className="space-y-2">
        <div className="flex items-center gap-2 px-1">
          <div className="w-1.5 h-1.5 rounded-full bg-gray-600 animate-pulse" />
          <span className="text-[10px] text-gray-500 font-mono">COMPUTING...</span>
        </div>
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-12 bg-gray-900/40 rounded border border-gray-800/40 animate-pulse" />
        ))}
      </div>
    );
  }

  if (!metrics) return null;

  const primaryMetrics = [
    { label: 'THRUST', value: formatValue(metrics.thrust, 'N'), sub: `CF = ${metrics.thrustCoefficient.toFixed(3)}` },
    { label: 'ISP', value: `${metrics.specificImpulse.toFixed(1)} s`, sub: `Ve = ${formatValue(metrics.exhaustVelocity, 'm/s')}` },
    { label: 'DELTA-V', value: formatValue(metrics.deltaV, 'm/s'), sub: `Burn = ${metrics.burnTime.toFixed(1)}s` },
  ];

  const secondaryMetrics = [
    { label: 'Mass Flow', value: `${metrics.massFlowRate.toFixed(3)} kg/s` },
    { label: 'Exit Mach', value: metrics.exitMachNumber.toFixed(2) },
    { label: 'Exit Press.', value: formatValue(metrics.exitPressure, 'Pa') },
    { label: 'C* Velocity', value: formatValue(metrics.characteristicVelocity, 'm/s') },
  ];

  return (
    <div className="space-y-2">
      {/* Status indicator */}
      <div className="flex items-center justify-between px-1">
        <div className="flex items-center gap-1.5">
          <StatusDot severity={overallStatus} />
          <span className={`text-[10px] font-mono font-bold ${statusColor}`}>{statusLabel}</span>
        </div>
        {violations.length > 0 && (
          <span className="text-[9px] text-gray-600 font-mono">{violations.length} alert{violations.length > 1 ? 's' : ''}</span>
        )}
      </div>

      {/* Primary metrics cards */}
      {primaryMetrics.map(({ label, value, sub }) => (
        <div key={label} className="bg-gray-900/40 rounded border border-gray-800/40 px-3 py-2">
          <div className="text-[9px] text-gray-600 font-mono tracking-wider">{label}</div>
          <div className="text-base font-mono font-bold text-gray-200 leading-tight">{value}</div>
          <div className="text-[9px] text-gray-600 font-mono">{sub}</div>
        </div>
      ))}

      {/* Secondary metrics */}
      <div className="grid grid-cols-2 gap-1">
        {secondaryMetrics.map(({ label, value }) => (
          <div key={label} className="bg-gray-900/30 rounded border border-gray-800/30 px-2 py-1.5">
            <div className="text-[8px] text-gray-600 font-mono">{label}</div>
            <div className="text-[11px] font-mono text-gray-400">{value}</div>
          </div>
        ))}
      </div>

      {/* Constraint warnings */}
      {violations.length > 0 && (
        <div className="border border-gray-800/40 rounded overflow-hidden">
          <div className="px-2 py-1 bg-gray-900/30">
            <span className="text-[9px] font-mono text-gray-600 uppercase tracking-wider">Structural Alerts</span>
          </div>
          <div className="divide-y divide-gray-800/30">
            {violations.slice(0, 5).map((v) => (
              <div key={v.id} className="px-2 py-1.5 flex gap-1.5 items-start">
                <span className={`text-[9px] shrink-0 mt-0.5 ${v.severity === 'critical' ? 'text-red-400' : 'text-amber-400'}`}>
                  {v.severity === 'critical' ? '✕' : '▲'}
                </span>
                <span className="text-[9px] text-gray-400 leading-tight">{v.message}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
