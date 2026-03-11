'use client';

import { EngineParameters } from '@/types/engine';
import { ConstraintViolation } from '@/lib/constraints';
import React, { useState } from 'react';

interface ParameterSlidersProps {
  params: EngineParameters;
  onUpdate: (params: EngineParameters) => void;
  violations: ConstraintViolation[];
}

interface SliderConfig {
  key: keyof EngineParameters;
  label: string;
  min: number;
  max: number;
  step: number;
  unit: string;
  tooltip: string;
}

const SECTIONS: { title: string; sliders: SliderConfig[] }[] = [
  {
    title: 'Combustion Chamber',
    sliders: [
      { key: 'chamberDiameter', label: 'Diameter', min: 0.1, max: 1.5, step: 0.01, unit: 'm', tooltip: 'Inner diameter of the combustion chamber cylinder' },
      { key: 'chamberLength', label: 'Length', min: 0.2, max: 2.0, step: 0.01, unit: 'm', tooltip: 'Axial length of the combustion chamber' },
      { key: 'chamberPressure', label: 'Pressure', min: 1.0, max: 25.0, step: 0.5, unit: 'MPa', tooltip: 'Chamber stagnation pressure (Pc)' },
    ],
  },
  {
    title: 'Nozzle',
    sliders: [
      { key: 'nozzleThroatDiameter', label: 'Throat ⌀', min: 0.05, max: 0.8, step: 0.01, unit: 'm', tooltip: 'Nozzle throat diameter — smallest cross-section' },
      { key: 'nozzleExpansionRatio', label: 'Expansion ε', min: 2, max: 80, step: 1, unit: ':1', tooltip: 'Ratio of exit area to throat area (Ae/At)' },
    ],
  },
  {
    title: 'Injector',
    sliders: [
      { key: 'injectorCount', label: 'Hole Count', min: 1, max: 100, step: 1, unit: '', tooltip: 'Number of injector orifices in the face plate' },
    ],
  },
  {
    title: 'Propellant',
    sliders: [
      { key: 'fuelMass', label: 'Fuel Mass', min: 10, max: 5000, step: 10, unit: 'kg', tooltip: 'Total fuel mass (oxidizer calculated via O/F ratio)' },
      { key: 'oxidizer_fuel_ratio', label: 'O/F Ratio', min: 1.0, max: 8.0, step: 0.1, unit: '', tooltip: 'Mass ratio of oxidizer to fuel' },
    ],
  },
  {
    title: 'Tank',
    sliders: [
      { key: 'tankDiameter', label: 'Diameter', min: 0.2, max: 2.0, step: 0.01, unit: 'm', tooltip: 'Outer diameter of the propellant tank' },
      { key: 'tankLength', label: 'Length', min: 0.3, max: 3.0, step: 0.01, unit: 'm', tooltip: 'Overall tank length including domes' },
    ],
  },
];

function TooltipIcon({ text }: { text: string }) {
  const [show, setShow] = useState(false);
  return (
    <span
      className="relative ml-1 cursor-help"
      onMouseEnter={() => setShow(true)}
      onMouseLeave={() => setShow(false)}
    >
      <span className="text-gray-600 text-[9px]">ⓘ</span>
      {show && (
        <span className="absolute left-4 -top-1 z-50 w-44 px-2 py-1 bg-gray-800 text-[9px] text-gray-300 rounded border border-gray-700 shadow-lg leading-tight">
          {text}
        </span>
      )}
    </span>
  );
}

export default function ParameterSliders({ params, onUpdate, violations }: ParameterSlidersProps) {
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const violatedFields = new Set(violations.map(v => v.parameter));

  const handleChange = (key: keyof EngineParameters, value: number) => {
    onUpdate({ ...params, [key]: value });
  };

  const toggleSection = (title: string) => {
    setCollapsed(prev => ({ ...prev, [title]: !prev[title] }));
  };

  return (
    <div className="space-y-1">
      {SECTIONS.map(({ title, sliders }) => (
        <div key={title} className="border border-gray-800/60 rounded overflow-hidden">
          <button
            onClick={() => toggleSection(title)}
            className="w-full flex items-center justify-between px-3 py-1.5 bg-gray-900/50 hover:bg-gray-900/80 transition-colors"
          >
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">{title}</span>
            <span className="text-gray-600 text-[9px]">{collapsed[title] ? '▶' : '▼'}</span>
          </button>
          {!collapsed[title] && (
            <div className="px-3 py-2 space-y-2 bg-gray-950/40">
              {sliders.map(({ key, label, min, max, step, unit, tooltip }) => {
                const hasWarning = violatedFields.has(key);
                return (
                  <div key={key}>
                    <div className="flex items-center justify-between mb-0.5">
                      <div className="flex items-center">
                        {hasWarning && <span className="text-amber-400 text-[9px] mr-1">▲</span>}
                        <label className={`text-[10px] ${hasWarning ? 'text-amber-400' : 'text-gray-500'}`}>{label}</label>
                        <TooltipIcon text={tooltip} />
                      </div>
                      <input
                        type="number"
                        min={min}
                        max={max}
                        step={step}
                        value={params[key] as number}
                        onChange={(e) => handleChange(key, parseFloat(e.target.value) || min)}
                        className="w-16 text-right text-[10px] font-mono text-gray-300 bg-gray-900 border border-gray-800 rounded px-1 py-0.5 focus:outline-none focus:border-gray-600"
                      />
                    </div>
                    <input
                      type="range"
                      min={min}
                      max={max}
                      step={step}
                      value={params[key] as number}
                      onChange={(e) => handleChange(key, parseFloat(e.target.value))}
                      className={`w-full h-1 rounded-lg appearance-none cursor-pointer ${hasWarning ? 'accent-amber-500' : 'accent-gray-500'} bg-gray-800`}
                    />
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ))}

      {/* Propellant Type */}
      <div className="border border-gray-800/60 rounded overflow-hidden">
        <div className="px-3 py-2 bg-gray-950/40">
          <label className="text-[10px] text-gray-500 block mb-1">Propellant Combination</label>
          <select
            value={params.propellantType}
            onChange={(e) =>
              onUpdate({ ...params, propellantType: e.target.value as EngineParameters['propellantType'] })
            }
            className="w-full bg-gray-900 text-gray-300 text-[11px] p-1.5 rounded border border-gray-800 focus:outline-none focus:border-gray-600"
          >
            <option value="LOX/RP-1">LOX/RP-1 (Kerolox)</option>
            <option value="LOX/LH2">LOX/LH2 (Hydrolox)</option>
            <option value="N2O4/UDMH">N2O4/UDMH (Hypergolic)</option>
            <option value="Solid">Solid Propellant</option>
          </select>
        </div>
      </div>
    </div>
  );
}
