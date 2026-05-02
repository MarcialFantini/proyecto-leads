import { useState } from 'react';
import { Button } from '../../../shared/components/Button';
import { Save, RotateCcw } from 'lucide-react';

interface Weights {
  problems: number;
  noWeb: number;
  withWeb: number;
}

interface ScoreConfigPanelProps {
  weights: Weights;
  onSave: (weights: Weights) => void;
}

const PRESETS = [
  { name: 'Default', weights: { problems: 0.2, noWeb: 0.4, withWeb: 0.4 } },
  { name: 'Alto volumen', weights: { problems: 0.1, noWeb: 0.6, withWeb: 0.3 } },
  { name: 'Calidad', weights: { problems: 0.3, noWeb: 0.3, withWeb: 0.4 } },
];

export function ScoreConfigPanel({ weights, onSave }: ScoreConfigPanelProps) {
  const [local, setLocal] = useState(weights);

  const handlePreset = (preset: typeof PRESETS[0]) => {
    setLocal(preset.weights);
  };

  const handleSave = () => {
    onSave(local);
  };

  const total = local.problems + local.noWeb + local.withWeb;

  return (
    <div className="p-4 bg-white rounded-lg border border-slate-200">
      <h3 className="font-medium text-slate-800 mb-3">Configuración de Scoring</h3>

      {/* Presets */}
      <div className="flex gap-2 mb-4">
        {PRESETS.map((preset) => (
          <button
            key={preset.name}
            onClick={() => handlePreset(preset)}
            className="px-3 py-1 text-xs bg-slate-100 hover:bg-slate-200 rounded"
          >
            {preset.name}
          </button>
        ))}
      </div>

      {/* Sliders */}
      <div className="space-y-3">
        <div>
          <div className="flex justify-between text-xs text-slate-600">
            <span>Problemas (invertido)</span>
            <span>{Math.round(local.problems * 100)}%</span>
          </div>
          <input
            type="range"
            min="0"
            max="1"
            step="0.1"
            value={local.problems}
            onChange={(e) => setLocal({ ...local, problems: parseFloat(e.target.value) })}
            className="w-full"
          />
        </div>

        <div>
          <div className="flex justify-between text-xs text-slate-600">
            <span>Sin web</span>
            <span>{Math.round(local.noWeb * 100)}%</span>
          </div>
          <input
            type="range"
            min="0"
            max="1"
            step="0.1"
            value={local.noWeb}
            onChange={(e) => setLocal({ ...local, noWeb: parseFloat(e.target.value) })}
            className="w-full"
          />
        </div>

        <div>
          <div className="flex justify-between text-xs text-slate-600">
            <span>Con web</span>
            <span>{Math.round(local.withWeb * 100)}%</span>
          </div>
          <input
            type="range"
            min="0"
            max="1"
            step="0.1"
            value={local.withWeb}
            onChange={(e) => setLocal({ ...local, withWeb: parseFloat(e.target.value) })}
            className="w-full"
          />
        </div>
      </div>

      {/* Total indicator */}
      <div className="mt-3 text-xs text-slate-500">
        Total: {Math.round(total * 100)}%
        {Math.abs(total - 1) > 0.01 && (
          <span className="text-amber-600 ml-1">(fuera de 100%)</span>
        )}
      </div>

      <div className="flex gap-2 mt-3">
        <Button variant="secondary" onClick={() => setLocal({ problems: 0.2, noWeb: 0.4, withWeb: 0.4 })}>
          <RotateCcw className="w-4 h-4 mr-1" />
          Reset
        </Button>
        <Button variant="primary" onClick={handleSave}>
          <Save className="w-4 h-4 mr-1" />
          Guardar
        </Button>
      </div>
    </div>
  );
}