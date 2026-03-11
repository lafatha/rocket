'use client';

import { useMemo } from 'react';
import { PerformanceMetrics } from '@/types/engine';

interface ThrustCurveChartProps {
  thrustCurve: { time: number; thrust: number }[];
  performance: PerformanceMetrics | null;
}

export default function ThrustCurveChart({ thrustCurve, performance }: ThrustCurveChartProps) {
  const svgData = useMemo(() => {
    if (!thrustCurve || thrustCurve.length === 0) return null;

    const width = 260;
    const height = 90;
    const pad = { top: 8, right: 8, bottom: 18, left: 36 };
    const plotW = width - pad.left - pad.right;
    const plotH = height - pad.top - pad.bottom;

    const maxTime = Math.max(...thrustCurve.map(p => p.time), 1);
    const maxThrust = Math.max(...thrustCurve.map(p => p.thrust), 1);

    const points = thrustCurve.map(p => {
      const x = pad.left + (p.time / maxTime) * plotW;
      const y = pad.top + plotH - (p.thrust / maxThrust) * plotH;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    });

    return { width, height, pad, plotW, plotH, maxTime, maxThrust, pathD: `M ${points.join(' L ')}` };
  }, [thrustCurve]);

  if (!svgData || !performance) return null;
  const { width, height, pad, plotW, plotH, maxTime, maxThrust, pathD } = svgData;

  return (
    <div className="border border-gray-800/40 rounded overflow-hidden">
      <div className="px-3 py-1.5 bg-gray-900/30 border-b border-gray-800/30">
        <span className="text-[9px] font-mono text-gray-600 uppercase tracking-wider">Thrust Profile</span>
      </div>
      <div className="p-2">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full" preserveAspectRatio="xMidYMid meet">
          {/* Grid */}
          {[0, 0.25, 0.5, 0.75, 1].map(frac => (
            <g key={frac}>
              <line
                x1={pad.left} y1={pad.top + plotH * (1 - frac)}
                x2={pad.left + plotW} y2={pad.top + plotH * (1 - frac)}
                stroke="#1a1a28" strokeWidth={0.5}
              />
              <text x={pad.left - 2} y={pad.top + plotH * (1 - frac) + 3}
                textAnchor="end" fill="#444" fontSize={6} fontFamily="monospace">
                {((maxThrust * frac) / 1000).toFixed(0)}k
              </text>
            </g>
          ))}
          {[0, 0.5, 1].map(frac => (
            <text key={`t-${frac}`} x={pad.left + plotW * frac} y={height - 2}
              textAnchor="middle" fill="#444" fontSize={6} fontFamily="monospace">
              {(maxTime * frac).toFixed(0)}s
            </text>
          ))}

          {/* Axis labels */}
          <text x={2} y={pad.top + plotH / 2} fill="#333" fontSize={5} fontFamily="monospace"
            transform={`rotate(-90, 2, ${pad.top + plotH / 2})`} textAnchor="middle">
            Thrust (N)
          </text>

          {/* Curve */}
          <path d={pathD} fill="none" stroke="#666" strokeWidth={1.2} />
          <path d={`${pathD} L ${pad.left + plotW},${pad.top + plotH} L ${pad.left},${pad.top + plotH} Z`}
            fill="url(#tg)" />
          <defs>
            <linearGradient id="tg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#555" stopOpacity={0.15} />
              <stop offset="100%" stopColor="#555" stopOpacity={0.0} />
            </linearGradient>
          </defs>
        </svg>
      </div>
    </div>
  );
}
