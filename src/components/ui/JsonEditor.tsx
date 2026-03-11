'use client';

import { useState, useEffect } from 'react';
import { EngineParameters, DEFAULT_PARAMS } from '@/types/engine';
import { validateParams } from '@/lib/validation';

interface JsonEditorProps {
  params: EngineParameters;
  onUpdate: (params: EngineParameters) => void;
}

export default function JsonEditor({ params, onUpdate }: JsonEditorProps) {
  const [jsonText, setJsonText] = useState(JSON.stringify(params, null, 2));
  const [error, setError] = useState<string | null>(null);
  const [isExpanded, setIsExpanded] = useState(false);

  useEffect(() => {
    if (!isExpanded) {
      setJsonText(JSON.stringify(params, null, 2));
    }
  }, [params, isExpanded]);

  const handleApply = () => {
    try {
      const parsed = JSON.parse(jsonText);
      const errors = validateParams(parsed);
      if (errors.length > 0) {
        setError(errors.map(e => `${e.field}: ${e.message}`).join('; '));
        return;
      }
      setError(null);
      onUpdate(parsed as EngineParameters);
    } catch (e) {
      setError(`Parse error: ${(e as Error).message}`);
    }
  };

  const handleReset = () => {
    const defaultJson = JSON.stringify(DEFAULT_PARAMS, null, 2);
    setJsonText(defaultJson);
    setError(null);
    onUpdate(DEFAULT_PARAMS);
  };

  return (
    <div className="border border-gray-800/40 rounded overflow-hidden">
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full px-3 py-1.5 bg-gray-900/30 hover:bg-gray-900/50 transition-colors flex justify-between items-center"
      >
        <span className="text-[9px] font-mono text-gray-600 uppercase tracking-wider">JSON Editor</span>
        <span className="text-gray-600 text-[9px]">{isExpanded ? '▼' : '▶'}</span>
      </button>

      {isExpanded && (
        <div className="p-2 border-t border-gray-800/30">
          <textarea
            value={jsonText}
            onChange={(e) => setJsonText(e.target.value)}
            className="w-full h-48 bg-gray-950 text-gray-400 font-mono text-[9px] p-2 rounded border border-gray-800/50 resize-none focus:outline-none focus:border-gray-700 leading-relaxed"
            spellCheck={false}
          />
          {error && (
            <div className="text-red-400/70 text-[9px] mt-1 font-mono px-1">{error}</div>
          )}
          <div className="flex gap-1.5 mt-1.5">
            <button
              onClick={handleApply}
              className="flex-1 px-2 py-1 bg-gray-800 hover:bg-gray-700 text-[9px] font-mono text-gray-400 rounded transition-colors"
            >
              Apply
            </button>
            <button
              onClick={handleReset}
              className="px-2 py-1 bg-gray-900 hover:bg-gray-800 text-[9px] font-mono text-gray-600 rounded transition-colors"
            >
              Reset
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
