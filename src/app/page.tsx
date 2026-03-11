'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import dynamic from 'next/dynamic';
import { EngineParameters, PerformanceMetrics, DEFAULT_PARAMS } from '@/types/engine';
import { evaluateConstraints, ConstraintViolation, wouldCauseFailure } from '@/lib/constraints';
import ParameterSliders from '@/components/ui/ParameterSliders';
import PerformancePanel from '@/components/ui/PerformancePanel';
import JsonEditor from '@/components/ui/JsonEditor';
import AIPanel from '@/components/ui/AIPanel';
import ThrustCurveChart from '@/components/ui/ThrustCurveChart';
import SystemLog from '@/components/ui/SystemLog';

interface LogEntry {
  level: string;
  message: string;
  timestamp: Date;
}

const SceneViewer = dynamic(() => import('@/components/scene/SceneViewer'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full flex items-center justify-center bg-[#060612]">
      <div className="text-gray-600 animate-pulse font-mono text-xs">Initializing renderer...</div>
    </div>
  ),
});

export default function Home() {
  const [params, setParams] = useState<EngineParameters>(DEFAULT_PARAMS);
  const [performance, setPerformance] = useState<PerformanceMetrics | null>(null);
  const [thrustCurve, setThrustCurve] = useState<{ time: number; thrust: number }[]>([]);
  const [loading, setLoading] = useState(false);
  const [showExhaust, setShowExhaust] = useState(false);
  const [wireframe, setWireframe] = useState(false);
  const [exploding, setExploding] = useState(false);
  const [violations, setViolations] = useState<ConstraintViolation[]>([]);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [leftPanel, setLeftPanel] = useState<'params' | 'json'>('params');
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const addLog = useCallback((level: LogEntry['level'], message: string) => {
    setLogs(prev => [...prev.slice(-199), { level, message, timestamp: new Date() }]);
  }, []);

  const computePerformance = useCallback(async (engineParams: EngineParameters) => {
    setLoading(true);
    try {
      const res = await fetch('/api/simulate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(engineParams),
      });
      if (!res.ok) throw new Error(`Simulation failed: ${res.status}`);
      const data = await res.json();
      setPerformance(data.performance);
      setThrustCurve(data.thrustCurve);

      const v = evaluateConstraints(engineParams, data.performance);
      setViolations(v);

      if (v.some(c => c.severity === 'critical')) {
        addLog('error', `${v.filter(c => c.severity === 'critical').length} critical constraint(s) violated`);
      } else if (v.length > 0) {
        addLog('warn', `${v.length} warning(s) in constraint check`);
      } else {
        addLog('info', `Simulation OK — Thrust: ${(data.performance.thrust / 1000).toFixed(1)} kN, Isp: ${data.performance.specificImpulse.toFixed(0)} s`);
      }
    } catch (err) {
      addLog('error', `Simulation error: ${(err as Error).message}`);
    } finally {
      setLoading(false);
    }
  }, [addLog]);

  useEffect(() => {
    addLog('info', 'System initialized');
    computePerformance(params);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleParamsUpdate = useCallback(
    (newParams: EngineParameters) => {
      setParams(newParams);
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => computePerformance(newParams), 200);
    },
    [computePerformance]
  );

  const handleAIRecommendation = useCallback(
    (recommended: Partial<EngineParameters>) => {
      const newParams = { ...params, ...recommended };
      setParams(newParams);
      addLog('info', 'Applied AI optimization recommendations');
      computePerformance(newParams);
    },
    [params, computePerformance, addLog]
  );

  const handleStressTest = useCallback(() => {
    if (exploding) return;
    addLog('warn', 'Manual stress test initiated');
    const wouldFail = wouldCauseFailure(params, performance);
    if (wouldFail || violations.some(v => v.severity === 'critical')) {
      addLog('error', 'FAILURE — Structural limits exceeded. Initiating destruction sequence.');
      setExploding(true);
    } else {
      // Force failure by temporarily setting extreme params
      addLog('error', 'FAILURE — Forced overload test. Simulating catastrophic failure.');
      setExploding(true);
    }
  }, [exploding, params, performance, violations, addLog]);

  const handleExplosionComplete = useCallback(() => {
    setExploding(false);
    addLog('info', 'Explosion sequence complete. Engine reset.');
  }, [addLog]);

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-[#060612]">
      {/* Status Bar */}
      <header className="h-8 bg-[#0a0a16] border-b border-gray-800/40 px-4 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <span className="text-[10px] font-mono font-bold text-gray-400 tracking-widest">REDS</span>
          <span className="text-[8px] font-mono text-gray-700">Rocket Engine Design Simulator</span>
          <span className="w-px h-3 bg-gray-800/60" />
          <span className="text-[8px] font-mono text-gray-700">v1.0</span>
        </div>
        <div className="flex items-center gap-3">
          <span className={`text-[8px] font-mono ${violations.some(v => v.severity === 'critical') ? 'text-red-400' : violations.length > 0 ? 'text-amber-400' : 'text-emerald-400/60'}`}>
            {violations.some(v => v.severity === 'critical') ? '● CRITICAL' : violations.length > 0 ? '● WARNINGS' : '● NOMINAL'}
          </span>
          <span className="text-[8px] font-mono text-gray-700">{params.propellantType}</span>
        </div>
      </header>

      {/* Main Layout */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Panel */}
        <aside className="w-64 bg-[#080814] border-r border-gray-800/30 flex flex-col shrink-0 overflow-hidden">
          {/* Panel tabs */}
          <div className="flex border-b border-gray-800/30">
            <button
              onClick={() => setLeftPanel('params')}
              className={`flex-1 py-1.5 text-[9px] font-mono transition-colors ${leftPanel === 'params' ? 'text-gray-300 bg-gray-900/20 border-b border-gray-500' : 'text-gray-600 hover:text-gray-500'}`}
            >
              PARAMETERS
            </button>
            <button
              onClick={() => setLeftPanel('json')}
              className={`flex-1 py-1.5 text-[9px] font-mono transition-colors ${leftPanel === 'json' ? 'text-gray-300 bg-gray-900/20 border-b border-gray-500' : 'text-gray-600 hover:text-gray-500'}`}
            >
              JSON
            </button>
          </div>

          {/* Panel content */}
          <div className="flex-1 overflow-y-auto p-2 space-y-2 scrollbar-thin">
            {leftPanel === 'params' ? (
              <ParameterSliders params={params} onUpdate={handleParamsUpdate} violations={violations} />
            ) : (
              <JsonEditor params={params} onUpdate={handleParamsUpdate} />
            )}
            <AIPanel params={params} onApplyRecommendation={handleAIRecommendation} />
          </div>
        </aside>

        {/* Center — Viewport */}
        <main className="flex-1 flex flex-col overflow-hidden">
          {/* Viewport Toolbar */}
          <div className="h-7 bg-[#0a0a16] border-b border-gray-800/30 px-3 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowExhaust(!showExhaust)}
                className={`px-2 py-0.5 text-[9px] font-mono rounded transition-colors ${showExhaust ? 'bg-orange-900/30 text-orange-400 border border-orange-800/40' : 'text-gray-600 hover:text-gray-500 border border-transparent'}`}
              >
                {showExhaust ? 'ENGINE ON' : 'ENGINE OFF'}
              </button>
              <button
                onClick={() => setWireframe(!wireframe)}
                className={`px-2 py-0.5 text-[9px] font-mono rounded transition-colors ${wireframe ? 'bg-blue-900/20 text-blue-400 border border-blue-800/40' : 'text-gray-600 hover:text-gray-500 border border-transparent'}`}
              >
                WIREFRAME
              </button>
              <span className="w-px h-3 bg-gray-800/40" />
              <button
                onClick={handleStressTest}
                disabled={exploding}
                className="px-2 py-0.5 text-[9px] font-mono text-red-400/60 hover:text-red-400 hover:bg-red-900/10 rounded transition-colors border border-transparent hover:border-red-800/30 disabled:opacity-30"
              >
                STRESS TEST
              </button>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[8px] font-mono text-gray-700">LMB: Orbit</span>
              <span className="text-[8px] font-mono text-gray-700">Scroll: Zoom</span>
              <span className="text-[8px] font-mono text-gray-700">RMB: Pan</span>
            </div>
          </div>

          {/* 3D Scene */}
          <div className="flex-1 relative">
            <SceneViewer
              params={params}
              performance={performance}
              showExhaust={showExhaust}
              wireframe={wireframe}
              exploding={exploding}
              onExplosionComplete={handleExplosionComplete}
            />
          </div>

          {/* System Log */}
          <div className="h-28 bg-[#080814] border-t border-gray-800/30 overflow-hidden">
            <SystemLog entries={logs} />
          </div>
        </main>

        {/* Right Panel */}
        <aside className="w-56 bg-[#080814] border-l border-gray-800/30 overflow-y-auto p-2 space-y-2 shrink-0 scrollbar-thin">
          <div className="px-1 py-1">
            <span className="text-[9px] font-mono text-gray-600 uppercase tracking-wider">Engine Metrics</span>
          </div>
          <PerformancePanel metrics={performance} loading={loading} violations={violations} />
          <ThrustCurveChart thrustCurve={thrustCurve} performance={performance} />
        </aside>
      </div>
    </div>
  );
}
