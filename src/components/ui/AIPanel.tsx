'use client';

import { useState } from 'react';
import { EngineParameters, AIOptimizationResult } from '@/types/engine';

interface AIPanelProps {
  params: EngineParameters;
  onApplyRecommendation: (params: Partial<EngineParameters>) => void;
}

export default function AIPanel({ params, onApplyRecommendation }: AIPanelProps) {
  const [result, setResult] = useState<AIOptimizationResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleOptimize = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/optimize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      });
      if (!res.ok) throw new Error(`API error: ${res.status}`);
      const data = await res.json();
      setResult(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="border border-gray-800/40 rounded overflow-hidden">
      <div className="px-3 py-1.5 bg-gray-900/30 border-b border-gray-800/30 flex items-center justify-between">
        <span className="text-[9px] font-mono text-gray-600 uppercase tracking-wider">AI Optimizer</span>
        <button
          onClick={handleOptimize}
          disabled={loading}
          className="px-2 py-0.5 bg-gray-800 hover:bg-gray-700 disabled:opacity-40 text-[9px] font-mono text-gray-400 rounded transition-colors"
        >
          {loading ? 'Running...' : 'Optimize'}
        </button>
      </div>

      <div className="p-2">
        {error && (
          <div className="text-red-400/80 text-[9px] font-mono mb-2 px-1">{error}</div>
        )}

        {!result && !loading && (
          <div className="text-[9px] text-gray-600 font-mono px-1">
            Run optimizer to get design suggestions based on current parameters.
          </div>
        )}

        {loading && (
          <div className="text-[9px] text-gray-500 font-mono px-1 animate-pulse">
            Evaluating design space...
          </div>
        )}

        {result && (
          <div className="space-y-2">
            {/* Confidence */}
            <div className="flex items-center gap-2">
              <span className="text-[9px] text-gray-600 font-mono">Conf.</span>
              <div className="flex-1 bg-gray-900 rounded h-1">
                <div className="bg-gray-500 rounded h-1 transition-all" style={{ width: `${result.confidence * 100}%` }} />
              </div>
              <span className="text-[9px] text-gray-500 font-mono">{(result.confidence * 100).toFixed(0)}%</span>
            </div>

            {/* Suggestions */}
            <div className="space-y-0.5">
              {result.suggestions.map((s, i) => (
                <div key={i} className="text-[9px] text-gray-400 flex gap-1 leading-tight">
                  <span className="text-gray-600 shrink-0">→</span>
                  {s}
                </div>
              ))}
            </div>

            {/* Predicted */}
            <div className="grid grid-cols-2 gap-1">
              {[
                { label: 'Thrust', value: `${(result.predictedPerformance.thrust / 1000).toFixed(1)} kN` },
                { label: 'Isp', value: `${result.predictedPerformance.specificImpulse.toFixed(0)} s` },
                { label: 'Δv', value: `${(result.predictedPerformance.deltaV / 1000).toFixed(1)} km/s` },
                { label: 'Burn', value: `${result.predictedPerformance.burnTime.toFixed(0)} s` },
              ].map(({ label, value }) => (
                <div key={label} className="bg-gray-900/40 px-1.5 py-1 rounded">
                  <div className="text-[8px] text-gray-600 font-mono">{label}</div>
                  <div className="text-[10px] text-gray-400 font-mono">{value}</div>
                </div>
              ))}
            </div>

            <button
              onClick={() => onApplyRecommendation(result.recommendedParams)}
              className="w-full px-2 py-1 bg-gray-800 hover:bg-gray-700 text-[9px] font-mono text-gray-400 rounded transition-colors border border-gray-700/50"
            >
              Apply Recommendations
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
